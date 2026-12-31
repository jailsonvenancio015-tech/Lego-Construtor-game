import { useEffect, useRef, useState } from 'react';
import { BlockListModal, ConfirmModal } from './components/ConfirmModal';
import { Hotbar } from './components/Hotbar';
import { CrosshairSvg } from './components/Icons';
import { InventoryModal } from './components/InventoryModal';
import { RadialMenu } from './components/RadialMenu';
import { SettingsDrawer } from './components/SettingsDrawer';
import { StartOverlay } from './components/StartOverlay';
import { StructureModal } from './components/StructureModal';
import { ToolRail } from './components/ToolRail';
import { TopBar } from './components/TopBar';
import {
  DEFAULT_HOTBAR,
  DEFAULT_SETTINGS,
  SHAPES,
  STUD_STYLES,
  TEXTURES,
  TOOL_MAP,
} from './core/catalog';
import { disposeFloraThumbRenderer } from './core/floraThumbnails';
import { disposeThumbRenderer } from './core/thumbnails';
import { deleteWorld, listWorlds, updateWorldMeta } from './core/worlds';
import type { GameSettings, HudSnapshot, WorldMeta } from './core/types';
import { FLORA_CATALOG } from './engine/proceduralAssets';
import { WorldEngine } from './engine/WorldEngine';

const FAV_KEY = 'oficina-blocos-fav-v2';

