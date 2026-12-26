import { Play, Trash2, UserPlus } from 'lucide-react';
import { EVENT_DEFINITIONS, STAFF_ROLES } from '../../game/catalog';
import { computeMonthlyProjection, formatEuro, formatNumber, isUnlimitedMoney } from '../../game/rules';
import type { GameState, StadiumSnapshot } from '../../types/stadium';

interface EconomyTabProps {
  gameState: GameState;
  onAdvanceMonth: () => void;
  onTakeLoan: (amount: number) => void;
  onSetTicketPrice: (price: number) => void;
}

export function EconomyTab({ gameState, onAdvanceMonth, onTakeLoan, onSetTicketPrice }: EconomyTabProps) {
  const proj = computeMonthlyProjection(gameState);
  const history = gameState.monthlyHistory;
  const maxVal = Math.max(100000, ...history.map((h) => Math.max(h.incomeTickets + h.incomeSponsors + h.incomeCommercial + h.incomeEvents + h.incomeVip, Math.abs(h.netProfit))));

  // Simple SVG polyline path for monthly net profit trend
  const chartW = 460;
  const chartH = 92;
  const points = history
    .map((h, i) => {
      const x = history.length > 1 ? (i / (history.length - 1)) * (chartW - 24) + 12 : chartW / 2;
      const y = chartH - 16 - ((h.netProfit + maxVal * 0.2) / (maxVal * 1.25)) * (chartH - 28);
      return `${x},${Math.max(8, Math.min(chartH - 12, y))}`;
    })
    .join(' ');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 text-xs">
      {/* KPI Summary */}
      <div className="lg:col-span-4 grid grid-cols-2 gap-2">
        <div className="p-2.5 rounded bg-[#121922] border border-white/8">
          <div className="text-[10px] uppercase text-[#82909f]">Ingresos / mes</div>
          <div className="font-mono-tab font-semibold text-sm text-[#4ade80]">€{formatEuro(proj.totalIncome)}</div>
        </div>
        <div className="p-2.5 rounded bg-[#121922] border border-white/8">
          <div className="text-[10px] uppercase text-[#82909f]">Gastos / mes</div>
          <div className="font-mono-tab font-semibold text-sm text-[#f87171]">€{formatEuro(proj.totalExpense)}</div>
        </div>
        <div className="p-2.5 rounded bg-[#121922] border border-white/8">
          <div className="text-[10px] uppercase text-[#82909f]">Beneficio neto</div>
          <div className={`font-mono-tab font-semibold text-sm ${proj.netProfit >= 0 ? 'text-[#d9a441]' : 'text-[#f87171]'}`}>
            {proj.netProfit >= 0 ? '+' : ''}€{formatEuro(proj.netProfit)}
          </div>
        </div>
        <div className="p-2.5 rounded bg-[#121922] border border-white/8">
          <div className="text-[10px] uppercase text-[#82909f]">Entrada media</div>
          <div className="flex items-center gap-1 mt-0.5">
            <input
              type="range"
              min="15"
              max="140"
              value={gameState.ticketPrice}
              onChange={(e) => onSetTicketPrice(Number(e.target.value))}
              className="w-full accent-[#d9a441]"
              aria-label="Precio de entrada"
            />
            <span className="font-mono-tab font-semibold text-[#eef2f6]">€{gameState.ticketPrice}</span>
          </div>
        </div>
      </div>

      {/* SVG Financial Chart */}
      <div className="lg:col-span-5 bg-[#121922] border border-white/8 rounded p-2.5">
        <div className="flex justify-between text-[11px] text-[#98a6b5] mb-1">
          <span>Evolución de beneficio mensual</span>
          <span className="font-mono-tab text-[#d9a441]">Mes {gameState.month}/{gameState.year}</span>
        </div>
        <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-[88px]">
          <line x1="12" y1={chartH - 16} x2={chartW - 12} y2={chartH - 16} stroke="rgba(255,255,255,0.08)" />
          <polyline fill="none" stroke="#4ade80" strokeWidth="2.5" points={points} />
          {history.map((h, i) => {
            const x = history.length > 1 ? (i / (history.length - 1)) * (chartW - 24) + 12 : chartW / 2;
            return (
              <text key={`${h.monthIndex}-${i}`} x={x} y={chartH - 2} textAnchor="middle" fill="#82909f" fontSize="10">
                {h.label}
              </text>
            );
          })}
        </svg>
      </div>

      {/* Actions */}
      <div className="lg:col-span-3 flex flex-col justify-between gap-2">
        <button
          type="button"
          onClick={onAdvanceMonth}
          className="w-full py-2.5 rounded-md bg-[#d9a441] hover:bg-[#e5b352] text-[#0b0f14] font-semibold text-xs cursor-pointer"
        >
          Cerrar mes y cobrar balance
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onTakeLoan(2000000)}
            className="py-2 rounded bg-[#18222e] hover:bg-[#233142] border border-white/10 text-[#eef2f6] text-[11px] font-medium cursor-pointer"
          >
            Préstamo €2M
          </button>
          <button
            type="button"
            onClick={() => onTakeLoan(5000000)}
            className="py-2 rounded bg-[#18222e] hover:bg-[#233142] border border-white/10 text-[#eef2f6] text-[11px] font-medium cursor-pointer"
          >
            Préstamo €5M
          </button>
        </div>
        <div className="text-[11px] text-[#8d9baa] font-mono-tab">
          Deuda activa: €{formatEuro(gameState.loans.reduce((s, l) => s + l.remaining, 0))}
        </div>
      </div>
    </div>
  );
}

