import React, { useState } from 'react';
import { Pencil, Plus, Trash2, Upload, User, Users } from 'lucide-react';
import type { Athlete, PlayerStyle, Team } from '../types/coaching';
import { calculateBMI, validateAthleteInput } from '../utils/tacticalEngine';
import { compressImageFile } from '../utils/storage';

interface TeamsPageProps {
  teams: Team[];
  athletes: Athlete[];
  onAddTeam: (team: Omit<Team, 'id' | 'createdAt'>) => string;
  onDeleteTeam: (teamId: string) => void;
  onAddAthlete: (athlete: Omit<Athlete, 'id'>) => void;
  onUpdateAthlete: (athlete: Athlete) => void;
  onDeleteAthlete: (athleteId: string) => void;
}

const POSITIONS = ['GK', 'CB', 'LB', 'RB', 'CDM', 'CM', 'CAM', 'LW', 'RW', 'CF', 'ST'];
const FORMATIONS = ['4-3-3', '4-4-2', '3-5-2', '4-2-3-1', '9v9 (3-3-2)', '7v7 (2-3-1)'];
const KIT_OPTIONS: Array<{ value: PlayerStyle; label: string; color: string }> = [
  { value: 'emerald', label: 'Yaşıl Forma', color: '#15803d' },
  { value: 'red-stripe', label: 'Qırmızı-Ağ Zolaqlı', color: '#dc2626' },
  { value: 'blue-stripe', label: 'Mavi-Ağ Zolaqlı', color: '#2563eb' },
  { value: 'solid-blue', label: 'Tünd Mavi', color: '#1d4ed8' },
  { value: 'solid-red', label: 'Qırmızı', color: '#b91c1c' },
];

