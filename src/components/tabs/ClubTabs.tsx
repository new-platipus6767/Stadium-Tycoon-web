import { Check, Wrench } from 'lucide-react';
import { PROGRESSION_TIERS } from '../../game/catalog';
import { formatEuro, formatNumber } from '../../game/rules';
import type { GameState, StadiumSnapshot } from '../../types/stadium';

interface MaintenanceTabProps {
  gameState: GameState;
  onRepairOne: (id: string) => void;
  onRepairAll: () => void;
}

export function MaintenanceTab({ gameState, onRepairOne, onRepairAll }: MaintenanceTabProps) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-[#98a6b5]">Conservación y revisión de sistemas del estadio</span>
        <button
          type="button"
          onClick={onRepairAll}
          className="px-3 py-1.5 rounded bg-[#d9a441] hover:bg-[#e5b352] text-[#0b0f14] text-xs font-semibold cursor-pointer flex items-center gap-1"
        >
          <Wrench className="w-3.5 h-3.5" />
          Reparar todo al 100%
        </button>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {gameState.maintenance.map((m) => (
          <div key={m.id} className="p-2 rounded bg-[#121922] border border-white/8">
            <div className="flex justify-between text-[11px]">
              <span className="text-[#eef2f6] truncate">{m.name}</span>
              <span className={`font-mono-tab font-semibold ${m.health < 55 ? 'text-[#f87171]' : 'text-[#4ade80]'}`}>
                {m.health}%
              </span>
            </div>
            <div className="mt-1.5 h-1.5 rounded bg-white/8 overflow-hidden">
              <div
                className="h-full rounded"
                style={{
                  width: `${m.health}%`,
                  backgroundColor: m.health >= 75 ? '#4ade80' : m.health >= 50 ? '#d9a441' : '#f87171',
                }}
              />
            </div>
            {m.health < 100 && (
              <button
                type="button"
                onClick={() => onRepairOne(m.id)}
                className="mt-1.5 w-full py-1 rounded bg-white/6 hover:bg-white/12 text-[10px] text-[#eef2f6] cursor-pointer"
              >
                Reparar
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

interface SecurityTabProps {
  gameState: GameState;
  snapshot: StadiumSnapshot;
  onUpgradeSecurity: (kind: 'cctv' | 'exits' | 'access' | 'fire') => void;
}

export function SecurityTab({ gameState, snapshot, onUpgradeSecurity }: SecurityTabProps) {
  const sec = gameState.security;
  return (
    <div className="grid grid-cols-1 md:grid-cols-5 gap-2 text-xs">
      <div className="p-3 rounded bg-[#121922] border border-[#d9a441]/35 flex flex-col justify-center items-center text-center">
        <div className="text-[10px] uppercase tracking-wider text-[#98a6b5]">Índice seguridad</div>
        <div className="font-display font-bold text-4xl text-[#d9a441] mt-1">{snapshot.securityCompliance}%</div>
        <div className="text-[11px] text-[#8d9baa]">Apto para finales: {snapshot.securityCompliance >= 70 ? 'Sí' : 'No'}</div>
      </div>

      <button
        type="button"
        onClick={() => onUpgradeSecurity('cctv')}
        className="p-3 rounded bg-[#121922] border border-white/10 hover:border-[#d9a441]/60 text-left cursor-pointer"
      >
        <div className="text-[#eef2f6] font-semibold">Cámaras CCTV</div>
        <div className="font-mono-tab text-base text-[#d9a441] mt-1">{sec.cctvCameras} activas</div>
        <div className="text-[11px] text-[#8d9baa] mt-1">+8 cámaras · €65.000</div>
      </button>

      <button
        type="button"
        onClick={() => onUpgradeSecurity('exits')}
        className="p-3 rounded bg-[#121922] border border-white/10 hover:border-[#d9a441]/60 text-left cursor-pointer"
      >
        <div className="text-[#eef2f6] font-semibold">Salidas evacuación</div>
        <div className="font-mono-tab text-base text-[#d9a441] mt-1">{sec.emergencyExits} puertas</div>
        <div className="text-[11px] text-[#8d9baa] mt-1">+4 salidas · €90.000</div>
      </button>

      <button
        type="button"
        onClick={() => onUpgradeSecurity('access')}
        disabled={sec.accessControl}
        className={`p-3 rounded border text-left cursor-pointer ${
          sec.accessControl ? 'bg-[#173024]/55 border-[#22c55e]/35' : 'bg-[#121922] border-white/10 hover:border-[#d9a441]/60'
        }`}
      >
        <div className="text-[#eef2f6] font-semibold">Control NFC entradas</div>
        <div className="text-[11px] text-[#4ade80] mt-1">{sec.accessControl ? 'Instalado' : '€140.000'}</div>
      </button>

      <button
        type="button"
        onClick={() => onUpgradeSecurity('fire')}
        disabled={sec.fireProtection}
        className={`p-3 rounded border text-left cursor-pointer ${
          sec.fireProtection ? 'bg-[#173024]/55 border-[#22c55e]/35' : 'bg-[#121922] border-white/10 hover:border-[#d9a441]/60'
        }`}
      >
        <div className="text-[#eef2f6] font-semibold">Protección incendios</div>
        <div className="text-[11px] text-[#4ade80] mt-1">{sec.fireProtection ? 'Certificado' : '€120.000'}</div>
      </button>
    </div>
  );
}

interface MarketingTabProps {
  gameState: GameState;
  onToggleSponsor: (sponsorId: string) => void;
  onUpgradeMarketing: () => void;
}

export function MarketingTab({ gameState, onToggleSponsor, onUpgradeMarketing }: MarketingTabProps) {
  return (
    <div className="space-y-3 text-xs">
      <div className="flex items-center justify-between">
        <div className="text-[#98a6b5]">
          Nivel de marketing: <strong className="font-mono-tab text-[#d9a441]">{gameState.marketingLevel}/5</strong> · Abonados:{' '}
          <strong className="font-mono-tab text-[#eef2f6]">{formatNumber(gameState.seasonTickets)}</strong>
        </div>
        <button
          type="button"
          disabled={gameState.marketingLevel >= 5}
          onClick={onUpgradeMarketing}
          className="px-3 py-1.5 rounded bg-[#d9a441] hover:bg-[#e5b352] disabled:bg-white/8 disabled:text-[#6c7a89] text-[#0b0f14] font-semibold cursor-pointer"
        >
          {gameState.marketingLevel >= 5 ? 'Marketing máximo' : 'Ampliar campaña (€180.000)'}
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
        {gameState.sponsors.map((sp) => {
          const eligible = gameState.reputation >= sp.minReputation;
          return (
            <div
              key={sp.id}
              className={`p-2.5 rounded border flex flex-col justify-between gap-2 ${
                sp.active ? 'bg-[#173024]/55 border-[#22c55e]/35' : 'bg-[#121922] border-white/8'
              }`}
            >
              <div>
                <div className="text-[10px] uppercase text-[#8d9baa]">{sp.sector}</div>
                <div className="font-semibold text-[#eef2f6] mt-0.5">{sp.name}</div>
                <div className="font-mono-tab text-[#4ade80] text-[11px] mt-1">+€{formatEuro(sp.monthlyPay)}/m</div>
              </div>
              <button
                type="button"
                disabled={!sp.active && !eligible}
                onClick={() => onToggleSponsor(sp.id)}
                className={`w-full py-1 rounded text-[11px] font-semibold cursor-pointer ${
                  sp.active
                    ? 'bg-[#22c55e]/20 text-[#4ade80] border border-[#22c55e]/40'
                    : eligible
                      ? 'bg-[#d9a441] text-[#0b0f14]'
                      : 'bg-white/6 text-[#6c7a89] cursor-not-allowed'
                }`}
              >
                {sp.active ? 'Activo' : eligible ? 'Firmar' : `Req. ${sp.minReputation}★`}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface StatsTabProps {
  gameState: GameState;
  snapshot: StadiumSnapshot;
}

export function StatsTab({ gameState, snapshot }: StatsTabProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 text-xs">
      {/* Progression Tiers 1..5 */}
      <div className="lg:col-span-5 grid grid-cols-5 gap-1.5">
        {PROGRESSION_TIERS.map((tier) => {
          const reached = snapshot.tierLevel >= tier.level;
          return (
            <div
              key={tier.level}
              className={`p-2 rounded border text-center ${
                reached ? 'bg-[#2a2315]/85 border-[#d9a441]' : 'bg-[#121922] border-white/8 opacity-65'
              }`}
            >
              <div className="font-display font-bold text-lg text-[#d9a441]">N{tier.level}</div>
              <div className="text-[10px] font-semibold text-[#eef2f6] leading-tight">{tier.name}</div>
              <div className="text-[10px] font-mono-tab text-[#98a6b5] mt-1">{formatNumber(tier.minCapacity)}</div>
            </div>
          );
        })}
      </div>

      {/* League Standings */}
      <div className="lg:col-span-4 bg-[#121922] border border-white/8 rounded p-2.5">
        <div className="font-semibold text-[#eef2f6] mb-1.5">Clasificación de liga</div>
        <div className="space-y-1">
          {gameState.leagueStandings.map((t, i) => (
            <div
              key={t.team}
              className={`flex justify-between px-2 py-0.5 rounded text-[11px] ${
                t.isPlayer ? 'bg-[#d9a441]/18 text-[#f2c361] font-semibold' : 'text-[#b5c2cf]'
              }`}
            >
              <span>{i + 1}. {t.team}</span>
              <span className="font-mono-tab">{t.pts} pts · DG {t.gd >= 0 ? `+${t.gd}` : t.gd}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Challenges */}
      <div className="lg:col-span-3 bg-[#121922] border border-white/8 rounded p-2.5 space-y-1.5">
        <div className="font-semibold text-[#eef2f6]">Objetivos del club</div>
        {gameState.challenges.map((ch) => (
          <div key={ch.id} className="flex items-start gap-1.5 text-[11px]">
            <Check className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${ch.completed ? 'text-[#4ade80]' : 'text-white/20'}`} />
            <span className={ch.completed ? 'text-[#4ade80] line-through' : 'text-[#b5c2cf]'}>{ch.title}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
