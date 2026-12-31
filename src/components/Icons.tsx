import {
  ArrowDown,
  ArrowUp,
  Box,
  Castle,
  Circle,
  ClipboardPaste,
  Columns3,
  Copy,
  Eraser,
  FlipHorizontal2,
  Frame,
  Globe,
  Grid2x2,
  Layers,
  Minus,
  Move,
  PaintBucket,
  Paintbrush,
  Pipette,
  Plus,
  Pyramid,
  RefreshCw,
  RotateCw,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Square,
  SquareDashed,
  TrendingUp,
  Triangle,
  Undo2,
  Redo2,
  Wallpaper,
  Waypoints,
  Building2,
  Compass,
  Flame,
  Heart,
  Home,
  Moon,
  Mountain,
  Star,
  Sun,
  Trees,
} from 'lucide-react';
import { CROSSHAIRS } from '../core/catalog';
import type { ToolId, WorldIconId } from '../core/types';

export function ToolIcon({ id, className = 'w-4 h-4' }: { id: ToolId; className?: string }) {
  switch (id) {
    case 'build':
      return <Box className={className} />;
    case 'erase':
      return <Eraser className={className} />;
    case 'paint':
      return <Paintbrush className={className} />;
    case 'eyedrop':
      return <Pipette className={className} />;
    case 'move':
      return <Move className={className} />;
    case 'rotatePiece':
      return <RotateCw className={className} />;
    case 'line':
      return <Minus className={className} />;
    case 'area':
      return <Square className={className} />;
    case 'wall':
      return <Columns3 className={className} />;
    case 'column':
      return <Layers className={className} />;
    case 'frameRect':
      return <Frame className={className} />;
    case 'room':
      return <Home className={className} />;
    case 'boxClosed':
      return <Box className={className} />;
    case 'castle':
      return <Castle className={className} />;
    case 'circle':
      return <Circle className={className} />;
    case 'dome':
      return <Triangle className={className} />;
    case 'sphere':
      return <Globe className={className} />;
    case 'pyramid':
      return <Pyramid className={className} />;
    case 'stairsRun':
      return <TrendingUp className={className} />;
    case 'spiral':
      return <Waypoints className={className} />;
    case 'chessFloor':
      return <Grid2x2 className={className} />;
    case 'eraseArea':
      return <SquareDashed className={className} />;
    case 'paintArea':
      return <Paintbrush className={className} />;
    case 'texArea':
      return <Wallpaper className={className} />;
    case 'bucket':
      return <PaintBucket className={className} />;
    case 'replaceSame':
      return <RefreshCw className={className} />;
    case 'randPaint':
      return <Shuffle className={className} />;
    case 'raiseArea':
      return <ArrowUp className={className} />;
    case 'lowerArea':
      return <ArrowDown className={className} />;
    case 'copyArea':
      return <Copy className={className} />;
    case 'paste':
      return <ClipboardPaste className={className} />;
    case 'dupUp':
      return <Plus className={className} />;
    case 'scatter':
      return <Sparkles className={className} />;
    case 'confetti':
      return <Sparkles className={className} />;
    default:
      return <Box className={className} />;
  }
}

export { Undo2, Redo2, FlipHorizontal2, SlidersHorizontal };

export function CrosshairSvg({
  styleIndex,
  sizePx = 28,
  color = '#ffffff',
  thickness = 2,
  opacity = 0.95,
}: {
  styleIndex: number;
  sizePx?: number;
  color?: string;
  thickness?: number;
  opacity?: number;
}) {
  const def = CROSSHAIRS[styleIndex] ?? CROSSHAIRS[2];
  if (!def.paths.length) return null;
  return (
    <svg
      viewBox="-13 -13 26 26"
      width={sizePx}
      height={sizePx}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ opacity }}
      aria-hidden="true"
    >
      {def.paths.map((d, i) => (
        <path key={`s-${i}`} d={d} stroke="rgba(0,0,0,0.58)" strokeWidth={thickness + 1.8} />
      ))}
      {def.paths.map((d, i) => (
        <path key={`f-${i}`} d={d} stroke={color} strokeWidth={thickness} />
      ))}
    </svg>
  );
}

export function WorldIcon({ id, className = 'w-5 h-5' }: { id: WorldIconId; className?: string }) {
  switch (id) {
    case 'castle':
      return <Castle className={className} />;
    case 'trees':
      return <Trees className={className} />;
    case 'mountain':
      return <Mountain className={className} />;
    case 'building':
      return <Building2 className={className} />;
    case 'compass':
      return <Compass className={className} />;
    case 'sun':
      return <Sun className={className} />;
    case 'moon':
      return <Moon className={className} />;
    case 'star':
      return <Star className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'heart':
      return <Heart className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'home':
    default:
      return <Home className={className} />;
  }
}
