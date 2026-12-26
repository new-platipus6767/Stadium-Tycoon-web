import {
  CONSTRUCTION_PHASES,
  EVENT_DEFINITIONS,
  FACILITIES,
  INITIAL_CHALLENGES,
  INITIAL_SPONSORS,
  MAP_PARCELS,
  PROGRESSION_TIERS,
  RIVAL_TEAMS,
  STAFF_NAMES,
  STAFF_ROLES,
} from './catalog';
import { generateMonthlyFixtures, STADIUM_PRESET_CITIES } from './fixtures';
import {
  computeSquadMonthlyWages,
  computeSquadRating,
  createStarterSquad,
  generateTransferMarket,
  MAX_SQUAD_SIZE,
  MIN_SQUAD_SIZE,
  SCOUT_REFRESH_COST,
} from './players';
import type {
  ActiveEventState,
  CrowdMetrics,
  FacilityZone,
  GameMode,
  GameState,
  HiredStaffMember,
  MonthlyFixture,
  MonthlyLedger,
  StadiumBiome,
  StadiumCustomization,
  StadiumSnapshot,
  StadiumSummary,
  WeatherType,
} from '../types/stadium';

const MONTH_LABELS = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];

export function createInitialMaintenance() {
  return [
    { id: 'cesped', name: 'Césped y drenaje', health: 96, repairBaseCost: 45000, critical: false },
    { id: 'iluminacion', name: 'Iluminación deportiva', health: 94, repairBaseCost: 38000, critical: false },
    { id: 'electricidad', name: 'Red eléctrica', health: 92, repairBaseCost: 42000, critical: false },
    { id: 'agua', name: 'Fontanería y agua', health: 95, repairBaseCost: 30000, critical: false },
    { id: 'ascensores', name: 'Ascensores y escaleras', health: 91, repairBaseCost: 35000, critical: false },
    { id: 'pantallas', name: 'Pantallas y sonido', health: 93, repairBaseCost: 40000, critical: false },
    { id: 'asientos', name: 'Asientos y gradas', health: 97, repairBaseCost: 32000, critical: false },
    { id: 'banos', name: 'Baños y pasillos', health: 90, repairBaseCost: 26000, critical: false },
    { id: 'cubierta', name: 'Cubierta y fachada', health: 96, repairBaseCost: 55000, critical: false },
    { id: 'seguridad_sys', name: 'Sistemas de seguridad', health: 95, repairBaseCost: 36000, critical: false },
  ];
}

export function createSeedHistory(startBalance: number, phase: number): MonthlyLedger[] {
  const factor = phase >= 17 ? 1 : 0.25;
  const rows: MonthlyLedger[] = [];
  let running = Math.max(0, startBalance - Math.round(930000 * factor * 4));
  for (let i = 0; i < 6; i++) {
    const wave = 0.85 + Math.sin(i * 1.1) * 0.14;
    const incomeTickets = Math.round(980000 * factor * wave);
    const incomeSponsors = Math.round(420000 * factor);
    const incomeCommercial = Math.round(380000 * factor * wave);
    const incomeEvents = Math.round(350000 * factor * (i % 2 === 0 ? 1.15 : 0.7));
    const incomeVip = Math.round(220000 * factor);
    const expenseSalaries = Math.round(520000 * factor + 28000);
    const expenseMaintenance = Math.round(310000 * factor + 12000);
    const expenseUtilities = Math.round(260000 * factor + 10000);
    const expenseInsurance = Math.round(180000 * factor + 8000);
    const expenseTaxes = Math.round(150000 * factor + 6000);
    const netProfit =
      incomeTickets +
      incomeSponsors +
      incomeCommercial +
      incomeEvents +
      incomeVip -
      (expenseSalaries + expenseMaintenance + expenseUtilities + expenseInsurance + expenseTaxes);
    running += netProfit;
    rows.push({
      monthIndex: i,
      label: MONTH_LABELS[i],
      incomeTickets,
      incomeSponsors,
      incomeCommercial,
      incomeEvents,
      incomeVip,
      expenseSalaries,
      expenseMaintenance,
      expenseUtilities,
      expenseInsurance,
      expenseTaxes,
      netProfit,
      balanceEnd: Math.max(0, running),
    });
  }
  return rows;
}

export function extractStadiumSummary(state: GameState): StadiumSummary {
  return {
    id: state.activeStadiumId,
    constructionPhase: state.constructionPhase,
    customization: state.customization,
    builtFacilities: state.builtFacilities,
    unlockedParcels: state.unlockedParcels,
    maintenance: state.maintenance,
    security: state.security,
    seasonTickets: state.seasonTickets,
    ticketPrice: state.ticketPrice,
    eventsHosted: state.eventsHosted,
    goalsScored: state.goalsScored,
  };
}

export function syncActiveStadium(state: GameState): GameState {
  const current = extractStadiumSummary(state);
  const exists = state.stadiums.some((s) => s.id === current.id);
  const stadiums = exists
    ? state.stadiums.map((s) => (s.id === current.id ? current : s))
    : [...state.stadiums, current];
  return { ...state, stadiums };
}

