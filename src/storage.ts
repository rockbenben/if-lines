import { entryGroups, experiencePacks, scenes } from './data.ts';
import { entries } from './directory.ts';
import { canvasVisitScene, locate, nextScene, restorePath, visitsFromPaths } from './routes.ts';
import type { AlternateRoute, CanvasVisit, Experience, JourneyProgress, Playthrough, RoutePath } from './types.ts';

const storageKey = 'ling-zou-yi-cheng:playthrough';
const storageVersion = 3;

interface Snapshot {
  modelContent?: { start: string | null; choices: string[]; closed: boolean };
  privateContent: {
    version: number;
    path: RoutePath;
    pack: string | null;
    closed: boolean;
    stageName: string;
    alternateRoute: AlternateRoute | null;
    previousPacks?: string[];
    completed?: Experience[];
    archivedPaths?: RoutePath[];
    archivedJourneys?: RoutePath[][];
    visits?: CanvasVisit[];
    returnPoint?: JourneyProgress | null;
    replaying?: boolean;
    playerChoices?: true;
    collegeTimeIncludesGameReset?: true;
    includesGameEngineSwitch?: true;
  };
}

interface WidgetHost {
  widgetState?: Snapshot;
  setWidgetState?: (snapshot: Snapshot) => unknown;
}

declare global {
  interface Window {
    openai?: WidgetHost;
  }
}

export function widgetHost() {
  const host = window.openai;
  return typeof host?.setWidgetState === 'function' ? host : null;
}

export function save(state: Playthrough) {
  const { path, pack, closed, stage, alternateRoute, previousPacks, completed, archivedPaths, archivedJourneys, visits,
    returnPoint, replaying } = state;
  const snapshot: Snapshot = {
    modelContent: { start: path[0]?.jump ?? null, choices: locate(path).steps.map(step => step.label), closed },
    privateContent: { version: storageVersion, path, pack, closed, stageName: entryGroups[stage][0],
      alternateRoute, previousPacks, completed, archivedPaths, archivedJourneys, visits, returnPoint, replaying,
      playerChoices: true, collegeTimeIncludesGameReset: true,
      includesGameEngineSwitch: true },
  };
  const serialized = JSON.stringify(snapshot);
  try {
    const host = widgetHost();
    if (host) {
      // The host receives a plain snapshot instead of Vue's reactive proxies.
      Promise.resolve(host.setWidgetState?.(JSON.parse(serialized))).catch(() => {});
    } else {
      localStorage.setItem(storageKey, serialized);
    }
  } catch {
    // Playing is still possible when the browser or host denies storage.
  }
}

export function readSnapshot(): Snapshot | undefined {
  try {
    return widgetHost()?.widgetState ?? JSON.parse(localStorage.getItem(storageKey) ?? 'null') ?? undefined;
  } catch {
    return undefined;
  }
}

function needsGameResetStep(path: RoutePath, previousCollegeTime: boolean) {
  // The old route from collegeTime went straight from the game choice to retakes.
  return previousCollegeTime && path[0]?.jump === 'collegeTime' && path[1]?.pick === 1 && path.length > 2;
}

function needsGameEngineSwitch(path: RoutePath, previousGameRoute: boolean) {
  const start = path[0]?.jump;
  return previousGameRoute && (start === 'learnGame' || start === 'leave') && path[1]?.pick === 0 && path.length > 2;
}

function restoreSavedPath(
  saved: RoutePath, legacy: boolean, previousCollegeTime: boolean, previousGameRoute: boolean, labels?: string[],
) {
  if (needsGameResetStep(saved, previousCollegeTime)) {
    saved = [...saved.slice(0, 2), { pick: 0 }, ...saved.slice(2)];
    if (labels) labels = [labels[0], scenes.uninstallCollegeGames.choices[0][0], ...labels.slice(1)];
  }
  if (needsGameEngineSwitch(saved, previousGameRoute)) {
    saved = [...saved.slice(0, 2), { pick: 0 }, ...saved.slice(2)];
    if (labels) labels = [labels[0], scenes.switchToUnityAfterDelisting.choices[0][0], ...labels.slice(1)];
  }
  const path = restorePath(saved, labels);
  const { id, picks } = locate(path);
  if (legacy && path.length === saved.length && id && picks.length &&
      (picks.length === 1 || scenes[id].play?.legacyFirstChoice) && !nextScene(id, picks[0])) {
    path.push({ pick: picks[0] });
  }
  return path;
}

