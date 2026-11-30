export type PageRoute =
  | 'home'
  | 'teams'
  | 'drills'
  | 'studio'
  | 'saved'
  | 'calendar';

export type DrillCategory =
  | 'Paslaşma'
  | 'Driplinq'
  | 'Hücum'
  | 'Müdafiə'
  | 'Maneəli';

export type OpponentMode = 'reqibli' | 'reqibsiz';

export type PitchLayout = 'full' | 'half' | 'grid';

export type PlayerStyle =
  | 'red-stripe'
  | 'blue-stripe'
  | 'solid-blue'
  | 'solid-red'
  | 'white'
  | 'yellow-gk'
  | 'magenta'
  | 'emerald';

export interface Athlete {
  id: string;
  teamId: string;
  name: string;
  number: number;
  position: string;
  heightCm: number;
  weightKg: number;
  photoUrl?: string;
  notes?: string;
}

export interface Team {
  id: string;
  name: string;
  ageGroup: string;
  formation: string;
  primaryColor: string;
  secondaryColor: string;
  kitStyle: PlayerStyle;
  createdAt: string;
}

export interface PitchPoint {
  /** Normalized 0..100 X coordinate across pitch width */
  x: number;
  /** Normalized 0..100 Y coordinate across pitch height */
  y: number;
}

export interface PlayerToken {
  id: string;
  label: string;
  style: PlayerStyle;
  role?: 'attacker' | 'defender' | 'gk' | 'neutral';
  x: number;
  y: number;
}

export interface ConeItem {
  id: string;
  x: number;
  y: number;
  color: 'yellow' | 'red' | 'blue' | 'orange';
}

export interface ConeMeasurement {
  id: string;
  fromConeId: string;
  toConeId: string;
  /** Explicit override label in meters (e.g. "10 m") or computed */
  label?: string;
}

export interface ObstacleItem {
  id: string;
  type: 'mannequin' | 'hurdle' | 'pole';
  x: number;
  y: number;
  color: 'yellow' | 'blue' | 'red';
}

export interface GoalItem {
  id: string;
  x: number;
  y: number;
  width: number;
  orientation: 'top' | 'bottom' | 'left' | 'right';
  size: 'full' | 'mini';
}

export interface TacticalZone {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: 'amber' | 'emerald' | 'crimson' | 'sky';
}

export interface ArrowItem {
  id: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  kind: 'pass' | 'run' | 'dribble';
}

export interface Keyframe {
  id: string;
  title: string;
  /** Duration of transition from previous keyframe in seconds within one cycle */
  durationSec: number;
  players: Record<string, PitchPoint>;
  ball: PitchPoint;
  arrows?: ArrowItem[];
}

export interface DrillAnimation {
  id: string;
  title: string;
  subtitle: string;
  category: DrillCategory;
  secondaryCategories?: DrillCategory[];
  opponentMode: OpponentMode;
  pitchLayout: PitchLayout;
  /** Always 180 seconds (3 minutes) */
  durationSeconds: number;
  description: string;
  coachingPoints: string[];
  teamId?: string;
  isCustom: boolean;
  createdAt: string;
  players: PlayerToken[];
  cones: ConeItem[];
  coneMeasurements: ConeMeasurement[];
  obstacles: ObstacleItem[];
  goals: GoalItem[];
  zones: TacticalZone[];
  keyframes: Keyframe[];
}

export interface CalendarEntry {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  drillId: string;
  teamId: string;
  notes: string;
  completed: boolean;
}

export interface AppState {
  teams: Team[];
  athletes: Athlete[];
  customDrills: DrillAnimation[];
  bookmarkedDrillIds: string[];
  calendarEntries: CalendarEntry[];
}
