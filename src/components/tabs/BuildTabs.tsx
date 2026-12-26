import { Check, Lock, Sparkles } from 'lucide-react';
import {
  CONSTRUCTION_PHASES,
  FACILITIES,
  MAP_PARCELS,
  SEAT_COLOR_PRESETS,
} from '../../game/catalog';
import { formatEuro, isUnlimitedMoney } from '../../game/rules';
import type {
  FacadeStyle,
  FacilityZone,
  GameState,
  RoofStyle,
  StadiumCustomization,
  StadiumShape,
} from '../../types/stadium';

interface ConstructionTabProps {
  gameState: GameState;
  onAdvancePhase: () => void;
  onCompleteAll: () => void;
}

export function ConstructionTab({ gameState, onAdvancePhase, onCompleteAll }: ConstructionTabProps) {
  const nextPhase = CONSTRUCTION_PHASES[gameState.constructionPhase];
  const unlimited = isUnlimitedMoney(gameState);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display font-bold text-lg text-[#eef2f6]">
            Construcción desde cero · Fase {gameState.constructionPhase} de 17
          </h3>
          <p className="text-xs text-[#98a6b5]">
            {nextPhase
              ? `Siguiente obra: ${nextPhase.title} — ${nextPhase.description}`
              : 'Estadio inaugurado al completo. ¡Puedes personalizarlo y organizar grandes eventos!'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {nextPhase && (
            <>
              <button
                type="button"
                onClick={onAdvancePhase}
                className="px-4 py-2 rounded-md bg-[#d9a441] hover:bg-[#e5b352] text-[#0b0f14] font-semibold text-xs cursor-pointer whitespace-nowrap"
              >
                Construir fase {nextPhase.step} ({unlimited ? 'Gratis' : `€${formatEuro(nextPhase.cost)}`})
              </button>
              <button
                type="button"
                onClick={onCompleteAll}
                className="px-3 py-2 rounded-md bg-[#18222e] hover:bg-[#233142] border border-white/12 text-[#eef2f6] text-xs font-medium cursor-pointer whitespace-nowrap flex items-center gap-1"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#d9a441]" />
                Completar obra
              </button>
            </>
          )}
        </div>
      </div>

      {/* Horizontal scrollable phase timeline */}
      <div className="flex gap-2 overflow-x-auto pb-2 tycoon-scroll">
        {CONSTRUCTION_PHASES.map((phase) => {
          const done = gameState.constructionPhase >= phase.step;
          const isCurrent = gameState.constructionPhase + 1 === phase.step;
          return (
            <div
              key={phase.step}
              className={`min-w-[162px] rounded-md p-2.5 border shrink-0 ${
                done
                  ? 'bg-[#173024]/70 border-[#22c55e]/40'
                  : isCurrent
                    ? 'bg-[#2a2315]/90 border-[#d9a441]'
                    : 'bg-[#121922] border-white/8 opacity-75'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-mono-tab">
                <span className={done ? 'text-[#4ade80]' : isCurrent ? 'text-[#f2c361]' : 'text-[#82909f]'}>
                  Fase {phase.step}
                </span>
                {done && <Check className="w-3.5 h-3.5 text-[#4ade80]" />}
              </div>
              <div className="text-xs font-semibold text-[#eef2f6] mt-1 leading-tight">{phase.title}</div>
              <div className="text-[11px] font-mono-tab text-[#98a6b5] mt-1.5">
                {unlimited ? 'Ilimitado' : `€${formatEuro(phase.cost)}`}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface CustomizeTabProps {
  customization: StadiumCustomization;
  onUpdate: (patch: Partial<StadiumCustomization>) => void;
}

export function CustomizeTab({ customization, onUpdate }: CustomizeTabProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
      <div className="space-y-2 bg-[#121922] p-3 rounded-md border border-white/8">
        <div className="font-semibold text-[#eef2f6]">Identidad y forma</div>
        <label className="block">
          <span className="text-[11px] text-[#8d9baa]">Nombre del club</span>
          <input
            type="text"
            value={customization.clubName}
            maxLength={28}
            onChange={(e) => onUpdate({ clubName: e.target.value })}
            className="mt-1 w-full px-2 py-1 rounded bg-[#0c1117] border border-white/12 text-[#eef2f6] text-xs"
          />
        </label>
        <label className="block">
          <span className="text-[11px] text-[#8d9baa]">Nombre del estadio</span>
          <input
            type="text"
            value={customization.name}
            onChange={(e) => onUpdate({ name: e.target.value })}
            className="mt-1 w-full px-2 py-1 rounded bg-[#0c1117] border border-white/12 text-[#eef2f6] text-xs"
          />
        </label>
        <div className="grid grid-cols-3 gap-1">
          {(['oval', 'bowl', 'octagonal'] as StadiumShape[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onUpdate({ shape: s })}
              className={`py-1.5 rounded text-[11px] capitalize cursor-pointer border ${
                customization.shape === s
                  ? 'bg-[#d9a441] border-[#d9a441] text-[#0b0f14] font-semibold'
                  : 'bg-[#0c1117] border-white/10 text-[#b5c2cf]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2 bg-[#121922] p-3 rounded-md border border-white/8">
        <div className="font-semibold text-[#eef2f6]">Gradas y capacidad</div>
        <div className="flex gap-1">
          {([1, 2, 3] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => onUpdate({ tierCount: t })}
              className={`flex-1 py-1.5 rounded text-[11px] cursor-pointer border ${
                customization.tierCount === t
                  ? 'bg-[#d9a441] border-[#d9a441] text-[#0b0f14] font-semibold'
                  : 'bg-[#0c1117] border-white/10 text-[#b5c2cf]'
              }`}
            >
              {t} {t === 1 ? 'Anillo' : 'Anillos'}
            </button>
          ))}
        </div>
        <label className="block">
          <div className="flex justify-between text-[11px] text-[#8d9baa]">
            <span>Escala del estadio</span>
            <span className="font-mono-tab">{Math.round(customization.capacityMultiplier * 100)}%</span>
          </div>
          <input
            type="range"
            min="0.7"
            max="1.4"
            step="0.05"
            value={customization.capacityMultiplier}
            onChange={(e) => onUpdate({ capacityMultiplier: Number(e.target.value) })}
            className="w-full accent-[#d9a441]"
          />
        </label>
        <label className="block">
          <div className="flex justify-between text-[11px] text-[#8d9baa]">
            <span>Palcos VIP</span>
            <span className="font-mono-tab">{customization.vipBoxesCount}</span>
          </div>
          <input
            type="range"
            min="0"
            max="60"
            step="4"
            value={customization.vipBoxesCount}
            onChange={(e) => onUpdate({ vipBoxesCount: Number(e.target.value) })}
            className="w-full accent-[#d9a441]"
          />
        </label>
      </div>

      <div className="space-y-2 bg-[#121922] p-3 rounded-md border border-white/8">
        <div className="font-semibold text-[#eef2f6]">Fachada y cubierta</div>
        <div className="grid grid-cols-2 gap-1">
          {(['acero', 'cristal', 'hormigon', 'iluminada'] as FacadeStyle[]).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => onUpdate({ facadeStyle: f })}
              className={`py-1 rounded text-[11px] capitalize cursor-pointer border ${
                customization.facadeStyle === f
                  ? 'bg-[#d9a441] border-[#d9a441] text-[#0b0f14] font-semibold'
                  : 'bg-[#0c1117] border-white/10 text-[#b5c2cf]'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-1">
          {(['abierta', 'parcial', 'completa', 'retractil'] as RoofStyle[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => onUpdate({ roofStyle: r })}
              className={`py-1 rounded text-[11px] capitalize cursor-pointer border ${
                customization.roofStyle === r
                  ? 'bg-[#d9a441] border-[#d9a441] text-[#0b0f14] font-semibold'
                  : 'bg-[#0c1117] border-white/10 text-[#b5c2cf]'
              }`}
            >
              {r === 'retractil' ? 'Retráctil' : r}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2 bg-[#121922] p-3 rounded-md border border-white/8">
        <div className="font-semibold text-[#eef2f6]">Asientos y césped</div>
        <div className="grid grid-cols-3 gap-1">
          {SEAT_COLOR_PRESETS.map((p) => (
            <button
              key={p.name}
              type="button"
              onClick={() => onUpdate({ seatPrimaryColor: p.primary, seatSecondaryColor: p.secondary })}
              title={p.name}
              className="flex items-center gap-1 p-1 rounded bg-[#0c1117] border border-white/10 hover:border-[#d9a441] cursor-pointer"
            >
              <span className="w-3.5 h-3.5 rounded-sm shrink-0" style={{ backgroundColor: p.primary }} />
              <span className="w-2 h-3.5 rounded-sm shrink-0" style={{ backgroundColor: p.secondary }} />
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-1">
          {(['rayas', 'cuadros', 'clasico'] as const).map((pt) => (
            <button
              key={pt}
              type="button"
              onClick={() => onUpdate({ pitchPattern: pt })}
              className={`py-1 rounded text-[11px] capitalize cursor-pointer border ${
                customization.pitchPattern === pt
                  ? 'bg-[#22c55e] border-[#22c55e] text-[#0b0f14] font-semibold'
                  : 'bg-[#0c1117] border-white/10 text-[#b5c2cf]'
              }`}
            >
              {pt === 'clasico' ? 'Clásico' : pt}
            </button>
          ))}
        </div>
        <label className="flex items-center justify-between text-[11px] text-[#b5c2cf]">
          <span>Pantallas gigantes</span>
          <input
            type="checkbox"
            checked={customization.hasGiantScreens}
            onChange={(e) => onUpdate({ hasGiantScreens: e.target.checked })}
            className="accent-[#d9a441]"
          />
        </label>
      </div>
    </div>
  );
}

interface FacilitiesTabProps {
  gameState: GameState;
  onBuildFacility: (id: string) => void;
}

export function FacilitiesTab({ gameState, onBuildFacility }: FacilitiesTabProps) {
  const unlimited = isUnlimitedMoney(gameState);
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 max-h-[210px] overflow-y-auto pr-1 tycoon-scroll">
      {FACILITIES.map((f) => {
        const built = gameState.builtFacilities.includes(f.id);
        const parcelOpen = gameState.unlockedParcels.includes(f.zone);
        const phaseOk = gameState.constructionPhase >= f.unlockPhase;
        const canBuy = !built && parcelOpen && phaseOk;
        return (
          <div
            key={f.id}
            className={`p-2.5 rounded-md border flex flex-col justify-between gap-2 ${
              built ? 'bg-[#173024]/60 border-[#22c55e]/35' : 'bg-[#121922] border-white/8'
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="text-xs font-semibold text-[#eef2f6] leading-tight">{f.name}</div>
                <span className="text-[10px] uppercase text-[#8d9baa] shrink-0">{f.zone}</span>
              </div>
              <p className="text-[11px] text-[#8d9baa] mt-1 leading-snug">{f.description}</p>
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="text-[11px] font-mono-tab text-[#d9a441]">
                {f.revenueMonthly > 0 ? `+€${formatEuro(f.revenueMonthly)}/m` : `+${f.securityBonus} seg.`}
              </div>
              {built ? (
                <span className="text-[11px] font-medium text-[#4ade80] flex items-center gap-1">
                  <Check className="w-3 h-3" /> Activa
                </span>
              ) : (
                <button
                  type="button"
                  disabled={!canBuy}
                  onClick={() => onBuildFacility(f.id)}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                    canBuy
                      ? 'bg-[#d9a441] hover:bg-[#e5b352] text-[#0b0f14]'
                      : 'bg-white/6 text-[#6c7a89] cursor-not-allowed'
                  }`}
                >
                  {!parcelOpen
                    ? `Parcela ${f.zone}`
                    : !phaseOk
                      ? `Fase ${f.unlockPhase}`
                      : unlimited
                        ? 'Construir'
                        : `€${formatEuro(f.cost)}`}
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

interface MapTabProps {
  gameState: GameState;
  onUnlockParcel: (zone: FacilityZone) => void;
}

export function MapTab({ gameState, onUnlockParcel }: MapTabProps) {
  const unlimited = isUnlimitedMoney(gameState);
  return (
    <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
      {MAP_PARCELS.map((p) => {
        const unlocked = gameState.unlockedParcels.includes(p.id);
        return (
          <div
            key={p.id}
            className={`p-3 rounded-md border flex flex-col justify-between gap-2 ${
              unlocked ? 'bg-[#173024]/55 border-[#22c55e]/35' : 'bg-[#121922] border-white/10'
            }`}
          >
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[#d9a441]">{p.direction}</div>
              <div className="text-xs font-semibold text-[#eef2f6] mt-0.5">{p.name}</div>
              <p className="text-[11px] text-[#8d9baa] mt-1">{p.description}</p>
            </div>
            {unlocked ? (
              <div className="text-[11px] font-medium text-[#4ade80] flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> Desbloqueada
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onUnlockParcel(p.id)}
                className="w-full py-1.5 rounded bg-[#d9a441] hover:bg-[#e5b352] text-[#0b0f14] text-xs font-semibold cursor-pointer flex items-center justify-center gap-1"
              >
                <Lock className="w-3 h-3" />
                {unlimited ? 'Ampliar' : `€${formatEuro(p.unlockCost)}`}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
