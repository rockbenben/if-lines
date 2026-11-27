<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, reactive, ref } from 'vue';
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  BookOpen,
  ChevronDown,
  Ellipsis,
  GitBranch,
  GitCompareArrows,
  History,
  Library,
  MapPin,
  Moon,
  NotebookText,
  CirclePause,
  RotateCcw,
  Route,
  ScrollText,
  Sun,
  Undo2,
  X,
} from '@lucide/vue';
import ChoiceCard from './ChoiceCard.vue';
import Directory from './Directory.vue';
import ExperiencePack from './ExperiencePack.vue';
import FlowCanvasMap from './FlowCanvasMap.vue';
import FlowRibbon from './FlowRibbon.vue';
import FlowTransitionLayer, { type FlowGhost } from './FlowTransitionLayer.vue';
import FluidBackdrop from './FluidBackdrop.vue';
import SceneImage from './SceneImage.vue';
import SourceList from './SourceList.vue';
import { comparisonNotes, experiencePacks, people, scenes } from './data.ts';
import { entryById, hasOpeningsAfterComparison, nextExperience, packIdsForExperience, packStages, relatedExperience, suggestedExperiences } from './directory.ts';
import { actionLabel, afterEndScene, chaptersBeforeVisit, choiceDetail, choicePerson, locate, narrativeForScene, routeEndpointTitle, sharedRouteSteps, storyRoute, visitsFromPaths } from './routes.ts';
import { getSceneArtwork, sceneAtmosphere } from './sceneVisuals.ts';
import { readSnapshot, restore, save, snapshotFromEvent, widgetHost } from './storage.ts';
import type { CanvasVisit, Experience, JourneyProgress, Playthrough, RoutePath, Step } from './types.ts';

const THEME_KEY = 'ling-zou-yi-cheng:theme';

const state = reactive<Playthrough>({
  path: [], pack: null, closed: false, stage: 0, alternateRoute: null, previousPacks: [], completed: [], archivedPaths: [],
  archivedJourneys: [], visits: [], savedRoutes: [], activeRouteId: 0, lastRouteId: null,
});
const route = computed(() => storyRoute(state.path, state.closed));
const pack = computed(() => state.pack ? experiencePacks[state.pack] : null);
const start = computed(() => state.path[0]?.jump);
const inStory = computed(() => Boolean(state.path.length));
const browsingDirectory = ref(false);
const previewPackId = ref<string | null>(null);
const trackPackId = computed(() => previewPackId.value ?? (!inStory.value ? state.pack : null));
const trackPack = computed(() => trackPackId.value ? experiencePacks[trackPackId.value] : null);
const trackStages = computed(() => trackPackId.value ? packStages.get(trackPackId.value)! : []);
const home = computed(() => browsingDirectory.value || (!trackPack.value && !inStory.value));
const playing = computed(() => !home.value && !trackPack.value && inStory.value);
const last = computed(() => route.value.steps.at(-1));
const atEnd = computed(() => inStory.value && !route.value.id);
const finishedJourney = computed(() => state.closed && atEnd.value);
const packCompleted = computed(() => state.completed.slice(state.completed.findLastIndex(({ endsPack }) => endsPack) + 1));
const journeyPaths = computed(() => [...packCompleted.value.map(({ path }) => path), state.path]);
const canvasPaths = computed(() => [...state.completed.map(({ path }) => path), state.path]);
const replayVisits = computed(() => visitsFromPaths(canvasPaths.value));
const archivedPackOpen = ref<number>();
const activePack = ref<InstanceType<typeof ExperiencePack>>();
const previousEnding = computed(() => {
  const previous = packCompleted.value.at(-1);
  return previous && locate(previous.path).steps.at(-1);
});
const completedSteps = computed(() => state.completed.flatMap(({ path }) => locate(path).steps));
const packCompletedSteps = computed(() => packCompleted.value.flatMap(({ path }) => locate(path).steps));
const reviewSteps = computed(() => finishedJourney.value
  ? [...packCompletedSteps.value, ...route.value.steps] : route.value.steps);
const samePersonBridge = computed(() => {
  const previous = previousEnding.value;
  return previous && afterEndScene(previous.id, previous.pick) === start.value ? previous : undefined;
});
const carryover = computed(() => !last.value ? samePersonBridge.value : undefined);
const evidenceStep = computed(() => last.value ?? carryover.value);
const resultStep = computed(() => !state.closed || atEnd.value ? last.value : undefined);
const visibleSceneId = computed(() => route.value.revealed?.id ?? route.value.id);
const scene = computed(() => {
  if (visibleSceneId.value) return scenes[visibleSceneId.value];
  const ended = last.value && scenes[last.value.id];
  return ended?.play ? ended : null;
});
const mediaId = computed(() => visibleSceneId.value ?? last.value?.id);
const activeVisualSceneId = computed(() => mediaId.value ?? start.value ?? '');
const activeStage = computed(() => activeVisualSceneId.value ? entryById.get(activeVisualSceneId.value)?.stage : undefined);
const stageAtmosphere = computed(() => sceneAtmosphere(activeVisualSceneId.value, activeStage.value));
const hasSceneArtwork = computed(() => Boolean(mediaId.value && !state.closed && getSceneArtwork(mediaId.value)));
const ribbonSteps = computed(() => [...completedSteps.value, ...route.value.steps]);
const canvasMapOpen = ref(false);
const canvasFocus = ref<{ index: number } | null>(null);
const retainedCanvasExpanded = ref<boolean>();
const lastSavedRoute = computed(() => state.savedRoutes.find(({ id }) => id === state.lastRouteId) ?? state.savedRoutes.at(-1));
const canvasAlternateRoute = computed(() => {
  const alternate = state.alternateRoute;
  return alternate && !state.savedRoutes.some(({ progress }) => progressKey(progress) === progressKey({
    ...state, path: alternate.path, closed: alternate.closed,
  })) ? alternate : null;
});
const hasEarlierJourneys = computed(() => {
  const liveStarts = new Set([
    ...canvasPaths.value.map(path => path[0]?.jump),
    ...state.savedRoutes.flatMap(({ progress }) => [...progress.completed, progress].map(({ path }) => path[0]?.jump)),
  ]);
  return state.visits.some(visit => !liveStarts.has(visit.path[0]?.jump));
});

function openCanvasAt(index: number) {
  canvasFocus.value = { index };
  canvasMapOpen.value = true;
}

function toggleCanvasMap() {
  canvasFocus.value = null;
  if (canvasMapOpen.value) {
    closeCanvasMap();
  } else {
    stageDrawerOpen.value = false;
    canvasMapOpen.value = true;
  }
}

function closeCanvasMap() {
  canvasMapOpen.value = false;
  void nextTick(() => heading.value?.focus({ preventScroll: true }));
}
const flowGhost = ref<FlowGhost | null>(null);
const flowMotionClass = ref<'' | 'flow-enter-forward' | 'flow-enter-backward' | 'flow-enter-branch'>('');
const fluidSurgeKey = ref(0);
const choiceHovering = ref(false);
const flowViewportRef = ref<HTMLElement>();
let flowSeq = 0;
let flowTimer: number | undefined;

const heading = ref<HTMLElement>();
const stageDrawerOpen = ref(false);
const toolsOpen = ref(false);
const stepEvidenceOpen = ref(false);
const endingOpen = ref(false);
const navigationOpen = ref(false);
const comparisonOpen = ref(false);
const journalOpen = ref(false);
const stepEvidenceRef = ref<HTMLDetailsElement>();
const endingRef = ref<HTMLDetailsElement>();
const historyRef = ref<HTMLOListElement>();
const comparisonRef = ref<HTMLDetailsElement>();
const journalRef = ref<HTMLDetailsElement>();

const systemDark = ref(
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)').matches
    : false,
);
const themePreference = ref<'light' | 'dark' | null>(null);
const isDark = computed(() => themePreference.value ? themePreference.value === 'dark' : systemDark.value);

