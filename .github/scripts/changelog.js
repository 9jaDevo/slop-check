// Checks that each new entry in CHANGELOG.md links its pull request and names its author.

const PULL_LINK = /\(\[#(\d+)\]\(https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/pull\/\1\), \[@([A-Za-z0-9-]+)\]\(https:\/\/github\.com\/\2\)\)\.$/;
const ANY_LINK = /\s*\(\[#\d+\]\([^)]*\)(?:, \[@[^\]]*\]\([^)]*\))?\)\.?$/;

// An entry starts with `- ` at the margin and runs on over the indented lines below it.
export function readEntries(changelog) {
  const entries = [];
  let current = null;
  for (const [index, line] of changelog.split(/\r?\n/).entries()) {
    if (line.startsWith('- ')) {
      current = { line: index + 1, text: line };
      entries.push(current);
    } else if (current && /^\s+\S/.test(line)) {
      current.text += `\n${line}`;
    } else {
      current = null;
    }
  }
  return entries;
}

// Returns the new entries without a link, each with the text it should have.
export function findUnlinked(before, after, { repo, number, login }) {
  const known = new Set(readEntries(before).map((entry) => entry.text));
  return readEntries(after)
    .filter((entry) => !known.has(entry.text) && !PULL_LINK.test(entry.text))
    .map((entry) => {
      const text = entry.text.replace(ANY_LINK, '').replace(/\.$/, '');
      const link = `([#${number}](https://github.com/${repo}/pull/${number}), [@${login}](https://github.com/${login})).`;
      return { line: entry.line, expected: `${text}\n  ${link}` };
    });
}

// The entry comes from the pull request, so it must not start a workflow command of its own.
export function formatError({ line, expected }) {
  const message = `Link the pull request and name its author in this entry:\n\n${expected}`;
  const escaped = message.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
  return `::error file=CHANGELOG.md,line=${line},title=Changelog entry without a link::${escaped}`;
}
