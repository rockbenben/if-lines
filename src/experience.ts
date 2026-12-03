import { followupContexts, passageLocations, people, scenes } from './data.ts';
import { nextExperience } from './directory.ts';
import { actionLabel, afterEndScene, choiceDetail, locate } from './routes.ts';
import type { RoutePath, Step } from './types.ts';

export function stepSources({ id, pick, who }: Pick<Step, 'id' | 'pick' | 'who'>) {
  const [label, url, , otherLinks = []] = people[who];
  const scene = scenes[id];
  const links = [{ label, url }, ...otherLinks.map(([label, url]) => ({ label, url }))];
  const passageUrl = scene.passageSources?.[pick] ?? url;
  const passageLink = links.find(link => link.url === passageUrl) ?? links[0];
  return [
    { ...passageLink, passage: scene.passages?.[pick] ?? passageLocations[who] },
    ...links.filter(link => link !== passageLink).map(link => ({ ...link, passage: undefined })),
  ];
}

export function experiencePack(paths: RoutePath[]) {
  let previous: Step | undefined;
  const steps = paths.flatMap(path => locate(path).steps.map((step, index) => {
    const scene = scenes[step.id];
    const follows = Boolean(index || (previous && afterEndScene(previous.id, previous.pick) === step.id));
    const followup = follows && previous?.who === step.who ? followupContexts[step.id] : undefined;
    const context = scene.perspectives?.[step.who]?.opening ?? followup ?? (scene.who === step.who ? scene.text : '');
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
    continuationNote: next ? '这一段还可以接着走。' : '',
  };
}

export function experienceText(pack: ReturnType<typeof experiencePack>) {
  return [
    '人生 IF 线 · 经历小结',
    pack.title,
    `共 ${pack.steps.length} 步。${pack.continuationNote}`,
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
