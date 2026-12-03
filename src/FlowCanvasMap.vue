<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, useId, watch } from 'vue';
import gsap from 'gsap/gsap-core';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, ChevronDown, Crosshair, Ellipsis, Eye, Flag, Focus, GitBranch, GitCompareArrows, SkipForward, X, ZoomIn, ZoomOut } from '@lucide/vue';
import FlowEdgeAccent from './FlowEdgeAccent.vue';
import FlowReplayStory from './FlowReplayStory.vue';
import SceneImage from './SceneImage.vue';
import SourceList from './SourceList.vue';
import { comparisonNotes, scenes } from './data.ts';
import { attachDialogLightDismiss, dialogLightDismiss } from './dialog.ts';
import { entryById } from './directory.ts';
import { actionLabel, canvasVisitScene, choiceDetail, choicePerson, choiceTransitionContext, locate, narrativeForScene, routeEndpointTitle, sharedRouteSteps, visitsFromPaths } from './routes.ts';
import { getSceneArtwork, sceneAtmosphere } from './sceneVisuals.ts';
import type { AlternateRoute, CanvasVisit, RoutePath, SavedRoute, ScenePerspective, Step } from './types.ts';

interface ChoicePreview {
  pick: number;
  label: string;
  detail: string;
}

const props = defineProps<{
  completedSteps: Step[];
  currentSteps: Step[];
  currentSceneId: string | null;
  currentPerspective?: ScenePerspective;
  currentTitle: string;
  currentChoices: ChoicePreview[];
  currentPicks: number[];
  continuations: { id: string; title: string; detail: string }[];
  visits: CanvasVisit[];
  replayVisits: CanvasVisit[];
  activePath: RoutePath;
  hasEarlierJourneys: boolean;
  routeFocus: { index: number } | null;
  alternateRoute: AlternateRoute | null;
  savedRoutes: SavedRoute[];
  activeRouteId: number;
  atEnd: boolean;
  closed: boolean;
}>();

const emit = defineEmits<{
  close: [];
  choose: [pick: number];
  advance: [index: number];
  branch: [step: Step, index: number, pick: number];
  'switch-route': [];
  rewind: [index: number, onAlternate: boolean, savedId?: number];
  'enter-visit': [index: number];
  'resume-saved': [id: number];
}>();

interface CanvasNode {
  key: string;
  kind: 'visited' | 'current' | 'branch' | 'choice' | 'continuation' | 'alternate' | 'saved' | 'resume' | 'record';
  x: number;
  y: number;
  sceneId: string;
  artworkId?: string;
  title: string;
  subtitle: string;
  badge?: string;
  hasArtwork: boolean;
  atmoStyle: Record<string, string>;
  atmoPaths: string[];
  routeIndex?: number;
  savedId?: number;
  visitIndex?: number;
  retainedVisitIndex?: number;
  relationship?: string;
  actionPick?: number;
  branchTarget?: { step: Step; index: number; pick: number };
  review?: ReviewTarget;
}

interface ReviewTarget {
  id: string;
  picks: number[];
  perspective?: ScenePerspective;
  previous?: Step;
  startsSegment: boolean;
  step?: Step;
  rewindIndex?: number;
}

interface CanvasEdge {
  key: string;
  target: string;
  d: string;
  kind: 'walked' | 'branch' | 'upcoming' | 'alternate' | 'saved';
  label?: string;
  visitIndex?: number;
  retained?: true;
  related?: true;
  otherPerson?: boolean;
}

interface RetainedVisit {
  visit: CanvasVisit;
  index: number;
  relationship?: { anchor: CanvasNode; label: string };
}

const NODE_W = 236;
const NODE_H = 204;
const COL_GAP = 64;
const ROW_GAP = 32;
const PAD_X = 72;
const PAD_Y = 72;
const PAN_STEP = 96;
const panDirections = {
  ArrowUp: { icon: ArrowUp, label: '向上平移画布', x: 0, y: PAN_STEP },
  ArrowLeft: { icon: ArrowLeft, label: '向左平移画布', x: PAN_STEP, y: 0 },
  ArrowDown: { icon: ArrowDown, label: '向下平移画布', x: 0, y: -PAN_STEP },
  ArrowRight: { icon: ArrowRight, label: '向右平移画布', x: -PAN_STEP, y: 0 },
};

const viewportRef = ref<HTMLElement>();
const dockRef = ref<HTMLElement>();
const morePanel = ref<HTMLElement>();
const moreButton = ref<HTMLButtonElement>();
const morePanelId = useId();
const nativePopover = 'popover' in HTMLElement.prototype && 'popoverTargetElement' in HTMLButtonElement.prototype;
const replayPanel = ref<HTMLElement>();
const reviewDialog = ref<HTMLDialogElement>();
const reviewing = ref<CanvasNode>();
const focusedRouteIndex = ref(props.routeFocus?.index);
const showingHistory = ref(!props.routeFocus && !props.savedRoutes.length && props.hasEarlierJourneys && props.visits.length <= 4);
const replayIndex = ref<number>();
const playbackIndex = ref<number>();
const playbackAll = ref(false);
const retainedPreference = defineModel<boolean | undefined>('retainedExpanded');
const timelineExpanded = ref(true);
const playbackPhase = ref<0 | 1 | 2>(0);
const playbackFinished = ref(false);
const playingReplay = ref(false);
const replayToggle = ref<HTMLButtonElement>();
let replayTimer: number | undefined;
let replayDeadline = 0;
let replayRemaining = 0;
const camera = reactive({ panX: 0, panY: 0, zoom: 1 });
const viewingOverview = ref(false);
const moreControlsOpen = ref(false);
const dragging = ref(false);
const hoveredNodeKey = ref<string>();
const keyboardNodeKey = ref<string>();
let dragStartX = 0;
let dragStartY = 0;
let dragOriginX = 0;
let dragOriginY = 0;
let dragPointer: number | undefined;
let suppressClick = false;

