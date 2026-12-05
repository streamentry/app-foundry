import assert from 'node:assert/strict';
import test from 'node:test';
import { labelProblems } from '../check-ui-copy.mjs';

test('short labels pass', () => {
  assert.deepEqual(labelProblems('<Tap p={p} icon="add" label="Add entry" onPress={go} />'), []);
  assert.deepEqual(labelProblems("<Button label={'Save'} onPress={go} />"), []);
});

test('labels over three words fail', () => {
  const [problem] = labelProblems('<Button label="Delete system and its history" onPress={go} />');
  assert.match(problem, /5 words/);
});

test('text glyphs used as icons fail', () => {
  assert.match(labelProblems('<Tap label="+ Add" onPress={go} />')[0], /text glyph/);
  assert.match(labelProblems("<PrimaryButton label={'← Back'} />")[0], /text glyph/);
});

test('icon buttons are exempt because their label is spoken, not shown', () => {
  assert.deepEqual(labelProblems('<IconButton p={p} icon="stop" label="Stop timer and fill minutes" onPress={go} />'), []);
});

test('dynamic labels are not checked', () => {
  assert.deepEqual(labelProblems('<Tap label={busy ? "Saving…" : spec.cta} onPress={go} />'), []);
});

test('multi-line elements are checked and report the right line', () => {
  const source = 'const x = 1;\n<Tap\n  p={p}\n  label="Export the whole complete backup"\n  onPress={go}\n/>';
  assert.match(labelProblems(source, 'a.tsx')[0], /^a\.tsx:2 /);
});

test('labels after arrow-function props are still checked', () => {
  const source = '<Tap onPress={() => { void save({ id: 1 }); }} label="Save every single entry" />';
  assert.match(labelProblems(source)[0], /4 words/);
});
