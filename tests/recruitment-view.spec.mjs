import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const VIEW = readFileSync(resolve(ROOT, 'skills/recruitment/views/index.html'), 'utf8');

test('recruitment View keeps every position directly visible in the compact Skill UI', () => {
  assert.match(VIEW, /class="position-bar" aria-label="岗位任务"/u);
  assert.match(VIEW, /id="position-options"[^>]*role="tablist"/u);
  assert.match(VIEW, /position-option-inline/u);
  assert.match(VIEW, /data-position=/u);
  assert.match(VIEW, /role="tab" aria-selected=/u);
  assert.doesNotMatch(VIEW, /toggle-position-menu|position-menu/u);
});

test('recruitment View constrains its compact candidate rows instead of creating horizontal overflow', () => {
  assert.match(VIEW, /#app\s*\{[\s\S]*?overflow:\s*hidden;/u);
  assert.match(VIEW, /\.cand-info\s*\{[^}]*min-width:\s*0[^}]*\}/u);
  assert.match(VIEW, /\.cand-card\s*\{[^}]*min-width:\s*0[^}]*\}/u);
});
