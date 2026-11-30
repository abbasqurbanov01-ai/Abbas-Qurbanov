import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookmarkCheck,
  CalendarDays,
  Layers,
  Pause,
  Play,
  Plus,
  Users,
} from 'lucide-react';
import type { CalendarEntry, DrillAnimation, PageRoute, Team } from '../types/coaching';
import { formatClock, interpolateDrillState } from '../utils/tacticalEngine';
import { TacticalPitchCanvas } from '../components/TacticalPitchCanvas';

interface HomePageProps {
  teamsCount: number;
  athletesCount: number;
  totalDrillsCount: number;
  savedCount: number;
  upcomingEntries: CalendarEntry[];
  teams: Team[];
  allDrills: DrillAnimation[];
  featuredDrill: DrillAnimation;
  onNavigate: (page: PageRoute) => void;
  onOpenDrill: (drill: DrillAnimation) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  teamsCount,
  athletesCount,
  totalDrillsCount,
  savedCount,
  upcomingEntries,
  teams,
  allDrills,
  featuredDrill,
  onNavigate,
  onOpenDrill,
}) => {
  const [previewTime, setPreviewTime] = useState(0);
  const [previewPlaying, setPreviewPlaying] = useState(true);
  const lastRef = useRef<number | null>(null);

  useEffect(() => {
    if (!previewPlaying) {
      lastRef.current = null;
      return;
    }
    let raf = 0;
    const tick = (now: number) => {
      if (lastRef.current !== null) {
        const dt = (now - lastRef.current) / 1000;
        setPreviewTime((t) => (t + dt >= 180 ? 0 : t + dt));
      }
      lastRef.current = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [previewPlaying]);

  const frame = interpolateDrillState(featuredDrill, previewTime);

  const pagesOverview: Array<{
    page: PageRoute;
    title: string;
    description: string;
    action: string;
    icon: React.ReactNode;
  }> = [
    {
      page: 'teams',
      title: 'Komandalar və İdmançılar',
      description:
        'Komandalar yaradın, oyunçulara şəkil, forma nömrəsi, boy (sm) və çəki (kq) əlavə edin.',
      action: 'Komandalara keç',
      icon: <Users className="h-5 w-5 text-emerald-700" />,
    },
    {
      page: 'drills',
      title: '3 Dəqiqəlik Məşq Kitabxanası',
      description:
        'Rəqibli və rəqibsiz paslaşma, driplinq, konus məsafələri, maneəli hücum və müdafiə animasiyaları.',
      action: 'Məşqləri izlə',
      icon: <Layers className="h-5 w-5 text-emerald-700" />,
    },
    {
      page: 'studio',
      title: 'Animasiya Redaktoru',
      description:
        'Meydançada oyunçu, konus, məsafə və maneə yerləşdirin, öz məşqinizi yazın və animasiya yaradın.',
      action: 'Studiyanı aç',
      icon: <Plus className="h-5 w-5 text-emerald-700" />,
    },
    {
      page: 'saved',
      title: 'Saxlanılmış Məşqlər',
      description:
        'Öz yazdığınız və yadda saxladığınız bütün məşq planlarına istənilən vaxt yenidən baxın.',
      action: 'Arxivə bax',
      icon: <BookmarkCheck className="h-5 w-5 text-emerald-700" />,
    },
    {
      page: 'calendar',
      title: 'Məşq Təqvimi',
      description:
        'Həftəlik və aylıq məşq günlərini planlayın, komandaya məşqləri təyin edin.',
      action: 'Təqvimi aç',
      icon: <CalendarDays className="h-5 w-5 text-emerald-700" />,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Hero Split */}
      <section className="grid items-stretch gap-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-7 lg:col-span-7">
          <div className="space-y-4">
            <p className="text-xs font-semibold tracking-wide text-emerald-700">
              Məşqçi Taktika və İdarəetmə Platforması
            </p>
            <h1 className="max-w-xl text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
              3 dəqiqəlik animasiyalı futbol məşqləri və komanda planlaması
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-slate-600">
              Komandalarınızı və idmançı göstəricilərini idarə edin, konus
              məsafələri və maneələrlə zəngin rəqibli və rəqibsiz məşqləri
              izləyin, öz taktiki animasiyalarınızı yaradıb təqvimdə planlayın.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('studio')}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              Yeni Animasiyalı Məşq Yarat
            </button>
            <button
              type="button"
              onClick={() => onNavigate('drills')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              Məşq Kitabxanasına Bax
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Live Featured 3-Min Tactical Board Preview */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs text-slate-500">
                Canlı Taktiki Lövhə · {featuredDrill.category}
              </p>
              <h2 className="truncate text-base font-semibold text-slate-900">
                {featuredDrill.title}
              </h2>
            </div>
            <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums shrink-0">
              {formatClock(previewTime)} / 03:00
            </span>
          </div>

          <TacticalPitchCanvas
            drill={featuredDrill}
            playerPositions={frame.players}
            ballPosition={frame.ball}
            activeArrows={frame.arrows}
            aspectClassName="aspect-[4/3.6] w-full"
          />

          <div className="mt-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setPreviewPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap"
            >
              {previewPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5" /> Dayandır
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" /> Davam et
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onOpenDrill(featuredDrill)}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
            >
              Tam ekranda izlə →
            </button>
          </div>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigate('teams')}
          className="rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-emerald-600/50"
        >
          <p className="text-xs font-medium text-slate-500">Komandalar</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {teamsCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">Heyət və formalar</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('teams')}
          className="rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-emerald-600/50"
        >
          <p className="text-xs font-medium text-slate-500">İdmançılar</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {athletesCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">Şəkil, boy və çəki</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('drills')}
          className="rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-emerald-600/50"
        >
          <p className="text-xs font-medium text-slate-500">Animasiyalı Məşqlər</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {totalDrillsCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">Hər biri 03:00 dəqiqə</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('saved')}
          className="rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-emerald-600/50"
        >
          <p className="text-xs font-medium text-slate-500">Saxlanılmış Məşqlər</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {savedCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">Şəxsi məşq arxivi</p>
        </button>
      </section>

      {/* Dedicated Pages Directory + Upcoming Calendar */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">
              Proqram Bölmələri
            </h2>
            <span className="text-xs text-slate-500">Hər bölmə ayrı səhifədə</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {pagesOverview.map((item) => (
              <div
                key={item.page}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    {item.icon}
                    <h3 className="text-base font-semibold text-slate-900">
                      {item.title}
                    </h3>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(item.page)}
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap self-start"
                >
                  {item.action}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Schedule Preview */}
        <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 lg:col-span-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">
              Yaxın Məşq Təqvimi
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
            >
              Bütün təqvim
            </button>
          </div>

          {upcomingEntries.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
              <p className="text-sm text-slate-500">Hələ planlanmış məşq yoxdur.</p>
              <button
                type="button"
                onClick={() => onNavigate('calendar')}
                className="mt-3 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Təqvimdə məşq planla
              </button>
            </div>
          ) : (
            <div className="mt-3 divide-y divide-slate-100">
              {upcomingEntries.slice(0, 4).map((entry) => {
                const drill = allDrills.find((d) => d.id === entry.drillId);
                const team = teams.find((t) => t.id === entry.teamId);
                return (
                  <div key={entry.id} className="py-3">
                    <div className="flex items-center justify-between text-xs text-slate-500 font-mono tabular-nums">
                      <span>
                        {entry.date} · {entry.time}
                      </span>
                      <span>{entry.completed ? 'Tamamlandı' : 'Planlı'}</span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-slate-900">
                      {drill?.title ?? 'Məşq'}
                    </p>
                    <p className="text-xs text-slate-600">
                      {team?.name ?? 'Komanda'}
                    </p>
                    {drill && (
                      <button
                        type="button"
                        onClick={() => onOpenDrill(drill)}
                        className="mt-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                      >
                        03:00 Animasiyanı başlat →
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
