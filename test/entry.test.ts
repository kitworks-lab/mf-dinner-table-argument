import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { ENTRY } from '../src/entry.ts';
import { countWords, validateEntry } from '../src/validate.ts';
import { measureEntry } from '../src/validate.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function runMain(outputDir: string): Buffer {
  execFileSync(process.execPath, ['main.ts'], {
    cwd: root,
    env: { ...process.env, OUTPUT_DIR: outputDir },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  return readFileSync(join(outputDir, 'entry.txt'));
}

test('entry passes every gate and stays in the punch zone', () => {
  assert.equal(validateEntry(ENTRY), ENTRY);
  assert.ok([...ENTRY].length <= 180);
  assert.ok(countWords(ENTRY) <= 25);
  assert.doesNotMatch(ENTRY, /[^\x20-\x7E]/, 'plain ASCII punctuation only');
});

test('validator rejects bad entries', () => {
  for (const bad of [
    '',
    '   ',
    ' Leading space.',
    'Trailing space. ',
    'Two\nlines.',
    'Carriage\rreturn.',
    'One sentence. Two sentences.',
    '"Quoted opinion."',
    'No ending punctuation',
    `${'a'.repeat(180)}.`,
    `${Array.from({ length: 26 }, () => 'word').join(' ')}.`,
    'Broken \uD800 surrogate.',
  ]) {
    assert.throws(() => validateEntry(bad), undefined, JSON.stringify(bad));
  }
  assert.throws(() => validateEntry(42));
});

test('validator accepts boundary-sized entries', () => {
  assert.doesNotThrow(() => validateEntry(`${'a'.repeat(179)}.`));
  assert.doesNotThrow(() => validateEntry(`${Array.from({ length: 25 }, () => 'word').join(' ')}.`));
});

test('measureEntry reports exact validated entry metrics', () => {
  assert.deepEqual(measureEntry(ENTRY), { chars: 68, bytes: 68, words: 11 });
  assert.throws(() => measureEntry('No ending punctuation'));
});

test('main.ts writes exact, deterministic bytes', () => {
  const outputDir = mkdtempSync(join(tmpdir(), 'dinner-line-'));
  try {
    const first = runMain(join(outputDir, 'nested'));
    const second = runMain(join(outputDir, 'nested'));
    assert.deepEqual(first, Buffer.from(ENTRY, 'utf8'));
    assert.deepEqual(second, first);
    const text = first.toString('utf8');
    assert.equal(text, ENTRY);
    assert.equal([...text].length, [...ENTRY].length);
    assert.equal(countWords(text), countWords(ENTRY));
    assert.doesNotMatch(text, /[\r\n]/);
    if (process.platform !== 'win32') {
      assert.equal(statSync(join(outputDir, 'nested', 'entry.txt')).mode & 0o777, 0o644);
    }
  } finally {
    rmSync(outputDir, { recursive: true, force: true });
  }
});