function applyTheme(preference: 'light' | 'dark' | null) {
  themePreference.value = preference;
  if (typeof document === 'undefined') return;
  if (preference) document.documentElement.dataset.theme = preference;
  else delete document.documentElement.dataset.theme;
}

function toggleTheme() {
  const next = isDark.value ? 'light' : 'dark';
  applyTheme(next);
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // Ignore storage errors in restricted hosts.
  }
}

const resultCaption = computed(() => {
  const step = last.value;
  if (!step || !atEnd.value) return '';
  const result = scenes[step.id];
  return result.resultTitles?.[step.pick] ?? result.closingTitle ?? '';
});
const question = computed(() => home.value ? '你想走进哪段人生？'
  : trackPack.value ? trackPack.value.title
  : state.closed && !atEnd.value ? '在这里停一停'
  : atEnd.value ? resultCaption.value || (last.value ? actionLabel(last.value.id, last.value.pick) : '')
  : (route.value.picks.length === 1 ? scene.value?.guidedTitle : undefined)
    ?? scene.value?.play?.title ?? scene.value?.title ?? '');
const canvasTitle = computed(() => state.closed && !atEnd.value
  ? scene.value?.play?.title ?? scene.value?.title ?? question.value : question.value);
const resumeLabel = computed(() => {
  const saved = lastSavedRoute.value?.progress;
  if (!saved) return '';
  const endpoint = locate(saved.path);
  const title = routeEndpointTitle(endpoint);
  if (title !== routeEndpointTitle(route.value)) return `继续 · ${title}`;
  const activeSteps = [...completedSteps.value, ...route.value.steps];
  const savedSteps = [...saved.completed.flatMap(({ path }) => locate(path).steps), ...endpoint.steps];
  const shared = sharedRouteSteps(activeSteps, savedSteps);
  const choice = savedSteps[shared];
  if (choice && choice.id === activeSteps[shared]?.id) return `继续 · ${actionLabel(choice.id, choice.pick)}`;
  const previous = saved.completed.at(-1)?.path;
  const currentPrevious = state.completed.at(-1)?.path;
  if (JSON.stringify(previous) !== JSON.stringify(currentPrevious)) {
    return previous ? `继续 · ${title}（接在「${routeEndpointTitle(locate(previous))}」之后）`
      : `继续 · ${title}（独立开始）`;
  }
  return `继续 · ${title}`;
});

const comparisonNote = computed(() => route.value.id && route.value.picks.length > 1
  ? comparisonNotes[route.value.id] : undefined);

const chapterCut = computed(() => Boolean(previousEnding.value && !samePersonBridge.value && state.path.length === 1));

const context = computed(() => route.value.id
  ? narrativeForScene(route.value.id, last.value ?? previousEnding.value, !last.value)
  : '');

const hideStoryTitle = computed(() => atEnd.value ? !resultCaption.value
  : !state.closed && Boolean(context.value && scene.value?.guidedTitle) && route.value.picks.length === 1);

function handoffPerson(id: string, pick: number, following: string | null) {
  const person = choicePerson(scenes[id], pick);
  return following && following !== person ? people[person][0] : undefined;
}

function stepHandoff(step: Step, pick = step.pick) {
  return handoffPerson(step.id, pick, step.following ?? samePersonBridge.value?.who ?? scenes[step.id].who);
}

const choices = computed(() => {
  const { id, picks } = route.value;
  if (!id || state.closed) return [];
  return picks.map(pick => ({ pick, label: actionLabel(id, pick), detail: choiceDetail(id, pick) }));
});

const endings = computed(() => {
  const { steps } = route.value;
  const lastHandoff = steps.findLastIndex(step => step.following && step.who !== step.following);
  const results = new Map<string, string>();
  for (const { id, who } of steps.slice(Math.max(0, lastHandoff))) {
    results.set(who, scenes[id].ending ?? people[who][2]);
  }
  return results;
});

function uniquePaths(paths: RoutePath[]) {
  return new Map(paths.map(path => [JSON.stringify(path), path]));
}

const journal = computed(() => Array.from(
  uniquePaths([...state.archivedPaths, ...state.completed.map(({ path }) => path)]),
  ([key, path]) => ({ key, title: scenes[path[0].jump!].title, steps: locate(path).steps }),
));
const savedPacks = computed(() => state.archivedJourneys.map(paths => {
  const first = scenes[paths[0][0].jump!];
  const ending = locate(paths.at(-1)!).steps.at(-1)!;
  return { paths, label: first.title + ' · ' + actionLabel(ending.id, ending.pick) };
}));
const playedScenes = computed(() => new Set([...packCompletedSteps.value, ...route.value.steps].map(step => step.id)));
const currentPacks = computed(() => start.value ? packIdsForExperience(state.pack, start.value) : []);
const nextInJourney = computed(() => {
  if (!atEnd.value || !last.value) return null;
  return nextExperience(last.value, currentPacks.value, playedScenes.value);
});
const continuation = computed(() => state.closed ? null : nextInJourney.value);
const nextPreview = computed(() => {
  const next = continuation.value;
  if (!next) return null;
  const nextScene = scenes[next.id];
  return (nextScene.choices.length === 1 ? nextScene.guidedTitle : undefined)
    ?? nextScene.play?.title ?? nextScene.title;
});
const relatedPreview = computed(() => {
  if (!atEnd.value || !last.value || nextInJourney.value) return null;
  const next = relatedExperience(last.value, currentPacks.value, playedScenes.value);
  if (!next) return null;
  const target = scenes[next.id];
  const options = target.choices.flatMap((_, pick) => knownChoices.value.has(next.id + ':' + pick) ? [] : [{
    pick,
    label: actionLabel(next.id, pick),
    detail: choiceDetail(next.id, pick),
  }]);
  if (!options.length) return null;
  return {
    ...next,
    title: (target.choices.length === 1 ? target.guidedTitle : undefined) ?? target.play?.title ?? target.title,
    context: target.chapterOpening ?? target.text,
    note: comparisonNotes[next.id],
    options,
  };
});

const nextStories = computed(() => {
  const ending = last.value;
  if (!atEnd.value || !ending || nextInJourney.value || relatedPreview.value) return [];
  const fork = untriedEndingFork.value;
  if (fork?.step.id === ending.id && hasOpeningsAfterComparison(ending.id)) return [];
  const visitedScenes = new Set(historySteps.value.map(step => step.id));
  const playedChoices = new Set([...knownChoices.value, ...ribbonSteps.value.map(step => step.id + ':' + step.pick)]);
  const suggestions = suggestedExperiences(ending, currentPacks.value, playedScenes.value, visitedScenes, playedChoices);
  if (fork && suggestions.every(option =>
    option.revisit || (option.pick !== undefined && option.id === fork.step.id))) return [];
  return suggestions;
});

const canvasNext = computed(() => {
  if (state.closed) return [];
  if (continuation.value && nextPreview.value) {
    return [{ id: continuation.value.id, title: nextPreview.value, detail: '下一幕', advance: continueExperience }];
  }
  const related = relatedPreview.value;
  if (related) {
    return related.options.map(option => ({ id: related.id, title: related.title, detail: option.label,
      advance: () => followSuggestedScene(related.packId, related.id, option.pick) }));
  }
  return nextStories.value.map(option => ({ id: option.id, title: option.label, detail: option.detail,
    advance: () => followSuggestedScene(option.packId, option.id, option.pick) }));
});

