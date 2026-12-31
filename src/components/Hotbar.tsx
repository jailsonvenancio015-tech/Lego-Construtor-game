import { useEffect, useState } from 'react';
import { SHAPES } from '../core/catalog';
import { getShapeThumbnail, warmThumbnails } from '../core/thumbnails';

interface HotbarProps {
  hotbar: number[];
  activeSlot: number;
  brushColor: string;
  uiScale: number;
  onSelectSlot: (idx: number) => void;
  onOpenInventory: () => void;
}

export function Hotbar({
  hotbar,
  activeSlot,
  brushColor,
  uiScale,
  onSelectSlot,
  onOpenInventory,
}: HotbarProps) {
  const [, setTick] = useState(0);

  useEffect(() => {
    warmThumbnails(hotbar, () => setTick((v) => v + 1));
  }, [hotbar]);

  return (
    <div
      className="fixed bottom-2.5 left-1/2 z-20 flex items-center gap-1 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-lg max-w-[96vw] overflow-x-auto"
      style={{ transform: `translateX(-50%) scale(${uiScale})`, transformOrigin: 'bottom center' }}
    >
      {hotbar.map((shapeIdx, i) => {
        const shape = SHAPES[shapeIdx] ?? SHAPES[0];
        const thumb = getShapeThumbnail(shapeIdx);
        const active = i === activeSlot;
        return (
          <button
            key={`${i}-${shapeIdx}`}
            type="button"
            title={`${i + 1}: ${shape.n}`}
            aria-label={`Slot ${i + 1}: ${shape.n}`}
            onClick={(e) => {
              onSelectSlot(i);
              e.currentTarget.blur();
            }}
            className={`relative w-12 h-12 sm:w-[54px] sm:h-[54px] rounded-xl border flex flex-col items-center justify-center shrink-0 transition-colors cursor-pointer ${
              active
                ? 'border-[var(--accent)] bg-[var(--accent)]/20 ring-2 ring-[var(--accent)]'
                : 'border-[var(--border)] bg-[var(--surface-muted)] hover:border-[var(--border-strong)]'
            }`}
          >
            <span className="absolute left-1.5 top-0.5 text-[10px] font-bold text-[var(--ink-muted)] tabular-nums">
              {i + 1}
            </span>
            {thumb ? (
              <img
                src={thumb}
                alt={shape.n}
                className="w-10 h-10 object-contain pointer-events-none"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="text-[9px] text-[var(--ink-muted)] px-1 text-center leading-tight">
                {shape.n}
              </span>
            )}
            {active && (
              <span
                className="absolute right-1 bottom-1 w-2.5 h-2.5 rounded-full border border-black/30"
                style={{ backgroundColor: brushColor }}
                aria-hidden="true"
              />
            )}
          </button>
        );
      })}
      <button
        type="button"
        title="Abrir inventário (E)"
        aria-label="Abrir inventário"
        onClick={(e) => {
          onOpenInventory();
          e.currentTarget.blur();
        }}
        className="w-10 h-12 sm:h-[54px] rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] text-[11px] font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)] hover:border-[var(--accent)] cursor-pointer shrink-0"
      >
        +
      </button>
    </div>
  );
}