export function createInitialGameState(mode: GameMode): GameState {
  const isUnlimited = mode === 'libre' || mode === 'sandbox';
  const startPhase = mode === 'campana' ? 0 : mode === 'desafios' ? 4 : 17;
  // Tighter campaign & challenge funds create real strategic tension around loans, sponsors, and transfers
  const startBalance = isUnlimited ? 999999999 : mode === 'desafios' ? 11500000 : 9800000;
  const startFacilities =
    mode === 'libre' || mode === 'sandbox'
      ? ['vestuarios', 'palcos_vip', 'restaurantes', 'tienda_oficial', 'museo', 'campos_entrenamiento', 'aparcamientos', 'hotel_campus', 'centro_seguridad', 'centro_medico', 'oficinas', 'sala_prensa']
      : mode === 'desafios'
        ? ['aparcamientos', 'almacenes']
        : [];
  const startParcels: FacilityZone[] =
    mode === 'libre' || mode === 'sandbox'
      ? ['estadio', 'sur', 'norte', 'este', 'oeste']
      : ['estadio', 'sur'];

  const startStaff: HiredStaffMember[] =
    mode === 'libre' || mode === 'sandbox'
      ? [
          { id: 'st-1', name: 'Carlos Mendoza', roleId: 'seguridad', salary: 4200, experience: 82, productivity: 1.15, schedule: 'Partido' },
          { id: 'st-2', name: 'Elena Navarro', roleId: 'limpieza', salary: 3100, experience: 74, productivity: 1.08, schedule: 'Mañana' },
          { id: 'st-3', name: 'Javier Ruiz', roleId: 'jardinero', salary: 4600, experience: 88, productivity: 1.2, schedule: 'Mañana' },
          { id: 'st-4', name: 'Lucía Serrano', roleId: 'mantenimiento', salary: 5200, experience: 79, productivity: 1.12, schedule: 'Tarde' },
          { id: 'st-5', name: 'Diego Ortega', roleId: 'medico', salary: 6800, experience: 85, productivity: 1.18, schedule: 'Partido' },
          { id: 'st-6', name: 'Sofia Herrera', roleId: 'admin', salary: 7400, experience: 90, productivity: 1.22, schedule: 'Mañana' },
        ]
      : [
          { id: 'st-1', name: 'Carlos Mendoza', roleId: 'seguridad', salary: 4200, experience: 68, productivity: 1.0, schedule: 'Mañana' },
          { id: 'st-2', name: 'Elena Navarro', roleId: 'limpieza', salary: 3100, experience: 62, productivity: 1.0, schedule: 'Tarde' },
          { id: 'st-3', name: 'Javier Ruiz', roleId: 'jardinero', salary: 4600, experience: 70, productivity: 1.05, schedule: 'Mañana' },
        ];

  const startReputation = mode === 'libre' || mode === 'sandbox' ? 3.8 : mode === 'desafios' ? 1.4 : 0.8;

  const mainStadium: StadiumSummary = {
    id: 'st-main',
    constructionPhase: startPhase,
    customization: {
      name: 'Estadio Horizonte',
      city: 'Madrid Centro',
      biome: 'ciudad',
      clubName: 'FC Horizonte',
      shape: 'oval',
      tierCount: 2,
      capacityMultiplier: mode === 'libre' || mode === 'sandbox' ? 1.0 : 0.9,
      seatPrimaryColor: '#1e4e8c',
      seatSecondaryColor: '#eef2f6',
      facadeStyle: 'cristal',
      facadeColor: '#98a6b5',
      roofStyle: 'completa',
      vipBoxesCount: mode === 'libre' || mode === 'sandbox' ? 28 : 12,
      hasGiantScreens: true,
      floodlightPower: 2,
      pitchPattern: 'rayas',
      sustainabilityLevel: mode === 'libre' || mode === 'sandbox' ? 2 : 1,
    },
    builtFacilities: startFacilities,
    unlockedParcels: startParcels,
    maintenance: createInitialMaintenance(),
    security: {
      accessControl: mode === 'libre' || mode === 'sandbox',
      cctvCameras: mode === 'libre' || mode === 'sandbox' ? 36 : 8,
      emergencyExits: mode === 'libre' || mode === 'sandbox' ? 16 : 6,
      fireProtection: mode === 'libre' || mode === 'sandbox',
      firstAidReady: true,
      evacuationScore: mode === 'libre' || mode === 'sandbox' ? 88 : 54,
      complianceScore: mode === 'libre' || mode === 'sandbox' ? 86 : 48,
    },
    seasonTickets: mode === 'libre' || mode === 'sandbox' ? 14500 : 0,
    ticketPrice: 42,
    eventsHosted: mode === 'libre' || mode === 'sandbox' ? 3 : 0,
    goalsScored: 0,
  };

  // In Libre & Sandbox start immediately with a second coastal stadium so players can switch right away!
  const secondStadium: StadiumSummary | null =
    isUnlimited
      ? {
          id: 'st-costa',
          constructionPhase: 17,
          customization: {
            name: 'Arena Bahía Dorada',
            city: 'Bahía de Valencia',
            biome: 'costa',
            clubName: 'FC Horizonte',
            shape: 'bowl',
            tierCount: 3,
            capacityMultiplier: 1.05,
            seatPrimaryColor: '#0f766e',
            seatSecondaryColor: '#f2e8dc',
            facadeStyle: 'iluminada',
            facadeColor: '#c9d4de',
            roofStyle: 'retractil',
            vipBoxesCount: 36,
            hasGiantScreens: true,
            floodlightPower: 3,
            pitchPattern: 'cuadros',
            sustainabilityLevel: 3,
          },
          builtFacilities: ['vestuarios', 'palcos_vip', 'restaurantes', 'tienda_oficial', 'museo', 'aparcamientos', 'hotel_campus', 'centro_seguridad', 'centro_medico'],
          unlockedParcels: ['estadio', 'sur', 'norte', 'este', 'oeste'],
          maintenance: createInitialMaintenance(),
          security: {
            accessControl: true,
            cctvCameras: 44,
            emergencyExits: 20,
            fireProtection: true,
            firstAidReady: true,
            evacuationScore: 94,
            complianceScore: 92,
          },
          seasonTickets: 24000,
          ticketPrice: 54,
          eventsHosted: 2,
          goalsScored: 5,
        }
      : null;

  const baseState: GameState = {
    mode,
    day: 1,
    month: 7,
    year: 2026,
    hourOfDay: 17.6,
    autoCycleTime: false,
    weather: 'soleado',
    balance: startBalance,
    activeStadiumId: mainStadium.id,
    stadiums: secondStadium ? [mainStadium, secondStadium] : [mainStadium],
    constructionPhase: mainStadium.constructionPhase,
    constructionProgress: mainStadium.constructionPhase > 0 ? 1 : 0,
    reputation: startReputation,
    tierLevel: mode === 'libre' || mode === 'sandbox' ? 3 : 1,
    customization: mainStadium.customization,
    builtFacilities: mainStadium.builtFacilities,
    unlockedParcels: mainStadium.unlockedParcels,
    staff: startStaff,
    squad: createStarterSquad(mode),
    transferMarket: generateTransferMarket(2026 * 12 + 7, startReputation),
    monthlyFixtures: generateMonthlyFixtures(7, 2026, 0),
    scheduledEvents: [],
    activeEvent: null,
    sponsors: INITIAL_SPONSORS.map((s, idx) => ({
      ...s,
      active: (mode === 'libre' || mode === 'sandbox') && idx < 2,
    })),
    loans: [],
    maintenance: mainStadium.maintenance,
    security: mainStadium.security,
    ticketPrice: mainStadium.ticketPrice,
    monthlyHistory: createSeedHistory(isUnlimited ? 12540000 : startBalance, startPhase),
    totalRevenue: isUnlimited ? 14200000 : 2350000,
    totalExpenses: isUnlimited ? 8400000 : 1420000,
    eventsHosted: mainStadium.eventsHosted,
    goalsScored: mainStadium.goalsScored,
    leagueStandings: [
      { team: 'Real Metropolitana', pts: 42, played: 18, gd: 21 },
      { team: 'Atlético del Norte', pts: 38, played: 18, gd: 16 },
      { team: 'FC Horizonte', pts: 36, played: 18, gd: 14, isPlayer: true },
      { team: 'Unión Portuaria', pts: 33, played: 18, gd: 9 },
      { team: 'Sporting Sierra', pts: 29, played: 18, gd: 3 },
      { team: 'Valencia Marina', pts: 25, played: 18, gd: -5 },
    ],
    challenges: INITIAL_CHALLENGES.map((c) => ({ ...c })),
    lastToast: null,
    seasonTickets: mainStadium.seasonTickets,
    marketingLevel: mode === 'libre' || mode === 'sandbox' ? 3 : 1,
  };

  baseState.tierLevel = computeTierLevel(computeStadiumCapacity(baseState), baseState.reputation);
  return baseState;
}

export function isUnlimitedMoney(state: GameState): boolean {
  return state.mode === 'libre' || state.mode === 'sandbox';
}

export function computeSummaryCapacity(s: StadiumSummary): number {
  if (s.constructionPhase < 7) return 0;
  const baseByTier = s.customization.tierCount === 1 ? 12000 : s.customization.tierCount === 2 ? 28000 : 62000;
  const shapeFactor = s.customization.shape === 'bowl' ? 1.12 : s.customization.shape === 'octagonal' ? 0.96 : 1.0;
  const facilityBonus = s.builtFacilities.reduce((sum, fid) => {
    const def = FACILITIES.find((f) => f.id === fid);
    return sum + (def?.capacityBonus ?? 0);
  }, 0);
  const vipSeats = s.customization.vipBoxesCount * 36;
  const completionScale = s.constructionPhase >= 13 ? 1.0 : 0.45;
  return Math.round((baseByTier * shapeFactor * s.customization.capacityMultiplier + facilityBonus + vipSeats) * completionScale);
}

export function computeStadiumCapacity(state: GameState): number {
  return computeSummaryCapacity(extractStadiumSummary(state));
}

export function computePortfolioCapacity(state: GameState): number {
  const synced = syncActiveStadium(state);
  return synced.stadiums.reduce((sum, s) => sum + computeSummaryCapacity(s), 0);
}

export const NEW_STADIUM_COST = 4200000;

