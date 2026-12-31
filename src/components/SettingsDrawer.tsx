import { useRef, useState } from 'react';
import { Maximize, RotateCcw, Sparkles, Upload, Volume2, X } from 'lucide-react';
import { sound } from '../core/audio';
import {
  AMBIENT_MODES,
  CLOUD_STYLES,
  CROSSHAIRS,
  GROUND_TYPES,
  PLACEMENT_MODES,
  QUALITY_PRESETS,
  SHADER_PRESETS,
  SKY_PRESETS,
  TIME_PRESETS,
} from '../core/catalog';
import { timeLabelForHour } from '../core/voxelMath';
import type { CloudStyle, GameSettings, GhostColorMode, SettingsTab, WalkViewMode } from '../core/types';
import { CrosshairSvg } from './Icons';

interface SettingsDrawerProps {
  settings: GameSettings;
  isMenu: boolean;
  onUpdate: (patch: Partial<GameSettings>) => void;
  onUploadSkin?: (dataUrl: string) => void;
  onReset: () => void;
  onClose: () => void;
}

const TABS: SettingsTab[] = [
  'Geral',
  'Shaders',
  'Céu',
  'Luz',
  'Água',
  'Mira',
  'Colocação',
  'Caminhar',
  'Sons',
  'Mundo',
  'Câmera',
  'Tela',
];
const CROSSHAIR_SWATCHES = ['#ffffff', '#111827', '#ef4444', '#22c55e', '#06b6d4', '#ffc629', '#f472b6'];

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)] mt-3 mb-1.5 pb-1 border-b border-[var(--border)]">
      {children}
    </h3>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-3 py-1.5 cursor-pointer select-none">
      <span className="text-[13px] text-[var(--ink)]">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative w-10 h-5.5 rounded-full transition-colors cursor-pointer shrink-0 ${
          checked ? 'bg-[var(--success)]' : 'bg-[var(--border-strong)]'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-4.5 h-4.5 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-4.5' : 'translate-x-0'
          }`}
        />
      </button>
    </label>
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  format,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format?: (v: number) => string;
  onChange: (val: number) => void;
}) {
  const display = format ? format(value) : value.toFixed(step < 0.1 ? 2 : step < 1 ? 1 : 0);
  return (
    <div className="py-1.5">
      <div className="flex items-center justify-between mb-1">
        <span className="text-[13px] text-[var(--ink)]">{label}</span>
        <span className="text-xs font-semibold text-[var(--ink-muted)] tabular-nums">{display}</span>
      </div>
      <input
        type="range"
        className="studio-slider"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

function SegmentedRow({
  label,
  options,
  activeIndex,
  cols,
  onSelect,
}: {
  label: string;
  options: string[];
  activeIndex: number;
  cols?: number;
  onSelect: (index: number) => void;
}) {
  const count = cols ?? Math.min(3, options.length);
  return (
    <div className="py-1.5">
      <div className="text-[12px] font-medium text-[var(--ink-muted)] mb-1.5">{label}</div>
      <div
        className="grid gap-1 bg-[var(--surface-muted)] p-1 rounded-xl"
        style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
      >
        {options.map((opt, idx) => (
          <button
            key={opt}
            type="button"
            onClick={() => onSelect(idx)}
            className={`py-1.5 px-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap truncate transition-colors cursor-pointer ${
              idx === activeIndex
                ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'text-[var(--ink)] hover:bg-[var(--surface-hover)]'
            }`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

function ColorRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (hex: string) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-2 py-1 cursor-pointer">
      <span className="text-[13px] text-[var(--ink)]">{label}</span>
      <div className="flex items-center gap-2">
        <span className="text-[11px] text-[var(--ink-muted)] uppercase tabular-nums">{value}</span>
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-8 h-6 rounded border border-[var(--border)] bg-transparent cursor-pointer"
        />
      </div>
    </label>
  );
}

export function SettingsDrawer({
  settings,
  isMenu,
  onUpdate,
  onUploadSkin,
  onReset,
  onClose,
}: SettingsDrawerProps) {
  const [tab, setTab] = useState<SettingsTab>('Geral');
  const skinInputRef = useRef<HTMLInputElement | null>(null);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    } else {
      void document.documentElement.requestFullscreen?.().catch(() => {});
    }
  };

  const ghostPreviewFill =
    settings.ghostColorMode === 'validity'
      ? '#22c55e'
      : settings.ghostColorMode === 'white'
      ? '#f8fafc'
      : '#e03131';

  return (
    <aside
      aria-label="Configurações"
      className={`fixed right-2.5 z-40 w-[min(368px,calc(100vw-20px))] rounded-2xl border border-[var(--border)] bg-[var(--surface-solid)] text-[var(--ink)] shadow-2xl flex flex-col overflow-hidden ${
        isMenu ? 'top-2.5 max-h-[calc(100vh-20px)]' : 'top-14 max-h-[calc(100vh-140px)]'
      }`}
    >
      {/* Fixed Header */}
      <div className="px-4 pt-3 pb-2.5 border-b border-[var(--border)] bg-[var(--surface-solid)]">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-display text-lg font-bold leading-none text-[var(--ink)]">
            Configurações
          </h2>
          <button
            type="button"
            aria-label="Fechar configurações"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="grid grid-cols-4 gap-1" aria-label="Abas de configuração">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`py-1.5 px-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                tab === t
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'bg-[var(--surface-muted)] text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)]'
              }`}
            >
              {t}
            </button>
          ))}
        </nav>
      </div>

      {/* Scrollable Body */}
      <div className="px-4 pb-4 pt-2 overflow-y-auto panel-scroll flex-1">
        {tab === 'Geral' && (
          <>
            <SectionTitle>Desempenho</SectionTitle>
            <SegmentedRow
              label="Qualidade gráfica"
              options={QUALITY_PRESETS.map((p) => p.label)}
              activeIndex={settings.quality}
              onSelect={(idx) => onUpdate(QUALITY_PRESETS[idx])}
            />
            <SliderRow
              label="Escala de resolução"
              value={settings.pixelRatio}
              min={0.5}
              max={1.75}
              step={0.25}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(pixelRatio) => onUpdate({ pixelRatio })}
            />
            <ToggleRow
              label="Fluidez automática"
              checked={settings.autoPerf}
              onChange={(autoPerf) => onUpdate({ autoPerf })}
            />

            <SectionTitle>Aparência</SectionTitle>
            <SegmentedRow
              label="Tema da interface"
              options={['Claro', 'Escuro', 'Sistema']}
              activeIndex={settings.theme === 'light' ? 0 : settings.theme === 'dark' ? 1 : 2}
              onSelect={(idx) => onUpdate({ theme: idx === 0 ? 'light' : idx === 1 ? 'dark' : 'system' })}
            />

            <SectionTitle>Sistema</SectionTitle>
            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={toggleFullscreen}
                className="w-full h-9 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] text-xs font-semibold text-[var(--ink)] flex items-center justify-center gap-2 hover:border-[var(--accent)] cursor-pointer"
              >
                <Maximize className="w-3.5 h-3.5" />
                Alternar tela cheia
              </button>
              <button
                type="button"
                onClick={onReset}
                className="w-full h-9 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] text-xs font-semibold text-[var(--danger)] flex items-center justify-center gap-2 hover:border-[var(--danger)] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restaurar padrão
              </button>
            </div>
          </>
        )}

        {tab === 'Shaders' && (
          <>
            <SectionTitle>Predefinições de shader</SectionTitle>
            <div className="grid grid-cols-3 gap-1.5 py-1">
              {SHADER_PRESETS.map((p) => {
                const active = settings.shaderPreset === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onUpdate(p.patch)}
                    className={`h-8 rounded-xl text-[11px] font-semibold border cursor-pointer flex items-center justify-center gap-1 ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)]'
                        : 'bg-[var(--surface-muted)] text-[var(--ink)] border-[var(--border)] hover:border-[var(--accent)]'
                    }`}
                  >
                    {p.id === 'rtx' && <Sparkles className="w-3 h-3" />}
                    {p.label}
                  </button>
                );
              })}
            </div>

            <SectionTitle>RTX e efeitos avançados</SectionTitle>
            <ToggleRow
              label="Modo RTX (reflexos e brilho extra)"
              checked={settings.rtxEnabled}
              onChange={(rtxEnabled) => onUpdate({ rtxEnabled })}
            />
            <ToggleRow
              label="Bloom (brilho suave em luzes)"
              checked={settings.bloomEnabled}
              onChange={(bloomEnabled) => onUpdate({ bloomEnabled })}
            />
            <SliderRow
              label="Intensidade do bloom"
              value={settings.bloomStrength}
              min={0}
              max={1.0}
              step={0.02}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(bloomStrength) => onUpdate({ bloomStrength })}
            />
            <SliderRow
              label="Limite do bloom"
              value={settings.bloomThreshold}
              min={0.4}
              max={1.0}
              step={0.02}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(bloomThreshold) => onUpdate({ bloomThreshold })}
            />
            <SliderRow
              label="Força dos reflexos"
              value={settings.reflectionStrength}
              min={0.2}
              max={2.0}
              step={0.05}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(reflectionStrength) => onUpdate({ reflectionStrength })}
            />
            <SliderRow
              label="Oclusão de ambiente (AO)"
              value={settings.aoStrength}
              min={0}
              max={1}
              step={0.05}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(aoStrength) => onUpdate({ aoStrength })}
            />
            <SliderRow
              label="Brilho especular das peças"
              value={settings.specularGloss}
              min={0}
              max={0.85}
              step={0.05}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(specularGloss) => onUpdate({ specularGloss })}
            />
            <SliderRow
              label="Raios solares"
              value={settings.sunRays}
              min={0}
              max={1}
              step={0.05}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(sunRays) => onUpdate({ sunRays })}
            />

            <SectionTitle>Correção de cor</SectionTitle>
            <ToggleRow
              label="Ativar correção de cor"
              checked={settings.colorCorrectionEnabled}
              onChange={(colorCorrectionEnabled) => onUpdate({ colorCorrectionEnabled })}
            />
            <SliderRow
              label="Brilho"
              value={settings.brightness}
              min={0.75}
              max={1.3}
              step={0.01}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(brightness) => onUpdate({ brightness })}
            />
            <SliderRow
              label="Contraste"
              value={settings.contrast}
              min={0.75}
              max={1.4}
              step={0.01}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(contrast) => onUpdate({ contrast })}
            />
            <SliderRow
              label="Saturação"
              value={settings.saturation}
              min={0.4}
              max={1.6}
              step={0.02}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(saturation) => onUpdate({ saturation })}
            />
            <SliderRow
              label="Temperatura (frio / quente)"
              value={settings.temperature}
              min={-0.6}
              max={0.6}
              step={0.02}
              format={(v) => (v > 0.02 ? `+${Math.round(v * 100)}% quente` : v < -0.02 ? `${Math.round(Math.abs(v) * 100)}% frio` : 'Neutra')}
              onChange={(temperature) => onUpdate({ temperature })}
            />
            <SliderRow
              label="Vinheta"
              value={settings.vignette}
              min={0}
              max={0.8}
              step={0.02}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(vignette) => onUpdate({ vignette })}
            />
            <SliderRow
              label="Exposição"
              value={settings.exposure}
              min={0.65}
              max={1.35}
              step={0.05}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(exposure) => onUpdate({ exposure })}
            />

            <SectionTitle>Efeitos de câmera e óptica</SectionTitle>
            <ToggleRow
              label="Reflexos em tela (SSR)"
              checked={settings.ssr}
              onChange={(ssr) => onUpdate({ ssr })}
            />
            <ToggleRow
              label="Iluminação global (RTGI)"
              checked={settings.rtgi}
              onChange={(rtgi) => onUpdate({ rtgi })}
            />
            <ToggleRow
              label="Sombras de contato"
              checked={settings.contactShadows}
              onChange={(contactShadows) => onUpdate({ contactShadows })}
            />
            <SliderRow
              label="Nitidez (Sharpen)"
              value={settings.sharpen}
              min={0}
              max={1}
              step={0.05}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(sharpen) => onUpdate({ sharpen })}
            />
            <SliderRow
              label="Aberração cromática"
              value={settings.chromaticAberration}
              min={0}
              max={1}
              step={0.05}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(chromaticAberration) => onUpdate({ chromaticAberration })}
            />
            <SliderRow
              label="Granulação cinema"
              value={settings.grain}
              min={0}
              max={0.6}
              step={0.02}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(grain) => onUpdate({ grain })}
            />
            <SliderRow
              label="Reflexo de lente"
              value={settings.lensFlare}
              min={0}
              max={1}
              step={0.05}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(lensFlare) => onUpdate({ lensFlare })}
            />
            <SliderRow
              label="Miniatura / DOF"
              value={settings.dof}
              min={0}
              max={1}
              step={0.05}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(dof) => onUpdate({ dof })}
            />
          </>
        )}

        {tab === 'Céu' && (
          <>
            <SectionTitle>Estilos de céu</SectionTitle>
            <div className="grid grid-cols-2 gap-1.5 py-1">
              {SKY_PRESETS.map((p) => {
                const active = settings.skyPreset === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      const patch: Partial<GameSettings> = { skyPreset: p.id };
                      if (p.top) patch.skyTopColor = p.top;
                      if (p.horizon) patch.skyHorizonColor = p.horizon;
                      if (p.ground) patch.skyGroundColor = p.ground;
                      if (p.cloudTint) patch.cloudTint = p.cloudTint;
                      if (p.aurora !== undefined) patch.auroraEnabled = p.aurora;
                      if (p.stars !== undefined) patch.starDensity = p.stars;
                      onUpdate(patch);
                    }}
                    className={`h-8 rounded-xl text-[11px] font-semibold border px-2 flex items-center gap-2 cursor-pointer ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)]'
                        : 'bg-[var(--surface-muted)] text-[var(--ink)] border-[var(--border)] hover:border-[var(--accent)]'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-black/20 shrink-0"
                      style={{
                        background: p.top
                          ? `linear-gradient(180deg, ${p.top} 0%, ${p.horizon ?? p.top} 100%)`
                          : 'linear-gradient(180deg, #2b6cb8 0%, #f3cfa0 100%)',
                      }}
                    />
                    <span className="truncate">{p.label}</span>
                  </button>
                );
              })}
            </div>

            <SectionTitle>Cores personalizadas</SectionTitle>
            <ColorRow
              label="Topo do céu"
              value={settings.skyTopColor}
              onChange={(skyTopColor) => onUpdate({ skyPreset: 'custom', skyTopColor })}
            />
            <ColorRow
              label="Horizonte"
              value={settings.skyHorizonColor}
              onChange={(skyHorizonColor) => onUpdate({ skyPreset: 'custom', skyHorizonColor })}
            />
            <ColorRow
              label="Base abaixo do horizonte"
              value={settings.skyGroundColor}
              onChange={(skyGroundColor) => onUpdate({ skyPreset: 'custom', skyGroundColor })}
            />
            <ColorRow
              label="Cor das nuvens"
              value={settings.cloudTint}
              onChange={(cloudTint) => onUpdate({ cloudTint })}
            />

            <SectionTitle>Nuvens</SectionTitle>
            <ToggleRow
              label="Mostrar nuvens"
              checked={settings.clouds}
              onChange={(clouds) => onUpdate({ clouds })}
            />
            <SegmentedRow
              label="Formato das nuvens"
              options={CLOUD_STYLES.map((c) => c.label)}
              activeIndex={settings.cloudStyle}
              cols={4}
              onSelect={(idx) => onUpdate({ cloudStyle: idx as CloudStyle })}
            />
            <SliderRow
              label="Cobertura"
              value={settings.cloudCover}
              min={0.15}
              max={0.85}
              step={0.05}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(cloudCover) => onUpdate({ cloudCover })}
            />
            <SliderRow
              label="Velocidade do vento nas nuvens"
              value={settings.cloudSpeed}
              min={0}
              max={3.5}
              step={0.1}
              format={(v) => `${v.toFixed(1)}×`}
              onChange={(cloudSpeed) => onUpdate({ cloudSpeed })}
            />

            <SectionTitle>Sol, lua, estrelas e aurora</SectionTitle>
            <SliderRow
              label="Tamanho do sol"
              value={settings.sunSize}
              min={0.4}
              max={2.4}
              step={0.1}
              format={(v) => `${v.toFixed(1)}×`}
              onChange={(sunSize) => onUpdate({ sunSize })}
            />
            <SliderRow
              label="Halo do sol"
              value={settings.sunGlow}
              min={0}
              max={1.4}
              step={0.05}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(sunGlow) => onUpdate({ sunGlow })}
            />
            <SliderRow
              label="Tamanho da lua"
              value={settings.moonSize}
              min={0.4}
              max={2.4}
              step={0.1}
              format={(v) => `${v.toFixed(1)}×`}
              onChange={(moonSize) => onUpdate({ moonSize })}
            />
            <SliderRow
              label="Densidade de estrelas"
              value={settings.starDensity}
              min={0}
              max={1}
              step={0.05}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(starDensity) => onUpdate({ starDensity })}
            />
            <SliderRow
              label="Bruma atmosférica"
              value={settings.atmosphereHaze}
              min={0}
              max={1}
              step={0.05}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(atmosphereHaze) => onUpdate({ atmosphereHaze })}
            />
            <ToggleRow
              label="Aurora boreal animada"
              checked={settings.auroraEnabled}
              onChange={(auroraEnabled) => onUpdate({ auroraEnabled })}
            />
            {settings.auroraEnabled && (
              <SliderRow
                label="Intensidade da aurora"
                value={settings.auroraIntensity}
                min={0.15}
                max={1.2}
                step={0.05}
                format={(v) => `${Math.round(v * 100)}%`}
                onChange={(auroraIntensity) => onUpdate({ auroraIntensity })}
              />
            )}
          </>
        )}

        {tab === 'Luz' && (
          <>
            <SectionTitle>Horário e atmosfera</SectionTitle>
            <SegmentedRow
              label={`Momento atual: ${timeLabelForHour(settings.hour)}`}
              options={TIME_PRESETS.map((t) => t.label)}
              activeIndex={TIME_PRESETS.reduce(
                (best, cur, idx) =>
                  Math.abs(cur.hour - settings.hour) < Math.abs(TIME_PRESETS[best].hour - settings.hour)
                    ? idx
                    : best,
                0
              )}
              onSelect={(idx) => onUpdate({ hour: TIME_PRESETS[idx].hour })}
            />
            <SliderRow
              label="Hora do dia"
              value={settings.hour}
              min={0}
              max={23.9}
              step={0.1}
              format={(v) => {
                const hh = Math.floor(v);
                const mm = Math.round((v - hh) * 60) % 60;
                return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
              }}
              onChange={(hour) => onUpdate({ hour })}
            />
            <ToggleRow
              label="Ciclo dinâmico dia/noite"
              checked={settings.dayCycle}
              onChange={(dayCycle) => onUpdate({ dayCycle })}
            />

            <SectionTitle>Sombras</SectionTitle>
            <ToggleRow
              label="Sombras ativadas"
              checked={settings.shadows}
              onChange={(shadows) => onUpdate({ shadows })}
            />
            <SegmentedRow
              label="Resolução do mapa de sombras"
              options={['1024', '2048', '4096']}
              activeIndex={settings.shadowQuality}
              onSelect={(idx) => onUpdate({ shadowQuality: idx as 0 | 1 | 2 })}
            />
            <SliderRow
              label="Alcance (menor = mais nítida)"
              value={settings.shadowDistance}
              min={20}
              max={90}
              step={2}
              onChange={(shadowDistance) => onUpdate({ shadowDistance })}
            />
            <SliderRow
              label="Suavidade das sombras"
              value={settings.shadowSoftness}
              min={1}
              max={6}
              step={0.5}
              onChange={(shadowSoftness) => onUpdate({ shadowSoftness })}
            />

            <SectionTitle>Materiais</SectionTitle>
            <ToggleRow
              label="Reflexos do ambiente"
              checked={settings.envReflections}
              onChange={(envReflections) => onUpdate({ envReflections })}
            />
            <SliderRow
              label="Relevo das texturas"
              value={settings.bumpStrength}
              min={0}
              max={2.5}
              step={0.1}
              format={(v) => `${v.toFixed(1)}×`}
              onChange={(bumpStrength) => onUpdate({ bumpStrength })}
            />
          </>
        )}

        {tab === 'Água' && (
          <>
            <SectionTitle>Superfície e ondas</SectionTitle>
            <ToggleRow
              label="Água realista animada"
              checked={settings.realisticWater}
              onChange={(realisticWater) => onUpdate({ realisticWater })}
            />
            <SliderRow
              label="Claridade da água"
              value={settings.waterClarity}
              min={0.2}
              max={1.0}
              step={0.05}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(waterClarity) => onUpdate({ waterClarity })}
            />

            <SectionTitle>Imersão submersa</SectionTitle>
            <ToggleRow
              label="Sobreposição azul submersa"
              checked={settings.waterOverlay}
              onChange={(waterOverlay) => onUpdate({ waterOverlay })}
            />
            <ToggleRow
              label="Bolhas submersas"
              checked={settings.waterBubbles}
              onChange={(waterBubbles) => onUpdate({ waterBubbles })}
            />

            <SectionTitle>Nado e respiração</SectionTitle>
            <ToggleRow
              label="Medidor de fôlego"
              checked={settings.waterDrown}
              onChange={(waterDrown) => onUpdate({ waterDrown })}
            />
            <SliderRow
              label="Segundos de ar"
              value={settings.waterAirSec}
              min={5}
              max={45}
              step={1}
              format={(v) => `${Math.round(v)}s`}
              onChange={(waterAirSec) => onUpdate({ waterAirSec })}
            />
          </>
        )}

        {tab === 'Mira' && (
          <>
            <SectionTitle>Prévia ao vivo</SectionTitle>
            <div className="grid grid-cols-3 rounded-xl overflow-hidden border border-[var(--border)] h-16 mb-2">
              <div className="bg-[#5a8fd6] flex items-center justify-center">
                <CrosshairSvg
                  styleIndex={settings.crosshairStyle}
                  sizePx={Math.round(28 * settings.crosshairSize)}
                  color={settings.crosshairColor}
                  thickness={settings.crosshairThickness}
                  opacity={settings.crosshairOpacity}
                />
              </div>
              <div className="bg-[#4f9a54] flex items-center justify-center">
                <CrosshairSvg
                  styleIndex={settings.crosshairStyle}
                  sizePx={Math.round(28 * settings.crosshairSize)}
                  color={settings.crosshairColor}
                  thickness={settings.crosshairThickness}
                  opacity={settings.crosshairOpacity}
                />
              </div>
              <div className="bg-[#182232] flex items-center justify-center">
                <CrosshairSvg
                  styleIndex={settings.crosshairStyle}
                  sizePx={Math.round(28 * settings.crosshairSize)}
                  color={settings.crosshairColor}
                  thickness={settings.crosshairThickness}
                  opacity={settings.crosshairOpacity}
                />
              </div>
            </div>

            <SectionTitle>Formato da mira (modo caminhar)</SectionTitle>
            <div className="grid grid-cols-4 gap-1.5 py-1">
              {CROSSHAIRS.map((ch, idx) => {
                const active = settings.crosshairStyle === idx;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => onUpdate({ crosshairStyle: idx })}
                    className={`flex flex-col items-center justify-center gap-1 rounded-xl p-1.5 border transition-colors cursor-pointer ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent)]/20 ring-1 ring-[var(--accent)]'
                        : 'border-[var(--border)] bg-[var(--surface-muted)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-lg bg-[#42556e] flex items-center justify-center">
                      <CrosshairSvg
                        styleIndex={idx}
                        sizePx={22}
                        color={settings.crosshairColor}
                        thickness={2}
                        opacity={1}
                      />
                    </div>
                    <span className="text-[10px] font-medium text-[var(--ink)] truncate max-w-full">
                      {ch.name}
                    </span>
                  </button>
                );
              })}
            </div>

            <SectionTitle>Cor e dimensões</SectionTitle>
            <div className="flex flex-wrap items-center gap-2 py-1.5">
              {CROSSHAIR_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Cor da mira ${hex}`}
                  onClick={() => onUpdate({ crosshairColor: hex })}
                  className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                    settings.crosshairColor.toLowerCase() === hex
                      ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]'
                      : 'border-[var(--border-strong)]'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
              <input
                type="color"
                aria-label="Cor personalizada da mira"
                value={settings.crosshairColor}
                onChange={(e) => onUpdate({ crosshairColor: e.target.value })}
                className="w-8 h-7 rounded cursor-pointer border border-[var(--border)] bg-transparent"
              />
            </div>

            <SliderRow
              label="Tamanho"
              value={settings.crosshairSize}
              min={0.5}
              max={2.2}
              step={0.1}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(crosshairSize) => onUpdate({ crosshairSize })}
            />
            <SliderRow
              label="Espessura"
              value={settings.crosshairThickness}
              min={1}
              max={4}
              step={0.5}
              format={(v) => `${v.toFixed(1)} px`}
              onChange={(crosshairThickness) => onUpdate({ crosshairThickness })}
            />
            <SliderRow
              label="Opacidade"
              value={settings.crosshairOpacity}
              min={0.2}
              max={1}
              step={0.05}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(crosshairOpacity) => onUpdate({ crosshairOpacity })}
            />
          </>
        )}

        {tab === 'Colocação' && (
          <>
            <SectionTitle>Como colocar os blocos</SectionTitle>
            <div className="flex flex-col gap-1.5 py-1">
              {PLACEMENT_MODES.map((m) => {
                const active = settings.placementMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onUpdate({ placementMode: m.id })}
                    className={`w-full text-left px-3 py-2 rounded-xl border cursor-pointer ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent)]/18'
                        : 'border-[var(--border)] bg-[var(--surface-muted)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="text-xs font-semibold text-[var(--ink)]">{m.label}</div>
                    <div className="text-[11px] text-[var(--ink-muted)]">{m.desc}</div>
                  </button>
                );
              })}
            </div>
            <ToggleRow
              label="Construir arrastando o clique"
              checked={settings.dragBuild}
              onChange={(dragBuild) => onUpdate({ dragBuild })}
            />

            <SectionTitle>Efeito fantasma (prévia)</SectionTitle>
            <div className="h-18 rounded-xl border border-[var(--border)] bg-[#4f8754] flex items-center justify-center relative overflow-hidden mb-1">
              <div
                className="w-16 h-11 rounded-md relative"
                style={{
                  backgroundColor: ghostPreviewFill,
                  opacity: settings.ghostOpacity,
                }}
              />
              {settings.ghostShowEdges && (
                <div
                  className="w-16 h-11 rounded-md absolute pointer-events-none"
                  style={{
                    border: `2px solid rgba(34,197,94,${settings.ghostOutlineOpacity})`,
                  }}
                />
              )}
              <span className="absolute bottom-1 right-2 text-[10px] font-semibold text-white/90 tabular-nums">
                {Math.round(settings.ghostOpacity * 100)}% opaco
              </span>
            </div>
            <SliderRow
              label="Transparência do bloco fantasma"
              value={settings.ghostOpacity}
              min={0.05}
              max={0.95}
              step={0.05}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(ghostOpacity) => onUpdate({ ghostOpacity })}
            />
            <SliderRow
              label="Opacidade do contorno"
              value={settings.ghostOutlineOpacity}
              min={0}
              max={1}
              step={0.05}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(ghostOutlineOpacity) => onUpdate({ ghostOutlineOpacity })}
            />
            <SegmentedRow
              label="Cor da prévia fantasma"
              options={['Cor do bloco', 'Verde/Verm.', 'Branco']}
              activeIndex={
                settings.ghostColorMode === 'block'
                  ? 0
                  : settings.ghostColorMode === 'validity'
                  ? 1
                  : 2
              }
              onSelect={(idx) => {
                const mode: GhostColorMode = idx === 0 ? 'block' : idx === 1 ? 'validity' : 'white';
                onUpdate({ ghostColorMode: mode });
              }}
            />
            <ToggleRow
              label="Mostrar bordas da peça fantasma"
              checked={settings.ghostShowEdges}
              onChange={(ghostShowEdges) => onUpdate({ ghostShowEdges })}
            />

            <SectionTitle>Movimento no modo caminhar</SectionTitle>
            <SliderRow
              label="Velocidade"
              value={settings.walkSpeed}
              min={0.5}
              max={2.5}
              step={0.1}
              format={(v) => `${v.toFixed(1)}×`}
              onChange={(walkSpeed) => onUpdate({ walkSpeed })}
            />
            <SliderRow
              label="Força do pulo"
              value={settings.jumpForce}
              min={6}
              max={16}
              step={0.5}
              onChange={(jumpForce) => onUpdate({ jumpForce })}
            />
            <SliderRow
              label="Altura dos olhos"
              value={settings.eyeHeight}
              min={1.2}
              max={4.6}
              step={0.2}
              format={(v) => `${v.toFixed(1)}`}
              onChange={(eyeHeight) => onUpdate({ eyeHeight })}
            />
            <ToggleRow
              label="Inverter olhar vertical"
              checked={settings.invertY}
              onChange={(invertY) => onUpdate({ invertY })}
            />
          </>
        )}

        {tab === 'Caminhar' && (
          <>
            <SectionTitle>Câmera e avatar</SectionTitle>
            <SegmentedRow
              label="Modo de visão (tecla R)"
              options={['1ª pessoa', '3ª costas', '2ª frente']}
              activeIndex={settings.viewMode === 'first' ? 0 : settings.viewMode === 'third' ? 1 : 2}
              onSelect={(idx) => {
                const viewMode: WalkViewMode = idx === 0 ? 'first' : idx === 1 ? 'third' : 'second';
                onUpdate({ viewMode });
              }}
            />
            {onUploadSkin && (
              <div className="py-1.5">
                <input
                  ref={skinInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result === 'string') onUploadSkin(reader.result);
                      };
                      reader.readAsDataURL(file);
                    }
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => skinInputRef.current?.click()}
                  className="w-full h-9 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] text-xs font-semibold text-[var(--ink)] flex items-center justify-center gap-2 hover:border-[var(--accent)] cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Enviar skin do boneco (PNG)
                </button>
              </div>
            )}

            <SectionTitle>Controles estilo Bedrock</SectionTitle>
            <ToggleRow
              label="Proteção de borda (Shift)"
              checked={settings.edgeSafe}
              onChange={(edgeSafe) => onUpdate({ edgeSafe })}
            />
            <ToggleRow
              label="Assistência no ar (construir)"
              checked={settings.airAssist}
              onChange={(airAssist) => onUpdate({ airAssist })}
            />
            <ToggleRow
              label="Pulo duplo"
              checked={settings.doubleJump}
              onChange={(doubleJump) => onUpdate({ doubleJump })}
            />
            <SliderRow
              label="Altura do pulo duplo"
              value={settings.doubleJumpHeight}
              min={0.6}
              max={2.2}
              step={0.1}
              format={(v) => `${v.toFixed(1)}×`}
              onChange={(doubleJumpHeight) => onUpdate({ doubleJumpHeight })}
            />
            <ToggleRow
              label="Partículas ao pular"
              checked={settings.jumpParticles}
              onChange={(jumpParticles) => onUpdate({ jumpParticles })}
            />

            <SectionTitle>Dinâmica de movimento</SectionTitle>
            <SliderRow
              label="Multiplicador de corrida"
              value={settings.sprintMult}
              min={1.1}
              max={2.6}
              step={0.1}
              format={(v) => `${v.toFixed(1)}×`}
              onChange={(sprintMult) => onUpdate({ sprintMult })}
            />
            <SliderRow
              label="Multiplicador de voo"
              value={settings.flyMult}
              min={0.8}
              max={3.5}
              step={0.1}
              format={(v) => `${v.toFixed(1)}×`}
              onChange={(flyMult) => onUpdate({ flyMult })}
            />
            <SliderRow
              label="Balanço ao andar"
              value={settings.bobIntensity}
              min={0}
              max={2.0}
              step={0.1}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(bobIntensity) => onUpdate({ bobIntensity })}
            />
          </>
        )}

        {tab === 'Sons' && (
          <>
            <SectionTitle>Sons dos blocos</SectionTitle>
            <ToggleRow
              label="Efeitos ao construir e editar"
              checked={settings.soundEnabled}
              onChange={(soundEnabled) => onUpdate({ soundEnabled })}
            />
            <SliderRow
              label="Volume dos efeitos"
              value={settings.soundVolume}
              min={0}
              max={1.5}
              step={0.05}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(soundVolume) => onUpdate({ soundVolume })}
            />

            <SectionTitle>Natureza e ambiente sereno</SectionTitle>
            <ToggleRow
              label="Som ambiente ativado"
              checked={settings.ambientEnabled}
              onChange={(ambientEnabled) => {
                onUpdate({ ambientEnabled });
                if (ambientEnabled) sound.unlockAmbient();
              }}
            />
            <SliderRow
              label="Volume geral da natureza"
              value={settings.ambientMasterVolume}
              min={0}
              max={1}
              step={0.05}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(ambientMasterVolume) => {
                sound.unlockAmbient();
                onUpdate({ ambientMasterVolume });
              }}
            />
            <SegmentedRow
              label="Clima sonoro"
              options={AMBIENT_MODES.map((m) => m.label.split(' ')[0])}
              activeIndex={AMBIENT_MODES.findIndex((m) => m.id === settings.ambientMode)}
              cols={5}
              onSelect={(idx) => {
                sound.unlockAmbient();
                onUpdate({ ambientMode: AMBIENT_MODES[idx].id });
              }}
            />
            <p className="text-[11px] text-[var(--ink-muted)] leading-snug mb-2">
              {settings.ambientMode === 'auto' &&
                'Acompanha a hora: brisa e aves de manhã, cigarras e vento forte à tarde, grilos e vento forte à noite.'}
              {settings.ambientMode === 'morning' && 'Manhã serena: brisa leve e pássaros cantando.'}
              {settings.ambientMode === 'afternoon' && 'Tarde/anoitecer: vento mais forte e cigarras.'}
              {settings.ambientMode === 'night' && 'Noite calma: vento forte e grilos/gafanhotos.'}
              {settings.ambientMode === 'custom' && 'Modo manual: ajuste cada camada abaixo.'}
            </p>

            <SliderRow
              label="Vento / brisa"
              value={settings.ambientWindVolume}
              min={0}
              max={1.2}
              step={0.05}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(ambientWindVolume) => onUpdate({ ambientWindVolume })}
            />
            <SliderRow
              label="Pássaros (manhã)"
              value={settings.ambientBirdsVolume}
              min={0}
              max={1.2}
              step={0.05}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(ambientBirdsVolume) => onUpdate({ ambientBirdsVolume })}
            />
            <SliderRow
              label="Cigarras (tarde)"
              value={settings.ambientCicadasVolume}
              min={0}
              max={1.2}
              step={0.05}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(ambientCicadasVolume) => onUpdate({ ambientCicadasVolume })}
            />
            <SliderRow
              label="Grilos e gafanhotos (noite)"
              value={settings.ambientCricketsVolume}
              min={0}
              max={1.2}
              step={0.05}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(ambientCricketsVolume) => onUpdate({ ambientCricketsVolume })}
            />

            <button
              type="button"
              onClick={() => {
                sound.unlockAmbient();
                sound.testBirdOrCricket();
              }}
              className="mt-2 w-full h-9 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] text-xs font-semibold text-[var(--ink)] flex items-center justify-center gap-2 hover:border-[var(--accent)] cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Testar som ambiente agora
            </button>
          </>
        )}

        {tab === 'Mundo' && (
          <>
            <SectionTitle>Ambiente</SectionTitle>
            <SegmentedRow
              label="Clima"
              options={['Limpo', 'Chuva', 'Neve']}
              activeIndex={settings.weather}
              onSelect={(idx) => onUpdate({ weather: idx as 0 | 1 | 2 })}
            />
            <SegmentedRow
              label="Base do chão"
              options={GROUND_TYPES.map((g) => g.label)}
              activeIndex={settings.groundType}
              cols={2}
              onSelect={(idx) => onUpdate({ groundType: idx })}
            />
            <ToggleRow
              label="Grade guia sobre o mapa"
              checked={settings.showGrid}
              onChange={(showGrid) => onUpdate({ showGrid })}
            />
            <ToggleRow
              label="Blocos LEGO ocos (realistas)"
              checked={settings.hollowBricks}
              onChange={(hollowBricks) => onUpdate({ hollowBricks })}
            />

            <SectionTitle>Plantas, árvores e modelos 3D</SectionTitle>
            <SegmentedRow
              label="Estilo da vegetação"
              options={['3D Botânico', 'Híbrido', 'LEGO']}
              activeIndex={settings.floraStyle === '3d' ? 0 : settings.floraStyle === 'hybrid' ? 1 : 2}
              onSelect={(idx) =>
                onUpdate({ floraStyle: idx === 0 ? '3d' : idx === 1 ? 'hybrid' : 'lego' })
              }
            />
            <SliderRow
              label="Densidade de árvores e plantas"
              value={settings.floraDensity}
              min={0.4}
              max={1.8}
              step={0.1}
              format={(v) => `${v.toFixed(1)}×`}
              onChange={(floraDensity) => onUpdate({ floraDensity })}
            />
            <ToggleRow
              label="Vento suave nas plantas e árvores"
              checked={settings.floraWind}
              onChange={(floraWind) => onUpdate({ floraWind })}
            />

            <SectionTitle>Névoa atmosférica</SectionTitle>
            <ToggleRow
              label="Névoa atmosférica"
              checked={settings.fog}
              onChange={(fog) => onUpdate({ fog })}
            />
            <SliderRow
              label="Densidade da névoa"
              value={settings.fogDensity}
              min={0}
              max={0.025}
              step={0.001}
              format={(v) => (v * 1000).toFixed(1)}
              onChange={(fogDensity) => onUpdate({ fogDensity })}
            />
          </>
        )}

        {tab === 'Câmera' && (
          <>
            <SectionTitle>Óptica e zoom (tecla C)</SectionTitle>
            <SliderRow
              label="Campo de visão (FOV)"
              value={settings.fov}
              min={45}
              max={95}
              step={1}
              format={(v) => `${Math.round(v)}°`}
              onChange={(fov) => onUpdate({ fov })}
            />
            <ToggleRow
              label="Zoom suave (C: 5× → 10× → 30×)"
              checked={settings.smoothZoom}
              onChange={(smoothZoom) => onUpdate({ smoothZoom })}
            />

            <SectionTitle>Controle</SectionTitle>
            <SliderRow
              label="Sensibilidade do mouse"
              value={settings.mouseSensitivity}
              min={0.3}
              max={2.2}
              step={0.1}
              format={(v) => `${v.toFixed(1)}×`}
              onChange={(mouseSensitivity) => onUpdate({ mouseSensitivity })}
            />
            <ToggleRow
              label="Câmera giratória automática"
              checked={settings.autoOrbit}
              onChange={(autoOrbit) => onUpdate({ autoOrbit })}
            />
          </>
        )}

        {tab === 'Tela' && (
          <>
            <SectionTitle>Interface</SectionTitle>
            <SliderRow
              label="Escala dos botões"
              value={settings.uiScale}
              min={0.85}
              max={1.2}
              step={0.05}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(uiScale) => onUpdate({ uiScale })}
            />
            <ToggleRow
              label="Painel de informações"
              checked={settings.showHelp}
              onChange={(showHelp) => onUpdate({ showHelp })}
            />
            <ToggleRow
              label="Mostrar coordenadas da peça"
              checked={settings.showCoords}
              onChange={(showCoords) => onUpdate({ showCoords })}
            />
            <ToggleRow
              label="Mostrar FPS"
              checked={settings.showFps}
              onChange={(showFps) => onUpdate({ showFps })}
            />
          </>
        )}
      </div>
    </aside>
  );
}
