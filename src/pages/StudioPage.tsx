import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Circle,
  Flag,
  Layers,
  MousePointer,
  Pause,
  Play,
  Plus,
  Ruler,
  Save,
  ShieldAlert,
  Trash2,
  UserPlus,
} from 'lucide-react';
import type {
  ArrowItem,
  ConeItem,
  ConeMeasurement,
  DrillAnimation,
  DrillCategory,
  GoalItem,
  Keyframe,
  ObstacleItem,
  OpponentMode,
  PitchLayout,
  PitchPoint,
  PlayerStyle,
  PlayerToken,
  Team,
} from '../types/coaching';
import {
  DRILL_DURATION_SECONDS,
  calculateConeDistanceMeters,
  formatClock,
  formatDistanceLabel,
  interpolateDrillState,
  validateDrillInput,
} from '../utils/tacticalEngine';
import { TacticalPitchCanvas } from '../components/TacticalPitchCanvas';

interface StudioPageProps {
  teams: Team[];
  editingDrill: DrillAnimation | null;
  onSaveDrill: (drill: DrillAnimation) => void;
  onCancelEdit: () => void;
  onNavigateSaved: () => void;
}

type StudioTool =
  | 'select'
  | 'add-player-team'
  | 'add-player-opponent'
  | 'add-gk'
  | 'add-cone'
  | 'measure-cones'
  | 'add-obstacle'
  | 'add-goal'
  | 'add-arrow-pass'
  | 'add-arrow-dribble';

const CATEGORIES: DrillCategory[] = [
  'Paslaşma',
  'Driplinq',
  'Hücum',
  'Maneəli',
  'Müdafiə',
];

function createStarterDraft(): {
  players: PlayerToken[];
  cones: ConeItem[];
  coneMeasurements: ConeMeasurement[];
  obstacles: ObstacleItem[];
  goals: GoalItem[];
  keyframes: Keyframe[];
} {
  const players: PlayerToken[] = [
    { id: 'st-p1', label: '6', style: 'emerald', role: 'attacker', x: 24, y: 74 },
    { id: 'st-p2', label: '8', style: 'emerald', role: 'attacker', x: 36, y: 40 },
    { id: 'st-p3', label: '10', style: 'emerald', role: 'attacker', x: 76, y: 26 },
  ];
  const cones: ConeItem[] = [
    { id: 'st-c1', x: 30, y: 72, color: 'yellow' },
    { id: 'st-c2', x: 72, y: 30, color: 'yellow' },
  ];
  const coneMeasurements: ConeMeasurement[] = [
    { id: 'st-m1', fromConeId: 'st-c1', toConeId: 'st-c2', label: '12 m' },
  ];
  const keyframes: Keyframe[] = [
    {
      id: 'st-k1',
      title: 'Başlanğıc pası',
      durationSec: 2.2,
      players: {
        'st-p1': { x: 24, y: 74 },
        'st-p2': { x: 36, y: 40 },
        'st-p3': { x: 76, y: 26 },
      },
      ball: { x: 24, y: 74 },
      arrows: [{ id: 'st-a1', fromX: 24, fromY: 74, toX: 36, toY: 40, kind: 'pass' }],
    },
    {
      id: 'st-k2',
      title: 'İrəli ötürmə və açılış',
      durationSec: 2.2,
      players: {
        'st-p1': { x: 34, y: 60 },
        'st-p2': { x: 40, y: 38 },
        'st-p3': { x: 76, y: 26 },
      },
      ball: { x: 76, y: 26 },
      arrows: [{ id: 'st-a2', fromX: 36, fromY: 40, toX: 76, toY: 26, kind: 'pass' }],
    },
  ];
  return {
    players,
    cones,
    coneMeasurements,
    obstacles: [{ id: 'st-o1', type: 'mannequin', x: 58, y: 34, color: 'blue' }],
    goals: [],
    keyframes,
  };
}

