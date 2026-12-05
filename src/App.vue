<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onMounted, onUnmounted, reactive, ref, toRaw, watch, watchEffect } from 'vue';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  Ellipsis,
  GitBranch,
  GitCompareArrows,
  History,
  Keyboard,
  Library,
  MapPin,
  Moon,
  NotebookText,
  CirclePause,
  RotateCcw,
  Route,
  ScrollText,
  Search,
  Split,
  Sun,
  Undo2,
  UsersRound,
  X,
} from '@lucide/vue';
import kanshanWave from './assets/kanshan-wave.webp';
import ChoiceCard from './ChoiceCard.vue';
import Directory from './Directory.vue';
import DirectoryCard from './DirectoryCard.vue';
import ExperiencePack from './ExperiencePack.vue';
import EndingAlternatives from './EndingAlternatives.vue';
import FlowRibbon from './FlowRibbon.vue';
import OpeningPerspectives from './OpeningPerspectives.vue';
import RecordList, { type SavedRecord } from './RecordList.vue';
import SceneImage from './SceneImage.vue';
import SourceList from './SourceList.vue';
import { comparisonNotes, experiencePacks, people, scenes, sharedActionResults } from './data.ts';
import { attachDialogLightDismiss, dialogLightDismiss } from './dialog.ts';
import { entryById, hasOpeningsAfterComparison, nextExperience, nextIndependentOpening, packIdsForExperience, packStages, relatedExperience, suggestedExperiences } from './directory.ts';
import { actionLabel, afterEndScene, canvasVisitScene, chaptersBeforeVisit, choiceDetail, choicePerson, choiceTransitionContext, locate, narrativeForScene, routeEndpointTitle, sharedRouteSteps, storyRoute, visitsFromPaths } from './routes.ts';
import { getSceneArtwork, sceneAtmosphere } from './sceneVisuals.ts';
import { readSnapshot, restore, save, snapshotFromEvent, widgetHost } from './storage.ts';
import type { CanvasVisit, Experience, JourneyProgress, Playthrough, RoutePath, Step } from './types.ts';

const FlowCanvasMap = defineAsyncComponent(() => import('./FlowCanvasMap.vue'));
const FluidBackdrop = defineAsyncComponent(() => import('./FluidBackdrop.vue'));

const brandIcon = import.meta.env.BASE_URL + 'favicon.ico';
const THEME_KEY = 'ling-zou-yi-cheng:theme';
const STORY_VIEW = 'story';

const state = reactive<Playthrough>({
  path: [], pack: null, closed: false, stage: 0, alternateRoute: null, previousPacks: [], completed: [], archivedPaths: [],
  archivedJourneys: [], visits: [], savedRoutes: [], activeRouteId: 0, lastRouteId: null,
});
const route = computed(() => storyRoute(state.path, state.closed));
const pack = computed(() => state.pack ? experiencePacks[state.pack] : null);
const start = computed(() => state.path[0]?.jump);
const inStory = computed(() => Boolean(state.path.length));
const hasCurrentProgress = computed(() => inStory.value || Boolean(state.pack));
function historyPackId(value: unknown): string | null {
  return typeof value === 'string' && Object.hasOwn(experiencePacks, value) ? value : null;
}

const previewPackId = ref<string | null>(null);
const browsingDirectory = ref(new URLSearchParams(window.location.search).get('view') !== STORY_VIEW);
const trackPackId = computed(() => previewPackId.value ?? (!inStory.value ? state.pack : null));
const trackPack = computed(() => trackPackId.value ? experiencePacks[trackPackId.value] : null);
const trackStages = computed(() => trackPackId.value ? packStages.get(trackPackId.value)! : []);
const hoveredTrackId = ref<string | null>(null);
watch(trackPackId, () => { hoveredTrackId.value = null; });
const trackHeroSceneId = computed(() => hoveredTrackId.value ?? trackPack.value?.tracks[0]?.[0] ?? '');
const home = computed(() => browsingDirectory.value || (!trackPack.value && !inStory.value));
const playing = computed(() => !home.value && !trackPack.value && inStory.value);
const directory = ref<InstanceType<typeof Directory>>();
let directoryPosition: { scroll: number; offset: number; trigger: HTMLElement } | undefined;
const last = computed(() => route.value.steps.at(-1));
const atEnd = computed(() => inStory.value && !route.value.id);
const finishedJourney = computed(() => state.closed && atEnd.value);
const packCompleted = computed(() => state.completed.slice(state.completed.findLastIndex(({ endsPack }) => endsPack) + 1));
const journeyPaths = computed(() => [...packCompleted.value.map(({ path }) => path), state.path]);
const canvasPaths = computed(() => [...state.completed.map(({ path }) => path), state.path]);
const replayVisits = computed(() => visitsFromPaths(canvasPaths.value));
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
const resultContext = computed(() => resultStep.value
  ? choiceTransitionContext(resultStep.value, previousEnding.value) : '');