function trimText(value: string, max = 20): string {
  const clean = value.trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

function makeEdgePath(fromX: number, fromY: number, toX: number, toY: number): string {
  const dx = Math.max(44, (toX - fromX) * 0.52);
  return `M ${fromX} ${fromY} C ${fromX + dx} ${fromY}, ${toX - dx} ${toY}, ${toX} ${toY}`;
}

function reviewForStep(step: Step, previous: Step | undefined, rewindIndex?: number): ReviewTarget {
  return { id: step.id, picks: step.picks, step, previous, rewindIndex, startsSegment: step.position === 1 };
}

function reviewParagraphs({ id, step, previous, startsSegment, perspective }: ReviewTarget) {
  const profile = perspective ?? (step && scenes[id].perspectives?.[step.who]);
  return (profile?.opening ?? narrativeForScene(id, previous, startsSegment)).trim().split(/\n+/);
}

function nodeArtwork(node: CanvasNode) {
  const step = node.review?.step;
  return node.artworkId ?? (step && scenes[step.id].perspectives?.[step.who]?.artwork) ?? node.sceneId;
}

const review = computed(() => {
  const target = reviewing.value?.review;
  if (!target) return null;
  const { id, step } = target;
  const scene = scenes[id];
  const picks = step && scene.perspectives?.[step.who]
    ? target.picks.filter(pick => choicePerson(scene, pick) === step.who) : target.picks;
  return {
    title: (picks.length === 1 ? scene.guidedTitle : undefined) ?? scene.play?.title ?? scene.title,
    paragraphs: reviewParagraphs(target),
    note: picks.length > 1 ? comparisonNotes[id] : undefined,
    rewindIndex: target.rewindIndex,
    choices: picks.map(pick => {
      const selected = pick === step?.pick;
      return {
        pick,
        label: actionLabel(id, pick),
        detail: choiceDetail(id, pick),
        selected,
        outcome: selected ? step.consequence : scene.choices[pick][2],
        source: { id, pick, who: choicePerson(scene, pick) },
      };
    }),
  };
});

function trailKey(steps: Step[], length: number) {
  return JSON.stringify(steps.slice(0, length).map(({ id, pick, position }) => [id, pick, position]));
}

const routeGraph = computed(() => {
  const nodes: CanvasNode[] = [];
  const edges: CanvasEdge[] = [];
  const completedCount = props.completedSteps.length;
  const allWalked = [...props.completedSteps, ...props.currentSteps];
  const spineSlots: { x: number; y: number; step?: Step }[] = [];

  let minRow = 0;
  let maxRow = 0;
  const occupiedRowsByCol = new Map<number, Set<number>>();
  const reserveSlot = (col: number, preferredRow: number): number => {
    const used = occupiedRowsByCol.get(col) ?? new Set<number>([0]);
    let row = preferredRow;
    while (used.has(row)) {
      row = row > 0 ? row + 1 : row - 1;
    }
    used.add(row);
    occupiedRowsByCol.set(col, used);
    minRow = Math.min(minRow, row);
    maxRow = Math.max(maxRow, row);
    return row;
  };

  allWalked.forEach((step, idx) => {
    const col = idx;
    const x = PAD_X + col * (NODE_W + COL_GAP);
    const y = 0;
    const scene = scenes[step.id];
    const stage = entryById.get(step.id)?.stage;
    const atmo = sceneAtmosphere(step.id, stage);

    nodes.push({
      key: `walked-${idx}-${step.id}`,
      kind: 'visited',
      routeIndex: idx,
      review: reviewForStep(step, allWalked[idx - 1], idx),
      x,
      y,
      sceneId: step.id,
      title: scene?.play?.title ?? scene?.title ?? step.label,
      subtitle: trimText(actionLabel(step.id, step.pick), 24),
      badge: scene.perspectives?.[step.who]?.name ?? (idx === 0 ? '起点' : undefined),
      hasArtwork: Boolean(getSceneArtwork(step.id)),
      atmoStyle: atmo.style,
      atmoPaths: atmo.paths,
    });
    spineSlots.push({ x, y, step });

    if (idx > 0) {
      const prev = spineSlots[idx - 1];
      edges.push({
        key: `spine-${idx}`,
        target: `walked-${idx}-${step.id}`,
        d: makeEdgePath(prev.x + NODE_W, prev.y + NODE_H / 2, x, y + NODE_H / 2),
        kind: 'walked',
        label: trimText(actionLabel(prev.step!.id, prev.step!.pick), 14),
      });
    }

    if ((idx >= completedCount || scene.perspectives) && step.picks.length > 1) {
      const altPicks = step.picks.filter(p => p !== step.pick);
      altPicks.forEach((altPick, altIdx) => {
        const person = choicePerson(scene, altPick);
        const profile = scene.perspectives?.[person];
        if (idx < completedCount && !profile) return;
        const branchCol = col + 1;
        const row = reserveSlot(branchCol, altIdx + 1);
        const bx = PAD_X + branchCol * (NODE_W + COL_GAP);
        const by = row * (NODE_H + ROW_GAP);
        const altLabel = actionLabel(step.id, altPick);
        const nextSceneId = scene.choices[altPick]?.[1] ?? step.id;
        const branchAtmo = sceneAtmosphere(nextSceneId, stage);

        nodes.push({
          key: `branch-${idx}-${altPick}`,
          kind: 'branch',
          x: bx,
          y: by,
          sceneId: nextSceneId,
          title: altLabel,
          subtitle: trimText(choiceDetail(step.id, altPick), 24),
          badge: profile ? `${profile.name}的走法` : 'IF 分支',
          artworkId: profile?.artwork,
          hasArtwork: Boolean(profile || (nextSceneId !== step.id && getSceneArtwork(nextSceneId))),
          atmoStyle: branchAtmo.style,
          atmoPaths: branchAtmo.paths,
          branchTarget: { step, index: idx, pick: altPick },
        });
        edges.push({
          key: `branch-edge-${idx}-${altPick}`,
          target: `branch-${idx}-${altPick}`,
          d: makeEdgePath(x + NODE_W, y + NODE_H / 2, bx, by + NODE_H / 2),
          kind: 'branch',
          otherPerson: Boolean(profile && person !== step.who),
        });
      });
    }
  });

  const activeCol = allWalked.length;
  const activeX = PAD_X + activeCol * (NODE_W + COL_GAP);
  const activeY = 0;
  const activeSceneId = props.currentSceneId ?? props.currentSteps.at(-1)?.id ?? props.completedSteps.at(-1)?.id ?? '';
  const activeStage = entryById.get(activeSceneId)?.stage;
  const activeAtmo = sceneAtmosphere(activeSceneId, activeStage);
  const activeScene = activeSceneId ? scenes[activeSceneId] : undefined;
  const last = allWalked.at(-1);
  const activeReview = props.atEnd && last
    ? reviewForStep(last, allWalked.at(-2), allWalked.length - 1)
    : activeScene ? {
      id: activeSceneId, picks: props.currentPicks, previous: last, startsSegment: !props.currentSteps.length,
      perspective: props.currentPerspective,
    } : undefined;

  nodes.push({
    key: `current-${activeSceneId}`,
    kind: 'current',
    routeIndex: allWalked.length,
    review: activeReview,
    x: activeX,
    y: activeY,
    sceneId: activeSceneId,
    artworkId: props.currentPerspective?.artwork,
    title: props.currentTitle || activeScene?.title || '当前节点',
    subtitle: props.savedRoutes.length ? '' : props.atEnd ? '本段走法已落点' : props.closed ? '已在这里停驻' : '当前所在画面',
    badge: props.savedRoutes.length ? '当前' : props.atEnd ? '落点' : '当前画面',
    hasArtwork: Boolean(getSceneArtwork(activeSceneId)),
    atmoStyle: activeAtmo.style,
    atmoPaths: activeAtmo.paths,
  });

  if (spineSlots.length > 0) {
    const prev = spineSlots[spineSlots.length - 1];
    edges.push({
      key: 'spine-current',
      target: `current-${activeSceneId}`,
      d: makeEdgePath(prev.x + NODE_W, prev.y + NODE_H / 2, activeX, activeY + NODE_H / 2),
      kind: 'walked',
      label: trimText(actionLabel(prev.step!.id, prev.step!.pick), 14),
    });
  }

  const alternateRoute = props.alternateRoute;
  if (alternateRoute) {
    const alternateSteps = locate(alternateRoute.path).steps;
    const altSteps = alternateSteps.slice(alternateRoute.fork);
    if (altSteps.length) {
      const forkAbsIdx = Math.max(0, completedCount + alternateRoute.fork - 1);
      const anchor = spineSlots[forkAbsIdx];
      let prevAltX = anchor ? anchor.x : activeX;
      let prevAltY = anchor ? anchor.y : activeY;
      altSteps.forEach((step, idx) => {
        const previous = alternateSteps[alternateRoute.fork + idx - 1] ?? props.completedSteps.at(-1);
        const col = (anchor ? forkAbsIdx + 1 : activeCol + 1) + idx;
        const row = reserveSlot(col, -1);
        const ax = PAD_X + col * (NODE_W + COL_GAP);
        const ay = row * (NODE_H + ROW_GAP);
        const st = entryById.get(step.id)?.stage;
        const atmo = sceneAtmosphere(step.id, st);

        nodes.push({
          key: `alt-${idx}-${step.id}`,
          kind: 'alternate',
          review: reviewForStep(step, previous, alternateRoute.fork + idx),
          x: ax,
          y: ay,
          sceneId: step.id,
          title: actionLabel(step.id, step.pick),
          subtitle: step.consequence ? trimText(step.consequence, 24) : '另一条对比路线',
          badge: idx === 0 ? '另一条线' : undefined,
          hasArtwork: Boolean(getSceneArtwork(step.id)),
          atmoStyle: atmo.style,
          atmoPaths: atmo.paths,
        });
        edges.push({
          key: `alt-edge-${idx}`,
          target: `alt-${idx}-${step.id}`,
          d: makeEdgePath(prevAltX + NODE_W, prevAltY + NODE_H / 2, ax, ay + NODE_H / 2),
          kind: 'alternate',
        });
        prevAltX = ax;
        prevAltY = ay;
      });
    }
  }

  let maxCol = activeCol;
  if (!props.atEnd && !props.closed && props.currentChoices.length) {
    const choiceCol = activeCol + 1;
    maxCol = Math.max(maxCol, choiceCol);
    const count = props.currentChoices.length;
    const startOffset = -((count - 1) * (NODE_H + ROW_GAP)) / 2;

    props.currentChoices.forEach((choice, idx) => {
      const cx = PAD_X + choiceCol * (NODE_W + COL_GAP);
      const cy = startOffset + idx * (NODE_H + ROW_GAP);
      const nextId = activeScene?.choices[choice.pick]?.[1] ?? activeSceneId;
      const profile = activeScene?.perspectives?.[choicePerson(activeScene, choice.pick)];
      const choiceAtmo = sceneAtmosphere(nextId, activeStage);

      nodes.push({
        key: `upcoming-${choice.pick}`,
        kind: 'choice',
        x: cx,
        y: cy,
        sceneId: nextId,
        title: choice.label,
        subtitle: trimText(choice.detail, 24),
        artworkId: profile?.artwork,
        hasArtwork: Boolean(profile || (nextId !== activeSceneId && getSceneArtwork(nextId))),
        atmoStyle: choiceAtmo.style,
        atmoPaths: choiceAtmo.paths,
        actionPick: choice.pick,
      });
      edges.push({
        key: `upcoming-edge-${choice.pick}`,
        target: `upcoming-${choice.pick}`,
        d: makeEdgePath(activeX + NODE_W, activeY + NODE_H / 2, cx, cy + NODE_H / 2),
        kind: 'upcoming',
      });
    });
    minRow = Math.min(minRow, Math.floor(startOffset / (NODE_H + ROW_GAP)));
    maxRow = Math.max(maxRow, Math.ceil((startOffset + (count - 1) * (NODE_H + ROW_GAP)) / (NODE_H + ROW_GAP)));
  }

  props.continuations.forEach(({ id, title, detail }, index) => {
    const x = activeX + NODE_W + COL_GAP;
    const y = (index - (props.continuations.length - 1) / 2) * (NODE_H + ROW_GAP);
    const atmo = sceneAtmosphere(id, entryById.get(id)?.stage);
    nodes.push({
      key: `continuation-${index}`, kind: 'continuation', x, y, sceneId: id, title,
      subtitle: detail, actionPick: index, hasArtwork: Boolean(getSceneArtwork(id)),
      atmoStyle: atmo.style, atmoPaths: atmo.paths,
    });
    edges.push({
      key: `continuation-edge-${index}`, kind: 'upcoming',
      target: `continuation-${index}`,
      d: makeEdgePath(activeX + NODE_W, activeY + NODE_H / 2, x, y + NODE_H / 2),
    });
    maxCol = Math.max(maxCol, activeCol + 1);
  });

  for (const col of occupiedRowsByCol.keys()) {
    maxCol = Math.max(maxCol, col);
  }

  const savedTrail = new Map<string, CanvasNode>();
  for (const { id: savedId, progress: saved } of props.savedRoutes.toSorted((a, b) => a.id - b.id)) {
    const savedRoute = locate(saved.path);
    const savedSteps = [...saved.completed.flatMap(segment => locate(segment.path).steps), ...savedRoute.steps];
    const ending = savedRoute.steps.at(-1);
    const endpoint = savedRoute.id ?? ending?.id;
    if (endpoint) {
      const shared = sharedRouteSteps(allWalked, savedSteps);

      const divergenceId = savedSteps[shared]?.id ?? endpoint;
      const currentAtFork = shared === allWalked.length && divergenceId === activeSceneId;
      const anchorIndex = currentAtFork || divergenceId === allWalked[shared]?.id ? shared : shared - 1;
      let previous = currentAtFork ? { x: activeX, y: activeY } : spineSlots[anchorIndex];
      const startCol = anchorIndex + 1;
      const startX = PAD_X + startCol * (NODE_W + COL_GAP);
      const endX = startX + (savedSteps.length - shared) * (NODE_W + COL_GAP);
      const occupied = nodes.filter(node => node.x >= startX && node.x <= endX);
      let rowY = NODE_H + ROW_GAP;
      while (occupied.some(node => Math.abs(node.y - rowY) < NODE_H + ROW_GAP)) rowY += NODE_H + ROW_GAP;
      const endpointPerson = saved.openingPerson ?? (savedRoute.id ? undefined : ending?.who);
      const endpointProfile = endpointPerson ? scenes[endpoint].perspectives?.[endpointPerson] : undefined;
      const endpointTitle = saved.openingPerson && endpointProfile
        ? `${endpointProfile.name} · ${endpointProfile.setting}` : routeEndpointTitle(savedRoute);
      const tail: (Step | undefined)[] = [...savedSteps.slice(shared), undefined];
      tail.forEach((step, index) => {
        const id = step?.id ?? endpoint;
        const key = step && trailKey(savedSteps, shared + index + 1);
        const matching = key && savedTrail.get(key);
        if (matching) {
          previous = matching;
          return;
        }
        const target = scenes[id];
        const col = startCol + index;
        const x = PAD_X + col * (NODE_W + COL_GAP);
        const atmo = sceneAtmosphere(id, entryById.get(id)?.stage);
        const node: CanvasNode = {
          key: `saved-${savedId}-${index}-${id}`,
          kind: step ? 'saved' : 'resume',
          savedId,
          x, y: rowY, sceneId: id,
          artworkId: step ? undefined : endpointProfile?.artwork,
          title: step ? target.play?.title ?? target.title : endpointTitle ?? target.title,
          subtitle: step ? trimText(actionLabel(id, step.pick), 24) : '继续这条路线',
          badge: step ? undefined : '上次到这里',
          review: step ? reviewForStep(step, savedSteps[shared + index - 1], shared + index) : undefined,
          hasArtwork: Boolean(getSceneArtwork(id)),
          atmoStyle: atmo.style,
          atmoPaths: atmo.paths,
        };
        nodes.push(node);
        if (key) savedTrail.set(key, node);
        if (previous) {
          edges.push({
            key: `saved-edge-${savedId}-${index}`,
            target: node.key,
            kind: 'saved',
            d: makeEdgePath(previous.x + NODE_W, previous.y + NODE_H / 2, x, rowY + NODE_H / 2),
          });
        }
        previous = { x, y: rowY };
        maxCol = Math.max(maxCol, col);
      });
    }
  }

  const minY = Math.min(...nodes.map(n => n.y), 0) - PAD_Y;
  const maxY = Math.max(...nodes.map(n => n.y + NODE_H), NODE_H) + PAD_Y;
  const shiftY = -minY;
  const totalWidth = PAD_X * 2 + (maxCol + 1) * NODE_W + maxCol * COL_GAP;
  const totalHeight = Math.max(360, maxY - minY);

  return {
    nodes: nodes.map(n => ({ ...n, y: n.y + shiftY })),
    edges: edges.map(e => ({
      ...e,
      d: e.d.replace(/(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g, (_, x, y) => `${x} ${Number(y) + shiftY}`),
    })),
    width: totalWidth,
    height: totalHeight,
    savedTrail: new Map([...savedTrail].map(([key, node]) => [key, { ...node, y: node.y + shiftY }])),
  };
});

function visitGraph(visits: CanvasVisit[], offsetY: number, prefix = 'record') {
  const nodes: CanvasNode[] = [];
  const edges: CanvasEdge[] = [];
  const rowY = PAD_Y + offsetY;
  for (const [index, visit] of visits.entries()) {
    const { id, step, previous, picks, startsSegment } = canvasVisitScene(visit);
    if (!id) continue;
    const scene = scenes[id];
    const atmo = sceneAtmosphere(id, entryById.get(id)?.stage);
    const x = PAD_X + nodes.length * (NODE_W + COL_GAP);
    const preceding = nodes.at(-1);
    if (preceding) edges.push({
      key: `${prefix}-edge-${index}`, kind: 'walked',
      target: `${prefix}-${index}`,
      visitIndex: index,
      d: makeEdgePath(preceding.x + NODE_W, rowY + NODE_H / 2, x, rowY + NODE_H / 2),
    });
    nodes.push({
      key: `${prefix}-${index}`, kind: 'record', visitIndex: index, x, y: rowY, sceneId: id,
      title: (picks.length === 1 ? scene.guidedTitle : undefined) ?? scene.play?.title ?? scene.title,
      subtitle: step ? actionLabel(id, step.pick) : '',
      hasArtwork: Boolean(getSceneArtwork(id)), atmoStyle: atmo.style, atmoPaths: atmo.paths,
      review: { id, step, previous, picks, startsSegment },
    });
  }
  const last = nodes.at(-1);
  const width = (last?.x ?? PAD_X) + NODE_W + PAD_X;
  return { nodes, edges, width, height: rowY + NODE_H + PAD_Y, last };
}
const historyOffset = computed(() => routeGraph.value.height - PAD_Y + ROW_GAP);
const historyGraph = computed(() => visitGraph(props.visits, historyOffset.value));
const replayGraph = computed(() => visitGraph(props.replayVisits, historyOffset.value, 'replay'));
const playbackVisits = computed(() => playbackAll.value ? props.visits : props.replayVisits);
const playbackGraph = computed(() => playbackAll.value ? historyGraph.value : replayGraph.value);
const retainedVisits = computed<RetainedVisit[]>(() => {
  const visitKey = ({ path, chosen, previousPath }: CanvasVisit) => JSON.stringify([path, chosen === true, previousPath]);
  const remaining = new Map<string, number>();
  const represented = [...props.replayVisits];
  if (playbackIndex.value === undefined) {
    for (const { progress } of props.savedRoutes) {
      represented.push(...visitsFromPaths([...progress.completed.map(({ path }) => path), progress.path]));
    }
  }
  const alternate = playbackIndex.value === undefined ? props.alternateRoute : null;
  if (alternate) {
    const activeStart = props.replayVisits[props.replayVisits.length - props.currentSteps.length - Number(!props.atEnd)];
    for (const visit of visitsFromPaths([alternate.path]).slice(alternate.fork)) {
      if (visit.chosen) represented.push(visit.path.length === 2 ? { ...visit, previousPath: activeStart?.previousPath } : visit);
    }
  }
  for (const visit of represented) {
    const key = visitKey(visit);
    remaining.set(key, (remaining.get(key) ?? 0) + 1);
  }
  return props.visits.flatMap((visit, index) => {
    const key = visitKey(visit);
    const count = remaining.get(key) ?? 0;
    if (!count) return [{ visit, index }];
    remaining.set(key, count - 1);
    return [];
  });
});
const retainedOffset = computed(() => historyOffset.value + (playbackIndex.value === undefined ? 0 : NODE_H + ROW_GAP * 3));
function decisionPath(visit: CanvasVisit) {
  return visit.chosen ? visit.path.slice(0, -1) : visit.path;
}

function followsVisit(before: CanvasVisit, after: CanvasVisit) {
  return before.chosen && (JSON.stringify(before.path) === JSON.stringify(decisionPath(after))
    || JSON.stringify(before.path) === JSON.stringify(after.previousPath));
}

const retainedGroups = computed(() => {
  const activeNodes = new Map(routeGraph.value.nodes.flatMap(node => node.routeIndex === undefined ? [] : [[node.routeIndex, node]]));
  const decisions = new Map(props.replayVisits.map((visit, index) => [JSON.stringify(decisionPath(visit)), { visit, node: activeNodes.get(index) }]));
  const completed = new Map(props.replayVisits.flatMap((visit, index) => {
    const node = activeNodes.get(index);
    const currentResult = props.atEnd && index === props.replayVisits.length - 1 ? activeNodes.get(index + 1) : undefined;
    return visit.chosen && (currentResult || node) ? [[JSON.stringify(visit.path), (currentResult ?? node)!] as const] : [];
  }));
  let earlier: RetainedVisit | undefined;
  const related: RetainedVisit[] = [];
  const other: RetainedVisit[] = [];
  for (const record of retainedVisits.value) {
    const { visit, index } = record;
    const predecessor = visit.previousPath && completed.get(JSON.stringify(visit.previousPath));
    let relationship: RetainedVisit['relationship'] = predecessor ? { anchor: predecessor, label: '接在这幕之后' } : undefined;
    const path = decisionPath(visit);
    for (let length = path.length; !relationship && length > 0; length--) {
      const match = decisions.get(JSON.stringify(path.slice(0, length)));
      if (!match?.node || (visit.previousPath && JSON.stringify(visit.previousPath) !== JSON.stringify(match.visit.previousPath))) continue;
      const repeated = length === path.length && visit.chosen === match.visit.chosen
        && JSON.stringify(visit.path) === JSON.stringify(match.visit.path);
      relationship = { anchor: match.node, label: repeated ? '再次经历' : '从这幕分出' };
    }
    if (!relationship && earlier && index === earlier.index + 1 && followsVisit(earlier.visit, visit)) {
      relationship = earlier.relationship;
    }
    if (relationship) related.push({ ...record, relationship });
    else other.push(record);
    earlier = { ...record, relationship };
  }
  return { related, other };
});

const retainedGraph = computed(() => {
  const { related, other } = retainedGroups.value;
  const rows = [
    { title: '和当前路线相连', records: related },
    { title: '其他经历记录', records: other },
  ].filter(row => row.records.length).map((row, rowIndex) => {
    const offset = retainedOffset.value + 36 + rowIndex * (NODE_H + ROW_GAP * 3);
    const placed = visitGraph(row.records.map(({ visit }) => visit), offset, `retained-${rowIndex}`);
    const followsPrevious = (position: number) => position > 0
      && row.records[position].index === row.records[position - 1].index + 1
      && followsVisit(row.records[position - 1].visit, row.records[position].visit);
    const nodes = placed.nodes.map(node => ({ ...node, retainedVisitIndex: row.records[node.visitIndex!].index, visitIndex: undefined }));
    const edges: CanvasEdge[] = placed.edges.flatMap(edge => followsPrevious(edge.visitIndex!)
      ? [{ ...edge, visitIndex: undefined, retained: true as const }] : []);
    for (const [position, record] of row.records.entries()) {
      if (!record.relationship) continue;
      const node = nodes[position];
      const { anchor, label } = record.relationship;
      node.relationship = `${label} · ${anchor.title}`;
      if (followsPrevious(position)) continue;
      const x = anchor.x + NODE_W / 2;
      const endX = node.x + NODE_W / 2;
      const startY = anchor.y + NODE_H;
      const middleY = (startY + node.y) / 2;
      edges.push({
        key: `relationship-${record.index}`, target: node.key, kind: 'saved', retained: true, related: true,
        d: `M ${x} ${startY} C ${x} ${middleY}, ${endX} ${middleY}, ${endX} ${node.y}`,
      });
    }
    return { ...placed, nodes, edges, label: { title: row.title, y: PAD_Y + offset - 30 } };
  });
  return {
    nodes: rows.flatMap(row => row.nodes), edges: rows.flatMap(row => row.edges),
    width: Math.max(0, ...rows.map(row => row.width)),
    height: rows.at(-1)?.height ?? 0,
    last: rows.at(-1)?.nodes.at(-1),
    labels: rows.map(row => row.label),
  };
});
const retainedExpanded = computed(() => retainedPreference.value ?? retainedVisits.value.length <= 4);
interface HistorySection {
  key: 'timeline' | 'retained' | 'playback';
  title: string;
  count: number;
  rowY: number;
  graph?: ReturnType<typeof visitGraph>;
}

const historySections = computed(() => {
  const replaying = playbackIndex.value !== undefined;
  const allVisits = replaying ? playbackAll.value : showingHistory.value;
  const sections: HistorySection[] = [];
  if (replaying) {
    sections.push({ key: 'playback', title: '正在回播', count: playbackVisits.value.length,
      rowY: PAD_Y + historyOffset.value, graph: playbackGraph.value });
  } else if (allVisits) {
    sections.push({ key: 'timeline', title: '经历记录', count: props.visits.length,
      rowY: PAD_Y + historyOffset.value, graph: timelineExpanded.value ? historyGraph.value : undefined });
  }
  if (!allVisits && retainedVisits.value.length) {
    sections.push({ key: 'retained', title: '已走过的其他情境', count: retainedVisits.value.length,
      rowY: PAD_Y + retainedOffset.value, graph: retainedExpanded.value ? retainedGraph.value : undefined });
  }
  return sections;
});
const graph = computed(() => {
  const base = routeGraph.value;
  const expanded = historySections.value.flatMap(section => section.graph ? [section.graph] : []);
  return {
    ...base,
    nodes: [...base.nodes, ...expanded.flatMap(section => section.nodes)],
    edges: [...base.edges, ...expanded.flatMap(section => section.edges)],
    width: Math.max(base.width, ...expanded.map(section => section.width)),
    height: Math.max(base.height, ...historySections.value.map(section => section.graph?.height ?? section.rowY + PAD_Y)),
  };
});
const retainedSection = computed(() => historySections.value.find(section => section.key === 'retained'));
const foldableSections = computed(() => historySections.value.filter(section => section.key !== 'playback'));
const foldableSection = computed(() => foldableSections.value[0]);
const playbackNode = computed(() => playbackIndex.value === undefined ? undefined
  : playbackGraph.value.nodes.find(node => node.visitIndex === playbackIndex.value));
const playbackStory = computed(() => {
  const node = playbackNode.value;
  const target = node?.review;
  if (!node || !target) return undefined;
  const { id, previous, step } = target;
  return {
    title: node.title,
    paragraphs: reviewParagraphs(target),
    action: step ? actionLabel(id, step.pick) : undefined,
    actionContext: step ? choiceTransitionContext(step, previous) : undefined,
    outcome: step?.consequence,
  };
});
const reviewVisitGraph = computed(() => playbackIndex.value === undefined ? historyGraph.value : playbackGraph.value);
const reviewVisitCount = computed(() => playbackIndex.value === undefined ? props.visits.length : playbackVisits.value.length);
const replayButtonLabel = computed(() => showingHistory.value
  ? `按经历顺序回播 · ${props.visits.length} 幕` : `回播本路线 · ${props.replayVisits.length} 幕`);
const replayPart = computed(() => ['情境', '行动', '结果'][playbackPhase.value]);
const nextReplayAction = computed(() => {
  if (playbackPhase.value === 0 && playbackStory.value?.action) return '看行动';
  if (playbackPhase.value === 1 && playbackStory.value?.outcome) return '看结果';
  return (playbackIndex.value ?? 0) + 1 < playbackVisits.value.length ? '下一幕' : undefined;
});

const locatedNode = computed(() => {
  if (playbackNode.value) return playbackNode.value;
  const index = focusedRouteIndex.value;
  if (index !== undefined) return graph.value.nodes.find(node => node.routeIndex === index);
  if (showingHistory.value) return timelineExpanded.value
    ? historyGraph.value.nodes.find(node => node.visitIndex === replayIndex.value) : undefined;
  return undefined;
});
const currentNode = computed(() => routeGraph.value.nodes.find(node => node.kind === 'current'));
const routeTrayOpen = ref(!window.matchMedia('(max-width: 40rem) and (max-height: 48rem)').matches);
const expandedHistoryKey = ref<HistorySection['key']>();
const hasRouteTray = computed(() => !showingHistory.value && playbackIndex.value === undefined && props.savedRoutes.length > 1);
const hasFoldableContent = computed(() => foldableSections.value.length > 0 || hasRouteTray.value);
const allExpanded = computed(() => foldableSections.value.every(section => Boolean(section.graph))
  && (!hasRouteTray.value || routeTrayOpen.value));
const routeGroups = computed(() => {
  const active = currentNode.value;
  if (!active || !props.savedRoutes.length) return [];
  const graphNodes = routeGraph.value.nodes;
  const activeSteps = [...props.completedSteps, ...props.currentSteps];
  const candidates = [{
    id: props.activeRouteId, node: active, steps: activeSteps,
    next: props.atEnd ? null : active.sceneId, source: props.completedSteps.at(-1),
  }];
  for (const { id, progress } of props.savedRoutes) {
    const node = graphNodes.find(candidate => candidate.kind === 'resume' && candidate.savedId === id);
    if (!node) continue;
    const route = locate(progress.path);
    const previous = progress.completed.flatMap(chapter => locate(chapter.path).steps);
    candidates.push({ id, node, steps: [...previous, ...route.steps], next: route.id, source: previous.at(-1) });
  }
  const groups = new Map<string, { depth: number; fork?: CanvasNode; routes: { id: number; node: CanvasNode; action?: string }[] }>();
  for (const route of candidates) {
    let depth = -1;
    let key = '';
    let fork: CanvasNode | undefined;
    let action: string | undefined;
    for (const other of candidates) {
      if (other.id === route.id) continue;
      const shared = sharedRouteSteps(route.steps, other.steps);
      if (shared <= depth) continue;
      const choice = route.steps[shared];
      const otherChoice = other.steps[shared];
      const scene = choice?.id ?? route.next;
      if (!scene || scene !== (otherChoice?.id ?? other.next) || choice?.pick === otherChoice?.pick) continue;
      depth = shared;
      key = JSON.stringify([trailKey(route.steps, shared), scene]);
      action = choice ? actionLabel(choice.id, choice.pick) : '还没选';
      fork = graphNodes.find(node => node.routeIndex === shared && node.sceneId === scene
        && trailKey(activeSteps, shared) === trailKey(route.steps, shared))
        ?? routeGraph.value.savedTrail.get(trailKey(choice ? route.steps : other.steps, shared + 1));
    }
    if (!action && route.source) {
      const scene = scenes[route.source.id];
      action = scene.resultTitles?.[route.source.pick] ?? scene.closingTitle ?? actionLabel(route.source.id, route.source.pick);
      action = `接在「${action}」之后`;
    } else if (!action && candidates.some(other => other.id !== route.id && other.node.title === route.node.title && other.source)) {
      action = '独立开始';
    }
    let group = groups.get(key);
    if (!group) {
      group = { depth, fork, routes: [] };
      groups.set(key, group);
    }
    group.routes.push({ id: route.id, node: route.node, action });
  }
  return [...groups.entries()].sort(([, a], [, b]) => (a.depth < 0 ? Infinity : a.depth) - (b.depth < 0 ? Infinity : b.depth))
    .map(([key, group]) => ({ ...group, key, routes: group.routes.sort((a, b) => a.id - b.id) }));
});
const contextNode = computed(() => locatedNode.value
  ?? (showingHistory.value && timelineExpanded.value ? historyGraph.value.last : currentNode.value));
const otherPerspectives = computed(() => {
  const node = locatedNode.value;
  if (node?.kind !== 'visited' || !scenes[node.sceneId].perspectives) return [];
  return routeGraph.value.nodes.filter(candidate => candidate.kind === 'branch'
    && candidate.branchTarget?.index === node.routeIndex);
});
const expandedHistory = computed(() => foldableSections.value.find(section =>
  section.key === expandedHistoryKey.value && section.graph));
const nearbyFork = computed(() => {
  const current = currentNode.value;
  if (!current) return undefined;
  return routeGraph.value.nodes.filter(node => Math.abs(node.x - current.x) <= 2 * (NODE_W + COL_GAP)
    && ['branch', 'choice', 'continuation', 'alternate'].includes(node.kind))
    .sort((a, b) => Math.hypot(a.x - current.x, a.y - current.y) - Math.hypot(b.x - current.x, b.y - current.y))[0];
});
const expandedPreviewNodes = computed(() => {
  const nodes = expandedHistory.value?.graph?.nodes ?? [];
  const current = currentNode.value;
  if (!current) return [];
  const otherNodes = nodes.filter(node => node.sceneId !== current.sceneId);
  const sorted = (otherNodes.length ? otherNodes : nodes).toSorted((a, b) =>
    Number(Boolean(b.relationship)) - Number(Boolean(a.relationship)) || Math.abs(a.x - current.x) - Math.abs(b.x - current.x));
  return sorted.slice(0, nearbyFork.value ? 1 : 2);
});
const cameraTarget = computed(() => {
  return playbackIndex.value === undefined && showingHistory.value && !timelineExpanded.value && !locatedNode.value
    ? sectionAnchor(PAD_Y + historyOffset.value) : contextNode.value;
});
const accentedNodeKey = computed(() => playbackNode.value?.key
  ?? hoveredNodeKey.value ?? keyboardNodeKey.value ?? contextNode.value?.key);
const previousNode = computed(() => {
  if (showingHistory.value && contextNode.value?.routeIndex === undefined) return timelineExpanded.value
    ? historyGraph.value.nodes[(contextNode.value?.visitIndex ?? 0) - 1] : undefined;
  return graph.value.nodes.find(node => node.routeIndex === (contextNode.value?.routeIndex ?? 0) - 1);
});
const nextNodes = computed(() => {
  if (showingHistory.value && contextNode.value?.routeIndex === undefined) {
    if (!timelineExpanded.value) return [];
    if (contextNode.value === historyGraph.value.last) {
      return graph.value.nodes.filter(node => node.kind === 'choice' || node.kind === 'continuation');
    }
    const next = historyGraph.value.nodes[(contextNode.value?.visitIndex ?? 0) + 1];
    return next ? [next] : [];
  }
  const nextIndex = (contextNode.value?.routeIndex ?? 0) + 1;
  return graph.value.nodes.filter(node => node.routeIndex === nextIndex
    || (contextNode.value === currentNode.value && (node.kind === 'choice' || node.kind === 'continuation')));
});
function resumesProgress(node: CanvasNode) {
  return node.kind === 'resume'
    || (node.kind === 'current' && Boolean(props.savedRoutes.length) && locatedNode.value?.key !== node.key);
}

function overviewZoom(rect: DOMRect) {
  return Math.min(
    Math.max(1, availableWidth(rect) - 36) / graph.value.width,
    Math.max(1, availableHeight(rect) - topClearance(rect) - 36) / graph.value.height,
    1.05,
  );
}

function topClearance(rect: DOMRect) {
  const ribbon = viewportRef.value?.closest('.flow-workspace')?.querySelector('.flow-top-bar');
  return Math.max(0, (ribbon?.getBoundingClientRect().bottom ?? rect.top) - rect.top + 8);
}

function availableHeight(rect: DOMRect) {
  const dockTop = dockRef.value?.getBoundingClientRect().top ?? rect.bottom;
  if (!isMorePanelOpen()) return dockTop - rect.top;
  positionMorePanel();
  return Math.min(dockTop, morePanel.value?.getBoundingClientRect().top ?? dockTop) - rect.top;
}

function availableWidth(rect: DOMRect) {
  const storyLeft = replayPanel.value?.getBoundingClientRect().left;
  return storyLeft !== undefined && storyLeft - rect.left > NODE_W + 32 ? storyLeft - rect.left : rect.width;
}

function animateCamera(targetX: number, targetY: number, targetZoom: number, immediate = false) {
  const reduced = typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (immediate || reduced) {
    gsap.killTweensOf(camera);
    camera.panX = targetX;
    camera.panY = targetY;
    camera.zoom = targetZoom;
    return;
  }
  gsap.to(camera, {
    panX: targetX,
    panY: targetY,
    zoom: targetZoom,
    duration: 0.48,
    ease: 'power3.out',
    overwrite: 'auto',
  });
}

function sectionAnchor(rowY: number) {
  return { x: PAD_X, y: rowY - NODE_H / 2 - 24 };
}

function focusCard(node: Pick<CanvasNode, 'x' | 'y'> | undefined = cameraTarget.value, immediate = false, nearby: CanvasNode[] = []) {
  const rect = viewportRef.value?.getBoundingClientRect();
  if (!node || !rect?.width || !rect.height) return;
  viewingOverview.value = false;
  const top = topClearance(rect);
  const bottom = availableHeight(rect) - 8;
  const targetZoom = Math.min(1, Math.max(1, rect.width - 24) / NODE_W, Math.max(1, bottom - top) / NODE_H);
  const width = availableWidth(rect);
  const tx = Math.round(width / 2 - (node.x + NODE_W / 2) * targetZoom);
  const halfCard = NODE_H * targetZoom / 2;
  const centerY = Math.max(top + halfCard, Math.min(rect.height * .44, bottom - halfCard));
  const ty = Math.round(centerY - (node.y + NODE_H / 2) * targetZoom);
  // Fit neighboring cards only when they fit at the current card's reading size.
  let minX = node.x;
  let maxX = node.x + NODE_W;
  let minY = node.y;
  let maxY = node.y + NODE_H;
  for (const candidate of nearby) {
    const left = Math.min(minX, candidate.x);
    const right = Math.max(maxX, candidate.x + NODE_W);
    const upper = Math.min(minY, candidate.y);
    const lower = Math.max(maxY, candidate.y + NODE_H);
    if ((right - left) * targetZoom > width - 24 || (lower - upper) * targetZoom > bottom - top) continue;
    minX = left;
    maxX = right;
    minY = upper;
    maxY = lower;
  }
  if (nearby.length) {
    animateCamera(Math.max(12 - minX * targetZoom, Math.min(tx, width - 12 - maxX * targetZoom)),
      Math.max(top - minY * targetZoom, Math.min(ty, bottom - maxY * targetZoom)), targetZoom, immediate);
    return;
  }
  animateCamera(tx, ty, targetZoom, immediate);
}

function showOverview() {
  pauseReplay();
  const rect = viewportRef.value?.getBoundingClientRect();
  if (!rect?.width || !rect.height) return;
  viewingOverview.value = true;
  const targetZoom = overviewZoom(rect);
  const tx = Math.round((availableWidth(rect) - graph.value.width * targetZoom) / 2);
  const ty = Math.round((topClearance(rect) + availableHeight(rect) - graph.value.height * targetZoom) / 2);
  animateCamera(tx, ty, targetZoom);
}

function focusCurrentAfterFold(expanded = false) {
  hoveredNodeKey.value = keyboardNodeKey.value = undefined;
  replayIndex.value = playbackIndex.value;
  focusedRouteIndex.value = showingHistory.value ? currentNode.value?.routeIndex : undefined;
  void nextTick(() => {
    const nearby = expanded && playbackIndex.value === undefined
      ? [...expandedPreviewNodes.value, nearbyFork.value, previousNode.value].filter(node => node !== undefined)
      : [];
    focusCard(playbackNode.value ?? currentNode.value, false, nearby);
  });
}

function setSectionExpanded(section: HistorySection, expanded: boolean) {
  if (section.key === 'timeline') timelineExpanded.value = expanded;
  if (section.key === 'retained') retainedPreference.value = expanded;
}

function toggleAll() {
  const expanded = !allExpanded.value;
  expandedHistoryKey.value = expanded ? foldableSections.value.find(section => !section.graph)?.key : undefined;
  for (const section of foldableSections.value) setSectionExpanded(section, expanded);
  if (hasRouteTray.value) routeTrayOpen.value = expanded;
  focusCurrentAfterFold(expanded);
}

function locateStart() {
  if (playbackIndex.value !== undefined) {
    pauseReplay();
    showPlaybackFrame(0);
    return;
  }
  if (showingHistory.value) {
    timelineExpanded.value = true;
    focusedRouteIndex.value = undefined;
    replayIndex.value = historyGraph.value.nodes[0]?.visitIndex;
    void nextTick(() => focusCard());
    return;
  }
  focusedRouteIndex.value = 0;
  focusCard();
}

function locateScene(node: CanvasNode) {
  focusedRouteIndex.value = node.routeIndex;
  replayIndex.value = node.visitIndex;
  focusCard(node);
}

function locateCurrentFrame() {
  if (playbackIndex.value !== undefined) {
    focusCard(playbackNode.value);
  } else if (showingHistory.value) {
    timelineExpanded.value = true;
    focusedRouteIndex.value = undefined;
    replayIndex.value = undefined;
    void nextTick(() => focusCard(historyGraph.value.last));
  } else {
    focusedRouteIndex.value = undefined;
    focusCard(currentNode.value);
  }
}

function locateNext() {
  const nodes = nextNodes.value;
  const first = nodes[0];
  const last = nodes.at(-1);
  if (nodes.length === 1) {
    locateScene(first);
  } else if (first && last) {
    focusCard({ ...first, y: (first.y + last.y) / 2 });
  }
}

function locateProgress(node: CanvasNode) {
  focusedRouteIndex.value = undefined;
  focusCard(node);
}

function toggleRouteTray() {
  routeTrayOpen.value = !routeTrayOpen.value;
  focusCurrentAfterFold(routeTrayOpen.value);
}

function adjustZoom(delta: number) {
  pauseReplay();
  const vp = viewportRef.value;
  if (!vp) return;
  const rect = vp.getBoundingClientRect();
  const minimum = Math.min(.42, overviewZoom(rect));
  const next = Math.min(1.45, Math.max(minimum, Number((camera.zoom + delta).toFixed(2))));
  if (next === camera.zoom) return;
  viewingOverview.value = false;
  const cx = availableWidth(rect) / 2;
  const cy = (topClearance(rect) + availableHeight(rect)) / 2;
  const ratio = next / camera.zoom;
  const tx = Math.round(cx - (cx - camera.panX) * ratio);
  const ty = Math.round(cy - (cy - camera.panY) * ratio);
  animateCamera(tx, ty, next);
}

function handleWheel(event: WheelEvent) {
  if (event.ctrlKey || event.metaKey || (!event.deltaY && !event.deltaX)) return;
  event.preventDefault();
  if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
    panCanvas(-event.deltaX, 0);
  } else {
    adjustZoom(event.deltaY < 0 ? 0.1 : -0.1);
  }
}

function panCanvas(x: number, y: number) {
  pauseReplay();
  viewingOverview.value = false;
  gsap.killTweensOf(camera);
  camera.panX += x;
  camera.panY += y;
}

function handleMapKeys(event: KeyboardEvent) {
  if (event.target !== viewportRef.value || event.altKey || event.ctrlKey || event.metaKey) return;
  const direction = panDirections[event.key as keyof typeof panDirections];
  if (direction) panCanvas(direction.x, direction.y);
  else if (event.key === '+' || event.key === '=') adjustZoom(.15);
  else if (event.key === '-') adjustZoom(-.15);
  else if (event.key === 'Home') locateStart();
  else return;
  event.preventDefault();
}

function onPointerDown(event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0) return;
  suppressClick = false;
  if ((event.target as HTMLElement).closest('.flow-map-dock, .flow-node-review')) return;
  dragPointer = event.pointerId;
  dragStartX = event.clientX;
  dragStartY = event.clientY;
}

