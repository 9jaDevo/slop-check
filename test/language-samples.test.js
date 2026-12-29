import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkFile } from '../src/check.js';
import { STYLE_BY_EXTENSION } from '../src/languages.js';
import { SAMPLES } from './language-samples.js';

function flaggedLines(extension, texts) {
  const lines = texts.map((text, index) => ({ number: index + 1, text }));
  return checkFile({ path: `src/a.${extension}`, lines }, new Set(['placeholder-code'])).map((finding) => finding.line);
}

for (const sample of SAMPLES) {
  for (const extension of sample.extensions) {
    test(`.${extension}: a comment below \`${sample.lines[0]}\` is found`, () => {
      const last = sample.lines.length + 1;
      const found = flaggedLines(extension, [...sample.lines, sample.comment]);
      assert.equal(found.at(-1), last, 'the sample hides the comment below it');
      if (sample.gap) {
        assert.ok(found.length > 1, 'this gap is closed, so remove `gap: true` from the sample');
      } else {
        assert.deepEqual(found, [last], 'text inside a string is read as a comment');
      }
    });
  }
}

test('every language with comments has a sample', () => {
  const covered = new Set(SAMPLES.flatMap((sample) => sample.extensions));
  const { text, ...code } = STYLE_BY_EXTENSION;
  const missing = Object.values(code).flat().filter((extension) => !covered.has(extension));
  assert.deepEqual(missing, [], 'add these to test/language-samples.js');
});
