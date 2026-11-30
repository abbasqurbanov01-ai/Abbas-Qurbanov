import type {
  ArrowItem,
  ConeItem,
  DrillAnimation,
  DrillCategory,
  OpponentMode,
  PitchPoint,
} from '../types/coaching';

export const DRILL_DURATION_SECONDS = 180; // 3 dəqiqə

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function formatClock(totalSeconds: number): string {
  const safe = clamp(Math.floor(totalSeconds), 0, DRILL_DURATION_SECONDS);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function easeInOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function lerpPoint(a: PitchPoint, b: PitchPoint, t: number): PitchPoint {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  };
}

/**
 * Calculates distance in meters between two cones using normalized 0..100 coordinates.
 * Defaults to a standard tactical training zone scale (40m x 60m) or full pitch.
 */
export function calculateConeDistanceMeters(
  coneA: Pick<ConeItem, 'x' | 'y'>,
  coneB: Pick<ConeItem, 'x' | 'y'>,
  scaleWidthMeters = 40,
  scaleHeightMeters = 60
): number {
  const dx = ((coneB.x - coneA.x) / 100) * scaleWidthMeters;
  const dy = ((coneB.y - coneA.y) / 100) * scaleHeightMeters;
  const dist = Math.sqrt(dx * dx + dy * dy);
  return Math.round(dist * 2) / 2; // 0.5m precision
}

export function formatDistanceLabel(meters: number): string {
  return Number.isInteger(meters) ? `${meters} m` : `${meters.toFixed(1)} m`;
}

export interface InterpolatedFrame {
  players: Record<string, PitchPoint>;
  ball: PitchPoint;
  activeKeyframeIndex: number;
  activeKeyframeTitle: string;
  arrows: ArrowItem[];
  cycleProgress: number;
  remainingSeconds: number;
  elapsedSeconds: number;
}

/**
 * Computes exact positions of all players and the ball at any second in [0, 180].
 * Loops smoothly across the drill's keyframe sequence for the full 3-minute duration.
 */
export function interpolateDrillState(
  drill: DrillAnimation,
  elapsedSeconds: number
): InterpolatedFrame {
  const duration = drill.durationSeconds || DRILL_DURATION_SECONDS;
  const safeElapsed = clamp(elapsedSeconds, 0, duration);
  const remainingSeconds = Math.max(0, duration - safeElapsed);

  const keyframes = drill.keyframes;
  if (!keyframes || keyframes.length === 0) {
    const fallbackPlayers: Record<string, PitchPoint> = {};
    for (const p of drill.players) {
      fallbackPlayers[p.id] = { x: p.x, y: p.y };
    }
    return {
      players: fallbackPlayers,
      ball: { x: 50, y: 50 },
      activeKeyframeIndex: 0,
      activeKeyframeTitle: 'Başlanğıc',
      arrows: [],
      cycleProgress: 0,
      remainingSeconds,
      elapsedSeconds: safeElapsed,
    };
  }

  if (keyframes.length === 1) {
    const kf = keyframes[0];
    return {
      players: { ...kf.players },
      ball: { ...kf.ball },
      activeKeyframeIndex: 0,
      activeKeyframeTitle: kf.title,
      arrows: kf.arrows ?? [],
      cycleProgress: 0,
      remainingSeconds,
      elapsedSeconds: safeElapsed,
    };
  }

  // Segment durations: transition from keyframe[i] to keyframe[(i+1) % N]
  const segmentDurations = keyframes.map((kf) => Math.max(0.8, kf.durationSec || 2));
  const totalCycleDuration = segmentDurations.reduce((acc, d) => acc + d, 0);
  const cycleTime = safeElapsed % totalCycleDuration;

  let accTime = 0;
  let segIndex = 0;
  for (let i = 0; i < segmentDurations.length; i++) {
    if (cycleTime < accTime + segmentDurations[i]) {
      segIndex = i;
      break;
    }
    accTime += segmentDurations[i];
  }

  const fromKf = keyframes[segIndex];
  const toKf = keyframes[(segIndex + 1) % keyframes.length];
  const localT = clamp((cycleTime - accTime) / segmentDurations[segIndex], 0, 1);
  const easedT = easeInOutCubic(localT);

  const players: Record<string, PitchPoint> = {};
  for (const p of drill.players) {
    const startPos = fromKf.players[p.id] ?? { x: p.x, y: p.y };
    const endPos = toKf.players[p.id] ?? startPos;
    players[p.id] = lerpPoint(startPos, endPos, easedT);
  }

  // Ball moves briskly in the first 70% of the segment so passes feel crisp like tactical boards
  const ballT = easeInOutCubic(clamp(localT / 0.72, 0, 1));
  const ball = lerpPoint(fromKf.ball, toKf.ball, ballT);

  return {
    players,
    ball,
    activeKeyframeIndex: segIndex,
    activeKeyframeTitle: fromKf.title,
    arrows: fromKf.arrows ?? [],
    cycleProgress: cycleTime / totalCycleDuration,
    remainingSeconds,
    elapsedSeconds: safeElapsed,
  };
}

export interface DrillFilterOptions {
  category: DrillCategory | 'Hamısı';
  opponentMode: OpponentMode | 'hamisi';
  query: string;
}

export function filterDrills(
  drills: DrillAnimation[],
  filters: DrillFilterOptions
): DrillAnimation[] {
  const q = filters.query.trim().toLowerCase();
  return drills.filter((drill) => {
    const matchesCategory =
      filters.category === 'Hamısı' ||
      drill.category === filters.category ||
      (drill.secondaryCategories?.includes(filters.category) ?? false);

    const matchesOpponent =
      filters.opponentMode === 'hamisi' || drill.opponentMode === filters.opponentMode;

    const matchesQuery =
      q.length === 0 ||
      drill.title.toLowerCase().includes(q) ||
      drill.subtitle.toLowerCase().includes(q) ||
      drill.description.toLowerCase().includes(q);

    return matchesCategory && matchesOpponent && matchesQuery;
  });
}

export interface AthleteValidationInput {
  name: string;
  number: number;
  heightCm: number;
  weightKg: number;
}

export function validateAthleteInput(input: AthleteValidationInput): string | null {
  if (!input.name.trim()) {
    return 'İdmançının adını və soyadını daxil edin.';
  }
  if (!Number.isFinite(input.number) || input.number < 1 || input.number > 99) {
    return 'Forma nömrəsi 1 ilə 99 arasında olmalıdır.';
  }
  if (!Number.isFinite(input.heightCm) || input.heightCm < 100 || input.heightCm > 230) {
    return 'Boy 100 sm ilə 230 sm arasında olmalıdır.';
  }
  if (!Number.isFinite(input.weightKg) || input.weightKg < 25 || input.weightKg > 150) {
    return 'Çəki 25 kq ilə 150 kq arasında olmalıdır.';
  }
  return null;
}

export function validateDrillInput(title: string, keyframeCount: number): string | null {
  if (!title.trim()) {
    return 'Məşqin adını daxil edin.';
  }
  if (keyframeCount < 2) {
    return 'Animasiya üçün ən azı 2 addım (kadr) olmalıdır.';
  }
  return null;
}

export function calculateBMI(heightCm: number, weightKg: number): string {
  if (!heightCm || !weightKg) return '—';
  const hMeters = heightCm / 100;
  return (weightKg / (hMeters * hMeters)).toFixed(1);
}
