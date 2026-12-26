import type { EventCategory, MonthlyFixture, WeatherType } from '../types/stadium';

interface FixtureTemplate {
  title: string;
  competition: string;
  category: EventCategory;
  twistLabel: string;
  atmosphere: WeatherType;
  preferredHour: number;
  priceBase: number;
  attendanceRatio: number;
  productionCost: number;
  revenueMultiplier: number;
  reputationGain: number;
  minPhase: number;
  minSecurity: number;
  rivalStrength: number;
  highlights: string[];
}

const CREATIVE_RIVALS = [
  'Aurora Boreal FC',
  'Marea Roja CF',
  'Cumbre Nevada United',
  'Metrópolis Sur',
  'Halcón Dorado FC',
  'Bahía de Plata',
  'Furia del Sur',
  'Alianza Imperial',
  'Viento Norte FC',
  'Titanes del Valle',
  'Rayo Costero',
  'Sol Naciente CF',
  'Acero Industrial FC',
  'Leones de la Sierra',
  'Estrella Atlántica',
  'Cóndor Real',
];

const FIXTURE_TEMPLATES: FixtureTemplate[] = [
  {
    title: 'Derbi del Amanecer',
    competition: 'Liga Élite',
    category: 'deportivo',
    twistLabel: 'Bonus matinal +15% taquilla',
    atmosphere: 'soleado',
    preferredHour: 9.2,
    priceBase: 48,
    attendanceRatio: 0.88,
    productionCost: 82000,
    revenueMultiplier: 1.15,
    reputationGain: 0.16,
    minPhase: 14,
    minSecurity: 30,
    rivalStrength: 70,
    highlights: [
      'Sol rasante iluminando el césped en un derbi vibrante.',
      'Coreografía gigante en el fondo sur al salir los equipos.',
      'Remate de chilena que levanta a todo el estadio.',
    ],
  },
  {
    title: 'Noche de Leyendas',
    competition: 'Clásico Histórico',
    category: 'deportivo',
    twistLabel: 'Entradas VIP ×1.35',
    atmosphere: 'soleado',
    preferredHour: 21.8,
    priceBase: 86,
    attendanceRatio: 0.96,
    productionCost: 145000,
    revenueMultiplier: 1.35,
    reputationGain: 0.28,
    minPhase: 15,
    minSecurity: 40,
    rivalStrength: 81,
    highlights: [
      'Exjugadores míticos reciben una ovación de tres minutos.',
      'Focos LED al máximo para una noche mágica de clásicos.',
      'Pase filtrado imposible que enciende la grada.',
    ],
  },
  {
    title: 'Duelo Bajo la Tormenta',
    competition: 'Copa de Hierro',
    category: 'deportivo',
    twistLabel: 'Épica de copa · Recompensa ×1.4',
    atmosphere: 'tormenta',
    preferredHour: 20.5,
    priceBase: 64,
    attendanceRatio: 0.84,
    productionCost: 120000,
    revenueMultiplier: 1.4,
    reputationGain: 0.24,
    minPhase: 15,
    minSecurity: 45,
    rivalStrength: 77,
    highlights: [
      'Césped empapado: el balón vuela raso a toda velocidad.',
      'La afición canta bajo la lluvia sin dejar de animar.',
      'Parada salvadora en el descuento entre truenos.',
    ],
  },
  {
    title: 'Choque en la Niebla',
    competition: 'Torneo Invierno',
    category: 'deportivo',
    twistLabel: 'Atmósfera dramática · Fama +0.2',
    atmosphere: 'niebla',
    preferredHour: 19.6,
    priceBase: 55,
    attendanceRatio: 0.79,
    productionCost: 95000,
    revenueMultiplier: 1.22,
    reputationGain: 0.2,
    minPhase: 14,
    minSecurity: 32,
    rivalStrength: 73,
    highlights: [
      'Bruma densa envolviendo los focos del anillo superior.',
      'Disparo lejano que aparece de entre la niebla.',
      'Ambiente cinematográfico digno de una final europea.',
    ],
  },
  {
    title: 'Clásico sobre Nieve',
    competition: 'Copa Glacial',
    category: 'deportivo',
    twistLabel: 'Balón naranja · Extra merch +25%',
    atmosphere: 'nieve',
    preferredHour: 17.2,
    priceBase: 62,
    attendanceRatio: 0.83,
    productionCost: 130000,
    revenueMultiplier: 1.28,
    reputationGain: 0.25,
    minPhase: 14,
    minSecurity: 35,
    rivalStrength: 75,
    highlights: [
      'Césped calefactado y copos cayendo bajo el cielo dorado.',
      'Bufandas al aire en la nevada más épica de la temporada.',
      'Contraataque vertiginoso con el balón naranja.',
    ],
  },
  {
    title: 'Gala de las Estrellas',
    competition: 'Exhibición Global',
    category: 'especial',
    twistLabel: 'Pirotecnia + TV mundial ×1.5',
    atmosphere: 'soleado',
    preferredHour: 21.2,
    priceBase: 98,
    attendanceRatio: 0.94,
    productionCost: 220000,
    revenueMultiplier: 1.5,
    reputationGain: 0.34,
    minPhase: 16,
    minSecurity: 50,
    rivalStrength: 84,
    highlights: [
      'Alfombra dorada, música en vivo y estrellas de cinco ligas.',
      'Fuegos artificiales sobre la cubierta del estadio.',
      'Récord de audiencia televisiva internacional.',
    ],
  },
  {
    title: 'Festival de Verano & Gol',
    competition: 'Fusión Musical',
    category: 'musical',
    twistLabel: 'Concierto + láser + Fan Zone',
    atmosphere: 'soleado',
    preferredHour: 20.8,
    priceBase: 82,
    attendanceRatio: 0.93,
    productionCost: 260000,
    revenueMultiplier: 1.38,
    reputationGain: 0.3,
    minPhase: 15,
    minSecurity: 48,
    rivalStrength: 66,
    highlights: [
      'Escenario central iluminado con rayos láser sobre la grada.',
      'Cincuenta mil luces de móviles coreografiadas.',
      'Bis sorpresa con himno remixado del club.',
    ],
  },
  {
    title: 'Copa del Puerto',
    competition: 'Torneo Costero',
    category: 'deportivo',
    twistLabel: 'Atardecer dorado · Turismo ×1.25',
    atmosphere: 'soleado',
    preferredHour: 18.0,
    priceBase: 58,
    attendanceRatio: 0.89,
    productionCost: 105000,
    revenueMultiplier: 1.25,
    reputationGain: 0.21,
    minPhase: 14,
    minSecurity: 30,
    rivalStrength: 72,
    highlights: [
      'Brisa marina y cielo ámbar sobre la tribuna oeste.',
      'Duelo táctico de ida y vuelta hasta el último minuto.',
      'Ovación de gala al MVP del partido.',
    ],
  },
  {
    title: 'Superclásico Intercontinental',
    competition: 'Gran Final',
    category: 'deportivo',
    twistLabel: 'Lleno absoluto · Premio máximo',
    atmosphere: 'soleado',
    preferredHour: 21.5,
    priceBase: 128,
    attendanceRatio: 0.99,
    productionCost: 340000,
    revenueMultiplier: 1.65,
    reputationGain: 0.45,
    minPhase: 17,
    minSecurity: 65,
    rivalStrength: 88,
    highlights: [
      'Mosaico luminoso rodeando todo el anillo VIP.',
      'Tensión de final mundial: cada balón dividido ruge.',
      'Cañones de confeti y pirotecnia dorada sobre el campo.',
    ],
  },
  {
    title: 'Partido Solidario 100%',
    competition: 'Gala Benéfica',
    category: 'especial',
    twistLabel: 'Reputación acelerada +0.35',
    atmosphere: 'nublado',
    preferredHour: 16.5,
    priceBase: 36,
    attendanceRatio: 0.91,
    productionCost: 58000,
    revenueMultiplier: 1.1,
    reputationGain: 0.35,
    minPhase: 14,
    minSecurity: 25,
    rivalStrength: 62,
    highlights: [
      'Familias y cantera llenan las gradas con ambiente festivo.',
      'Goles celebrados por ambos equipos con la grada entregada.',
      'Aplauso unánime por la causa solidaria de la ciudad.',
    ],
  },
  {
    title: 'Reto Sub-21 vs. Titulares',
    competition: 'Jornada Cantera',
    category: 'deportivo',
    twistLabel: 'Cantera al poder · Bajo coste',
    atmosphere: 'nublado',
    preferredHour: 12.2,
    priceBase: 32,
    attendanceRatio: 0.78,
    productionCost: 48000,
    revenueMultiplier: 1.12,
    reputationGain: 0.14,
    minPhase: 14,
    minSecurity: 25,
    rivalStrength: 64,
    highlights: [
      'Las jóvenes promesas desafían sin miedo a las estrellas.',
      'Velocidad endiablada por ambas bandas.',
      'Un debutante firma una jugada de salón.',
    ],
  },
  {
    title: 'Concierto Sinfónico Arena',
    competition: 'Gala Nocturna',
    category: 'musical',
    twistLabel: 'Sonido envolvente + VIP llenos',
    atmosphere: 'soleado',
    preferredHour: 22.2,
    priceBase: 92,
    attendanceRatio: 0.9,
    productionCost: 240000,
    revenueMultiplier: 1.42,
    reputationGain: 0.29,
    minPhase: 15,
    minSecurity: 45,
    rivalStrength: 65,
    highlights: [
      'Orquesta y banda eléctrica con acústica de estadio cubierto.',
      'Las pantallas gigantes proyectan visuales sincronizados.',
      'El público despide la velada en pie durante cinco minutos.',
    ],
  },
];

