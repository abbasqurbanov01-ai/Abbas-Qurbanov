import { useEffect, useMemo, useState } from 'react';
import { Menu, Plus, X } from 'lucide-react';
import { BUILT_IN_DRILLS } from './data/seedData';
import type {
  AppState,
  Athlete,
  CalendarEntry,
  DrillAnimation,
  PageRoute,
  Team,
} from './types/coaching';
import { loadAppState, saveAppState } from './utils/storage';
import { DrillPlayerModal } from './components/DrillPlayerModal';
import { HomePage } from './pages/HomePage';
import { TeamsPage } from './pages/TeamsPage';
import { DrillsPage } from './pages/DrillsPage';
import { StudioPage } from './pages/StudioPage';
import { SavedPage } from './pages/SavedPage';
import { CalendarPage } from './pages/CalendarPage';

const HASH_TO_ROUTE: Record<string, PageRoute> = {
  '#/': 'home',
  '#/teams': 'teams',
  '#/drills': 'drills',
  '#/studio': 'studio',
  '#/saved': 'saved',
  '#/calendar': 'calendar',
};

const ROUTE_TO_HASH: Record<PageRoute, string> = {
  home: '#/',
  teams: '#/teams',
  drills: '#/drills',
  studio: '#/studio',
  saved: '#/saved',
  calendar: '#/calendar',
};

function readRouteFromHash(): PageRoute {
  const hash = window.location.hash || '#/';
  return HASH_TO_ROUTE[hash] ?? 'home';
}