const savedComparison = computed(() => {
  const paths = atEnd.value ? [...state.archivedPaths, state.path] : state.archivedPaths;
  const byScene = new Map<string, Map<number, Step>>();
  for (const path of paths) {
    const step = locate(path).steps.at(-1);
    if (!step || !hasOpeningsAfterComparison(step.id)) continue;
    const options = byScene.get(step.id) ?? new Map<number, Step>();
    options.set(step.pick, step);
    byScene.set(step.id, options);
  }
  for (const [id, options] of [...byScene].reverse()) {
    if (options.size === scenes[id].choices.length) return { id, steps: [...options.values()] };
  }
  return null;
});
const hasComparison = computed(() => Boolean(state.alternateRoute || savedComparison.value));

const comparisonTitle = computed(() => {
  const alternate = state.alternateRoute;
  if (!alternate) return savedComparison.value ? scenes[savedComparison.value.id].title : '';
  return pack.value && start.value !== alternate.path[0]?.jump ? pack.value.title : scenes[alternate.id].title;
});
const comparedRoutes = computed(() => {
  const alternate = state.alternateRoute;
  if (!alternate) {
    return (savedComparison.value?.steps ?? []).map(step => ({
      label: people[step.who][0], played: [step], status: '',
    }));
  }
  return [
    { label: '当前路线', ...route.value, closed: state.closed },
    { label: '另一条路线', ...storyRoute(alternate.path, alternate.closed), closed: alternate.closed },
  ].map(({ label, id, steps, closed }) => ({
    label,
    played: steps.slice(alternate.fork),
    status: closed ? '已暂停' : id ? '接下来：' + scenes[id].title : '这条路线到这里',
  }));
});

const latestForkStep = computed(() => {
  const idx = route.value.steps.findLastIndex(step => step.picks.length > 1);
  return idx >= 0 ? { index: idx, step: route.value.steps[idx] } : null;
});

const historyPaths = computed(() => state.alternateRoute
  ? [...state.archivedPaths, state.alternateRoute.path] : state.archivedPaths);
const historySteps = computed(() => historyPaths.value.flatMap(path => locate(path).steps));
const knownChoices = computed(() => new Set(historySteps.value.map(step => step.id + ':' + step.pick)));
const untriedEndingFork = computed(() => {
  const fork = latestForkStep.value;
  if (!atEnd.value || !fork) return null;
  const picks = otherPicks(fork.step).filter(pick => !knownChoices.value.has(fork.step.id + ':' + pick));
  return picks.length ? { ...fork, picks } : null;
});

const endingAlternative = computed(() => {
  const fork = untriedEndingFork.value;
  if (!fork || nextInJourney.value || relatedPreview.value || nextStories.value.length) {
    return null;
  }
  const target = scenes[fork.step.id];
  return { ...fork, question: target.play?.title ?? target.title };
});

const showAlternativeShortcut = computed(() => !state.closed && !endingAlternative.value
  && (atEnd.value ? Boolean(untriedEndingFork.value) : Boolean(latestForkStep.value)));

const canStepBack = computed(() => !state.closed && Boolean(last.value || state.completed.length));
const hasQuickActions = computed(() => playing.value && Boolean(
  canStepBack.value
  || (evidenceStep.value && !state.closed)
  || (atEnd.value && !state.closed && last.value)
  || showAlternativeShortcut.value
  || hasComparison.value
  || journal.value.length,
));

function restoreState(snapshot: Parameters<typeof restore>[0]) {
  const restored = restore(snapshot);
  if (restored) {
    Object.assign(state, { ...restored, stage: restored.stage >= 0 ? restored.stage : state.stage });
    toolsOpen.value = state.closed;
    endingOpen.value = state.closed;
    stageDrawerOpen.value = state.closed;
  }
}
function handleHostState(event: Event) {
  if (widgetHost()) restoreState(snapshotFromEvent(event));
}
restoreState(readSnapshot());

let mediaQuery: MediaQueryList | undefined;
function handleMediaChange(event: MediaQueryListEvent) {
  systemDark.value = event.matches;
}

function handleGlobalEscape(event: KeyboardEvent) {
  if (event.key === 'Escape' && playing.value && stageDrawerOpen.value && !canvasMapOpen.value) {
    event.preventDefault();
    stageDrawerOpen.value = false;
  }
}

onMounted(() => {
  try {
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme === 'light' || savedTheme === 'dark') applyTheme(savedTheme);
  } catch {
    // Ignore storage errors in restricted hosts.
  }
  if (typeof window.matchMedia === 'function') {
    mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    mediaQuery.addEventListener('change', handleMediaChange);
  }
  window.addEventListener('openai:set_globals', handleHostState);
  window.addEventListener('keydown', handleGlobalEscape);
  if (inStory.value) heading.value?.focus({ preventScroll: true });
});
onUnmounted(() => {
  window.removeEventListener('openai:set_globals', handleHostState);
  window.removeEventListener('keydown', handleGlobalEscape);
  mediaQuery?.removeEventListener('change', handleMediaChange);
  clearFlowMotion();
});

function clearFlowMotion() {
  if (flowTimer !== undefined) {
    window.clearTimeout(flowTimer);
    flowTimer = undefined;
  }
  flowGhost.value = null;
  flowMotionClass.value = '';
}

function triggerFlow(direction: 'forward' | 'backward' | 'branch', chosenLabel: string, event?: MouseEvent) {
  if (!playing.value || !activeVisualSceneId.value) return;
  if (flowTimer !== undefined) window.clearTimeout(flowTimer);
  fluidSurgeKey.value += 1;
  choiceHovering.value = false;

  let originX: number | undefined;
  let originY: number | undefined;
  if (event?.currentTarget instanceof HTMLElement && flowViewportRef.value) {
    const vp = flowViewportRef.value.getBoundingClientRect();
    const btn = event.currentTarget.getBoundingClientRect();
    if (vp.width > 0 && vp.height > 0) {
      originX = ((btn.left + btn.width * 0.55 - vp.left) / vp.width) * 100;
      originY = ((btn.top + btn.height * 0.5 - vp.top) / vp.height) * 100;
    }
  }

  flowGhost.value = {
    id: ++flowSeq,
    sceneId: activeVisualSceneId.value,
    title: question.value,
    chosenLabel,
    direction,
    stage: activeStage.value,
    originX,
    originY,
  };
  flowMotionClass.value = `flow-enter-${direction}`;
  flowTimer = window.setTimeout(() => {
    flowGhost.value = null;
    flowMotionClass.value = '';
    flowTimer = undefined;
  }, 780);
}

function updateRoute() {
  const currentKey = progressKey(state);
  const matching = state.savedRoutes.find(({ progress }) => progressKey(progress) === currentKey);
  if (matching) {
    state.activeRouteId = matching.id;
    state.alternateRoute ??= matching.progress.alternateRoute;
    state.savedRoutes = state.savedRoutes.filter(route => route.id !== matching.id);
    if (state.lastRouteId === matching.id) state.lastRouteId = state.savedRoutes.at(-1)?.id ?? null;
  }
  stageDrawerOpen.value = state.closed;
  toolsOpen.value = state.closed;
  stepEvidenceOpen.value = false;
  endingOpen.value = state.closed;
  navigationOpen.value = false;
  comparisonOpen.value = false;
  journalOpen.value = false;
  archivedPackOpen.value = undefined;
  save(state);
  void nextTick(() => {
    if (!canvasMapOpen.value) heading.value?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  });
}

function recordCanvasVisit(chosen = false) {
  const path = [...state.path];
  const previousPath = path.length <= (chosen ? 2 : 1) ? state.completed.at(-1)?.path : undefined;
  const visit: CanvasVisit = { path, ...(previousPath ? { previousPath: [...previousPath] } : {}) };
  if (chosen) {
    visit.chosen = true;
    const lastVisit = state.visits.at(-1);
    if (lastVisit && !lastVisit.chosen && JSON.stringify(lastVisit.path) === JSON.stringify(path.slice(0, -1))) {
      state.visits.splice(-1, 1, visit);
    } else {
      state.visits.push(visit);
    }
    if (route.value.id) recordCanvasVisit();
  } else {
    state.visits.push(visit);
  }
}

