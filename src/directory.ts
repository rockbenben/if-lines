import { entryGroups, experiencePacks, scenes, searchAliases } from './data.ts';
import { afterEndScene, choicePerson, eligiblePicks, nextScene } from './routes.ts';
import type { Step } from './types.ts';

export const entries = entryGroups.flatMap(([stage, ids]) => ids.map(id => ({ id, stage })));
export const entryById = new Map(entries.map(entry => [entry.id, entry]));
export const packIds = Object.keys(experiencePacks);
export const packStages = new Map(packIds.map(id => [
  id, [...new Set(experiencePacks[id].tracks.map(([start]) => entryById.get(start)!.stage))],
]));

const routesByStart = new Map<string, { scenes: Set<string>; people: Set<string> }>();

function reachableRoute(start: string) {
  const cached = routesByStart.get(start);
  if (cached) return cached;
  const found = { scenes: new Set<string>(), people: new Set<string>() };
  const states = new Set<string>();
  function visit(sceneId: string, who: string | null = null, previous: string | null = null) {
    const key = [sceneId, who, previous].join(':');
    if (states.has(key)) return;
    states.add(key);
    found.scenes.add(sceneId);
    for (const pick of eligiblePicks(sceneId, who, previous)) {
      const person = choicePerson(scenes[sceneId], pick);
      found.people.add(person);
      const next = nextScene(sceneId, pick);
      if (next) visit(next, person, sceneId);
      const later = afterEndScene(sceneId, pick);
      if (later) visit(later);
    }
  }
  visit(start);
  routesByStart.set(start, found);
  return found;
}

function isUnplayedRoute(id: string, played: Set<string>) {
  for (const scene of reachableRoute(id).scenes) if (played.has(scene)) return false;
  return true;
}

const packageScenes = new Map(packIds.map(id => [
  id, new Set(experiencePacks[id].tracks.flatMap(([start]) => [...reachableRoute(start).scenes])),
]));

export function packsForScene(sceneId: string) {
  return packIds.filter(id => packageScenes.get(id)?.has(sceneId));
}

export function packIdsForExperience(pack: string | null, start: string) {
  return pack ? [pack] : packsForScene(start);
}

export function nextExperience(
  ending: Pick<Step, 'id' | 'pick'>, currentPacks: string[], previousPacks: Set<string>,
  played: Set<string>, playedPeople = new Set<string>(),
) {
  const later = afterEndScene(ending.id, ending.pick);
  if (later && isUnplayedRoute(later, played)) return { id: later, packId: currentPacks[0] ?? null };

  const chapter = scenes[ending.id].nextChapter?.[ending.pick];
  const chapterPacks = chapter ? packsForScene(chapter) : [];
  const chapterPack = currentPacks.find(id => chapterPacks.includes(id)) ?? chapterPacks[0] ?? null;

  const related = new Set(currentPacks.flatMap(id => experiencePacks[id].related ?? []));
  const relatedPacks = [...related].filter(id => !previousPacks.has(id) && !currentPacks.includes(id));
  const openings = [...currentPacks, ...relatedPacks].flatMap(packId =>
    experiencePacks[packId].tracks.flatMap(([id]) => played.has(id) ? [] : [{ id, packId }]));
  const stage = entryById.get(ending.id)?.stage;
  const index = Math.max(0, entryGroups.findIndex(([name]) => name === stage));
  const directory = [...entryGroups.slice(index), ...entryGroups.slice(0, index)].flatMap(([, ids]) => ids);
  const candidates = [
    ...(chapter ? [{ id: chapter, packId: chapterPack }] : []),
    ...openings.filter(({ id }) => entryById.get(id)?.stage === stage),
    ...entryGroups[index][1].map(id => ({ id, packId: null })),
    ...openings,
    ...directory.map(id => ({ id, packId: null })),
  ].filter(({ id }) => isUnplayedRoute(id, played));
  const freshPeople = candidates.find(({ id }) =>
    ![...reachableRoute(id).people].some(person => playedPeople.has(person)));
  if (freshPeople) return freshPeople;
  if (candidates.length) return candidates[0];

  const remainingEntry = directory.find(id => !played.has(id));
  return openings[0] ?? (remainingEntry ? { id: remainingEntry, packId: null } : null);
}

function normalizeSearch(value: string) {
  return value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
}

const searchIndex = entries.map(entry => {
  const scene = scenes[entry.id];
  const titles = [scene.title, scene.play?.title ?? ''].map(normalizeSearch).filter(Boolean);
  const actions = scene.choices.flatMap(([label], pick) => {
    const display = scene.actionLabels?.[pick];
    return display ? [normalizeSearch(label), normalizeSearch(display)] : [normalizeSearch(label)];
  });
  const context = [scene.text, scene.chapterOpening ?? '', entry.stage].map(normalizeSearch);
  return { ...entry, titles, actions, context };
});

export function exactEntries(query: string) {
  const title = normalizeSearch(query);
  return searchIndex.filter(entry => entry.titles.includes(title));
}

export function findEntries(query: string) {
  const words = query.normalize('NFKC').toLowerCase()
    .replace(/^(小学|初中|高中|大学|退休)(?=\p{L}{2,})/u, '$1 ')
    .match(/[\p{L}\p{N}]+/gu) ?? [];
  if (!words.length) return [];
  const exactTitle = normalizeSearch(query);
  return searchIndex.flatMap(entry => {
    if (entry.titles.includes(exactTitle)) return [{ entry, score: words.length * 8 + 1 }];
    let score = 0;
    for (const word of words) {
      const variants = searchAliases.find(group => group.includes(word)) ?? [];
      if (entry.titles.some(title => title.includes(word))) score += 8;
      else if (entry.actions.some(label => label.includes(word))) score += 5;
      else if (variants.some(item => entry.titles.some(title => title.includes(item)))) score += 4;
      else if (entry.context.some(text => text.includes(word))) score += 3;
      else if (variants.some(item => [...entry.actions, ...entry.context].some(text => text.includes(item)))) score += 1;
      else return [];
    }
    return [{ entry, score }];
  }).sort((a, b) => b.score - a.score).map(result => result.entry);
}

export function findPacks(query: string, matches: ReturnType<typeof findEntries>) {
  const term = normalizeSearch(query);
  const ids = new Set(matches.map(entry => entry.id));
  return packIds.filter(id => {
    const { title, tracks } = experiencePacks[id];
    const named = term && [title, ...tracks.flatMap(([, label, detail]) => [label, detail])]
      .some(text => normalizeSearch(text).includes(term));
    return named || [...packageScenes.get(id)!].some(sceneId => ids.has(sceneId));
  });
}
