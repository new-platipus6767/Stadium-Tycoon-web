import { useState } from 'react';
import { Pencil, RefreshCw, Shield, ShoppingBag, Trash2 } from 'lucide-react';
import { formatEuro, isUnlimitedMoney } from '../../game/rules';
import { MAX_SQUAD_SIZE, MIN_SQUAD_SIZE, SCOUT_REFRESH_COST } from '../../game/players';
import type { GameState, PlayerPosition, StadiumSnapshot } from '../../types/stadium';

interface SquadTabProps {
  gameState: GameState;
  snapshot: StadiumSnapshot;
  onBuyPlayer: (playerId: string) => void;
  onSellPlayer: (playerId: string) => void;
  onRefreshMarket: () => void;
  onRenameClub: (newName: string) => void;
}

const POS_BADGE: Record<PlayerPosition, string> = {
  POR: 'bg-[#78350f]/60 text-[#fde68a]',
  DEF: 'bg-[#1e3a8a]/60 text-[#93c5fd]',
  MED: 'bg-[#065f46]/60 text-[#6ee7b7]',
  DEL: 'bg-[#7f1d1d]/60 text-[#fca5a5]',
};

export function SquadTab({
  gameState,
  snapshot,
  onBuyPlayer,
  onSellPlayer,
  onRefreshMarket,
  onRenameClub,
}: SquadTabProps) {
  const unlimited = isUnlimitedMoney(gameState);
  const [clubDraft, setClubDraft] = useState(gameState.customization.clubName);
  const sortedSquad = [...gameState.squad].sort((a, b) => b.rating - a.rating);
  const canRefresh = unlimited || gameState.balance >= SCOUT_REFRESH_COST;

  return (
    <div className="space-y-2.5 text-xs">
      {/* Top club identity & squad KPI bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#121922] border border-white/10 rounded-md px-3 py-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (clubDraft.trim()) onRenameClub(clubDraft);
          }}
          className="flex items-center gap-1.5"
        >
          <Shield className="w-3.5 h-3.5 text-[#d9a441] shrink-0" />
          <input
            type="text"
            value={clubDraft}
            onChange={(e) => setClubDraft(e.target.value)}
            maxLength={28}
            aria-label="Nombre del club"
            placeholder="Nombre de tu club"
            className="bg-[#0b1016] border border-white/12 rounded px-2 py-1 text-[11px] font-semibold text-[#eef2f6] w-44 focus:outline-none focus:border-[#d9a441]"
          />
          <button
            type="submit"
            className="px-2 py-1 rounded bg-[#233142] hover:bg-[#2f4259] text-[#eef2f6] text-[10px] font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Pencil className="w-3 h-3" />
            Renombrar
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-4 text-[11px]">
          <span>
            Media equipo:{' '}
            <strong className="font-mono-tab text-[#f2c361] text-sm">{snapshot.squadRating} OVR</strong>
          </span>
          <span>
            Jugadores:{' '}
            <strong className="font-mono-tab text-[#eef2f6]">
              {gameState.squad.length}/{MAX_SQUAD_SIZE}
            </strong>
          </span>
          <span>
            Nómina:{' '}
            <strong className="font-mono-tab text-[#f87171]">
              €{formatEuro(snapshot.squadWageMonthly)}/mes
            </strong>
          </span>
        </div>
      </div>

      {/* Two-column layout: Current Squad & Transfer Market */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Current Roster */}
        <div className="lg:col-span-5 bg-[#121922] border border-white/10 rounded-md p-2.5">
          <div className="flex items-center justify-between text-[11px] text-[#98a6b5] mb-1.5">
            <span className="font-semibold text-[#eef2f6]">Tu plantilla ({gameState.squad.length})</span>
            <span className="text-[10px]">Mín. {MIN_SQUAD_SIZE} jug.</span>
          </div>
          <div className="space-y-1 max-h-[162px] overflow-y-auto pr-1 tycoon-scroll">
            {sortedSquad.map((p) => {
              const sellVal = Math.round(p.transferFee * 0.72);
              const canSell = gameState.squad.length > MIN_SQUAD_SIZE;
              return (
                <div
                  key={p.id}
                  className="flex items-center justify-between bg-[#0c1117] px-2 py-1.5 rounded border border-white/6 gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 ${POS_BADGE[p.position]}`}>
                      {p.position}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-[#eef2f6] truncate">{p.name}</div>
                      <div className="text-[9px] text-[#82909f]">
                        {p.age} años · €{formatEuro(p.salary)}/m
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono-tab font-bold text-[#f2c361] text-xs">{p.rating}</span>
                    <button
                      type="button"
                      disabled={!canSell}
                      onClick={() => onSellPlayer(p.id)}
                      title={`Vender (+€${formatEuro(sellVal)})`}
                      aria-label={`Vender a ${p.name}`}
                      className={`p-1 rounded ${
                        canSell
                          ? 'text-[#82909f] hover:text-[#f87171] hover:bg-white/5 cursor-pointer'
                          : 'text-white/15 cursor-not-allowed'
                      }`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Transfer Market */}
        <div className="lg:col-span-7 bg-[#121922] border border-white/10 rounded-md p-2.5">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[11px] font-semibold text-[#eef2f6]">Mercado de fichajes</span>
            <button
              type="button"
              disabled={!canRefresh}
              onClick={onRefreshMarket}
              className={`px-2 py-0.5 rounded text-[10px] font-medium flex items-center gap-1 whitespace-nowrap ${
                canRefresh
                  ? 'bg-[#233142] hover:bg-[#2f4259] text-[#eef2f6] cursor-pointer'
                  : 'bg-white/6 text-[#6c7a89] cursor-not-allowed'
              }`}
            >
              <RefreshCw className="w-3 h-3" />
              Ojeadores {unlimited ? '' : `(€${formatEuro(SCOUT_REFRESH_COST)})`}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[162px] overflow-y-auto pr-1 tycoon-scroll">
            {gameState.transferMarket.map((p) => {
              const afford = unlimited || gameState.balance >= p.transferFee;
              const full = gameState.squad.length >= MAX_SQUAD_SIZE;
              const canBuy = afford && !full;
              return (
                <div
                  key={p.id}
                  className="bg-[#0c1117] border border-white/8 rounded px-2 py-1.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className={`px-1 py-0.5 rounded text-[9px] font-bold shrink-0 ${POS_BADGE[p.position]}`}>
                        {p.position}
                      </span>
                      <span className="font-mono-tab font-bold text-[#f2c361] text-[11px]">{p.rating}</span>
                      <span className="text-[11px] font-semibold text-[#eef2f6] truncate">{p.name}</span>
                    </div>
                    <div className="text-[9px] text-[#8d9baa] mt-0.5">
                      {p.nationality} · {p.age}a · Sal. €{formatEuro(p.salary)}/m
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!canBuy}
                    onClick={() => onBuyPlayer(p.id)}
                    className={`px-2 py-1 rounded text-[10px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 ${
                      canBuy
                        ? 'bg-[#d9a441] hover:bg-[#e5b352] text-[#0b0f14] cursor-pointer'
                        : 'bg-white/6 text-[#6c7a89] cursor-not-allowed'
                    }`}
                  >
                    <ShoppingBag className="w-3 h-3" />
                    {full ? 'Llena' : unlimited ? 'Fichar' : `€${formatEuro(p.transferFee)}`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