export function createAdditionalStadium(
  state: GameState,
  opts: { name: string; city: string; biome: StadiumBiome; shape: StadiumCustomization['shape']; primaryColor: string; secondaryColor: string; built?: boolean },
): { next: GameState; ok: boolean; reason?: string } {
  const trimmedName = opts.name.trim();
  if (!trimmedName) {
    return { next: state, ok: false, reason: 'Escribe un nombre para el nuevo estadio.' };
  }
  const unlimited = isUnlimitedMoney(state);
  const cost = opts.built ? NEW_STADIUM_COST * 2 : NEW_STADIUM_COST;
  if (!unlimited && state.balance < cost) {
    return { next: state, ok: false, reason: `Saldo insuficiente. Necesitas €${formatEuro(cost)}.` };
  }
  const synced = syncActiveStadium(state);
  const newId = `st-${Date.now()}-${synced.stadiums.length}`;
  const startPhase = opts.built || unlimited ? 17 : 1;
  const newStadium: StadiumSummary = {
    id: newId,
    constructionPhase: startPhase,
    customization: {
      name: trimmedName,
      city: opts.city.trim() || STADIUM_PRESET_CITIES[synced.stadiums.length % STADIUM_PRESET_CITIES.length].city,
      biome: opts.biome,
      clubName: state.customization.clubName,
      shape: opts.shape,
      tierCount: 2,
      capacityMultiplier: opts.biome === 'montana' || opts.biome === 'artico' ? 0.96 : 1.05,
      seatPrimaryColor: opts.primaryColor,
      seatSecondaryColor: opts.secondaryColor,
      facadeStyle: opts.biome === 'costa' || opts.biome === 'isla' ? 'iluminada' : 'cristal',
      facadeColor: opts.biome === 'desierto' ? '#d9c49e' : opts.biome === 'artico' ? '#cfdbe6' : '#c6d0d9',
      roofStyle: opts.biome === 'montana' || opts.biome === 'artico' ? 'retractil' : 'completa',
      vipBoxesCount: startPhase >= 17 ? 24 : 8,
      hasGiantScreens: true,
      floodlightPower: 2,
      pitchPattern: opts.biome === 'costa' || opts.biome === 'isla' ? 'cuadros' : 'rayas',
      sustainabilityLevel: opts.biome === 'montana' || opts.biome === 'artico' ? 3 : 2,
    },
    builtFacilities: startPhase >= 17 ? ['vestuarios', 'palcos_vip', 'aparcamientos', 'centro_seguridad'] : [],
    unlockedParcels: startPhase >= 17 ? ['estadio', 'sur', 'norte', 'este', 'oeste'] : ['estadio', 'sur'],
    maintenance: createInitialMaintenance(),
    security: {
      accessControl: startPhase >= 17,
      cctvCameras: startPhase >= 17 ? 32 : 8,
      emergencyExits: startPhase >= 17 ? 16 : 6,
      fireProtection: startPhase >= 17,
      firstAidReady: true,
      evacuationScore: startPhase >= 17 ? 88 : 54,
      complianceScore: startPhase >= 17 ? 86 : 48,
    },
    seasonTickets: startPhase >= 17 ? 9500 : 0,
    ticketPrice: 46,
    eventsHosted: 0,
    goalsScored: 0,
  };

  const nextState: GameState = {
    ...synced,
    balance: unlimited ? synced.balance : synced.balance - cost,
    totalExpenses: synced.totalExpenses + (unlimited ? 0 : cost),
    stadiums: [...synced.stadiums, newStadium],
    activeStadiumId: newId,
    constructionPhase: newStadium.constructionPhase,
    constructionProgress: 1,
    customization: newStadium.customization,
    builtFacilities: newStadium.builtFacilities,
    unlockedParcels: newStadium.unlockedParcels,
    maintenance: newStadium.maintenance,
    security: newStadium.security,
    seasonTickets: newStadium.seasonTickets,
    ticketPrice: newStadium.ticketPrice,
    eventsHosted: newStadium.eventsHosted,
    goalsScored: newStadium.goalsScored,
    activeEvent: null,
    monthlyFixtures: generateMonthlyFixtures(synced.month, synced.year, synced.stadiums.length),
    lastToast: { id: Date.now(), text: `¡Nuevo estadio inaugurado en tu red: ${trimmedName}!`, tone: 'gold' },
  };
  nextState.tierLevel = computeTierLevel(computeStadiumCapacity(nextState), nextState.reputation);
  return { next: nextState, ok: true };
}

export function switchActiveStadium(state: GameState, stadiumId: string): GameState {
  if (state.activeStadiumId === stadiumId) return state;
  const synced = syncActiveStadium(state);
  const target = synced.stadiums.find((s) => s.id === stadiumId);
  if (!target) return state;
  const idx = synced.stadiums.findIndex((s) => s.id === stadiumId);

  const nextState: GameState = {
    ...synced,
    activeStadiumId: target.id,
    constructionPhase: target.constructionPhase,
    constructionProgress: 1,
    customization: target.customization,
    builtFacilities: target.builtFacilities,
    unlockedParcels: target.unlockedParcels,
    maintenance: target.maintenance,
    security: target.security,
    seasonTickets: target.seasonTickets,
    ticketPrice: target.ticketPrice,
    eventsHosted: target.eventsHosted,
    goalsScored: target.goalsScored,
    activeEvent: null,
    monthlyFixtures: generateMonthlyFixtures(synced.month, synced.year, idx),
    lastToast: { id: Date.now(), text: `Cambiado a ${target.customization.name} (${target.customization.city})`, tone: 'gold' },
  };
  nextState.tierLevel = computeTierLevel(computeStadiumCapacity(nextState), nextState.reputation);
  return nextState;
}

export function computeTierLevel(capacity: number, reputation: number): 1 | 2 | 3 | 4 | 5 {
  let result: 1 | 2 | 3 | 4 | 5 = 1;
  for (const tier of PROGRESSION_TIERS) {
    if (capacity >= tier.minCapacity && reputation >= tier.minReputation) {
      result = tier.level;
    }
  }
  return result;
}

export function computeMaintenanceAverage(state: GameState): number {
  if (state.maintenance.length === 0) return 100;
  const total = state.maintenance.reduce((acc, item) => acc + item.health, 0);
  return Math.round(total / state.maintenance.length);
}

export function computeSecurityCompliance(state: GameState): number {
  const secStaff = state.staff.filter((s) => s.roleId === 'seguridad').length;
  const medStaff = state.staff.filter((s) => s.roleId === 'medico').length;
  const facilityBonus = state.builtFacilities.reduce((sum, fid) => {
    const def = FACILITIES.find((f) => f.id === fid);
    return sum + (def?.securityBonus ?? 0);
  }, 0);
  const accessPts = state.security.accessControl ? 14 : 0;
  const firePts = state.security.fireProtection ? 12 : 0;
  const aidPts = state.security.firstAidReady ? 8 : 0;
  const cctvPts = Math.min(20, state.security.cctvCameras * 0.55);
  const exitPts = Math.min(18, state.security.emergencyExits * 1.1);
  const staffPts = Math.min(24, secStaff * 6 + medStaff * 5);
  return Math.min(100, Math.round(10 + accessPts + firePts + aidPts + cctvPts + exitPts + staffPts + facilityBonus * 0.6));
}

export function computeWeatherAttendanceMultiplier(weather: WeatherType, roofStyle: StadiumCustomization['roofStyle']): number {
  const roofShield = roofStyle === 'completa' || roofStyle === 'retractil' ? 0.5 : roofStyle === 'parcial' ? 0.25 : 0;
  switch (weather) {
    case 'soleado':
      return 1.0;
    case 'nublado':
      return 0.96;
    case 'lluvia':
      return Math.min(1, 0.85 + roofShield * 0.14);
    case 'tormenta':
      return Math.min(1, 0.72 + roofShield * 0.2);
    case 'nieve':
      return Math.min(1, 0.78 + roofShield * 0.18);
    case 'niebla':
      return 0.9;
  }
}

