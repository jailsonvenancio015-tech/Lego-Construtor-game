import { useEffect, useMemo, useState } from 'react';
import { Search, Star, Trash2, X } from 'lucide-react';
import {
  COLORS,
  PREFABS,
  SHAPE_CATEGORIES,
  SHAPES,
  STUD_STYLES,
  TEXTURE_GROUPS,
  TEXTURES,
} from '../core/catalog';
import { getFloraThumbnail, warmFloraThumbnails } from '../core/floraThumbnails';
import { getTextureDataUrl } from '../core/textures';
import { getShapeThumbnail, warmThumbnails } from '../core/thumbnails';
import type {
  BrushState,
  InventoryTab,
  ProceduralPropKind,
  StudStyle,
  TextureGroup,
  TreeSpecies,
} from '../core/types';
import { FLORA_CATALOG, type FloraCatalogItem } from '../engine/proceduralAssets';

interface InventoryModalProps {
  brush: BrushState;
  activeFlora?: { kind: TreeSpecies | ProceduralPropKind; category: 'tree' | 'prop'; yaw: number } | null;
  favorites: number[];
  recents: number[];
  onToggleFavorite: (shapeIndex: number) => void;
  onSelectShape: (shapeIndex: number) => void;
  onSelectFlora?: (kind: TreeSpecies | ProceduralPropKind, category: 'tree' | 'prop') => void;
  onClearFlora?: () => void;
  onSelectTexture: (texIndex: number) => void;
  onSelectColor: (color: string) => void;
  onSelectStudStyle: (style: StudStyle) => void;
  onLoadPrefab: (name: string) => void;
  onClose: () => void;
}

type NatureFilter = 'Todos' | FloraCatalogItem['group'] | 'Blocos LEGO';

const NATURE_FILTERS: ReadonlyArray<NatureFilter> = [
  'Todos',
  'Árvores',
  'Plantas',
  'Rochas',
  'Objetos',
  'Blocos LEGO',
];

const SIDEBAR_TABS: InventoryTab[] = [
  'Favoritos',
  'Recentes',
  ...SHAPE_CATEGORIES,
  'Modelos',
  'Texturas',
  'Cores',
  'Encaixe',
];