const visibleSceneId = computed(() => route.value.revealed?.id ?? route.value.id);
const scene = computed(() => {
  if (visibleSceneId.value) return scenes[visibleSceneId.value];
  const ended = last.value && scenes[last.value.id];
  return ended?.play ? ended : null;
});
const mediaId = computed(() => visibleSceneId.value ?? last.value?.id);
const openingPerspectives = computed(() => {
  const { id, picks } = route.value;
  if (!id || state.closed || state.path.length !== 1) return [];
  const cast = scenes[id].perspectives;
  if (!cast) return [];
  return Object.entries(cast).map(([person, profile]) => {
    const actions = picks.filter(pick => choicePerson(scenes[id], pick) === person);
    return { ...profile, person, actions, revisit: actions.some(pick => playHistory.value.readChoices.has(`${id}:${pick}`)) };
  }).filter(profile => profile.actions.length);
});
const selectedPerspective = computed(() => openingPerspectives.value.find(profile => profile.person === state.openingPerson));
const choosingPerson = computed(() => openingPerspectives.value.length > 0 && !selectedPerspective.value);
const displayedPerspective = computed(() => {
  const step = last.value;
  return selectedPerspective.value ?? (atEnd.value && step ? scenes[step.id].perspectives?.[step.who] : undefined);
});
const storyByline = computed(() => {
  const profile = displayedPerspective.value;
  return profile ? `${profile.name} · ${profile.setting}` : mediaId.value && scenes[mediaId.value].byline;
});
const artworkSceneId = computed(() => displayedPerspective.value?.artwork ?? mediaId.value);
const activeVisualSceneId = computed(() => mediaId.value ?? start.value ?? '');
const activeStage = computed(() => activeVisualSceneId.value ? entryById.get(activeVisualSceneId.value)?.stage : undefined);
const stageAtmosphere = computed(() => sceneAtmosphere(activeVisualSceneId.value, activeStage.value));
const stageStyle = computed(() => ({
  ...stageAtmosphere.value.style,
  '--stage-ground': stageAtmosphere.value.fluidColors.bgBottom,
  '--stage-accent': stageAtmosphere.value.fluidColors.accent,
  '--stage-orb': stageAtmosphere.value.fluidColors.orbA,
  '--stage-wave': stageAtmosphere.value.fluidColors.waveB,
}));
const stageArtwork = computed(() => getSceneArtwork(artworkSceneId.value, atEnd.value, choosingPerson.value));
const hasSceneArtwork = computed(() => Boolean(!state.closed && stageArtwork.value));
const ribbonSteps = computed(() => [...completedSteps.value, ...route.value.steps]);
const canvasMapOpen = ref(false);
const canvasFocus = ref<{ index: number } | null>(null);
const retainedCanvasExpanded = ref<boolean>();
const lastSavedRoute = computed(() => state.savedRoutes.find(({ id }) => id === state.lastRouteId) ?? state.savedRoutes.at(-1));
const canvasAlternateRoute = computed(() => {
  const alternate = state.alternateRoute;
  return alternate && !state.savedRoutes.some(({ progress }) => progressKey(progress) === progressKey({
    ...state, openingPerson: null, path: alternate.path, closed: alternate.closed,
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
const flowMotionClass = ref<'' | 'flow-enter-forward' | 'flow-enter-backward' | 'flow-enter-branch'>('');
const fluidSurgeKey = ref(0);
const fluidBackdrop = ref<InstanceType<typeof FluidBackdrop>>();
const firstArtworkSettled = ref(false);
let flowTimer: number | undefined;

const heading = ref<HTMLElement>();
const stageDrawerOpen = ref(false);
const recordsDrawerOpen = ref(false);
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
const stageDrawerRef = ref<HTMLDialogElement>();
const recordsDrawerRef = ref<HTMLDialogElement>();

watch(stageDrawerRef, (el, _, onCleanup) => {
  if (!el?.isConnected) return;
  if (!el.open) el.showModal();
  onCleanup(attachDialogLightDismiss(el));
}, { flush: 'post', immediate: true });

watch(recordsDrawerRef, (el, _, onCleanup) => {
  if (!el?.isConnected) return;
  if (!el.open) el.showModal();
  onCleanup(attachDialogLightDismiss(el));
}, { flush: 'post', immediate: true });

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
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) meta.setAttribute('content', preference ?? 'light dark');
}

function readStoredTheme(): 'light' | 'dark' | null {
  try {
    const savedTheme = localStorage.getItem(THEME_KEY);
    return savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : null;
  } catch {
    return null;
  }
}

applyTheme(readStoredTheme());

function toggleTheme() {
  const next = isDark.value ? 'light' : 'dark';
  const systemScheme = systemDark.value ? 'dark' : 'light';
  if (next === systemScheme) {
    applyTheme(null);
    try {
      localStorage.removeItem(THEME_KEY);
    } catch {
      // Ignore storage errors in restricted hosts.
    }
  } else {
    applyTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Ignore storage errors in restricted hosts.
    }
  }
}

function handleStorageChange(event: StorageEvent) {
  if (event.key !== THEME_KEY) return;
  applyTheme(event.newValue === 'light' || event.newValue === 'dark' ? event.newValue : null);
}

const resultCaption = computed(() => {
  const step = last.value;
  if (!step || !atEnd.value) return '';
  const result = scenes[step.id];
  return result.resultTitles?.[step.pick] ?? result.closingTitle ?? '';
});
const question = computed(() => home.value ? '走进别人的生活'
  : trackPack.value ? trackPack.value.title
  : state.closed && !atEnd.value ? '在这里停一停'
  : atEnd.value ? resultCaption.value || (last.value ? actionLabel(last.value.id, last.value.pick) : '')
  : choosingPerson.value ? scene.value?.title ?? ''
  : selectedPerspective.value?.teaser ?? (route.value.picks.length === 1 ? scene.value?.guidedTitle : undefined)
    ?? scene.value?.play?.title ?? scene.value?.title ?? '');
const canvasTitle = computed(() => state.closed && !atEnd.value
  ? scene.value?.play?.title ?? scene.value?.title ?? question.value : question.value);
const currentProgressTitle = computed(() => selectedPerspective.value
  ? `${selectedPerspective.value.name} · ${selectedPerspective.value.setting}`
  : routeEndpointTitle(route.value) || pack.value?.title);
const savedProgressTitle = computed(() => {
  const saved = lastSavedRoute.value?.progress;
  if (!saved) return '';
  const opening = saved.path[0]?.jump;
  const profile = opening && saved.openingPerson && scenes[opening].perspectives?.[saved.openingPerson];
  if (profile) return profile.name;
  const endpoint = locate(saved.path);
  const title = routeEndpointTitle(endpoint);
  if (title !== routeEndpointTitle(route.value)) return title;
  const activeSteps = [...completedSteps.value, ...route.value.steps];
  const savedSteps = [...saved.completed.flatMap(({ path }) => locate(path).steps), ...endpoint.steps];
  const shared = sharedRouteSteps(activeSteps, savedSteps);
  const choice = savedSteps[shared];
  if (choice && choice.id === activeSteps[shared]?.id) return actionLabel(choice.id, choice.pick);
  const previous = saved.completed.at(-1)?.path;
  const currentPrevious = state.completed.at(-1)?.path;
  if (JSON.stringify(previous) !== JSON.stringify(currentPrevious)) {
    return previous ? `${title}（接在「${routeEndpointTitle(locate(previous))}」之后）`
      : `${title}（独立开始）`;
  }
  return title;
});
const mastheadProgressTitle = computed(() => {
  if (!hasCurrentProgress.value) return savedProgressTitle.value;
  return home.value ? currentProgressTitle.value : undefined;
});

const comparisonNote = computed(() => route.value.id && route.value.picks.length > 1
  ? comparisonNotes[route.value.id] : undefined);

const independentOpening = computed(() => {
  const previous = state.completed.at(-1);
  if (state.path.length !== 1 || !previous?.endsPack) return undefined;
  return locate(previous.path).steps.at(-1);
});
const openingChapter = computed(() => state.path.length === 1 && Boolean(independentOpening.value || previousEnding.value));
const chapterCut = computed(() => openingChapter.value && !samePersonBridge.value);
const showChapterHandoff = computed(() => chapterCut.value && !state.closed);

const context = computed(() => route.value.id
  ? narrativeForScene(route.value.id, last.value ?? previousEnding.value ?? independentOpening.value, !last.value)
  : '');

const hideStoryTitle = computed(() => atEnd.value ? !resultCaption.value
  : !state.closed && Boolean(context.value && scene.value
    && (scene.value.guidedTitle || scene.value.choices.length > 1)) && route.value.picks.length === 1);

function handoffPerson(id: string, pick: number, following: string | null) {
  const person = choicePerson(scenes[id], pick);
  return following && following !== person ? people[person][0] : undefined;
}

function stepHandoff(step: Step, pick = step.pick) {
  return handoffPerson(step.id, pick, step.following ?? samePersonBridge.value?.who ?? scenes[step.id].who);
}

const playHistory = computed(() => {
  const seenScenes = new Set<string>();
  const chosenScenes = new Set<string>();
  const choiceKeys = new Set<string>();
  const comparisonSteps = state.archivedPaths.flatMap(path => locate(path).steps);
  if (state.alternateRoute) comparisonSteps.push(...locate(state.alternateRoute.path).steps);
  const comparableChoices = new Set(comparisonSteps.map(({ id, pick }) => `${id}:${pick}`));
  const steps = [...ribbonSteps.value, ...comparisonSteps];
  if (route.value.id) seenScenes.add(route.value.id);
  for (const visit of state.visits) {
    const { id, step } = canvasVisitScene(visit);
    if (id) seenScenes.add(id);
    if (step) steps.push(step);
  }
  for (const { id, pick } of steps) {
    seenScenes.add(id);
    chosenScenes.add(id);
    choiceKeys.add(`${id}:${pick}`);
  }
  // Multiple directory entries can tell the same person's documented action.
  const readChoices = new Set(choiceKeys);
  for (const [id, pick, otherId, otherPick] of sharedActionResults) {
    const key = id + ':' + pick;
    const otherKey = otherId + ':' + otherPick;
    if (choiceKeys.has(key) || choiceKeys.has(otherKey)) {
      chosenScenes.add(id);
      chosenScenes.add(otherId);
      readChoices.add(key);
      readChoices.add(otherKey);
    }
  }
  return { seenScenes, chosenScenes, readChoices, comparableChoices };
});

const choices = computed(() => {
  const { id, picks, following } = route.value;
  if (!id || state.closed) return [];
  const currentPerson = following ?? samePersonBridge.value?.who ?? null;
  return picks.map(pick => ({
    pick,
    label: actionLabel(id, pick),
    detail: choiceDetail(id, pick),
    handoff: handoffPerson(id, pick, currentPerson) ? '换一位当事人' : undefined,
    revisit: playHistory.value.readChoices.has(`${id}:${pick}`),
  }));
});

const storyChoices = computed(() => {
  const profile = selectedPerspective.value;
  return profile ? choices.value.filter(choice => profile.actions.includes(choice.pick)) : choices.value;
});
const canvasChoices = computed(() => choosingPerson.value ? openingPerspectives.value.map(profile => ({
  pick: profile.actions[0], label: profile.name, detail: profile.teaser, revisit: profile.revisit,
})) : storyChoices.value);
const openingParagraphs = computed(() => (selectedPerspective.value?.opening ?? context.value).trim().split(/\n+/));

const endings = computed(() => {
  const { steps } = route.value;
  const lastHandoff = steps.findLastIndex(step => step.following && step.who !== step.following);
  const results = new Map<string, string>();
  for (const { id, pick, who, consequence } of steps.slice(Math.max(0, lastHandoff))) {
    const scene = scenes[id];
    const ongoing = Boolean(scene.perspectives?.[who] || afterEndScene(id, pick) || route.value.id);
    results.set(who, scene.ending ?? (ongoing ? consequence : people[who][2]));
  }
  return results;
});

function uniquePaths(paths: RoutePath[]) {
  return new Map(paths.map(path => [JSON.stringify(path), path]));
}

const records = computed<SavedRecord[]>(() => {
  const result: SavedRecord[] = [];
  const covered = new Set<string>();
  for (const paths of [...state.archivedJourneys].reverse()) {
    const first = scenes[paths[0]?.[0]?.jump ?? ''];
    const ending = locate(paths.at(-1)!).steps.at(-1);
    if (!first || !ending) continue;
    const stepCount = paths.reduce((sum, path) => sum + locate(path).steps.length, 0);
    result.push({
      key: 'j:' + JSON.stringify(paths),
      paths,
      title: first.title,
      endingLabel: actionLabel(ending.id, ending.pick),
      stepCount,
    });
    for (const path of paths) covered.add(JSON.stringify(path));
  }
  for (const [key, path] of uniquePaths([...state.archivedPaths, ...state.completed.map(({ path }) => path)])) {
    if (covered.has(key)) continue;
    const steps = locate(path).steps;
    const first = scenes[path[0]?.jump ?? ''];
    const ending = steps.at(-1);
    if (!first || !ending) continue;
    result.push({
      key: 'p:' + key,
      paths: [path],
      title: first.title,
      endingLabel: actionLabel(ending.id, ending.pick),
      stepCount: steps.length,
    });
  }
  return result;
});
const playedScenes = computed(() => new Set([...packCompletedSteps.value, ...route.value.steps].map(step => step.id)));
const currentPacks = computed(() => start.value ? packIdsForExperience(state.pack, start.value) : []);
const nextInJourney = computed(() => {
  if (!atEnd.value || !last.value) return null;
  return nextExperience(last.value, currentPacks.value, playedScenes.value);
});
const endingPerspectiveFork = computed(() => {
  if (!atEnd.value || state.closed || nextInJourney.value) return undefined;
  const startIndex = completedSteps.value.length - packCompletedSteps.value.length;
  const index = ribbonSteps.value.findLastIndex((step, i) =>
    i >= startIndex && step.who === last.value?.who && Boolean(scenes[step.id].perspectives?.[step.who]));
  return index >= 0 ? index : undefined;
});
const endingPerspectiveLabel = computed(() => {
  const fork = endingPerspectiveFork.value;
  if (fork === undefined) return '';
  return ribbonSteps.value[fork].picks.length === 3 ? '对照另外两人的走法' : '对照两个人的走法';
});
const continuation = computed(() => state.closed ? null : nextInJourney.value);
const nextPreview = computed(() => {
  const next = continuation.value;
  if (!next) return null;
  const nextScene = scenes[next.id];
  return (nextScene.choices.length === 1 ? nextScene.guidedTitle : undefined)
    ?? nextScene.play?.title ?? nextScene.title;
});
const showKanshan = computed(() => last.value?.id === 'campusOrders'
  && continuation.value?.id === 'prepareForGraduateExamOnOneTry');
const relatedChapter = computed(() => {
  if (!atEnd.value || !last.value || nextInJourney.value) return null;
  const journeyScenes = new Set(ribbonSteps.value.map(step => step.id));
  const next = relatedExperience(last.value, currentPacks.value, journeyScenes);
  if (!next) return null;
  const target = scenes[next.id];
  if (target.choices.every((_, pick) => playHistory.value.readChoices.has(next.id + ':' + pick))) return null;
  return {
    ...next,
    title: (target.choices.length === 1 ? target.guidedTitle : undefined) ?? target.play?.title ?? target.title,
  };
});

const storySuggestions = computed(() => {
  const ending = last.value;
  if (!atEnd.value || !ending || nextInJourney.value || relatedChapter.value) return [];
  const { chosenScenes, readChoices } = playHistory.value;
  return suggestedExperiences(ending, currentPacks.value, playedScenes.value, chosenScenes, readChoices);
});
const suggestedStories = computed(() => {
  const ending = last.value;
  const fork = untriedEndingFork.value;
  if (ending && fork?.step.id === ending.id && hasOpeningsAfterComparison(ending.id)) return [];
  const suggestions = storySuggestions.value;
  if (fork && suggestions.every(option =>
    option.revisit || (option.pick !== undefined && option.id === fork.step.id))) return [];
  return suggestions;
});
const nextStories = computed(() => {
  const fork = endingAlternative.value;
  return suggestedStories.value.filter(option => !fork || option.id !== fork.step.id
    || option.pick === undefined || !fork.picks.includes(option.pick));
});
const firstStoryOpening = computed(() => nextStories.value.find(option => option.pick === undefined));
const nextIndependent = computed(() => {
  const ending = last.value;
  if (!atEnd.value || state.closed || !ending || nextInJourney.value || relatedChapter.value
    || firstStoryOpening.value) return null;
  return storySuggestions.value.find(option => option.pick === undefined)
    ?? nextIndependentOpening(ending, playedScenes.value, playHistory.value.chosenScenes, currentPacks.value);
});

const canvasNext = computed(() => {
  if (state.closed) return [];
  if (continuation.value && nextPreview.value) {
    return [{ id: continuation.value.id, title: nextPreview.value, detail: '下一幕', advance: continueExperience }];
  }
  const related = relatedChapter.value;
  if (related) {
    return [{ id: related.id, title: related.title, detail: '下一幕',
      advance: () => followSuggestedScene(related.packId, related.id) }];
  }
  const others = suggestedStories.value.map(option => ({ id: option.id, title: option.label, detail: option.detail,
    advance: () => followSuggestedScene(option.packId, option.id, option.pick) }));
  const independent = nextIndependent.value;
  if (independent) others.unshift({ id: independent.id, title: independent.label, detail: '',
    advance: () => followSuggestedScene(independent.packId, independent.id) });
  return others;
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

const untriedEndingFork = computed(() => {
  const fork = latestForkStep.value;
  if (!atEnd.value || !fork) return null;
  const picks = otherPicks(fork.step).filter(pick => !playHistory.value.readChoices.has(fork.step.id + ':' + pick));
  return picks.length ? { ...fork, picks } : null;
});

const endingAlternative = computed(() => {
  if (!atEnd.value || state.closed) return null;
  const first = completedSteps.value.length - packCompletedSteps.value.length;
  const steps = ribbonSteps.value;
  const { readChoices } = playHistory.value;
  for (let index = steps.length - 1; index >= first; index--) {
    const step = steps[index];
    const target = scenes[step.id];
    if (target.perspectives) continue;
    const picks = otherPicks(step).filter(pick => {
      const key = `${step.id}:${pick}`;
      return !readChoices.has(key);
    });
    if (picks.length) return { index, step, picks, question: target.play?.title ?? target.title };
  }
  return null;
});
const earlierFork = computed(() => endingAlternative.value && endingAlternative.value.index < ribbonSteps.value.length - 1);
const endingAlternativesOpen = ref(false);
watch([() => state.path, () => state.closed], () => { endingAlternativesOpen.value = false; });

const showAlternativeShortcut = computed(() => {
  const fork = latestForkStep.value;
  if (state.closed || !fork) return false;
  if (endingAlternative.value && !earlierFork.value && !nextInJourney.value
    && !relatedChapter.value && !suggestedStories.value.length) return false;
  return !atEnd.value || otherPicks(fork.step).some(pick =>
    !playHistory.value.comparableChoices.has(`${fork.step.id}:${pick}`));
});

const canStepBack = computed(() => !state.closed && Boolean(last.value || state.completed.length));
const hasQuickActions = computed(() => playing.value && Boolean(
  canStepBack.value
  || showAlternativeShortcut.value
  || (!state.closed && !atEnd.value && last.value)
  || (state.pack && pack.value && pack.value.tracks.length > 1),
));

function restoreState(snapshot: Parameters<typeof restore>[0]) {
  const restored = restore(snapshot);
  if (restored) {
    Object.assign(state, { ...restored, stage: restored.stage >= 0 ? restored.stage : state.stage });
    endingOpen.value = state.closed;
    stageDrawerOpen.value = state.closed;
  }
}
function handleHostState(event: Event) {
  if (widgetHost()) restoreState(snapshotFromEvent(event));
}
restoreState(readSnapshot());

const directoryVisited = ref(home.value);
watch(home, active => {
  if (active) directoryVisited.value = true;
});

watch([home, playing, previewPackId], ([showDirectory, showStory, packId], previous) => {
  const url = new URL(window.location.href);
  const view = url.searchParams.get('view');
  const current = window.history.state?.ifLinesView;
  const nextPack = showDirectory || showStory ? null : packId;
  if ((view === STORY_VIEW) === showStory && view !== 'directory' && (current?.packId ?? null) === nextPack) return;

  if (showStory) {
    url.searchParams.set('view', STORY_VIEW);
  } else if (view === STORY_VIEW || view === 'directory') {
    url.searchParams.delete('view');
  }

  // The reader has one current route, so reopening its pack replaces the story entry.
  const push = previous.length > 0 && !showDirectory && !(previous[1] && nextPack);
  const depth = showDirectory ? 0 : (current?.depth ?? 0) + Number(push);
  const entry = { ...window.history.state, ifLinesView: { packId: nextPack, depth } };
  if (push) window.history.pushState(entry, '', url);
  else window.history.replaceState(entry, '', url);
}, { immediate: true });

function handleViewHistory(event: PopStateEvent) {
  const showStory = new URLSearchParams(window.location.search).get('view') === STORY_VIEW;
  const packId = historyPackId(event.state?.ifLinesView?.packId);
  browseDirectory(!showStory && !packId);
  previewPackId.value = packId;
}

watchEffect(() => {
  if (typeof document === 'undefined') return;
  if (home.value) document.title = '人生 IF 线';
  else if (trackPack.value) document.title = `${trackPack.value.title} · 人生 IF 线`;
  else if (canvasMapOpen.value) document.title = `流向画布 · ${canvasTitle.value} · 人生 IF 线`;
  else document.title = `${question.value || '情境'} · 人生 IF 线`;
});

let mediaQuery: MediaQueryList | undefined;
const scrollRestoration = window.history.scrollRestoration;
function handleMediaChange(event: MediaQueryListEvent) {
  systemDark.value = event.matches;
}

onMounted(() => {
  // The directory restores its own focus and scroll position when it opens.
  window.history.scrollRestoration = 'manual';
  if (typeof window.matchMedia === 'function') {
    mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    mediaQuery.addEventListener('change', handleMediaChange);
  }
  window.addEventListener('storage', handleStorageChange);
  window.addEventListener('openai:set_globals', handleHostState);
  window.addEventListener('keydown', handleStoryKey);
  window.addEventListener('popstate', handleViewHistory);
  if (playing.value) heading.value?.focus({ preventScroll: true });
});
onUnmounted(() => {
  window.history.scrollRestoration = scrollRestoration;
  window.removeEventListener('storage', handleStorageChange);
  window.removeEventListener('openai:set_globals', handleHostState);
  window.removeEventListener('keydown', handleStoryKey);
  window.removeEventListener('popstate', handleViewHistory);
  mediaQuery?.removeEventListener('change', handleMediaChange);
  clearFlowMotion();
});

function clearFlowMotion() {
  if (flowTimer !== undefined) {
    window.clearTimeout(flowTimer);
    flowTimer = undefined;
  }
  flowMotionClass.value = '';
}

function triggerFlow(direction: 'forward' | 'backward' | 'branch') {
  if (!playing.value || !activeVisualSceneId.value) return;
  if (flowTimer !== undefined) window.clearTimeout(flowTimer);
  fluidSurgeKey.value += 1;
  fluidBackdrop.value?.setHovering(false);

  flowMotionClass.value = `flow-enter-${direction}`;
  flowTimer = window.setTimeout(() => {
    flowMotionClass.value = '';
    flowTimer = undefined;
  }, 780);
}

function updateRoute(openingPerson: string | null = null) {
  state.openingPerson = openingPerson;
  const currentKey = progressKey(state);
  const matching = state.savedRoutes.find(({ progress }) => progressKey(progress) === currentKey);
  if (matching) {
    state.activeRouteId = matching.id;
    state.alternateRoute ??= matching.progress.alternateRoute;
    state.savedRoutes = state.savedRoutes.filter(route => route.id !== matching.id);
    if (state.lastRouteId === matching.id) state.lastRouteId = state.savedRoutes.at(-1)?.id ?? null;
  }
  stageDrawerOpen.value = state.closed;
  recordsDrawerOpen.value = false;
  stepEvidenceOpen.value = false;
  endingOpen.value = state.closed;
  navigationOpen.value = false;
  comparisonOpen.value = false;
  journalOpen.value = false;
  save(toRaw(state));
  void nextTick(() => {
    if (!canvasMapOpen.value) heading.value?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  });
}

function recordCanvasVisit(chosen = false) {
  const { path, completed } = toRaw(state);
  const previousPath = path.length <= (chosen ? 2 : 1) ? completed.at(-1)?.path : undefined;
  const visit: CanvasVisit = { path, ...(previousPath ? { previousPath } : {}) };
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
  const unfinishedProgress = (!atEnd.value || continuation.value !== null)
    && (route.value.steps.length > 0 || state.completed.length > 0 || Boolean(state.openingPerson));
  if (keepJourney) {
    parkComparisonRoute();
  } else if (state.path.length && (unfinishedProgress || state.savedRoutes.length || state.alternateRoute)) {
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
  recordsDrawerOpen.value = false;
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

function rememberDirectory(trigger: HTMLElement) {
  directoryPosition = { scroll: window.scrollY, offset: trigger.getBoundingClientRect().top, trigger };
}

function openDirectoryScene(id: string, trigger: HTMLElement) {
  rememberDirectory(trigger);
  startRoute(null, id);
}

function openDirectoryOpening(packId: string, sceneId: string, trigger: HTMLElement) {
  rememberDirectory(trigger);
  startRoute(packId, sceneId);
}

function openPack(id: string, trigger?: HTMLElement) {
  if (trigger) rememberDirectory(trigger);
  const { tracks } = experiencePacks[id];
  if (tracks.length === 1) {
    startRoute(id, tracks[0][0]);
    return;
  }
  browsingDirectory.value = false;
  recordsDrawerOpen.value = false;
  canvasMapOpen.value = false;
  clearFlowMotion();
  previewPackId.value = id;
  journalOpen.value = false;
  void nextTick(() => {
    heading.value?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  });
}

function browseDirectory(open: boolean) {
  previewPackId.value = null;
  browsingDirectory.value = open;
  if (open) canvasMapOpen.value = false;
  journalOpen.value = false;
  if (open) {
    stageDrawerOpen.value = false;
    stepEvidenceOpen.value = false;
    endingOpen.value = false;
    navigationOpen.value = false;
    comparisonOpen.value = false;
  } else {
    recordsDrawerOpen.value = false;
    endingOpen.value = state.closed;
    stageDrawerOpen.value = state.closed;
  }
  void nextTick(() => {
    if (open && directoryPosition) {
      const { scroll, offset, trigger } = directoryPosition;
      if (trigger instanceof HTMLInputElement) directory.value?.focusLibrary();
      else (trigger.isConnected ? trigger : heading.value)?.focus({ preventScroll: true });
      window.scrollTo(0, trigger.isConnected ? window.scrollY + trigger.getBoundingClientRect().top - offset : scroll);
      directoryPosition = undefined;
      return;
    }
    heading.value?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  });
}

function returnToDirectory() {
  const depth = window.history.state?.ifLinesView?.depth;
  // Return to the original directory entry even when a pack picker sits between it and the story.
  if (depth) window.history.go(-depth);
  else browseDirectory(true);
}

function choose(pick: number) {
  canvasFocus.value = null;
  if (!canvasMapOpen.value) triggerFlow('forward');
  state.path = [...state.path, { pick }];
  recordCanvasVisit(true);
  updateRoute();
}

function selectPerspective(person: string | null) {
  triggerFlow(person ? 'forward' : 'backward');
  updateRoute(person);
}

function chooseFromCanvas(pick: number) {
  const id = route.value.id;
  if (choosingPerson.value && id) {
    closeCanvasMap();
    selectPerspective(choicePerson(scenes[id], pick));
  } else {
    choose(pick);
  }
}

function handleStoryKey(event: KeyboardEvent) {
  if (!playing.value || canvasMapOpen.value || event.defaultPrevented) return;
  if (event.isComposing || event.keyCode === 229
      || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const target = event.target;
  if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select'))) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    if (event.repeat) return;
    if (stageDrawerRef.value?.open) {
      stageDrawerRef.value.close();
      stageDrawerOpen.value = false;
    } else {
      stageDrawerOpen.value = true;
    }
    return;
  }
  if (stageDrawerRef.value?.open || state.closed) return;
  const control = target instanceof Element ? target.closest('button, a[href], summary, [role="button"]') : null;
  const direction = ['ArrowRight', 'ArrowDown'].includes(event.key) ? 1
    : ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 0;
  if (direction) {
    const selector = atEnd.value ? '[data-ending-choice]'
      : choosingPerson.value ? '[data-part="perspectives"] button' : '[data-part="options"] button';
    const buttons = Array.from(heading.value?.closest('article')?.querySelectorAll<HTMLButtonElement>(selector) ?? [])
      .filter(button => button.getClientRects().length > 0);
    if (buttons.length < 2) return;
    let index = buttons.findIndex(button => button === control);
    if (control && index === -1) {
      if (!endingAlternativesOpen.value || !control.matches('[data-action="ending-alternatives"]')) return;
      const firstAlternative = buttons.findIndex(button => button.closest('#story-ending-alternatives'));
      index = direction > 0 ? firstAlternative - 1 : firstAlternative;
    }
    const next = index === -1 ? (direction > 0 ? 0 : buttons.length - 1) : index + direction;
    event.preventDefault();
    buttons[(next + buttons.length) % buttons.length].focus();
    return;
  }
  if (event.repeat) return;
  if (event.key === 'Backspace' && canStepBack.value) {
    event.preventDefault();
    back();
    return;
  }
  if ((event.key === 'Enter' || event.key === ' ') && !control && !choosingPerson.value) {
    if (storyChoices.value.length === 1) {
      event.preventDefault();
      choose(storyChoices.value[0].pick);
    } else if (atEnd.value) {
      const onward = heading.value?.closest('article')?.querySelector<HTMLButtonElement>('[data-ending-choice][aria-keyshortcuts]');
      if (onward) {
        event.preventDefault();
        onward.click();
      }
    }
    return;
  }
  if (!/^[1-9]$/.test(event.key)) return;
  const index = Number(event.key) - 1;
  const profile = choosingPerson.value && openingPerspectives.value[index];
  if (profile) {
    event.preventDefault();
    selectPerspective(profile.person);
    return;
  }
  if (choosingPerson.value || storyChoices.value.length < 2) return;
  const choice = storyChoices.value[index];
  if (!choice) return;
  event.preventDefault();
  choose(choice.pick);
}

function continueExperience() {
  const next = continuation.value;
  if (!next) return;
  canvasFocus.value = null;
  if (!canvasMapOpen.value) triggerFlow('forward');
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
  triggerFlow('backward');
  state.path = state.path.slice(0, -1);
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
    path,
    pack,
    alternateRoute: alternateRoute && { ...alternateRoute },
    ...(endsPack ? { endsPack } : {}),
  };
}

function captureProgress(): JourneyProgress {
  return { ...copyExperience(state), openingPerson: state.openingPerson, closed: state.closed, completed: state.completed.map(copyExperience) };
}

function nextRouteId() {
  return Math.max(state.activeRouteId, ...state.savedRoutes.map(({ id }) => id)) + 1;
}

function progressKey({ path, completed, closed, openingPerson }: JourneyProgress) {
  return JSON.stringify([completed.map(chapter => chapter.path), path, closed, openingPerson ?? null]);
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
    ...captureProgress(), path: alternate.path, openingPerson: null, closed: alternate.closed, alternateRoute: null,
  });
}

function rewindToChoice(index: number, onAlternate: boolean, savedId?: number, openingPerson?: string) {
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

  openEarlierScene(prefix, experience.pack, progress.completed.slice(0, segment), openingPerson);
}

function chooseCanvasBranch(step: Step, index: number, pick: number) {
  const scene = scenes[step.id];
  const person = choicePerson(scene, pick);
  if (scene.perspectives?.[person]) {
    if (atEnd.value && !nextInJourney.value) saveFinishedJourney();
    rewindToChoice(index, false, undefined, person);
  } else {
    switchChoice(step, index - completedSteps.value.length, pick);
  }
}

function openEarlierScene(path: RoutePath, packId: string | null, completed: Experience[], openingPerson?: string) {
  const next = { path, pack: packId, completed, closed: false, alternateRoute: null, openingPerson };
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
  updateRoute(openingPerson);
}

function enterRecordedVisit(index: number) {
  const visit = state.visits[index];
  if (!visit) return;
  const path = visit.chosen ? visit.path.slice(0, -1) : visit.path;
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
    return { path: chapter, pack: null, alternateRoute: null, ...(endsPack ? { endsPack: true } : {}) };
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
  recordsDrawerOpen.value = false;
  canvasFocus.value = null;
  clearFlowMotion();
  updateRoute(point.progress.openingPerson);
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
    state.archivedJourneys.push(paths);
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
  if (!canvasMapOpen.value) triggerFlow('branch');
  beginComparison(step.id, index);
  state.path = path;
  recordCanvasVisit(true);
  updateRoute();
}

function tryEndingChoice(step: Step, index: number, pick: number) {
  if (!nextInJourney.value) saveFinishedJourney();
  const earlierSteps = completedSteps.value.length;
  if (index < earlierSteps) {
    rewindToChoice(index, false);
    if (route.value.id === step.id) choose(pick);
    return;
  }
  switchChoice(step, index - earlierSteps, pick);
}

function switchRoute() {
  const previous = state.alternateRoute;
  if (!previous) return;
  const key = progressKey({ ...state, openingPerson: null, path: previous.path, closed: previous.closed });
  const saved = state.savedRoutes.find(({ progress }) => progressKey(progress) === key);
  if (saved) {
    switchSavedProgress(saved.id);
    return;
  }
  canvasFocus.value = null;
  if (!canvasMapOpen.value) triggerFlow('branch');
  state.alternateRoute = { ...previous, path: state.path, closed: state.closed };
  state.path = previous.path;
  state.closed = previous.closed;
  updateRoute();
}

function otherPicks(step: Step) {
  return step.picks.filter(pick => pick !== step.pick);
}

async function openStepEvidence() {
  stageDrawerOpen.value = true;
  await nextTick();
  stepEvidenceOpen.value = true;
  await nextTick();
  stepEvidenceRef.value?.querySelector('summary')?.focus();
}

function revealToolSection(section: 'try-alt' | 'journey') {
  stageDrawerOpen.value = true;
  navigationOpen.value = true;

  void nextTick(() => {
    if (section === 'try-alt' && latestForkStep.value) {
      const stepEl = historyRef.value?.children[latestForkStep.value.index]?.querySelector('details');
      if (stepEl instanceof HTMLDetailsElement) {
        stepEl.open = true;
        stepEl.querySelector('summary')?.focus({ preventScroll: true });
        stepEl.scrollIntoView({ block: 'nearest' });
        return;
      }
    }
    historyRef.value?.querySelector('summary')?.focus({ preventScroll: true });
    historyRef.value?.scrollIntoView({ block: 'nearest' });
  });
}
</script>

<template>
  <main id="commute-if" :class="{ 'is-playing': playing, 'is-directory': home }">
    <header v-if="!playing" class="masthead">
      <div class="brand">
        <img class="brand-icon" :src="brandIcon" width="24" height="24" alt="" />
        <h1>人生 IF 线</h1>
      </div>
      <div class="masthead-actions">
        <div class="masthead-tools">
          <button v-if="home" class="btn-icon" type="button" aria-label="搜索经历"
            @click="directory?.focusSearch()">
            <Search :size="19" aria-hidden="true" />
          </button>
          <button v-if="records.length" class="btn-icon masthead-records" type="button" data-action="records"
            :aria-label="'手记（' + records.length + ' 条记录）'" :title="'手记（' + records.length + ' 条记录）'"
            :aria-expanded="recordsDrawerOpen" :aria-controls="recordsDrawerOpen ? 'records-drawer' : undefined"
            @click="recordsDrawerOpen = !recordsDrawerOpen">
            <NotebookText :size="17" aria-hidden="true" />
            <span class="masthead-records-count" aria-hidden="true">{{ records.length }}</span>
          </button>
          <button class="btn-icon" type="button" :aria-label="isDark ? '切到浅色界面' : '切到深色界面'"
            :title="isDark ? '切到浅色界面' : '切到深色界面'" @click="toggleTheme">
            <Sun v-if="isDark" :size="17" aria-hidden="true" />
            <Moon v-else :size="17" aria-hidden="true" />
          </button>
        </div>
        <button v-if="hasCurrentProgress ? (browsingDirectory || previewPackId) : lastSavedRoute"
          class="btn btn-primary masthead-return" type="button" data-action="return-to-story"
          :aria-describedby="mastheadProgressTitle ? 'masthead-progress-title' : undefined"
          :title="mastheadProgressTitle" @click="hasCurrentProgress ? browseDirectory(false) : switchSavedProgress()">
          <template v-if="home || !hasCurrentProgress">
            <span class="masthead-return-copy">
              <span>继续上次的情境</span>
              <span v-if="mastheadProgressTitle" id="masthead-progress-title" class="masthead-return-scene"
                aria-hidden="true">{{ mastheadProgressTitle }}</span>
            </span>
            <ArrowRight :size="15" aria-hidden="true" />
          </template>
          <template v-else>
            <ArrowLeft :size="15" aria-hidden="true" />
            <span>返回情境</span>
          </template>
        </button>
      </div>
    </header>

    <Directory v-if="home || directoryVisited" ref="directory" :active="home" :hidden="!home"
      :seen-scenes="playHistory.seenScenes" @pack="openPack" @scene="openDirectoryScene" @opening="openDirectoryOpening">
      <template #heading>
        <h2 id="directory-title" ref="heading" data-part="question" tabindex="-1">走进别人的<span>生活</span></h2>
      </template>
    </Directory>

    <section v-if="trackPack && !home" class="track-picker">
      <header class="track-picker-hero">
        <div class="track-picker-hero-shot">
          <SceneImage v-if="trackHeroSceneId" :key="trackHeroSceneId" :scene-id="trackHeroSceneId" mode="cover" />
        </div>
        <div class="track-picker-hero-scrim" aria-hidden="true" />
        <div class="track-picker-hero-inner">
          <div class="track-picker-top">
            <p v-if="trackStages.length === 1" class="eyebrow-tag">{{ trackStages[0] }}</p>
            <button class="btn-link" type="button" @click="returnToDirectory">
              <ArrowLeft :size="14" aria-hidden="true" />
              <span>返回经验目录</span>
            </button>
          </div>
          <h2 ref="heading" data-part="question" tabindex="-1">{{ question }}</h2>
          <div class="track-picker-hero-meta">
            <span>{{ trackPack.tracks.length }} 个真实开局 · 选一幕走进</span>
            <span>情境插图</span>
          </div>
        </div>
      </header>
      <div class="options track-options" data-part="options" role="group" aria-label="从哪一幕开始">
        <DirectoryCard v-for="[id, label, detail] in trackPack.tracks" :key="id" class="directory-story-card--compact"
          :scene-id="id" :label="label"
          :detail="detail" :badge="trackStages.length > 1 ? entryById.get(id)?.stage : undefined"
          @pointerenter="$event.pointerType === 'mouse' && (hoveredTrackId = id)"
          @focus="($event.currentTarget as HTMLElement).matches(':focus-visible') && (hoveredTrackId = id)"
          @click="startRoute(trackPackId, id)" />
      </div>
    </section>

    <section v-if="playing" class="flow-workspace" data-canvas="workspace"
      :class="{ 'flow-workspace--map': canvasMapOpen }">
      <div class="flow-top-bar">
        <button v-if="!stageDrawerOpen" class="flow-ribbon-toggle flow-ribbon-dir" type="button" data-action="entries"
          aria-label="经验目录" title="经验目录" @click="returnToDirectory">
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
          :resume-label="lastSavedRoute ? `继续 · ${savedProgressTitle}` : undefined"
          @toggle-map="toggleCanvasMap"
          @open-map-at="openCanvasAt"
          @return-to-progress="switchSavedProgress"
        />
        <button v-if="!canvasMapOpen" class="flow-ribbon-toggle flow-ribbon-more" type="button" data-action="stage-menu"
          aria-label="更多操作" title="更多操作" aria-keyshortcuts="Escape" :aria-expanded="stageDrawerOpen"
          :aria-controls="stageDrawerOpen ? 'stage-drawer' : undefined"
          @click="stageDrawerOpen = !stageDrawerOpen">
          <Ellipsis :size="16" aria-hidden="true" />
        </button>
      </div>

      <div class="flow-viewport">

        <article v-show="!canvasMapOpen" class="story-page scene-stage" data-canvas="stage"
          :class="[flowMotionClass, { 'chapter-cut': chapterCut, 'story-page--ended': atEnd && !state.closed, 'story-page--chapter-opening': openingChapter && !state.closed, 'scene-stage--illustrated': hasSceneArtwork, 'scene-stage--closed': state.closed, 'scene-stage--cast': choosingPerson, 'scene-stage--epilogue': storyByline && atEnd && resultCaption && !state.closed }]"
          :style="stageStyle" aria-labelledby="story-title">
          <FluidBackdrop
            v-if="firstArtworkSettled || !hasSceneArtwork"
            ref="fluidBackdrop"
            :atmosphere="stageAtmosphere"
            :surge-key="fluidSurgeKey"
            :subtle="hasSceneArtwork"
            :active="!canvasMapOpen"
          />
          <SceneImage v-if="artworkSceneId && hasSceneArtwork"
            :scene-id="artworkSceneId" :ending="atEnd" :selection="choosingPerson"
            @settled="firstArtworkSettled = true" />
          <div class="stage-scrim" aria-hidden="true" />
          <div class="story-copy">
            <aside v-if="resultStep && !atEnd" class="story-result" aria-label="行动结果">
              <p v-if="resultContext" data-part="result-context">
                <span class="story-chapter-icon" role="img" aria-label="换了一位当事人"
                  title="换了一位当事人"><UsersRound :size="14" aria-hidden="true" /></span>{{ resultContext }}
              </p>
              <p v-if="question !== actionLabel(resultStep.id, resultStep.pick)" class="story-result-action">
                {{ actionLabel(resultStep.id, resultStep.pick) }}
              </p>
              <p data-part="feedback-text" aria-live="polite">{{ resultStep.consequence }}</p>
              <button v-if="!state.closed" class="btn story-secondary-action" type="button"
                data-action="step-evidence"
                aria-haspopup="dialog" @click="openStepEvidence">
                <BookOpen :size="16" aria-hidden="true" />
                <span>原文出处</span>
              </button>
            </aside>
            <div class="story-heading">
              <p v-if="storyByline && !state.closed" id="story-byline" class="story-byline" data-part="story-byline">{{ storyByline }}</p>
              <p v-if="scene?.play && !state.closed" class="story-place">
                <MapPin :size="14" aria-hidden="true" />
                <span>{{ scene.play.place }}</span>
              </p>
              <h1 id="story-title" ref="heading" class="story-title"
                :class="{ 'story-title--hidden': hideStoryTitle, 'story-title--caption': atEnd }"
                data-part="question" :aria-describedby="storyByline && !state.closed ? 'story-byline' : undefined" tabindex="-1">
                <span v-if="showChapterHandoff && !hideStoryTitle" class="story-chapter-icon" data-part="chapter-handoff"
                  role="img" aria-label="另一段亲历" title="另一段亲历"><UsersRound :size="14" aria-hidden="true" /></span>{{ question }}
              </h1>
            </div>
            <div class="story-body">
              <p v-if="resultContext && atEnd" class="story-prose" data-part="result-context">
                <span class="story-chapter-icon" role="img" aria-label="换了一位当事人"
                  title="换了一位当事人"><UsersRound :size="14" aria-hidden="true" /></span>{{ resultContext }}
              </p>
              <p v-if="resultStep && atEnd" class="story-prose" data-part="feedback-text"
                aria-live="polite">{{ resultStep.consequence }}</p>
              <OpeningPerspectives v-if="choosingPerson" :profiles="openingPerspectives" @select="selectPerspective" />
              <div v-if="context && !state.closed && !choosingPerson" class="story-narration" data-part="context">
                <p v-for="(paragraph, index) in openingParagraphs" :key="index" class="story-prose"
                  :data-part="carryover && index === 0 ? 'previous-outcome' : undefined">
                  <span v-if="showChapterHandoff && hideStoryTitle && index === 0" class="story-chapter-icon" data-part="chapter-handoff"
                    role="img" aria-label="另一段亲历" title="另一段亲历"><UsersRound :size="14" aria-hidden="true" /></span>{{ paragraph }}
                </p>
              </div>
              <p v-if="comparisonNote && !state.closed && !openingPerspectives.length" class="text-muted" data-part="choice-context">{{ comparisonNote }}</p>
              <div
                v-if="storyChoices.length && !choosingPerson"
                class="options story-options"
                data-part="options"
                role="group"
                aria-label="这一段的走法"
                @mouseenter="fluidBackdrop?.setHovering(true)"
                @mouseleave="fluidBackdrop?.setHovering(false)"
              >
                <button v-if="storyChoices.length === 1" class="btn story-next" type="button"
                  aria-keyshortcuts="Enter Space" @click="choose(storyChoices[0].pick)">
                  <span>
                    {{ storyChoices[0].label }}
                    <span v-if="storyChoices[0].revisit" class="option-visited" role="img" aria-label="已走过" title="已走过">
                      <History :size="13" aria-hidden="true" />
                    </span>
                    <span v-if="storyChoices[0].handoff" class="option-detail">{{ storyChoices[0].handoff }}</span>
                    <span v-if="storyChoices[0].detail && !selectedPerspective" class="option-detail">{{ storyChoices[0].detail }}</span>
                  </span>
                  <ArrowRight :size="16" aria-hidden="true" />
                </button>
                <template v-else>
                  <ChoiceCard v-for="(choice, index) in storyChoices" :key="choice.pick" variant="choice" :label="choice.label"
                    :handoff="choice.handoff" :detail="choice.detail" :shortcut="index + 1" :revisit="choice.revisit" @click="choose(choice.pick)" />
                </template>
              </div>
              <button v-if="selectedPerspective" class="btn story-related-link" type="button" @click="selectPerspective(null)">
                <ArrowLeft :size="15" aria-hidden="true" />重新选人
              </button>
              <div v-if="nextPreview || relatedChapter || nextStories.length || nextIndependent || endingAlternative"
                class="story-ending-links">
                <div v-if="nextPreview || relatedChapter || nextStories.length || nextIndependent" class="story-onward">
                  <span v-if="relatedChapter || nextIndependent || firstStoryOpening" id="ending-story-kind" hidden>另一段亲历</span>
                  <div v-if="nextPreview">
                    <div v-if="showKanshan" class="story-companion" data-part="kanshan-companion">
                      <img :src="kanshanWave" width="54" height="72" alt="" />
                      <div>
                        <p class="story-companion-name">刘看山</p>
                        <p>再往前走就是大三了。家里供不起你再备考一年。</p>
                      </div>
                    </div>
                    <div data-part="continuation">
                      <button class="btn story-next" type="button" data-ending-choice
                        aria-keyshortcuts="Enter Space" @click="continueExperience">
                        <span>{{ showKanshan ? '走到大三' : nextPreview }}</span>
                        <ArrowRight :size="16" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <button v-else-if="relatedChapter" class="btn story-related-link" type="button" data-part="related-experience"
                    data-ending-choice aria-keyshortcuts="Enter Space" aria-describedby="ending-story-kind"
                    @click="followSuggestedScene(relatedChapter.packId, relatedChapter.id)">
                    <span><span class="story-chapter-icon" aria-hidden="true"><UsersRound :size="14" /></span>{{ relatedChapter.title }}</span>
                    <ArrowRight :size="15" aria-hidden="true" />
                  </button>
                  <button v-else-if="nextIndependent" class="btn story-related-link" type="button" data-part="next-independent"
                    aria-keyshortcuts="Enter Space" aria-describedby="ending-story-kind"
                    data-ending-choice @click="followSuggestedScene(nextIndependent.packId, nextIndependent.id)">
                    <span><span class="story-chapter-icon" aria-hidden="true"><UsersRound :size="14" /></span>{{ nextIndependent.label }}</span>
                    <ArrowRight :size="15" aria-hidden="true" />
                  </button>
                  <section v-if="nextStories.length" data-part="next-stories"
                    aria-label="接下来可以体验的情境">
                    <div class="options">
                      <ChoiceCard v-for="option in nextStories" :key="option.id + ':' + (option.pick ?? '')" variant="track"
                        :label="option.label" :detail="option.detail" :revisit="option.revisit" :new-experience="option.pick === undefined"
                        :aria-describedby="option.pick === undefined ? 'ending-story-kind' : undefined"
                        data-ending-choice :aria-keyshortcuts="option === firstStoryOpening ? 'Enter Space' : undefined"
                        @click="followSuggestedScene(option.packId, option.id, option.pick)" />
                    </div>
                  </section>
                </div>
                <button v-if="earlierFork" class="btn-icon story-ending-branch" type="button"
                  data-action="ending-alternatives" aria-label="其他走法" title="回看之前的岔路" :aria-expanded="endingAlternativesOpen"
                  aria-controls="story-ending-alternatives" @click="endingAlternativesOpen = !endingAlternativesOpen">
                  <Split :size="18" aria-hidden="true" />
                </button>
                <EndingAlternatives v-if="endingAlternative" v-show="!earlierFork || endingAlternativesOpen"
                  :fork="endingAlternative" :question="earlierFork ? endingAlternative.question : undefined"
                  @choose="tryEndingChoice" />
              </div>
              <button v-if="endingPerspectiveFork !== undefined" class="btn story-related-link" type="button"
                data-action="compare-perspectives" @click="openCanvasAt(endingPerspectiveFork)">
                {{ endingPerspectiveLabel }}<ArrowRight :size="15" aria-hidden="true" />
              </button>
              <div v-if="atEnd && !state.closed" class="story-actions story-ending-tools viz-row"
                :data-part="nextPreview ? undefined : 'journey-end'" role="group" aria-label="这段经历的资料">
                <button v-if="resultStep" class="btn story-secondary-action" type="button"
                  data-action="step-evidence"
                  aria-haspopup="dialog" @click="openStepEvidence">
                  <BookOpen :size="16" aria-hidden="true" />
                  <span>原文出处</span>
                </button>
                <button class="btn story-secondary-action" type="button" data-action="close-ending"
                  aria-haspopup="dialog" aria-describedby="story-save-hint" @click="finishExperience">
                  <Library :size="16" aria-hidden="true" />
                  <span>查看和下载经验包</span>
                </button>
                <p id="story-save-hint" class="story-save-hint">打开经验包时，这段经历会保存到此浏览器的手记。</p>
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
          :current-perspective="displayedPerspective"
          :current-choices="canvasChoices"
          :current-picks="selectedPerspective?.actions ?? route.picks"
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
          @choose="chooseFromCanvas"
          @advance="canvasNext[$event]?.advance()"
          @branch="chooseCanvasBranch"
          @switch-route="switchRoute"
          @rewind="rewindToChoice"
          @enter-visit="enterRecordedVisit"
          @resume-saved="switchSavedProgress"
        />
      </div>
    </section>

    <dialog v-if="playing && stageDrawerOpen && !canvasMapOpen" id="stage-drawer" ref="stageDrawerRef"
      class="stage-drawer" data-part="stage-drawer" aria-labelledby="stage-drawer-title"
      v-bind="dialogLightDismiss" @close="$event.target === stageDrawerRef && (stageDrawerOpen = false)">
      <header class="stage-drawer-header">
        <h2 id="stage-drawer-title">回看与设置</h2>
        <div class="stage-drawer-header-actions">
          <button class="btn btn-ghost stage-drawer-dir" type="button" data-action="entries"
            aria-label="经验目录" title="经验目录" @click="returnToDirectory">
            <ArrowLeft :size="15" aria-hidden="true" />
            <span>目录</span>
          </button>
          <button class="btn-icon" type="button" :aria-label="isDark ? '切到浅色界面' : '切到深色界面'"
            :title="isDark ? '切到浅色界面' : '切到深色界面'" @click="toggleTheme">
            <Sun v-if="isDark" :size="17" aria-hidden="true" />
            <Moon v-else :size="17" aria-hidden="true" />
          </button>
          <button class="btn-icon" type="button" aria-label="关闭菜单" autofocus @click="stageDrawerRef?.close()">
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

        <div v-if="hasQuickActions" class="quick-bar" role="group" aria-label="快捷操作">
          <button v-if="canStepBack" class="quick-btn" type="button" data-quick="back" @click="back">
            <Undo2 :size="15" aria-hidden="true" />
            <span>退回上一幕</span>
          </button>
          <button v-if="showAlternativeShortcut" class="quick-btn quick-btn--accent" type="button"
            data-quick="try-alt" @click="revealToolSection('try-alt')">
            <GitBranch :size="15" aria-hidden="true" />
            <span>试试另一种走法</span>
          </button>
          <button v-if="!state.closed && !atEnd && last" class="quick-btn" type="button" data-action="finish"
            @click="setClosed(true)">
            <CirclePause :size="15" aria-hidden="true" />
            <span>在这里停一停</span>
          </button>
          <button v-if="state.pack && pack && pack.tracks.length > 1" class="quick-btn" type="button" data-action="pack"
            @click="openPack(state.pack)">
            <RotateCcw :size="15" aria-hidden="true" />
            <span>查看包内其他情境</span>
          </button>
        </div>

        <section v-if="playing" data-part="tools">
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
                        :handoff="stepHandoff(step, pick)" :revisit="playHistory.readChoices.has(`${step.id}:${pick}`)"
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
          <details class="tool-section" data-part="key-guide">
            <summary>
              <span class="tool-summary-title">
                <Keyboard class="tool-summary-icon" :size="15" aria-hidden="true" />
                <span>按键说明</span>
              </span>
              <ChevronDown class="drawer-chevron" :size="16" aria-hidden="true" />
            </summary>
            <dl class="tool-content story-keys">
              <dt>方向键</dt>
              <dd>切换人物、行动或结尾选项</dd>
              <dt><kbd>1</kbd>–<kbd>9</kbd></dt>
              <dd>直接选择对应编号的选项</dd>
              <dt><kbd>Enter</kbd> 或 <kbd>空格</kbd></dt>
              <dd>确认选中的走法。只有一个行动时可直接继续。在结尾直接按键，会接着往前读。</dd>
              <dt><kbd>Backspace</kbd></dt>
              <dd>退回上一幕</dd>
              <dt><kbd>Esc</kbd></dt>
              <dd>开关菜单</dd>
            </dl>
          </details>
        </section>

        <details v-if="records.length" ref="journalRef" class="tool-section" data-part="journal"
          :open="journalOpen" @toggle="journalOpen = ($event.currentTarget as HTMLDetailsElement).open">
          <summary>
            <span class="tool-summary-title">
              <NotebookText class="tool-summary-icon" :size="15" aria-hidden="true" />
              <span>手记（{{ records.length }} 条记录）</span>
            </span>
            <ChevronDown class="drawer-chevron" :size="16" aria-hidden="true" />
          </summary>
          <div v-if="journalOpen" class="tool-content">
            <RecordList :records="records" />
          </div>
        </details>
      </div>
    </dialog>

    <dialog v-if="!playing && recordsDrawerOpen && records.length" id="records-drawer" ref="recordsDrawerRef"
      class="stage-drawer" data-part="records-drawer" aria-labelledby="records-drawer-title"
      v-bind="dialogLightDismiss" @close="recordsDrawerOpen = false">
      <header class="stage-drawer-header">
        <h2 id="records-drawer-title">手记（{{ records.length }} 条记录）</h2>
        <button class="btn-icon" type="button" aria-label="关闭手记" autofocus @click="recordsDrawerRef?.close()">
          <X :size="18" aria-hidden="true" />
        </button>
      </header>
      <div class="stage-drawer-body">
        <div data-part="journal">
          <RecordList :records="records" />
        </div>
      </div>
    </dialog>

  </main>
</template>
