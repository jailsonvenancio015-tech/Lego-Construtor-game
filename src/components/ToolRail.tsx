import { TOOLS } from '../core/catalog';
import type { ToolGroup, ToolId } from '../core/types';
import { ToolIcon } from './Icons';

interface ToolRailProps {
  activeTool: ToolId;
  uiScale: number;
  onSelectTool: (id: ToolId) => void;
}

const GROUPS: ToolGroup[] = ['Peça', 'Área', 'Formas'];

export function ToolRail({ activeTool, uiScale, onSelectTool }: ToolRailProps) {
  return (
    <aside
      aria-label="Ferramentas"
      className="fixed left-2 sm:left-2.5 top-[58%] sm:top-1/2 z-20 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1 sm:p-1.5 shadow-lg max-h-[calc(100vh-250px)] sm:max-h-[calc(100vh-190px)] overflow-y-auto panel-scroll"
      style={{ transform: `translateY(-50%) scale(${uiScale})`, transformOrigin: 'left center' }}
    >
      <div className="flex flex-col gap-2">
        {GROUPS.map((group) => {
          const items = TOOLS.filter((t) => t.group === group);
          return (
            <div key={group} className="flex flex-col gap-1">
              <div className="text-[10px] font-semibold text-center text-[var(--ink-muted)] tracking-wide">
                {group}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
                {items.map((tool) => {
                  const active = activeTool === tool.id;
                  const tip = `${tool.label} (${tool.shortcut})`;
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      title={tip}
                      aria-label={tip}
                      onClick={(e) => {
                        onSelectTool(tool.id);
                        e.currentTarget.blur();
                      }}
                      className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                          : 'text-[var(--ink)] hover:bg-[var(--surface-hover)] border border-transparent hover:border-[var(--border)]'
                      }`}
                    >
                      <ToolIcon id={tool.id} className="w-4 h-4" />
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
