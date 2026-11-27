<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import gsap from 'gsap';
import { ArrowRight, Crosshair, Focus, GitBranch, GitCompareArrows, ZoomIn, ZoomOut } from 'lucide-vue-next';
import SceneImage from './SceneImage.vue';
import { people, scenes } from './data.ts';
import { entryById } from './directory.ts';
import { actionLabel, locate } from './routes.ts';
import { getSceneArtwork, sceneAtmosphere } from './sceneVisuals.ts';
import type { AlternateRoute, Step } from './types.ts';

interface ChoicePreview {
  pick: number;
  label: string;
  detail: string;
  handoff?: string;
}

const props = defineProps<{
  completedSteps: Step[];
  currentSteps: Step[];
  currentSceneId: string | null;
  currentTitle: string;
  currentChoices: ChoicePreview[];
  routeFocus: { index: number } | null;
  alternateRoute: AlternateRoute | null;
  atEnd: boolean;
  closed: boolean;
}>();

const emit = defineEmits<{
  close: [];
  choose: [pick: number];
  branch: [step: Step, index: number, pick: number];
  'switch-route': [];
}>();

interface CanvasNode {
  key: string;
  kind: 'visited' | 'current' | 'branch' | 'choice' | 'alternate';
  x: number;
  y: number;
  sceneId: string;
  title: string;
  subtitle: string;
  badge?: string;
  hasArtwork: boolean;
  atmoStyle: Record<string, string>;
  atmoPaths: string[];
  routeIndex?: number;
  actionPick?: number;
  branchTarget?: { step: Step; index: number; pick: number };
  isAlternateTrigger?: boolean;
}

interface CanvasEdge {
  key: string;
  d: string;
  kind: 'walked' | 'branch' | 'upcoming' | 'alternate';
  label?: string;
}

const NODE_W = 236;
const NODE_H = 144;
const COL_GAP = 104;
const ROW_GAP = 32;
const PAD_X = 72;
const PAD_Y = 72;

const viewportRef = ref<HTMLElement>();
const camera = reactive({ panX: 0, panY: 0, zoom: 1 });
const dragging = ref(false);
let dragStartX = 0;
let dragStartY = 0;
let dragOriginX = 0;
let dragOriginY = 0;

