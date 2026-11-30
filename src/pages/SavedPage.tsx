import React, { useMemo, useState } from 'react';
import {
  BookmarkMinus,
  CalendarPlus,
  Pencil,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import type { DrillAnimation, PageRoute, Team } from '../types/coaching';
import { interpolateDrillState } from '../utils/tacticalEngine';
import { TacticalPitchCanvas } from '../components/TacticalPitchCanvas';

interface SavedPageProps {
  customDrills: DrillAnimation[];
  bookmarkedBuiltInDrills: DrillAnimation[];
  teams: Team[];
  onOpenDrill: (drill: DrillAnimation) => void;
  onEditCustomDrill: (drill: DrillAnimation) => void;
  onDeleteCustomDrill: (drillId: string) => void;
  onRemoveBookmark: (drillId: string) => void;
  onNavigate: (page: PageRoute) => void;
}

export const SavedPage: React.FC<SavedPageProps> = ({
  customDrills,
  bookmarkedBuiltInDrills,
  teams,
  onOpenDrill,
  onEditCustomDrill,
  onDeleteCustomDrill,
  onRemoveBookmark,
  onNavigate,
}) => {
  const [filter, setFilter] = useState<'all' | 'custom' | 'bookmarked'>('all');

  const items = useMemo(() => {
    if (filter === 'custom') return customDrills;
    if (filter === 'bookmarked') return bookmarkedBuiltInDrills;
    return [...customDrills, ...bookmarkedBuiltInDrills];
  }, [filter, customDrills, bookmarkedBuiltInDrills]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Saxlanılmış Məşqlər
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Öz yazdığınız animasiyalı məşqlər və kitabxanadan yadda saxladığınız proqramlar.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('studio')}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          Yeni Məşq Yarat
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1 w-fit">
        {(
          [
            { id: 'all', label: `Hamısı (${customDrills.length + bookmarkedBuiltInDrills.length})` },
            { id: 'custom', label: `Öz Yaratdığım (${customDrills.length})` },
            { id: 'bookmarked', label: `Kitabxanadan (${bookmarkedBuiltInDrills.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              filter === tab.id
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-sm font-medium text-slate-700">
            Bu bölmədə hələ saxlanılmış məşq yoxdur.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Öz məşqinizi yarada və ya Məşqlər kitabxanasından istənilən animasiyanı yadda saxlaya bilərsiniz.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('studio')}
              className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              Məşq Yarat
            </button>
            <button
              type="button"
              onClick={() => onNavigate('drills')}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Məşqlərə Bax
            </button>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((drill) => {
            const previewFrame = interpolateDrillState(drill, 0.8);
            const assignedTeam = teams.find((t) => t.id === drill.teamId);
            return (
              <article
                key={drill.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white"
                data-testid="saved-drill-card"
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
                      {drill.isCustom ? 'Şəxsi məşq' : 'Kitabxana'} · {drill.category} ·{' '}
                      {drill.opponentMode === 'reqibli' ? 'Rəqibli' : 'Rəqibsiz'}
                    </span>
                    <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                      03:00
                    </span>
                  </div>

                  <h2 className="mt-1.5 text-base font-semibold text-slate-900">
                    {drill.title}
                  </h2>

                  {assignedTeam && (
                    <p className="mt-0.5 text-xs font-medium text-emerald-700">
                      Komanda: {assignedTeam.name}
                    </p>
                  )}

                  <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">
                    {drill.description}
                  </p>

                  <div className="mt-auto flex items-center gap-2 pt-4">
                    <button
                      type="button"
                      onClick={() => onOpenDrill(drill)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
                    >
                      <Play className="h-3.5 w-3.5" />
                      03:00 İzlə
                    </button>

                    {drill.isCustom && (
                      <button
                        type="button"
                        onClick={() => onEditCustomDrill(drill)}
                        aria-label={`${drill.title} redaktə et`}
                        className="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onOpenDrill(drill)}
                      aria-label={`${drill.title} təqvimə əlavə et`}
                      className="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    >
                      <CalendarPlus className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        drill.isCustom
                          ? onDeleteCustomDrill(drill.id)
                          : onRemoveBookmark(drill.id)
                      }
                      aria-label={`${drill.title} sil`}
                      className="rounded-xl border border-slate-200 p-2.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                    >
                      {drill.isCustom ? (
                        <Trash2 className="h-4 w-4" />
                      ) : (
                        <BookmarkMinus className="h-4 w-4" />
                      )}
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