function startRoute(id: string | null, startId: string, pick?: number, keepJourney = false) {
  if (keepJourney) {
    parkComparisonRoute();
  } else if ((state.savedRoutes.length || state.alternateRoute) && state.path.length) {
    parkComparisonRoute();
    parkProgress(state.activeRouteId, captureProgress());
    state.activeRouteId = nextRouteId();
  }
  const completed: Experience[] = keepJourney && atEnd.value
    ? [...state.completed, { ...copyExperience(state), endsPack: true }] : [];
  if (atEnd.value && (state.closed || !nextInJourney.value)) archiveJourney();
  const finished = state.completed.map(({ path }) => path);
  if (atEnd.value) finished.push(state.path);
  const alternate = state.alternateRoute;
  if (alternate && alternate.path.length > 1 && !locate(alternate.path).id) finished.push(alternate.path);
  if (finished.length) {
    state.archivedPaths = Array.from(uniquePaths([...state.archivedPaths, ...finished]).values());
  }
  previewPackId.value = null;
  browsingDirectory.value = false;
  canvasFocus.value = null;
  clearFlowMotion();
  state.pack = id;
  state.path = pick === undefined ? [{ jump: startId }] : [{ jump: startId }, { pick }];
  state.closed = false;
  state.alternateRoute = null;
  state.previousPacks = [];
  state.completed = completed;
  recordCanvasVisit(pick !== undefined);
  updateRoute();
}

function followSuggestedScene(packId: string | null, sceneId: string, pick?: number) {
  if (atEnd.value) startRoute(packId, sceneId, pick, true);
}

function openPack(id: string) {
  const { tracks } = experiencePacks[id];
  if (tracks.length === 1) {
    startRoute(id, tracks[0][0]);
    return;
  }
  browsingDirectory.value = false;
  canvasMapOpen.value = false;
  clearFlowMotion();
  previewPackId.value = id;
  journalOpen.value = false;
  void nextTick(() => heading.value?.focus());
}

function browseDirectory(open: boolean) {
  previewPackId.value = null;
  browsingDirectory.value = open;
  if (open) canvasMapOpen.value = false;
  journalOpen.value = false;
  if (open) {
    stageDrawerOpen.value = false;
    toolsOpen.value = false;
    stepEvidenceOpen.value = false;
    endingOpen.value = false;
    navigationOpen.value = false;
    comparisonOpen.value = false;
  } else {
    toolsOpen.value = state.closed;
    endingOpen.value = state.closed;
    stageDrawerOpen.value = state.closed;
  }
  void nextTick(() => heading.value?.focus());
}

function choose(pick: number, event?: MouseEvent) {
  const chosenLabel = route.value.id ? actionLabel(route.value.id, pick) : '';
  canvasFocus.value = null;
  if (!canvasMapOpen.value) triggerFlow('forward', chosenLabel, event);
  state.path.push({ pick });
  recordCanvasVisit(true);
  updateRoute();
}