function loadFavorites(): number[] {
  try {
    const raw = localStorage.getItem(FAV_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((n) => typeof n === 'number' && n >= 0 && n < SHAPES.length) : [];
  } catch {
    return [];
  }
}

const INITIAL_HUD: HudSnapshot = {
  screen: 'title',
  mapSize: 32,
  mapDepth: 32,
  activeWorldId: null,
  activeWorldName: 'Oficina Demo',
  brickCount: 0,
  tool: 'build',
  activeFlora: null,
  brush: { s: DEFAULT_HOTBAR()[0], c: '#d62828', t: 0, yaw: 0, tilt: 0, e: 0 },
  hotbar: DEFAULT_HOTBAR(),
  slot: 0,
  mirror: false,
  walkMode: false,
  flyMode: false,
  zoomLevel: 1,
  fps: 60,
  canUndo: false,
  canRedo: false,
  clipCount: 0,
  hasPendingFirst: false,
  hour: DEFAULT_SETTINGS.hour,
  ambientLabel: 'Cigarras e vento',
  toast: null,
  coords: null,
  pointerLocked: false,
  hasAutosave: false,
  hasManualSave: false,
  viewMode: 'first',
  inWater: false,
  headUnderwater: false,
  airFraction: 1,
  isProcedural: false,
  seaLevel: 0,
  activeBiome: 'Oficina',
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<WorldEngine | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [settings, setSettings] = useState<GameSettings>({ ...DEFAULT_SETTINGS });
  const [worlds, setWorlds] = useState<WorldMeta[]>(() => listWorlds());
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [radialMode, setRadialMode] = useState<'tools' | 'textures' | null>(null);
  const [uiHidden, setUiHidden] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [structuresOpen, setStructuresOpen] = useState(false);
  const [favorites, setFavorites] = useState<number[]>(loadFavorites);
  const [recents, setRecents] = useState<number[]>([]);

  // Apply theme class cleanly to <html>
  useEffect(() => {
    const root = document.documentElement;
    const applyTheme = () => {
      const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
      const dark = settings.theme === 'dark' || (settings.theme === 'system' && prefersDark);
      root.classList.toggle('dark', dark);
    };
    applyTheme();
    if (settings.theme === 'system' && window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', applyTheme);
      return () => mq.removeEventListener('change', applyTheme);
    }
  }, [settings.theme]);

  // Mount Three.js engine once
  useEffect(() => {
    if (!mountRef.current) return;
    const engine = new WorldEngine(mountRef.current, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    setSettings({ ...engine.settings });

    return () => {
      engine.dispose();
      engineRef.current = null;
      disposeThumbRenderer();
      disposeFloraThumbRenderer();
    };
  }, []);

  // UI shortcut listener (E, Y, T, N, U, Escape)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.key === 'Escape') {
        const hadModal =
          inventoryOpen || settingsOpen || Boolean(radialMode) || confirmClear || listOpen || structuresOpen;
        setInventoryOpen(false);
        setSettingsOpen(false);
        setRadialMode(null);
        setConfirmClear(false);
        setListOpen(false);
        setStructuresOpen(false);
        if (!hadModal) {
          engineRef.current?.cancelFloraBrush();
        }
        return;
      }
      const engine = engineRef.current;
      if (!engine || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      if (e.key === 'F7' && hud.screen === 'playing') {
        e.preventDefault();
        engine.exitPointerLock();
        setStructuresOpen((v) => !v);
        setInventoryOpen(false);
        setSettingsOpen(false);
        return;
      }
      const k = e.key.toLowerCase();
      if (k === 'y') {
        engine.exitPointerLock();
        setSettingsOpen((v) => !v);
        setInventoryOpen(false);
        setStructuresOpen(false);
      } else if (hud.screen === 'playing') {
        if (k === 'e') {
          engine.exitPointerLock();
          setInventoryOpen((v) => !v);
          setSettingsOpen(false);
          setStructuresOpen(false);
        } else if (k === 't') {
          engine.exitPointerLock();
          setRadialMode((m) => (m === 'tools' ? null : 'tools'));
        } else if (k === 'n') {
          engine.exitPointerLock();
          setRadialMode((m) => (m === 'textures' ? null : 'textures'));
        } else if (k === 'u') {
          setUiHidden((v) => !v);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hud.screen, inventoryOpen, settingsOpen, radialMode, confirmClear, listOpen, structuresOpen]);

  const updateSettings = (patch: Partial<GameSettings>) => {
    engineRef.current?.updateSettings(patch);
    if (engineRef.current) setSettings({ ...engineRef.current.settings });
  };

  const resetSettings = () => {
    engineRef.current?.resetSettings();
    if (engineRef.current) setSettings({ ...engineRef.current.settings });
  };

  const toggleFavorite = (shapeIdx: number) => {
    setFavorites((prev) => {
      const next = prev.includes(shapeIdx) ? prev.filter((x) => x !== shapeIdx) : [...prev, shapeIdx];
      try {
        localStorage.setItem(FAV_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const selectShape = (shapeIdx: number) => {
    engineRef.current?.setShape(shapeIdx);
    setRecents((prev) => [shapeIdx, ...prev.filter((x) => x !== shapeIdx)].slice(0, 18));
  };

  const handleImportClick = () => fileInputRef.current?.click();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void file.text().then((txt) => engineRef.current?.restoreFromJson(txt));
    }
    e.target.value = '';
  };

  const activeShape = SHAPES[hud.brush.s] ?? SHAPES[0];
  const activeTex = TEXTURES[hud.brush.t] ?? TEXTURES[0];
  const activeStud = STUD_STYLES[hud.brush.e]?.label ?? 'Pinos cheios';
  const activeTool = TOOL_MAP[hud.tool];
  const activeFloraMeta = hud.activeFlora
    ? FLORA_CATALOG.find((c) => c.id === hud.activeFlora!.kind && c.category === hud.activeFlora!.category) ?? null
    : null;

  const refreshWorlds = () => setWorlds(listWorlds());

  const showCssVignette =
    settings.colorCorrectionEnabled &&
    settings.vignette > 0.01 &&
    Boolean(engineRef.current?.isSoftwareGl);

  return (
    <div className="relative w-screen h-screen overflow-hidden">
      {/* Isolated WebGL mount container */}
      <div ref={mountRef} className="fixed inset-0 w-full h-full" />

      {/* Subtle radial vignette overlay when software WebGL skips EffectComposer */}
      {showCssVignette && (
        <div
          className="fixed inset-0 pointer-events-none z-10"
          style={{
            background: `radial-gradient(ellipse at center, transparent 48%, rgba(4,8,16,${Math.min(
              0.72,
              settings.vignette * 0.78
            ).toFixed(2)}) 100%)`,
          }}
        />
      )}

      {/* Underwater translucent overlay */}
      {hud.screen === 'playing' && hud.walkMode && hud.headUnderwater && settings.waterOverlay && (
        <div
          className="pointer-events-none fixed inset-0 z-10"
          style={{
            background:
              'linear-gradient(180deg, rgba(18, 92, 148, 0.42) 0%, rgba(8, 52, 92, 0.56) 100%)',
          }}
        />
      )}

      {/* Hidden file input for JSON import */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Start Overlay (zero animation) */}
      {hud.screen === 'title' && (
        <StartOverlay
          settings={settings}
          worlds={worlds}
          hasAutosave={hud.hasAutosave}
          onCreateWorld={(opts) => {
            setSettingsOpen(false);
            engineRef.current?.createWorld(opts);
            setSettings((s) => ({ ...s, groundType: opts.groundType }));
            refreshWorlds();
          }}
          onOpenWorld={(id) => {
            setSettingsOpen(false);
            engineRef.current?.openWorld(id);
            if (engineRef.current) setSettings({ ...engineRef.current.settings });
            refreshWorlds();
          }}
          onUpdateWorld={(id, patch) => {
            const next = updateWorldMeta(id, patch);
            setWorlds(next);
            if (hud.activeWorldId === id) {
              engineRef.current?.setActiveWorldMeta(patch);
            }
          }}
          onDeleteWorld={(id) => {
            const next = deleteWorld(id);
            setWorlds(next);
          }}
          onRecoverAuto={() => {
            setSettingsOpen(false);
            engineRef.current?.loadAutosave();
            refreshWorlds();
          }}
          onImport={handleImportClick}
          onOpenSettings={() => setSettingsOpen(true)}
          onUpdateSettings={updateSettings}
        />
      )}

      {/* Playing HUD */}
      {hud.screen === 'playing' && (
        <>
          {/* Minimal Status Pill (Top-Left) */}
          {!uiHidden && settings.showHelp && (
            <div className="fixed top-14 left-2 sm:top-2.5 sm:left-2.5 z-20 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 sm:py-2 shadow-lg max-w-[calc(100vw-16px)] sm:max-w-[272px] pointer-events-none text-[11px] leading-snug text-[var(--ink)]">
              <div className="flex items-center gap-1.5 font-semibold">
                <span
                  className="w-2.5 h-2.5 rounded-full border border-black/25 shrink-0"
                  style={{ backgroundColor: activeFloraMeta ? activeFloraMeta.color : hud.brush.c }}
                />
                <span className="truncate">
                  {activeFloraMeta
                    ? `Modelo 3D · ${activeFloraMeta.label}`
                    : `${activeTool?.label ?? 'Construir'} · ${activeShape.n}`}
                </span>
              </div>
              <div className="text-[var(--ink-muted)] truncate mt-0.5">
                {activeFloraMeta
                  ? `Natureza 3D · ${(hud.activeFlora?.yaw ?? 0) * 90}°`
                  : `${activeTex.name} · ${activeStud} · ${hud.brush.yaw * 90}°/${hud.brush.tilt * 90}°${
                      hud.mirror ? ' · Espelho' : ''
                    }`}
              </div>
              <div className="text-[var(--ink-muted)] tabular-nums mt-0.5 flex items-center gap-1.5 truncate">
                <span className="truncate max-w-[100px]">{hud.activeWorldName}</span>
                {hud.isProcedural && (
                  <>
                    <span>·</span>
                    <span className="truncate max-w-[78px]">{hud.activeBiome}</span>
                  </>
                )}
                <span>·</span>
                <span>{hud.brickCount} pç</span>
                <span>·</span>
                <span>{hud.mapSize}×{hud.mapDepth}</span>
                {settings.showCoords && hud.coords && (
                  <>
                    <span>·</span>
                    <span>{hud.coords.x},{hud.coords.y},{hud.coords.z}</span>
                  </>
                )}
              </div>
              <div className="text-[10px] text-[var(--ink-muted)] opacity-80 mt-0.5 truncate">
                {hud.toast
                  ? hud.toast
                  : activeFloraMeta
                  ? 'Clique coloca · F gira · Esc / Botão dir. cancela'
                  : hud.walkMode
                  ? 'WASD · Espaço pula/nada · R câmera · F7 estruturas · Tab sai'
                  : 'F gira · G inclina · Z encaixe · C zoom · F7 estruturas'}
              </div>
            </div>
          )}

          {/* Top Bar */}
          {!uiHidden && (
            <TopBar
              hud={hud}
              uiHidden={uiHidden}
              uiScale={settings.uiScale}
              onInventory={() => {
                engineRef.current?.exitPointerLock();
                setInventoryOpen((v) => !v);
                setSettingsOpen(false);
              }}
              onWalkToggle={() => engineRef.current?.toggleWalkMode()}
              onCycleView={() => engineRef.current?.cycleViewMode()}
              onStructures={() => {
                engineRef.current?.exitPointerLock();
                setStructuresOpen((v) => !v);
                setInventoryOpen(false);
                setSettingsOpen(false);
              }}
              onUndo={() => engineRef.current?.undo()}
              onRedo={() => engineRef.current?.redo()}
              onMirror={() => engineRef.current?.toggleMirror()}
              onCycleTime={() => engineRef.current?.cycleTimeOfDay()}
              onCycleZoom={() => engineRef.current?.cycleZoom()}
              onToggleUi={() => setUiHidden((v) => !v)}
              onSettings={() => {
                engineRef.current?.exitPointerLock();
                setSettingsOpen((v) => !v);
                setInventoryOpen(false);
                setStructuresOpen(false);
              }}
              onSave={() => {
                engineRef.current?.saveManual();
                refreshWorlds();
              }}
              onLoad={() => {
                engineRef.current?.loadManual();
                refreshWorlds();
              }}
              onList={() => setListOpen(true)}
              onPhoto={() => engineRef.current?.capturePhoto()}
              onExport={() => engineRef.current?.exportJson()}
              onImport={handleImportClick}
              onClearRequest={() => setConfirmClear(true)}
              onNewMap={() => {
                setInventoryOpen(false);
                setSettingsOpen(false);
                setStructuresOpen(false);
                setRadialMode(null);
                engineRef.current?.returnToTitle();
                refreshWorlds();
              }}
            />
          )}

          {/* Unhide Button when UI is hidden */}
          {uiHidden && (
            <button
              type="button"
              onClick={() => setUiHidden(false)}
              className="fixed top-2.5 right-2.5 z-30 h-8 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--ink)] shadow-lg cursor-pointer"
            >
              Mostrar painéis (U)
            </button>
          )}

          {/* Left Tool Rail */}
          {!uiHidden && !hud.walkMode && (
            <ToolRail
              activeTool={hud.tool}
              uiScale={settings.uiScale}
              onSelectTool={(id) => engineRef.current?.setTool(id)}
            />
          )}

          {/* Bottom Hotbar */}
          {!uiHidden && (
            <Hotbar
              hotbar={hud.hotbar}
              activeSlot={hud.slot}
              brushColor={hud.brush.c}
              uiScale={settings.uiScale}
              onSelectSlot={(i) => engineRef.current?.selectHotbarSlot(i)}
              onOpenInventory={() => {
                engineRef.current?.exitPointerLock();
                setInventoryOpen(true);
              }}
            />
          )}

          {/* Walk Mode Crosshair */}
          {hud.walkMode && (
            <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-20">
              <CrosshairSvg
                styleIndex={settings.crosshairStyle}
                sizePx={Math.round(28 * settings.crosshairSize)}
                color={settings.crosshairColor}
                thickness={settings.crosshairThickness}
                opacity={settings.crosshairOpacity}
              />
            </div>
          )}

          {/* Optical Zoom Badge (shown whenever C zoom > 1x) */}
          {hud.zoomLevel > 1 && (
            <button
              type="button"
              data-testid="zoom-badge"
              onClick={() => engineRef.current?.cycleZoom()}
              className="fixed top-14 left-1/2 -translate-x-1/2 z-20 rounded-xl border border-[var(--accent)] bg-[#0f1927]/90 px-3 py-1 text-xs font-bold text-[#ffc629] tabular-nums shadow-lg cursor-pointer"
            >
              Zoom {hud.zoomLevel}× (C)
            </button>
          )}

          {/* Camera View Mode Badge in Walk Mode when in 2nd/3rd person */}
          {hud.walkMode && hud.viewMode !== 'first' && (
            <button
              type="button"
              onClick={() => engineRef.current?.cycleViewMode()}
              className="fixed top-14 right-2.5 z-20 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ink)] shadow-lg cursor-pointer"
            >
              {hud.viewMode === 'third' ? '3ª costas (R)' : '2ª frente (R)'}
            </button>
          )}

          {/* Breath / Air Bubbles Bar when head is underwater */}
          {hud.walkMode && hud.headUnderwater && settings.waterDrown && (
            <div
              aria-label="Fôlego"
              className="fixed bottom-20 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 rounded-xl border border-sky-300/40 bg-[#07263f]/80 px-2.5 py-1.5 pointer-events-none shadow-lg"
            >
              {Array.from({ length: 10 }).map((_, idx) => {
                const filled = (idx + 0.5) / 10 <= hud.airFraction;
                return (
                  <span
                    key={idx}
                    className={`w-2.5 h-2.5 rounded-full border ${
                      filled
                        ? 'bg-sky-300 border-white/80'
                        : 'bg-transparent border-sky-300/35'
                    }`}
                  />
                );
              })}
            </div>
          )}

          {/* Optional FPS badge */}
          {settings.showFps && (
            <div className="fixed bottom-2.5 right-2.5 z-20 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ink-muted)] tabular-nums pointer-events-none">
              {hud.fps} FPS
            </div>
          )}
        </>
      )}

      {/* Inventory Modal */}
      {inventoryOpen && hud.screen === 'playing' && (
        <InventoryModal
          brush={hud.brush}
          activeFlora={hud.activeFlora}
          favorites={favorites}
          recents={recents}
          onToggleFavorite={toggleFavorite}
          onSelectShape={selectShape}
          onSelectFlora={(kind, category) => engineRef.current?.selectFloraBrush(kind, category)}
          onClearFlora={() => engineRef.current?.clearCustomProps()}
          onSelectTexture={(i) => engineRef.current?.setTexture(i)}
          onSelectColor={(c) => engineRef.current?.setColor(c)}
          onSelectStudStyle={(e) => engineRef.current?.setStudStyle(e)}
          onLoadPrefab={(name) => engineRef.current?.loadPrefabToClipboard(name)}
          onClose={() => setInventoryOpen(false)}
        />
      )}

      {/* Settings Drawer (available on both Start Screen and Playing!) */}
      {settingsOpen && (
        <SettingsDrawer
          settings={settings}
          isMenu={hud.screen === 'title'}
          onUpdate={updateSettings}
          onUploadSkin={(dataUrl) => engineRef.current?.uploadAvatarSkin(dataUrl)}
          onReset={resetSettings}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {/* Procedural Structure Builder & 3D Botanical Models Modal (F7) */}
      {structuresOpen && hud.screen === 'playing' && (
        <StructureModal
          onBuild={(opts) => engineRef.current?.buildStructure(opts)}
          onFlatten={(radius) => engineRef.current?.flattenTerrain(radius)}
          onPlaceFlora={(kind, category) => engineRef.current?.placeFloraProp(kind, category)}
          onClearFlora={() => engineRef.current?.clearCustomProps()}
          onClose={() => setStructuresOpen(false)}
        />
      )}

      {/* Radial Menu (T / N) */}
      {radialMode && hud.screen === 'playing' && (
        <RadialMenu
          mode={radialMode}
          brush={hud.brush}
          onSelectTool={(id) => engineRef.current?.setTool(id)}
          onSelectTexture={(i) => engineRef.current?.setTexture(i)}
          onSelectColor={(c) => engineRef.current?.setColor(c)}
          onSelectStudStyle={(e) => engineRef.current?.setStudStyle(e)}
          onRotate={() => engineRef.current?.rotateBrush(1)}
          onTilt={() => engineRef.current?.tiltBrush()}
          onUndo={() => engineRef.current?.undo()}
          onSave={() => engineRef.current?.saveManual()}
          onOpenInventory={() => setInventoryOpen(true)}
          onToggleWalk={() => engineRef.current?.toggleWalkMode()}
          onClose={() => setRadialMode(null)}
        />
      )}

      {/* Clear Map Confirmation Modal */}
      {confirmClear && (
        <ConfirmModal
          title="Limpar todo o mapa?"
          message={`Todas as ${hud.brickCount} peças serão removidas. Você pode desfazer depois com Ctrl+Z.`}
          confirmLabel="Limpar tudo"
          onConfirm={() => {
            engineRef.current?.clearAllBlocks();
            setConfirmClear(false);
          }}
          onCancel={() => setConfirmClear(false)}
        />
      )}

      {/* Block List Modal */}
      {listOpen && (
        <BlockListModal
          total={hud.brickCount}
          items={engineRef.current?.getBlockList() ?? []}
          onClose={() => setListOpen(false)}
        />
      )}
    </div>
  );
}