const NAV_ITEMS: Array<{ route: PageRoute; label: string }> = [
  { route: 'home', label: 'Ana Səhifə' },
  { route: 'teams', label: 'Komandalar' },
  { route: 'drills', label: 'Məşqlər' },
  { route: 'saved', label: 'Saxlanılanlar' },
  { route: 'calendar', label: 'Təqvim' },
];

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [page, setPage] = useState<PageRoute>(() => readRouteFromHash());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeModalDrill, setActiveModalDrill] = useState<DrillAnimation | null>(null);
  const [editingCustomDrill, setEditingCustomDrill] = useState<DrillAnimation | null>(null);

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  useEffect(() => {
    const onHashChange = () => {
      setPage(readRouteFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (target: PageRoute) => {
    setPage(target);
    setMobileMenuOpen(false);
    const nextHash = ROUTE_TO_HASH[target];
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const allDrills = useMemo(
    () => [...state.customDrills, ...BUILT_IN_DRILLS],
    [state.customDrills]
  );

  const bookmarkedBuiltInDrills = useMemo(
    () => BUILT_IN_DRILLS.filter((d) => state.bookmarkedDrillIds.includes(d.id)),
    [state.bookmarkedDrillIds]
  );

  const upcomingEntries = useMemo(() => {
    return [...state.calendarEntries].sort((a, b) =>
      `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
    );
  }, [state.calendarEntries]);

  // Team & Athlete Handlers
  const handleAddTeam = (teamInput: Omit<Team, 'id' | 'createdAt'>): string => {
    const id = `team-${Date.now()}`;
    const newTeam: Team = {
      ...teamInput,
      id,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setState((prev) => ({ ...prev, teams: [...prev.teams, newTeam] }));
    return id;
  };

  const handleDeleteTeam = (teamId: string) => {
    setState((prev) => ({
      ...prev,
      teams: prev.teams.filter((t) => t.id !== teamId),
      athletes: prev.athletes.filter((a) => a.teamId !== teamId),
    }));
  };

  const handleAddAthlete = (athleteInput: Omit<Athlete, 'id'>) => {
    const newAthlete: Athlete = { ...athleteInput, id: `ath-${Date.now()}` };
    setState((prev) => ({ ...prev, athletes: [...prev.athletes, newAthlete] }));
  };

  const handleUpdateAthlete = (updated: Athlete) => {
    setState((prev) => ({
      ...prev,
      athletes: prev.athletes.map((a) => (a.id === updated.id ? updated : a)),
    }));
  };

  const handleDeleteAthlete = (athleteId: string) => {
    setState((prev) => ({
      ...prev,
      athletes: prev.athletes.filter((a) => a.id !== athleteId),
    }));
  };

  // Drills & Bookmarks Handlers
  const handleToggleBookmark = (drillId: string) => {
    setState((prev) => {
      const exists = prev.bookmarkedDrillIds.includes(drillId);
      return {
        ...prev,
        bookmarkedDrillIds: exists
          ? prev.bookmarkedDrillIds.filter((id) => id !== drillId)
          : [...prev.bookmarkedDrillIds, drillId],
      };
    });
  };

  const handleSaveCustomDrill = (drill: DrillAnimation) => {
    setState((prev) => {
      const exists = prev.customDrills.some((d) => d.id === drill.id);
      return {
        ...prev,
        customDrills: exists
          ? prev.customDrills.map((d) => (d.id === drill.id ? drill : d))
          : [drill, ...prev.customDrills],
      };
    });
    setEditingCustomDrill(drill);
  };

  const handleDeleteCustomDrill = (drillId: string) => {
    setState((prev) => ({
      ...prev,
      customDrills: prev.customDrills.filter((d) => d.id !== drillId),
      calendarEntries: prev.calendarEntries.filter((e) => e.drillId !== drillId),
    }));
  };

  // Calendar Handlers
  const handleScheduleDrill = (
    drillId: string,
    teamId: string,
    date: string,
    time: string
  ) => {
    const newEntry: CalendarEntry = {
      id: `cal-${Date.now()}`,
      drillId,
      teamId,
      date,
      time,
      notes: '',
      completed: false,
    };
    setState((prev) => ({
      ...prev,
      calendarEntries: [...prev.calendarEntries, newEntry],
    }));
  };

  const handleAddCalendarEntry = (entry: Omit<CalendarEntry, 'id'>) => {
    setState((prev) => ({
      ...prev,
      calendarEntries: [
        ...prev.calendarEntries,
        { ...entry, id: `cal-${Date.now()}` },
      ],
    }));
  };

  const handleToggleCalendarCompleted = (entryId: string) => {
    setState((prev) => ({
      ...prev,
      calendarEntries: prev.calendarEntries.map((e) =>
        e.id === entryId ? { ...e, completed: !e.completed } : e
      ),
    }));
  };

  const handleDeleteCalendarEntry = (entryId: string) => {
    setState((prev) => ({
      ...prev,
      calendarEntries: prev.calendarEntries.filter((e) => e.id !== entryId),
    }));
  };

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-slate-900 flex flex-col">
      {/* 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-700 text-xs font-extrabold text-white font-display">
              TM
            </span>
            <span className="text-lg font-bold tracking-tight text-slate-900 font-display">
              TaktikMəşq
            </span>
          </button>

          {/* Zone 2: Single-line Navigation Links */}
          <nav
            aria-label="Əsas naviqasiya"
            className="hidden md:flex items-center gap-1"
          >
            {NAV_ITEMS.map((item) => {
              const active = page === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => navigate(item.route)}
                  className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-emerald-50 text-emerald-800 font-semibold'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary CTA + Mobile Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setEditingCustomDrill(null);
                navigate('studio');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-emerald-800 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              Məşq Yarat
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-label="Menyunu aç"
              className="rounded-lg border border-slate-200 p-2 text-slate-700 md:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
            <div className="grid grid-cols-2 gap-2">
              {NAV_ITEMS.map((item) => {
                const active = page === item.route;
                return (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => navigate(item.route)}
                    className={`rounded-lg px-3 py-2 text-left text-sm font-medium whitespace-nowrap ${
                      active
                        ? 'bg-emerald-50 text-emerald-800 font-semibold'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* Main Page Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {page === 'home' && (
          <HomePage
            teamsCount={state.teams.length}
            athletesCount={state.athletes.length}
            totalDrillsCount={allDrills.length}
            savedCount={state.customDrills.length + bookmarkedBuiltInDrills.length}
            upcomingEntries={upcomingEntries}
            teams={state.teams}
            allDrills={allDrills}
            featuredDrill={BUILT_IN_DRILLS[1] ?? BUILT_IN_DRILLS[0]}
            onNavigate={navigate}
            onOpenDrill={(drill) => setActiveModalDrill(drill)}
          />
        )}

        {page === 'teams' && (
          <TeamsPage
            teams={state.teams}
            athletes={state.athletes}
            onAddTeam={handleAddTeam}
            onDeleteTeam={handleDeleteTeam}
            onAddAthlete={handleAddAthlete}
            onUpdateAthlete={handleUpdateAthlete}
            onDeleteAthlete={handleDeleteAthlete}
          />
        )}

        {page === 'drills' && (
          <DrillsPage
            drills={allDrills}
            bookmarkedIds={state.bookmarkedDrillIds}
            onToggleBookmark={handleToggleBookmark}
            onOpenDrill={(drill) => setActiveModalDrill(drill)}
          />
        )}

        {page === 'studio' && (
          <StudioPage
            key={editingCustomDrill?.id ?? 'new-studio'}
            teams={state.teams}
            editingDrill={editingCustomDrill}
            onSaveDrill={handleSaveCustomDrill}
            onCancelEdit={() => setEditingCustomDrill(null)}
            onNavigateSaved={() => navigate('saved')}
          />
        )}

        {page === 'saved' && (
          <SavedPage
            customDrills={state.customDrills}
            bookmarkedBuiltInDrills={bookmarkedBuiltInDrills}
            teams={state.teams}
            onOpenDrill={(drill) => setActiveModalDrill(drill)}
            onEditCustomDrill={(drill) => {
              setEditingCustomDrill(drill);
              navigate('studio');
            }}
            onDeleteCustomDrill={handleDeleteCustomDrill}
            onRemoveBookmark={handleToggleBookmark}
            onNavigate={navigate}
          />
        )}

        {page === 'calendar' && (
          <CalendarPage
            entries={state.calendarEntries}
            allDrills={allDrills}
            teams={state.teams}
            onAddEntry={handleAddCalendarEntry}
            onToggleCompleted={handleToggleCalendarCompleted}
            onDeleteEntry={handleDeleteCalendarEntry}
            onOpenDrill={(drill) => setActiveModalDrill(drill)}
          />
        )}
      </main>

      {/* Global 3-Minute Drill Player Modal */}
      {activeModalDrill && (
        <DrillPlayerModal
          drill={activeModalDrill}
          isBookmarked={state.bookmarkedDrillIds.includes(activeModalDrill.id)}
          teams={state.teams}
          onToggleBookmark={handleToggleBookmark}
          onScheduleDrill={handleScheduleDrill}
          onClose={() => setActiveModalDrill(null)}
        />
      )}
    </div>
  );
}