function onPointerMove(event: PointerEvent) {
  if (event.pointerId !== dragPointer) return;
  if (!dragging.value && event.pointerType === 'mouse' && !(event.buttons & 1)) {
    dragPointer = undefined;
    return;
  }
  const x = event.clientX - dragStartX;
  const y = event.clientY - dragStartY;
  if (!dragging.value) {
    if (Math.hypot(x, y) < 7) return;
    pauseReplay();
    viewingOverview.value = false;
    gsap.killTweensOf(camera);
    dragging.value = suppressClick = true;
    dragOriginX = camera.panX;
    dragOriginY = camera.panY;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  }
  camera.panX = dragOriginX + x;
  camera.panY = dragOriginY + y;
}

function onPointerUp(event: PointerEvent) {
  if (event.pointerId !== dragPointer) return;
  dragPointer = undefined;
  dragging.value = false;
  if ((event.currentTarget as HTMLElement).hasPointerCapture(event.pointerId)) {
    (event.currentTarget as HTMLElement).releasePointerCapture(event.pointerId);
  }
}

function preventDragClick(event: MouseEvent) {
  if (!suppressClick || !event.detail) return;
  suppressClick = false;
  event.preventDefault();
  event.stopPropagation();
}

function focusNode(node: CanvasNode, event: FocusEvent) {
  keyboardNodeKey.value = node.key;
  const target = event.currentTarget as HTMLElement;
  const view = viewportRef.value?.getBoundingClientRect();
  if (!view || !target.matches(':focus-visible')) return;
  const card = target.closest('.flow-node-position')?.getBoundingClientRect();
  if (card && (card.left < view.left || card.right > view.right || card.top < view.top + topClearance(view)
    || card.bottom > view.top + availableHeight(view))) {
    pauseReplay();
    focusCard(node, true);
  }
}

