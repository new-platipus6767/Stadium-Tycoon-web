export type GameScreenState = 'title' | 'playing' | 'paused' | 'victory';

export type GameMode = 'campana' | 'libre' | 'desafios' | 'sandbox';

export type CameraMode = 'aerial' | 'first_person' | 'third_person' | 'cinematic';

export type WeatherType = 'soleado' | 'nublado' | 'lluvia' | 'tormenta' | 'nieve' | 'niebla';

export type TimeOfDayPreset = 'manana' | 'mediodia' | 'atardecer' | 'noche';

export type StadiumShape = 'oval' | 'bowl' | 'octagonal';

export type FacadeStyle = 'cristal' | 'acero' | 'hormigon' | 'iluminada';

export type RoofStyle = 'abierta' | 'parcial' | 'completa' | 'retractil';

export type StadiumBiome = 'ciudad' | 'costa' | 'montana' | 'desierto' | 'isla' | 'artico';

export type PlayerPosition = 'POR' | 'DEF' | 'MED' | 'DEL';

export interface ClubPlayer {
  id: string;
  name: string;
  position: PlayerPosition;
  rating: number; // 50..96
  age: number;
  salary: number; // monthly wage
  transferFee: number;
  nationality: string;
  goals: number;
  morale: number; // 0..100
}

export type ManagementTab =
  | 'construccion'
  | 'estadios'
  | 'plantilla'
  | 'estadio'
  | 'instalaciones'
  | 'mapa'
  | 'finanzas'
  | 'eventos'
  | 'personal'
  | 'publico'
  | 'mantenimiento'
  | 'seguridad'
  | 'marketing'
  | 'estadisticas';

export interface ConstructionPhase {
  step: number; // 1..17
  title: string;
  description: string;
  cost: number;
  reputationBonus: number;
  category: 'terreno' | 'estructura' | 'interiores' | 'acabados';
}

export type FacilityZone = 'estadio' | 'norte' | 'sur' | 'este' | 'oeste';

export interface FacilityDefinition {
  id: string;
  name: string;
  zone: FacilityZone;
  category: 'deportiva' | 'comercial' | 'vip' | 'operaciones' | 'exterior';
  cost: number;
  upkeepMonthly: number;
  revenueMonthly: number;
  capacityBonus: number;
  satisfactionBonus: number;
  securityBonus: number;
  reputationBonus: number;
  description: string;
  unlockPhase: number;
}

export interface StaffRoleDefinition {
  id: string;
  role: string;
  specialty: string;
  monthlySalary: number;
  hireCost: number;
  effectLabel: string;
  securityValue: number;
  maintenanceValue: number;
  satisfactionValue: number;
}

export interface HiredStaffMember {
  id: string;
  name: string;
  roleId: string;
  salary: number;
  experience: number; // 1..100
  productivity: number; // 0.7..1.3
  schedule: 'Mañana' | 'Tarde' | 'Noche' | 'Partido';
}

export type EventCategory = 'deportivo' | 'musical' | 'especial';

export interface EventDefinition {
  id: string;
  name: string;
  category: EventCategory;
  baseTicketPrice: number;
  baseAttendanceRatio: number; // 0.3..1.0
  productionCost: number;
  minPhase: number;
  minSecurity: number;
  minReputation: number;
  reputationGain: number;
  description: string;
}

export interface MonthlyFixture {
  id: string;
  title: string;
  competition: string;
  rival: string;
  category: EventCategory;
  dayOfMonth: number;
  month: number;
  year: number;
  twistLabel: string;
  atmosphere: WeatherType;
  preferredHour: number;
  ticketPrice: number;
  attendanceRatio: number;
  productionCost: number;
  revenueMultiplier: number;
  reputationGain: number;
  minPhase: number;
  minSecurity: number;
  rivalStrength: number; // 55..94
  highlightsPool: string[];
  played: boolean;
  resultText?: string;
}

export interface ScheduledEvent {
  id: string;
  definitionId: string;
  name: string;
  category: EventCategory;
  day: number;
  ticketPrice: number;
  completed: boolean;
  attendance?: number;
  revenue?: number;
  profit?: number;
  scoreHome?: number;
  scoreAway?: number;
}

export interface ActiveEventState {
  eventId: string;
  definitionId: string;
  fixtureId?: string;
  name: string;
  category: EventCategory;
  progress: number; // 0..1
  attendance: number;
  homeScore: number;
  awayScore: number;
  awayTeam: string;
  rivalStrength?: number;
  lastHighlight: string;
  highlightsPool?: string[];
  revenueMultiplier?: number;
  elapsedSeconds: number;
  durationSeconds: number;
  ticketPrice: number;
  productionCost: number;
  fireworksActive: boolean;
}

export interface SponsorContract {
  id: string;
  name: string;
  sector: string;
  monthlyPay: number;
  minReputation: number;
  durationMonths: number;
  remainingMonths: number;
  active: boolean;
}