export const TeamsPage: React.FC<TeamsPageProps> = ({
  teams,
  athletes,
  onAddTeam,
  onDeleteTeam,
  onAddAthlete,
  onUpdateAthlete,
  onDeleteAthlete,
}) => {
  const [selectedTeamId, setSelectedTeamId] = useState<string>(teams[0]?.id ?? '');

  // Team form state
  const [showTeamForm, setShowTeamForm] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [ageGroup, setAgeGroup] = useState('U-17');
  const [formation, setFormation] = useState('4-3-3');
  const [kitStyle, setKitStyle] = useState<PlayerStyle>('emerald');
  const [teamError, setTeamError] = useState('');

  // Athlete form state
  const [editingAthleteId, setEditingAthleteId] = useState<string | null>(null);
  const [athleteName, setAthleteName] = useState('');
  const [athleteNumber, setAthleteNumber] = useState('10');
  const [athletePos, setAthletePos] = useState('CM');
  const [athleteHeight, setAthleteHeight] = useState('178');
  const [athleteWeight, setAthleteWeight] = useState('72');
  const [athletePhoto, setAthletePhoto] = useState<string>('');
  const [athleteNotes, setAthleteNotes] = useState('');
  const [athleteError, setAthleteError] = useState('');

  const activeTeam = teams.find((t) => t.id === selectedTeamId) ?? teams[0];
  const teamAthletes = activeTeam
    ? athletes.filter((a) => a.teamId === activeTeam.id)
    : [];

  const handleCreateTeam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamName.trim()) {
      setTeamError('Komandanın adını daxil edin.');
      return;
    }
    const kit = KIT_OPTIONS.find((k) => k.value === kitStyle);
    const newId = onAddTeam({
      name: teamName.trim(),
      ageGroup: ageGroup.trim() || 'Əsas',
      formation,
      primaryColor: kit?.color ?? '#15803d',
      secondaryColor: '#ffffff',
      kitStyle,
    });
    setSelectedTeamId(newId);
    setTeamName('');
    setTeamError('');
    setShowTeamForm(false);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setAthletePhoto(compressed);
      setAthleteError('');
    } catch {
      setAthleteError('Şəkil yüklənərkən xəta baş verdi.');
    }
  };

  const resetAthleteForm = () => {
    setEditingAthleteId(null);
    setAthleteName('');
    setAthleteNumber('10');
    setAthletePos('CM');
    setAthleteHeight('178');
    setAthleteWeight('72');
    setAthletePhoto('');
    setAthleteNotes('');
    setAthleteError('');
  };

  const handleSaveAthlete = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTeam) {
      setAthleteError('Əvvəlcə bir komanda yaradın.');
      return;
    }
    const parsedNum = Number(athleteNumber);
    const parsedH = Number(athleteHeight);
    const parsedW = Number(athleteWeight);
    const err = validateAthleteInput({
      name: athleteName,
      number: parsedNum,
      heightCm: parsedH,
      weightKg: parsedW,
    });
    if (err) {
      setAthleteError(err);
      return;
    }

    if (editingAthleteId) {
      onUpdateAthlete({
        id: editingAthleteId,
        teamId: activeTeam.id,
        name: athleteName.trim(),
        number: parsedNum,
        position: athletePos,
        heightCm: parsedH,
        weightKg: parsedW,
        photoUrl: athletePhoto || undefined,
        notes: athleteNotes.trim() || undefined,
      });
    } else {
      onAddAthlete({
        teamId: activeTeam.id,
        name: athleteName.trim(),
        number: parsedNum,
        position: athletePos,
        heightCm: parsedH,
        weightKg: parsedW,
        photoUrl: athletePhoto || undefined,
        notes: athleteNotes.trim() || undefined,
      });
    }
    resetAthleteForm();
  };

  const startEditAthlete = (ath: Athlete) => {
    setEditingAthleteId(ath.id);
    setAthleteName(ath.name);
    setAthleteNumber(String(ath.number));
    setAthletePos(ath.position);
    setAthleteHeight(String(ath.heightCm));
    setAthleteWeight(String(ath.weightKg));
    setAthletePhoto(ath.photoUrl ?? '');
    setAthleteNotes(ath.notes ?? '');
    setAthleteError('');
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Komandalar və İdmançılar
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Komanda yaradın, oyunçulara şəkil, boy (sm) və çəki (kq) göstəricilərini əlavə edin.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowTeamForm((s) => !s)}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          Yeni Komanda Yarat
        </button>
      </div>

      {/* Create Team Form */}
      {showTeamForm && (
        <form
          onSubmit={handleCreateTeam}
          className="rounded-2xl border border-slate-200 bg-white p-6"
        >
          <h2 className="text-base font-semibold text-slate-900">
            Komanda Məlumatları
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="team-name-input" className="block text-xs font-medium text-slate-600">
                Komanda Adı
              </label>
              <input
                id="team-name-input"
                type="text"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="Məs: U-16 Akademiya"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="team-age-input" className="block text-xs font-medium text-slate-600">
                Yaş Qrupu / Liqa
              </label>
              <input
                id="team-age-input"
                type="text"
                value={ageGroup}
                onChange={(e) => setAgeGroup(e.target.value)}
                placeholder="Məs: U-17"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="team-formation-select" className="block text-xs font-medium text-slate-600">
                Taktiki Sxem
              </label>
              <select
                id="team-formation-select"
                value={formation}
                onChange={(e) => setFormation(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                {FORMATIONS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="team-kit-select" className="block text-xs font-medium text-slate-600">
                Forma Rəngi
              </label>
              <select
                id="team-kit-select"
                value={kitStyle}
                onChange={(e) => setKitStyle(e.target.value as PlayerStyle)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                {KIT_OPTIONS.map((k) => (
                  <option key={k.value} value={k.value}>
                    {k.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {teamError && (
            <p className="mt-3 text-xs font-medium text-red-600">{teamError}</p>
          )}
          <div className="mt-4 flex items-center gap-3">
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Komandanı Yadda Saxla
            </button>
            <button
              type="button"
              onClick={() => setShowTeamForm(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Ləğv et
            </button>
          </div>
        </form>
      )}

      {/* Teams Selector Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-4">
        {teams.map((team) => {
          const isSelected = activeTeam?.id === team.id;
          const count = athletes.filter((a) => a.teamId === team.id).length;
          return (
            <div key={team.id} className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setSelectedTeamId(team.id);
                  resetAthleteForm();
                }}
                className={`inline-flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                  isSelected
                    ? 'border-emerald-700 bg-emerald-700 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full border border-white/40"
                  style={{ backgroundColor: team.primaryColor }}
                />
                <span>{team.name}</span>
                <span
                  className={`font-mono text-xs tabular-nums ${
                    isSelected ? 'text-emerald-100' : 'text-slate-400'
                  }`}
                >
                  ({count})
                </span>
              </button>
              {teams.length > 1 && isSelected && (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteTeam(team.id);
                    const next = teams.find((t) => t.id !== team.id);
                    if (next) setSelectedTeamId(next.id);
                  }}
                  aria-label={`${team.name} komandasını sil`}
                  className="rounded-lg border border-slate-200 bg-white p-2.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {activeTeam ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Add / Edit Athlete Form */}
          <form
            onSubmit={handleSaveAthlete}
            className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-4 self-start"
          >
            <h2 className="text-base font-semibold text-slate-900">
              {editingAthleteId ? 'İdmançını Redaktə Et' : 'İdmançı Əlavə Et'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Komanda: {activeTeam.name} · Sxem: {activeTeam.formation}
            </p>

            {/* Photo upload */}
            <div className="mt-4 flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                {athletePhoto ? (
                  <img
                    src={athletePhoto}
                    alt="İdmançı şəkli"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-7 w-7 text-slate-400" />
                )}
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                  <Upload className="h-3.5 w-3.5" />
                  Şəkil Yüklə
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
                {athletePhoto && (
                  <button
                    type="button"
                    onClick={() => setAthletePhoto('')}
                    className="text-left text-xs text-red-600 hover:underline"
                  >
                    Şəkli sil
                  </button>
                )}
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label htmlFor="athlete-name" className="block text-xs font-medium text-slate-600">
                  Ad və Soyad
                </label>
                <input
                  id="athlete-name"
                  type="text"
                  value={athleteName}
                  onChange={(e) => setAthleteName(e.target.value)}
                  placeholder="Məs: Elvin Məmmədov"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="athlete-number" className="block text-xs font-medium text-slate-600">
                    Forma №
                  </label>
                  <input
                    id="athlete-number"
                    type="number"
                    min={1}
                    max={99}
                    value={athleteNumber}
                    onChange={(e) => setAthleteNumber(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="athlete-pos" className="block text-xs font-medium text-slate-600">
                    Mövqe
                  </label>
                  <select
                    id="athlete-pos"
                    value={athletePos}
                    onChange={(e) => setAthletePos(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    {POSITIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="athlete-height" className="block text-xs font-medium text-slate-600">
                    Boy (sm)
                  </label>
                  <input
                    id="athlete-height"
                    type="number"
                    min={100}
                    max={230}
                    value={athleteHeight}
                    onChange={(e) => setAthleteHeight(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="athlete-weight" className="block text-xs font-medium text-slate-600">
                    Çəki / Kilo (kq)
                  </label>
                  <input
                    id="athlete-weight"
                    type="number"
                    min={25}
                    max={150}
                    value={athleteWeight}
                    onChange={(e) => setAthleteWeight(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="athlete-notes" className="block text-xs font-medium text-slate-600">
                  Məşqçi Qeydi (istəyə bağlı)
                </label>
                <textarea
                  id="athlete-notes"
                  rows={2}
                  value={athleteNotes}
                  onChange={(e) => setAthleteNotes(e.target.value)}
                  placeholder="Fiziki hazırlıq və oyun xüsusiyyətləri..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
            </div>

            {athleteError && (
              <p className="mt-3 text-xs font-medium text-red-600">{athleteError}</p>
            )}

            <div className="mt-4 flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                {editingAthleteId ? 'Yenilə' : 'İdmançını Əlavə Et'}
              </button>
              {editingAthleteId && (
                <button
                  type="button"
                  onClick={resetAthleteForm}
                  className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Ləğv et
                </button>
              )}
            </div>
          </form>

          {/* Roster Grid */}
          <div className="space-y-4 lg:col-span-8">
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-3.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Users className="h-4 w-4 text-emerald-700" />
                {activeTeam.name} Heyəti
              </div>
              <div className="text-xs text-slate-500 font-mono tabular-nums">
                {activeTeam.ageGroup} · {activeTeam.formation} · {teamAthletes.length} idmançı
              </div>
            </div>

            {teamAthletes.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
                <p className="text-sm font-medium text-slate-700">
                  Bu komandada hələ idmançı yoxdur.
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Soldakı formadan şəkil, boy və çəki əlavə edərək ilk idmançını qeyd edin.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {teamAthletes.map((ath) => (
                  <div
                    key={ath.id}
                    className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-4"
                    data-testid="athlete-card"
                  >
                    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                      {ath.photoUrl ? (
                        <img
                          src={ath.photoUrl}
                          alt={ath.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-slate-100 text-lg font-bold text-slate-600 font-display">
                          #{ath.number}
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="truncate text-base font-semibold text-slate-900">
                            {ath.name}
                          </h3>
                          <p className="text-xs text-slate-500 font-mono tabular-nums">
                            №{ath.number} · {ath.position}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEditAthlete(ath)}
                            aria-label={`${ath.name} redaktə et`}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteAthlete(ath.id)}
                            aria-label={`${ath.name} sil`}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-2.5 text-xs">
                        <div>
                          <span className="block text-slate-400">Boy</span>
                          <span className="font-mono font-semibold text-slate-900 tabular-nums">
                            {ath.heightCm} sm
                          </span>
                        </div>
                        <div>
                          <span className="block text-slate-400">Çəki</span>
                          <span className="font-mono font-semibold text-slate-900 tabular-nums">
                            {ath.weightKg} kq
                          </span>
                        </div>
                        <div>
                          <span className="block text-slate-400">BMI</span>
                          <span className="font-mono font-semibold text-slate-900 tabular-nums">
                            {calculateBMI(ath.heightCm, ath.weightKg)}
                          </span>
                        </div>
                      </div>

                      {ath.notes && (
                        <p className="mt-2 line-clamp-2 text-xs text-slate-600">
                          {ath.notes}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
};
