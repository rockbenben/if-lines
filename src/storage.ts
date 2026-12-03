import { entryGroups, experiencePacks, scenes } from './data.ts';
import { entries } from './directory.ts';
import { canvasVisitScene, locate, nextScene, pickFromLegacyIndex, restorePath, visitsFromPaths } from './routes.ts';
import type { AlternateRoute, CanvasVisit, Experience, JourneyProgress, Playthrough, RouteEntry, RoutePath, SavedRoute } from './types.ts';

const storageKey = 'ling-zou-yi-cheng:playthrough';
const storageVersion = 3;

interface Snapshot {
  modelContent?: { start: string | null; choices: string[]; closed: boolean };
  privateContent: {
    version: number;
    path: RoutePath;
    pack: string | null;
    closed: boolean;
    openingPerson?: string | null;
    stageName: string;
    alternateRoute: AlternateRoute | null;
    previousPacks?: string[];
    completed?: Experience[];
    archivedPaths?: RoutePath[];
    archivedJourneys?: RoutePath[][];
    visits?: CanvasVisit[];
    returnPoint?: JourneyProgress | null;
    replaying?: boolean;
    savedRoutes?: SavedRoute[];
    activeRouteId?: number;
    lastRouteId?: number | null;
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

function savePath(path: RoutePath, steps = locate(path).steps): RoutePath {
  let saved: RouteEntry[] | undefined;
  for (const { id, pick, position } of steps) {
    const choiceId = scenes[id].choiceIds?.[pick];
    if (choiceId === undefined) continue;
    saved ??= [...path];
    saved[position] = { pick, choiceId };
  }
  return saved ?? path;
}

function saveExperience<T extends Experience>(experience: T): T {
  const { path, alternateRoute } = experience;
  return {
    ...experience,
    path: savePath(path),
    alternateRoute: alternateRoute && { ...alternateRoute, path: savePath(alternateRoute.path) },
  };
}

export function save(state: Playthrough) {
  const { path, pack, closed, stage, alternateRoute, previousPacks, completed, archivedPaths, archivedJourneys, visits,
    savedRoutes, activeRouteId, lastRouteId } = state;
  const steps = locate(path).steps;
  const snapshot: Snapshot = {
    modelContent: { start: path[0]?.jump ?? null, choices: steps.map(step => step.label), closed },
    privateContent: {
      version: storageVersion,
      path: savePath(path, steps),
      pack, closed, openingPerson: state.openingPerson ?? undefined, stageName: entryGroups[stage][0],
      alternateRoute: alternateRoute && { ...alternateRoute, path: savePath(alternateRoute.path) },
      previousPacks,
      completed: completed.map(saveExperience),
      archivedPaths: archivedPaths.map(path => savePath(path)),
      archivedJourneys: archivedJourneys.map(journey => journey.map(path => savePath(path))),
      visits: visits.map(({ path, previousPath, chosen }) => ({
        path: savePath(path), previousPath: previousPath && savePath(previousPath), chosen,
      })),
      savedRoutes: savedRoutes.map(({ id, progress }) => ({
        id, progress: { ...saveExperience(progress), completed: progress.completed.map(saveExperience) },
      })),
      activeRouteId, lastRouteId,
      playerChoices: true, collegeTimeIncludesGameReset: true, includesGameEngineSwitch: true,
    },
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
  if (legacy && path.length === saved.length && id && picks.length) {
    const scene = scenes[id];
    const implicitPick = picks.length === 1 ? picks[0]
      : scene.play?.legacyFirstChoice
        ? (scene.choiceIds ? pickFromLegacyIndex(scene, 0) : picks[0])
        : undefined;
    if (implicitPick !== undefined && picks.includes(implicitPick) && !nextScene(id, implicitPick)) {
      path.push({ pick: implicitPick });
    }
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
    for (const entry of savedCompleted) {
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
  function restoreOpeningPerson(path: RoutePath, person: unknown) {
    const start = path[0]?.jump;
    const cast = start && scenes[start].perspectives;
    return path.length === 1 && cast && typeof person === 'string' && Object.hasOwn(cast, person)
      ? person : null;
  }
  function restoreProgress(progress?: JourneyProgress | null) {
    if (!Array.isArray(progress?.path)) return null;
    const restored = restoreExperience(progress, false, previousCollegeTime, previousGameRoute);
    if (!restored.path.length) return null;
    return {
      ...restored,
      openingPerson: restoreOpeningPerson(restored.path, progress.openingPerson),
      closed: progress.closed === true && locate(restored.path).steps.length > 0,
      completed: restoreCompleted(progress.completed),
    };
  }
  const returnPoint = restoreProgress(saved.returnPoint);
  const replaying = returnPoint !== null && saved.replaying !== false;
  const validId = (id: unknown): id is number => typeof id === 'number' && Number.isSafeInteger(id) && id >= 0;
  const activeRouteId = validId(saved.activeRouteId) ? saved.activeRouteId : Number(replaying);
  const ids = new Set([activeRouteId]);
  const savedRoutes: SavedRoute[] = [];
  if (Array.isArray(saved.savedRoutes)) {
    for (const item of saved.savedRoutes) {
      if (!validId(item?.id) || ids.has(item.id)) continue;
      const progress = restoreProgress(item.progress);
      if (!progress) continue;
      savedRoutes.push({ id: item.id, progress });
      ids.add(item.id);
    }
  } else if (returnPoint) {
    savedRoutes.push({ id: Number(!replaying), progress: returnPoint });
  }
  const lastRouteId = savedRoutes.find(item => item.id === saved.lastRouteId)?.id ?? savedRoutes.at(-1)?.id ?? null;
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
    for (const { progress } of savedRoutes) {
      collect([...progress.completed, progress].flatMap(entry => [entry.path, entry.alternateRoute?.path ?? []]));
    }
  }
  return { ...experience, openingPerson: restoreOpeningPerson(experience.path, saved.openingPerson),
    stage, closed, previousPacks, completed, archivedPaths, archivedJourneys, visits, savedRoutes, activeRouteId, lastRouteId };
}

export function snapshotFromEvent(event: Event) {
  return (event as CustomEvent<{ globals?: { widgetState?: Snapshot } }>).detail?.globals?.widgetState;
}
