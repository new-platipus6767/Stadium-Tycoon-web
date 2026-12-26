import {
  BarChart3,
  Building2,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Globe,
  Hammer,
  Map,
  Megaphone,
  Palette,
  ShieldCheck,
  Shirt,
  TrendingUp,
  UserPlus,
  Users,
  Wrench,
} from 'lucide-react';
import type { ManagementTab } from '../types/stadium';

interface BottomDockProps {
  activeTab: ManagementTab | null;
  collapsed: boolean;
  onSelectTab: (tab: ManagementTab) => void;
  onToggleCollapse: () => void;
}

const TABS: { id: ManagementTab; label: string; icon: typeof Hammer }[] = [
  { id: 'estadios', label: 'Estadios', icon: Globe },
  { id: 'plantilla', label: 'Plantilla', icon: Shirt },
  { id: 'construccion', label: 'Construcción', icon: Hammer },
  { id: 'estadio', label: 'Estadio', icon: Palette },
  { id: 'instalaciones', label: 'Instalaciones', icon: Building2 },
  { id: 'mapa', label: 'Mapa', icon: Map },
  { id: 'finanzas', label: 'Finanzas', icon: TrendingUp },
  { id: 'eventos', label: 'Eventos', icon: CalendarDays },
  { id: 'personal', label: 'Personal', icon: UserPlus },
  { id: 'publico', label: 'Público', icon: Users },
  { id: 'mantenimiento', label: 'Mantenimiento', icon: Wrench },
  { id: 'seguridad', label: 'Seguridad', icon: ShieldCheck },
  { id: 'marketing', label: 'Marketing', icon: Megaphone },
  { id: 'estadisticas', label: 'Estadísticas', icon: BarChart3 },
];

export function BottomDock({ activeTab, collapsed, onSelectTab, onToggleCollapse }: BottomDockProps) {
  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[96vw] pointer-events-none">
      {/* Collapse / Expand toggle */}
      <button
        type="button"
        onClick={(e) => { onToggleCollapse(); e.currentTarget.blur(); }}
        className="pointer-events-auto mb-1 px-3 py-1 rounded-t-md bg-[#0d131a]/95 border border-b-0 border-white/12 text-[11px] font-medium text-[#a8b6c4] hover:text-[#eef2f6] flex items-center gap-1 cursor-pointer"
        aria-label={collapsed ? 'Mostrar panel de gestión' : 'Ocultar panel de gestión'}
      >
        {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        <span>{collapsed ? 'Mostrar Panel' : 'Ocultar Panel'}</span>
      </button>

      {!collapsed && (
        <nav
          aria-label="Panel de gestión"
          className="pointer-events-auto flex items-center gap-0.5 px-1.5 py-1.5 rounded-lg bg-[#0c1117]/95 border border-white/12 overflow-x-auto max-w-[97vw] tycoon-scroll"
        >
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={(e) => { onSelectTab(t.id); e.currentTarget.blur(); }}
                className={`flex items-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#d9a441] text-[#0b0f14]'
                    : 'text-[#b5c2cf] hover:text-[#eef2f6] hover:bg-white/6'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}