function chooseByKey(event: KeyboardEvent) {
  if (canvasMapOpen.value) return;
  if (choices.value.length < 2 || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (!/^[1-9]$/.test(event.key)) return;
  const choice = choices.value[Number(event.key) - 1];
  if (!choice) return;
  event.preventDefault();
  choose(choice.pick);
}

function continueExperience(event?: MouseEvent) {
  const next = continuation.value;
  if (!next) return;
  canvasFocus.value = null;
  if (!canvasMapOpen.value) triggerFlow('forward', nextPreview.value ?? '继续下一段', event);
  parkComparisonRoute();
  state.completed.push({ path: state.path, pack: state.pack, alternateRoute: state.alternateRoute });
  state.pack = next.packId;
  state.path = [{ jump: next.id }];
  state.alternateRoute = null;
  recordCanvasVisit();
  updateRoute();
}

function back() {
  if (!canStepBack.value) return;
  canvasMapOpen.value = false;
  triggerFlow('backward', '退回上一幕');
  state.path.pop();
  if (!state.path.length || (state.alternateRoute && route.value.steps.length < state.alternateRoute.fork)) {
    state.alternateRoute = null;
  }
  if (!state.path.length) {
    const previous = state.completed.pop();
    if (previous) {
      state.path = previous.path;
      state.pack = previous.pack;
      state.alternateRoute = previous.alternateRoute;
    }
  }
  updateRoute();
}

function copyExperience({ path, pack, alternateRoute, endsPack }: Experience): Experience {
  return {
    path: [...path],
    pack,
    alternateRoute: alternateRoute && { ...alternateRoute, path: [...alternateRoute.path] },
    ...(endsPack ? { endsPack } : {}),
  };
}

function captureProgress(): JourneyProgress {
  return { ...copyExperience(state), closed: state.closed, completed: state.completed.map(copyExperience) };
}

function nextRouteId() {
  return Math.max(state.activeRouteId, ...state.savedRoutes.map(({ id }) => id)) + 1;
}

function progressKey({ path, completed, closed }: JourneyProgress) {
  return JSON.stringify([completed.map(chapter => chapter.path), path, closed]);
}

function parkProgress(id: number, progress: JourneyProgress) {
  const key = progressKey(progress);
  const duplicate = state.savedRoutes.find(route => progressKey(route.progress) === key);
  if (duplicate) {
    state.lastRouteId = duplicate.id;
  } else {
    state.savedRoutes.push({ id, progress });
    state.lastRouteId = id;
  }
}

function parkComparisonRoute() {
  const alternate = state.alternateRoute;
  if (!alternate) return;
  parkProgress(nextRouteId(), {
    ...captureProgress(), path: [...alternate.path], closed: alternate.closed, alternateRoute: null,
  });
}

function rewindToChoice(index: number, onAlternate: boolean, savedId?: number) {
  const progress = savedId === undefined ? state : state.savedRoutes.find(({ id }) => id === savedId)?.progress;
  if (!progress) return;
  const alternate = onAlternate ? progress.alternateRoute : null;
  if (onAlternate && !alternate) return;
  let segment = progress.completed.length;
  let experience: Experience = progress;
  if (!onAlternate) {
    for (const [segmentIndex, earlier] of progress.completed.entries()) {
      const count = locate(earlier.path).steps.length;
      if (index < count) {
        segment = segmentIndex;
        experience = earlier;
        break;
      }
      index -= count;
    }
  }
  const sourcePath = alternate?.path ?? experience.path;
  const step = locate(sourcePath).steps[index];
  if (!step) return;
  const prefix = sourcePath.slice(0, step.position);
  if (locate(prefix).id !== step.id) return;

  openEarlierScene(prefix, experience.pack, progress.completed.slice(0, segment));
}

function openEarlierScene(path: RoutePath, packId: string | null, completed: Experience[]) {
  const next = { path, pack: packId, completed, closed: false, alternateRoute: null };
  const key = progressKey(next);
  if (key === progressKey(state)) {
    closeCanvasMap();
    return;
  }
  const saved = state.savedRoutes.find(route => progressKey(route.progress) === key);
  if (saved) {
    closeCanvasMap();
    switchSavedProgress(saved.id);
    return;
  }
  if (state.path.length) {
    parkComparisonRoute();
    parkProgress(state.activeRouteId, captureProgress());
  }
  Object.assign(state, next, { activeRouteId: nextRouteId() });
  canvasMapOpen.value = false;
  clearFlowMotion();
  updateRoute();
}

function enterRecordedVisit(index: number) {
  const visit = state.visits[index];
  if (!visit) return;
  const path = visit.chosen ? visit.path.slice(0, -1) : [...visit.path];
  if (!locate(path).id) return;
  const prefixKey = JSON.stringify(path);
  const chapters = chaptersBeforeVisit(state.visits, index);
  const chapterKey = JSON.stringify(chapters);
  const chapterPaths = (completed: Experience[]) => JSON.stringify(completed.map(chapter => chapter.path));
  if (!state.closed && prefixKey === JSON.stringify(state.path) && chapterKey === chapterPaths(state.completed)) {
    closeCanvasMap();
    return;
  }
  const knownProgress = [state, ...state.savedRoutes.map(({ progress }) => progress)].flatMap(progress => {
    const completed = progress.completed.slice(0, chapters.length);
    const chapter = [...progress.completed, progress][chapters.length];
    return chapter && chapterPaths(completed) === chapterKey
      && JSON.stringify(chapter.path.slice(0, path.length)) === prefixKey ? [{ completed, pack: chapter.pack }] : [];
  })[0];
  const completed = knownProgress?.completed ?? chapters.map((chapter, position): Experience => {
    const ending = locate(chapter).steps.at(-1)!;
    const next = (chapters[position + 1] ?? path)[0]?.jump;
    const endsPack = afterEndScene(ending.id, ending.pick) !== next;
    return { path: [...chapter], pack: null, alternateRoute: null, ...(endsPack ? { endsPack: true } : {}) };
  });
  openEarlierScene(path, knownProgress?.pack ?? null, completed);
}

function switchSavedProgress(id = lastSavedRoute.value?.id) {
  const point = state.savedRoutes.find(route => route.id === id);
  if (!point) return;
  if (atEnd.value && !nextInJourney.value) saveFinishedJourney();
  parkComparisonRoute();
  state.savedRoutes = state.savedRoutes.filter(route => route.id !== point.id);
  if (state.path.length) parkProgress(state.activeRouteId, captureProgress());
  Object.assign(state, point.progress, { activeRouteId: point.id });
  previewPackId.value = null;
  browsingDirectory.value = false;
  canvasFocus.value = null;
  clearFlowMotion();
  updateRoute();
}

function setClosed(closed: boolean) {
  state.closed = closed;
  updateRoute();
}

function saveFinishedJourney() {
  archiveJourney();
  state.archivedPaths = Array.from(uniquePaths([...state.archivedPaths, ...journeyPaths.value]).values());
}

function finishExperience() {
  saveFinishedJourney();
  setClosed(true);
  stageDrawerOpen.value = true;
  void nextTick(() => activePack.value?.focusHeading());
}

function archiveJourney() {
  const paths = journeyPaths.value;
  const key = JSON.stringify(paths);
  if (!state.archivedJourneys.some(journey => JSON.stringify(journey) === key)) {
    state.archivedJourneys.push(paths.map(path => [...path]));
  }
}

function beginComparison(id: string, fork: number) {
  state.alternateRoute = { path: state.path, closed: state.closed, fork, id };
  state.closed = false;
}

function switchChoice(step: Step, index: number, pick: number) {
  const path = [...state.path.slice(0, step.position), { pick }];
  const matchesChoice = (candidate: RoutePath) => JSON.stringify(candidate.slice(0, path.length)) === JSON.stringify(path);
  const chapters = JSON.stringify(state.completed.map(chapter => chapter.path));
  const saved = state.savedRoutes.find(({ progress }) => matchesChoice(progress.path)
    && JSON.stringify(progress.completed.map(chapter => chapter.path)) === chapters);
  if (saved) {
    switchSavedProgress(saved.id);
    return;
  }
  const alternate = state.alternateRoute;
  if (alternate && matchesChoice(alternate.path)) {
    switchRoute();
    return;
  }
  if (alternate || state.savedRoutes.length) {
    parkComparisonRoute();
    parkProgress(state.activeRouteId, captureProgress());
    state.activeRouteId = nextRouteId();
  }
  canvasFocus.value = null;
  if (!canvasMapOpen.value) triggerFlow('branch', actionLabel(step.id, pick));
  beginComparison(step.id, index);
  state.path = path;
  recordCanvasVisit(true);
  updateRoute();
}

function tryEndingChoice(step: Step, index: number, pick: number) {
  saveFinishedJourney();
  switchChoice(step, index, pick);
}

function switchRoute() {
  const previous = state.alternateRoute;
  if (!previous) return;
  const key = progressKey({ ...state, path: previous.path, closed: previous.closed });
  const saved = state.savedRoutes.find(({ progress }) => progressKey(progress) === key);
  if (saved) {
    switchSavedProgress(saved.id);
    return;
  }
  canvasFocus.value = null;
  if (!canvasMapOpen.value) triggerFlow('branch', '切到另一条路线');
  state.alternateRoute = { ...previous, path: state.path, closed: state.closed };
  state.path = previous.path;
  state.closed = previous.closed;
  updateRoute();
}

function otherPicks(step: Step) {
  return step.picks.filter(pick => pick !== step.pick);
}

function revealToolSection(section: 'evidence' | 'ending' | 'try-alt' | 'journey' | 'comparison' | 'journal') {
  stageDrawerOpen.value = true;
  if (section !== 'journal') toolsOpen.value = true;
  if (section === 'evidence') stepEvidenceOpen.value = true;
  else if (section === 'ending') endingOpen.value = true;
  else if (section === 'try-alt' || section === 'journey') navigationOpen.value = true;
  else if (section === 'comparison') comparisonOpen.value = true;
  else journalOpen.value = true;

  void nextTick(() => {
    if (section === 'try-alt' && latestForkStep.value) {
      const stepEl = historyRef.value?.children[latestForkStep.value.index]?.querySelector('details');
      if (stepEl instanceof HTMLDetailsElement) {
        stepEl.open = true;
        stepEl.querySelector('summary')?.focus({ preventScroll: true });
        stepEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        return;
      }
    }
    const target = section === 'evidence' ? stepEvidenceRef.value
      : section === 'ending' ? endingRef.value
      : section === 'journey' ? historyRef.value
      : section === 'comparison' ? comparisonRef.value
      : journalRef.value;
    target?.querySelector('summary')?.focus({ preventScroll: true });
    target?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
}
</script>

<template>
  <main id="commute-if" :class="{ 'is-playing': playing }">
    <header v-if="!playing" class="masthead">
      <div class="brand">
        <BookMarked class="brand-icon" :size="18" aria-hidden="true" />
        <h1>人生 IF 线</h1>
      </div>
      <div class="masthead-actions">
        <button v-if="lastSavedRoute" class="btn btn-ghost masthead-resume" type="button"
          :title="resumeLabel" @click="switchSavedProgress()"><span>{{ resumeLabel }}</span></button>
        <button class="btn-icon" type="button" :aria-label="isDark ? '切到浅色界面' : '切到深色界面'"
          :title="isDark ? '切到浅色界面' : '切到深色界面'" @click="toggleTheme">
          <Sun v-if="isDark" :size="17" aria-hidden="true" />
          <Moon v-else :size="17" aria-hidden="true" />
        </button>
        <button v-if="(browsingDirectory || previewPackId) && (inStory || state.pack)" class="btn btn-primary" type="button"
          data-action="return-to-story" @click="browseDirectory(false)">
          <ArrowLeft :size="15" aria-hidden="true" />
          <span>返回情境</span>
        </button>
      </div>
    </header>

    <section v-if="home" class="home-heading">
      <h2 ref="heading" data-part="question" tabindex="-1">{{ question }}</h2>
      <p class="text-muted">走进真实经历，做一个选择，看看后来发生了什么。</p>
    </section>

    <section v-else-if="trackPack" class="track-picker">
      <div class="track-picker-top">
        <p v-if="trackStages.length === 1" class="eyebrow-tag">{{ trackStages[0] }}</p>
        <button class="btn-link" type="button" @click="browseDirectory(true)">
          <ArrowLeft :size="14" aria-hidden="true" />
          <span>返回经验目录</span>
        </button>
      </div>
      <h2 ref="heading" data-part="question" tabindex="-1">{{ question }}</h2>
      <div class="options track-options" data-part="options" aria-label="从哪一幕开始">
        <ChoiceCard v-for="[id, label, detail] in trackPack.tracks" :key="id" variant="track" :label="label"
          :badge="trackStages.length > 1 ? entryById.get(id)?.stage : undefined"
          :detail="detail" @click="startRoute(trackPackId, id)" />
      </div>
    </section>

    <section v-if="playing" class="flow-workspace" data-canvas="workspace" :class="{ 'flow-workspace--map': canvasMapOpen }">
      <div class="flow-top-bar">
        <button v-if="!stageDrawerOpen" class="flow-ribbon-toggle flow-ribbon-dir" type="button" data-action="entries"
          aria-label="经验目录" title="经验目录" @click="browseDirectory(true)">
          <ArrowLeft :size="14" aria-hidden="true" />
          <span>目录</span>
        </button>
        <span v-else class="flow-ribbon-dir-spacer" aria-hidden="true" />
        <FlowRibbon
          :steps="ribbonSteps"
          :current-title="canvasTitle"
          :current-scene-id="activeVisualSceneId"
          :at-end="atEnd"
          :map-open="canvasMapOpen"
          :has-alternate="Boolean(state.alternateRoute)"
          :resume-label="lastSavedRoute ? resumeLabel : undefined"
          @toggle-map="toggleCanvasMap"
          @open-map-at="openCanvasAt"
          @return-to-progress="switchSavedProgress"
        />
        <button class="flow-ribbon-toggle flow-ribbon-more" type="button" data-action="stage-menu"
          aria-label="更多操作" title="更多操作" :aria-expanded="stageDrawerOpen"
          @click="stageDrawerOpen = !stageDrawerOpen">
          <Ellipsis :size="16" aria-hidden="true" />
        </button>
      </div>

      <div ref="flowViewportRef" class="flow-viewport">
        <FlowTransitionLayer :ghost="flowGhost" />

        <article v-show="!canvasMapOpen" :key="start" class="story-page scene-stage" data-canvas="stage"
          :class="[flowMotionClass, { 'chapter-cut': chapterCut, 'story-page--ended': atEnd && !state.closed, 'scene-stage--illustrated': hasSceneArtwork, 'scene-stage--closed': state.closed }]"
          aria-labelledby="story-title" @keydown="chooseByKey">
          <FluidBackdrop
            :atmosphere="stageAtmosphere"
            :surge-key="fluidSurgeKey"
            :hover-active="choiceHovering"
            :subtle="hasSceneArtwork"
          />
          <SceneImage v-if="mediaId && !state.closed" :key="mediaId" :scene-id="mediaId" />
          <div class="stage-scrim" aria-hidden="true" />
          <div class="story-copy">
            <aside v-if="resultStep && !atEnd" class="story-result" aria-label="行动结果">
              <p v-if="question !== actionLabel(resultStep.id, resultStep.pick)" class="story-result-action">
                {{ actionLabel(resultStep.id, resultStep.pick) }}
              </p>
              <p data-part="feedback-text">{{ resultStep.consequence }}</p>
            </aside>
            <div class="story-heading">
              <p v-if="scene?.play && !state.closed" class="story-place">
                <MapPin :size="14" aria-hidden="true" />
                <span>{{ scene.play.place }}</span>
              </p>
              <h2 id="story-title" ref="heading" class="story-title"
                :class="{ 'story-title--hidden': hideStoryTitle, 'story-title--caption': atEnd }"
                data-part="question" tabindex="-1">{{ question }}</h2>
            </div>
            <aside v-if="resultStep && atEnd" class="story-result story-result--ending" aria-label="行动结果">
              <p data-part="feedback-text">{{ resultStep.consequence }}</p>
            </aside>
            <div class="story-body">
              <div v-if="context && !state.closed" class="story-narration" data-part="context">
                <p v-for="(paragraph, index) in context.trim().split(/\n+/)" :key="index" class="story-prose"
                  :data-part="carryover && index === 0 ? 'previous-outcome' : undefined">{{ paragraph }}</p>
              </div>
              <p v-if="comparisonNote && !state.closed" class="text-muted" data-part="choice-context">{{ comparisonNote }}</p>
              <div
                v-if="choices.length"
                class="options story-options"
                data-part="options"
                aria-label="这一段的走法"
                @mouseenter="choiceHovering = true"
                @mouseleave="choiceHovering = false"
              >
                <button v-if="choices.length === 1" class="btn story-next" type="button"
                  @click="choose(choices[0].pick, $event)">
                  <span>
                    {{ choices[0].label }}
                    <span v-if="choices[0].detail" class="option-detail">{{ choices[0].detail }}</span>
                  </span>
                  <ArrowRight :size="16" aria-hidden="true" />
                </button>
                <template v-else>
                  <ChoiceCard v-for="(choice, index) in choices" :key="choice.pick" variant="choice" :label="choice.label"
                    :detail="choice.detail" :shortcut="index + 1" @click="choose(choice.pick, $event)" />
                </template>
              </div>
              <div v-if="nextPreview" class="story-continuation" data-part="continuation">
                <button class="btn story-next" type="button" @click="continueExperience($event)">
                  <span>{{ nextPreview }}</span>
                  <ArrowRight :size="16" aria-hidden="true" />
                </button>
              </div>
              <section v-if="relatedPreview" class="story-continuation story-related" data-part="related-experience"
                aria-labelledby="related-question">
                <h3 id="related-question" class="story-continuation-title">{{ relatedPreview.title }}</h3>
                <p class="story-continuation-relation">{{ relatedPreview.context }}</p>
                <p v-if="relatedPreview.note" class="story-continuation-relation">{{ relatedPreview.note }}</p>
                <div class="options">
                  <ChoiceCard v-for="option in relatedPreview.options" :key="option.pick" variant="choice"
                    :label="option.label" :detail="option.detail"
                    @click="followSuggestedScene(relatedPreview.packId, relatedPreview.id, option.pick)" />
                </div>
              </section>
              <section v-if="nextStories.length" class="story-continuation story-related" data-part="next-stories"
                aria-label="接下来可以体验的情境">
                <div class="options">
                <ChoiceCard v-for="option in nextStories" :key="option.id + ':' + (option.pick ?? '')" variant="track"
                  :label="option.label" :detail="option.detail" :revisit="option.revisit"
                  @click="followSuggestedScene(option.packId, option.id, option.pick)" />
                </div>
              </section>
              <section v-if="endingAlternative" class="story-continuation story-related" data-part="ending-alternatives"
                aria-label="同一处境的其他走法">
                <h3 v-if="endingAlternative.question !== question" class="story-continuation-title">
                  {{ endingAlternative.question }}
                </h3>
                <div class="options">
                  <ChoiceCard v-for="pick in endingAlternative.picks" :key="pick" variant="choice"
                    :label="actionLabel(endingAlternative.step.id, pick)" :detail="choiceDetail(endingAlternative.step.id, pick)"
                    @click="tryEndingChoice(endingAlternative.step, endingAlternative.index, pick)" />
                </div>
              </section>
              <div v-if="atEnd && !state.closed" class="story-actions viz-row"
                :data-part="nextPreview ? undefined : 'journey-end'">
                <button class="btn btn-ghost" type="button" data-action="close-ending" @click="finishExperience">
                  查看经验包
                </button>
              </div>
              <div v-if="state.closed && !stageDrawerOpen" class="story-actions viz-row">
                <button v-if="finishedJourney" class="btn btn-ghost" type="button" data-action="review-journey"
                  @click="revealToolSection('journey')">查看走过的行动</button>
                <button class="btn" :class="finishedJourney ? 'btn-ghost' : 'story-next'"
                  type="button" data-action="resume" @click="setClosed(false)">
                  <span>{{ atEnd ? '回到结果' : '继续走' }}</span>
                  <ArrowRight :size="16" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </article>

        <FlowCanvasMap
          v-if="canvasMapOpen"
          v-model:retained-expanded="retainedCanvasExpanded"
          :completed-steps="completedSteps"
          :current-steps="route.steps"
          :current-scene-id="activeVisualSceneId"
          :current-title="canvasTitle"
          :current-choices="choices"
          :current-picks="route.picks"
          :continuations="canvasNext"
          :visits="state.visits"
          :replay-visits="replayVisits"
          :active-path="state.path"
          :has-earlier-journeys="hasEarlierJourneys"
          :route-focus="canvasFocus"
          :alternate-route="canvasAlternateRoute"
          :saved-routes="state.savedRoutes"
          :active-route-id="state.activeRouteId"
          :at-end="atEnd"
          :closed="state.closed"
          @close="closeCanvasMap"
          @choose="choose"
          @advance="canvasNext[$event]?.advance()"
          @branch="switchChoice"
          @switch-route="switchRoute"
          @rewind="rewindToChoice"
          @enter-visit="enterRecordedVisit"
          @resume-saved="switchSavedProgress"
        />
      </div>
    </section>

    <div v-if="playing && stageDrawerOpen && !canvasMapOpen" class="stage-drawer-backdrop" @click="stageDrawerOpen = false" />
    <aside v-if="playing && stageDrawerOpen && !canvasMapOpen" class="stage-drawer" data-part="stage-drawer"
      role="dialog" aria-label="体验工具与出处">
      <header class="stage-drawer-header">
        <h3>回看与设置</h3>
        <div class="stage-drawer-header-actions">
          <button class="btn btn-ghost stage-drawer-dir" type="button" data-action="entries"
            aria-label="经验目录" title="经验目录" @click="browseDirectory(true)">
            <ArrowLeft :size="15" aria-hidden="true" />
            <span>目录</span>
          </button>
          <button class="btn-icon" type="button" :aria-label="isDark ? '切到浅色界面' : '切到深色界面'"
            :title="isDark ? '切到浅色界面' : '切到深色界面'" @click="toggleTheme">
            <Sun v-if="isDark" :size="17" aria-hidden="true" />
            <Moon v-else :size="17" aria-hidden="true" />
          </button>
          <button class="btn-icon" type="button" aria-label="关闭菜单" @click="stageDrawerOpen = false">
            <X :size="18" aria-hidden="true" />
          </button>
        </div>
      </header>
      <div class="stage-drawer-body story-dock">
        <ExperiencePack v-if="finishedJourney" ref="activePack" :paths="journeyPaths" />

        <div v-if="state.closed" class="stage-drawer-closed-actions viz-row">
          <button v-if="finishedJourney" class="btn btn-ghost" type="button" data-action="review-journey"
            @click="revealToolSection('journey')">查看走过的行动</button>
          <button class="btn" :class="finishedJourney ? 'btn-ghost' : 'btn-primary'"
            type="button" data-action="resume" @click="setClosed(false)">
            <span>{{ atEnd ? '回到结果' : '继续走' }}</span>
            <ArrowRight :size="16" aria-hidden="true" />
          </button>
        </div>

        <div v-if="hasQuickActions" class="quick-bar" aria-label="快捷操作">
      <button v-if="canStepBack" class="quick-btn" type="button" data-quick="back" @click="back">
        <Undo2 :size="15" aria-hidden="true" />
        <span>退回上一幕</span>
      </button>
      <button v-if="showAlternativeShortcut" class="quick-btn quick-btn--accent" type="button"
        data-quick="try-alt" @click="revealToolSection('try-alt')">
        <GitBranch :size="15" aria-hidden="true" />
        <span>试试另一种走法</span>
      </button>
      <button v-if="atEnd && !state.closed && last" class="quick-btn" type="button" data-quick="ending"
        @click="revealToolSection('ending')">
        <ScrollText :size="15" aria-hidden="true" />
        <span>查看后续</span>
      </button>
      <button v-if="evidenceStep && !state.closed" class="quick-btn" type="button" data-quick="evidence"
        @click="revealToolSection('evidence')">
        <BookOpen :size="15" aria-hidden="true" />
        <span>查看出处</span>
      </button>
      <button v-if="hasComparison" class="quick-btn quick-btn--warm" type="button" data-quick="comparison"
        @click="revealToolSection('comparison')">
        <GitCompareArrows :size="15" aria-hidden="true" />
        <span>对照两条路线</span>
      </button>
      <button v-if="journal.length" class="quick-btn" type="button" data-quick="journal"
        @click="revealToolSection('journal')">
        <NotebookText :size="15" aria-hidden="true" />
        <span>手记（{{ journal.length }}）</span>
      </button>
    </div>

    <details v-if="playing" class="story-tools" data-part="tools" :open="toolsOpen"
      @toggle="toolsOpen = ($event.currentTarget as HTMLDetailsElement).open">
      <summary class="tools-summary">
        <span class="tools-summary-label">
          <History :size="16" aria-hidden="true" />
          <span>回看与出处</span>
        </span>
        <ChevronDown class="drawer-chevron" :size="17" aria-hidden="true" />
      </summary>
      <div v-if="toolsOpen" class="tools-body">
        <div v-if="(!state.closed && !atEnd && last) || (pack && pack.tracks.length > 1)" class="viz-row controls">
          <button class="btn btn-ghost" type="button" data-action="finish"
            v-if="!state.closed && !atEnd && last" @click="setClosed(true)">
            <CirclePause :size="15" aria-hidden="true" />
            <span>在这里停一停</span>
          </button>
          <button class="btn btn-ghost" type="button" data-action="pack" v-if="state.pack && pack && pack.tracks.length > 1"
            @click="openPack(state.pack)">
            <RotateCcw :size="15" aria-hidden="true" />
            <span>查看包内其他情境</span>
          </button>
        </div>

        <details v-if="evidenceStep && !state.closed" ref="stepEvidenceRef" class="tool-section" data-part="step-evidence"
          :open="stepEvidenceOpen" @toggle="stepEvidenceOpen = ($event.currentTarget as HTMLDetailsElement).open">
          <summary>
            <span class="tool-summary-title">
              <BookOpen class="tool-summary-icon" :size="15" aria-hidden="true" />
              <span>这一步的出处</span>
            </span>
            <ChevronDown class="drawer-chevron" :size="16" aria-hidden="true" />
          </summary>
          <div class="tool-content">
            <SourceList data-part="step-links" :steps="[evidenceStep]" />
          </div>
        </details>

        <details v-if="last && (state.closed || atEnd)" ref="endingRef"
          :key="last.id + ':' + last.pick + ':' + state.closed" class="tool-section" data-part="ending"
          :open="endingOpen" @toggle="endingOpen = ($event.currentTarget as HTMLDetailsElement).open">
          <summary>
            <span class="tool-summary-title">
              <ScrollText class="tool-summary-icon" :size="15" aria-hidden="true" />
              <span>当事人的后续</span>
            </span>
            <ChevronDown class="drawer-chevron" :size="16" aria-hidden="true" />
          </summary>
          <div class="tool-content">
            <p v-for="[who, text] in endings" :key="who" class="ending-item">
              <strong>{{ people[who][0] }}。</strong>{{ text }}
            </p>
          </div>
        </details>

        <details class="tool-section" data-part="navigation" :open="navigationOpen"
          @toggle="navigationOpen = ($event.currentTarget as HTMLDetailsElement).open">
          <summary>
            <span class="tool-summary-title">
              <Route class="tool-summary-icon" :size="15" aria-hidden="true" />
              <span>{{ finishedJourney ? '这段经历的行动' : '回看路线' }}</span>
            </span>
            <ChevronDown class="drawer-chevron" :size="16" aria-hidden="true" />
          </summary>
          <div class="tool-content">
            <ol ref="historyRef" class="route-steps" data-part="history" :hidden="!last">
              <li v-for="(step, index) in reviewSteps" :key="index + ':' + step.id + ':' + step.pick">
                <details>
                  <summary>{{ scenes[step.id].title }}</summary>
                  <p v-if="!index || step.who !== reviewSteps[index - 1].who" class="text-muted">{{ people[step.who][0] }}</p>
                  <p class="text-muted step-action-label">{{ actionLabel(step.id, step.pick) }}</p>
                  <p class="step-consequence">{{ step.consequence }}</p>
                  <details>
                    <summary>这一步的出处</summary>
                    <SourceList :steps="[step]" />
                  </details>
                  <div v-if="!finishedJourney && step.picks.length > 1" class="viz-row">
                    <ChoiceCard v-for="pick in otherPicks(step)" :key="pick" variant="choice"
                      :label="'改选：' + actionLabel(step.id, pick)" :detail="choiceDetail(step.id, pick)"
                      :handoff="stepHandoff(step, pick)"
                      @click="switchChoice(step, index, pick)" />
                  </div>
                </details>
              </li>
            </ol>
            <p v-if="!reviewSteps.length" class="text-muted">做出选择后，可以在这里回看这一段的行动和结果。</p>
            <button class="btn btn-ghost" type="button" data-action="back" :hidden="!canStepBack" @click="back">
              <Undo2 :size="15" aria-hidden="true" />
              <span>退回上一幕</span>
            </button>
          </div>
        </details>

        <details v-if="hasComparison" ref="comparisonRef" class="tool-section" data-part="comparison"
          :open="comparisonOpen" @toggle="comparisonOpen = ($event.currentTarget as HTMLDetailsElement).open">
          <summary>
            <span class="tool-summary-title">
              <GitCompareArrows class="tool-summary-icon" :size="15" aria-hidden="true" />
              <span>路线对照</span>
            </span>
            <ChevronDown class="drawer-chevron" :size="16" aria-hidden="true" />
          </summary>
          <div class="tool-content">
            <h3 data-part="fork-title">{{ comparisonTitle }}</h3>
            <div class="route-comparison" data-part="comparison-routes">
              <section v-for="alternate in comparedRoutes" :key="alternate.label" class="comparison-col">
                <h4>{{ alternate.label }}</h4>
                <ol v-if="alternate.played.length" class="route-steps">
                  <li v-for="(step, index) in alternate.played" :key="step.id">
                    <strong>{{ actionLabel(step.id, step.pick) }}</strong>
                    <div v-if="alternate.label !== people[step.who][0] && (!index || step.who !== alternate.played[index - 1].who)"
                      class="text-muted">{{ people[step.who][0] }}</div>
                    <p>{{ step.consequence }}</p>
                  </li>
                </ol>
                <p v-if="alternate.status" class="text-muted">{{ alternate.status }}</p>
              </section>
            </div>
            <button v-if="state.alternateRoute" class="btn btn-soft" type="button" data-action="switch-route" @click="switchRoute">
              <GitCompareArrows :size="15" aria-hidden="true" />
              <span>切到另一条路线</span>
            </button>
          </div>
        </details>

        <details v-if="last" class="tool-section" data-part="evidence">
          <summary>
            <span class="tool-summary-title">
              <Library class="tool-summary-icon" :size="15" aria-hidden="true" />
              <span>本段全部出处</span>
            </span>
            <ChevronDown class="drawer-chevron" :size="16" aria-hidden="true" />
          </summary>
          <div class="tool-content">
            <SourceList data-part="links" :steps="route.steps" />
          </div>
        </details>
      </div>
    </details>

    <details v-if="journal.length" ref="journalRef" class="story-tools life-journal" data-part="journal"
      :open="journalOpen" @toggle="journalOpen = ($event.currentTarget as HTMLDetailsElement).open">
      <summary class="tools-summary">
        <span class="tools-summary-label">
          <NotebookText :size="16" aria-hidden="true" />
          <span>人生手记（{{ journal.length }} 段已完成）</span>
        </span>
        <ChevronDown class="drawer-chevron" :size="17" aria-hidden="true" />
      </summary>
      <div v-if="journalOpen" class="tools-body">
        <ol class="route-steps">
          <li v-for="{ key, title, steps } in journal" :key="key">
            <details>
              <summary>{{ title }}</summary>
              <ol class="route-steps">
                <li v-for="step in steps" :key="step.id">
                  <strong>{{ actionLabel(step.id, step.pick) }}</strong>
                  <p class="text-muted">{{ people[step.who][0] }}</p>
                  <p>{{ step.consequence }}</p>
                  <details>
                    <summary>这一步的出处</summary>
                    <SourceList :steps="[step]" />
                  </details>
                </li>
              </ol>
            </details>
          </li>
        </ol>
      </div>
    </details>

    <details v-if="savedPacks.length" class="story-tools life-journal" data-part="archived-packs"
      @toggle="($event.currentTarget as HTMLDetailsElement).open || (archivedPackOpen = undefined)">
      <summary class="tools-summary">
        <span class="tools-summary-label">
          <BookMarked :size="16" aria-hidden="true" />
          <span>已保存的经验包（{{ savedPacks.length }}）</span>
        </span>
        <ChevronDown class="drawer-chevron" :size="17" aria-hidden="true" />
      </summary>
      <div class="tools-body">
        <ol class="route-steps">
          <li v-for="({ paths, label }, index) in savedPacks" :key="index">
            <button type="button" class="btn btn-ghost earned-pack-trigger" :aria-expanded="archivedPackOpen === index"
              @click="archivedPackOpen = archivedPackOpen === index ? undefined : index">
              {{ label }}
            </button>
            <ExperiencePack v-if="archivedPackOpen === index" :paths="paths" />
          </li>
        </ol>
      </div>
    </details>
      </div>
    </aside>

    <div v-if="!playing && (journal.length || savedPacks.length)" class="story-dock">
      <details v-if="journal.length" class="story-tools life-journal" data-part="journal">
        <summary class="tools-summary">
          <span class="tools-summary-label">
            <NotebookText :size="16" aria-hidden="true" />
            <span>人生手记（{{ journal.length }} 段已完成）</span>
          </span>
          <ChevronDown class="drawer-chevron" :size="17" aria-hidden="true" />
        </summary>
        <div class="tools-body">
          <ol class="route-steps">
            <li v-for="{ key, title, steps } in journal" :key="key">
              <details>
                <summary>{{ title }}</summary>
                <ol class="route-steps">
                  <li v-for="step in steps" :key="step.id">
                    <strong>{{ actionLabel(step.id, step.pick) }}</strong>
                    <p class="text-muted">{{ people[step.who][0] }}</p>
                    <p>{{ step.consequence }}</p>
                    <details>
                      <summary>这一步的出处</summary>
                      <SourceList :steps="[step]" />
                    </details>
                  </li>
                </ol>
              </details>
            </li>
          </ol>
        </div>
      </details>

      <details v-if="savedPacks.length" class="story-tools life-journal" data-part="archived-packs"
        @toggle="($event.currentTarget as HTMLDetailsElement).open || (archivedPackOpen = undefined)">
        <summary class="tools-summary">
          <span class="tools-summary-label">
            <BookMarked :size="16" aria-hidden="true" />
            <span>已保存的经验包（{{ savedPacks.length }}）</span>
          </span>
          <ChevronDown class="drawer-chevron" :size="17" aria-hidden="true" />
        </summary>
        <div class="tools-body">
          <ol class="route-steps">
            <li v-for="({ paths, label }, index) in savedPacks" :key="index">
              <button type="button" class="btn btn-ghost earned-pack-trigger" :aria-expanded="archivedPackOpen === index"
                @click="archivedPackOpen = archivedPackOpen === index ? undefined : index">
                {{ label }}
              </button>
              <ExperiencePack v-if="archivedPackOpen === index" :paths="paths" />
            </li>
          </ol>
        </div>
      </details>
    </div>

    <Directory :hidden="!home" @pack="openPack" @scene="startRoute(null, $event)" />
  </main>
</template>
