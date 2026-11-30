import catalog from '../../src/catalog.json' with { type: 'json' };
import { continuationContexts } from '../../src/continuationContexts.ts';
import {
  choiceConditions, comparisonNotes, followupContexts, people, scenes, scenesInDataFile, sharedActionResults,
} from '../../src/data.ts';
import { entries, packIds, packsForScene } from '../../src/directory.ts';
import { stepSources } from '../../src/experience.ts';
import { actionLabel, afterEndScene, choiceDetail, choicePerson, nextScene } from '../../src/routes.ts';
import { getSceneArtwork } from '../../src/sceneVisuals.ts';

const batch = process.argv[2];
if (process.argv.length > 3 || (batch && batch !== 'standalone' && !packIds.includes(batch))) {
  throw new Error('Usage: npm run research:inventory -- [pack ID | standalone]');
}

function sceneEditFile(id) {
  return Object.hasOwn(scenesInDataFile, id) ? 'src/data.ts' : 'src/catalog.json';
}

const resultEdits = new Map(sharedActionResults.map(([id, pick, sourceId, sourcePick]) => [
  id + ':' + pick, { file: sceneEditFile(sourceId), sceneId: sourceId, pick: sourcePick },
]));
const scenesWithContinuationText = new Set(Object.keys(continuationContexts).map(key => key.split(':')[0]));

const inventory = entries.flatMap(({ id, stage }) => {
  const packs = packsForScene(id);
  if (batch && (batch === 'standalone' ? packs.length > 0 : !packs.includes(batch))) return [];

  const scene = scenes[id];
  const editFile = sceneEditFile(id);
  const relatedEditFiles = [];
  if (editFile === 'src/catalog.json' && (choiceConditions[id] || comparisonNotes[id] || followupContexts[id]
      || scene.choices.length !== catalog.scenes[id].choices.length
      || scene.choices.some((_, pick) => resultEdits.has(id + ':' + pick)))) {
    relatedEditFiles.push('src/data.ts');
  }
  if (scenesWithContinuationText.has(id)) relatedEditFiles.push('src/continuationContexts.ts');
  return [{
    id,
    editFile,
    relatedEditFiles,
    stage,
    packs,
    title: scene.play?.title ?? scene.title,
    context: scene.text,
    artwork: getSceneArtwork(id)?.file ?? null,
    actions: scene.choices.map(([, , outcome], pick) => {
      const personId = choicePerson(scene, pick);
      const sources = stepSources({ id, pick, who: personId });
      const hasActionPassage = Boolean(scene.passages?.[pick]?.trim());
      const passageScope = hasActionPassage ? 'action' : sources[0].passage?.trim() ? 'person' : 'missing';
      const resultEdit = resultEdits.get(id + ':' + pick);
      return {
        pick,
        personId,
        person: people[personId][0],
        condition: choiceDetail(id, pick),
        action: actionLabel(id, pick),
        outcome,
        ...(resultEdit ? { resultEdit } : {}),
        samePersonNext: nextScene(id, pick) ?? afterEndScene(id, pick),
        comparisonNext: scene.nextChapter?.[pick] ?? null,
        passageScope,
        sources,
      };
    }),
  }];
});

console.log(JSON.stringify(inventory, null, 2));
