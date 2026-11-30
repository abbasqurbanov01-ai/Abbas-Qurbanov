import React, { useId, useRef } from 'react';
import type {
  ArrowItem,
  ConeItem,
  DrillAnimation,
  ObstacleItem,
  PitchPoint,
  PlayerStyle,
  PlayerToken,
} from '../types/coaching';
import {
  calculateConeDistanceMeters,
  formatDistanceLabel,
} from '../utils/tacticalEngine';

export interface TacticalPitchCanvasProps {
  drill: DrillAnimation;
  playerPositions: Record<string, PitchPoint>;
  ballPosition: PitchPoint;
  activeArrows?: ArrowItem[];
  showMeasurements?: boolean;
  showArrows?: boolean;
  interactive?: boolean;
  selectedItemId?: string | null;
  selectedConeForMeasure?: string | null;
  onPitchClick?: (point: PitchPoint) => void;
  onSelectPlayer?: (playerId: string) => void;
  onSelectCone?: (coneId: string) => void;
  onSelectObstacle?: (obstacleId: string) => void;
  onSelectBall?: () => void;
  onMovePlayer?: (playerId: string, point: PitchPoint) => void;
  onMoveCone?: (coneId: string, point: PitchPoint) => void;
  onMoveObstacle?: (obstacleId: string, point: PitchPoint) => void;
  onMoveBall?: (point: PitchPoint) => void;
  className?: string;
  aspectClassName?: string;
}

function getKitColors(style: PlayerStyle): {
  bg: string;
  stripe?: string;
  text: string;
  ring: string;
} {
  switch (style) {
    case 'red-stripe':
      return { bg: '#ffffff', stripe: '#dc2626', text: '#0f172a', ring: '#991b1b' };
    case 'blue-stripe':
      return { bg: '#ffffff', stripe: '#2563eb', text: '#0f172a', ring: '#1e40af' };
    case 'solid-blue':
      return { bg: '#1d4ed8', text: '#ffffff', ring: '#93c5fd' };
    case 'solid-red':
      return { bg: '#dc2626', text: '#ffffff', ring: '#fca5a5' };
    case 'white':
      return { bg: '#f8fafc', text: '#0f172a', ring: '#334155' };
    case 'yellow-gk':
      return { bg: '#facc15', text: '#0f172a', ring: '#854d0e' };
    case 'magenta':
      return { bg: '#db2777', text: '#ffffff', ring: '#fbcfe8' };
    case 'emerald':
      return { bg: '#15803d', text: '#ffffff', ring: '#bbf7d0' };
  }
}

function getConeColor(color: ConeItem['color']): { main: string; light: string } {
  switch (color) {
    case 'yellow':
      return { main: '#eab308', light: '#fef08a' };
    case 'red':
      return { main: '#ef4444', light: '#fca5a5' };
    case 'blue':
      return { main: '#3b82f6', light: '#bfdbfe' };
    case 'orange':
      return { main: '#f97316', light: '#fed7aa' };
  }
}

function getObstacleColor(color: ObstacleItem['color']): string {
  switch (color) {
    case 'yellow':
      return '#facc15';
    case 'blue':
      return '#0284c7';
    case 'red':
      return '#dc2626';
  }
}

