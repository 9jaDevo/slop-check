import { createHash } from 'node:crypto';
import { existsSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, normalize, relative, resolve, sep } from 'node:path';
import { findRepoRoot, SlopCheckError } from './git.js';

export function isBaselinePath(file) {
  if (typeof file !== 'string' || !file.trim() || isAbsolute(file)) return false;
  const path = normalize(file);
  return path !== '..' && !path.startsWith(`..${sep}`);
}

// A checked-in config can name a symlink. Keep repository settings inside the
// checkout without changing where an explicit CLI flag can point.
export function openRepoBaseline(root, file) {
  if (!isBaselinePath(file)) {
    throw new SlopCheckError('baseline must be a relative path inside the repository');
  }
  let path;
  try {
    path = realpathSync(resolve(root, file));
    if (!isBaselinePath(relative(realpathSync(root), path)) || !statSync(path).isFile()) {
      throw new SlopCheckError('baseline must be a file inside the repository');
    }
  } catch (error) {
    throw new SlopCheckError(`Cannot read baseline ${file}: ${error.message}`);
  }
  return openBaseline({ cwd: root, mode: 'all', baseline: path });
}

function fingerprint(rule, file, text) {
  // Keep source text out of the file and leave line numbers free to change.
  return createHash('sha256').update(JSON.stringify([rule, file, text.trim()])).digest('hex');
}

function isFindingId(id) {
  return typeof id === 'string' && /^[a-f0-9]{64}$/.test(id);
}

function isVersion2Entry(entry) {
  return entry && typeof entry === 'object' && !Array.isArray(entry) && Object.keys(entry).length === 2
    && isFindingId(entry.id) && isBaselinePath(entry.file);
}

function readBaseline(path, updating) {
  let data;
  try {
    data = JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    if (updating && error.code === 'ENOENT') return { version: 2, findings: [] };
    if (error instanceof SyntaxError) {
      throw new SlopCheckError(`Invalid JSON in baseline ${path}. Choose a file made with --update-baseline.`);
    }
    throw new SlopCheckError(`Cannot read baseline ${path}: ${error.message}`);
  }
  const keysOk = data && Object.keys(data).length === 2 && Array.isArray(data.findings);
  const version1 = keysOk && data.version === 1 && data.findings.every(isFindingId);
  const version2 = keysOk && data.version === 2 && data.findings.every(isVersion2Entry);
  if (!version1 && !version2) {
    throw new SlopCheckError(`Invalid baseline ${path}. Choose a file made with --update-baseline.`);
  }
  return data;
}

function sourceRoot(cwd) {
  try {
    return findRepoRoot(cwd);
  } catch {
    return cwd;
  }
}

export function openBaseline({ cwd, mode, baseline, updateBaseline }) {
  if (baseline === undefined && updateBaseline === undefined) return null;
  if (baseline !== undefined && updateBaseline !== undefined) {
    throw new SlopCheckError('use --baseline or --update-baseline, not both');
  }
  // A diff shows added lines only, so an old copy of a line cannot be told from a new one.
  if (mode !== 'all') {
    throw new SlopCheckError('--baseline and --update-baseline only work with --all');
  }
  const path = resolve(cwd, baseline ?? updateBaseline);
  const updating = updateBaseline !== undefined;
  const remaining = new Map();
  const filesById = new Map();
  // Validate an existing destination before replacing it, even on an update.
  const previous = readBaseline(path, updating);
  if (!updating) {
    for (const entry of previous.findings) {
      const id = typeof entry === 'string' ? entry : entry.id;
      remaining.set(id, (remaining.get(id) || 0) + 1);
      if (typeof entry !== 'string') filesById.set(id, entry.file);
    }
  }
  const findings = [];
  const gone = new Map();
  const root = sourceRoot(cwd);
  const take = (state, id) => {
    const count = remaining.get(id);
    if (!count) return false;
    remaining.set(id, count - 1);
    state.hidden += 1;
    return true;
  };
  const fileGone = (file) => {
    if (!gone.has(file)) gone.set(file, !existsSync(join(root, file)));
    return gone.get(file);
  };
  return {
    hidden: 0,
    hides(rule, file, text) {
      const id = fingerprint(rule, file, text);
      if (updating) {
        findings.push({ id, file });
        return false;
      }
      return take(this, id);
    },
    // After a path match fails for every finding, a gone file can still hide the same rule and line.
    hidesMoved(rule, _file, text) {
      if (updating || filesById.size === 0) return false;
      for (const [id, count] of remaining) {
        if (!count) continue;
        const oldFile = filesById.get(id);
        if (!oldFile || !fileGone(oldFile)) continue;
        if (fingerprint(rule, oldFile, text) === id) return take(this, id);
      }
      return false;
    },
    // Recorded findings that this run did not see. A line that comes back would be hidden again.
    countStale() {
      let count = 0;
      for (const left of remaining.values()) count += left;
      return count;
    },
    save(fileCount) {
      if (!updating) return;
      // A typo in `--path` would otherwise empty a good baseline.
      if (fileCount === 0) {
        throw new SlopCheckError(`no files were checked, so baseline ${path} was not saved`);
      }
      try {
        findings.sort((a, b) => a.id.localeCompare(b.id) || a.file.localeCompare(b.file));
        writeFileSync(path, JSON.stringify({ version: 2, findings }, null, 2) + '\n');
      } catch (error) {
        throw new SlopCheckError(`Cannot write baseline ${path}: ${error.message}`);
      }
    },
  };
}
