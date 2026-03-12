export interface Position {
  x: number;
  y: number;
}

export interface NPCData {
  id: string;
  name: string;
  color: number;
  position: Position;
  dialogue: string[];
  problem: ProblemData;
}

export interface ProblemData {
  id: string;
  title: string;
  summary: string;
  npcName: string;
  location: string;
}

export interface DiscoveredProblem extends ProblemData {
  discoveredAt: number;
}

export enum TileType {
  GRASS = 0,
  GRASS_ALT = 1,
  PATH = 2,
  BUILDING_WALL = 3,
  BUILDING_DOOR = 4,
  WATER = 5,
  TREE = 6,
  BENCH = 7,
}

export type ComponentType = 'hero' | 'features' | 'testimonials' | 'pricing' | 'cta' | 'footer' | 'about' | 'contact';

export interface WebsiteComponent {
  id: string;
  type: ComponentType;
  content: Record<string, string>;
  order: number;
}

export interface WebsiteState {
  templateId: string;
  components: WebsiteComponent[];
  colorTheme: string;
  published: boolean;
}

export interface StartupState {
  name: string;
  chosenProblem: DiscoveredProblem;
  website: WebsiteState;
}

export interface GameState {
  discoveredProblems: DiscoveredProblem[];
  chosenProblem: DiscoveredProblem | null;
  startupName: string | null;
  startup: StartupState | null;
  playerPosition: Position;
}