export const TacticalPitchCanvas: React.FC<TacticalPitchCanvasProps> = ({
  drill,
  playerPositions,
  ballPosition,
  activeArrows = [],
  showMeasurements = true,
  showArrows = true,
  interactive = false,
  selectedItemId = null,
  selectedConeForMeasure = null,
  onPitchClick,
  onSelectPlayer,
  onSelectCone,
  onSelectObstacle,
  onSelectBall,
  onMovePlayer,
  onMoveCone,
  onMoveObstacle,
  onMoveBall,
  className = '',
  aspectClassName = 'aspect-[3/4]',
}) => {
  const uid = useId().replace(/:/g, '');
  const svgRef = useRef<SVGSVGElement | null>(null);
  const draggingRef = useRef<
    | { kind: 'player'; id: string }
    | { kind: 'cone'; id: string }
    | { kind: 'obstacle'; id: string }
    | { kind: 'ball' }
    | null
  >(null);

  const toPitchCoords = (clientX: number, clientY: number): PitchPoint => {
    const svg = svgRef.current;
    if (!svg) return { x: 50, y: 50 };
    const rect = svg.getBoundingClientRect();
    // ViewBox is 0 0 100 133.33 -> normalize to 0..100 for both X and Y
    const x = Math.max(4, Math.min(96, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.max(4, Math.min(96, ((clientY - rect.top) / rect.height) * 100));
    return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
  };

  // Convert normalized 0..100 coordinates into SVG viewBox (100 x 133.33)
  const sx = (x: number) => x;
  const sy = (y: number) => (y / 100) * 133.33;

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!interactive || !draggingRef.current) return;
    const pt = toPitchCoords(e.clientX, e.clientY);
    const drag = draggingRef.current;
    if (drag.kind === 'player') onMovePlayer?.(drag.id, pt);
    else if (drag.kind === 'cone') onMoveCone?.(drag.id, pt);
    else if (drag.kind === 'obstacle') onMoveObstacle?.(drag.id, pt);
    else if (drag.kind === 'ball') onMoveBall?.(pt);
  };

  const handlePointerUp = () => {
    draggingRef.current = null;
  };

  const handleBackgroundClick = (e: React.PointerEvent<SVGRectElement>) => {
    if (!interactive || !onPitchClick) return;
    const pt = toPitchCoords(e.clientX, e.clientY);
    onPitchClick(pt);
  };

  const stripeCount = 10;
  const stripeH = 133.33 / stripeCount;

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-emerald-950/20 bg-[#25692d] select-none ${aspectClassName} ${className}`}
      data-testid="tactical-pitch-canvas"
    >
      <svg
        ref={svgRef}
        viewBox="0 0 100 133.33"
        className="h-full w-full touch-none block"
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <defs>
          <pattern
            id={`red-stripe-${uid}`}
            width="2.2"
            height="10"
            patternUnits="userSpaceOnUse"
          >
            <rect width="1.1" height="10" fill="#dc2626" />
            <rect x="1.1" width="1.1" height="10" fill="#ffffff" />
          </pattern>
          <pattern
            id={`blue-stripe-${uid}`}
            width="2.2"
            height="10"
            patternUnits="userSpaceOnUse"
          >
            <rect width="1.1" height="10" fill="#2563eb" />
            <rect x="1.1" width="1.1" height="10" fill="#ffffff" />
          </pattern>
          <pattern
            id={`net-${uid}`}
            width="1.6"
            height="1.6"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 1.6 0 L 0 0 0 1.6"
              fill="none"
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="0.25"
            />
          </pattern>
          <marker
            id={`arrow-pass-${uid}`}
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="3.5"
            markerHeight="3.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#fde047" />
          </marker>
          <marker
            id={`arrow-dribble-${uid}`}
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="3.5"
            markerHeight="3.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#38bdf8" />
          </marker>
          <marker
            id={`arrow-run-${uid}`}
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="3.5"
            markerHeight="3.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#ffffff" />
          </marker>
        </defs>

        {/* Striped grass turf */}
        {Array.from({ length: stripeCount }).map((_, idx) => (
          <rect
            key={idx}
            x={0}
            y={idx * stripeH}
            width={100}
            height={stripeH + 0.1}
            fill={idx % 2 === 0 ? '#2b7a34' : '#32883c'}
            onPointerDown={handleBackgroundClick}
          />
        ))}

        {/* Pitch boundary & markings depending on layout */}
        {drill.pitchLayout === 'full' && (
          <g stroke="rgba(255,255,255,0.85)" strokeWidth="0.55" fill="none" pointerEvents="none">
            <rect x="6" y="6" width="88" height="121.33" />
            <line x1="6" y1="66.66" x2="94" y2="66.66" />
            <circle cx="50" cy="66.66" r="11" />
            <circle cx="50" cy="66.66" r="0.75" fill="#ffffff" />
            {/* Top box */}
            <rect x="24" y="6" width="52" height="19" />
            <rect x="37" y="6" width="26" height="7" />
            <circle cx="50" cy="19.5" r="0.6" fill="#ffffff" />
            <path d="M 41 25 A 11 11 0 0 0 59 25" />
            {/* Bottom box */}
            <rect x="24" y="108.33" width="52" height="19" />
            <rect x="37" y="120.33" width="26" height="7" />
            <circle cx="50" cy="113.83" r="0.6" fill="#ffffff" />
            <path d="M 41 108.33 A 11 11 0 0 1 59 108.33" />
          </g>
        )}

        {drill.pitchLayout === 'half' && (
          <g stroke="rgba(255,255,255,0.85)" strokeWidth="0.55" fill="none" pointerEvents="none">
            <rect x="6" y="7" width="88" height="119" />
            {/* Top penalty area */}
            <rect x="22" y="7" width="56" height="26" />
            <rect x="36" y="7" width="28" height="9.5" />
            <circle cx="50" cy="24.5" r="0.65" fill="#ffffff" />
            <path d="M 39 33 A 12 12 0 0 0 61 33" />
            {/* Bottom center arc */}
            <path d="M 38 126 A 12 12 0 0 1 62 126" />
            <line x1="6" y1="126" x2="94" y2="126" />
          </g>
        )}

        {drill.pitchLayout === 'grid' && (
          <g stroke="rgba(255,255,255,0.6)" strokeWidth="0.45" fill="none" pointerEvents="none">
            <rect x="8" y="10" width="84" height="113.33" strokeDasharray="1.8 1.4" />
            <line x1="8" y1="66.66" x2="92" y2="66.66" strokeDasharray="1.6 1.6" stroke="rgba(255,255,255,0.4)" />
          </g>
        )}

        {/* Tactical Zones */}
        {drill.zones.map((z) => {
          const fillMap = {
            amber: 'rgba(250, 204, 21, 0.16)',
            emerald: 'rgba(52, 211, 153, 0.14)',
            crimson: 'rgba(248, 113, 113, 0.18)',
            sky: 'rgba(56, 189, 248, 0.18)',
          };
          const strokeMap = {
            amber: 'rgba(250, 204, 21, 0.75)',
            emerald: 'rgba(110, 231, 183, 0.7)',
            crimson: 'rgba(248, 113, 113, 0.8)',
            sky: 'rgba(125, 211, 252, 0.85)',
          };
          return (
            <g key={z.id} pointerEvents="none">
              <rect
                x={sx(z.x)}
                y={sy(z.y)}
                width={z.width}
                height={sy(z.height)}
                fill={fillMap[z.color]}
                stroke={strokeMap[z.color]}
                strokeWidth="0.45"
                rx="1"
              />
              {z.label && (
                <text
                  x={sx(z.x) + z.width / 2}
                  y={sy(z.y) + 4.2}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="2.7"
                  fontWeight="700"
                  opacity="0.92"
                >
                  {z.label}
                </text>
              )}
            </g>
          );
        })}

        {/* Goals */}
        {drill.goals.map((g) => {
          const gx = sx(g.x);
          const gy = sy(g.y);
          const w = g.width;
          if (g.orientation === 'top' || g.orientation === 'bottom') {
            const depth = g.size === 'full' ? 4.2 : 3.2;
            const rectY = g.orientation === 'top' ? gy - depth : gy;
            return (
              <g key={g.id} pointerEvents="none">
                <rect
                  x={gx - w / 2}
                  y={rectY}
                  width={w}
                  height={depth}
                  fill={`url(#net-${uid})`}
                  stroke="#ffffff"
                  strokeWidth="0.65"
                />
              </g>
            );
          }
          // Left/Right mini goal
          const depth = 3.5;
          const rectX = g.orientation === 'right' ? gx : gx - depth;
          return (
            <g key={g.id} pointerEvents="none">
              <rect
                x={rectX}
                y={gy - w / 2}
                width={depth}
                height={w}
                fill={`url(#net-${uid})`}
                stroke="#ffffff"
                strokeWidth="0.65"
              />
            </g>
          );
        })}

        {/* Cone Distance Measurements */}
        {showMeasurements &&
          drill.coneMeasurements.map((m) => {
            const c1 = drill.cones.find((c) => c.id === m.fromConeId);
            const c2 = drill.cones.find((c) => c.id === m.toConeId);
            if (!c1 || !c2) return null;
            const x1 = sx(c1.x);
            const y1 = sy(c1.y);
            const x2 = sx(c2.x);
            const y2 = sy(c2.y);
            const mx = (x1 + x2) / 2;
            const my = (y1 + y2) / 2;
            const label =
              m.label ||
              formatDistanceLabel(calculateConeDistanceMeters(c1, c2));
            return (
              <g key={m.id} pointerEvents="none">
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="rgba(255,255,255,0.85)"
                  strokeWidth="0.45"
                  strokeDasharray="1.4 1.2"
                />
                <rect
                  x={mx - 4.8}
                  y={my - 2.3}
                  width="9.6"
                  height="4.6"
                  rx="1"
                  fill="rgba(15, 23, 42, 0.82)"
                  stroke="rgba(255,255,255,0.3)"
                  strokeWidth="0.25"
                />
                <text
                  x={mx}
                  y={my + 1}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="2.5"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {label}
                </text>
              </g>
            );
          })}

        {/* Active Pass / Dribble / Run Arrows */}
        {showArrows &&
          activeArrows.map((arr) => {
            const markerId =
              arr.kind === 'pass'
                ? `url(#arrow-pass-${uid})`
                : arr.kind === 'dribble'
                  ? `url(#arrow-dribble-${uid})`
                  : `url(#arrow-run-${uid})`;
            const strokeColor =
              arr.kind === 'pass'
                ? '#fde047'
                : arr.kind === 'dribble'
                  ? '#38bdf8'
                  : '#ffffff';
            return (
              <line
                key={arr.id}
                x1={sx(arr.fromX)}
                y1={sy(arr.fromY)}
                x2={sx(arr.toX)}
                y2={sy(arr.toY)}
                stroke={strokeColor}
                strokeWidth="0.58"
                strokeDasharray={arr.kind === 'run' ? undefined : '1.5 1.2'}
                markerEnd={markerId}
                opacity="0.9"
                pointerEvents="none"
              />
            );
          })}

        {/* Cones (Konus) */}
        {drill.cones.map((cone) => {
          const cx = sx(cone.x);
          const cy = sy(cone.y);
          const { main, light } = getConeColor(cone.color);
          const isSelected =
            selectedItemId === cone.id || selectedConeForMeasure === cone.id;
          return (
            <g
              key={cone.id}
              transform={`translate(${cx}, ${cy})`}
              className={interactive ? 'cursor-grab active:cursor-grabbing' : ''}
              onPointerDown={(e) => {
                if (!interactive) return;
                e.stopPropagation();
                onSelectCone?.(cone.id);
                draggingRef.current = { kind: 'cone', id: cone.id };
              }}
            >
              {isSelected && (
                <circle r="3.1" fill="none" stroke="#ffffff" strokeWidth="0.5" strokeDasharray="1 0.8" />
              )}
              <circle cy="0.4" r="1.95" fill="rgba(0,0,0,0.28)" />
              <circle r="1.9" fill={main} stroke="rgba(0,0,0,0.35)" strokeWidth="0.3" />
              <circle r="0.85" fill={light} />
              <circle r="0.35" fill="#1e293b" opacity="0.45" />
            </g>
          );
        })}

        {/* Obstacles / Mannequins (Maneə) */}
        {drill.obstacles.map((obs) => {
          const ox = sx(obs.x);
          const oy = sy(obs.y);
          const fill = getObstacleColor(obs.color);
          const isSelected = selectedItemId === obs.id;
          return (
            <g
              key={obs.id}
              transform={`translate(${ox}, ${oy})`}
              className={interactive ? 'cursor-grab active:cursor-grabbing' : ''}
              onPointerDown={(e) => {
                if (!interactive) return;
                e.stopPropagation();
                onSelectObstacle?.(obs.id);
                draggingRef.current = { kind: 'obstacle', id: obs.id };
              }}
            >
              {isSelected && (
                <circle r="4.2" fill="none" stroke="#ffffff" strokeWidth="0.5" strokeDasharray="1 0.8" />
              )}
              {obs.type === 'mannequin' ? (
                <g>
                  {/* Base stand */}
                  <ellipse cx="0" cy="2.6" rx="2.2" ry="0.7" fill="rgba(15,23,42,0.75)" />
                  {/* Torso */}
                  <path
                    d="M -2.1 -1.2 Q 0 -1.9 2.1 -1.2 L 1.5 2.4 L -1.5 2.4 Z"
                    fill={fill}
                    stroke="#0f172a"
                    strokeWidth="0.35"
                  />
                  {/* Head */}
                  <circle cx="0" cy="-2.7" r="1.15" fill={fill} stroke="#0f172a" strokeWidth="0.35" />
                </g>
              ) : (
                <rect
                  x="-2.6"
                  y="-0.8"
                  width="5.2"
                  height="1.6"
                  rx="0.4"
                  fill={fill}
                  stroke="#0f172a"
                  strokeWidth="0.35"
                />
              )}
            </g>
          );
        })}

        {/* Players */}
        {drill.players.map((player: PlayerToken) => {
          const pos = playerPositions[player.id] ?? { x: player.x, y: player.y };
          const px = sx(pos.x);
          const py = sy(pos.y);
          const kit = getKitColors(player.style);
          const isSelected = selectedItemId === player.id;
          const fillValue =
            player.style === 'red-stripe'
              ? `url(#red-stripe-${uid})`
              : player.style === 'blue-stripe'
                ? `url(#blue-stripe-${uid})`
                : kit.bg;

          return (
            <g
              key={player.id}
              transform={`translate(${px}, ${py})`}
              className={interactive ? 'cursor-grab active:cursor-grabbing' : ''}
              onPointerDown={(e) => {
                if (!interactive) return;
                e.stopPropagation();
                onSelectPlayer?.(player.id);
                draggingRef.current = { kind: 'player', id: player.id };
              }}
            >
              {isSelected && (
                <circle r="4.4" fill="none" stroke="#fde047" strokeWidth="0.6" />
              )}
              <circle cy="0.55" r="3.2" fill="rgba(0,0,0,0.25)" />
              <circle
                r="3.2"
                fill={fillValue}
                stroke={kit.ring}
                strokeWidth="0.5"
              />
              {kit.stripe && (
                <circle r="2.1" fill="rgba(255,255,255,0.88)" />
              )}
              <text
                y="1.05"
                textAnchor="middle"
                fill={kit.stripe ? '#0f172a' : kit.text}
                fontSize={player.label.length > 2 ? '2.1' : '2.7'}
                fontWeight="800"
                fontFamily="Outfit, sans-serif"
              >
                {player.label}
              </text>
            </g>
          );
        })}

        {/* Soccer Ball */}
        <g
          transform={`translate(${sx(ballPosition.x)}, ${sy(ballPosition.y)})`}
          className={interactive ? 'cursor-grab active:cursor-grabbing' : ''}
          onPointerDown={(e) => {
            if (!interactive) return;
            e.stopPropagation();
            onSelectBall?.();
            draggingRef.current = { kind: 'ball' };
          }}
        >
          {selectedItemId === 'ball' && (
            <circle r="2.9" fill="none" stroke="#fde047" strokeWidth="0.55" />
          )}
          <circle cy="0.45" r="1.9" fill="rgba(0,0,0,0.28)" />
          <circle r="1.9" fill="#ffffff" stroke="#0f172a" strokeWidth="0.4" />
          <polygon points="0,-0.85 0.8,-0.2 0.5,0.75 -0.5,0.75 -0.8,-0.2" fill="#0f172a" />
        </g>
      </svg>
    </div>
  );
};
