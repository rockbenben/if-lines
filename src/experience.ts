import { followupContexts, passageLocations, people, scenes } from './data.ts';
import { nextExperience } from './directory.ts';
import { actionLabel, afterEndScene, choiceDetail, locate } from './routes.ts';
import type { RoutePath, Step } from './types.ts';

export function stepSources({ id, pick, who }: Step) {
  const [label, url, , otherLinks = []] = people[who];
  return [
    { label, url, passage: scenes[id].passages?.[pick] ?? passageLocations[who] },
    ...otherLinks.map(([label, url]) => ({ label, url, passage: undefined })),
  ];
}

export function experiencePack(paths: RoutePath[]) {
  let previous: Step | undefined;
  const steps = paths.flatMap(path => locate(path).steps.map((step, index) => {
    const scene = scenes[step.id];
    const follows = Boolean(index || (previous && afterEndScene(previous.id, previous.pick) === step.id));
    const followup = follows && previous?.who === step.who ? followupContexts[step.id] : undefined;
    const context = followup ?? (scene.who === step.who ? scene.text : '');
    previous = step;
    return {
      ...step,
      question: scene.play?.title ?? scene.title,
      person: people[step.who][0],
      context,
      condition: choiceDetail(step.id, step.pick),
      action: actionLabel(step.id, step.pick),
    };
  }));
  const last = steps.at(-1)!;
  const next = nextExperience(last, [], new Set(steps.map(step => step.id)));
  return {
    title: scenes[paths[0][0].jump!].title,
    steps,
    boundary: next ? '本次体验停在这里。同一位当事人还有已收录的后续。' : '这条路线已走到收录记录的落点。',
  };
}

export function experienceText(pack: ReturnType<typeof experiencePack>) {
  return [
    '人生 IF 线 · 本局经验包',
    pack.title,
    `共 ${pack.steps.length} 步。${pack.boundary}`,
    ...pack.steps.map((step, index) => [
      `${index + 1}. ${step.question}`,
      step.person,
      step.context,
      step.condition,
      `行动：${step.action}`,
      `结果：${step.consequence}`,
      '出处',
      ...stepSources(step).map(({ label, url, passage }) => [label, url, passage].filter(Boolean).join('\n')),
    ].filter(Boolean).join('\n')),
  ].join('\n\n') + '\n';
}