export interface LoanRecord {
  id: string;
  label: string;
  principal: number;
  remaining: number;
  monthlyPayment: number;
  interestRate: number;
}

export interface MaintenanceItem {
  id: string;
  name: string;
  health: number; // 0..100
  repairBaseCost: number;
  critical: boolean;
}

export interface StadiumCustomization {
  name: string;
  city: string;
  biome: StadiumBiome;
  clubName: string;
  shape: StadiumShape;
  tierCount: 1 | 2 | 3;
  capacityMultiplier: number; // 0.7..1.4
  seatPrimaryColor: string;
  seatSecondaryColor: string;
  facadeStyle: FacadeStyle;
  facadeColor: string;
  roofStyle: RoofStyle;
  vipBoxesCount: number;
  hasGiantScreens: boolean;
  floodlightPower: number; // 1..3
  pitchPattern: 'rayas' | 'cuadros' | 'clasico';
  sustainabilityLevel: number; // 0..3 (solar panels, recycling)
}

export interface StadiumSummary {
  id: string;
  constructionPhase: number;
  customization: StadiumCustomization;
  builtFacilities: string[];
  unlockedParcels: FacilityZone[];
  maintenance: MaintenanceItem[];
  security: SecurityState;
  seasonTickets: number;
  ticketPrice: number;
  eventsHosted: number;
  goalsScored: number;
}

export interface MapParcel {
  id: FacilityZone;
  name: string;
  direction: string;
  description: string;
  unlocked: boolean;
  unlockCost: number;
}

export interface MonthlyLedger {
  monthIndex: number;
  label: string;
  incomeTickets: number;
  incomeSponsors: number;
  incomeCommercial: number;
  incomeEvents: number;
  incomeVip: number;
  expenseSalaries: number;
  expenseMaintenance: number;
  expenseUtilities: number;
  expenseInsurance: number;
  expenseTaxes: number;
  netProfit: number;
  balanceEnd: number;
}

export interface CrowdMetrics {
  satisfaction: number; // 0..100
  cleanliness: number; // 0..100
  safety: number; // 0..100
  comfort: number; // 0..100
  visibility: number; // 0..100
  valueForMoney: number; // 0..100
  services: number; // 0..100
  queueScore: number; // 0..100
  averageTicketPrice: number;
  attendanceLastEvent: number;
}

export interface SecurityState {
  accessControl: boolean;
  cctvCameras: number;
  emergencyExits: number;
  fireProtection: boolean;
  firstAidReady: boolean;
  evacuationScore: number; // 0..100
  complianceScore: number; // 0..100
}

export interface ChallengeGoal {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  targetType: 'phase' | 'capacity' | 'balance' | 'reputation' | 'events';
  targetValue: number;
}

export interface GameState {
  mode: GameMode;
  day: number;
  month: number;
  year: number;
  hourOfDay: number; // 0..24
  autoCycleTime: boolean;
  weather: WeatherType;
  balance: number;
  activeStadiumId: string;
  stadiums: StadiumSummary[];
  constructionPhase: number; // 0..17 (mirrors active stadium)
  constructionProgress: number; // 0..1
  reputation: number; // 0..5.0
  tierLevel: 1 | 2 | 3 | 4 | 5;
  customization: StadiumCustomization;
  builtFacilities: string[];
  unlockedParcels: FacilityZone[];
  staff: HiredStaffMember[];
  squad: ClubPlayer[];
  transferMarket: ClubPlayer[];
  monthlyFixtures: MonthlyFixture[];
  scheduledEvents: ScheduledEvent[];
  activeEvent: ActiveEventState | null;
  sponsors: SponsorContract[];
  loans: LoanRecord[];
  maintenance: MaintenanceItem[];
  security: SecurityState;
  ticketPrice: number;
  monthlyHistory: MonthlyLedger[];
  totalRevenue: number;
  totalExpenses: number;
  eventsHosted: number;
  goalsScored: number;
  leagueStandings: { team: string; pts: number; played: number; gd: number; isPlayer?: boolean }[];
  challenges: ChallengeGoal[];
  lastToast: { id: number; text: string; tone: 'gold' | 'green' | 'amber' | 'red' } | null;
  seasonTickets: number;
  marketingLevel: number; // 1..5
}

export interface StadiumSnapshot {
  capacity: number;
  portfolioCapacity: number;
  stadiumCount: number;
  tierLevel: 1 | 2 | 3 | 4 | 5;
  tierName: string;
  crowd: CrowdMetrics;
  projectedMonthlyIncome: number;
  projectedMonthlyExpense: number;
  projectedMonthlyProfit: number;
  securityCompliance: number;
  maintenanceAverage: number;
  occupancyRate: number;
  squadRating: number;
  squadWageMonthly: number;
}

export interface SaveSlot {
  version: number;
  savedAt: string;
  state: GameState;
}
