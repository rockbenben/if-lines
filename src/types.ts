export type Choice = [label: string, next: string | null, result: string, person?: string];
export type Person = [label: string, url: string, ending: string, otherLinks?: [label: string, url: string][]];
export type Track = [scene: string, label: string, detail: string];

export interface ScenePerspective {
  name: string;
  setting: string;
  teaser: string;
  opening: string;
  artwork: string;
}

export interface Scene {
  who: string;
  title: string;
  text: string;
  perspectives?: Record<string, ScenePerspective>;
  byline?: string;
  choices: Choice[];
  choiceIds?: string[];
  legacyChoiceIds?: string[];
  choiceDetails?: string[];
  afterEnd?: Partial<Record<number, string>>;
  nextChapter?: Partial<Record<number, string>>;
  chapterOpening?: string;
  guidedTitle?: string;
  actionLabels?: Partial<Record<number, string>>;
  compareAfter?: string[];
  closingTitle?: string;
  resultTitles?: Partial<Record<number, string>>;
  ending?: string;
  passages?: Partial<Record<number, string>>;
  passageSources?: Partial<Record<number, string>>;
  play?: {
    place: string;
    title?: string;
    legacyFirstChoice?: true;
  };
}

export interface Pack {
  title: string;
  tracks: Track[];
  related?: string[];
}

export type RouteEntry =
  | { readonly jump: string; readonly pick?: never }
  | { readonly pick: number; readonly jump?: never; readonly choiceId?: string };
export type RoutePath = readonly RouteEntry[];

export interface CanvasVisit {
  path: RoutePath;
  chosen?: true;
  previousPath?: RoutePath;
}

export interface Step {
  id: string;
  position: number;
  pick: number;
  picks: number[];
  label: string;
  consequence: string;
  who: string;
  following: string | null;
}

export interface AlternateRoute {
  path: RoutePath;
  closed: boolean;
  fork: number;
  id: string;
}

export interface Experience {
  path: RoutePath;
  pack: string | null;
  alternateRoute: AlternateRoute | null;
  endsPack?: true;
}

export interface JourneyProgress extends Experience {
  openingPerson?: string | null;
  closed: boolean;
  completed: Experience[];
}

export interface SavedRoute {
  id: number;
  progress: JourneyProgress;
}

export interface Playthrough extends JourneyProgress {
  stage: number;
  previousPacks: string[];
  archivedPaths: RoutePath[];
  archivedJourneys: RoutePath[][];
  visits: CanvasVisit[];
  savedRoutes: SavedRoute[];
  activeRouteId: number;
  lastRouteId: number | null;
}
