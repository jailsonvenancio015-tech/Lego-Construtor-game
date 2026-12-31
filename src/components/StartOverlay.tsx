import { useRef, useState } from 'react';
import {
  ArrowLeft,
  Dices,
  FolderOpen,
  ImagePlus,
  Mountain,
  Pencil,
  Play,
  Plus,
  Settings,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  GROUND_TYPES,
  MAP_SIZES,
  QUALITY_PRESETS,
  SHAPES,
  TEXTURES,
  TIME_PRESETS,
} from '../core/catalog';
import {
  BIOME_DEFS,
  DEFAULT_WORLD_GEN,
  WORLD_TEMPLATES,
  WORLD_TYPES,
} from '../core/procedural';
import {
  compressCoverImage,
  formatWorldDate,
  WORLD_ACCENT_COLORS,
  WORLD_ICONS,
} from '../core/worlds';
import type {
  BiomeId,
  GameSettings,
  ProceduralWorldType,
  WorldGenConfig,
  WorldIconId,
  WorldMeta,
  WorldMode,
} from '../core/types';
import { WorldIcon } from './Icons';

interface StartOverlayProps {
  settings: GameSettings;
  worlds: WorldMeta[];
  hasAutosave: boolean;
  onCreateWorld: (opts: {
    name: string;
    sizeX: number;
    sizeZ: number;
    groundType: number;
    icon: WorldIconId;
    accentColor: string;
    withDemo: boolean;
    worldMode: WorldMode;
    worldGen?: WorldGenConfig;
  }) => void;
  onOpenWorld: (id: string) => void;
  onUpdateWorld: (
    id: string,
    patch: Partial<Pick<WorldMeta, 'name' | 'icon' | 'accentColor' | 'coverImage'>>
  ) => void;
  onDeleteWorld: (id: string) => void;
  onRecoverAuto: () => void;
  onImport: () => void;
  onOpenSettings: () => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
}

const QUICK_TIMES = [
  TIME_PRESETS[1], // Manhã
  TIME_PRESETS[3], // Tarde
  TIME_PRESETS[5], // Noite
];