export function computeCrowdMetrics(state: GameState): CrowdMetrics {
  const maintenanceAvg = computeMaintenanceAverage(state);
  const safety = computeSecurityCompliance(state);
  const cleaners = state.staff.filter((s) => s.roleId === 'limpieza').length;
  const ticketStaff = state.staff.filter((s) => s.roleId === 'taquillero').length;
  const facilitySat = state.builtFacilities.reduce((sum, fid) => {
    const def = FACILITIES.find((f) => f.id === fid);
    return sum + (def?.satisfactionBonus ?? 0);
  }, 0);

  const cleanliness = Math.min(100, Math.round(45 + cleaners * 14 + (maintenanceAvg - 50) * 0.4));
  const comfort = Math.min(
    100,
    Math.round(35 + state.constructionPhase * 2 + (state.customization.roofStyle === 'completa' || state.customization.roofStyle === 'retractil' ? 14 : 4) + state.customization.vipBoxesCount * 0.4),
  );
  const visibility = Math.min(
    100,
    Math.round(58 + (state.customization.hasGiantScreens ? 18 : 0) + state.customization.floodlightPower * 6 - (state.weather === 'niebla' ? 14 : 0)),
  );
  const idealPrice = 30 + state.reputation * 13;
  const priceRatio = state.ticketPrice / Math.max(15, idealPrice);
  const valueForMoney = Math.max(10, Math.min(100, Math.round(110 - priceRatio * 48)));
  const services = Math.min(100, Math.round(32 + facilitySat * 1.1));
  const queueScore = Math.min(100, Math.round(42 + ticketStaff * 14 + (state.builtFacilities.includes('taquillas') ? 22 : 0)));

  const satisfaction = Math.min(
    100,
    Math.round(cleanliness * 0.16 + safety * 0.18 + comfort * 0.16 + visibility * 0.12 + valueForMoney * 0.14 + services * 0.14 + queueScore * 0.1),
  );

  const lastCompleted = [...state.scheduledEvents].reverse().find((e) => e.completed);
  return {
    satisfaction,
    cleanliness,
    safety,
    comfort,
    visibility,
    valueForMoney,
    services,
    queueScore,
    averageTicketPrice: state.ticketPrice,
    attendanceLastEvent: lastCompleted?.attendance ?? Math.round(computeStadiumCapacity(state) * (state.constructionPhase >= 17 ? 0.82 : 0)),
  };
}

export function computeMonthlyProjection(state: GameState) {
  const synced = syncActiveStadium(state);
  const activeCap = computeStadiumCapacity(synced);
  const extraPortfolioCap = synced.stadiums
    .filter((s) => s.id !== synced.activeStadiumId)
    .reduce((sum, s) => sum + computeSummaryCapacity(s), 0);

  const sponsorIncome = synced.sponsors.filter((s) => s.active).reduce((sum, s) => sum + s.monthlyPay, 0);
  const facilityIncome = synced.stadiums.reduce((acc, st) => {
    return acc + st.builtFacilities.reduce((sum, fid) => sum + (FACILITIES.find((f) => f.id === fid)?.revenueMonthly ?? 0), 0);
  }, 0);
  const adminCount = synced.staff.filter((s) => s.roleId === 'admin').length;
  const marketingBoost = 1 + (synced.marketingLevel - 1) * 0.08 + adminCount * 0.05;
  const ticketBase = synced.constructionPhase >= 17 ? Math.round(activeCap * 0.72 * synced.ticketPrice * 1.2) : synced.constructionPhase >= 14 ? Math.round(activeCap * 0.35 * synced.ticketPrice) : 0;
  const portfolioTicketBonus = Math.round(extraPortfolioCap * 18);
  const vipIncome = synced.builtFacilities.includes('palcos_vip') ? synced.customization.vipBoxesCount * 6200 : synced.customization.vipBoxesCount * 2200;
  const seasonTicketIncome = Math.round(synced.seasonTickets * synced.ticketPrice * 0.35);

  const incomeTickets = Math.round((ticketBase + portfolioTicketBonus + seasonTicketIncome) * marketingBoost);
  const incomeCommercial = Math.round(facilityIncome * marketingBoost);
  const incomeEvents = synced.constructionPhase >= 15 ? Math.round((activeCap + extraPortfolioCap * 0.5) * 4.5 * marketingBoost) : 0;
  const totalIncome = incomeTickets + sponsorIncome + incomeCommercial + incomeEvents + vipIncome;

  const staffSalaries = synced.staff.reduce((sum, s) => sum + s.salary, 0);
  const squadWages = computeSquadMonthlyWages(synced.squad);
  const salaries = staffSalaries + squadWages;
  const facilityUpkeep = synced.stadiums.reduce((acc, st) => {
    return acc + st.builtFacilities.reduce((sum, fid) => sum + (FACILITIES.find((f) => f.id === fid)?.upkeepMonthly ?? 0), 0);
  }, 0);
  const loanPayments = synced.loans.reduce((sum, l) => sum + l.monthlyPayment, 0);
  const sustSavings = 1 - synced.customization.sustainabilityLevel * 0.08;
  const utilities = Math.round((52000 + (activeCap + extraPortfolioCap * 0.4) * 2.8 + synced.customization.floodlightPower * 22000) * sustSavings);
  const insurance = Math.round(38000 + (activeCap + extraPortfolioCap) * 1.25);
  const taxes = Math.round(totalIncome * 0.14);
  const maintenanceCost = Math.round(facilityUpkeep + 32000 + synced.constructionPhase * 8500);
  const totalExpense = salaries + maintenanceCost + utilities + insurance + taxes + loanPayments;

  return {
    incomeTickets,
    incomeSponsors: sponsorIncome,
    incomeCommercial,
    incomeEvents,
    incomeVip: vipIncome,
    expenseSalaries: salaries,
    expenseMaintenance: maintenanceCost,
    expenseUtilities: utilities,
    expenseInsurance: insurance,
    expenseTaxes: taxes + loanPayments,
    totalIncome,
    totalExpense,
    netProfit: totalIncome - totalExpense,
  };
}

export function getSnapshot(state: GameState): StadiumSnapshot {
  const capacity = computeStadiumCapacity(state);
  const portfolioCapacity = computePortfolioCapacity(state);
  const tierLevel = computeTierLevel(capacity, state.reputation);
  const tierInfo = PROGRESSION_TIERS.find((t) => t.level === tierLevel) ?? PROGRESSION_TIERS[0];
  const crowd = computeCrowdMetrics(state);
  const proj = computeMonthlyProjection(state);
  const securityCompliance = computeSecurityCompliance(state);
  const maintenanceAverage = computeMaintenanceAverage(state);
  const occupancyRate = capacity > 0 ? Math.min(100, Math.round((crowd.attendanceLastEvent / capacity) * 100)) : 0;

  const squadRating = computeSquadRating(state.squad);
  const squadWageMonthly = computeSquadMonthlyWages(state.squad);

  return {
    capacity,
    portfolioCapacity,
    stadiumCount: state.stadiums.length,
    tierLevel,
    tierName: tierInfo.name,
    crowd,
    projectedMonthlyIncome: proj.totalIncome,
    projectedMonthlyExpense: proj.totalExpense,
    projectedMonthlyProfit: proj.netProfit,
    securityCompliance,
    maintenanceAverage,
    occupancyRate,
    squadRating,
    squadWageMonthly,
  };
}

export function advanceConstructionPhase(state: GameState): { next: GameState; ok: boolean; reason?: string } {
  if (state.constructionPhase >= 17) {
    return { next: state, ok: false, reason: 'El estadio ya está inaugurado.' };
  }
  const nextDef = CONSTRUCTION_PHASES[state.constructionPhase];
  if (!isUnlimitedMoney(state) && state.balance < nextDef.cost) {
    return { next: state, ok: false, reason: `Saldo insuficiente. Necesitas €${formatEuro(nextDef.cost)}.` };
  }
  const newPhase = state.constructionPhase + 1;
  const newBalance = isUnlimitedMoney(state) ? state.balance : state.balance - nextDef.cost;
  const newRep = Math.min(5, Number((state.reputation + nextDef.reputationBonus).toFixed(2)));
  let updated: GameState = {
    ...state,
    constructionPhase: newPhase,
    constructionProgress: 1,
    balance: newBalance,
    totalExpenses: state.totalExpenses + nextDef.cost,
    reputation: newRep,
    seasonTickets: newPhase >= 17 ? Math.max(state.seasonTickets, 8500) : state.seasonTickets,
    lastToast: {
      id: Date.now(),
      text: `Fase ${newPhase} completada: ${nextDef.title}`,
      tone: newPhase === 17 ? 'gold' : 'green',
    },
  };
  updated = syncActiveStadium(updated);
  updated.tierLevel = computeTierLevel(computeStadiumCapacity(updated), updated.reputation);
  updated.challenges = evaluateChallenges(updated);
  return { next: updated, ok: true };
}