export const StudioPage: React.FC<StudioPageProps> = ({
  teams,
  editingDrill,
  onSaveDrill,
  onCancelEdit,
  onNavigateSaved,
}) => {
  const starter = useMemo(() => createStarterDraft(), []);

  const [title, setTitle] = useState(editingDrill?.title ?? '');
  const [subtitle, setSubtitle] = useState(editingDrill?.subtitle ?? '');
  const [category, setCategory] = useState<DrillCategory>(
    editingDrill?.category ?? 'Paslaşma'
  );
  const [opponentMode, setOpponentMode] = useState<OpponentMode>(
    editingDrill?.opponentMode ?? 'reqibsiz'
  );
  const [pitchLayout, setPitchLayout] = useState<PitchLayout>(
    editingDrill?.pitchLayout ?? 'grid'
  );
  const [teamId, setTeamId] = useState<string>(editingDrill?.teamId ?? teams[0]?.id ?? '');
  const [description, setDescription] = useState(editingDrill?.description ?? '');
  const [coachingPointsText, setCoachingPointsText] = useState(
    editingDrill?.coachingPoints.join('\n') ??
      'Konuslar arası məsafədə topa ilk toxunuşu irəli et\nPasdan sonra boş zonaya hərəkət et'
  );

  const [players, setPlayers] = useState<PlayerToken[]>(
    editingDrill?.players ?? starter.players
  );
  const [cones, setCones] = useState<ConeItem[]>(editingDrill?.cones ?? starter.cones);
  const [coneMeasurements, setConeMeasurements] = useState<ConeMeasurement[]>(
    editingDrill?.coneMeasurements ?? starter.coneMeasurements
  );
  const [obstacles, setObstacles] = useState<ObstacleItem[]>(
    editingDrill?.obstacles ?? starter.obstacles
  );
  const [goals, setGoals] = useState<GoalItem[]>(editingDrill?.goals ?? starter.goals);
  const [keyframes, setKeyframes] = useState<Keyframe[]>(
    editingDrill?.keyframes ?? starter.keyframes
  );

  const [activeKeyframeIndex, setActiveKeyframeIndex] = useState(0);
  const [tool, setTool] = useState<StudioTool>('select');
  const [coneColor, setConeColor] = useState<ConeItem['color']>('yellow');
  const [selectedItem, setSelectedItem] = useState<
    | { kind: 'player'; id: string }
    | { kind: 'cone'; id: string }
    | { kind: 'obstacle'; id: string }
    | { kind: 'ball' }
    | null
  >(null);
  const [measureFirstConeId, setMeasureFirstConeId] = useState<string | null>(null);
  const [arrowStartPoint, setArrowStartPoint] = useState<PitchPoint | null>(null);

  // Live 3-minute preview
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [previewTime, setPreviewTime] = useState(0);
  const lastRef = useRef<number | null>(null);

  const [formError, setFormError] = useState('');
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Sync when editingDrill prop changes
  useEffect(() => {
    if (!editingDrill) return;
    setTitle(editingDrill.title);
    setSubtitle(editingDrill.subtitle);
    setCategory(editingDrill.category);
    setOpponentMode(editingDrill.opponentMode);
    setPitchLayout(editingDrill.pitchLayout);
    setTeamId(editingDrill.teamId ?? '');
    setDescription(editingDrill.description);
    setCoachingPointsText(editingDrill.coachingPoints.join('\n'));
    setPlayers(editingDrill.players);
    setCones(editingDrill.cones);
    setConeMeasurements(editingDrill.coneMeasurements);
    setObstacles(editingDrill.obstacles);
    setGoals(editingDrill.goals);
    setKeyframes(editingDrill.keyframes);
    setActiveKeyframeIndex(0);
    setIsPreviewing(false);
    setSavedSuccess(false);
  }, [editingDrill]);

  useEffect(() => {
    if (!isPreviewing) {
      lastRef.current = null;
      return;
    }
    let raf = 0;
    const tick = (now: number) => {
      if (lastRef.current !== null) {
        const dt = (now - lastRef.current) / 1000;
        setPreviewTime((t) => (t + dt >= DRILL_DURATION_SECONDS ? 0 : t + dt));
      }
      lastRef.current = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPreviewing]);

  const draftDrill: DrillAnimation = useMemo(
    () => ({
      id: editingDrill?.id ?? 'custom-preview',
      title: title || 'Yeni Məşq',
      subtitle: subtitle || 'Xüsusi animasiyalı məşq',
      category,
      opponentMode,
      pitchLayout,
      durationSeconds: DRILL_DURATION_SECONDS,
      description,
      coachingPoints: coachingPointsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      teamId: teamId || undefined,
      isCustom: true,
      createdAt: editingDrill?.createdAt ?? new Date().toISOString().slice(0, 10),
      players,
      cones,
      coneMeasurements,
      obstacles,
      goals,
      zones: editingDrill?.zones ?? [],
      keyframes,
    }),
    [
      editingDrill,
      title,
      subtitle,
      category,
      opponentMode,
      pitchLayout,
      description,
      coachingPointsText,
      teamId,
      players,
      cones,
      coneMeasurements,
      obstacles,
      goals,
      keyframes,
    ]
  );

  const activeKeyframe = keyframes[activeKeyframeIndex] ?? keyframes[0];

  const previewFrame = isPreviewing
    ? interpolateDrillState(draftDrill, previewTime)
    : {
        players: activeKeyframe?.players ?? {},
        ball: activeKeyframe?.ball ?? { x: 50, y: 50 },
        arrows: activeKeyframe?.arrows ?? [],
      };

  const addPlayerAt = (pt: PitchPoint, style: PlayerStyle, role: PlayerToken['role']) => {
    const id = `pl-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const nextNumber = players.length + 1;
    const newPlayer: PlayerToken = {
      id,
      label: role === 'gk' ? 'GK' : String(nextNumber),
      style,
      role,
      x: pt.x,
      y: pt.y,
    };
    setPlayers((prev) => [...prev, newPlayer]);
    setKeyframes((prev) =>
      prev.map((kf) => ({
        ...kf,
        players: { ...kf.players, [id]: { x: pt.x, y: pt.y } },
      }))
    );
    setSelectedItem({ kind: 'player', id });
    setTool('select');
  };

  const handlePitchClick = (pt: PitchPoint) => {
    if (isPreviewing) return;
    setSavedSuccess(false);

    if (tool === 'add-player-team') {
      addPlayerAt(pt, 'emerald', 'attacker');
      return;
    }
    if (tool === 'add-player-opponent') {
      addPlayerAt(pt, 'solid-red', 'defender');
      return;
    }
    if (tool === 'add-gk') {
      addPlayerAt(pt, 'yellow-gk', 'gk');
      return;
    }
    if (tool === 'add-cone') {
      const id = `cn-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      setCones((prev) => [...prev, { id, x: pt.x, y: pt.y, color: coneColor }]);
      setSelectedItem({ kind: 'cone', id });
      return;
    }
    if (tool === 'add-obstacle') {
      const id = `ob-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      setObstacles((prev) => [
        ...prev,
        { id, type: 'mannequin', x: pt.x, y: pt.y, color: 'yellow' },
      ]);
      setSelectedItem({ kind: 'obstacle', id });
      setTool('select');
      return;
    }
    if (tool === 'add-goal') {
      const id = `gl-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const orientation = pt.y < 30 ? 'top' : pt.y > 70 ? 'bottom' : pt.x > 65 ? 'right' : 'left';
      setGoals((prev) => [
        ...prev,
        {
          id,
          x: pt.x,
          y: pt.y,
          width: orientation === 'top' || orientation === 'bottom' ? 20 : 14,
          orientation,
          size: orientation === 'top' || orientation === 'bottom' ? 'full' : 'mini',
        },
      ]);
      setTool('select');
      return;
    }
    if (tool === 'add-arrow-pass' || tool === 'add-arrow-dribble') {
      if (!arrowStartPoint) {
        setArrowStartPoint(pt);
        return;
      }
      const kind: ArrowItem['kind'] = tool === 'add-arrow-pass' ? 'pass' : 'dribble';
      const newArrow: ArrowItem = {
        id: `ar-${Date.now()}`,
        fromX: arrowStartPoint.x,
        fromY: arrowStartPoint.y,
        toX: pt.x,
        toY: pt.y,
        kind,
      };
      setKeyframes((prev) =>
        prev.map((kf, idx) =>
          idx === activeKeyframeIndex
            ? { ...kf, arrows: [...(kf.arrows ?? []), newArrow] }
            : kf
        )
      );
      setArrowStartPoint(null);
      setTool('select');
      return;
    }
    setSelectedItem(null);
  };

  const handleSelectCone = (coneId: string) => {
    if (tool === 'measure-cones') {
      if (!measureFirstConeId) {
        setMeasureFirstConeId(coneId);
        return;
      }
      if (measureFirstConeId === coneId) {
        setMeasureFirstConeId(null);
        return;
      }
      const c1 = cones.find((c) => c.id === measureFirstConeId);
      const c2 = cones.find((c) => c.id === coneId);
      if (c1 && c2) {
        const meters = calculateConeDistanceMeters(c1, c2);
        const label = formatDistanceLabel(Math.max(1, meters));
        const newM: ConeMeasurement = {
          id: `cm-${Date.now()}`,
          fromConeId: c1.id,
          toConeId: c2.id,
          label,
        };
        setConeMeasurements((prev) => [...prev, newM]);
      }
      setMeasureFirstConeId(null);
      setTool('select');
      return;
    }
    setSelectedItem({ kind: 'cone', id: coneId });
  };

  const handleMovePlayer = (playerId: string, pt: PitchPoint) => {
    if (isPreviewing) return;
    setKeyframes((prev) =>
      prev.map((kf, idx) =>
        idx === activeKeyframeIndex
          ? { ...kf, players: { ...kf.players, [playerId]: pt } }
          : kf
      )
    );
    if (activeKeyframeIndex === 0) {
      setPlayers((prev) =>
        prev.map((p) => (p.id === playerId ? { ...p, x: pt.x, y: pt.y } : p))
      );
    }
  };

  const handleMoveBall = (pt: PitchPoint) => {
    if (isPreviewing) return;
    setKeyframes((prev) =>
      prev.map((kf, idx) => (idx === activeKeyframeIndex ? { ...kf, ball: pt } : kf))
    );
  };

  const handleMoveCone = (coneId: string, pt: PitchPoint) => {
    if (isPreviewing) return;
    setCones((prev) => prev.map((c) => (c.id === coneId ? { ...c, x: pt.x, y: pt.y } : c)));
  };

  const handleMoveObstacle = (obsId: string, pt: PitchPoint) => {
    if (isPreviewing) return;
    setObstacles((prev) =>
      prev.map((o) => (o.id === obsId ? { ...o, x: pt.x, y: pt.y } : o))
    );
  };

  const handleDeleteSelected = () => {
    if (!selectedItem) return;
    if (selectedItem.kind === 'player') {
      const pid = selectedItem.id;
      setPlayers((prev) => prev.filter((p) => p.id !== pid));
      setKeyframes((prev) =>
        prev.map((kf) => {
          const rest = { ...kf.players };
          delete rest[pid];
          return { ...kf, players: rest };
        })
      );
    } else if (selectedItem.kind === 'cone') {
      const cid = selectedItem.id;
      setCones((prev) => prev.filter((c) => c.id !== cid));
      setConeMeasurements((prev) =>
        prev.filter((m) => m.fromConeId !== cid && m.toConeId !== cid)
      );
    } else if (selectedItem.kind === 'obstacle') {
      const oid = selectedItem.id;
      setObstacles((prev) => prev.filter((o) => o.id !== oid));
    }
    setSelectedItem(null);
  };

  const handleAddKeyframe = () => {
    const current = activeKeyframe;
    const newKf: Keyframe = {
      id: `kf-${Date.now()}`,
      title: `Addım ${keyframes.length + 1}`,
      durationSec: 2.2,
      players: { ...(current?.players ?? {}) },
      ball: { ...(current?.ball ?? { x: 50, y: 50 }) },
      arrows: [],
    };
    const nextList = [...keyframes, newKf];
    setKeyframes(nextList);
    setActiveKeyframeIndex(nextList.length - 1);
  };

  const handleDeleteKeyframe = (index: number) => {
    if (keyframes.length <= 2) return;
    const next = keyframes.filter((_, i) => i !== index);
    setKeyframes(next);
    setActiveKeyframeIndex(Math.max(0, Math.min(activeKeyframeIndex, next.length - 1)));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateDrillInput(title, keyframes.length);
    if (err) {
      setFormError(err);
      return;
    }
    setFormError('');

    const finalDrill: DrillAnimation = {
      ...draftDrill,
      id: editingDrill?.id ?? `custom-${Date.now()}`,
      title: title.trim(),
      subtitle:
        subtitle.trim() ||
        `${category} · ${opponentMode === 'reqibli' ? 'Rəqibli' : 'Rəqibsiz'} · 03:00`,
      description:
        description.trim() ||
        `${category} üzrə məşqçinin tərtib etdiyi 3 dəqiqəlik animasiyalı məşq proqramı.`,
      isCustom: true,
      durationSeconds: DRILL_DURATION_SECONDS,
    };

    onSaveDrill(finalDrill);
    setSavedSuccess(true);
  };

  const selectedPlayer =
    selectedItem?.kind === 'player'
      ? players.find((p) => p.id === selectedItem.id)
      : null;

  const toolButtons: Array<{ id: StudioTool; label: string; icon: React.ReactNode }> = [
    { id: 'select', label: 'Seç / Sürüşdür', icon: <MousePointer className="h-3.5 w-3.5" /> },
    { id: 'add-player-team', label: 'Oyunçu', icon: <UserPlus className="h-3.5 w-3.5" /> },
    { id: 'add-player-opponent', label: 'Rəqib', icon: <UserPlus className="h-3.5 w-3.5" /> },
    { id: 'add-gk', label: 'Qapıçı', icon: <UserPlus className="h-3.5 w-3.5" /> },
    { id: 'add-cone', label: 'Konus', icon: <Circle className="h-3.5 w-3.5" /> },
    { id: 'measure-cones', label: 'Konus Məsafəsi', icon: <Ruler className="h-3.5 w-3.5" /> },
    { id: 'add-obstacle', label: 'Maneə', icon: <ShieldAlert className="h-3.5 w-3.5" /> },
    { id: 'add-goal', label: 'Qapı', icon: <Flag className="h-3.5 w-3.5" /> },
    { id: 'add-arrow-pass', label: 'Pas Oxu', icon: <ArrowUpRight className="h-3.5 w-3.5" /> },
    { id: 'add-arrow-dribble', label: 'Driplinq Oxu', icon: <ArrowUpRight className="h-3.5 w-3.5" /> },
  ];

  const toolHint: Record<StudioTool, string> = {
    select: 'Oyunçuları, topu, konusları və maneələri meydançada sürüşdürərək yerləşdirin.',
    'add-player-team': 'Meydançanın istənilən nöqtəsinə klikləyərək komanda oyunçusu əlavə edin.',
    'add-player-opponent': 'Meydançaya klikləyərək rəqib oyunçu əlavə edin.',
    'add-gk': 'Meydançaya klikləyərək qapıçı əlavə edin.',
    'add-cone': 'Meydançaya klikləyərək seçilmiş rəngdə konus qoyun.',
    'measure-cones': measureFirstConeId
      ? 'İndi ikinci konusun üzərinə klikləyərək məsafəni çəkin.'
      : 'Məsafə ölçmək üçün birinci konusun üzərinə klikləyin.',
    'add-obstacle': 'Meydançaya klikləyərək maneə kuklası əlavə edin.',
    'add-goal': 'Yuxarı, aşağı və ya kənar hissəyə klikləyərək qapı əlavə edin.',
    'add-arrow-pass': arrowStartPoint
      ? 'Pas oxunun bitiş nöqtəsinə klikləyin.'
      : 'Pas oxunun başlanğıc nöqtəsinə klikləyin.',
    'add-arrow-dribble': arrowStartPoint
      ? 'Driplinq oxunun bitiş nöqtəsinə klikləyin.'
      : 'Driplinq oxunun başlanğıc nöqtəsinə klikləyin.',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {editingDrill ? 'Məşqi Redaktə Et' : 'Animasiyalı Məşq Yarat'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Meydançada elementləri düzün, addım-addım animasiya qurun və məşqinizi yazaraq yadda saxlayın (03:00).
          </p>
        </div>

        <div className="flex items-center gap-2">
          {editingDrill && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              Yeni məşqə başla
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setPreviewTime(0);
              setIsPreviewing((p) => !p);
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              isPreviewing
                ? 'bg-slate-900 text-white hover:bg-slate-800'
                : 'bg-emerald-700 text-white hover:bg-emerald-800'
            }`}
          >
            {isPreviewing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {isPreviewing
              ? `Önizləməni Dayandır (${formatClock(previewTime)})`
              : '03:00 Önizləməni Başlat'}
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left/Center: Interactive Tactical Canvas + Tool Palette + Keyframes */}
        <div className="space-y-4 lg:col-span-7">
          {/* Tool Palette */}
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {toolButtons.map((btn) => (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => {
                    setTool(btn.id);
                    setMeasureFirstConeId(null);
                    setArrowStartPoint(null);
                    setIsPreviewing(false);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    tool === btn.id
                      ? 'border-emerald-700 bg-emerald-700 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {btn.icon}
                  {btn.label}
                </button>
              ))}
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-600">
              <span>{toolHint[tool]}</span>
              {tool === 'add-cone' && (
                <div className="flex items-center gap-1.5">
                  <span>Konus rəngi:</span>
                  {(['yellow', 'red', 'blue', 'orange'] as const).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setConeColor(c)}
                      aria-label={`Konus rəngi ${c}`}
                      className={`h-4 w-4 rounded-full border ${
                        coneColor === c ? 'ring-2 ring-slate-900 ring-offset-1' : 'border-slate-300'
                      }`}
                      style={{
                        backgroundColor:
                          c === 'yellow'
                            ? '#eab308'
                            : c === 'red'
                              ? '#ef4444'
                              : c === 'blue'
                                ? '#3b82f6'
                                : '#f97316',
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Interactive Pitch */}
          <TacticalPitchCanvas
            drill={draftDrill}
            playerPositions={previewFrame.players}
            ballPosition={previewFrame.ball}
            activeArrows={previewFrame.arrows}
            interactive={!isPreviewing}
            selectedItemId={selectedItem && 'id' in selectedItem ? selectedItem.id : selectedItem?.kind === 'ball' ? 'ball' : null}
            selectedConeForMeasure={measureFirstConeId}
            onPitchClick={handlePitchClick}
            onSelectPlayer={(id) => setSelectedItem({ kind: 'player', id })}
            onSelectCone={handleSelectCone}
            onSelectObstacle={(id) => setSelectedItem({ kind: 'obstacle', id })}
            onSelectBall={() => setSelectedItem({ kind: 'ball' })}
            onMovePlayer={handleMovePlayer}
            onMoveCone={handleMoveCone}
            onMoveObstacle={handleMoveObstacle}
            onMoveBall={handleMoveBall}
            aspectClassName="aspect-[4/4.4] max-h-[540px] w-full"
          />

          {/* Selected Item Quick Inspector */}
          {selectedItem && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs">
              {selectedPlayer ? (
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-700">Seçili oyunçu nömrəsi:</span>
                  <input
                    type="text"
                    maxLength={3}
                    value={selectedPlayer.label}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPlayers((prev) =>
                        prev.map((p) =>
                          p.id === selectedPlayer.id ? { ...p, label: val } : p
                        )
                      );
                    }}
                    className="w-16 rounded border border-slate-300 px-2 py-1 font-mono font-semibold text-slate-900"
                  />
                </div>
              ) : (
                <span className="font-medium text-slate-700">
                  {selectedItem.kind === 'cone'
                    ? 'Seçili konus (sürüşdürə və ya silə bilərsiniz)'
                    : selectedItem.kind === 'obstacle'
                      ? 'Seçili maneə kuklası'
                      : 'Top seçilib (hər addımda mövqeyini sürüşdürün)'}
                </span>
              )}
              {selectedItem.kind !== 'ball' && (
                <button
                  type="button"
                  onClick={handleDeleteSelected}
                  className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1 font-semibold text-red-700 hover:bg-red-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Seçiləni sil
                </button>
              )}
            </div>
          )}

          {/* Keyframe Timeline */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Layers className="h-4 w-4 text-emerald-700" />
                Animasiya Addımları (03:00 dövrü)
              </div>
              <button
                type="button"
                onClick={handleAddKeyframe}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                Addım Əlavə Et
              </button>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {keyframes.map((kf, idx) => (
                <div key={kf.id} className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsPreviewing(false);
                      setActiveKeyframeIndex(idx);
                    }}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      activeKeyframeIndex === idx && !isPreviewing
                        ? 'border-emerald-700 bg-emerald-700 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {idx + 1}. {kf.title}
                  </button>
                  {keyframes.length > 2 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteKeyframe(idx)}
                      aria-label={`Addım ${idx + 1} sil`}
                      className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {activeKeyframe && (
              <div className="mt-3 grid gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    Aktiv Addımın Adı
                  </label>
                  <input
                    type="text"
                    value={activeKeyframe.title}
                    onChange={(e) => {
                      const val = e.target.value;
                      setKeyframes((prev) =>
                        prev.map((kf, idx) =>
                          idx === activeKeyframeIndex ? { ...kf, title: val } : kf
                        )
                      );
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    Keçid Müddəti (saniyə)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={8}
                    step={0.2}
                    value={activeKeyframe.durationSec}
                    onChange={(e) => {
                      const val = Math.max(1, Number(e.target.value) || 2);
                      setKeyframes((prev) =>
                        prev.map((kf, idx) =>
                          idx === activeKeyframeIndex ? { ...kf, durationSec: val } : kf
                        )
                      );
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-mono text-slate-900"
                  />
                </div>
              </div>
            )}

            {/* Cone Distances Editable List */}
            {coneMeasurements.length > 0 && (
              <div className="mt-3 border-t border-slate-100 pt-3">
                <p className="text-xs font-semibold text-slate-700">
                  Konuslar Arası Məsafələr
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {coneMeasurements.map((m, idx) => (
                    <div
                      key={m.id}
                      className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs"
                    >
                      <span className="text-slate-500">Məsafə {idx + 1}:</span>
                      <input
                        type="text"
                        value={m.label ?? ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setConeMeasurements((prev) =>
                            prev.map((item) =>
                              item.id === m.id ? { ...item, label: val } : item
                            )
                          );
                        }}
                        className="w-14 rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-xs font-semibold text-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setConeMeasurements((prev) =>
                            prev.filter((item) => item.id !== m.id)
                          )
                        }
                        aria-label="Məsafəni sil"
                        className="text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Written Workout & Save Form */}
        <form
          onSubmit={handleSave}
          className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5 self-start"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">
              Məşq Məlumatları və Yazılı Plan
            </h2>
            <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums">
              03:00 müddət
            </span>
          </div>

          <div>
            <label htmlFor="studio-title" className="block text-xs font-medium text-slate-600">
              Məşqin Adı
            </label>
            <input
              id="studio-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Məs: Cinah Üçbucağı və Sürətli Pas"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="studio-category" className="block text-xs font-medium text-slate-600">
                Məşq Növü
              </label>
              <select
                id="studio-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as DrillCategory)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="studio-opponent" className="block text-xs font-medium text-slate-600">
                Rəqib Rejimi
              </label>
              <select
                id="studio-opponent"
                value={opponentMode}
                onChange={(e) => setOpponentMode(e.target.value as OpponentMode)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="reqibsiz">Rəqibsiz</option>
                <option value="reqibli">Rəqibli</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="studio-layout" className="block text-xs font-medium text-slate-600">
                Meydança Görünüşü
              </label>
              <select
                id="studio-layout"
                value={pitchLayout}
                onChange={(e) => setPitchLayout(e.target.value as PitchLayout)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="grid">Məşq Zonası (Konuslu)</option>
                <option value="half">Yarım Meydança</option>
                <option value="full">Tam Meydança</option>
              </select>
            </div>
            <div>
              <label htmlFor="studio-team" className="block text-xs font-medium text-slate-600">
                Komanda
              </label>
              <select
                id="studio-team"
                value={teamId}
                onChange={(e) => setTeamId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="">Ümumi məşq</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="studio-desc" className="block text-xs font-medium text-slate-600">
              Yazılı Məşq İzahı
            </label>
            <textarea
              id="studio-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="İdmançıların yerinə yetirməli olduğu tapşırıqları yazın..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div>
            <label htmlFor="studio-points" className="block text-xs font-medium text-slate-600">
              Məşqçi Təlimatları (hər sətirdə bir maddə)
            </label>
            <textarea
              id="studio-points"
              rows={3}
              value={coachingPointsText}
              onChange={(e) => setCoachingPointsText(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          {formError && (
            <p className="text-xs font-medium text-red-600">{formError}</p>
          )}

          {savedSuccess && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="h-4 w-4" />
                Məşq yadda saxlanıldı!
              </span>
              <button
                type="button"
                onClick={onNavigateSaved}
                className="font-semibold underline hover:text-emerald-950"
              >
                Saxlanılanlara bax →
              </button>
            </div>
          )}

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            <Save className="h-4 w-4" />
            Məşqi Yadda Saxla
          </button>
        </form>
      </div>
    </div>
  );
};