export function generateMonthlyFixtures(month: number, year: number, stadiumIndex = 0): MonthlyFixture[] {
  const seed = year * 13 + month * 7 + stadiumIndex * 5;
  const days = [4, 10, 16, 22, 27];
  const fixtures: MonthlyFixture[] = [];

  for (let i = 0; i < days.length; i++) {
    // Stride 5 is coprime to 12 templates, guaranteeing 5 distinct fixtures every month
    const tplIdx = (seed + i * 5) % FIXTURE_TEMPLATES.length;
    const rivalIdx = (seed * 2 + i * 3) % CREATIVE_RIVALS.length;
    const tpl = FIXTURE_TEMPLATES[tplIdx];
    const rival = tpl.category === 'musical' ? 'Gira Internacional' : CREATIVE_RIVALS[rivalIdx];
    // Slight monthly price/cost variation so every month feels fresh
    const priceJitter = ((seed + i) % 5) * 3 - 4;
    fixtures.push({
      id: `fx-${year}-${month}-${stadiumIndex}-${i}`,
      title: tpl.title,
      competition: tpl.competition,
      rival,
      category: tpl.category,
      dayOfMonth: days[i],
      month,
      year,
      twistLabel: tpl.twistLabel,
      atmosphere: tpl.atmosphere,
      preferredHour: tpl.preferredHour,
      ticketPrice: Math.max(20, tpl.priceBase + priceJitter),
      attendanceRatio: tpl.attendanceRatio,
      productionCost: tpl.productionCost,
      revenueMultiplier: tpl.revenueMultiplier,
      reputationGain: tpl.reputationGain,
      minPhase: tpl.minPhase,
      minSecurity: tpl.minSecurity,
      rivalStrength: Math.min(93, tpl.rivalStrength + ((seed + i) % 5) - 2),
      highlightsPool: tpl.highlights,
      played: false,
    });
  }

  return fixtures;
}

export const STADIUM_PRESET_CITIES = [
  { city: 'Madrid Centro', biome: 'ciudad' as const, defaultName: 'Estadio Horizonte', color: '#1e4e8c', secondary: '#eef2f6' },
  { city: 'Bahía de Valencia', biome: 'costa' as const, defaultName: 'Arena Bahía Dorada', color: '#0f766e', secondary: '#f2e8dc' },
  { city: 'Valle de los Pirineos', biome: 'montana' as const, defaultName: 'Coliseo Cumbre Norte', color: '#7f1d1d', secondary: '#d9a441' },
  { city: 'Oasis del Sol', biome: 'desierto' as const, defaultName: 'Arena Duna Imperial', color: '#b45309', secondary: '#fef3c7' },
  { city: 'Atolón Esmeralda', biome: 'isla' as const, defaultName: 'Estadio Volcán Azul', color: '#047857', secondary: '#ecfdf5' },
  { city: 'Fiordo Boreal', biome: 'artico' as const, defaultName: 'Domo Aurora Polar', color: '#1d4ed8', secondary: '#e0f2fe' },
];