function handleNodeClick(node: CanvasNode) {
  if (node.kind === 'resume' && node.savedId !== undefined) {
    emit('resume-saved', node.savedId);
  } else if (node.kind === 'current') {
    emit('close');
  } else if (node.retainedVisitIndex !== undefined) {
    emit('enter-visit', node.retainedVisitIndex);
  } else if (node.visitIndex !== undefined) {
    if (playbackIndex.value === undefined) {
      emit('enter-visit', node.visitIndex);
    } else {
      pauseReplay();
      if (playbackIndex.value !== node.visitIndex) showPlaybackFrame(node.visitIndex);
    }
  } else if (node.review?.rewindIndex !== undefined) {
    emit('rewind', node.review.rewindIndex, node.kind === 'alternate', node.savedId);
  } else if (node.kind === 'choice' && node.actionPick !== undefined) {
    emit('choose', node.actionPick);
  } else if (node.kind === 'continuation' && node.actionPick !== undefined) {
    emit('advance', node.actionPick);
  } else if (node.kind === 'branch' && node.branchTarget) {
    emit('branch', node.branchTarget.step, node.branchTarget.index, node.branchTarget.pick);
  }
}

function openReview(node: CanvasNode) {
  if (node.retainedVisitIndex !== undefined) pauseReplay();
  if (node.visitIndex !== undefined) {
    pauseReplay();
    focusedRouteIndex.value = undefined;
    replayIndex.value = node.visitIndex;
    if (playbackIndex.value !== undefined && playbackIndex.value !== node.visitIndex) showPlaybackFrame(node.visitIndex);
  }
  reviewing.value = node;
  void nextTick(() => reviewDialog.value?.showModal());
}

