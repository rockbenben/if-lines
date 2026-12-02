import { continuationContexts } from './continuationContexts.ts';
import { choiceConditions, followupContexts, scenes } from './data.ts';
import type { CanvasVisit, RouteEntry, RoutePath, Scene, Step } from './types.ts';

export function choicePerson(scene: Scene, pick: number) {
  return scene.choices[pick][3] ?? scene.who;
}

export function nextScene(id: string, pick: number) {
  const scene = scenes[id];
  const next = scene.choices[pick][1];
  return next && scenes[next]?.who === choicePerson(scene, pick) ? next : null;
}

export function afterEndScene(id: string, pick: number) {
  const scene = scenes[id];
  const next = scene.afterEnd?.[pick];
  return next && scene.choices[pick][1] === null && scenes[next]?.who === choicePerson(scene, pick) ? next : null;
}

export function narrativeForScene(id: string, previous?: Step, startsSegment = false) {
  const scene = scenes[id];
  if (!previous) return scene.text;
  const opening = followupContexts[id] ?? scene.text;
  if (!startsSegment) return opening;
  if (afterEndScene(previous.id, previous.pick) !== id) return scene.chapterOpening ?? scene.text;
  return continuationContexts[previous.id + ':' + previous.pick] ?? [previous.consequence, opening].join('\n');
}

export function eligiblePicks(id: string | null, who: string | null, previousId: string | null) {
  if (!id) return [];
  const scene = scenes[id];
  // Mid-route comparisons are authored for specific preceding scenes.
  const compare = previousId !== null && scene.compareAfter?.includes(previousId);
  return scene.choices.flatMap((_, pick) => !who || compare || choicePerson(scene, pick) === who ? [pick] : []);
}

export function choiceDetail(id: string, pick: number) {
  return scenes[id].choiceDetails?.[pick] ?? choiceConditions[id]?.[pick] ?? '';
}

export function choiceTransitionContext(step: Step, previous?: Step) {
  const following = step.following
    ?? (previous && afterEndScene(previous.id, previous.pick) === step.id ? previous.who : undefined);
  return following && following !== step.who ? choiceDetail(step.id, step.pick) : '';
}

export function actionLabel(id: string, pick: number) {
  return scenes[id].actionLabels?.[pick] ?? scenes[id].choices[pick][0];
}

export function sharedRouteSteps(first: Step[], second: Step[]) {
  let shared = 0;
  while (shared < Math.min(first.length, second.length)) {
    const a = first[shared];
    const b = second[shared];
    if (a.id !== b.id || a.pick !== b.pick || a.position !== b.position) break;
    shared++;
  }
  return shared;
}

export function routeEndpointTitle({ id, picks, steps }: ReturnType<typeof locate>) {
  if (id) {
    const scene = scenes[id];
    return (picks.length === 1 ? scene.guidedTitle : undefined) ?? scene.play?.title ?? scene.title;
  }
  const ending = steps.at(-1);
  if (!ending) return '';
  const scene = scenes[ending.id];
  return scene.resultTitles?.[ending.pick] ?? scene.closingTitle ?? actionLabel(ending.id, ending.pick);
}

export function locate(route: RoutePath) {
  let id = route[0]?.jump ?? null;
  let following: string | null = null;
  let previousId: string | null = null;
  const steps: Step[] = [];
  const visited = new Set<string>();

  for (let position = 1; position < route.length && id; position++) {
    const { pick } = route[position];
    if (pick === undefined) break;
    const scene = scenes[id];
    const [label, , consequence] = scene.choices[pick];
    const who = choicePerson(scene, pick);
    const picks = eligiblePicks(id, following, previousId);
    previousId = id;
    steps.push({ id, position, pick, picks, label, consequence, who, following });
    visited.add(id);
    const next = nextScene(id, pick);
    id = next && !visited.has(next) ? next : null;
    following = who;
  }

  return { id, steps, picks: eligiblePicks(id, following, previousId), following };
}

export function pickFromLegacyIndex(scene: Scene, pick: number) {
  return scene.choiceIds ? scene.choiceIds.indexOf(scene.legacyChoiceIds?.[pick] ?? '') : pick;
}

export function restorePath(savedPath: readonly { jump?: unknown; pick?: number; choiceId?: string }[], labels?: string[]) {
  const start = savedPath[0]?.jump;
  if (typeof start !== 'string' || !Object.hasOwn(scenes, start)) return [];
  const route: RouteEntry[] = [{ jump: start }];
  for (let position = 1; position < savedPath.length; position++) {
    const entry = savedPath[position];
    const { id, steps, picks } = locate(route);
    if (!id || entry?.jump !== undefined || typeof entry?.pick !== 'number') break;
    const scene = scenes[id];
    const pick = entry.choiceId === undefined
      ? pickFromLegacyIndex(scene, entry.pick)
      : scene.choiceIds?.indexOf(entry.choiceId) ?? -1;
    if (!picks.includes(pick)) break;
    const savedLabel = labels?.[steps.length];
    if (!scene.choiceIds && savedLabel && scene.choices[pick][0] !== savedLabel) break;
    route.push({ pick });
  }
  return route;
}

export function storyRoute(path: RoutePath, closed: boolean) {
  const route = locate(path);
  if (closed) return { ...route, revealed: null };
  const last = route.steps.at(-1);
  return { ...route, revealed: !route.id && last?.picks.length === 1 ? last : null };
}

export function canvasVisitScene(visit: CanvasVisit) {
  const route = locate(visit.path);
  const step = visit.chosen ? route.steps.at(-1) : undefined;
  const previous = (visit.chosen ? route.steps.at(-2) : route.steps.at(-1))
    ?? (visit.previousPath && locate(visit.previousPath).steps.at(-1));
  const id = step?.id ?? route.id;
  return { id, step, previous, picks: step?.picks ?? route.picks,
    startsSegment: step ? step.position === 1 : route.steps.length === 0 };
}

export function chaptersBeforeVisit(visits: CanvasVisit[], index: number) {
  const chapters: RoutePath[] = [];
  let visit = visits[index];
  while (visit) {
    let previous = visit.previousPath;
    if (!previous && visit.path.length > (visit.chosen ? 2 : 1)) {
      const firstAction = JSON.stringify(visit.path.slice(0, 2));
      for (let cursor = index - 1; cursor >= 0; cursor--) {
        const earlier = visits[cursor];
        if (earlier.chosen && JSON.stringify(earlier.path) === firstAction) {
          previous = earlier.previousPath;
          index = cursor;
          break;
        }
      }
    }
    if (!previous || locate(previous).id) break;
    chapters.push(previous);
    const previousKey = JSON.stringify(previous);
    while (--index >= 0 && (!visits[index].chosen || JSON.stringify(visits[index].path) !== previousKey)) {
      // Only a recorded choice from before this chapter can supply its predecessor.
    }
    visit = visits[index];
  }
  return chapters.reverse();
}

export function visitsFromPaths(paths: RoutePath[]) {
  const visits: CanvasVisit[] = [];
  for (const [index, path] of paths.entries()) {
    const previousPath = paths[index - 1];
    const { steps, id } = locate(path);
    for (const step of steps) {
      visits.push({
        path: path.slice(0, step.position + 1), chosen: true,
        ...(step.position === 1 && previousPath ? { previousPath } : {}),
      });
    }
    if (id) visits.push({ path, ...(!steps.length && previousPath ? { previousPath } : {}) });
  }
  return visits;
}
