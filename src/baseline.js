import { createHash } from 'node:crypto';
import { readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { isAbsolute, normalize, relative, resolve, sep } from 'node:path';
import { SlopCheckError } from './git.js';

const HEX64 = /^[a-f0-9]{64}$/;

export function baselineKey(rule, text) {
  return createHash('sha256').update(JSON.stringify([rule, text.trim()])).digest('hex');
}

// Non-enumerable so --json and the Node API keep the same shape while rename matching can read it.
export function attachBaselineKey(finding, key) {
  if (typeof key === 'string') {
    Object.defineProperty(finding, 'baselineKey', { value: key, enumerable: false });
  }
  return finding;
}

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

function isV2Entry(entry) {
  return Boolean(entry) && typeof entry === 'object' && !Array.isArray(entry)
    && Object.keys(entry).length === 3
    && typeof entry.id === 'string' && HEX64.test(entry.id)
    && typeof entry.file === 'string' && entry.file.length > 0
    && typeof entry.key === 'string' && HEX64.test(entry.key);
}

function readBaseline(path, updating) {
  let data;
  try {
    data = JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    if (updating && error.code === 'ENOENT') return { version: 2, entries: [] };
    if (error instanceof SyntaxError) {
      throw new SlopCheckError(`Invalid JSON in baseline ${path}. Choose a file made with --update-baseline.`);
    }
    throw new SlopCheckError(`Cannot read baseline ${path}: ${error.message}`);
  }
  if (data?.version === 1 && Object.keys(data).length === 2 && Array.isArray(data.findings)
      && data.findings.every((id) => typeof id === 'string' && HEX64.test(id))) {
    return { version: 1, entries: data.findings.map((id) => ({ id, file: null, key: null })) };
  }
  if (data?.version === 2 && Object.keys(data).length === 2 && Array.isArray(data.findings)
      && data.findings.every(isV2Entry)) {
    return { version: 2, entries: data.findings };
  }
  throw new SlopCheckError(`Invalid baseline ${path}. Choose a file made with --update-baseline.`);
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
  const entriesById = new Map();
  // Validate an existing destination before replacing it, even on an update.
  const previous = readBaseline(path, updating);
  if (!updating) {
    for (const entry of previous.entries) {
      remaining.set(entry.id, (remaining.get(entry.id) || 0) + 1);
      if (!entriesById.has(entry.id)) entriesById.set(entry.id, entry);
    }
  }
  const findings = [];
  return {
    hidden: 0,
    hides(rule, file, text) {
      // Keep source text out of the file and leave line numbers free to change.
      const id = createHash('sha256').update(JSON.stringify([rule, file, text.trim()])).digest('hex');
      const key = baselineKey(rule, text);
      if (updating) {
        findings.push({ id, file, key });
        return false;
      }
      const count = remaining.get(id);
      if (!count) return false;
      remaining.set(id, count - 1);
      this.hidden += 1;
      return true;
    },
    applyRenames(currentFindings, fileExists) {
      if (previous.version !== 2 || currentFindings.length === 0) return currentFindings;
      const missingByKey = new Map();
      for (const [id, count] of remaining) {
        if (count <= 0) continue;
        const entry = entriesById.get(id);
        if (!entry || fileExists(entry.file)) continue;
        let bucket = missingByKey.get(entry.key);
        if (!bucket) {
          bucket = [];
          missingByKey.set(entry.key, bucket);
        }
        for (let i = 0; i < count; i += 1) bucket.push(id);
      }
      if (missingByKey.size === 0) return currentFindings;
      const kept = [];
      for (const finding of currentFindings) {
        const bucket = finding.baselineKey ? missingByKey.get(finding.baselineKey) : undefined;
        if (bucket && bucket.length > 0) {
          const id = bucket.pop();
          remaining.set(id, remaining.get(id) - 1);
          this.hidden += 1;
          continue;
        }
        kept.push(finding);
      }
      return kept;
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
      const sorted = [...findings].sort((a, b) =>
        a.file.localeCompare(b.file) || a.id.localeCompare(b.id) || a.key.localeCompare(b.key),
      );
      try {
        writeFileSync(path, JSON.stringify({ version: 2, findings: sorted }, null, 2) + '\n');
      } catch (error) {
        throw new SlopCheckError(`Cannot write baseline ${path}: ${error.message}`);
      }
    },
  };
}
