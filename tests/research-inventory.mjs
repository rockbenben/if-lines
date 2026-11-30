import { strict as assert } from 'node:assert';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { entries } from '../src/directory.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const script = fileURLToPath(new URL('../tools/research/inventory.mjs', import.meta.url));

function inventory(...args) {
  return JSON.parse(execFileSync(process.execPath, [script, ...args], { cwd: root, encoding: 'utf8' }));
}

test('shows an edit file for every scene and follows shared outcomes to their source', () => {
  const rows = inventory();
  assert.deepEqual(rows.map(({ id }) => id), entries.map(({ id }) => id));
  const byId = new Map(rows.map(scene => [scene.id, scene]));

  assert.equal(byId.get('canteenJob').editFile, 'src/catalog.json');
  assert.equal(byId.get('coordinateClashingRetakes').editFile, 'src/data.ts');
  assert.deepEqual(byId.get('campusOrders').relatedEditFiles, ['src/continuationContexts.ts']);
  assert.deepEqual(byId.get('afterHometown').relatedEditFiles, ['src/data.ts', 'src/continuationContexts.ts']);
  assert.deepEqual(byId.get('collegeChange').actions[2].resultEdit, {
    file: 'src/catalog.json', sceneId: 'retakeClasses', pick: 0,
  });
  assert.deepEqual(byId.get('firstHoliday').actions[3].resultEdit, {
    file: 'src/data.ts', sceneId: 'holiday', pick: 0,
  });
  assert.deepEqual(byId.get('holiday').actions[2].resultEdit, {
    file: 'src/catalog.json', sceneId: 'firstHoliday', pick: 0,
  });
  assert.deepEqual(byId.get('holiday').actions[3].resultEdit, {
    file: 'src/catalog.json', sceneId: 'firstHoliday', pick: 2,
  });

  for (const scene of rows) {
    for (const file of [scene.editFile, ...scene.relatedEditFiles]) {
      assert.ok(existsSync(new URL('../' + file, import.meta.url)), file);
    }
    for (const { outcome, resultEdit } of scene.actions) {
      if (!resultEdit) continue;
      const source = byId.get(resultEdit.sceneId);
      assert.equal(resultEdit.file, source.editFile);
      assert.equal(outcome, source.actions[resultEdit.pick].outcome);
    }
  }
});

test('keeps edit locations in filtered inventory', () => {
  const rows = inventory('campus');
  assert.ok(rows.length > 0);
  assert.ok(rows.every(({ packs, editFile }) => packs.includes('campus') && editFile));
});
