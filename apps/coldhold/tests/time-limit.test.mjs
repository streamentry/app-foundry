import assert from 'node:assert/strict';
import test from 'node:test';
import { UserError } from '../src/domain/messages.ts';
import { reportLimitMs, within } from '../src/domain/timeLimit.ts';

test('work that never comes back ends with an error the cook can act on', async () => {
  // Seen on Android: the PDF engine hangs, with no result and no error, ever.
  await assert.rejects(within(10, new Promise(() => {})), (e) => e instanceof UserError && e.msg.key === 'err.generic');
});

test('a result or an error in time passes through unchanged', async () => {
  assert.equal(await within(1000, Promise.resolve('report.pdf')), 'report.pdf');
  await assert.rejects(within(1000, Promise.reject(new Error('disk full'))), /disk full/);
});

test('an error that comes after the limit is not left unhandled', async () => {
  let fail = () => {};
  const task = new Promise((_, reject) => { fail = reject; });
  await assert.rejects(within(5, task), UserError);
  fail(new Error('too late'));
  await new Promise((resolve) => { setTimeout(resolve, 5); });
});

test('a result that comes after the limit is handed over for cleaning up', async () => {
  let finish = () => {};
  const task = new Promise((resolve) => { finish = resolve; });
  const late = [];
  await assert.rejects(within(5, task, (uri) => late.push(uri)), UserError);
  assert.deepEqual(late, []);
  finish('report.pdf');
  await new Promise((resolve) => { setTimeout(resolve, 5); });
  assert.deepEqual(late, ['report.pdf']);
});

test('a result in time is not cleaned up, and a failing clean-up is not left unhandled', async () => {
  const late = [];
  await within(1000, Promise.resolve('report.pdf'), (uri) => late.push(uri));
  assert.deepEqual(late, []);
  let finish = () => {};
  const task = new Promise((resolve) => { finish = resolve; });
  await assert.rejects(within(5, task, () => { throw new Error('already gone'); }), UserError);
  finish('report.pdf');
  await new Promise((resolve) => { setTimeout(resolve, 5); });
});

test('a long log gets more time than a short one', () => {
  assert.equal(reportLimitMs(0), 30_000);
  assert.ok(reportLimitMs(26_280) > 4 * 60_000, 'a year of readings on a slow phone');
});