function restoreExperience(
  saved: Experience & { closed?: boolean }, legacy: boolean, previousCollegeTime: boolean, previousGameRoute: boolean,
  labels?: string[],
): Experience {
  const pack = typeof saved.pack === 'string' && Object.hasOwn(experiencePacks, saved.pack) ? saved.pack : null;
  const path = restoreSavedPath(saved.path, legacy && saved.closed !== true, previousCollegeTime, previousGameRoute, labels);
  const alternate = saved.alternateRoute;
  let alternateRoute = null;
  if (path.length && Array.isArray(alternate?.path) && Number.isInteger(alternate.fork) &&
      alternate.fork >= 0 && alternate.fork < entries.length && typeof alternate.id === 'string' &&
      Object.hasOwn(scenes, alternate.id)) {
    const route = restoreSavedPath(alternate.path, legacy && alternate.closed !== true, previousCollegeTime, previousGameRoute);
    const inserted = needsGameResetStep(alternate.path, previousCollegeTime)
      || needsGameEngineSwitch(alternate.path, previousGameRoute);
    const fork = alternate.fork + (alternate.fork > 0 && inserted ? 1 : 0);
    if (route.length) alternateRoute = { ...alternate, path: route, fork, closed: alternate.closed === true };
  }
  return { path, pack, alternateRoute };
}

function legacyHousingChoice(saved: RoutePath, prefix: RoutePath) {
  // Older paths jumped from a family trip back to the earlier housing decision.
  if (saved.length !== prefix.length + 1) return null;
  const last = locate(prefix).steps.at(-1);
  if (last?.id !== 'distance' || last.pick !== 0) return null;
  const housing = restorePath([{ jump: 'settle' }, saved[prefix.length]]);
  return housing.length === 2 ? housing : null;
}

