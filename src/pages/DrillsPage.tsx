import React, { useMemo, useState } from 'react';
import { Bookmark, Play, Search } from 'lucide-react';
import type { DrillAnimation, DrillCategory, OpponentMode } from '../types/coaching';
import { filterDrills, interpolateDrillState } from '../utils/tacticalEngine';
import { TacticalPitchCanvas } from '../components/TacticalPitchCanvas';

interface DrillsPageProps {
  drills: DrillAnimation[];
  bookmarkedIds: string[];
  onToggleBookmark: (drillId: string) => void;
  onOpenDrill: (drill: DrillAnimation) => void;
}

const CATEGORIES: Array<DrillCategory | 'Hamısı'> = [
  'Hamısı',
  'Paslaşma',
  'Driplinq',
  'Hücum',
  'Maneəli',
  'Müdafiə',
];

export const DrillsPage: React.FC<DrillsPageProps> = ({
  drills,
  bookmarkedIds,
  onToggleBookmark,
  onOpenDrill,
}) => {
  const [category, setCategory] = useState<DrillCategory | 'Hamısı'>('Hamısı');
  const [opponentMode, setOpponentMode] = useState<OpponentMode | 'hamisi'>('hamisi');
  const [query, setQuery] = useState('');

  const filtered = useMemo(
    () => filterDrills(drills, { category, opponentMode, query }),
    [drills, category, opponentMode, query]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          3 Dəqiqəlik Məşq Animasiyaları
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Rəqibli və rəqibsiz paslaşma, driplinq, konus məsafəli, maneəli hücum və müdafiə məşqləri.
        </p>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Category Segmented Buttons */}
          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  category === cat
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Opponent Mode Filter */}
          <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
            {(
              [
                { value: 'hamisi', label: 'Hamısı' },
                { value: 'reqibli', label: 'Rəqibli' },
                { value: 'reqibsiz', label: 'Rəqibsiz' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setOpponentMode(opt.value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  opponentMode === opt.value
                    ? 'bg-emerald-700 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Məşq adı və ya xüsusiyyəti üzrə axtar (məs: almaz, maneə, 9v9, driplinq)..."
            aria-label="Məşq axtar"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-4 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-sm font-medium text-slate-700">
            Seçilmiş filtrə uyğun məşq tapılmadı.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory('Hamısı');
              setOpponentMode('hamisi');
              setQuery('');
            }}
            className="mt-3 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Filtrləri sıfırla
          </button>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((drill) => {
            const previewFrame = interpolateDrillState(drill, 0.8);
            const saved = bookmarkedIds.includes(drill.id);
            return (
              <article
                key={drill.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white"
                data-testid="drill-card"
              >
                <div className="p-3 pb-0">
                  <TacticalPitchCanvas
                    drill={drill}
                    playerPositions={previewFrame.players}
                    ballPosition={previewFrame.ball}
                    activeArrows={previewFrame.arrows}
                    aspectClassName="aspect-[4/3.6] w-full"
                  />
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                      {drill.category} ·{' '}
                      {drill.opponentMode === 'reqibli' ? 'Rəqibli' : 'Rəqibsiz'}
                    </span>
                    <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                      03:00
                    </span>
                  </div>

                  <h2 className="mt-1.5 text-base font-semibold text-slate-900">
                    {drill.title}
                  </h2>
                  <p className="mt-1 line-clamp-2 text-sm text-slate-600">
                    {drill.description}
                  </p>

                  {drill.coneMeasurements.length > 0 && (
                    <p className="mt-2.5 text-xs font-mono text-slate-500 tabular-nums">
                      Konus məsafəsi:{' '}
                      {drill.coneMeasurements
                        .map((m) => m.label)
                        .filter(Boolean)
                        .slice(0, 3)
                        .join(' · ')}
                    </p>
                  )}

                  <div className="mt-4 flex items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => onOpenDrill(drill)}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
                    >
                      <Play className="h-3.5 w-3.5" />
                      03:00 Animasiyanı İzlə
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(drill.id)}
                      aria-label={`${drill.title} yadda saxla`}
                      className={`rounded-xl border p-2.5 transition-colors ${
                        saved
                          ? 'border-emerald-700 bg-emerald-50 text-emerald-700'
                          : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                      }`}
                    >
                      <Bookmark className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