function showHistory(enabled: boolean) {
  endReplay();
  showingHistory.value = enabled;
  expandedHistoryKey.value = undefined;
  if (enabled) timelineExpanded.value = true;
  focusedRouteIndex.value = undefined;
  replayIndex.value = undefined;
  hoveredNodeKey.value = keyboardNodeKey.value = undefined;
  void nextTick(() => focusCard());
}

function toggleHistorySection(section: HistorySection) {
  const expanded = !section.graph;
  expandedHistoryKey.value = expanded ? section.key : undefined;
  setSectionExpanded(section, expanded);
  focusCurrentAfterFold(expanded);
}

function pauseReplay() {
  if (replayTimer !== undefined) {
    replayRemaining = Math.max(0, replayDeadline - Date.now());
    clearReplayTimer();
  }
  playingReplay.value = false;
}

function clearReplayTimer() {
  window.clearTimeout(replayTimer);
  replayTimer = undefined;
}

function endReplay() {
  pauseReplay();
  playbackIndex.value = undefined;
}

function replayReadingTime() {
  const story = playbackStory.value;
  if (playbackPhase.value === 0) return Math.max(3200, 1400 + (story?.paragraphs.join('').length ?? 0) * 55);
  if (playbackPhase.value === 1) {
    const characters = (story?.actionContext?.length ?? 0) + (story?.action?.length ?? 0);
    return Math.max(2000, 900 + characters * 55);
  }
  return Math.max(3400, 1500 + (story?.outcome?.length ?? 0) * 55);
}