export function completeAllConstruction(state: GameState): GameState {
  const remainingCost = CONSTRUCTION_PHASES.slice(state.constructionPhase).reduce((s, p) => s + p.cost, 0);
  if (!isUnlimitedMoney(state) && state.balance < remainingCost) {
    return {
      ...state,
      lastToast: { id: Date.now(), text: `Necesitas €${formatEuro(remainingCost)} para completar toda la obra.`, tone: 'amber' },
    };
  }
  let updated: GameState = {
    ...state,
    constructionPhase: 17,
    constructionProgress: 1,
    balance: isUnlimitedMoney(state) ? state.balance : state.balance - remainingCost,
    reputation: Math.min(5, Math.max(state.reputation, 3.2)),
    seasonTickets: Math.max(state.seasonTickets, 12000),
    lastToast: { id: Date.now(), text: 'Estadio inaugurado al completo. ¡Fuegos artificiales listos!', tone: 'gold' },
  };
  updated = syncActiveStadium(updated);
  updated.tierLevel = computeTierLevel(computeStadiumCapacity(updated), updated.reputation);
  updated.challenges = evaluateChallenges(updated);
  return updated;
}

export function buildFacility(state: GameState, facilityId: string): { next: GameState; ok: boolean; reason?: string } {
  const def = FACILITIES.find((f) => f.id === facilityId);
  if (!def) return { next: state, ok: false, reason: 'Instalación no encontrada.' };
  if (state.builtFacilities.includes(facilityId)) {
    return { next: state, ok: false, reason: 'Ya construida.' };
  }
  if (!state.unlockedParcels.includes(def.zone)) {
    return { next: state, ok: false, reason: `Desbloquea primero la parcela ${def.zone.toUpperCase()} en Mapa.` };
  }
  if (state.constructionPhase < def.unlockPhase) {
    return { next: state, ok: false, reason: `Requiere Fase ${def.unlockPhase} de construcción.` };
  }
  if (!isUnlimitedMoney(state) && state.balance < def.cost) {
    return { next: state, ok: false, reason: `Saldo insuficiente (€${formatEuro(def.cost)}).` };
  }
  let updated: GameState = {
    ...state,
    balance: isUnlimitedMoney(state) ? state.balance : state.balance - def.cost,
    totalExpenses: state.totalExpenses + def.cost,
    builtFacilities: [...state.builtFacilities, facilityId],
    reputation: Math.min(5, Number((state.reputation + def.reputationBonus).toFixed(2))),
    lastToast: { id: Date.now(), text: `Instalación construida: ${def.name}`, tone: 'green' },
  };
  updated.security.complianceScore = computeSecurityCompliance(updated);
  updated = syncActiveStadium(updated);
  updated.tierLevel = computeTierLevel(computeStadiumCapacity(updated), updated.reputation);
  updated.challenges = evaluateChallenges(updated);
  return { next: updated, ok: true };
}

export function unlockParcel(state: GameState, zone: FacilityZone): { next: GameState; ok: boolean; reason?: string } {
  if (state.unlockedParcels.includes(zone)) return { next: state, ok: false, reason: 'Parcela ya desbloqueada.' };
  const parcel = MAP_PARCELS.find((p) => p.id === zone);
  if (!parcel) return { next: state, ok: false, reason: 'Parcela no válida.' };
  if (!isUnlimitedMoney(state) && state.balance < parcel.unlockCost) {
    return { next: state, ok: false, reason: `Saldo insuficiente (€${formatEuro(parcel.unlockCost)}).` };
  }
  const updated = syncActiveStadium({
    ...state,
    balance: isUnlimitedMoney(state) ? state.balance : state.balance - parcel.unlockCost,
    totalExpenses: state.totalExpenses + parcel.unlockCost,
    unlockedParcels: [...state.unlockedParcels, zone],
    lastToast: { id: Date.now(), text: `Parcela desbloqueada: ${parcel.name}`, tone: 'gold' },
  });
  return { next: updated, ok: true };
}

export function hireStaff(state: GameState, roleId: string): { next: GameState; ok: boolean; reason?: string } {
  const role = STAFF_ROLES.find((r) => r.id === roleId);
  if (!role) return { next: state, ok: false, reason: 'Rol no válido.' };
  if (!isUnlimitedMoney(state) && state.balance < role.hireCost) {
    return { next: state, ok: false, reason: `Saldo insuficiente (€${formatEuro(role.hireCost)}).` };
  }
  const idx = state.staff.length;
  const member: HiredStaffMember = {
    id: `st-${Date.now()}-${idx}`,
    name: STAFF_NAMES[idx % STAFF_NAMES.length],
    roleId,
    salary: role.monthlySalary,
    experience: 60 + ((idx * 13) % 35),
    productivity: Number((0.95 + ((idx * 7) % 30) / 100).toFixed(2)),
    schedule: idx % 3 === 0 ? 'Mañana' : idx % 3 === 1 ? 'Tarde' : 'Partido',
  };
  let updated: GameState = {
    ...state,
    balance: isUnlimitedMoney(state) ? state.balance : state.balance - role.hireCost,
    staff: [...state.staff, member],
    lastToast: { id: Date.now(), text: `Contratado: ${member.name} (${role.role})`, tone: 'green' },
  };
  updated.security.complianceScore = computeSecurityCompliance(updated);
  updated = syncActiveStadium(updated);
  return { next: updated, ok: true };
}

export function fireStaff(state: GameState, staffId: string): GameState {
  let updated: GameState = {
    ...state,
    staff: state.staff.filter((s) => s.id !== staffId),
  };
  updated.security.complianceScore = computeSecurityCompliance(updated);
  updated = syncActiveStadium(updated);
  return updated;
}

export function renameClub(state: GameState, newName: string): GameState {
  const clean = newName.trim().slice(0, 28);
  if (!clean) return state;
  const updatedCustomization = { ...state.customization, clubName: clean };
  const stadiums = state.stadiums.map((st) => ({
    ...st,
    customization: { ...st.customization, clubName: clean },
  }));
  const leagueStandings = state.leagueStandings.map((row) =>
    row.isPlayer ? { ...row, team: clean } : row,
  );
  return syncActiveStadium({
    ...state,
    customization: updatedCustomization,
    stadiums,
    leagueStandings,
    lastToast: { id: Date.now(), text: `Club renombrado a: ${clean}`, tone: 'gold' },
  });
}

export function buyPlayer(state: GameState, playerId: string): { next: GameState; ok: boolean; reason?: string } {
  if (state.squad.length >= MAX_SQUAD_SIZE) {
    return { next: state, ok: false, reason: `Plantilla llena (máx. ${MAX_SQUAD_SIZE} jugadores).` };
  }
  const target = state.transferMarket.find((p) => p.id === playerId);
  if (!target) return { next: state, ok: false, reason: 'Jugador no disponible en el mercado.' };
  const unlimited = isUnlimitedMoney(state);
  if (!unlimited && state.balance < target.transferFee) {
    return { next: state, ok: false, reason: `Saldo insuficiente. Necesitas €${formatEuro(target.transferFee)}.` };
  }
  return {
    ok: true,
    next: {
      ...state,
      balance: unlimited ? state.balance : state.balance - target.transferFee,
      totalExpenses: state.totalExpenses + (unlimited ? 0 : target.transferFee),
      squad: [...state.squad, target],
      transferMarket: state.transferMarket.filter((p) => p.id !== playerId),
      lastToast: {
        id: Date.now(),
        text: `¡Fichado! ${target.name} (${target.position} · ${target.rating} OVR)`,
        tone: 'green',
      },
    },
  };
}