interface EventsTabProps {
  gameState: GameState;
  snapshot: StadiumSnapshot;
  onStartEvent: (definitionId: string) => void;
  onStartFixture: (fixtureId: string) => void;
}

const WEATHER_BADGE: Record<string, string> = {
  soleado: 'Sol',
  nublado: 'Nubes',
  lluvia: 'Lluvia',
  tormenta: 'Tormenta',
  nieve: 'Nieve',
  niebla: 'Niebla',
};

export function EventsTab({ gameState, snapshot, onStartEvent, onStartFixture }: EventsTabProps) {
  const unlimited = isUnlimitedMoney(gameState);
  return (
    <div className="space-y-3 max-h-[225px] overflow-y-auto pr-1 tycoon-scroll">
      {/* Creative monthly fixtures */}
      <div>
        <div className="flex items-center justify-between mb-1.5 text-[11px]">
          <span className="font-semibold text-[#eef2f6]">
            Cartelera del mes ({gameState.month}/{gameState.year}) · {gameState.customization.name}
          </span>
          <span className="text-[#8d9baa]">
            Cada mes se generan 5 encuentros únicos con clima y bonus propios
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          {gameState.monthlyFixtures.map((fx) => {
            const phaseOk = gameState.constructionPhase >= fx.minPhase;
            const secOk = snapshot.securityCompliance >= fx.minSecurity || gameState.mode === 'sandbox';
            const canPlay = !gameState.activeEvent && !fx.played && phaseOk && secOk;
            return (
              <div
                key={fx.id}
                className={`p-2 rounded-md border flex flex-col justify-between gap-1.5 ${
                  fx.played
                    ? 'bg-[#0f151d] border-white/6 opacity-70'
                    : 'bg-[#151e29] border-[#d9a441]/30'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-[#d9a441] font-semibold truncate">{fx.competition}</span>
                    <span className="font-mono-tab text-[#98a6b5] shrink-0">Día {fx.dayOfMonth}</span>
                  </div>
                  <div className="text-[11px] font-bold text-[#eef2f6] mt-0.5 leading-tight">{fx.title}</div>
                  <div className="text-[10px] text-[#a3b1bf] truncate">vs {fx.rival}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-1 text-[9px] text-[#cbd5e1]">
                    <span className="px-1.5 py-0.5 rounded bg-white/8">{WEATHER_BADGE[fx.atmosphere] ?? fx.atmosphere}</span>
                    <span className="px-1.5 py-0.5 rounded bg-[#143025] text-[#4ade80]">×{fx.revenueMultiplier.toFixed(2)}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded font-mono-tab ${
                        snapshot.squadRating >= fx.rivalStrength
                          ? 'bg-[#173024] text-[#4ade80]'
                          : 'bg-[#3b1c1c] text-[#fca5a5]'
                      }`}
                    >
                      Rival {fx.rivalStrength}
                    </span>
                  </div>
                  <div className="text-[9px] text-[#8d9baa] mt-1 leading-snug">{fx.twistLabel}</div>
                </div>
                <div className="flex items-center justify-between gap-1 pt-1 border-t border-white/6">
                  <span className="text-[10px] font-mono-tab text-[#4ade80]">€{fx.ticketPrice}</span>
                  {fx.played ? (
                    <span className="text-[10px] font-mono-tab text-[#f2c361]">{fx.resultText ?? 'Jugado'}</span>
                  ) : (
                    <button
                      type="button"
                      disabled={!canPlay}
                      onClick={() => onStartFixture(fx.id)}
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold flex items-center gap-1 whitespace-nowrap ${
                        canPlay
                          ? 'bg-[#d9a441] hover:bg-[#e5b352] text-[#0b0f14] cursor-pointer'
                          : 'bg-white/6 text-[#6c7a89] cursor-not-allowed'
                      }`}
                    >
                      <Play className="w-2.5 h-2.5" />
                      {!phaseOk ? `F${fx.minPhase}` : !secOk ? 'Seg.' : 'Jugar'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Classic quick events */}
      <div>
        <div className="text-[10px] uppercase tracking-wider text-[#82909f] mb-1.5">Eventos rápidos bajo demanda</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {EVENT_DEFINITIONS.map((ev) => {
            const phaseOk = gameState.constructionPhase >= ev.minPhase;
            const secOk = snapshot.securityCompliance >= ev.minSecurity || gameState.mode === 'sandbox';
            const canRun = !gameState.activeEvent && phaseOk && secOk;
            return (
              <div
                key={ev.id}
                className="p-2 rounded-md bg-[#121922] border border-white/8 flex flex-col justify-between gap-1.5"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-wider text-[#d9a441]">{ev.category}</span>
                    <span className="text-[10px] font-mono-tab text-[#8d9baa]">Seg. {ev.minSecurity}%</span>
                  </div>
                  <div className="text-[11px] font-semibold text-[#eef2f6] mt-0.5">{ev.name}</div>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono-tab text-[#4ade80]">€{ev.baseTicketPrice}/ent.</span>
                  <button
                    type="button"
                    disabled={!canRun}
                    onClick={() => onStartEvent(ev.id)}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold flex items-center gap-1 whitespace-nowrap ${
                      canRun
                        ? 'bg-[#233142] hover:bg-[#2d4057] text-[#eef2f6] cursor-pointer'
                        : 'bg-white/6 text-[#6c7a89] cursor-not-allowed'
                    }`}
                  >
                    <Play className="w-2.5 h-2.5" />
                    {!phaseOk ? `Fase ${ev.minPhase}` : !secOk ? 'Más seg.' : unlimited ? 'Iniciar' : `€${formatEuro(ev.productionCost)}`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface StaffTabProps {
  gameState: GameState;
  onHire: (roleId: string) => void;
  onFire: (staffId: string) => void;
}

export function StaffTab({ gameState, onHire, onFire }: StaffTabProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 text-xs">
      <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-[200px] overflow-y-auto tycoon-scroll">
        {STAFF_ROLES.map((role) => {
          const count = gameState.staff.filter((s) => s.roleId === role.id).length;
          return (
            <div key={role.id} className="p-2.5 rounded bg-[#121922] border border-white/8 flex flex-col justify-between gap-2">
              <div>
                <div className="flex justify-between">
                  <span className="font-semibold text-[#eef2f6] text-[11px]">{role.role}</span>
                  <span className="font-mono-tab text-[#d9a441] text-[11px]">{count}</span>
                </div>
                <div className="text-[10px] text-[#8d9baa] mt-0.5">{role.effectLabel}</div>
                <div className="text-[10px] font-mono-tab text-[#98a6b5] mt-1">€{formatEuro(role.monthlySalary)}/mes</div>
              </div>
              <button
                type="button"
                onClick={() => onHire(role.id)}
                className="w-full py-1 rounded bg-[#d9a441] hover:bg-[#e5b352] text-[#0b0f14] text-[11px] font-semibold cursor-pointer flex items-center justify-center gap-1"
              >
                <UserPlus className="w-3 h-3" />
                Contratar
              </button>
            </div>
          );
        })}
      </div>

      <div className="lg:col-span-5 bg-[#121922] border border-white/8 rounded p-2.5 max-h-[200px] overflow-y-auto tycoon-scroll">
        <div className="flex justify-between text-[11px] text-[#98a6b5] mb-2">
          <span>Plantilla activa ({gameState.staff.length})</span>
          <span className="font-mono-tab">
            Nómina €{formatEuro(gameState.staff.reduce((s, m) => s + m.salary, 0))}/m
          </span>
        </div>
        <div className="space-y-1.5">
          {gameState.staff.map((m) => (
            <div key={m.id} className="flex items-center justify-between bg-[#0c1117] px-2.5 py-1.5 rounded border border-white/6">
              <div>
                <span className="font-medium text-[#eef2f6]">{m.name}</span>
                <span className="ml-2 text-[10px] text-[#8d9baa] capitalize">{m.roleId} · {m.schedule}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono-tab text-[11px] text-[#a8b6c4]">€{formatEuro(m.salary)}</span>
                <button
                  type="button"
                  onClick={() => onFire(m.id)}
                  aria-label={`Despedir a ${m.name}`}
                  className="text-[#82909f] hover:text-[#f87171] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

interface CrowdTabProps {
  snapshot: StadiumSnapshot;
}

export function CrowdTab({ snapshot }: CrowdTabProps) {
  const c = snapshot.crowd;
  const metrics = [
    { label: 'Satisfacción global', value: c.satisfaction },
    { label: 'Limpieza', value: c.cleanliness },
    { label: 'Seguridad', value: c.safety },
    { label: 'Comodidad', value: c.comfort },
    { label: 'Visibilidad', value: c.visibility },
    { label: 'Calidad / Precio', value: c.valueForMoney },
    { label: 'Servicios', value: c.services },
    { label: 'Agilidad colas', value: c.queueScore },
  ];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between text-xs text-[#98a6b5]">
        <span>Última asistencia registrada: <strong className="font-mono-tab text-[#eef2f6]">{formatNumber(c.attendanceLastEvent)}</strong> espectadores</span>
        <span>Ocupación media: <strong className="font-mono-tab text-[#d9a441]">{snapshot.occupancyRate}%</strong></span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {metrics.map((m) => (
          <div key={m.label} className="p-2.5 rounded bg-[#121922] border border-white/8">
            <div className="flex justify-between text-[11px]">
              <span className="text-[#a8b6c4]">{m.label}</span>
              <span className="font-mono-tab font-semibold text-[#eef2f6]">{m.value}%</span>
            </div>
            <div className="mt-1.5 h-1.5 w-full rounded bg-white/8 overflow-hidden">
              <div
                className="h-full rounded transition-all"
                style={{
                  width: `${m.value}%`,
                  backgroundColor: m.value >= 75 ? '#4ade80' : m.value >= 50 ? '#d9a441' : '#f87171',
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
