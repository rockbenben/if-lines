import { people, scenes } from '../src/data.ts';
import { entries, packIds, packsForScene } from '../src/directory.ts';
import { stepSources } from '../src/experience.ts';
import { actionLabel, afterEndScene, choiceDetail, choicePerson, nextScene } from '../src/routes.ts';
import { getSceneArtwork } from '../src/sceneVisuals.ts';

const batch = process.argv[2];
if (process.argv.length > 3 || (batch && batch !== 'standalone' && !packIds.includes(batch))) {
  throw new Error('Usage: node scripts/content-inventory.mjs [pack ID | standalone]');
}

const inventory = entries.flatMap(({ id, stage }) => {
  const packs = packsForScene(id);
  if (batch && (batch === 'standalone' ? packs.length > 0 : !packs.includes(batch))) return [];

  const scene = scenes[id];
  return [{
    id,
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
      return {
        pick,
        personId,
        person: people[personId][0],
        condition: choiceDetail(id, pick),
        action: actionLabel(id, pick),
        outcome,
        samePersonNext: nextScene(id, pick) ?? afterEndScene(id, pick),
        comparisonNext: scene.nextChapter?.[pick] ?? null,
        passageScope,
        sources,
      };
    }),
  }];
});

console.log(JSON.stringify(inventory, null, 2));
