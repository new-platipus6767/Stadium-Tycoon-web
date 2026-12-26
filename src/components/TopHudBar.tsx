import {
  Camera,
  CloudRain,
  CloudSnow,
  CloudSun,
  Eye,
  Film,
  Footprints,
  Moon,
  Pause,
  Save,
  Sun,
  Sunset,
  Users,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { formatEuro, formatNumber, isUnlimitedMoney } from '../game/rules';
import type { CameraMode, GameState, StadiumSnapshot, TimeOfDayPreset, WeatherType } from '../types/stadium';

interface TopHudBarProps {
  gameState: GameState;
  snapshot: StadiumSnapshot;
  cameraMode: CameraMode;
  muted: boolean;
  onChangeCamera: (mode: CameraMode) => void;
  onSetWeather: (w: WeatherType) => void;
  onSetTimePreset: (p: TimeOfDayPreset) => void;
  onToggleMute: () => void;
  onSave: () => void;
  onPause: () => void;
  onSwitchStadium: (stadiumId: string) => void;
}

const CAMERA_OPTIONS: { id: CameraMode; keyLabel: string; label: string; icon: typeof Camera }[] = [
  { id: 'aerial', keyLabel: '1', label: 'Aérea', icon: Eye },
  { id: 'first_person', keyLabel: '2', label: '1ª Pers.', icon: Footprints },
  { id: 'third_person', keyLabel: '3', label: '3ª Pers.', icon: Users },
  { id: 'cinematic', keyLabel: '4', label: 'Cine', icon: Film },
];

const WEATHER_OPTIONS: { id: WeatherType; label: string }[] = [
  { id: 'soleado', label: 'Sol' },
  { id: 'nublado', label: 'Nubes' },
  { id: 'lluvia', label: 'Lluvia' },
  { id: 'tormenta', label: 'Tormenta' },
  { id: 'nieve', label: 'Nieve' },
  { id: 'niebla', label: 'Niebla' },
];

export function TopHudBar({
  gameState,
  snapshot,
  cameraMode,
  muted,
  onChangeCamera,
  onSetWeather,
  onSetTimePreset,
  onToggleMute,
  onSave,
  onPause,
  onSwitchStadium,
}: TopHudBarProps) {
  const unlimited = isUnlimitedMoney(gameState);
  const starCount = Math.round(gameState.reputation);

  return (
    <header className="fixed top-0 left-0 right-0 z-20 px-4 py-2.5 flex items-center justify-between gap-3 bg-[#0b1016]/92 border-b border-white/10 pointer-events-auto">
      {/* Left: Brand + Stadium switcher + Key financial / stadium telemetry */}
      <div className="flex items-center gap-4 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <div className="leading-none">
            <div className="font-display font-bold text-lg tracking-wide text-[#eef2f6] whitespace-nowrap">
              {gameState.customization.clubName.toUpperCase()}
            </div>
            <div className="text-[9px] uppercase tracking-widest text-[#d9a441] font-mono-tab">
              OVR {snapshot.squadRating} · Stadium Tycoon
            </div>
          </div>
          {gameState.stadiums.length > 0 && (
            <select
              aria-label="Seleccionar estadio"
              value={gameState.activeStadiumId}
              onChange={(e) => {
                onSwitchStadium(e.target.value);
                e.currentTarget.blur();
              }}
              className="hidden sm:block max-w-[165px] truncate bg-[#121922] border border-[#d9a441]/40 rounded px-2 py-1 text-[11px] font-medium text-[#f2c361] focus:outline-none cursor-pointer"
            >
              {gameState.stadiums.map((st) => (
                <option key={st.id} value={st.id} className="bg-[#0e141b] text-[#eef2f6]">
                  {st.customization.name} ({st.customization.biome})
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="hidden sm:flex items-center gap-4 text-xs">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[#82909f]">Saldo</div>
            <div className="font-mono-tab font-semibold text-sm text-[#e8eef4] whitespace-nowrap">
              {unlimited ? 'Ilimitado' : `€ ${formatEuro(gameState.balance)}`}
            </div>
          </div>
          <div className="h-6 w-px bg-white/10" />
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[#82909f]">Aforo</div>
            <div className="font-mono-tab font-semibold text-sm text-[#e8eef4] whitespace-nowrap">
              {formatNumber(snapshot.capacity)}
            </div>
          </div>
          <div className="h-6 w-px bg-white/10" />
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[#82909f]">Fase / Nivel</div>
            <div className="font-mono-tab font-semibold text-sm text-[#d9a441] whitespace-nowrap">
              {gameState.constructionPhase}/17 · N{snapshot.tierLevel}
            </div>
          </div>
          <div className="hidden lg:block h-6 w-px bg-white/10" />
          <div className="hidden lg:block">
            <div className="text-[10px] uppercase tracking-wider text-[#82909f]">Reputación</div>
            <div className="font-mono-tab text-sm text-[#f2c361] whitespace-nowrap" aria-label={`Reputación ${gameState.reputation.toFixed(1)} de 5`}>
              {'★'.repeat(Math.min(5, Math.max(1, starCount)))}
              <span className="text-white/20">{'★'.repeat(Math.max(0, 5 - starCount))}</span>
              <span className="ml-1.5 text-xs text-[#98a6b5]">{gameState.reputation.toFixed(1)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Center: Camera perspective switcher (1-4) */}
      <nav aria-label="Cámaras" className="hidden xl:flex items-center gap-1 p-1 bg-[#121922] rounded-md border border-white/10">
        {CAMERA_OPTIONS.map((cam) => {
          const Icon = cam.icon;
          const active = cameraMode === cam.id;
          return (
            <button
              key={cam.id}
              type="button"
              onClick={(e) => {
                onChangeCamera(cam.id);
                e.currentTarget.blur();
              }}
              aria-label={`Cámara ${cam.label}`}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                active ? 'bg-[#d9a441] text-[#0b0f14]' : 'text-[#a3b1bf] hover:text-[#eef2f6] hover:bg-white/5'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{cam.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Right: Quick weather / time + utility actions */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="hidden md:flex items-center gap-1 p-1 bg-[#121922] rounded-md border border-white/10">
          <button
            type="button"
            onClick={(e) => { onSetTimePreset('mediodia'); e.currentTarget.blur(); }}
            aria-label="Mediodía"
            title="Mediodía"
            className="p-1.5 rounded text-[#a3b1bf] hover:text-[#f2c361] hover:bg-white/5 cursor-pointer"
          >
            <Sun className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => { onSetTimePreset('atardecer'); e.currentTarget.blur(); }}
            aria-label="Atardecer"
            title="Atardecer"
            className="p-1.5 rounded text-[#a3b1bf] hover:text-[#f2c361] hover:bg-white/5 cursor-pointer"
          >
            <Sunset className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => { onSetTimePreset('noche'); e.currentTarget.blur(); }}
            aria-label="Noche"
            title="Noche"
            className="p-1.5 rounded text-[#a3b1bf] hover:text-[#93c5fd] hover:bg-white/5 cursor-pointer"
          >
            <Moon className="w-3.5 h-3.5" />
          </button>
        </div>

        <label className="hidden md:flex items-center gap-1 px-2 py-1 rounded-md bg-[#121922] border border-white/10 text-xs text-[#c7d2de]">
          {gameState.weather === 'lluvia' || gameState.weather === 'tormenta' ? (
            <CloudRain className="w-3.5 h-3.5 text-[#60a5fa]" />
          ) : gameState.weather === 'nieve' ? (
            <CloudSnow className="w-3.5 h-3.5 text-[#e2e8f0]" />
          ) : gameState.weather === 'niebla' ? (
            <Wind className="w-3.5 h-3.5 text-[#94a3b8]" />
          ) : (
            <CloudSun className="w-3.5 h-3.5 text-[#f2c361]" />
          )}
          <select
            aria-label="Clima"
            value={gameState.weather}
            onChange={(e) => onSetWeather(e.target.value as WeatherType)}
            className="bg-transparent text-xs focus:outline-none cursor-pointer"
          >
            {WEATHER_OPTIONS.map((w) => (
              <option key={w.id} value={w.id} className="bg-[#0e141b] text-[#eef2f6]">
                {w.label}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          onClick={(e) => { onSave(); e.currentTarget.blur(); }}
          aria-label="Guardar partida"
          title="Guardar partida"
          className="p-2 rounded-md bg-[#121922] border border-white/10 text-[#c7d2de] hover:border-[#d9a441]/60 hover:text-[#eef2f6] cursor-pointer"
        >
          <Save className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={(e) => { onToggleMute(); e.currentTarget.blur(); }}
          aria-label={muted ? 'Activar sonido' : 'Silenciar'}
          title={muted ? 'Activar sonido' : 'Silenciar'}
          className="p-2 rounded-md bg-[#121922] border border-white/10 text-[#c7d2de] hover:border-[#d9a441]/60 hover:text-[#eef2f6] cursor-pointer"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={(e) => { onPause(); e.currentTarget.blur(); }}
          aria-label="Pausa"
          title="Pausa (Esc)"
          className="p-2 rounded-md bg-[#121922] border border-white/10 text-[#c7d2de] hover:border-[#d9a441]/60 hover:text-[#eef2f6] cursor-pointer"
        >
          <Pause className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
