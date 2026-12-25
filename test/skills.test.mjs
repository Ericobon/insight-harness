import assert from 'node:assert/strict';
import { test } from 'node:test';
import { updateSkills } from '../lib/skills.mjs';

test('update: só mexe nas skills do harness, nunca nas de terceiros', () => {
  const lines = [];
  updateSkills('.', 'Ericobon/insight-harness', { dryRun: true, log: (line) => lines.push(line) });
  assert.match(lines.join(), /skills@latest update -p -y --source Ericobon\/insight-harness$/);
});