function trimText(value: string, max = 20): string {
  const clean = value.trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

function makeEdgePath(fromX: number, fromY: number, toX: number, toY: number): string {
  const dx = Math.max(44, (toX - fromX) * 0.52);
  return `M ${fromX} ${fromY} C ${fromX + dx} ${fromY}, ${toX - dx} ${toY}, ${toX} ${toY}`;
}

const graph = computed(() => {
  const nodes: CanvasNode[] = [];
  const edges: CanvasEdge[] = [];
  const completedCount = props.completedSteps.length;
  const allWalked = [...props.completedSteps, ...props.currentSteps];
  const spineSlots: { x: number; y: number; step?: Step; currentIndex?: number }[] = [];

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
    const currentIndex = idx >= completedCount ? idx - completedCount : undefined;

    nodes.push({
      key: `walked-${idx}-${step.id}`,
      kind: 'visited',
      routeIndex: idx,
      x,
      y,
      sceneId: step.id,
      title: scene?.play?.title ?? scene?.title ?? step.label,
      subtitle: trimText(actionLabel(step.id, step.pick), 24),
      badge: idx === 0 ? '起点' : undefined,
      hasArtwork: Boolean(getSceneArtwork(step.id)),
      atmoStyle: atmo.style,
      atmoPaths: atmo.paths,
    });
    spineSlots.push({ x, y, step, currentIndex });

    if (idx > 0) {
      const prev = spineSlots[idx - 1];
      edges.push({
        key: `spine-${idx}`,
        d: makeEdgePath(prev.x + NODE_W, prev.y + NODE_H / 2, x, y + NODE_H / 2),
        kind: 'walked',
        label: trimText(actionLabel(prev.step!.id, prev.step!.pick), 14),
      });
    }

    if (currentIndex !== undefined && step.picks.length > 1) {
      const altPicks = step.picks.filter(p => p !== step.pick);
      altPicks.forEach((altPick, altIdx) => {
        const branchCol = col + 1;
        const row = reserveSlot(branchCol, altIdx + 1);
        const bx = PAD_X + branchCol * (NODE_W + COL_GAP);
        const by = row * (NODE_H + ROW_GAP);
        const altLabel = actionLabel(step.id, altPick);
        const altPerson = scene.choices[altPick]?.[3];
        const nextSceneId = scene.choices[altPick]?.[1] ?? step.id;
        const branchAtmo = sceneAtmosphere(nextSceneId, stage);

        nodes.push({
          key: `branch-${currentIndex}-${altPick}`,
          kind: 'branch',
          x: bx,
          y: by,
          sceneId: nextSceneId,
          title: altLabel,
          subtitle: altPerson ? `换至 ${people[altPerson]?.[0] ?? altPerson}` : '试试这条 IF 线',
          badge: 'IF 分支',
          hasArtwork: Boolean(getSceneArtwork(nextSceneId)),
          atmoStyle: branchAtmo.style,
          atmoPaths: branchAtmo.paths,
          branchTarget: { step, index: currentIndex, pick: altPick },
        });
        edges.push({
          key: `branch-edge-${currentIndex}-${altPick}`,
          d: makeEdgePath(x + NODE_W, y + NODE_H / 2, bx, by + NODE_H / 2),
          kind: 'branch',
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

  nodes.push({
    key: `current-${activeSceneId}`,
    kind: 'current',
    routeIndex: allWalked.length,
    x: activeX,
    y: activeY,
    sceneId: activeSceneId,
    title: props.currentTitle || activeScene?.title || '当前节点',
    subtitle: props.atEnd ? '本段走法已落点' : props.closed ? '已在这里停驻' : '当前所在画面',
    badge: props.atEnd ? '落点' : '当前画面',
    hasArtwork: Boolean(getSceneArtwork(activeSceneId)),
    atmoStyle: activeAtmo.style,
    atmoPaths: activeAtmo.paths,
  });

  if (spineSlots.length > 0) {
    const prev = spineSlots[spineSlots.length - 1];
    edges.push({
      key: 'spine-current',
      d: makeEdgePath(prev.x + NODE_W, prev.y + NODE_H / 2, activeX, activeY + NODE_H / 2),
      kind: 'walked',
      label: trimText(actionLabel(prev.step!.id, prev.step!.pick), 14),
    });
  }

  if (props.alternateRoute) {
    const altSteps = locate(props.alternateRoute.path).steps.slice(props.alternateRoute.fork);
    if (altSteps.length) {
      const forkAbsIdx = Math.max(0, completedCount + props.alternateRoute.fork - 1);
      const anchor = spineSlots[forkAbsIdx];
      let prevAltX = anchor ? anchor.x : activeX;
      let prevAltY = anchor ? anchor.y : activeY;
      altSteps.forEach((step, idx) => {
        const col = (anchor ? forkAbsIdx + 1 : activeCol + 1) + idx;
        const row = reserveSlot(col, -1);
        const ax = PAD_X + col * (NODE_W + COL_GAP);
        const ay = row * (NODE_H + ROW_GAP);
        const st = entryById.get(step.id)?.stage;
        const atmo = sceneAtmosphere(step.id, st);

        nodes.push({
          key: `alt-${idx}-${step.id}`,
          kind: 'alternate',
          x: ax,
          y: ay,
          sceneId: step.id,
          title: actionLabel(step.id, step.pick),
          subtitle: step.consequence ? trimText(step.consequence, 24) : '另一条对比路线',
          badge: idx === 0 ? '另一条线' : undefined,
          hasArtwork: Boolean(getSceneArtwork(step.id)),
          atmoStyle: atmo.style,
          atmoPaths: atmo.paths,
          isAlternateTrigger: true,
        });
        edges.push({
          key: `alt-edge-${idx}`,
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
      const choiceAtmo = sceneAtmosphere(nextId, activeStage);

      nodes.push({
        key: `upcoming-${choice.pick}`,
        kind: 'choice',
        x: cx,
        y: cy,
        sceneId: nextId,
        title: choice.label,
        subtitle: choice.handoff ? `另一位当事人 · ${choice.handoff}` : trimText(choice.detail || '点击流入这一幕', 24),
        badge: `选择 ${idx + 1}`,
        hasArtwork: Boolean(getSceneArtwork(nextId)),
        atmoStyle: choiceAtmo.style,
        atmoPaths: choiceAtmo.paths,
        actionPick: choice.pick,
      });
      edges.push({
        key: `upcoming-edge-${choice.pick}`,
        d: makeEdgePath(activeX + NODE_W, activeY + NODE_H / 2, cx, cy + NODE_H / 2),
        kind: 'upcoming',
      });
    });
    minRow = Math.min(minRow, Math.floor(startOffset / (NODE_H + ROW_GAP)));
    maxRow = Math.max(maxRow, Math.ceil((startOffset + (count - 1) * (NODE_H + ROW_GAP)) / (NODE_H + ROW_GAP)));
  }

  for (const col of occupiedRowsByCol.keys()) {
    maxCol = Math.max(maxCol, col);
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
  };
});

const locatedNode = computed(() => {
  const index = props.routeFocus?.index;
  return index === undefined ? undefined : graph.value.nodes.find(node => node.routeIndex === index);
});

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

function fitCanvas(focusNode = false, immediate = false) {
  const vp = viewportRef.value;
  if (!vp) return;
  const rect = vp.getBoundingClientRect();
  if (!rect.width || !rect.height) return;

  if (focusNode) {
    const node = locatedNode.value ?? graph.value.nodes.find(node => node.kind === 'current');
    if (!node) return;
    const targetZoom = rect.width < 520 ? 0.72 : 0.88;
    const tx = Math.round(rect.width / 2 - (node.x + NODE_W / 2) * targetZoom);
    const ty = Math.round(rect.height * 0.44 - (node.y + NODE_H / 2) * targetZoom);
    animateCamera(tx, ty, targetZoom, immediate);
    return;
  }

  const fitScale = Math.min(
    (rect.width - 36) / graph.value.width,
    (rect.height - 72) / graph.value.height,
    1.05,
  );
  const targetZoom = Math.max(0.42, Number(fitScale.toFixed(2)));
  const tx = Math.round((rect.width - graph.value.width * targetZoom) / 2);
  const ty = Math.round((rect.height - graph.value.height * targetZoom) / 2);
  animateCamera(tx, ty, targetZoom, immediate);
}

function adjustZoom(delta: number) {
  const vp = viewportRef.value;
  const next = Math.min(1.45, Math.max(0.42, Number((camera.zoom + delta).toFixed(2))));
  if (!vp || next === camera.zoom) {
    animateCamera(camera.panX, camera.panY, next);
    return;
  }
  const rect = vp.getBoundingClientRect();
  const cx = rect.width / 2;
  const cy = rect.height / 2;
  const ratio = next / camera.zoom;
  const tx = Math.round(cx - (cx - camera.panX) * ratio);
  const ty = Math.round(cy - (cy - camera.panY) * ratio);
  animateCamera(tx, ty, next);
}

function handleWheel(event: WheelEvent) {
  event.preventDefault();
  adjustZoom(event.deltaY < 0 ? 0.1 : -0.1);
}

function onPointerDown(event: PointerEvent) {
  if ((event.target as HTMLElement).closest('button')) return;
  gsap.killTweensOf(camera);
  dragging.value = true;
  dragStartX = event.clientX;
  dragStartY = event.clientY;
  dragOriginX = camera.panX;
  dragOriginY = camera.panY;
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
}

function onPointerMove(event: PointerEvent) {
  if (!dragging.value) return;
  camera.panX = dragOriginX + (event.clientX - dragStartX);
  camera.panY = dragOriginY + (event.clientY - dragStartY);
}

function onPointerUp(event: PointerEvent) {
  if (!dragging.value) return;
  dragging.value = false;
  if ((event.currentTarget as HTMLElement).hasPointerCapture(event.pointerId)) {
    (event.currentTarget as HTMLElement).releasePointerCapture(event.pointerId);
  }
}

function handleNodeClick(node: CanvasNode) {
  if (node.kind === 'current') {
    emit('close');
  } else if (node.kind === 'choice' && node.actionPick !== undefined) {
    emit('choose', node.actionPick);
  } else if (node.kind === 'branch' && node.branchTarget) {
    emit('branch', node.branchTarget.step, node.branchTarget.index, node.branchTarget.pick);
  } else if (node.kind === 'alternate' && node.isAlternateTrigger) {
    emit('switch-route');
  }
}

function handleEscape(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault();
    emit('close');
  }
}

onMounted(() => {
  void nextTick(() => fitCanvas(true, true));
  window.addEventListener('keydown', handleEscape);
});

onUnmounted(() => {
  gsap.killTweensOf(camera);
  window.removeEventListener('keydown', handleEscape);
});

watch(
  () => [props.routeFocus, props.currentSceneId, props.currentSteps.length, props.alternateRoute?.path.length],
  () => {
    void nextTick(() => fitCanvas(true));
  },
);
</script>

<template>
  <section class="flow-map" data-canvas="map" aria-label="人生 IF 线流向画布">
    <div
      ref="viewportRef"
      class="flow-map-viewport"
      :class="{ 'is-dragging': dragging }"
      @wheel="handleWheel"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
    >
      <div
        class="flow-map-board"
        :style="{
          width: `${graph.width}px`,
          height: `${graph.height}px`,
          transform: `translate(${camera.panX}px, ${camera.panY}px) scale(${camera.zoom})`,
        }"
      >
        <svg class="flow-map-edges" :width="graph.width" :height="graph.height" aria-hidden="true">
          <g v-for="edge in graph.edges" :key="edge.key" :class="`flow-map-edge flow-map-edge--${edge.kind}`">
            <path class="flow-map-edge-bed" :d="edge.d" />
            <path class="flow-map-edge-line" :d="edge.d" />
            <circle class="flow-map-particle" r="3.2">
              <animateMotion :dur="edge.kind === 'walked' ? '2.4s' : '3.1s'" repeatCount="indefinite" :path="edge.d" />
            </circle>
          </g>
        </svg>

        <button
          v-for="node in graph.nodes"
          :key="node.key"
          type="button"
          class="flow-node"
          :class="[`flow-node--${node.kind}`, { 'flow-node--located': locatedNode?.key === node.key }]"
          :style="{ left: `${node.x}px`, top: `${node.y}px` }"
          :disabled="node.kind === 'visited'"
          @click="handleNodeClick(node)"
        >
          <div class="flow-node-visual" :style="node.atmoStyle">
            <SceneImage v-if="node.hasArtwork" :scene-id="node.sceneId" mode="thumb" />
            <div v-else class="flow-node-atmo">
              <svg class="flow-node-contours" viewBox="0 0 1280 440" preserveAspectRatio="none" aria-hidden="true">
                <path v-for="(d, idx) in node.atmoPaths" :key="idx" :d="d" />
              </svg>
              <span v-if="node.sceneId" class="flow-node-slot">插画位 · {{ node.sceneId }}</span>
            </div>
            <span v-if="node.badge" class="flow-node-badge">{{ node.badge }}</span>
          </div>
          <div class="flow-node-body">
            <strong class="flow-node-title">{{ node.title }}</strong>
            <span class="flow-node-sub">
              <GitCompareArrows v-if="node.kind === 'alternate'" :size="12" aria-hidden="true" />
              <ArrowRight v-else-if="node.kind === 'choice' || node.kind === 'branch'" :size="12" aria-hidden="true" />
              <span>{{ node.subtitle }}</span>
            </span>
          </div>
        </button>
      </div>

      <div class="flow-map-hud">
        <div class="flow-map-hint">
          <GitBranch :size="14" aria-hidden="true" />
          <span>点击分支或下一步即可流入</span>
        </div>
        <div class="flow-map-controls">
          <button type="button" class="flow-map-btn" aria-label="缩小画布" title="缩小" @click="adjustZoom(-0.15)">
            <ZoomOut :size="14" aria-hidden="true" />
          </button>
          <span class="flow-map-zoom">{{ Math.round(camera.zoom * 100) }}%</span>
          <button type="button" class="flow-map-btn" aria-label="放大画布" title="放大" @click="adjustZoom(0.15)">
            <ZoomIn :size="14" aria-hidden="true" />
          </button>
          <button type="button" class="flow-map-btn" @click="fitCanvas(true)">
            <Crosshair :size="14" aria-hidden="true" />
            <span>定位</span>
          </button>
          <button type="button" class="flow-map-btn" @click="fitCanvas(false)">
            <Focus :size="14" aria-hidden="true" />
            <span>全局</span>
          </button>
        </div>
      </div>
    </div>
  </section>
</template>
