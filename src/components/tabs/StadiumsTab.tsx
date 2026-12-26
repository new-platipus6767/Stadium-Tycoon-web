import { useState } from 'react';
import { Building2, CheckCircle2, Flame, MapPin, Mountain, Plus, Snowflake, Sun, Waves } from 'lucide-react';
import { STADIUM_PRESET_CITIES } from '../../game/fixtures';
import {
  computeSummaryCapacity,
  formatEuro,
  formatNumber,
  isUnlimitedMoney,
  NEW_STADIUM_COST,
} from '../../game/rules';
import type { GameState, StadiumBiome, StadiumShape, StadiumSnapshot } from '../../types/stadium';

interface StadiumsTabProps {
  gameState: GameState;
  snapshot: StadiumSnapshot;
  onSwitchStadium: (id: string) => void;
  onCreateStadium: (opts: {
    name: string;
    city: string;
    biome: StadiumBiome;
    shape: StadiumShape;
    primaryColor: string;
    secondaryColor: string;
    built?: boolean;
  }) => void;
}

const BIOME_META: Record<StadiumBiome, { label: string; shortLabel: string; icon: typeof Building2; accent: string }> = {
  ciudad: { label: 'Metrópolis', shortLabel: 'Ciudad', icon: Building2, accent: 'text-[#d9a441]' },
  costa: { label: 'Costa / Bahía', shortLabel: 'Costa', icon: Waves, accent: 'text-[#38bdf8]' },
  montana: { label: 'Alta Montaña', shortLabel: 'Montaña', icon: Mountain, accent: 'text-[#a7f3d0]' },
  desierto: { label: 'Desierto', shortLabel: 'Desierto', icon: Sun, accent: 'text-[#fbbf24]' },
  isla: { label: 'Isla Volcánica', shortLabel: 'Isla', icon: Flame, accent: 'text-[#fb923c]' },
  artico: { label: 'Tundra Ártica', shortLabel: 'Ártico', icon: Snowflake, accent: 'text-[#bae6fd]' },
};

const SHAPES: { id: StadiumShape; label: string }[] = [
  { id: 'oval', label: 'Ovalado' },
  { id: 'bowl', label: 'Bowl cerrado' },
  { id: 'octagonal', label: 'Octogonal' },
];