function showPlaybackFrame(index: number, immediate = false) {
  playbackIndex.value = replayIndex.value = index;
  playbackPhase.value = 0;
  playbackFinished.value = false;
  replayRemaining = replayReadingTime();
  void nextTick(() => {
    if (playbackIndex.value === index) focusCard(undefined, immediate);
  });
}

function scheduleReplay() {
  replayDeadline = Date.now() + replayRemaining;
  replayTimer = window.setTimeout(() => {
    replayTimer = undefined;
    advancePlayback();
  }, replayRemaining);
}

function advancePlayback() {
  const index = playbackIndex.value;
  if (index === undefined || playbackFinished.value) return;
  clearReplayTimer();
  if (playbackPhase.value === 0 && playbackStory.value?.action) {
    playbackPhase.value = 1;
  } else if (playbackPhase.value === 1 && playbackStory.value?.outcome) {
    playbackPhase.value = 2;
  } else if (index + 1 < playbackVisits.value.length) {
    showPlaybackFrame(index + 1);
  } else {
    playbackFinished.value = true;
    pauseReplay();
    return;
  }
  replayRemaining = replayReadingTime();
  if (playingReplay.value) scheduleReplay();
}

function startReplay(all: boolean) {
  if (!(all ? props.visits : props.replayVisits).length) return;
  endReplay();
  playbackAll.value = all;
  focusedRouteIndex.value = undefined;
  playingReplay.value = true;
  showPlaybackFrame(0, true);
  scheduleReplay();
  void nextTick(() => replayToggle.value?.focus({ preventScroll: true }));
}

function toggleReplay() {
  if (playingReplay.value) {
    pauseReplay();
  } else if (playbackIndex.value === undefined || playbackFinished.value) {
    startReplay(playbackAll.value);
  } else {
    focusCard();
    playingReplay.value = true;
    scheduleReplay();
  }
}

function exitReplay() {
  showHistory(showingHistory.value);
  void nextTick(() => replayToggle.value?.focus({ preventScroll: true }));
}

function replayVisit(index: number) {
  if (index < 0 || index >= reviewVisitCount.value) return;
  const node = reviewVisitGraph.value.nodes[index];
  if (!node) return;
  if (playbackIndex.value === undefined) showingHistory.value = true;
  focusedRouteIndex.value = undefined;
  replayIndex.value = node.visitIndex;
  if (playbackIndex.value !== undefined) showPlaybackFrame(index);
  reviewing.value = node;
  void nextTick(() => {
    focusCard(node);
    if (!reviewDialog.value?.open) reviewDialog.value?.showModal();
    else reviewDialog.value.scrollTop = 0;
  });
}

function positionMorePanel() {
  const panel = morePanel.value;
  const dock = dockRef.value;
  const viewport = viewportRef.value;
  if (!panel || !dock || !viewport) return;
  panel.style.setProperty('--more-top', viewport.getBoundingClientRect().top + 'px');
  panel.style.setProperty('--more-bottom', window.innerHeight - dock.getBoundingClientRect().top + 'px');
}

watch(morePanel, (panel, _, onCleanup) => {
  if (!panel) {
    moreControlsOpen.value = false;
    return;
  }
  positionMorePanel();
  if (typeof ResizeObserver === 'undefined') {
    window.addEventListener('resize', positionMorePanel);
    onCleanup(() => window.removeEventListener('resize', positionMorePanel));
    return;
  }
  const observer = new ResizeObserver(positionMorePanel);
  if (dockRef.value) observer.observe(dockRef.value);
  if (viewportRef.value) observer.observe(viewportRef.value);
  onCleanup(() => observer.disconnect());
}, { flush: 'post' });

function isMorePanelOpen() {
  return nativePopover ? morePanel.value?.matches(':popover-open') ?? false : moreControlsOpen.value;
}

function toggleMoreFallback() {
  if (nativePopover) return;
  positionMorePanel();
  moreControlsOpen.value = !moreControlsOpen.value;
}

function dismissMoreFallback(event: MouseEvent) {
  if (!moreControlsOpen.value || !(event.target instanceof Node)) return;
  if (!morePanel.value?.contains(event.target) && !moreButton.value?.contains(event.target)) {
    moreControlsOpen.value = false;
  }
}

function handleEscape(event: KeyboardEvent) {
  if (event.key !== 'Escape' || event.defaultPrevented || reviewDialog.value?.open) return;
  if (event.repeat) {
    event.preventDefault();
    return;
  }
  if (isMorePanelOpen()) {
    if (!nativePopover) {
      event.preventDefault();
      moreControlsOpen.value = false;
      moreButton.value?.focus({ preventScroll: true });
    }
    return;
  }
  event.preventDefault();
  if (playbackIndex.value !== undefined) exitReplay();
  else emit('close');
}

let detachReviewLightDismiss: (() => void) | undefined;

async function clearReview() {
  const dialog = reviewDialog.value;
  if (!dialog || dialog.open) return;
  const animations = dialog.getAnimations({ subtree: true });
  if (animations.length) {
    await Promise.allSettled(animations.map(a => a.finished));
    if (dialog.open) return;
  }
  reviewing.value = undefined;
}

onMounted(() => {
  void nextTick(() => {
    focusCard(undefined, true);
    viewportRef.value?.focus({ preventScroll: true });
  });
  if (reviewDialog.value) detachReviewLightDismiss = attachDialogLightDismiss(reviewDialog.value);
  if (!nativePopover) document.addEventListener('click', dismissMoreFallback, true);
  window.addEventListener('keydown', handleEscape);
});

onUnmounted(() => {
  pauseReplay();
  gsap.killTweensOf(camera);
  detachReviewLightDismiss?.();
  if (!nativePopover) document.removeEventListener('click', dismissMoreFallback, true);
  window.removeEventListener('keydown', handleEscape);
});

watch(
  () => [props.routeFocus, props.activePath, props.currentSceneId, props.currentSteps.length, props.alternateRoute?.path,
    props.savedRoutes.length, props.hasEarlierJourneys, props.visits.length, props.closed] as const,
  ([focus, , , , , , hasEarlier], [, , , , , , hadEarlier]) => {
    endReplay();
    expandedHistoryKey.value = undefined;
    if (focus) showingHistory.value = false;
    else if (hasEarlier && !hadEarlier && !props.savedRoutes.length && props.visits.length <= 4) showingHistory.value = true;
    focusedRouteIndex.value = props.routeFocus?.index;
    replayIndex.value = undefined;
    hoveredNodeKey.value = keyboardNodeKey.value = undefined;
    void nextTick(() => {
      if (!focus && viewingOverview.value) showOverview();
      else focusCard();
    });
  },
);
</script>