export function sellPlayer(state: GameState, playerId: string): { next: GameState; ok: boolean; reason?: string } {
  if (state.squad.length <= MIN_SQUAD_SIZE) {
    return { next: state, ok: false, reason: `Mínimo ${MIN_SQUAD_SIZE} jugadores en plantilla.` };
  }
  const target = state.squad.find((p) => p.id === playerId);
  if (!target) return { next: state, ok: false, reason: 'Jugador no encontrado.' };
  const sellPrice = Math.round(target.transferFee * 0.72);
  const unlimited = isUnlimitedMoney(state);
  return {
    ok: true,
    next: {
      ...state,
      balance: unlimited ? state.balance : state.balance + sellPrice,
      totalRevenue: state.totalRevenue + sellPrice,
      squad: state.squad.filter((p) => p.id !== playerId),
      lastToast: {
        id: Date.now(),
        text: `Vendido ${target.name} por €${formatEuro(sellPrice)}`,
        tone: 'amber',
      },
    },
  };
}

export function refreshTransferMarket(state: GameState): { next: GameState; ok: boolean; reason?: string } {
  const unlimited = isUnlimitedMoney(state);
  if (!unlimited && state.balance < SCOUT_REFRESH_COST) {
    return { next: state, ok: false, reason: `Necesitas €${formatEuro(SCOUT_REFRESH_COST)} para ojeadores.` };
  }
  return {
    ok: true,
    next: {
      ...state,
      balance: unlimited ? state.balance : state.balance - SCOUT_REFRESH_COST,
      totalExpenses: state.totalExpenses + (unlimited ? 0 : SCOUT_REFRESH_COST),
      transferMarket: generateTransferMarket(Date.now() % 99999, state.reputation),
      lastToast: { id: Date.now(), text: 'Ojeadores enviaron 8 nuevos jugadores al mercado.', tone: 'gold' },
    },
  };
}

export function startMonthlyFixture(state: GameState, fixtureId: string): { next: GameState; ok: boolean; reason?: string } {
  if (state.activeEvent) {
    return { next: state, ok: false, reason: 'Ya hay un evento en curso.' };
  }
  const fx: MonthlyFixture | undefined = state.monthlyFixtures.find((f) => f.id === fixtureId);
  if (!fx) return { next: state, ok: false, reason: 'Partido no encontrado.' };
  if (fx.played) return { next: state, ok: false, reason: 'Este partido ya se disputó este mes.' };
  if (state.constructionPhase < fx.minPhase) {
    return { next: state, ok: false, reason: `Requiere Fase ${fx.minPhase} de construcción.` };
  }
  const secScore = computeSecurityCompliance(state);
  if (secScore < fx.minSecurity && state.mode !== 'sandbox') {
    return { next: state, ok: false, reason: `Seguridad insuficiente (${secScore}% / mín. ${fx.minSecurity}%).` };
  }
  if (!isUnlimitedMoney(state) && state.balance < fx.productionCost) {
    return { next: state, ok: false, reason: `Saldo insuficiente (€${formatEuro(fx.productionCost)}).` };
  }

  const capacity = computeStadiumCapacity(state);
  const weatherMult = computeWeatherAttendanceMultiplier(fx.atmosphere, state.customization.roofStyle);
  const repBoost = 0.78 + state.reputation * 0.08;
  const attendance = Math.min(capacity, Math.max(800, Math.round(capacity * fx.attendanceRatio * weatherMult * repBoost)));

  const activeEvent: ActiveEventState = {
    eventId: `ev-${Date.now()}`,
    definitionId: fx.id,
    fixtureId: fx.id,
    name: `${fx.title} · ${fx.competition}`,
    category: fx.category,
    progress: 0,
    attendance,
    homeScore: 0,
    awayScore: 0,
    awayTeam: fx.rival,
    rivalStrength: fx.rivalStrength,
    lastHighlight: fx.highlightsPool[0] ?? '¡Arranca el espectáculo!',
    highlightsPool: fx.highlightsPool,
    revenueMultiplier: fx.revenueMultiplier,
    elapsedSeconds: 0,
    durationSeconds: 16,
    ticketPrice: fx.ticketPrice,
    productionCost: fx.productionCost,
    fireworksActive: fx.revenueMultiplier >= 1.35 || fx.category === 'musical',
  };

  return {
    ok: true,
    next: {
      ...state,
      weather: fx.atmosphere,
      hourOfDay: fx.preferredHour,
      balance: isUnlimitedMoney(state) ? state.balance : state.balance - fx.productionCost,
      totalExpenses: state.totalExpenses + fx.productionCost,
      activeEvent,
      lastToast: { id: Date.now(), text: `¡Comienza ${fx.title} vs ${fx.rival}! (${formatNumber(attendance)} esp.)`, tone: 'gold' },
    },
  };
}

export function startEventNow(state: GameState, definitionId: string, customPrice?: number): { next: GameState; ok: boolean; reason?: string } {
  if (state.activeEvent) {
    return { next: state, ok: false, reason: 'Ya hay un evento en curso.' };
  }
  const def = EVENT_DEFINITIONS.find((e) => e.id === definitionId);
  if (!def) return { next: state, ok: false, reason: 'Evento no encontrado.' };
  if (state.constructionPhase < def.minPhase) {
    return { next: state, ok: false, reason: `Completa la Fase ${def.minPhase} para organizar este evento.` };
  }
  const secScore = computeSecurityCompliance(state);
  if (secScore < def.minSecurity && state.mode !== 'sandbox') {
    return { next: state, ok: false, reason: `Seguridad insuficiente (${secScore}% / mín. ${def.minSecurity}%).` };
  }
  if (!isUnlimitedMoney(state) && state.balance < def.productionCost) {
    return { next: state, ok: false, reason: `Saldo insuficiente (€${formatEuro(def.productionCost)}).` };
  }

  const ticketPrice = customPrice ?? def.baseTicketPrice;
  const capacity = computeStadiumCapacity(state);
  const weatherMult = computeWeatherAttendanceMultiplier(state.weather, state.customization.roofStyle);
  const repBoost = 0.72 + state.reputation * 0.08;
  const pricePenalty = ticketPrice > def.baseTicketPrice * 1.4 ? 0.74 : ticketPrice < def.baseTicketPrice * 0.85 ? 1.12 : 1.0;
  const attendance = Math.min(capacity, Math.max(500, Math.round(capacity * def.baseAttendanceRatio * weatherMult * repBoost * pricePenalty)));
  const awayTeam = RIVAL_TEAMS[state.eventsHosted % RIVAL_TEAMS.length];

  const activeEvent: ActiveEventState = {
    eventId: `ev-${Date.now()}`,
    definitionId: def.id,
    name: def.name,
    category: def.category,
    progress: 0,
    attendance,
    homeScore: 0,
    awayScore: 0,
    awayTeam,
    lastHighlight: def.category === 'musical' ? '¡Luces encendidas y público entregado!' : '¡Pitido inicial sobre el césped!',
    elapsedSeconds: 0,
    durationSeconds: 16,
    ticketPrice,
    productionCost: def.productionCost,
    fireworksActive: def.id === 'final_internacional' || def.category === 'musical',
  };

  return {
    ok: true,
    next: {
      ...state,
      balance: isUnlimitedMoney(state) ? state.balance : state.balance - def.productionCost,
      totalExpenses: state.totalExpenses + def.productionCost,
      activeEvent,
      lastToast: { id: Date.now(), text: `¡Comienza: ${def.name}! (${formatNumber(attendance)} espectadores)`, tone: 'gold' },
    },
  };
}

