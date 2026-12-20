import test from 'node:test';
import assert from 'node:assert/strict';
import { view } from '../index.js';

test('view without creator shows dash', () => {
  const output = view({ mint: 'ABC', bundlers: [] });
  assert.match(output, /Creator:  -/);
  assert.doesNotMatch(output, /undefined/);
});