export function restore(snapshot?: Snapshot) {
  const saved = snapshot?.privateContent;
  if (saved?.version !== storageVersion || !Array.isArray(saved.path)) return null;
  const stage = entryGroups.findIndex(([name]) => name === saved.stageName);
  const legacy = saved.playerChoices !== true;
  const previousCollegeTime = saved.collegeTimeIncludesGameReset !== true;
  const previousGameRoute = saved.includesGameEngineSwitch !== true;
  const experience = restoreExperience(saved, legacy, previousCollegeTime, previousGameRoute, snapshot?.modelContent?.choices);
  const closed = saved.closed === true && locate(experience.path).steps.length > 0;
  const previousPacks = Array.isArray(saved.previousPacks)
    ? saved.previousPacks.filter(id => typeof id === 'string' && Object.hasOwn(experiencePacks, id)) : [];
  const archivedPaths: RoutePath[] = [];
  function preserveHousingChoice(previous: RoutePath, prefix: RoutePath) {
    const housing = legacyHousingChoice(previous, prefix);
    if (housing) archivedPaths.push(housing);
    return housing !== null;
  }
  preserveHousingChoice(saved.path, experience.path);
  if (saved.alternateRoute && experience.alternateRoute) {
    preserveHousingChoice(saved.alternateRoute.path, experience.alternateRoute.path);
  }
  function restoreCompleted(savedCompleted: Experience[] | undefined) {
    const completed: Experience[] = [];
    if (!Array.isArray(savedCompleted)) return completed;
    for (const entry of savedCompleted.slice(0, entries.length)) {
      if (!Array.isArray(entry?.path)) continue;
      const restored = restoreExperience(entry, legacy, previousCollegeTime, previousGameRoute);
      const { id, steps } = locate(restored.path);
      if (!id && steps.length) {
        completed.push(entry.endsPack === true ? { ...restored, endsPack: true } : restored);
      }
      preserveHousingChoice(entry.path, restored.path);
      if (entry.alternateRoute && restored.alternateRoute) {
        preserveHousingChoice(entry.alternateRoute.path, restored.alternateRoute.path);
      }
    }
    return completed;
  }
  const completed = experience.path.length ? restoreCompleted(saved.completed) : [];
  let returnPoint: JourneyProgress | null = null;
  if (Array.isArray(saved.returnPoint?.path)) {
    const restored = restoreExperience(saved.returnPoint, false, previousCollegeTime, previousGameRoute);
    if (restored.path.length) {
      returnPoint = {
        ...restored,
        closed: saved.returnPoint.closed === true && locate(restored.path).steps.length > 0,
        completed: restoreCompleted(saved.returnPoint.completed),
      };
    }
  }
  if (Array.isArray(saved.archivedPaths)) {
    for (const savedPath of saved.archivedPaths) {
      if (!Array.isArray(savedPath)) continue;
      const path = restoreSavedPath(savedPath, false, false, previousGameRoute);
      const adjustedLength = savedPath.length + Number(needsGameEngineSwitch(savedPath, previousGameRoute));
      if (path.length > 1 && !locate(path).id &&
          (path.length === adjustedLength || preserveHousingChoice(savedPath, path))) archivedPaths.push(path);
    }
  }
  const archivedJourneys: RoutePath[][] = [];
  if (Array.isArray(saved.archivedJourneys)) {
    for (const journey of saved.archivedJourneys) {
      if (!Array.isArray(journey) || !journey.length || journey.length > entries.length) continue;
      const restored = journey.map(path => Array.isArray(path) ? restorePath(path) : []);
      if (restored.every((path, index) => path.length > 1 && path.length === journey[index].length && !locate(path).id)) {
        archivedJourneys.push(restored);
      }
    }
  }
  // Earlier saves only kept a return point while the new route was active.
  const replaying = returnPoint !== null && saved.replaying !== false;
  const visits: CanvasVisit[] = [];
  if (Array.isArray(saved.visits)) {
    for (const item of saved.visits) {
      if (!Array.isArray(item?.path)) continue;
      const path = restorePath(item.path);
      if (!path.length || path.length !== item.path.length || (item.chosen && path.length < 2)) continue;
      const visit: CanvasVisit = { path };
      if (item.chosen === true) visit.chosen = true;
      if (Array.isArray(item.previousPath)) {
        const previous = restorePath(item.previousPath);
        if (previous.length > 1 && previous.length === item.previousPath.length) visit.previousPath = previous;
      }
      if (canvasVisitScene(visit).id) visits.push(visit);
    }
  } else {
    const latest = [...completed, experience];
    const parked = returnPoint ? [...returnPoint.completed, returnPoint] : [];
    const seen = new Set<string>();
    const collect = (paths: RoutePath[]) => visits.push(...visitsFromPaths(paths.filter(path => {
      const key = JSON.stringify(path);
      if (!path.length || seen.has(key)) return false;
      seen.add(key);
      return true;
    })));
    for (const journey of archivedJourneys) collect(journey);
    for (const path of archivedPaths) collect([path]);
    collect((replaying ? parked : latest).flatMap(entry => [entry.path, entry.alternateRoute?.path ?? []]));
    collect((replaying ? latest : parked).flatMap(entry => [entry.path, entry.alternateRoute?.path ?? []]));
  }
  return { ...experience, stage, closed, previousPacks, completed, archivedPaths, archivedJourneys, visits, returnPoint, replaying };
}

export function snapshotFromEvent(event: Event) {
  return (event as CustomEvent<{ globals?: { widgetState?: Snapshot } }>).detail?.globals?.widgetState;
}
