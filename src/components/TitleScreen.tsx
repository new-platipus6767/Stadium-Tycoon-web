import { useEffect } from 'react';
import type { GameMode } from '../types/stadium';

interface TitleScreenProps {
  selectedMode: GameMode;
  onSelectMode: (mode: GameMode) => void;
  onStartNew: () => void;
  hasSave: boolean;
  onContinue: () => void;
}

const MODES: { id: GameMode; label: string; desc: string }[] = [
  { id: 'campana', label: 'Campaña', desc: 'Desde cero · €9,8M' },
  { id: 'libre', label: 'Modo Libre', desc: 'Fondos ilimitados' },
  { id: 'desafios', label: 'Desafíos', desc: '4 retos de club' },
  { id: 'sandbox', label: 'Sandbox', desc: 'Construcción total' },
];

export function TitleScreen({
  selectedMode,
  onSelectMode,
  onStartNew,
  hasSave,
  onContinue,
}: TitleScreenProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStartNew();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStartNew]);

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-8 md:p-12 pointer-events-none bg-gradient-to-r from-[#090d12]/88 via-[#090d12]/48 to-transparent">
      {/* Upper-left negative space lockup */}
      <div className="max-w-lg pointer-events-auto">
        <div className="mb-3">
          {/* Custom inline SVG Stadium Emblem & Lockup */}
          <svg
            viewBox="0 0 440 88"
            className="w-[340px] md:w-[420px] h-auto"
            role="img"
            aria-label="Stadium Tycoon"
          >
            <g transform="translate(0, 10)">
              <rect x="2" y="14" width="52" height="36" rx="16" fill="#0d131a" stroke="#d9a441" strokeWidth="2.5" />
              <rect x="10" y="21" width="36" height="22" rx="10" fill="#2d6334" stroke="#eef2f6" strokeWidth="1.2" opacity="0.92" />
              <line x1="28" y1="21" x2="28" y2="43" stroke="#eef2f6" strokeWidth="1" opacity="0.85" />
              <circle cx="28" cy="32" r="4.2" fill="none" stroke="#eef2f6" strokeWidth="1" opacity="0.85" />
              <path d="M12 10 L44 10" stroke="#f2c361" strokeWidth="2" strokeLinecap="round" />
            </g>
            <text
              x="68"
              y="46"
              fill="#eef2f6"
              style={{ fontFamily: 'Barlow Condensed, sans-serif', fontWeight: 700, fontSize: '46px', letterSpacing: '0.03em' }}
            >
              STADIUM TYCOON
            </text>
            <text
              x="70"
              y="69"
              fill="#d9a441"
              style={{ fontFamily: 'Plus Jakarta Sans, sans-serif', fontWeight: 600, fontSize: '12px', letterSpacing: '0.14em' }}
            >
              CONSTRUYE · GESTIONA · HAZ HISTORIA
            </text>
          </svg>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2 max-w-[340px]">
          {MODES.map((m) => {
            const active = selectedMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectMode(m.id)}
                className={`px-3.5 py-2 rounded-md text-left transition-colors cursor-pointer border ${
                  active
                    ? 'bg-[#d9a441]/18 border-[#d9a441] text-[#eef2f6]'
                    : 'bg-[#0e141b]/88 border-white/12 text-[#98a6b5] hover:border-white/28 hover:text-[#eef2f6]'
                }`}
              >
                <div className="text-xs font-semibold whitespace-nowrap">{m.label}</div>
                <div className="text-[11px] text-[#8d9baa] whitespace-nowrap">{m.desc}</div>
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onStartNew}
            className="px-7 py-3 rounded-md bg-[#d9a441] hover:bg-[#e5b352] text-[#0b0f14] font-semibold text-sm tracking-wide transition-colors cursor-pointer whitespace-nowrap"
          >
            Nueva Partida
          </button>
          {hasSave && (
            <button
              type="button"
              onClick={onContinue}
              className="px-6 py-3 rounded-md bg-[#131b24]/92 hover:bg-[#1b2633] border border-white/18 text-[#eef2f6] font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              Continuar
            </button>
          )}
        </div>
      </div>

      {/* Bottom safe-margin flat control hint + offline HTML download */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="text-xs text-[#c7d2de]/85 tracking-wide">
          Arrastrar Orbitar <span className="mx-1.5 text-[#d9a441]">·</span> WASD Mover{' '}
          <span className="mx-1.5 text-[#d9a441]">·</span> 1–4 Cámaras{' '}
          <span className="mx-1.5 text-[#d9a441]">·</span> Espacio Iniciar{' '}
          <span className="mx-1.5 text-[#d9a441]">·</span> Esc Pausa
        </div>
        {typeof window !== 'undefined' && window.location.protocol !== 'file:' && (
          <a
            href="./Stadium-Tycoon.html"
            download="Stadium-Tycoon.html"
            className="pointer-events-auto px-3.5 py-1.5 rounded-md bg-[#131b24]/92 hover:bg-[#1b2633] border border-[#d9a441]/45 text-[#f2c361] text-xs font-medium transition-colors whitespace-nowrap"
          >
            Descargar archivo web (.html)
          </a>
        )}
      </div>
    </div>
  );
}