export function StartOverlay({
  settings,
  worlds,
  hasAutosave,
  onCreateWorld,
  onOpenWorld,
  onUpdateWorld,
  onDeleteWorld,
  onRecoverAuto,
  onImport,
  onOpenSettings,
  onUpdateSettings,
}: StartOverlayProps) {
  const [activeTab, setActiveTab] = useState<'new' | 'worlds'>(worlds.length > 0 ? 'worlds' : 'new');

  // Create world form state
  const [worldName, setWorldName] = useState('');
  const [worldMode, setWorldMode] = useState<WorldMode>('standard');
  const [worldGen, setWorldGen] = useState<WorldGenConfig>({ ...DEFAULT_WORLD_GEN });
  const [sizeMode, setSizeMode] = useState<'preset' | 'custom'>('preset');
  const [presetSize, setPresetSize] = useState(32);
  const [customW, setCustomW] = useState(40);
  const [customD, setCustomD] = useState(28);
  const [groundType, setGroundType] = useState(settings.groundType);
  const [withDemo, setWithDemo] = useState(false);

  // Edit world modal state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editIcon, setEditIcon] = useState<WorldIconId>('home');
  const [editColor, setEditColor] = useState('#ffc629');
  const [editCover, setEditCover] = useState<string | undefined>(undefined);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [uploadErr, setUploadErr] = useState<string | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  const clampedW = Math.max(8, Math.min(160, Math.round(customW || 32)));
  const clampedD = Math.max(8, Math.min(160, Math.round(customD || 32)));
  const targetW = sizeMode === 'preset' ? presetSize : clampedW;
  const targetD = sizeMode === 'preset' ? presetSize : clampedD;

  const startEditing = (w: WorldMeta) => {
    setEditingId(w.id);
    setEditName(w.name);
    setEditIcon(w.icon);
    setEditColor(w.accentColor);
    setEditCover(w.coverImage);
    setConfirmDeleteId(null);
    setUploadErr(null);
  };

  const handleCoverFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadErr(null);
    compressCoverImage(file)
      .then((dataUrl) => setEditCover(dataUrl))
      .catch(() => setUploadErr('Não foi possível usar essa imagem.'));
  };

  const handleSaveEdit = () => {
    if (!editingId) return;
    onUpdateWorld(editingId, {
      name: editName.trim() || 'Meu Mundo',
      icon: editIcon,
      accentColor: editColor,
      coverImage: editCover,
    });
    setEditingId(null);
  };

  const handleCreate = () => {
    const defaultLabel =
      worldMode === 'procedural'
        ? `Terra ${WORLD_TYPES.find((t) => t.id === worldGen.worldType)?.label ?? 'Procedural'}`
        : `Mundo ${targetW}×${targetD}`;
    onCreateWorld({
      name: worldName.trim() || defaultLabel,
      sizeX: targetW,
      sizeZ: targetD,
      groundType,
      icon: worldMode === 'procedural' ? 'mountain' : withDemo ? 'castle' : 'home',
      accentColor: worldMode === 'procedural' ? '#22c55e' : '#ffc629',
      withDemo,
      worldMode,
      worldGen: worldMode === 'procedural' ? worldGen : undefined,
    });
  };

  return (
    <div
      className="start-screen fixed inset-0 z-30 flex items-center pointer-events-none"
      style={{
        background:
          'linear-gradient(90deg, rgba(8,16,30,0.88) 0%, rgba(8,16,30,0.44) 40%, rgba(8,16,30,0.0) 70%)',
      }}
    >
      <section
        aria-label="Início"
        className="pointer-events-auto ml-3 sm:ml-8 w-[min(396px,calc(100vw-24px))] max-h-[calc(100vh-24px)] rounded-2xl border border-white/15 bg-[#0e192b]/95 text-[#f4f7fb] p-4 shadow-2xl flex flex-col gap-3 overflow-y-auto panel-scroll"
      >
        {/* Minimal brand mark (zero animation) */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center justify-center rounded-md bg-[#ffc629] px-2.5 py-0.5 font-display text-xl font-bold leading-tight text-[#101926] shadow-[inset_0_-3px_0_rgba(0,0,0,0.2)]">
                Oficina
              </span>
              <span className="inline-flex items-center justify-center rounded-md bg-[#e03131] px-2.5 py-0.5 font-display text-xl font-bold leading-tight text-white shadow-[inset_0_-3px_0_rgba(0,0,0,0.22)]">
                de Blocos
              </span>
            </div>
            <p className="text-[11px] text-slate-300 tabular-nums">
              {SHAPES.length} formas · {TEXTURES.length} texturas · Shaders &amp; Céu
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Abrir configurações"
            className="h-8 px-2.5 rounded-lg border border-white/15 bg-white/6 text-[11px] font-medium text-slate-100 flex items-center gap-1.5 hover:border-[#ffc629] hover:bg-white/12 cursor-pointer shrink-0"
          >
            <Settings className="w-3.5 h-3.5" />
            Ajustes
          </button>
        </div>

        {/* Editing a saved world */}
        {editingId ? (
          <div className="flex flex-col gap-3 pt-2 border-t border-white/10">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="inline-flex items-center gap-1 text-xs text-slate-300 hover:text-white cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Voltar
              </button>
              <span className="text-xs font-semibold text-[#ffc629]">Editar mundo</span>
            </div>

            {/* Cover preview & upload */}
            <div className="flex items-center gap-3">
              <div
                className="relative w-24 h-14 rounded-xl overflow-hidden border border-white/20 flex items-center justify-center shrink-0"
                style={{ backgroundColor: editColor }}
              >
                {editCover ? (
                  <img
                    src={editCover}
                    alt="Capa do mundo"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <WorldIcon id={editIcon} className="w-6 h-6 text-[#101926]" />
                )}
              </div>
              <div className="flex flex-col gap-1.5 flex-1 min-w-0">
                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleCoverFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => coverInputRef.current?.click()}
                  className="h-7 px-2.5 rounded-lg border border-white/15 bg-white/8 text-[11px] font-medium text-white flex items-center justify-center gap-1.5 hover:border-[#ffc629] cursor-pointer"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  Enviar capa (imagem)
                </button>
                {editCover && (
                  <button
                    type="button"
                    onClick={() => setEditCover(undefined)}
                    className="h-6 px-2 rounded-md text-[10px] text-slate-300 hover:text-white hover:bg-white/10 inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                    Usar ícone no lugar
                  </button>
                )}
              </div>
            </div>
            {uploadErr && <p className="text-[11px] text-rose-300">{uploadErr}</p>}

            {/* Name */}
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-400">Nome do mundo</span>
              <input
                type="text"
                maxLength={40}
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="h-8 px-2.5 rounded-lg border border-white/15 bg-white/8 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-[#ffc629]"
              />
            </label>

            {/* Icon picker */}
            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-400">Ícone</span>
              <div className="grid grid-cols-6 gap-1">
                {WORLD_ICONS.map((ic) => (
                  <button
                    key={ic.id}
                    type="button"
                    title={ic.label}
                    onClick={() => setEditIcon(ic.id)}
                    className={`h-8 rounded-lg flex items-center justify-center border cursor-pointer ${
                      editIcon === ic.id
                        ? 'border-[#ffc629] bg-[#ffc629] text-[#101926]'
                        : 'border-white/12 bg-white/6 text-slate-200 hover:bg-white/14'
                    }`}
                  >
                    <WorldIcon id={ic.id} className="w-4 h-4" />
                  </button>
                ))}
              </div>
            </div>

            {/* Accent colors */}
            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-400">Cor do ícone</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {WORLD_ACCENT_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Cor ${hex}`}
                    onClick={() => setEditColor(hex)}
                    className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                      editColor === hex ? 'border-white ring-2 ring-[#ffc629]' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleSaveEdit}
                className="flex-1 h-9 rounded-xl bg-[#ffc629] text-[#101926] text-xs font-semibold hover:bg-[#ffd154] cursor-pointer"
              >
                Salvar alterações
              </button>
              {confirmDeleteId === editingId ? (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteWorld(editingId);
                    setEditingId(null);
                    setConfirmDeleteId(null);
                  }}
                  className="h-9 px-3 rounded-xl bg-[#e03131] text-white text-xs font-semibold cursor-pointer"
                >
                  Confirmar
                </button>
              ) : (
                <button
                  type="button"
                  aria-label="Excluir mundo"
                  onClick={() => setConfirmDeleteId(editingId)}
                  className="h-9 w-9 rounded-xl border border-white/15 bg-white/6 text-rose-300 flex items-center justify-center hover:border-rose-400 hover:bg-rose-500/20 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Navigation Tabs: Meus Mundos / Novo Mundo */}
            <div className="grid grid-cols-2 gap-1 bg-white/6 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setActiveTab('worlds')}
                className={`h-8 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'worlds'
                    ? 'bg-[#ffc629] text-[#101926]'
                    : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <FolderOpen className="w-3.5 h-3.5" />
                Meus Mundos ({worlds.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('new')}
                className={`h-8 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'new'
                    ? 'bg-[#ffc629] text-[#101926]'
                    : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                Novo Mundo
              </button>
            </div>

            {/* Tab: Meus Mundos */}
            {activeTab === 'worlds' && (
              <div className="flex flex-col gap-2">
                {worlds.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/15 bg-white/4 px-4 py-6 text-center flex flex-col items-center gap-2">
                    <FolderOpen className="w-6 h-6 text-slate-400" />
                    <p className="text-xs text-slate-300">Nenhum mundo salvo ainda.</p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('new')}
                      className="h-8 px-3 rounded-lg bg-[#ffc629] text-[#101926] text-xs font-semibold cursor-pointer"
                    >
                      Criar primeiro mundo
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-1.5 max-h-[260px] overflow-y-auto panel-scroll pr-0.5">
                    {worlds.map((w) => (
                      <div
                        key={w.id}
                        className="flex items-center gap-2.5 p-2 rounded-xl border border-white/12 bg-white/6 hover:border-white/25"
                      >
                        <button
                          type="button"
                          onClick={() => onOpenWorld(w.id)}
                          className="w-14 h-11 rounded-lg overflow-hidden border border-white/15 flex items-center justify-center shrink-0 cursor-pointer"
                          style={{ backgroundColor: w.accentColor || '#ffc629' }}
                        >
                          {w.coverImage ? (
                            <img
                              src={w.coverImage}
                              alt={w.name}
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <WorldIcon id={w.icon} className="w-5 h-5 text-[#101926]" />
                          )}
                        </button>
                        <div className="flex-1 min-w-0">
                          <button
                            type="button"
                            onClick={() => onOpenWorld(w.id)}
                            className="text-xs font-semibold text-white truncate block text-left w-full hover:text-[#ffc629] cursor-pointer"
                          >
                            {w.name}
                          </button>
                          <div className="text-[10px] text-slate-400 tabular-nums truncate">
                            {w.mapSizeX}×{w.mapSizeZ} · {w.brickCount} peças
                          </div>
                          <div className="text-[9px] text-slate-500 truncate">
                            {formatWorldDate(w.updatedAt)}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            aria-label={`Editar ${w.name}`}
                            onClick={() => startEditing(w)}
                            className="w-7 h-7 rounded-lg border border-white/12 bg-white/6 text-slate-200 flex items-center justify-center hover:border-[#ffc629] hover:text-white cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Abrir ${w.name}`}
                            onClick={() => onOpenWorld(w.id)}
                            className="h-7 px-2.5 rounded-lg bg-[#ffc629] text-[#101926] text-[11px] font-semibold flex items-center gap-1 hover:bg-[#ffd154] cursor-pointer"
                          >
                            <Play className="w-3 h-3 fill-current" />
                            Abrir
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={onImport}
                    className="h-8 rounded-lg border border-white/15 bg-white/6 text-xs text-slate-100 flex items-center justify-center gap-1.5 hover:border-[#ffc629] hover:bg-white/12 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Importar JSON
                  </button>
                  {hasAutosave ? (
                    <button
                      type="button"
                      onClick={onRecoverAuto}
                      className="h-8 rounded-lg border border-amber-400/35 bg-amber-500/12 text-xs text-amber-200 flex items-center justify-center gap-1.5 hover:border-[#ffc629] cursor-pointer"
                    >
                      Recuperar auto
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActiveTab('new')}
                      className="h-8 rounded-lg border border-white/15 bg-white/6 text-xs text-slate-100 flex items-center justify-center gap-1.5 hover:border-[#ffc629] hover:bg-white/12 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Novo mapa
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Tab: Novo Mundo */}
            {activeTab === 'new' && (
              <div className="flex flex-col gap-2.5">
                <input
                  type="text"
                  maxLength={40}
                  value={worldName}
                  onChange={(e) => setWorldName(e.target.value)}
                  placeholder="Nome do mundo (ex.: Vila da Tarde)"
                  className="h-8.5 px-3 rounded-xl border border-white/15 bg-white/8 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-[#ffc629]"
                />

                {/* Mode Switcher: Oficina Padrão vs Mundo Procedural */}
                <div className="grid grid-cols-2 gap-1 bg-white/6 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setWorldMode('standard')}
                    className={`h-7 rounded-lg text-[11px] font-semibold cursor-pointer ${
                      worldMode === 'standard'
                        ? 'bg-[#ffc629] text-[#101926]'
                        : 'text-slate-300 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    Oficina Padrão
                  </button>
                  <button
                    type="button"
                    data-testid="mode-procedural-btn"
                    onClick={() => setWorldMode('procedural')}
                    className={`h-7 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                      worldMode === 'procedural'
                        ? 'bg-[#22c55e] text-[#081510]'
                        : 'text-slate-300 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <Mountain className="w-3.5 h-3.5" />
                    Mundo Procedural
                  </button>
                </div>

                {/* Preset vs Custom Size */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Tamanho
                    </span>
                    <button
                      type="button"
                      onClick={() => setSizeMode((m) => (m === 'preset' ? 'custom' : 'preset'))}
                      className="text-[11px] font-medium text-[#ffc629] hover:underline cursor-pointer"
                    >
                      {sizeMode === 'preset' ? 'Personalizar' : 'Usar prontos'}
                    </button>
                  </div>

                  {sizeMode === 'preset' ? (
                    <div className="grid grid-cols-5 gap-1">
                      {MAP_SIZES.map(({ size, label }) => {
                        const active = presetSize === size;
                        return (
                          <button
                            key={size}
                            type="button"
                            onClick={() => setPresetSize(size)}
                            className={
                              active
                                ? 'flex flex-col items-center justify-center rounded-xl bg-[#ffc629] px-1 py-1.5 text-[#101926] font-semibold cursor-pointer'
                                : 'flex flex-col items-center justify-center rounded-xl border border-white/15 bg-white/6 px-1 py-1.5 text-white hover:border-[#ffc629] cursor-pointer'
                            }
                          >
                            <span className="text-xs font-bold leading-none tabular-nums">{size}</span>
                            <span className="text-[9px] opacity-80 mt-0.5 truncate max-w-full">{label}</span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2 p-2 rounded-xl border border-white/12 bg-white/5">
                      <label className="flex flex-col gap-1">
                        <span className="text-[10px] text-slate-400">Largura (8–160)</span>
                        <input
                          type="number"
                          min={8}
                          max={160}
                          value={customW}
                          onChange={(e) => setCustomW(Number(e.target.value))}
                          className="h-8 px-2 rounded-lg border border-white/15 bg-[#0a1322] text-xs text-white tabular-nums focus:outline-none focus:border-[#ffc629]"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="text-[10px] text-slate-400">Profundidade (8–160)</span>
                        <input
                          type="number"
                          min={8}
                          max={160}
                          value={customD}
                          onChange={(e) => setCustomD(Number(e.target.value))}
                          className="h-8 px-2 rounded-lg border border-white/15 bg-[#0a1322] text-xs text-white tabular-nums focus:outline-none focus:border-[#ffc629]"
                        />
                      </label>
                    </div>
                  )}
                </div>

                {worldMode === 'standard' ? (
                  <div className="flex flex-col gap-2">
                    <div className="flex flex-col gap-1">
                      <span className="text-[10px] font-medium text-slate-400">Chão</span>
                      <div className="grid grid-cols-3 gap-1">
                        {GROUND_TYPES.map((g, idx) => (
                          <button
                            key={g.label}
                            type="button"
                            onClick={() => setGroundType(idx)}
                            className={`h-7 rounded-lg text-[10px] font-medium truncate px-1 cursor-pointer ${
                              groundType === idx
                                ? 'bg-[#ffc629] text-[#101926] font-semibold'
                                : 'border border-white/12 bg-white/6 text-slate-200 hover:bg-white/12'
                            }`}
                          >
                            {g.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-[10px] font-medium text-slate-400">Início</span>
                      <div className="grid grid-cols-2 gap-1">
                        <button
                          type="button"
                          onClick={() => setWithDemo(false)}
                          className={`h-7 rounded-lg text-[10px] font-medium cursor-pointer ${
                            !withDemo
                              ? 'bg-[#ffc629] text-[#101926] font-semibold'
                              : 'border border-white/12 bg-white/6 text-slate-200 hover:bg-white/12'
                          }`}
                        >
                          Terreno vazio
                        </button>
                        <button
                          type="button"
                          onClick={() => setWithDemo(true)}
                          className={`h-7 rounded-lg text-[10px] font-medium cursor-pointer ${
                            withDemo
                              ? 'bg-[#ffc629] text-[#101926] font-semibold'
                              : 'border border-white/12 bg-white/6 text-slate-200 hover:bg-white/12'
                          }`}
                        >
                          Vila de exemplo
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/6 p-2.5">
                    {/* Quick templates */}
                    <div className="grid grid-cols-3 gap-1">
                      {WORLD_TEMPLATES.map((tpl) => (
                        <button
                          key={tpl.label}
                          type="button"
                          onClick={() => setWorldGen((g) => ({ ...g, ...tpl.patch }))}
                          className="h-6 rounded-md border border-white/12 bg-white/8 text-[10px] font-medium text-slate-100 hover:border-[#22c55e] cursor-pointer truncate px-1"
                        >
                          {tpl.label}
                        </button>
                      ))}
                    </div>

                    {/* Seed */}
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-slate-300 w-9">Seed</span>
                      <input
                        type="number"
                        value={worldGen.seed}
                        onChange={(e) => setWorldGen((g) => ({ ...g, seed: Number(e.target.value) || 1 }))}
                        className="flex-1 h-7 px-2 rounded-lg border border-white/15 bg-[#0a1322] text-[11px] text-white tabular-nums focus:outline-none focus:border-[#22c55e]"
                      />
                      <button
                        type="button"
                        aria-label="Sortear seed"
                        onClick={() => setWorldGen((g) => ({ ...g, seed: Math.floor(Math.random() * 999999) }))}
                        className="h-7 w-7 rounded-lg border border-white/15 bg-white/8 flex items-center justify-center hover:border-[#22c55e] cursor-pointer"
                      >
                        <Dices className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* World type & Biome */}
                    <div className="grid grid-cols-2 gap-1.5">
                      <label className="flex flex-col gap-0.5">
                        <span className="text-[9px] text-slate-400">Tipo de terreno</span>
                        <select
                          value={worldGen.worldType}
                          onChange={(e) => setWorldGen((g) => ({ ...g, worldType: e.target.value as ProceduralWorldType }))}
                          className="h-7 px-1.5 rounded-lg border border-white/15 bg-[#0a1322] text-[11px] text-white focus:outline-none focus:border-[#22c55e]"
                        >
                          {WORLD_TYPES.map((t) => (
                            <option key={t.id} value={t.id}>{t.label}</option>
                          ))}
                        </select>
                      </label>
                      <label className="flex flex-col gap-0.5">
                        <span className="text-[9px] text-slate-400">Bioma</span>
                        <select
                          value={worldGen.biomePref}
                          onChange={(e) => setWorldGen((g) => ({ ...g, biomePref: e.target.value as BiomeId }))}
                          className="h-7 px-1.5 rounded-lg border border-white/15 bg-[#0a1322] text-[11px] text-white focus:outline-none focus:border-[#22c55e]"
                        >
                          <option value="auto">Automático (variado)</option>
                          {BIOME_DEFS.map((b) => (
                            <option key={b.id} value={b.id}>{b.label}</option>
                          ))}
                        </select>
                      </label>
                    </div>

                    {/* Terrain DNA Sliders */}
                    <div className="grid grid-cols-2 gap-2">
                      <label className="flex flex-col gap-0.5">
                        <div className="flex justify-between text-[9px] text-slate-300">
                          <span>Relevo</span>
                          <span className="tabular-nums">{worldGen.terrainScale.toFixed(1)}×</span>
                        </div>
                        <input
                          type="range"
                          min={0.5}
                          max={2.0}
                          step={0.1}
                          value={worldGen.terrainScale}
                          onChange={(e) => setWorldGen((g) => ({ ...g, terrainScale: Number(e.target.value) }))}
                          className="studio-slider"
                        />
                      </label>
                      <label className="flex flex-col gap-0.5">
                        <div className="flex justify-between text-[9px] text-slate-300">
                          <span>Nível água</span>
                          <span className="tabular-nums">{worldGen.seaLevel}</span>
                        </div>
                        <input
                          type="range"
                          min={6}
                          max={22}
                          step={1}
                          value={worldGen.seaLevel}
                          onChange={(e) => setWorldGen((g) => ({ ...g, seaLevel: Number(e.target.value) }))}
                          className="studio-slider"
                        />
                      </label>
                    </div>

                    {/* 3D Botanical Flora Style & Density */}
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[9px] text-slate-300">
                        <span>Vegetação & Modelos</span>
                        <span className="tabular-nums">{(worldGen.floraDensity ?? 1).toFixed(1)}×</span>
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        {(
                          [
                            ['3d', '3D Botânico'],
                            ['hybrid', 'Híbrido'],
                            ['lego', 'LEGO'],
                          ] as const
                        ).map(([id, label]) => {
                          const active = (worldGen.floraStyle ?? '3d') === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => setWorldGen((g) => ({ ...g, floraStyle: id }))}
                              className={`h-6 rounded-md text-[10px] font-semibold border cursor-pointer ${
                                active
                                  ? 'bg-[#22c55e] border-[#22c55e] text-[#081510]'
                                  : 'bg-white/6 border-white/12 text-slate-300 hover:bg-white/12'
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                      <input
                        type="range"
                        min={0.4}
                        max={1.8}
                        step={0.1}
                        value={worldGen.floraDensity ?? 1.0}
                        onChange={(e) => setWorldGen((g) => ({ ...g, floraDensity: Number(e.target.value) }))}
                        className="studio-slider"
                      />
                    </div>

                    {/* Feature Toggles */}
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          ['trees', 'Árvores'],
                          ['caves', 'Cavernas'],
                          ['ravines', 'Ravinas'],
                          ['structures', 'Estruturas'],
                          ['decor', 'Decoração'],
                          ['floatingIslands', 'Ilhas céu'],
                        ] as const
                      ).map(([key, label]) => {
                        const on = worldGen[key];
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setWorldGen((g) => ({ ...g, [key]: !g[key] }))}
                            className={`h-6 rounded-md text-[10px] font-medium border cursor-pointer ${
                              on
                                ? 'bg-[#22c55e]/25 border-[#22c55e] text-emerald-100'
                                : 'bg-white/5 border-white/10 text-slate-400'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Primary Create Button */}
                <button
                  type="button"
                  data-start="true"
                  onClick={handleCreate}
                  className={`w-full h-10 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer ${
                    worldMode === 'procedural'
                      ? 'bg-[#22c55e] text-[#081510] hover:bg-[#34d36c]'
                      : 'bg-[#ffc629] text-[#101926] hover:bg-[#ffd154]'
                  }`}
                >
                  <Play className="w-4 h-4 fill-current" />
                  {worldMode === 'procedural'
                    ? `Gerar mundo (${targetW}×${targetD})`
                    : `Criar e jogar (${targetW}×${targetD})`}
                </button>
              </div>
            )}

            {/* Quick Graphics & Time selectors */}
            <div className="flex flex-col gap-2 pt-2 border-t border-white/10">
              <div className="flex items-center gap-2">
                <span className="w-14 text-[11px] font-medium text-slate-400 shrink-0">Gráficos</span>
                <div className="grid grid-cols-3 gap-1 flex-1 bg-white/5 p-0.5 rounded-lg">
                  {QUALITY_PRESETS.map((p, idx) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => onUpdateSettings(p)}
                      className={`rounded-md py-1 text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                        settings.quality === idx
                          ? 'bg-[#ffc629] text-[#101926]'
                          : 'text-slate-300 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="w-14 text-[11px] font-medium text-slate-400 shrink-0">Horário</span>
                <div className="grid grid-cols-3 gap-1 flex-1 bg-white/5 p-0.5 rounded-lg">
                  {QUICK_TIMES.map((t) => {
                    const active = Math.abs(settings.hour - t.hour) < 1.3;
                    return (
                      <button
                        key={t.label}
                        type="button"
                        onClick={() => onUpdateSettings({ hour: t.hour })}
                        className={`rounded-md py-1 text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-[#ffc629] text-[#101926]'
                            : 'text-slate-300 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </>
        )}

        <p className="text-[10px] text-slate-400 leading-snug">
          Clique constrói · Direito gira · E inventário · Y ajustes · Tab caminha · C zoom 5×/10×/30×
        </p>
      </section>
    </div>
  );
}
