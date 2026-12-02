export type SearchEndpoint = 'zhihu_search' | 'global_search';

export interface SearchSource {
  title: string;
  author: string;
  url: string;
  text: string;
}

export interface PublicExperience extends Omit<SearchSource, 'text'> {
  situation: string;
  action: string;
  outcome: string | null;
}

export function createZhihuSearch(options: { secret: string; skill: string; fetcher?: typeof fetch }): {
  search(endpoint: SearchEndpoint, query: string, signal: AbortSignal): Promise<SearchSource[]>;
  findExperiences(situation: string, signal: AbortSignal): Promise<{ experiences: PublicExperience[]; partial: boolean }>;
};
