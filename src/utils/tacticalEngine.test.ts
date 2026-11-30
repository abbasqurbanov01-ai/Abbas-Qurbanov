import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DRILL_DURATION_SECONDS,
  calculateBMI,
  calculateConeDistanceMeters,
  filterDrills,
  formatClock,
  formatDistanceLabel,
  interpolateDrillState,
  validateAthleteInput,
  validateDrillInput,
} from './tacticalEngine';
import type { DrillAnimation } from '../types/coaching';

const sampleDrill: DrillAnimation = {
  id: 'd1',
  title: 'Almaz Paslaşma',
  subtitle: '10x10 m',
  category: 'Paslaşma',
  opponentMode: 'reqibsiz',
  pitchLayout: 'grid',
  durationSeconds: DRILL_DURATION_SECONDS,
  description: 'Qısa paslaşma',
  coachingPoints: ['İlk toxunuş'],
  isCustom: false,
  createdAt: '2026-01-01',
  players: [
    { id: 'p1', label: '2', style: 'red-stripe', x: 20, y: 50 },
    { id: 'p2', label: '4', style: 'red-stripe', x: 80, y: 50 },
  ],
  cones: [
    { id: 'c1', x: 20, y: 50, color: 'yellow' },
    { id: 'c2', x: 45, y: 50, color: 'yellow' },
  ],
  coneMeasurements: [{ id: 'm1', fromConeId: 'c1', toConeId: 'c2' }],
  obstacles: [],
  goals: [],
  zones: [],
  keyframes: [
    {
      id: 'k1',
      title: 'Addım 1',
      durationSec: 2,
      players: { p1: { x: 20, y: 50 }, p2: { x: 80, y: 50 } },
      ball: { x: 20, y: 50 },
    },
    {
      id: 'k2',
      title: 'Addım 2',
      durationSec: 2,
      players: { p1: { x: 40, y: 50 }, p2: { x: 60, y: 50 } },
      ball: { x: 80, y: 50 },
    },
  ],
};

test('DRILL_DURATION_SECONDS is strictly 180 seconds (3 minutes)', () => {
  assert.equal(DRILL_DURATION_SECONDS, 180);
  assert.equal(formatClock(180), '03:00');
  assert.equal(formatClock(0), '00:00');
  assert.equal(formatClock(65), '01:05');
});

test('cone distance calculation returns accurate meter steps', () => {
  const dist = calculateConeDistanceMeters({ x: 20, y: 50 }, { x: 45, y: 50 }, 40, 60);
  assert.equal(dist, 10);
  assert.equal(formatDistanceLabel(dist), '10 m');
  assert.equal(formatDistanceLabel(12.5), '12.5 m');
});

test('interpolateDrillState loops cleanly over full 180s and moves ball & players', () => {
  const atStart = interpolateDrillState(sampleDrill, 0);
  assert.equal(atStart.players.p1.x, 20);
  assert.equal(atStart.ball.x, 20);
  assert.equal(atStart.remainingSeconds, 180);

  const atMidSegment = interpolateDrillState(sampleDrill, 1);
  assert.equal(atMidSegment.players.p1.x, 30);
  assert.ok(atMidSegment.ball.x > 50);

  // At 4s it loops back to start of cycle 2
  const atLoop = interpolateDrillState(sampleDrill, 4);
  assert.equal(Math.round(atLoop.players.p1.x), 20);
  assert.equal(atLoop.remainingSeconds, 176);
});

test('filterDrills filters by category, opponent mode, and query', () => {
  const secondDrill: DrillAnimation = {
    ...sampleDrill,
    id: 'd2',
    title: '5v3 Hücum',
    category: 'Hücum',
    secondaryCategories: ['Maneəli'],
    opponentMode: 'reqibli',
  };

  const list = [sampleDrill, secondDrill];
  assert.equal(filterDrills(list, { category: 'Hamısı', opponentMode: 'hamisi', query: '' }).length, 2);
  assert.equal(filterDrills(list, { category: 'Paslaşma', opponentMode: 'reqibsiz', query: '' }).length, 1);
  assert.equal(filterDrills(list, { category: 'Maneəli', opponentMode: 'reqibli', query: '' }).length, 1);
  assert.equal(filterDrills(list, { category: 'Hamısı', opponentMode: 'hamisi', query: 'hücum' }).length, 1);
});

test('validation rejects empty names or out-of-range metrics', () => {
  assert.ok(validateAthleteInput({ name: '   ', number: 10, heightCm: 178, weightKg: 72 }) !== null);
  assert.ok(validateAthleteInput({ name: 'Elvin', number: 120, heightCm: 178, weightKg: 72 }) !== null);
  assert.equal(validateAthleteInput({ name: 'Elvin', number: 10, heightCm: 178, weightKg: 72 }), null);
  assert.ok(validateDrillInput('', 2) !== null);
  assert.ok(validateDrillInput('Test', 1) !== null);
  assert.equal(validateDrillInput('Test', 2), null);
  assert.equal(calculateBMI(180, 72), '22.2');
});
