export const artworkWidth = 1080;
export const compactArtworkWidth = 832;
export const thumbnailWidth = 384;
export const resizedArtworkQuality = 78;
export const artworkSizes = '100vw';

export function resizedArtworkSuffix(width: number) {
  return `-w${width}-q${resizedArtworkQuality}.webp`;
}

export function resizedArtworkUrl(url: string, width: number) {
  return url.replace(/\.webp$/, resizedArtworkSuffix(width));
}

export function artworkSrcset(url: string, thumbnail = false) {
  const widths = thumbnail ? [thumbnailWidth, compactArtworkWidth] : [compactArtworkWidth];
  return [...widths.map(width => `${resizedArtworkUrl(url, width)} ${width}w`), `${url} ${artworkWidth}w`].join(', ');
}
