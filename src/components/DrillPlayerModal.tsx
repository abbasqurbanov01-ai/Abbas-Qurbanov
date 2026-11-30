import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  CalendarPlus,
  Pause,
  Play,
  RotateCcw,
  Ruler,
  X,
} from 'lucide-react';
import type { DrillAnimation, Team } from '../types/coaching';
import {
  DRILL_DURATION_SECONDS,
  formatClock,
  interpolateDrillState,
} from '../utils/tacticalEngine';
import { TacticalPitchCanvas } from './TacticalPitchCanvas';

interface DrillPlayerModalProps {
  drill: DrillAnimation;
  isBookmarked: boolean;
  teams: Team[];
  onToggleBookmark: (drillId: string) => void;
  onScheduleDrill: (drillId: string, teamId: string, date: string, time: string) => void;
  onClose: () => void;
}

export const DrillPlayerModal: React.FC<DrillPlayerModalProps> = ({
  drill,
  isBookmarked,
  teams,
  onToggleBookmark,
  onScheduleDrill,
  onClose,
}) => {
  const [elapsed, setElapsed] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<number>(1);
  const [showDistances, setShowDistances] = useState(true);
  const [showArrows, setShowArrows] = useState(true);
  const [scheduleTeamId, setScheduleTeamId] = useState(teams[0]?.id ?? '');
  const [scheduleDate, setScheduleDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [scheduleTime, setScheduleTime] = useState('17:00');
  const [scheduleFeedback, setScheduleFeedback] = useState('');

  const lastTickRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isPlaying) {
      lastTickRef.current = null;
      return;
    }
    let rafId = 0;
    const step = (now: number) => {
      if (lastTickRef.current !== null) {
        const dt = (now - lastTickRef.current) / 1000;
        setElapsed((prev) => {
          const next = prev + dt * speed;
          if (next >= DRILL_DURATION_SECONDS) {
            setIsPlaying(false);
            return DRILL_DURATION_SECONDS;
          }
          return next;
        });
      }
      lastTickRef.current = now;
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, speed]);

  const frame = interpolateDrillState(drill, elapsed);

  const handleSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduleTeamId || !scheduleDate) return;
    onScheduleDrill(drill.id, scheduleTeamId, scheduleDate, scheduleTime);
    setScheduleFeedback('Təqvimə əlavə edildi');
    setTimeout(() => setScheduleFeedback(''), 2500);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={drill.title}
    >
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>{drill.category}</span>
              <span aria-hidden="true">·</span>
              <span>{drill.opponentMode === 'reqibli' ? 'Rəqibli' : 'Rəqibsiz'}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums font-medium text-emerald-700">
                03:00 animasiya
              </span>
            </div>
            <h2 className="truncate text-xl font-semibold text-slate-900">
              {drill.title}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleBookmark(drill.id)}
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                isBookmarked
                  ? 'border-emerald-700 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Bookmark className="h-4 w-4" />
              {isBookmarked ? 'Yadda saxlanıb' : 'Yadda saxla'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Bağla"
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="grid flex-1 gap-6 overflow-y-auto p-6 lg:grid-cols-12">
          {/* Pitch Stage */}
          <div className="flex flex-col gap-3 lg:col-span-7">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span className="font-medium text-slate-900">
                Faza {frame.activeKeyframeIndex + 1}/{drill.keyframes.length}:{' '}
                {frame.activeKeyframeTitle}
              </span>
              <span className="font-mono tabular-nums font-semibold text-slate-900" data-testid="modal-clock">
                {formatClock(elapsed)} / 03:00
              </span>
            </div>

            <TacticalPitchCanvas
              drill={drill}
              playerPositions={frame.players}
              ballPosition={frame.ball}
              activeArrows={frame.arrows}
              showMeasurements={showDistances}
              showArrows={showArrows}
              aspectClassName="aspect-[4/4.6] max-h-[470px] w-full mx-auto"
            />

            {/* Transport & Scrubber */}
            <div className="flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <input
                type="range"
                min={0}
                max={DRILL_DURATION_SECONDS}
                step={0.2}
                value={elapsed}
                aria-label="Məşq vaxtı"
                onChange={(e) => setElapsed(Number(e.target.value))}
                className="w-full accent-emerald-700 cursor-pointer"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (elapsed >= DRILL_DURATION_SECONDS) setElapsed(0);
                      setIsPlaying((p) => !p);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
                  >
                    {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    {isPlaying ? 'Dayandır' : 'Başlat'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setElapsed(0);
                      setIsPlaying(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Sıfırla
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowDistances((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      showDistances
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    <Ruler className="h-3.5 w-3.5" />
                    Məsafələr
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowArrows((v) => !v)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      showArrows
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    Pas oxları
                  </button>
                  <div className="flex items-center rounded-md border border-slate-200 bg-white p-0.5">
                    {[0.5, 1, 1.5, 2].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSpeed(s)}
                        className={`rounded px-2 py-0.5 text-xs font-mono tabular-nums ${
                          speed === s
                            ? 'bg-slate-900 text-white font-semibold'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {s}x
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Coaching Instructions & Schedule */}
          <div className="flex flex-col gap-5 lg:col-span-5">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Məşqin Təsviri</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                {drill.description}
              </p>
            </div>

            {drill.coachingPoints.length > 0 && (
              <div className="border-t border-slate-200 pt-4">
                <h3 className="text-sm font-semibold text-slate-900">
                  Məşqçi Təlimatları
                </h3>
                <ul className="mt-2 space-y-2 text-sm text-slate-700">
                  {drill.coachingPoints.map((pt, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span className="mt-0.5 font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                        0{i + 1}
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {drill.coneMeasurements.length > 0 && (
              <div className="border-t border-slate-200 pt-4">
                <h3 className="text-sm font-semibold text-slate-900">
                  Konus Məsafələri
                </h3>
                <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-600 font-mono tabular-nums">
                  {drill.coneMeasurements.map((m, idx) => (
                    <span key={m.id}>
                      Konus {idx + 1}: <strong className="text-slate-900">{m.label ?? '—'}</strong>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <form
              onSubmit={handleSchedule}
              className="mt-auto rounded-xl border border-slate-200 bg-slate-50 p-4"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <CalendarPlus className="h-4 w-4 text-emerald-700" />
                Təqvimə Məşq Planla
              </div>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600">
                    Komanda
                  </label>
                  <select
                    value={scheduleTeamId}
                    onChange={(e) => setScheduleTeamId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    Tarix
                  </label>
                  <input
                    type="date"
                    value={scheduleDate}
                    onChange={(e) => setScheduleDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    Saat
                  </label>
                  <input
                    type="time"
                    value={scheduleTime}
                    onChange={(e) => setScheduleTime(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 font-mono"
                  />
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <button
                  type="submit"
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
                >
                  Təqvimə əlavə et
                </button>
                {scheduleFeedback && (
                  <span className="text-xs font-semibold text-emerald-700">
                    {scheduleFeedback}
                  </span>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