export function stepActiveEvent(state: GameState, dt: number): { next: GameState; goalScored?: boolean; finished?: boolean } {
  const ev = state.activeEvent;
  if (!ev) return { next: state };

  const elapsed = ev.elapsedSeconds + dt;
  const progress = Math.min(1, elapsed / ev.durationSeconds);
  let homeScore = ev.homeScore;
  let awayScore = ev.awayScore;
  let lastHighlight = ev.lastHighlight;
  let goalScored = false;

  if (ev.category === 'deportivo') {
    const prevTick = Math.floor(ev.elapsedSeconds / 3.2);
    const nextTick = Math.floor(elapsed / 3.2);
    if (nextTick > prevTick && progress < 0.96) {
      // Match difficulty depends directly on squad OVR vs rival strength!
      const squadOvr = computeSquadRating(state.squad);
      const rivalOvr = ev.rivalStrength ?? (68 + (state.eventsHosted % 4) * 5);
      const diff = (squadOvr - rivalOvr) / 100; // e.g. -0.20 if weaker, +0.15 if stronger
      const homeChance = Math.max(0.14, Math.min(0.66, 0.36 + diff * 1.45));
      const awayChance = Math.max(0.14, Math.min(0.68, 0.38 - diff * 1.25));
      const roll = ((nextTick * 37 + state.eventsHosted * 19 + ev.attendance + squadOvr) % 100) / 100;
      if (roll < homeChance) {
        homeScore += 1;
        goalScored = true;
        const forwards = state.squad.filter((p) => p.position === 'DEL' || p.position === 'MED');
        const scorer = forwards.length > 0 ? forwards[(nextTick + state.eventsHosted) % forwards.length] : null;
        lastHighlight = scorer
          ? `¡GOOOL de ${scorer.name}! (${homeScore}-${awayScore})`
          : `¡GOOOL de ${state.customization.clubName}! (${homeScore}-${awayScore})`;
      } else if (roll < homeChance + awayChance) {
        awayScore += 1;
        lastHighlight = `Gol de ${ev.awayTeam} (${homeScore}-${awayScore})`;
      } else if (ev.highlightsPool && ev.highlightsPool.length > 0) {
        lastHighlight = ev.highlightsPool[nextTick % ev.highlightsPool.length];
      } else {
        lastHighlight = 'Gran parada bajo palos. ¡La grada ruge!';
      }
    }
  } else if (ev.category === 'musical' || ev.category === 'especial') {
    if (progress > 0.35 && ev.progress <= 0.35) {
      lastHighlight = ev.highlightsPool?.[1] ?? '¡Momento cumbre del espectáculo!';
    } else if (progress > 0.72 && ev.progress <= 0.72) {
      lastHighlight = ev.highlightsPool?.[2] ?? '¡Gran final con todo el estadio iluminado!';
    }
  }

  if (progress >= 1) {
    const def = EVENT_DEFINITIONS.find((d) => d.id === ev.definitionId);
    const fx = ev.fixtureId ? state.monthlyFixtures.find((f) => f.id === ev.fixtureId) : undefined;
    const merchSpend = state.builtFacilities.includes('tienda_oficial') ? 14 : 6;
    const foodSpend = state.builtFacilities.includes('restaurantes') ? 16 : 7;
    const mult = ev.revenueMultiplier ?? 1;
    const outcomeBonus =
      ev.category !== 'deportivo' ? 1 : homeScore > awayScore ? 1.18 : homeScore === awayScore ? 0.96 : 0.78;
    const revenue = Math.round(ev.attendance * (ev.ticketPrice + merchSpend + foodSpend) * mult * outcomeBonus * (1 + (state.marketingLevel - 1) * 0.06));
    const profit = revenue - ev.productionCost;
    const baseRep = fx?.reputationGain ?? def?.reputationGain ?? 0.14;
    const repGain = ev.category === 'deportivo' && homeScore < awayScore ? -0.08 : baseRep;

    const record = {
      id: ev.eventId,
      definitionId: ev.definitionId,
      name: ev.name,
      category: ev.category,
      day: state.day,
      ticketPrice: ev.ticketPrice,
      completed: true,
      attendance: ev.attendance,
      revenue,
      profit,
      scoreHome: ev.category === 'deportivo' ? homeScore : undefined,
      scoreAway: ev.category === 'deportivo' ? awayScore : undefined,
    };

    const standings = state.leagueStandings
      .map((t) => {
        if (!t.isPlayer || ev.category !== 'deportivo') return t;
        const ptsAdd = homeScore > awayScore ? 3 : homeScore === awayScore ? 1 : 0;
        return { ...t, pts: t.pts + ptsAdd, played: t.played + 1, gd: t.gd + (homeScore - awayScore) };
      })
      .sort((a, b) => b.pts - a.pts);

    const updatedFixtures = ev.fixtureId
      ? state.monthlyFixtures.map((f) =>
          f.id === ev.fixtureId
            ? {
                ...f,
                played: true,
                resultText: ev.category === 'deportivo' ? `${homeScore} - ${awayScore}` : '¡Lleno!',
              }
            : f,
        )
      : state.monthlyFixtures;

    let updated: GameState = {
      ...state,
      balance: isUnlimitedMoney(state) ? state.balance : state.balance + revenue,
      totalRevenue: state.totalRevenue + revenue,
      reputation: Math.min(5, Number((state.reputation + repGain).toFixed(2))),
      eventsHosted: state.eventsHosted + 1,
      goalsScored: state.goalsScored + homeScore,
      monthlyFixtures: updatedFixtures,
      scheduledEvents: [...state.scheduledEvents, record],
      activeEvent: null,
      leagueStandings: standings,
      maintenance: state.maintenance.map((m) => ({
        ...m,
        health: Math.max(25, m.health - (state.weather === 'tormenta' ? 6 : 3)),
        critical: m.health - 3 < 50,
      })),
      lastToast: {
        id: Date.now(),
        text: `Finalizado: ${ev.name} · +€${formatEuro(revenue)}`,
        tone: profit >= 0 ? 'green' : 'amber',
      },
    };
    updated = syncActiveStadium(updated);
    updated.tierLevel = computeTierLevel(computeStadiumCapacity(updated), updated.reputation);
    updated.challenges = evaluateChallenges(updated);
    return { next: updated, goalScored, finished: true };
  }

  return {
    goalScored,
    next: {
      ...state,
      activeEvent: {
        ...ev,
        elapsedSeconds: elapsed,
        progress,
        homeScore,
        awayScore,
        lastHighlight,
      },
    },
  };
}