export function InventoryModal({
  brush,
  activeFlora,
  favorites,
  recents,
  onToggleFavorite,
  onSelectShape,
  onSelectFlora,
  onClearFlora,
  onSelectTexture,
  onSelectColor,
  onSelectStudStyle,
  onLoadPrefab,
  onClose,
}: InventoryModalProps) {
  const [tab, setTab] = useState<InventoryTab>('Blocos');
  const [natureFilter, setNatureFilter] = useState<NatureFilter>('Todos');
  const [query, setQuery] = useState('');
  const [texGroup, setTexGroup] = useState<TextureGroup | 'Todas'>('Todas');
  const [, setThumbTick] = useState(0);

  const visibleShapeIndices = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q) {
      return SHAPES.map((_, i) => i).filter((i) => SHAPES[i].n.toLowerCase().includes(q));
    }
    if (tab === 'Favoritos') return favorites;
    if (tab === 'Recentes') return recents;
    if (SHAPE_CATEGORIES.includes(tab as (typeof SHAPE_CATEGORIES)[number])) {
      return SHAPES.map((_, i) => i).filter((i) => SHAPES[i].cat === tab);
    }
    return [];
  }, [query, tab, favorites, recents]);

  const visibleFlora = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q) {
      return FLORA_CATALOG.filter(
        (m) =>
          m.label.toLowerCase().includes(q) ||
          m.desc.toLowerCase().includes(q) ||
          m.group.toLowerCase().includes(q)
      );
    }
    if (tab !== 'Natureza') return [];
    if (natureFilter === 'Blocos LEGO') return [];
    if (natureFilter === 'Todos') return FLORA_CATALOG;
    return FLORA_CATALOG.filter((m) => m.group === natureFilter);
  }, [query, tab, natureFilter]);

  const visibleTextures = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TEXTURES.filter((t) => {
      if (q) return t.name.toLowerCase().includes(q) || t.group.toLowerCase().includes(q);
      if (texGroup === 'Todas') return true;
      return t.group === texGroup;
    });
  }, [query, texGroup]);

  useEffect(() => {
    if (visibleShapeIndices.length > 0) {
      warmThumbnails(visibleShapeIndices.slice(0, 60), () => setThumbTick((v) => v + 1));
    }
  }, [visibleShapeIndices]);

  useEffect(() => {
    if (tab === 'Natureza' || visibleFlora.length > 0) {
      warmFloraThumbnails(() => setThumbTick((v) => v + 1));
    }
  }, [tab, visibleFlora.length]);

  const isSearching = query.trim().length > 0;
  const showLegoInNature = natureFilter === 'Todos' || natureFilter === 'Blocos LEGO';

  const renderFloraCard = (item: FloraCatalogItem) => {
    const active = activeFlora?.kind === item.id && activeFlora?.category === item.category;
    const thumb = getFloraThumbnail(item.id, item.category);
    return (
      <button
        key={`${item.category}:${item.id}`}
        type="button"
        title={`${item.label} — ${item.desc}`}
        onClick={() => {
          onSelectFlora?.(item.id, item.category);
          onClose();
        }}
        className={`relative flex flex-col items-center gap-1 rounded-xl border p-1.5 text-[11px] font-medium cursor-pointer transition-colors ${
          active
            ? 'border-[#22c55e] bg-[#22c55e]/20 ring-1 ring-[#22c55e]'
            : 'border-[var(--border)] bg-[var(--surface-muted)] hover:border-[#22c55e]'
        }`}
      >
        <span className="absolute right-1.5 top-1 text-[8px] font-bold px-1 rounded bg-[#22c55e]/20 text-emerald-500">
          3D
        </span>
        {thumb ? (
          <img
            src={thumb}
            alt={item.label}
            className="w-14 h-14 object-contain pointer-events-none"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div
            className="w-14 h-14 rounded-lg border border-black/15 flex items-center justify-center text-[9px] font-bold text-white/90"
            style={{ backgroundColor: item.color }}
          >
            3D
          </div>
        )}
        <span className="text-center leading-tight line-clamp-2">{item.label}</span>
      </button>
    );
  };

  const renderShapeCard = (idx: number) => {
    const shape = SHAPES[idx];
    const active = !activeFlora && brush.s === idx;
    const fav = favorites.includes(idx);
    const thumb = getShapeThumbnail(idx);
    return (
      <button
        key={shape.id}
        type="button"
        onClick={() => onSelectShape(idx)}
        onContextMenu={(e) => {
          e.preventDefault();
          onToggleFavorite(idx);
        }}
        title={`${shape.n} (${shape.w}×${shape.d}, alt. ${shape.h})`}
        className={`relative flex flex-col items-center gap-1 rounded-xl border p-1.5 text-[11px] font-medium cursor-pointer transition-colors ${
          active
            ? 'border-[var(--accent)] bg-[var(--accent)]/20 ring-1 ring-[var(--accent)]'
            : 'border-[var(--border)] bg-[var(--surface-muted)] hover:border-[var(--border-strong)]'
        }`}
      >
        {fav && (
          <Star className="w-3 h-3 text-[#ffc629] fill-[#ffc629] absolute right-1.5 top-1.5" />
        )}
        {thumb ? (
          <img
            src={thumb}
            alt={shape.n}
            className="w-14 h-14 object-contain pointer-events-none"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="w-14 h-14 rounded-lg bg-[var(--surface-hover)] flex items-center justify-center text-[10px] text-[var(--ink-muted)]">
            {shape.w}×{shape.d}
          </div>
        )}
        <span className="text-center leading-tight line-clamp-2">{shape.n}</span>
      </button>
    );
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 bg-black/45"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-label="Inventário de peças"
        className="w-[min(820px,96vw)] h-[min(600px,86vh)] rounded-2xl border border-[var(--border)] bg-[var(--surface-solid)] text-[var(--ink)] shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header + search */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--border)]">
          <h2 className="font-display text-lg font-bold shrink-0">Inventário</h2>
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar peça, árvore, planta ou textura..."
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>
          <span className="hidden sm:inline text-[11px] text-[var(--ink-muted)] tabular-nums shrink-0">
            {SHAPES.length} formas · {FLORA_CATALOG.length} 3D · {TEXTURES.length} texturas
          </span>
          <button
            type="button"
            aria-label="Fechar inventário"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-1 min-h-0">
          {/* Category Sidebar */}
          <nav
            aria-label="Categorias do inventário"
            className="w-36 sm:w-44 border-r border-[var(--border)] p-2 overflow-y-auto panel-scroll flex flex-col gap-0.5 shrink-0"
          >
            {SIDEBAR_TABS.map((item) => {
              const active = !isSearching && tab === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setTab(item);
                  }}
                  className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap truncate transition-colors cursor-pointer flex items-center justify-between gap-1 ${
                    active
                      ? 'bg-[var(--accent)] text-[var(--accent-ink)] font-semibold'
                      : 'text-[var(--ink)] hover:bg-[var(--surface-hover)]'
                  }`}
                >
                  <span className="truncate">{item}</span>
                  {item === 'Natureza' && (
                    <span
                      className={`text-[9px] font-bold px-1 rounded tabular-nums shrink-0 ${
                        active ? 'bg-black/15' : 'bg-[#22c55e]/20 text-emerald-500'
                      }`}
                    >
                      {FLORA_CATALOG.length}+
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Items Grid */}
          <div className="flex-1 overflow-y-auto panel-scroll p-3">
            {!isSearching && tab === 'Natureza' ? (
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1">
                    {NATURE_FILTERS.map((f) => {
                      const count =
                        f === 'Todos'
                          ? FLORA_CATALOG.length + visibleShapeIndices.length
                          : f === 'Blocos LEGO'
                          ? visibleShapeIndices.length
                          : FLORA_CATALOG.filter((m) => m.group === f).length;
                      return (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setNatureFilter(f)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer tabular-nums ${
                            natureFilter === f
                              ? 'bg-[#22c55e] text-[#081510] font-semibold'
                              : 'bg-[var(--surface-muted)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                          }`}
                        >
                          {f} ({count})
                        </button>
                      );
                    })}
                  </div>
                  {onClearFlora && (
                    <button
                      type="button"
                      onClick={onClearFlora}
                      title="Remover árvores e modelos 3D colocados manualmente"
                      className="h-7 px-2 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] text-[10px] font-semibold text-[var(--danger)] flex items-center gap-1 hover:border-[var(--danger)] cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3 h-3" />
                      Limpar extras
                    </button>
                  )}
                </div>

                {visibleFlora.length > 0 && (
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                      Modelos 3D — clique para posicionar onde quiser (F gira · Esc cancela)
                    </span>
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2">
                      {visibleFlora.map(renderFloraCard)}
                    </div>
                  </div>
                )}

                {showLegoInNature && visibleShapeIndices.length > 0 && (
                  <div className="flex flex-col gap-1.5 pt-1">
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                      Peças LEGO de natureza
                    </span>
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(94px,1fr))] gap-2">
                      {visibleShapeIndices.map(renderShapeCard)}
                    </div>
                  </div>
                )}
              </div>
            ) : !isSearching && tab === 'Texturas' ? (
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap gap-1">
                  {(['Todas', ...TEXTURE_GROUPS] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setTexGroup(g)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer ${
                        texGroup === g
                          ? 'bg-[var(--accent)] text-[var(--accent-ink)] font-semibold'
                          : 'bg-[var(--surface-muted)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-2">
                  {visibleTextures.map((t) => {
                    const active = brush.t === t.index;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onSelectTexture(t.index)}
                        className={`flex flex-col items-center gap-1 rounded-xl border p-1.5 text-[11px] font-medium cursor-pointer transition-colors ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent)]/20 ring-1 ring-[var(--accent)]'
                            : 'border-[var(--border)] bg-[var(--surface-muted)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <img
                          src={getTextureDataUrl(t.index)}
                          alt={t.name}
                          className="w-12 h-12 rounded-lg object-cover border border-black/15"
                          style={{ backgroundColor: t.defaultColor ?? brush.c }}
                          referrerPolicy="no-referrer"
                        />
                        <span className="text-center leading-tight line-clamp-2">{t.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : !isSearching && tab === 'Cores' ? (
              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-[repeat(auto-fill,minmax(64px,1fr))] gap-2">
                  {COLORS.map((hex) => {
                    const active = brush.c.toLowerCase() === hex.toLowerCase();
                    return (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Cor ${hex}`}
                        onClick={() => onSelectColor(hex)}
                        className={`h-14 rounded-xl border-2 cursor-pointer transition-transform hover:scale-105 ${
                          active ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]' : 'border-black/20'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    );
                  })}
                </div>
                <label className="flex items-center gap-3 p-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] cursor-pointer w-fit">
                  <input
                    type="color"
                    value={brush.c}
                    onChange={(e) => onSelectColor(e.target.value)}
                    className="w-10 h-8 rounded border border-[var(--border)] cursor-pointer bg-transparent"
                  />
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold">Cor personalizada</span>
                    <span className="text-[11px] text-[var(--ink-muted)] tabular-nums uppercase">
                      {brush.c}
                    </span>
                  </div>
                </label>
              </div>
            ) : !isSearching && tab === 'Encaixe' ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {STUD_STYLES.map((st) => {
                  const active = brush.e === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => onSelectStudStyle(st.id)}
                      className={`p-4 rounded-xl border text-center text-xs font-semibold cursor-pointer ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent)]/20 ring-1 ring-[var(--accent)]'
                          : 'border-[var(--border)] bg-[var(--surface-muted)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      {st.label}
                    </button>
                  );
                })}
              </div>
            ) : !isSearching && tab === 'Modelos' ? (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-2">
                {Object.keys(PREFABS).map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => {
                      onLoadPrefab(name);
                      onClose();
                    }}
                    className="p-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] text-left hover:border-[var(--accent)] hover:bg-[var(--surface-hover)] cursor-pointer flex flex-col gap-1"
                  >
                    <span className="text-sm font-semibold">{name}</span>
                    <span className="text-[11px] text-[var(--ink-muted)]">Modelo pronto</span>
                  </button>
                ))}
              </div>
            ) : (
              <>
                {visibleShapeIndices.length === 0 && visibleFlora.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-[var(--ink-muted)]">
                    {tab === 'Favoritos'
                      ? 'Clique com o botão direito em qualquer peça para favoritar.'
                      : tab === 'Recentes'
                      ? 'Nenhuma peça usada recentemente ainda.'
                      : 'Nenhuma peça ou modelo encontrado.'}
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {isSearching && visibleFlora.length > 0 && (
                      <div className="flex flex-col gap-1.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                          Natureza 3D ({visibleFlora.length})
                        </span>
                        <div className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2">
                          {visibleFlora.map(renderFloraCard)}
                        </div>
                      </div>
                    )}
                    {visibleShapeIndices.length > 0 && (
                      <div className="flex flex-col gap-1.5">
                        {isSearching && (
                          <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                            Peças LEGO ({visibleShapeIndices.length})
                          </span>
                        )}
                        <div className="grid grid-cols-[repeat(auto-fill,minmax(94px,1fr))] gap-2">
                          {visibleShapeIndices.map(renderShapeCard)}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