export function StadiumsTab({
  gameState,
  snapshot,
  onSwitchStadium,
  onCreateStadium,
}: StadiumsTabProps) {
  const unlimited = isUnlimitedMoney(gameState);
  const [name, setName] = useState('Coliseo Cumbre Norte');
  const [city, setCity] = useState(STADIUM_PRESET_CITIES[2].city);
  const [biome, setBiome] = useState<StadiumBiome>('montana');
  const [shape, setShape] = useState<StadiumShape>('octagonal');
  const [primaryColor, setPrimaryColor] = useState('#7f1d1d');
  const [secondaryColor, setSecondaryColor] = useState('#d9a441');
  const [turnkey, setTurnkey] = useState(true);

  const buildCost = turnkey ? NEW_STADIUM_COST * 2 : NEW_STADIUM_COST;
  const canAfford = unlimited || gameState.balance >= buildCost;

  const handlePreset = (idx: number) => {
    const p = STADIUM_PRESET_CITIES[idx];
    if (!p) return;
    setName(p.defaultName);
    setCity(p.city);
    setBiome(p.biome);
    setPrimaryColor(p.color);
    setSecondaryColor(p.secondary);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 text-xs">
      {/* Portfolio overview + owned stadium cards */}
      <div className="lg:col-span-7 flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#98a6b5]">
          <span>
            Red global:{' '}
            <strong className="font-mono-tab text-[#d9a441]">{snapshot.stadiumCount} estadios</strong>
          </span>
          <span>
            Aforo combinado:{' '}
            <strong className="font-mono-tab text-[#4ade80]">
              {formatNumber(snapshot.portfolioCapacity)} espectadores
            </strong>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[190px] overflow-y-auto pr-1 tycoon-scroll">
          {gameState.stadiums.map((st) => {
            const isActive = st.id === gameState.activeStadiumId;
            const meta = BIOME_META[st.customization.biome];
            const BiomeIcon = meta.icon;
            const cap = computeSummaryCapacity(st);
            return (
              <div
                key={st.id}
                className={`p-2.5 rounded-md border flex flex-col justify-between gap-2 ${
                  isActive
                    ? 'bg-[#172230] border-[#d9a441]/70'
                    : 'bg-[#121922] border-white/10 hover:border-white/25'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className={`inline-flex items-center gap-1 text-[10px] uppercase tracking-wider ${meta.accent}`}>
                      <BiomeIcon className="w-3 h-3" />
                      {meta.label}
                    </span>
                    <span className="text-[10px] font-mono-tab text-[#8d9baa]">
                      Fase {st.constructionPhase}/17
                    </span>
                  </div>
                  <div className="font-semibold text-[#eef2f6] text-xs mt-0.5 truncate">
                    {st.customization.name}
                  </div>
                  <div className="flex items-center gap-1 text-[10px] text-[#8d9baa] mt-0.5">
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span className="truncate">{st.customization.city}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/6">
                  <span className="font-mono-tab text-[11px] text-[#c7d2de]">
                    {formatNumber(cap)} plazas
                  </span>
                  <button
                    type="button"
                    disabled={isActive}
                    onClick={() => onSwitchStadium(st.id)}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap ${
                      isActive
                        ? 'bg-[#2a2315] text-[#f2c361] cursor-default'
                        : 'bg-[#d9a441] hover:bg-[#e5b352] text-[#0b0f14] cursor-pointer'
                    }`}
                  >
                    {isActive ? (
                      <>
                        <CheckCircle2 className="w-3 h-3" />
                        Activo
                      </>
                    ) : (
                      'Ver estadio'
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Create new stadium form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!canAfford || !name.trim()) return;
          onCreateStadium({ name, city, biome, shape, primaryColor, secondaryColor, built: turnkey });
        }}
        className="lg:col-span-5 bg-[#121922] border border-white/10 rounded-md p-2.5 flex flex-col gap-2"
      >
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-[#eef2f6]">Abrir nuevo estadio</span>
          <select
            aria-label="Plantilla de ciudad"
            onChange={(e) => handlePreset(Number(e.target.value))}
            defaultValue="2"
            className="bg-[#0b1016] border border-white/10 rounded px-1.5 py-0.5 text-[10px] text-[#c7d2de] focus:outline-none cursor-pointer"
          >
            {STADIUM_PRESET_CITIES.map((p, idx) => (
              <option key={p.city} value={idx}>
                {p.city}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nombre del estadio"
            aria-label="Nombre del nuevo estadio"
            className="bg-[#0b1016] border border-white/10 rounded px-2 py-1 text-[11px] text-[#eef2f6] focus:outline-none focus:border-[#d9a441]"
          />
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Ciudad"
            aria-label="Ciudad del nuevo estadio"
            className="bg-[#0b1016] border border-white/10 rounded px-2 py-1 text-[11px] text-[#eef2f6] focus:outline-none focus:border-[#d9a441]"
          />
        </div>

        <div className="grid grid-cols-3 gap-1">
          {(['ciudad', 'costa', 'montana', 'desierto', 'isla', 'artico'] as StadiumBiome[]).map((b) => {
            const meta = BIOME_META[b];
            const Icon = meta.icon;
            const active = biome === b;
            return (
              <button
                key={b}
                type="button"
                onClick={() => setBiome(b)}
                className={`py-1 rounded text-[10px] font-medium flex items-center justify-center gap-1 cursor-pointer border ${
                  active
                    ? 'bg-[#d9a441]/20 border-[#d9a441] text-[#f2c361]'
                    : 'bg-[#0b1016] border-white/10 text-[#98a6b5] hover:text-[#eef2f6]'
                }`}
              >
                <Icon className="w-3 h-3" />
                {meta.shortLabel}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2">
          <select
            aria-label="Forma del estadio"
            value={shape}
            onChange={(e) => setShape(e.target.value as StadiumShape)}
            className="bg-[#0b1016] border border-white/10 rounded px-2 py-1 text-[11px] text-[#c7d2de] focus:outline-none"
          >
            {SHAPES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>

          <label className="flex items-center gap-1 text-[10px] text-[#a8b6c4] cursor-pointer">
            <input
              type="checkbox"
              checked={turnkey}
              onChange={(e) => setTurnkey(e.target.checked)}
              className="accent-[#d9a441]"
            />
            Llave en mano
          </label>
        </div>

        <button
          type="submit"
          disabled={!canAfford || !name.trim()}
          className={`w-full py-1.5 rounded font-semibold text-[11px] flex items-center justify-center gap-1.5 ${
            canAfford && name.trim()
              ? 'bg-[#d9a441] hover:bg-[#e5b352] text-[#0b0f14] cursor-pointer'
              : 'bg-white/8 text-[#6c7a89] cursor-not-allowed'
          }`}
        >
          <Plus className="w-3.5 h-3.5" />
          {unlimited ? 'Construir y viajar ahora' : `Crear estadio · €${formatEuro(buildCost)}`}
        </button>
      </form>
    </div>
  );
}