export function advanceMonth(state: GameState): GameState {
  const proj = computeMonthlyProjection(state);
  const nextMonth = state.month === 12 ? 1 : state.month + 1;
  const nextYear = state.month === 12 ? state.year + 1 : state.year;
  const newBalance = isUnlimitedMoney(state) ? state.balance : Math.max(0, state.balance + proj.netProfit);

  const lastMonthIndex = state.monthlyHistory.reduce((max, row) => Math.max(max, row.monthIndex), -1);
  const ledger: MonthlyLedger = {
    monthIndex: lastMonthIndex + 1,
    label: MONTH_LABELS[nextMonth - 1],
    incomeTickets: proj.incomeTickets,
    incomeSponsors: proj.incomeSponsors,
    incomeCommercial: proj.incomeCommercial,
    incomeEvents: proj.incomeEvents,
    incomeVip: proj.incomeVip,
    expenseSalaries: proj.expenseSalaries,
    expenseMaintenance: proj.expenseMaintenance,
    expenseUtilities: proj.expenseUtilities,
    expenseInsurance: proj.expenseInsurance,
    expenseTaxes: proj.expenseTaxes,
    netProfit: proj.netProfit,
    balanceEnd: isUnlimitedMoney(state) ? 12540000 : newBalance,
  };

  const maintenanceDecay = state.staff.filter((s) => s.roleId === 'mantenimiento').length * 1.4;
  const weatherPenalty = state.weather === 'tormenta' ? 5 : state.weather === 'nieve' ? 4 : state.weather === 'lluvia' ? 2.5 : 1;
  const activeIdx = Math.max(0, state.stadiums.findIndex((s) => s.id === state.activeStadiumId));

  let updated: GameState = {
    ...state,
    month: nextMonth,
    year: nextYear,
    day: 1,
    balance: newBalance,
    totalRevenue: state.totalRevenue + proj.totalIncome,
    totalExpenses: state.totalExpenses + proj.totalExpense,
    monthlyHistory: [...state.monthlyHistory.slice(-11), ledger],
    monthlyFixtures: generateMonthlyFixtures(nextMonth, nextYear, activeIdx),
    transferMarket: generateTransferMarket(nextYear * 12 + nextMonth, state.reputation),
    maintenance: state.maintenance.map((m) => {
      const nextHealth = Math.max(15, Math.min(100, Math.round(m.health - weatherPenalty * 2.8 + maintenanceDecay)));
      return { ...m, health: nextHealth, critical: nextHealth < 50 };
    }),
    sponsors: state.sponsors.map((s) =>
      s.active ? { ...s, remainingMonths: Math.max(0, s.remainingMonths - 1), active: s.remainingMonths > 1 } : s,
    ),
    loans: state.loans
      .map((l) => ({ ...l, remaining: Math.max(0, l.remaining - l.monthlyPayment) }))
      .filter((l) => l.remaining > 0),
    lastToast: {
      id: Date.now(),
      text: `Nuevo mes: ${MONTH_LABELS[nextMonth - 1]} ${nextYear} · 5 partidos nuevos disponibles`,
      tone: 'gold',
    },
  };
  updated = syncActiveStadium(updated);
  updated.challenges = evaluateChallenges(updated);
  return updated;
}

export function repairMaintenanceItem(state: GameState, itemId: string): { next: GameState; ok: boolean; reason?: string } {
  const item = state.maintenance.find((m) => m.id === itemId);
  if (!item) return { next: state, ok: false, reason: 'Elemento no encontrado.' };
  const cost = Math.round(((100 - item.health) / 100) * item.repairBaseCost * 1.6);
  if (cost <= 0) return { next: state, ok: false, reason: 'Estado óptimo.' };
  if (!isUnlimitedMoney(state) && state.balance < cost) {
    return { next: state, ok: false, reason: `Saldo insuficiente (€${formatEuro(cost)}).` };
  }
  const updated = syncActiveStadium({
    ...state,
    balance: isUnlimitedMoney(state) ? state.balance : state.balance - cost,
    totalExpenses: state.totalExpenses + cost,
    maintenance: state.maintenance.map((m) => (m.id === itemId ? { ...m, health: 100, critical: false } : m)),
    lastToast: { id: Date.now(), text: `Reparado: ${item.name} (100%)`, tone: 'green' },
  });
  return { ok: true, next: updated };
}

export function repairAllMaintenance(state: GameState): { next: GameState; ok: boolean; reason?: string } {
  const totalCost = state.maintenance.reduce((sum, item) => sum + Math.round(((100 - item.health) / 100) * item.repairBaseCost * 1.6), 0);
  if (totalCost <= 0) return { next: state, ok: false, reason: 'Todo está al 100%.' };
  if (!isUnlimitedMoney(state) && state.balance < totalCost) {
    return { next: state, ok: false, reason: `Saldo insuficiente (€${formatEuro(totalCost)}).` };
  }
  const updated = syncActiveStadium({
    ...state,
    balance: isUnlimitedMoney(state) ? state.balance : state.balance - totalCost,
    totalExpenses: state.totalExpenses + totalCost,
    maintenance: state.maintenance.map((m) => ({ ...m, health: 100, critical: false })),
    lastToast: { id: Date.now(), text: 'Mantenimiento completo realizado al 100%.', tone: 'green' },
  });
  return { ok: true, next: updated };
}

export function takeLoan(state: GameState, amount: number): GameState {
  // Steeper interest makes heavy borrowing risky
  const interest = 1.125;
  const monthlyPayment = Math.round((amount * interest) / 20);
  return {
    ...state,
    balance: state.balance + amount,
    loans: [
      ...state.loans,
      {
        id: `loan-${Date.now()}`,
        label: `Crédito bancario €${formatEuro(amount)}`,
        principal: amount,
        remaining: Math.round(amount * interest),
        monthlyPayment,
        interestRate: 6.25,
      },
    ],
    lastToast: { id: Date.now(), text: `Préstamo aprobado: +€${formatEuro(amount)} (6.25% interés)`, tone: 'gold' },
  };
}

export function evaluateChallenges(state: GameState) {
  const capacity = computeStadiumCapacity(state);
  return state.challenges.map((ch) => {
    if (ch.completed) return ch;
    let done = false;
    switch (ch.targetType) {
      case 'phase':
        done = state.constructionPhase >= ch.targetValue;
        break;
      case 'capacity':
        done = capacity >= ch.targetValue;
        break;
      case 'balance':
        done = state.balance >= ch.targetValue;
        break;
      case 'reputation':
        done = state.reputation >= ch.targetValue;
        break;
      case 'events':
        done = state.eventsHosted >= ch.targetValue;
        break;
    }
    return { ...ch, completed: done };
  });
}

export function formatEuro(val: number): string {
  return Math.round(val).toLocaleString('es-ES');
}

export function formatNumber(val: number): string {
  return Math.round(val).toLocaleString('es-ES');
}

export const SAVE_STORAGE_KEY = 'stadium_tycoon_save_v1';

export function saveGameState(state: GameState): boolean {
  try {
    const synced = syncActiveStadium(state);
    localStorage.setItem(
      SAVE_STORAGE_KEY,
      JSON.stringify({ version: 2, savedAt: new Date().toISOString(), state: synced }),
    );
    return true;
  } catch {
    return false;
  }
}

export function loadGameState(): { state: GameState; savedAt: string } | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.state || typeof parsed.state.constructionPhase !== 'number') return null;
    const s = parsed.state as GameState;
    // Backwards-compatible migration for v1 saves without stadiums/monthlyFixtures
    const customization: StadiumCustomization = {
      ...s.customization,
      city: s.customization.city ?? 'Madrid Centro',
      biome: s.customization.biome ?? 'ciudad',
    };
    const migrated: GameState = {
      ...s,
      customization,
      activeStadiumId: s.activeStadiumId ?? 'st-main',
      stadiums:
        Array.isArray(s.stadiums) && s.stadiums.length > 0
          ? s.stadiums
          : [
              {
                id: 'st-main',
                constructionPhase: s.constructionPhase,
                customization,
                builtFacilities: s.builtFacilities ?? [],
                unlockedParcels: s.unlockedParcels ?? ['estadio', 'sur'],
                maintenance: s.maintenance ?? createInitialMaintenance(),
                security: s.security,
                seasonTickets: s.seasonTickets ?? 0,
                ticketPrice: s.ticketPrice ?? 42,
                eventsHosted: s.eventsHosted ?? 0,
                goalsScored: s.goalsScored ?? 0,
              },
            ],
      monthlyFixtures:
        Array.isArray(s.monthlyFixtures) && s.monthlyFixtures.length > 0
          ? s.monthlyFixtures
          : generateMonthlyFixtures(s.month ?? 7, s.year ?? 2026, 0),
      squad:
        Array.isArray(s.squad) && s.squad.length > 0
          ? s.squad
          : createStarterSquad(s.mode ?? 'campana'),
      transferMarket:
        Array.isArray(s.transferMarket) && s.transferMarket.length > 0
          ? s.transferMarket
          : generateTransferMarket((s.year ?? 2026) * 12 + (s.month ?? 7), s.reputation ?? 1.5),
    };
    return { state: migrated, savedAt: String(parsed.savedAt ?? '') };
  } catch {
    return null;
  }
}
