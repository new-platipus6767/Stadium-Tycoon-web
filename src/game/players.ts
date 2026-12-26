import type { ClubPlayer, GameMode, PlayerPosition } from '../types/stadium';

export const SCOUT_REFRESH_COST = 180000;
export const MIN_SQUAD_SIZE = 7;
export const MAX_SQUAD_SIZE = 18;

const FIRST_NAMES = [
  'Mateo', 'Lucas', 'Nicolás', 'Martín', 'Hugo', 'Leo', 'Bruno', 'Adrián', 'Iker', 'Diego',
  'Thiago', 'Enzo', 'Kilian', 'Rafael', 'Sandro', 'Marco', 'Luka', 'Omar', 'Kenji', 'Viktor',
  'Tariq', 'Henrik', 'Tomasz', 'Dante', 'Samir', 'Jonas', 'Arjun', 'Gael', 'Pablo', 'Iván',
];

const LAST_NAMES = [
  'Herrera', 'Salazar', 'Vega', 'Navarro', 'Ríos', 'Valdés', 'Silva', 'Moretti', 'Kovacs', 'Berger',
  'Nakamura', 'Lindqvist', 'Al-Mansoor', 'Costa', 'Delgado', 'Serrano', 'Mendoza', 'Bianchi', 'Olsen', 'Petrov',
  'Núñez', 'Ortega', 'Cabrera', 'Reyes', 'Ferreira', 'Molina', 'Santos', 'Vargas', 'Pardo', 'Cortés',
];

const COUNTRIES = ['España', 'Argentina', 'Brasil', 'Francia', 'Portugal', 'Italia', 'Alemania', 'Japón', 'Países Bajos', 'Uruguay', 'Croacia', 'Marruecos'];

function computeTransferFee(rating: number, age: number): number {
  const base = Math.pow(Math.max(0.5, (rating - 48) / 14), 2.55) * 420000;
  const ageFactor = age <= 22 ? 1.28 : age <= 27 ? 1.1 : age <= 30 ? 0.92 : 0.68;
  return Math.round((base * ageFactor) / 10000) * 10000;
}

function computeSalary(rating: number): number {
  return Math.round((Math.pow(Math.max(1, rating - 44), 2.12) * 165) / 1000) * 1000;
}

export function createStarterSquad(mode: GameMode): ClubPlayer[] {
  const isRich = mode === 'libre' || mode === 'sandbox';
  const baseOvr = isRich ? 74 : mode === 'desafios' ? 62 : 59;
  const positions: PlayerPosition[] = ['POR', 'DEF', 'DEF', 'MED', 'MED', 'MED', 'DEL', 'DEL'];
  return positions.map((pos, idx) => {
    const rating = baseOvr + ((idx * 3) % 6) - 1;
    const age = 20 + ((idx * 5) % 10);
    return {
      id: `pl-init-${idx}`,
      name: `${FIRST_NAMES[(idx * 3) % FIRST_NAMES.length]} ${LAST_NAMES[(idx * 4 + 1) % LAST_NAMES.length]}`,
      position: pos,
      rating,
      age,
      salary: computeSalary(rating),
      transferFee: computeTransferFee(rating, age),
      nationality: COUNTRIES[idx % COUNTRIES.length],
      goals: 0,
      morale: 76,
    };
  });
}

export function generateTransferMarket(seed: number, reputation: number): ClubPlayer[] {
  const market: ClubPlayer[] = [];
  const positions: PlayerPosition[] = ['POR', 'DEF', 'DEF', 'MED', 'MED', 'DEL', 'DEL', 'MED'];

  // Guarantee variety: 2 bargains, 3 starters, 2 high-rated stars, 1 marquee legend
  const tiers = [
    { min: 60, span: 6 },
    { min: 64, span: 7 },
    { min: 68, span: 7 },
    { min: 71, span: 7 },
    { min: 74, span: 7 },
    { min: 77, span: 7 },
    { min: 80, span: 7 },
    { min: Math.min(89, 82 + Math.floor(reputation * 1.4)), span: 5 },
  ];

  for (let i = 0; i < positions.length; i++) {
    const s = Math.abs(seed * 31 + i * 17 + 13);
    const tier = tiers[i];
    const rating = Math.min(95, tier.min + (s % tier.span));
    const age = 18 + (s % 15);
    const fn = FIRST_NAMES[(s * 3 + i) % FIRST_NAMES.length];
    const ln = LAST_NAMES[(s * 5 + i * 2) % LAST_NAMES.length];
    market.push({
      id: `mkt-${seed}-${i}`,
      name: `${fn} ${ln}`,
      position: positions[i],
      rating,
      age,
      salary: computeSalary(rating),
      transferFee: computeTransferFee(rating, age),
      nationality: COUNTRIES[(s + i) % COUNTRIES.length],
      goals: 0,
      morale: 82,
    });
  }

  return market.sort((a, b) => b.rating - a.rating);
}

export function computeSquadRating(squad: ClubPlayer[]): number {
  if (squad.length === 0) return 45;
  const sorted = [...squad].sort((a, b) => b.rating - a.rating).slice(0, 11);
  const avg = sorted.reduce((sum, p) => sum + p.rating, 0) / sorted.length;
  // Penalize severely under-strength rosters
  const sizePenalty = squad.length < 7 ? (7 - squad.length) * 4 : 0;
  return Math.max(40, Math.round(avg - sizePenalty));
}

export function computeSquadMonthlyWages(squad: ClubPlayer[]): number {
  return squad.reduce((sum, p) => sum + p.salary, 0);
}
