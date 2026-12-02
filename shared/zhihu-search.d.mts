export type SearchEndpoint = 'zhihu_search' | 'global_search';
export type SearchStage = 'queries' | 'sources' | 'experiences' | 'outcomes';

export interface SearchSource {
  title: string;
  author: string;
  url: string;
  text: string;
  highlights: string[];
}

export interface PublicExperience extends Pick<SearchSource, 'title' | 'author' | 'url'> {
  situation: string;
  action: string;
  outcome: string | null;
}

export function preparePublicSearchQuery(input: string): { query: string; describeSituation: boolean };

export function createZhihuSearch(options: { secret: string; skill: string; fetcher?: typeof fetch }): {
  search(endpoint: SearchEndpoint, query: string, signal: AbortSignal): Promise<SearchSource[]>;
  findExperiences(situation: string, signal: AbortSignal): Promise<{ experiences: PublicExperience[]; partial: boolean }>;
  searchPublicExperiences(
    query: string,
    signal: AbortSignal,
    options?: { onStage?: (stage: SearchStage) => void },
  ): Promise<{
    experiences: PublicExperience[];
    sources: SearchSource[];
    partial: boolean;
    summaryUnavailable: boolean;
  }>;
};
