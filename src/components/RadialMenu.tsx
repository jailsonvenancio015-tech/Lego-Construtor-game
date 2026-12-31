import { useRef, useState } from 'react';
import {
  COLORS,
  STUD_STYLES,
  TEXTURE_GROUPS,
  TEXTURES,
  TOOLS,
} from '../core/catalog';
import { getTextureDataUrl } from '../core/textures';
import type { BrushState, StudStyle, TextureGroup, ToolId } from '../core/types';
import { ToolIcon } from './Icons';

interface RadialMenuProps {
  mode: 'tools' | 'textures';
  brush: BrushState;
  onSelectTool: (id: ToolId) => void;
  onSelectTexture: (texIdx: number) => void;
  onSelectColor: (hex: string) => void;
  onSelectStudStyle: (style: StudStyle) => void;
  onRotate: () => void;
  onTilt: () => void;
  onUndo: () => void;
  onSave: () => void;
  onOpenInventory: () => void;
  onToggleWalk: () => void;
  onClose: () => void;
}

interface RadItem {
  label: string;
  onClick: () => void;
  icon?: React.ReactNode;
  bg?: string;
  active?: boolean;
  img?: string;
}

export function RadialMenu({
  mode,
  brush,
  onSelectTool,
  onSelectTexture,
  onSelectColor,
  onSelectStudStyle,
  onRotate,
  onTilt,
  onUndo,
  onSave,
  onOpenInventory,
  onToggleWalk,
  onClose,
}: RadialMenuProps) {
  const [pos, setPos] = useState({ x: window.innerWidth / 2 - 170, y: window.innerHeight / 2 - 170 });
  const [subMenu, setSubMenu] = useState<string | null>(
    mode === 'textures' ? 'tex-groups' : null
  );
  const dragRef = useRef<{ ox: number; oy: number; moved: boolean } | null>(null);

  const buildItems = (): { title: string; items: RadItem[]; back: string | null } => {
    if (subMenu === 'tex-groups') {
      return {
        title: TEXTURES[brush.t]?.name ?? 'Texturas',
        back: mode === 'textures' ? null : null,
        items: [
          ...TEXTURE_GROUPS.map((g) => ({
            label: g.split(' ')[0],
            onClick: () => setSubMenu(`tex:${g}`),
            img: getTextureDataUrl(TEXTURES.find((t) => t.group === g)?.index ?? 0),
          })),
          {
            label: 'Cores',
            onClick: () => setSubMenu('colors'),
          },
        ],
      };
    }

    if (subMenu?.startsWith('tex:')) {
      const group = subMenu.slice(4) as TextureGroup;
      const list = TEXTURES.filter((t) => t.group === group).slice(0, 14);
      return {
        title: group.split(' ')[0],
        back: 'tex-groups',
        items: list.map((t) => ({
          label: t.name.slice(0, 10),
          onClick: () => onSelectTexture(t.index),
          img: getTextureDataUrl(t.index),
          active: brush.t === t.index,
        })),
      };
    }

    if (subMenu === 'colors') {
      return {
        title: 'Cores',
        back: mode === 'textures' ? 'tex-groups' : null,
        items: COLORS.slice(0, 16).map((hex) => ({
          label: '',
          bg: hex,
          active: brush.c.toLowerCase() === hex.toLowerCase(),
          onClick: () => onSelectColor(hex),
        })),
      };
    }

    if (subMenu === 'tools-area') {
      return {
        title: 'Área',
        back: null,
        items: TOOLS.filter((t) => t.group === 'Área').map((t) => ({
          label: t.label.split(' ')[0],
          icon: <ToolIcon id={t.id} className="w-4 h-4" />,
          onClick: () => {
            onSelectTool(t.id);
            onClose();
          },
        })),
      };
    }

    if (subMenu === 'tools-shapes') {
      return {
        title: 'Formas',
        back: null,
        items: TOOLS.filter((t) => t.group === 'Formas')
          .slice(0, 12)
          .map((t) => ({
            label: t.label.split(' ')[0],
            icon: <ToolIcon id={t.id} className="w-4 h-4" />,
            onClick: () => {
              onSelectTool(t.id);
              onClose();
            },
          })),
      };
    }

    if (subMenu === 'studs') {
      return {
        title: 'Encaixe',
        back: null,
        items: STUD_STYLES.map((st) => ({
          label: st.label.split(' ')[0],
          active: brush.e === st.id,
          onClick: () => onSelectStudStyle(st.id),
        })),
      };
    }

    return {
      title: 'Menu (T)',
      back: null,
      items: [
        { label: 'Construir', icon: <ToolIcon id="build" />, onClick: () => { onSelectTool('build'); onClose(); } },
        { label: 'Apagar', icon: <ToolIcon id="erase" />, onClick: () => { onSelectTool('erase'); onClose(); } },
        { label: 'Pintar', icon: <ToolIcon id="paint" />, onClick: () => { onSelectTool('paint'); onClose(); } },
        { label: 'Área', onClick: () => setSubMenu('tools-area') },
        { label: 'Formas', onClick: () => setSubMenu('tools-shapes') },
        { label: 'Texturas', onClick: () => setSubMenu('tex-groups') },
        { label: 'Cores', onClick: () => setSubMenu('colors') },
        { label: 'Encaixe', onClick: () => setSubMenu('studs') },
        { label: 'Girar', onClick: onRotate },
        { label: 'Inclinar', onClick: onTilt },
        { label: 'Inventário', onClick: () => { onClose(); onOpenInventory(); } },
        { label: 'Caminhar', onClick: () => { onClose(); onToggleWalk(); } },
        { label: 'Desfazer', onClick: onUndo },
        { label: 'Salvar', onClick: onSave },
      ],
    };
  };

  const { title, items, back } = buildItems();
  const radius = items.length > 10 ? 132 : 122;

  return (
    <div
      className="fixed z-40 w-[340px] h-[340px]"
      style={{
        left: Math.max(8, Math.min(window.innerWidth - 348, pos.x)),
        top: Math.max(8, Math.min(window.innerHeight - 348, pos.y)),
      }}
    >
      {/* Draggable Center Hub */}
      <button
        type="button"
        onPointerDown={(e) => {
          dragRef.current = { ox: e.clientX - pos.x, oy: e.clientY - pos.y, moved: false };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!dragRef.current) return;
          const nx = e.clientX - dragRef.current.ox;
          const ny = e.clientY - dragRef.current.oy;
          if (Math.hypot(nx - pos.x, ny - pos.y) > 4) dragRef.current.moved = true;
          setPos({ x: nx, y: ny });
        }}
        onPointerUp={() => {
          const moved = dragRef.current?.moved;
          dragRef.current = null;
          if (!moved) {
            if (back) setSubMenu(back);
            else onClose();
          }
        }}
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-22 h-22 rounded-full bg-[var(--accent)] text-[var(--accent-ink)] font-display font-bold text-xs shadow-xl border-2 border-black/15 cursor-move flex flex-col items-center justify-center px-2 text-center leading-tight"
      >
        <span>{back ? `← ${title}` : title}</span>
        <span className="text-[9px] font-sans opacity-75 mt-0.5">{back ? 'Voltar' : 'Fechar'}</span>
      </button>

      {/* Ring Items */}
      {items.map((item, idx) => {
        const angle = (idx / items.length) * Math.PI * 2 - Math.PI / 2;
        const x = 170 + Math.cos(angle) * radius;
        const y = 170 + Math.sin(angle) * radius;
        const sizeClass = item.bg ? 'w-11 h-11 rounded-full' : items.length > 10 ? 'w-14 h-12 rounded-2xl' : 'w-16 h-14 rounded-2xl';
        return (
          <button
            key={`${idx}-${item.label}`}
            type="button"
            onClick={item.onClick}
            aria-label={item.label || item.bg || 'Item'}
            style={{ left: x, top: y, backgroundColor: item.bg }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 ${sizeClass} border shadow-md flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer px-1 ${
              item.bg
                ? item.active
                  ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]'
                  : 'border-white/50'
                : item.active
                ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)]'
                : 'bg-[var(--surface-solid)] text-[var(--ink)] border-[var(--border)] hover:border-[var(--accent)]'
            }`}
          >
            {item.img && (
              <img
                src={item.img}
                alt=""
                className="w-6 h-6 rounded-full border border-black/15 object-cover"
                referrerPolicy="no-referrer"
              />
            )}
            {item.icon}
            {item.label && <span className="truncate max-w-full leading-none">{item.label}</span>}
          </button>
        );
      })}
    </div>
  );
}
