import { useState } from 'react';
import { Castle, Dices, Hammer, Layers, X } from 'lucide-react';
import { STRUCTURE_KINDS, STRUCTURE_PALETTES } from '../core/structures';
import type { StructureKind, StructureOptions } from '../core/types';

interface StructureModalProps {
  onBuild: (opts: StructureOptions) => void;
  onFlatten: (radius: number) => void;
  onClose: () => void;
}

export function StructureModal({ onBuild, onFlatten, onClose }: StructureModalProps) {
  const [kind, setKind] = useState<StructureKind>('castle');
  const [size, setSize] = useState(2);
  const [paletteIdx, setPaletteIdx] = useState(0);
  const [moat, setMoat] = useState(false);
  const [ruin, setRuin] = useState(false);
  const [mirror, setMirror] = useState(false);
  const [rot, setRot] = useState<0 | 1 | 2 | 3>(0);
  const [seed, setSeed] = useState(1024);

  const pal = STRUCTURE_PALETTES[paletteIdx] ?? STRUCTURE_PALETTES[0];

  return (
    <aside
      aria-label="Construtor de estruturas"
      className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-40 w-[min(420px,calc(100vw-20px))] max-h-[calc(100vh-24px)] rounded-2xl border border-[var(--border)] bg-[var(--surface-solid)] text-[var(--ink)] shadow-2xl flex flex-col overflow-hidden"
    >
      <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Castle className="w-4 h-4 text-[var(--accent)]" />
          <h2 className="font-display text-base font-bold leading-none">
            Estruturas LEGO (F7)
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar estruturas"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-4 overflow-y-auto panel-scroll flex flex-col gap-3">
        {/* Kind picker */}
        <div className="grid grid-cols-3 gap-1.5">
          {STRUCTURE_KINDS.map((k) => {
            const active = kind === k.id;
            return (
              <button
                key={k.id}
                type="button"
                title={k.desc}
                onClick={() => setKind(k.id)}
                className={`h-9 rounded-xl text-xs font-semibold border cursor-pointer ${
                  active
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)]'
                    : 'bg-[var(--surface-muted)] text-[var(--ink)] border-[var(--border)] hover:border-[var(--accent)]'
                }`}
              >
                {k.label}
              </button>
            );
          })}
        </div>

        {/* Size & Rotation */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-medium text-[var(--ink-muted)]">Tamanho</span>
              <span className="text-xs font-bold tabular-nums">{size}/5</span>
            </div>
            <input
              type="range"
              min={1}
              max={5}
              step={1}
              value={size}
              onChange={(e) => setSize(Number(e.target.value))}
              className="studio-slider"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-medium text-[var(--ink-muted)]">Rotação</span>
              <span className="text-xs font-bold tabular-nums">{rot * 90}°</span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {([0, 1, 2, 3] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRot(r)}
                  className={`h-7 rounded-lg text-[10px] font-semibold cursor-pointer ${
                    rot === r
                      ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                      : 'bg-[var(--surface-muted)] text-[var(--ink)]'
                  }`}
                >
                  {r * 90}°
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Palette picker (24 palettes) */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[var(--ink-muted)]">Paleta</span>
            <span className="text-[11px] font-semibold text-[var(--ink)]">{pal.name}</span>
          </div>
          <div className="grid grid-cols-8 gap-1">
            {STRUCTURE_PALETTES.map((p, idx) => (
              <button
                key={p.name}
                type="button"
                title={p.name}
                onClick={() => setPaletteIdx(idx)}
                className={`h-7 rounded-lg border-2 overflow-hidden flex cursor-pointer ${
                  paletteIdx === idx
                    ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/60'
                    : 'border-black/20'
                }`}
              >
                <span className="flex-1 h-full" style={{ backgroundColor: p.wall }} />
                <span className="flex-1 h-full" style={{ backgroundColor: p.roof }} />
              </button>
            ))}
          </div>
        </div>

        {/* Toggles */}
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => setMoat((v) => !v)}
            className={`h-8 rounded-xl text-[11px] font-semibold border cursor-pointer ${
              moat
                ? 'bg-sky-500/25 border-sky-400 text-sky-300'
                : 'bg-[var(--surface-muted)] border-[var(--border)] text-[var(--ink-muted)]'
            }`}
          >
            Fosso água
          </button>
          <button
            type="button"
            onClick={() => setRuin((v) => !v)}
            className={`h-8 rounded-xl text-[11px] font-semibold border cursor-pointer ${
              ruin
                ? 'bg-amber-500/25 border-amber-400 text-amber-300'
                : 'bg-[var(--surface-muted)] border-[var(--border)] text-[var(--ink-muted)]'
            }`}
          >
            Ruína
          </button>
          <button
            type="button"
            onClick={() => setMirror((v) => !v)}
            className={`h-8 rounded-xl text-[11px] font-semibold border cursor-pointer ${
              mirror
                ? 'bg-emerald-500/25 border-emerald-400 text-emerald-300'
                : 'bg-[var(--surface-muted)] border-[var(--border)] text-[var(--ink-muted)]'
            }`}
          >
            Espelhar
          </button>
        </div>

        {/* Seed */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-medium text-[var(--ink-muted)] w-12">Seed</span>
          <input
            type="number"
            value={seed}
            onChange={(e) => setSeed(Number(e.target.value) || 0)}
            className="flex-1 h-8 px-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] text-xs tabular-nums focus:outline-none focus:border-[var(--accent)]"
          />
          <button
            type="button"
            aria-label="Sortear seed"
            onClick={() => setSeed(Math.floor(Math.random() * 99999))}
            className="h-8 w-8 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] flex items-center justify-center hover:border-[var(--accent)] cursor-pointer"
          >
            <Dices className="w-4 h-4" />
          </button>
        </div>

        {/* Actions */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() => onFlatten(8 + size * 2)}
            className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] text-xs font-semibold text-[var(--ink)] flex items-center justify-center gap-1.5 hover:border-[var(--accent)] cursor-pointer"
          >
            <Layers className="w-4 h-4" />
            Aplainar área
          </button>
          <button
            type="button"
            data-testid="build-structure-btn"
            onClick={() => {
              onBuild({ kind, size, paletteIdx, moat, ruin, mirror, rot, seed });
              onClose();
            }}
            className="h-10 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold flex items-center justify-center gap-1.5 hover:brightness-105 cursor-pointer"
          >
            <Hammer className="w-4 h-4" />
            Construir agora
          </button>
        </div>
      </div>
    </aside>
  );
}
