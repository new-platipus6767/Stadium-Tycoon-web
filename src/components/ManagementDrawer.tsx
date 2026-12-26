import { X } from 'lucide-react';
import type {
  FacilityZone,
  GameState,
  ManagementTab,
  StadiumCustomization,
  StadiumSnapshot,
} from '../types/stadium';
import { ConstructionTab, CustomizeTab, FacilitiesTab, MapTab } from './tabs/BuildTabs';
import { CrowdTab, EconomyTab, EventsTab, StaffTab } from './tabs/OperationsTabs';
import { MaintenanceTab, MarketingTab, SecurityTab, StatsTab } from './tabs/ClubTabs';
import { StadiumsTab } from './tabs/StadiumsTab';
import { SquadTab } from './tabs/SquadTab';

const TAB_TITLES: Record<ManagementTab, string> = {
  estadios: 'Red de estadios y ciudades',
  plantilla: 'Club, plantilla y mercado de fichajes',
  construccion: 'Construcción del estadio',
  estadio: 'Personalización arquitectónica',
  instalaciones: 'Instalaciones del campus',
  mapa: 'Mapa y expansión de parcelas',
  finanzas: 'Gestión económica',
  eventos: 'Cartelera mensual y eventos',
  personal: 'Personal y empleados',
  publico: 'Público y satisfacción',
  mantenimiento: 'Mantenimiento',
  seguridad: 'Seguridad y normativa',
  marketing: 'Marketing y patrocinadores',
  estadisticas: 'Progresión, liga y objetivos',
};

interface ManagementDrawerProps {
  activeTab: ManagementTab;
  gameState: GameState;
  snapshot: StadiumSnapshot;
  onClose: () => void;
  onAdvancePhase: () => void;
  onCompleteAll: () => void;
  onUpdateCustomization: (patch: Partial<StadiumCustomization>) => void;
  onBuildFacility: (id: string) => void;
  onUnlockParcel: (zone: FacilityZone) => void;
  onAdvanceMonth: () => void;
  onTakeLoan: (amount: number) => void;
  onSetTicketPrice: (price: number) => void;
  onStartEvent: (definitionId: string) => void;
  onStartFixture: (fixtureId: string) => void;
  onSwitchStadium: (stadiumId: string) => void;
  onCreateStadium: (opts: {
    name: string;
    city: string;
    biome: GameState['customization']['biome'];
    shape: GameState['customization']['shape'];
    primaryColor: string;
    secondaryColor: string;
    built?: boolean;
  }) => void;
  onBuyPlayer: (playerId: string) => void;
  onSellPlayer: (playerId: string) => void;
  onRefreshMarket: () => void;
  onRenameClub: (newName: string) => void;
  onHireStaff: (roleId: string) => void;
  onFireStaff: (staffId: string) => void;
  onRepairOne: (id: string) => void;
  onRepairAll: () => void;
  onUpgradeSecurity: (kind: 'cctv' | 'exits' | 'access' | 'fire') => void;
  onToggleSponsor: (sponsorId: string) => void;
  onUpgradeMarketing: () => void;
}

export function ManagementDrawer(props: ManagementDrawerProps) {
  const { activeTab, gameState, snapshot, onClose } = props;

  return (
    <section
      aria-label={TAB_TITLES[activeTab]}
      className="fixed bottom-[92px] left-1/2 -translate-x-1/2 z-20 w-[min(1160px,95vw)] rounded-lg bg-[#0d131a]/95 border border-white/14 p-4 pointer-events-auto"
    >
      <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-3">
        <h2 className="font-display font-bold text-xl tracking-wide text-[#eef2f6]">
          {TAB_TITLES[activeTab]}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar panel"
          className="p-1 rounded hover:bg-white/10 text-[#98a6b5] hover:text-[#eef2f6] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {activeTab === 'estadios' && (
        <StadiumsTab
          gameState={gameState}
          snapshot={snapshot}
          onSwitchStadium={props.onSwitchStadium}
          onCreateStadium={props.onCreateStadium}
        />
      )}
      {activeTab === 'plantilla' && (
        <SquadTab
          gameState={gameState}
          snapshot={snapshot}
          onBuyPlayer={props.onBuyPlayer}
          onSellPlayer={props.onSellPlayer}
          onRefreshMarket={props.onRefreshMarket}
          onRenameClub={props.onRenameClub}
        />
      )}
      {activeTab === 'construccion' && (
        <ConstructionTab
          gameState={gameState}
          onAdvancePhase={props.onAdvancePhase}
          onCompleteAll={props.onCompleteAll}
        />
      )}
      {activeTab === 'estadio' && (
        <CustomizeTab
          customization={gameState.customization}
          onUpdate={props.onUpdateCustomization}
        />
      )}
      {activeTab === 'instalaciones' && (
        <FacilitiesTab gameState={gameState} onBuildFacility={props.onBuildFacility} />
      )}
      {activeTab === 'mapa' && (
        <MapTab gameState={gameState} onUnlockParcel={props.onUnlockParcel} />
      )}
      {activeTab === 'finanzas' && (
        <EconomyTab
          gameState={gameState}
          onAdvanceMonth={props.onAdvanceMonth}
          onTakeLoan={props.onTakeLoan}
          onSetTicketPrice={props.onSetTicketPrice}
        />
      )}
      {activeTab === 'eventos' && (
        <EventsTab
          gameState={gameState}
          snapshot={snapshot}
          onStartEvent={props.onStartEvent}
          onStartFixture={props.onStartFixture}
        />
      )}
      {activeTab === 'personal' && (
        <StaffTab gameState={gameState} onHire={props.onHireStaff} onFire={props.onFireStaff} />
      )}
      {activeTab === 'publico' && <CrowdTab snapshot={snapshot} />}
      {activeTab === 'mantenimiento' && (
        <MaintenanceTab
          gameState={gameState}
          onRepairOne={props.onRepairOne}
          onRepairAll={props.onRepairAll}
        />
      )}
      {activeTab === 'seguridad' && (
        <SecurityTab
          gameState={gameState}
          snapshot={snapshot}
          onUpgradeSecurity={props.onUpgradeSecurity}
        />
      )}
      {activeTab === 'marketing' && (
        <MarketingTab
          gameState={gameState}
          onToggleSponsor={props.onToggleSponsor}
          onUpgradeMarketing={props.onUpgradeMarketing}
        />
      )}
      {activeTab === 'estadisticas' && <StatsTab gameState={gameState} snapshot={snapshot} />}
    </section>
  );
}
