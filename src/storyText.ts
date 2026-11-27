export const outcomePause = 250;
export const outcomeInterval = 300;

export function storySegments(text: string, limit = 4) {
  const sentences = text.match(/[^。！？!?；;…]*(?:[。！？!?；;…]+[」』”’）)]*|$)/gu)?.filter(Boolean) ?? [];
  const parts = sentences.length === 1 && text.length > 24
    ? text.split(/(?<=[，：])/u).filter(Boolean)
    : sentences;
  return parts.length > limit ? [...parts.slice(0, limit - 1), parts.slice(limit - 1).join('')] : parts;
}
