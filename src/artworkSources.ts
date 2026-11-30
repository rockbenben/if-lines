export const artworkWidth = 1080;
export const compactArtworkWidth = 832;
export const compactArtworkQuality = 78;
export const artworkSizes = '100vw';
export const compactArtworkSuffix = `-w${compactArtworkWidth}-q${compactArtworkQuality}.webp`;

export function compactArtworkUrl(url: string) {
  return url.replace(/\.webp$/, compactArtworkSuffix);
}

export function artworkSrcset(url: string) {
  return `${compactArtworkUrl(url)} ${compactArtworkWidth}w, ${url} ${artworkWidth}w`;
}
