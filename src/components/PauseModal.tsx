import { formatEuro, formatNumber } from '../game/rules';
import type { GameState, StadiumSnapshot } from '../types/stadium';

interface PauseModalProps {
  gameState: GameState;
  snapshot: StadiumSnapshot;
  onResume: () => void;
  onSave: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}

export function PauseModal({
  gameState,
  snapshot,
  onResume,
  onSave,
  onRestart,
  onReturnTitle,
}: PauseModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Juego en pausa"
        className="w-full max-w-md rounded-lg bg-[#0d131a] border border-white/14 p-6"
      >
        <h2 className="font-display font-bold text-3xl tracking-wide text-[#eef2f6]">
          Pausa
        </h2>
        <p className="text-xs text-[#8d9baa] mt-1">
          {gameState.customization.name} · Mes {gameState.month}/{gameState.year}
        </p>

        <div className="mt-5 grid grid-cols-3 gap-2 text-center">
          <div className="rounded bg-[#131b24] border border-white/8 p-3">
            <div className="text-[10px] uppercase tracking-wider text-[#82909f]">Fase</div>
            <div className="font-mono-tab font-semibold text-base text-[#d9a441]">
              {gameState.constructionPhase}/17
            </div>
          </div>
          <div className="rounded bg-[#131b24] border border-white/8 p-3">
            <div className="text-[10px] uppercase tracking-wider text-[#82909f]">Aforo</div>
            <div className="font-mono-tab font-semibold text-base text-[#eef2f6]">
              {formatNumber(snapshot.capacity)}
            </div>
          </div>
          <div className="rounded bg-[#131b24] border border-white/8 p-3">
            <div className="text-[10px] uppercase tracking-wider text-[#82909f]">Saldo</div>
            <div className="font-mono-tab font-semibold text-base text-[#4ade80] truncate">
              €{formatEuro(gameState.balance)}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-2.5 rounded-md bg-[#d9a441] hover:bg-[#e5b352] text-[#0b0f14] font-semibold text-sm cursor-pointer"
          >
            Continuar
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onSave}
              className="py-2 rounded-md bg-[#16202b] hover:bg-[#1f2c3a] border border-white/10 text-[#eef2f6] text-xs font-medium cursor-pointer"
            >
              Guardar partida
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="py-2 rounded-md bg-[#16202b] hover:bg-[#1f2c3a] border border-white/10 text-[#eef2f6] text-xs font-medium cursor-pointer"
            >
              Reiniciar
            </button>
          </div>
          {typeof window !== 'undefined' && window.location.protocol !== 'file:' && (
            <a
              href="./Stadium-Tycoon.html"
              download="Stadium-Tycoon.html"
              className="w-full py-2 rounded-md bg-[#16202b] hover:bg-[#1f2c3a] border border-[#d9a441]/40 text-[#f2c361] text-xs font-medium text-center transition-colors"
            >
              Descargar juego offline (.html)
            </a>
          )}
          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full py-2 rounded-md text-[#98a6b5] hover:text-[#eef2f6] text-xs font-medium cursor-pointer"
          >
            Volver al menú principal
          </button>
        </div>
      </div>
    </div>
  );
}