<template>
  <section id="story-flow-map" class="flow-map" data-canvas="map" aria-label="流向画布">
    <div
      ref="viewportRef"
      class="flow-map-viewport"
      role="region"
      tabindex="0"
      aria-label="路线画布，可用方向键移动，加减键缩放"
      aria-describedby="flow-map-guide"
      :class="{ 'is-dragging': dragging }"
      @wheel="handleWheel"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @keydown="handleMapKeys"
      @click.capture="preventDragClick"
    >
      <div
        class="flow-map-board"
        :style="{
          width: `${graph.width}px`,
          height: `${graph.height}px`,
          '--flow-card-height': `${NODE_H}px`,
          '--flow-card-width': `${NODE_W}px`,
          transform: `translate(${camera.panX}px, ${camera.panY}px) scale(${camera.zoom})`,
        }"
      >
        <div v-for="section in historySections" :key="section.key" class="flow-map-section"
          :style="{ left: `${PAD_X}px`, top: `${section.rowY - 46}px` }">
          <span v-if="section.key === 'playback'" class="flow-map-section-title">{{ section.title }} · {{ section.count }} 幕</span>
          <button v-else type="button" class="flow-map-btn flow-map-section-toggle" :aria-expanded="Boolean(section.graph)"
            @click="toggleHistorySection(section)">
            <ChevronDown :size="15" aria-hidden="true" />
            <span>{{ section.title }} · {{ section.count }} 幕</span>
            <span v-if="section.key === 'retained' && retainedGroups.related.length">
              {{ retainedGroups.related.length }} 幕与当前路线相连
            </span>
            <span>{{ section.graph ? '收起' : '展开' }}</span>
          </button>
        </div>
        <template v-if="retainedSection?.graph">
          <p v-for="label in retainedGraph.labels" :key="label.title" class="flow-map-section flow-map-group-label"
            :style="{ left: `${PAD_X}px`, top: `${label.y}px` }">{{ label.title }}</p>
        </template>
        <svg class="flow-map-edges" :width="graph.width" :height="graph.height" aria-hidden="true">
          <g v-for="edge in graph.edges" :key="edge.key" class="flow-map-edge"
            :class="[
              `flow-map-edge--${edge.kind}`,
              {
                'flow-map-edge--replay-pending': playbackIndex !== undefined && edge.visitIndex !== undefined && edge.visitIndex > playbackIndex,
                'flow-map-edge--retained': edge.retained,
                'flow-map-edge--related': edge.related,
                'flow-map-edge--other-person': edge.otherPerson,
                'flow-map-edge--replay-arrival': playbackIndex !== undefined && edge.visitIndex === playbackIndex,
                'flow-map-edge--accented': edge.target === accentedNodeKey,
              },
            ]">
            <path class="flow-map-edge-bed" :d="edge.d" />
            <path class="flow-map-edge-line" :d="edge.d" :pathLength="edge.visitIndex !== undefined ? 1 : undefined" />
            <circle v-if="playbackIndex === undefined && edge.visitIndex === undefined && !edge.retained" class="flow-map-particle" r="3.2">
              <animateMotion :dur="edge.kind === 'walked' ? '2.4s' : '3.1s'" repeatCount="indefinite" :path="edge.d" />
            </circle>
            <FlowEdgeAccent v-if="edge.target === accentedNodeKey" :key="edge.d" :path="edge.d" />
          </g>
        </svg>

        <div
          v-for="node in graph.nodes"
          :key="node.key"
          class="flow-node-position"
          :style="{ left: `${node.x}px`, top: `${node.y}px` }"
          @pointerenter="hoveredNodeKey = node.key"
          @pointerleave="hoveredNodeKey = undefined"
        >
          <button
            type="button"
            class="flow-node"
            :class="[
              `flow-node--${node.kind}`,
              {
                'flow-node--located': playbackIndex === undefined && locatedNode?.key === node.key,
                'flow-node--replay-current': playbackIndex !== undefined && node.visitIndex === playbackIndex,
                'flow-node--replay-pending': playbackIndex !== undefined && node.visitIndex !== undefined && node.visitIndex > playbackIndex,
                'flow-node--retained': node.retainedVisitIndex !== undefined,
                'flow-node--accented': node.key === accentedNodeKey,
              },
            ]"
            :aria-current="playbackIndex !== undefined && node.visitIndex === playbackIndex ? 'step' : undefined"
            :aria-label="node.visitIndex !== undefined ? `${node.visitIndex + 1} · ${node.title}`
              : node.kind === 'resume' ? `继续 · ${node.title}`
              : resumesProgress(node) ? `查看当前情境 · ${node.title}` : undefined"
            :aria-description="node.relationship"
            :title="node.relationship"
            @focus="focusNode(node, $event)"
            @blur="keyboardNodeKey = undefined"
            @click="handleNodeClick(node)"
          >
            <div class="flow-node-visual" :style="node.atmoStyle">
              <svg class="flow-node-contours" viewBox="0 0 1280 440" preserveAspectRatio="none" aria-hidden="true">
                <path v-for="(d, idx) in node.atmoPaths" :key="idx" :d="d" />
              </svg>
              <SceneImage v-if="node.hasArtwork" :scene-id="nodeArtwork(node)" mode="thumb"
                :accented="node.key === accentedNodeKey" />
              <span v-if="node.badge && (playbackIndex === undefined || node.visitIndex === undefined)" class="flow-node-badge">{{ node.badge }}</span>
              <span v-if="node.relationship" class="flow-node-badge flow-node-relation">{{ node.relationship }}</span>
            </div>
            <div class="flow-node-body">
              <strong class="flow-node-title">{{ node.title }}</strong>
              <span v-if="node.subtitle && (playbackIndex === undefined || node.visitIndex === undefined || node.visitIndex < playbackIndex
                || (node.visitIndex === playbackIndex && playbackPhase > 0))" class="flow-node-sub">
                <GitCompareArrows v-if="node.kind === 'alternate'" :size="12" aria-hidden="true" />
                <ArrowRight v-else-if="node.kind === 'choice' || node.kind === 'branch' || node.kind === 'continuation'" :size="12" aria-hidden="true" />
                <span>{{ node.subtitle }}</span>
              </span>
            </div>
          </button>
          <button v-if="node.review && (playbackIndex === undefined || node.visitIndex === playbackIndex || node.retainedVisitIndex !== undefined)"
            type="button" class="flow-node-review"
            :aria-label="`回看 ${node.title}`" aria-haspopup="dialog" title="回看选择和结果"
            @focus="focusNode(node, $event)" @blur="keyboardNodeKey = undefined" @click="openReview(node)">
            <Eye :size="14" aria-hidden="true" /><span>回看</span>
          </button>
        </div>
      </div>

      <div ref="dockRef" class="flow-map-dock" @wheel.stop>
        <div v-if="playbackStory" ref="replayPanel" class="flow-map-replay-panel" @wheel.stop @pointerdown.stop>
          <FlowReplayStory :key="playbackIndex" v-bind="playbackStory" :phase="playbackPhase"
            :running="playingReplay" :duration="replayReadingTime()" />
        </div>
        <nav v-if="playbackIndex === undefined && otherPerspectives.length && locatedNode"
          class="flow-map-nearby" aria-label="对照人物走法">
          <button type="button" class="flow-map-scene-link flow-map-scene-link--active" @click="openReview(locatedNode)">
            <span>回看{{ locatedNode.badge }}的走法</span>
            <strong>{{ locatedNode.subtitle }}</strong>
          </button>
          <button v-for="person in otherPerspectives" :key="person.key" type="button"
            class="flow-map-scene-link" @click="handleNodeClick(person)">
            <span>去看{{ person.badge }}</span>
            <strong>{{ person.title }}</strong>
          </button>
        </nav>
        <nav v-else-if="playbackIndex === undefined && expandedHistory && expandedPreviewNodes.length"
          class="flow-map-expanded-preview" aria-label="刚展开的情境">
          <button v-for="node in expandedPreviewNodes" :key="node.key" type="button" class="flow-map-scene-link"
            :title="`在画布定位 · ${node.title}`" @click="locateScene(node)">
            <span>{{ node.relationship ? '和当前路线相连' : expandedHistory.title }}</span>
            <strong>{{ node.title }}</strong>
          </button>
          <button v-if="nearbyFork" type="button" class="flow-map-scene-link"
            :title="`在画布定位 · ${nearbyFork.title}`" @click="locateScene(nearbyFork)">
            <span>{{ nearbyFork.kind === 'continuation' ? '下一段情境' : '附近的选择' }}</span>
            <strong>{{ nearbyFork.title }}</strong>
          </button>
        </nav>
        <nav v-else-if="playbackIndex === undefined && !(hasRouteTray && routeTrayOpen) && contextNode && (previousNode || nextNodes.length)"
          class="flow-map-nearby" aria-label="相邻情境">
          <button v-if="previousNode" type="button" class="flow-map-scene-link" @click="locateScene(previousNode)">
            <span>定位上一幕</span>
            <strong>{{ previousNode.title }}</strong>
          </button>
          <ArrowRight v-if="previousNode" :size="12" aria-hidden="true" />
          <button type="button" class="flow-map-scene-link flow-map-scene-link--active" @click="focusCard(contextNode)">
            <span>{{ contextNode === currentNode ? '当前一幕' : '正在查看' }}</span>
            <strong>{{ contextNode.title }}</strong>
          </button>
          <ArrowRight v-if="nextNodes.length" :size="12" aria-hidden="true" />
          <button v-if="nextNodes.length" type="button" class="flow-map-scene-link" @click="locateNext">
            <span>{{ nextNodes.length === 1 ? '定位下一幕' : '定位选项' }}</span>
            <strong>{{ nextNodes.length === 1 ? nextNodes[0].title : `${nextNodes.length} 个选择` }}</strong>
          </button>
        </nav>
        <button v-if="hasRouteTray" type="button"
          class="flow-map-btn flow-map-route-tray-toggle" aria-controls="flow-map-route-summary"
          :aria-expanded="routeTrayOpen" @click="toggleRouteTray">
          <GitBranch :size="14" aria-hidden="true" />
          <span>路线进度 · {{ savedRoutes.length + 1 }} 条</span>
          <ChevronDown :size="14" aria-hidden="true" />
        </button>
        <nav v-if="!showingHistory && playbackIndex === undefined && routeGroups.length"
          v-show="savedRoutes.length <= 1 || routeTrayOpen" id="flow-map-route-summary" class="flow-map-routes"
          :class="{ 'flow-map-routes--multiple': savedRoutes.length > 1 }" aria-label="可继续的路线">
          <div v-for="{ key, fork, routes } in routeGroups" :key="key" class="flow-map-fork-group">
            <button v-if="fork" type="button" class="flow-map-fork" :title="`定位分岔 · ${fork.title}`" @click="locateScene(fork)">
              <GitBranch :size="14" aria-hidden="true" />
              <span>{{ fork.title }}</span>
            </button>
            <div class="flow-map-route-pair" :class="{ 'flow-map-route-pair--forked': fork && routes.length === 2 }">
              <div v-for="{ id, node, action } in routes" :key="id" class="flow-map-route-tile">
                <button type="button" class="flow-map-scene-link"
                  :class="node.kind === 'current' ? 'flow-map-scene-link--active' : 'flow-map-scene-link--saved'"
                  :aria-current="node.kind === 'current' ? 'true' : undefined"
                  :title="`在画布定位 · ${node.title}`" @click="locateProgress(node)">
                  <span class="flow-map-route-status">{{ node.badge }} <Crosshair :size="12" aria-hidden="true" /></span>
                  <strong v-if="action">{{ action }}</strong>
                  <span :class="{ 'flow-map-route-endpoint': !action }">{{ node.title }}</span>
                </button>
                <button v-if="savedRoutes.length > 1 && node.kind === 'resume'" type="button" class="flow-map-resume-link"
                  :aria-label="`继续 · ${action ? action + ' · ' : ''}${node.title}`" @click="emit('resume-saved', id)">
                  继续 <ArrowRight :size="12" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </nav>
        <nav v-if="playbackIndex !== undefined" class="flow-map-hud flow-map-history-controls" aria-label="动态回播">
          <button ref="replayToggle" type="button" class="flow-map-btn" @click="toggleReplay">
            {{ playingReplay ? '暂停' : playbackFinished ? '从头回播' : '继续回播' }}
          </button>
          <span class="flow-map-zoom" role="status">{{ playbackAll ? '经历记录' : '本路线' }} · {{ playbackIndex + 1 }} / {{ playbackVisits.length }} 幕 · {{ replayPart }}</span>
          <button v-if="nextReplayAction && !playbackFinished" type="button" class="flow-map-btn" @click="advancePlayback">
            <SkipForward :size="14" aria-hidden="true" />
            {{ nextReplayAction }}
          </button>
          <button type="button" class="flow-map-btn" aria-label="定位到起点" title="回到起点" @click="locateStart">
            <Flag :size="14" aria-hidden="true" />
          </button>
          <button type="button" class="flow-map-btn" @click="exitReplay">退出回播</button>
          <button v-if="retainedSection" type="button" class="flow-map-btn" @click="showHistory(true)">查看经历记录</button>
        </nav>
        <template v-else>
          <div class="flow-map-hud flow-map-primary-bar" role="group" aria-label="画布操作">
            <template v-if="visits.length">
              <button type="button" class="flow-map-btn" :aria-pressed="!showingHistory" @click="showHistory(false)">当前路线</button>
              <button type="button" class="flow-map-btn" :aria-pressed="showingHistory" @click="showHistory(true)">经历记录 · {{ visits.length }} 幕</button>
              <button v-if="showingHistory || replayVisits.length" ref="replayToggle" type="button" class="flow-map-btn"
                @click="startReplay(showingHistory)">{{ replayButtonLabel }}</button>
            </template>
            <button type="button" class="flow-map-btn" title="查看整张画布" @click="showOverview">
              <Focus :size="14" aria-hidden="true" />
              <span>全图</span>
            </button>
            <button ref="moreButton" type="button" class="flow-map-btn flow-map-more-btn" data-canvas-action="more-controls"
              aria-label="更多画布操作" title="更多画布操作" :aria-expanded="moreControlsOpen" :aria-controls="morePanelId"
              :popovertarget="nativePopover ? morePanelId : undefined" @click="toggleMoreFallback">
              <Ellipsis :size="15" aria-hidden="true" />
            </button>
          </div>
          <div :id="morePanelId" ref="morePanel" class="flow-map-hud flow-map-toolbar flow-map-more-panel"
            :popover="nativePopover ? 'auto' : undefined" :hidden="!nativePopover && !moreControlsOpen"
            @beforetoggle="positionMorePanel" @toggle="moreControlsOpen = isMorePanelOpen()">
            <p id="flow-map-guide" class="flow-map-hint">拖动或点方向按钮平移 · 点卡片进入 · 点「回看」看结果</p>
            <button v-if="foldableSection" type="button" class="flow-map-btn flow-map-section-shortcut"
              :aria-expanded="Boolean(foldableSection.graph)" @click="toggleHistorySection(foldableSection)">
              {{ foldableSection.graph ? '收起' : '展开' }}{{ foldableSection.key === 'retained' ? '已点亮的情境' : '经历记录' }} · {{ foldableSection.count }} 幕
            </button>
            <div class="flow-map-controls">
              <button type="button" class="flow-map-btn" aria-label="缩小画布" title="缩小" @click="adjustZoom(-0.15)">
                <ZoomOut :size="14" aria-hidden="true" />
              </button>
              <span class="flow-map-zoom">{{ Math.round(camera.zoom * 100) }}%</span>
              <button type="button" class="flow-map-btn" aria-label="放大画布" title="放大" @click="adjustZoom(0.15)">
                <ZoomIn :size="14" aria-hidden="true" />
              </button>
              <button type="button" class="flow-map-btn" @click="locateCurrentFrame">
                <Crosshair :size="14" aria-hidden="true" />
                <span>{{ showingHistory ? '定位最新记录' : '定位当前幕' }}</span>
              </button>
              <button type="button" class="flow-map-btn" aria-label="定位到起点" @click="locateStart">
                <Flag :size="14" aria-hidden="true" />
                <span>起点</span>
              </button>
              <button v-if="hasFoldableContent" type="button" class="flow-map-btn" :aria-expanded="allExpanded" @click="toggleAll">
                <ChevronDown :size="14" aria-hidden="true" />
                <span>{{ allExpanded ? '收起全部' : '展开全部' }}</span>
              </button>
            </div>
            <div class="flow-map-controls flow-map-pan" role="group" aria-label="平移画布">
              <button v-for="direction in panDirections" :key="direction.label" type="button" class="flow-map-btn"
                :aria-label="direction.label" :title="direction.label" @click="panCanvas(direction.x, direction.y)">
                <component :is="direction.icon" :size="16" aria-hidden="true" />
              </button>
            </div>
          </div>
        </template>
      </div>
    </div>
    <dialog ref="reviewDialog" class="flow-review" data-part="scene-review"
      v-bind="dialogLightDismiss" aria-labelledby="flow-review-title" @close="clearReview">
      <template v-if="review">
        <header class="flow-review-header">
          <h2 id="flow-review-title">{{ review.title }}</h2>
          <button type="button" class="btn-icon" aria-label="关闭回看" autofocus @click="reviewDialog?.close()">
            <X :size="18" aria-hidden="true" />
          </button>
        </header>
        <div data-part="scene-review-context">
          <p v-for="(paragraph, index) in review.paragraphs" :key="index">{{ paragraph }}</p>
        </div>
        <section>
          <h3>当时的选项</h3>
          <p v-if="review.note" class="text-muted">{{ review.note }}</p>
          <ul class="flow-review-choices" data-part="scene-review-choices">
            <li v-for="option in review.choices" :key="option.pick"
              :class="{ 'flow-review-choice--chosen': option.selected }">
              <details :key="reviewing?.key" class="flow-review-option" :open="option.selected">
                <summary>
                  <span class="flow-review-option-label">
                    <strong>{{ option.label }}</strong>
                    <span v-if="option.selected" class="flow-review-picked">
                      <Check :size="14" aria-hidden="true" />
                      <span>当时选了这项</span>
                    </span>
                    <span v-if="option.detail" class="text-muted flow-review-condition">{{ option.detail }}</span>
                  </span>
                  <ChevronDown class="flow-review-chevron" :size="16" aria-hidden="true" />
                </summary>
                <div class="flow-review-result" data-part="scene-review-result">
                  <p>{{ option.outcome }}</p>
                  <details>
                    <summary>出处</summary>
                    <SourceList :steps="[option.source]" />
                  </details>
                </div>
              </details>
            </li>
          </ul>
        </section>
        <nav v-if="reviewing?.visitIndex !== undefined" class="flow-review-actions" aria-label="逐幕回看">
          <button type="button" class="btn btn-ghost" :disabled="reviewing.visitIndex === 0"
            @click="replayVisit(reviewing.visitIndex - 1)">上一幕</button>
          <span aria-live="polite">{{ reviewing.visitIndex + 1 }} / {{ reviewVisitCount }}</span>
          <button type="button" class="btn btn-soft" :disabled="reviewing.visitIndex + 1 >= reviewVisitCount"
            @click="replayVisit(reviewing.visitIndex + 1)">下一幕</button>
        </nav>
        <footer class="flow-review-actions">
          <button v-if="reviewing?.savedId !== undefined" type="button" class="btn btn-primary"
            @click="reviewDialog?.close(); emit('resume-saved', reviewing.savedId)">继续这条路线</button>
          <button v-if="reviewing?.kind === 'alternate'" type="button" class="btn btn-ghost"
            @click="reviewDialog?.close(); emit('switch-route')">切到这条路线</button>
          <button type="button" class="btn btn-ghost" @click="reviewDialog?.close()">返回画布</button>
          <button type="button" class="btn btn-soft" @click="emit('close')">返回情境</button>
          <button v-if="review.rewindIndex !== undefined" type="button" class="btn btn-primary"
            @click="emit('rewind', review.rewindIndex, reviewing?.kind === 'alternate', reviewing?.savedId)">从这里重新选</button>
        </footer>
      </template>
    </dialog>
  </section>
</template>
