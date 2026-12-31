import {
  Camera,
  Castle,
  Download,
  Eye,
  EyeOff,
  FlipHorizontal2,
  FolderOpen,
  Footprints,
  Grid,
  List,
  Map as MapIcon,
  Moon,
  Redo2,
  Save,
  Settings,
  Sun,
  Trash2,
  Undo2,
  Upload,
  UserRound,
  ZoomIn,
} from 'lucide-react';
import type { HudSnapshot } from '../core/types';

interface TopBarProps {
  hud: HudSnapshot;
  uiHidden: boolean;
  uiScale: number;
  onInventory: () => void;
  onWalkToggle: () => void;
  onCycleView: () => void;
  onStructures: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onMirror: () => void;
  onCycleTime: () => void;
  onCycleZoom: () => void;
  onToggleUi: () => void;
  onSettings: () => void;
  onSave: () => void;
  onLoad: () => void;
  onList: () => void;
  onPhoto: () => void;
  onExport: () => void;
  onImport: () => void;
  onClearRequest: () => void;
  onNewMap: () => void;
}

interface ActionBtn {
  key: string;
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  dividerBefore?: boolean;
}

export function TopBar({
  hud,
  uiHidden,
  uiScale,
  onInventory,
  onWalkToggle,
  onCycleView,
  onStructures,
  onUndo,
  onRedo,
  onMirror,
  onCycleTime,
  onCycleZoom,
  onToggleUi,
  onSettings,
  onSave,
  onLoad,
  onList,
  onPhoto,
  onExport,
  onImport,
  onClearRequest,
  onNewMap,
}: TopBarProps) {
  const isNight = hud.hour < 6 || hud.hour >= 19.5;

  const viewLabel = hud.viewMode === 'first' ? '1ª' : hud.viewMode === 'third' ? '3ª' : '2ª';
  const actions: ActionBtn[] = [
    { key: 'inv', label: 'Inventário (E)', icon: <Grid className="w-4 h-4" />, onClick: onInventory },
    { key: 'struct', label: 'Estruturas LEGO (F7)', icon: <Castle className="w-4 h-4" />, onClick: onStructures },
    { key: 'walk', label: hud.walkMode ? 'Sair do caminhar (Tab)' : 'Caminhar (Tab)', icon: <Footprints className="w-4 h-4" />, onClick: onWalkToggle, active: hud.walkMode },
    ...(hud.walkMode
      ? [{ key: 'view', label: `Câmera ${viewLabel} pessoa (R)`, icon: <UserRound className="w-4 h-4" />, onClick: onCycleView, active: hud.viewMode !== 'first' }]
      : []),
    { key: 'zoom', label: `Zoom ${hud.zoomLevel}× (C)`, icon: <ZoomIn className="w-4 h-4" />, onClick: onCycleZoom, active: hud.zoomLevel > 1 },
    { key: 'undo', label: 'Desfazer (Ctrl+Z)', icon: <Undo2 className="w-4 h-4" />, onClick: onUndo, disabled: !hud.canUndo, dividerBefore: true },
    { key: 'redo', label: 'Refazer (Ctrl+Y)', icon: <Redo2 className="w-4 h-4" />, onClick: onRedo, disabled: !hud.canRedo },
    { key: 'mirror', label: 'Espelho (M)', icon: <FlipHorizontal2 className="w-4 h-4" />, onClick: onMirror, active: hud.mirror, dividerBefore: true },
    { key: 'time', label: 'Horário (0)', icon: isNight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />, onClick: onCycleTime },
    { key: 'ui', label: uiHidden ? 'Mostrar painéis (U)' : 'Esconder painéis (U)', icon: uiHidden ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />, onClick: onToggleUi },
    { key: 'cfg', label: 'Configurações (Y)', icon: <Settings className="w-4 h-4" />, onClick: onSettings, dividerBefore: true },
    { key: 'save', label: 'Salvar', icon: <Save className="w-4 h-4" />, onClick: onSave },
    { key: 'load', label: 'Carregar', icon: <FolderOpen className="w-4 h-4" />, onClick: onLoad },
    { key: 'list', label: 'Lista de peças', icon: <List className="w-4 h-4" />, onClick: onList },
    { key: 'photo', label: 'Tirar foto', icon: <Camera className="w-4 h-4" />, onClick: onPhoto, dividerBefore: true },
    { key: 'exp', label: 'Exportar JSON', icon: <Download className="w-4 h-4" />, onClick: onExport },
    { key: 'imp', label: 'Importar JSON', icon: <Upload className="w-4 h-4" />, onClick: onImport },
    { key: 'clear', label: 'Limpar mapa', icon: <Trash2 className="w-4 h-4" />, onClick: onClearRequest, dividerBefore: true },
    { key: 'new', label: 'Novo mapa', icon: <MapIcon className="w-4 h-4" />, onClick: onNewMap },
  ];

  return (
    <div
      className="fixed top-2 left-2 right-2 sm:left-auto sm:top-2.5 sm:right-2.5 z-20 flex flex-nowrap sm:flex-wrap items-center justify-start sm:justify-end gap-0.5 overflow-x-auto sm:overflow-visible rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1 shadow-lg sm:max-w-[calc(100vw-290px)]"
      style={{ transform: `scale(${uiScale})`, transformOrigin: 'top right' }}
    >
      {actions.map((a) => (
        <div key={a.key} className="flex items-center">
          {a.dividerBefore && <span className="mx-1 h-4 w-px bg-[var(--border-strong)]" aria-hidden="true" />}
          <button
            type="button"
            title={a.label}
            aria-label={a.label}
            disabled={a.disabled}
            onClick={(e) => {
              a.onClick();
              e.currentTarget.blur();
            }}
            className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
              a.active
                ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'text-[var(--ink)] hover:bg-[var(--surface-hover)]'
            }`}
          >
            {a.icon}
          </button>
        </div>
      ))}
    </div>
  );
}
