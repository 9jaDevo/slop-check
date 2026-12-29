import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { findUnlinked, formatError, readEntries } from '../.github/scripts/changelog.js';

const PULL = { repo: 'tisankanj/slop-check', number: '12', login: 'octo-cat' };
const LINK = '([#12](https://github.com/tisankanj/slop-check/pull/12), [@octo-cat](https://github.com/octo-cat)).';
const BEFORE = '## [Unreleased]\n\n### Fixed\n\n- An old entry\n  without a link.\n';

const check = (entry) => findUnlinked(BEFORE, BEFORE.replace('- An old', `${entry}\n- An old`), PULL);

test('a linked entry passes, also with the link of another pull request', () => {
  assert.deepEqual(check(`- Read Go files\n  ${LINK}`), []);
  assert.deepEqual(check(`- Read Go files ${LINK.replaceAll('12', '7')}`), []);
});

test('an entry without a link, or with an issue link, gets the text to paste', () => {
  const expected = `- Read Go files\n  ${LINK}`;
  assert.deepEqual(check('- Read Go files'), [{ line: 5, expected }]);
  assert.deepEqual(check('- Read Go files.'), [{ line: 5, expected }]);
  assert.deepEqual(check('- Read Go files\n  ([#9](https://github.com/tisankanj/slop-check/issues/9)).'), [{ line: 5, expected }]);
  assert.deepEqual(check('- Read Go files ([#12](https://github.com/tisankanj/slop-check/pull/12)).'), [{ line: 5, expected }]);
});

test('an old entry is left alone, also when a release moves it', () => {
  assert.deepEqual(findUnlinked(BEFORE, BEFORE, PULL), []);
  assert.deepEqual(findUnlinked(BEFORE, BEFORE.replace('### Fixed', '## [1.0.0]\n\n### Fixed'), PULL), []);
});

test('entry text cannot start a workflow command', () => {
  const message = formatError(check('- Read\n  ::set-output name=a::100%')[0]);
  assert.equal(message.split('\n').length, 1);
  assert.match(message, /%0A {2}::set-output name=a::100%25/);
});

test('the entries of the real changelog are read', () => {
  assert.ok(readEntries(readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8')).length > 100);
});
