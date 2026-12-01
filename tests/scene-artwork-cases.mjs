import { continuationContexts } from '../src/continuationContexts.ts';
import { scenes } from '../src/data.ts';
import { entries, packsForScene, relatedExperience } from '../src/directory.ts';
import { actionLabel, afterEndScene, nextScene } from '../src/routes.ts';
import { sceneArtwork } from '../src/sceneVisuals.ts';

const cases = entries.map(({ id }) => {
  const scene = scenes[id];
  const packs = packsForScene(id);
  const played = new Set([id]);
  const actions = scene.choices.map(([, , outcome], pick) => {
    const next = nextScene(id, pick);
    const continuation = afterEndScene(id, pick);
    const comparison = next || continuation ? null : relatedExperience({ id, pick }, packs, played);
    const nextComparison = comparison && nextScene(comparison.id, 0);
    return {
      label: actionLabel(id, pick),
      outcome,
      result: next ?? id,
      ending: !next,
      continuation,
      continuationOpening: continuation ? continuationContexts[id + ':' + pick].split('\n') : null,
      comparison: comparison ? {
        start: comparison.id,
        opening: (scenes[comparison.id].chapterOpening ?? scenes[comparison.id].text).split('\n'),
        result: nextComparison ?? comparison.id,
        ending: !nextComparison,
      } : null,
    };
  });
  return { id, title: scene.play?.title ?? scene.title, actions };
});

console.log(JSON.stringify({ cases, artwork: sceneArtwork }));
