import React, { useMemo, useState } from 'react';
import {
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Play,
  Trash2,
} from 'lucide-react';
import type { CalendarEntry, DrillAnimation, Team } from '../types/coaching';

interface CalendarPageProps {
  entries: CalendarEntry[];
  allDrills: DrillAnimation[];
  teams: Team[];
  onAddEntry: (entry: Omit<CalendarEntry, 'id'>) => void;
  onToggleCompleted: (entryId: string) => void;
  onDeleteEntry: (entryId: string) => void;
  onOpenDrill: (drill: DrillAnimation) => void;
}

const MONTH_NAMES = [
  'Yanvar',
  'Fevral',
  'Mart',
  'Aprel',
  'May',
  'İyun',
  'İyul',
  'Avqust',
  'Sentyabr',
  'Oktyabr',
  'Noyabr',
  'Dekabr',
];

const WEEKDAYS = ['B.e', 'Ç.a', 'Ç', 'C.a', 'C', 'Ş', 'B'];

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const CalendarPage: React.FC<CalendarPageProps> = ({
  entries,
  allDrills,
  teams,
  onAddEntry,
  onToggleCompleted,
  onDeleteEntry,
  onOpenDrill,
}) => {
  const todayIso = useMemo(() => toIsoDate(new Date()), []);
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [viewYear, setViewYear] = useState<number>(() => new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(() => new Date().getMonth());

  // Add session form state
  const [drillId, setDrillId] = useState<string>(allDrills[0]?.id ?? '');
  const [teamId, setTeamId] = useState<string>(teams[0]?.id ?? '');
  const [time, setTime] = useState<string>('17:00');
  const [notes, setNotes] = useState<string>('');

  const calendarDays = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
    // Convert JS Sunday=0..Saturday=6 into Monday=0..Sunday=6
    const startOffset = (firstDay.getDay() + 6) % 7;
    const cells: Array<{ dateIso: string; dayNumber: number } | null> = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push(null);
    }
    for (let d = 1; d <= totalDays; d++) {
      const dateIso = toIsoDate(new Date(viewYear, viewMonth, d));
      cells.push({ dateIso, dayNumber: d });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const entriesByDate = useMemo(() => {
    const map: Record<string, CalendarEntry[]> = {};
    for (const entry of entries) {
      if (!map[entry.date]) map[entry.date] = [];
      map[entry.date].push(entry);
    }
    for (const dateKey of Object.keys(map)) {
      map[dateKey].sort((a, b) => a.time.localeCompare(b.time));
    }
    return map;
  }, [entries]);

  const selectedEntries = entriesByDate[selectedDate] ?? [];

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!drillId || !teamId || !selectedDate) return;
    onAddEntry({
      date: selectedDate,
      time: time || '17:00',
      drillId,
      teamId,
      notes: notes.trim(),
      completed: false,
    });
    setNotes('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Məşq Təqvimi</h1>
        <p className="mt-1 text-sm text-slate-600">
          Komandalarınız üçün məşq günlərini planlayın, qeydlər yazın və birbaşa təqvimdən 3 dəqiqəlik animasiyanı işə salın.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Monthly Calendar Grid */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="text-lg font-semibold text-slate-900">
              {MONTH_NAMES[viewMonth]} {viewYear}
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setViewYear(now.getFullYear());
                  setViewMonth(now.getMonth());
                  setSelectedDate(todayIso);
                }}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Bu gün
              </button>
              <button
                type="button"
                onClick={prevMonth}
                aria-label="Əvvəlki ay"
                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={nextMonth}
                aria-label="Növbəti ay"
                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-xs font-semibold text-slate-500">
            {WEEKDAYS.map((day) => (
              <div key={day} className="py-1.5">
                {day}
              </div>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1.5">
            {calendarDays.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty-${idx}`} className="h-16 rounded-xl bg-slate-50/50" />;
              }
              const dayItems = entriesByDate[cell.dateIso] ?? [];
              const isSelected = selectedDate === cell.dateIso;
              const isToday = todayIso === cell.dateIso;
              return (
                <button
                  key={cell.dateIso}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateIso)}
                  className={`flex h-16 flex-col items-start justify-between rounded-xl border p-2 text-left transition-colors ${
                    isSelected
                      ? 'border-emerald-700 bg-emerald-50/70'
                      : isToday
                        ? 'border-slate-400 bg-white'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`font-mono text-xs font-semibold tabular-nums ${
                      isSelected
                        ? 'text-emerald-800'
                        : isToday
                          ? 'text-slate-900 underline'
                          : 'text-slate-700'
                    }`}
                  >
                    {cell.dayNumber}
                  </span>
                  {dayItems.length > 0 && (
                    <span className="font-mono text-[11px] font-semibold text-emerald-700 tabular-nums">
                      {dayItems.length} məşq
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Side: Day Detail & Schedule Form */}
        <div className="space-y-5 lg:col-span-5">
          {/* Selected Date Sessions */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-semibold text-slate-900 font-mono tabular-nums">
                {selectedDate} · Məşqlər
              </h2>
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                {selectedEntries.length} plan
              </span>
            </div>

            {selectedEntries.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                Bu gün üçün planlanmış məşq yoxdur.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-slate-100">
                {selectedEntries.map((entry) => {
                  const drill = allDrills.find((d) => d.id === entry.drillId);
                  const team = teams.find((t) => t.id === entry.teamId);
                  return (
                    <div key={entry.id} className="py-3.5" data-testid="calendar-entry-item">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs text-slate-500 font-mono tabular-nums">
                            {entry.time} · {team?.name ?? 'Komanda'}
                          </p>
                          <h3
                            className={`mt-0.5 text-sm font-semibold ${
                              entry.completed
                                ? 'text-slate-400 line-through'
                                : 'text-slate-900'
                            }`}
                          >
                            {drill?.title ?? 'Məşq'}
                          </h3>
                          {entry.notes && (
                            <p className="mt-1 text-xs text-slate-600">{entry.notes}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onToggleCompleted(entry.id)}
                            aria-label="Tamamlandı işarələ"
                            className={`rounded-lg p-1.5 ${
                              entry.completed
                                ? 'text-emerald-700 hover:bg-emerald-50'
                                : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                            }`}
                          >
                            {entry.completed ? (
                              <CheckCircle2 className="h-4 w-4" />
                            ) : (
                              <Circle className="h-4 w-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteEntry(entry.id)}
                            aria-label="Məşq planını sil"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {drill && (
                        <button
                          type="button"
                          onClick={() => onOpenDrill(drill)}
                          className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                        >
                          <Play className="h-3.5 w-3.5" />
                          03:00 Animasiyanı Başlat
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Schedule New Entry Form */}
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-slate-200 bg-white p-5"
          >
            <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <CalendarPlus className="h-4 w-4 text-emerald-700" />
              Seçili Günə Məşq Planla
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label htmlFor="cal-drill" className="block text-xs font-medium text-slate-600">
                  Məşq (03:00 animasiya)
                </label>
                <select
                  id="cal-drill"
                  value={drillId}
                  onChange={(e) => setDrillId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  {allDrills.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title} ({d.category})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cal-team" className="block text-xs font-medium text-slate-600">
                    Komanda
                  </label>
                  <select
                    id="cal-team"
                    value={teamId}
                    onChange={(e) => setTeamId(e.target.value)}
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
                  <label htmlFor="cal-time" className="block text-xs font-medium text-slate-600">
                    Saat
                  </label>
                  <input
                    id="cal-time"
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="cal-notes" className="block text-xs font-medium text-slate-600">
                  Məşqçi Qeydi
                </label>
                <textarea
                  id="cal-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Məs: Konuslar 10 m aralıqda qurulsun..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
            </div>

            <button
              type="submit"
              className="mt-4 w-full rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              Təqvimə Əlavə Et
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
