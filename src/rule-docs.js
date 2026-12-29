import { readFileSync } from 'node:fs';
import { RULES } from './rules.js';

let sections;

function readSections() {
  const docs = readFileSync(new URL('../docs/rules.md', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  // Markdown examples can contain their own headings, such as "## Installation".
  const ids = new Set(RULES.map((rule) => rule.id));
  const headings = [...docs.matchAll(/^## (.+)$/gm)].filter((match) => ids.has(match[1]));
  const byId = new Map();
  for (const [i, heading] of headings.entries()) {
    byId.set(heading[1], docs.slice(heading.index, headings[i + 1]?.index).trimEnd());
  }
  return byId;
}

export function ruleSection(id) {
  sections ??= readSections();
  return sections.get(id);
}
