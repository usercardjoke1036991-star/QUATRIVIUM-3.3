import { sortFameBoard, type FamePlayer } from './fameRankings';

/** Puestos que cobran en cada tabla: cuatro divisiones de cien. Del 1 al 400. */
export const RANKING_TABLE_SIZE = 400;
/** Puestos que tiene cada división. */
export const RANKING_DIVISION_SIZE = 100;
/** Divisiones que tiene cada tabla: I, II, III y IV. */
export const RANKING_DIVISIONS = 4;
/** Nombres de las divisiones en números romanos, de la mejor a la última. */
export const RANKING_DIVISION_ROMAN = ['I', 'II', 'III', 'IV'];
/** Debajo de este nivel el puesto se ve pero no se acumula ni se cobra. */
export const RANKING_UNLOCK_LEVEL = 15;
/** 0,5 % de la caja libre por encima del suelo del 20 %. */
export const RANKING_PRIZE_BUDGET_BP = 50;
export const RANKING_PRIZE_FLOOR_BP = 2000;
/** 25 % del ingreso que entra al fondo se guarda en la hucha de premios. */
export const RANKING_HUCHA_BP = 2500;
/** Días para reclamar el propio premio antes de que otro pueda cobrarlo por usted. */
export const RANKING_RESCUE_DAYS = 30;
/** Días tras los que el premio de ese mes deja de existir y queda en la hucha. */
export const RANKING_EXPIRY_DAYS = 60;
/** Comisión del que reclama por otro. Sale del premio del ganador. */
export const RANKING_RESCUE_BP = 1000;
/** El mes del ranking son 30 días exactos, igual que en el contrato. */
export const RANKING_PERIOD_SECONDS = 30 * 24 * 60 * 60;

export function rankingPeriodAt(nowMs: number): number {
  return Math.floor((Number(nowMs) || 0) / 1000 / RANKING_PERIOD_SECONDS);
}

/** Tablas que reparten puntos. Fama y Bonos son vitrina: se ven, no pagan. */
export const SCORING_BOARDS = ['referrals', 'loans', 'streak', 'level'] as const;
export type ScoringBoard = (typeof SCORING_BOARDS)[number];

/** Escaleras de marcas de la división I, de menor a mayor. Cada división hacia abajo la duplica. */
export const BOARD_THRESHOLDS: Record<ScoringBoard, readonly number[]> = {
  referrals: [5, 25, 100, 400, 1000],
  loans: [100, 500, 2000, 10000, 50000],
  streak: [7, 30, 100, 200, 365],
  level: [15, 30, 60, 100, 200],
};

/** Cada marca alcanzada suma un tramo al multiplicador: 1,25 · 1,50 · 2,00 · 2,50 · 3,00. */
export const THRESHOLD_STEPS: readonly number[] = [0.25, 0.25, 0.5, 0.5, 0.5];

export interface BoardStanding {
  board: ScoringBoard;
  place: number;
  division: number;
  metric: number;
  thresholds: number;
  multiplier: number;
  points: number;
}

export interface RankingStanding {
  address: string;
  total: number;
  eligible: boolean;
  boards: Record<ScoringBoard, BoardStanding>;
}

function asNumber(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/** División de un puesto: 0 = I (1–100), 1 = II (101–200), 2 = III y 3 = IV (301–400). */
export function divisionOfPlace(place: number): number {
  const real = Math.floor(asNumber(place));
  if (real < 1 || real > RANKING_TABLE_SIZE) return RANKING_DIVISIONS;
  return Math.floor((real - 1) / RANKING_DIVISION_SIZE);
}

export function divisionRoman(division: number): string {
  const index = Math.max(0, Math.min(RANKING_DIVISIONS, Math.floor(Number(division) || 0)));
  return RANKING_DIVISION_ROMAN[index] ?? RANKING_DIVISION_ROMAN[RANKING_DIVISIONS - 1];
}

/** Marcas de una división: la base de la tabla por 2, 4 u 8 según lo abajo que esté. */
export function divisionThresholds(board: ScoringBoard, division: number): number[] {
  const level = Math.max(0, Math.min(RANKING_DIVISIONS - 1, Math.floor(Number(division) || 0)));
  return BOARD_THRESHOLDS[board].map((threshold) => threshold * 2 ** level);
}

/** Lo que ordena cada tabla. La métrica solo ordena y abre marcas; nunca es puntaje. */
export function boardMetric(player: FamePlayer, board: ScoringBoard): number {
  if (board === 'referrals') return asNumber(player.referrals);
  if (board === 'loans') return asNumber(player.paidUsd);
  if (board === 'streak') return asNumber(player.streakDays);
  return asNumber(player.level);
}

export function thresholdsReached(metric: number, board: ScoringBoard, division = 0): number {
  const value = asNumber(metric);
  if (value <= 0) return 0;
  let hit = 0;
  for (const threshold of divisionThresholds(board, division)) {
    if (value >= threshold) hit += 1;
  }
  return hit;
}

export function boardMultiplier(metric: number, board: ScoringBoard, division = 0): number {
  const hit = thresholdsReached(metric, board, division);
  let mult = 1;
  for (let i = 0; i < hit; i += 1) mult += THRESHOLD_STEPS[i] ?? 0;
  return Math.round(mult * 100) / 100;
}

/** 401 − puesto. Fuera del top 400 no hay puntos. */
export function placePoints(place: number): number {
  const real = Math.floor(asNumber(place));
  if (real < 1 || real > RANKING_TABLE_SIZE) return 0;
  return RANKING_TABLE_SIZE + 1 - real;
}

export function boardPoints(board: ScoringBoard, place: number, metric: number): number {
  const base = placePoints(place);
  if (base <= 0) return 0;
  if (asNumber(metric) <= 0) return 0;
  // Mismo cálculo que QuatriviumRanking.pointsOf: (401 - puesto) x bps / 10000, truncado.
  const bps = Math.round(boardMultiplier(metric, board, divisionOfPlace(place)) * 10000);
  return Math.floor((base * bps) / 10000);
}

export function eligibleForPrize(player: FamePlayer): boolean {
  return asNumber(player.level) >= RANKING_UNLOCK_LEVEL && !player.delinquent;
}

function emptyBoard(board: ScoringBoard, metric: number): BoardStanding {
  return {
    board,
    place: 0,
    division: RANKING_DIVISIONS,
    metric,
    thresholds: 0,
    multiplier: 1,
    points: 0,
  };
}

/** Todos los puestos de las cuatro tablas y el total de puntos de cada persona. */
export function rankingStandings(players: FamePlayer[]): RankingStanding[] {
  const list = Array.isArray(players) ? players : [];
  const byAddress = new Map<string, RankingStanding>();
  for (const player of list) {
    const key = String(player.address || '').toLowerCase();
    if (!key) continue;
    const boards = {} as Record<ScoringBoard, BoardStanding>;
    for (const board of SCORING_BOARDS) {
      boards[board] = emptyBoard(board, boardMetric(player, board));
    }
    byAddress.set(key, {
      address: key,
      total: 0,
      eligible: eligibleForPrize(player),
      boards,
    });
  }
  for (const board of SCORING_BOARDS) {
    const ranked = sortFameBoard(list, board);
    ranked.forEach((player, index) => {
      const key = String(player.address || '').toLowerCase();
      const standing = byAddress.get(key);
      if (!standing) return;
      const metric = boardMetric(player, board);
      if (metric <= 0) return;
      const place = index + 1;
      if (place > RANKING_TABLE_SIZE) return;
      const division = divisionOfPlace(place);
      standing.boards[board] = {
        board,
        place,
        division,
        metric,
        thresholds: thresholdsReached(metric, board, division),
        multiplier: boardMultiplier(metric, board, division),
        points: boardPoints(board, place, metric),
      };
    });
  }
  return [...byAddress.values()].map((standing) => ({
    ...standing,
    total: SCORING_BOARDS.reduce((sum, board) => sum + standing.boards[board].points, 0),
  }));
}

/** Los puntos de cada persona van al jugador para poder ordenar la tabla General. */
export function attachRankingPoints(players: FamePlayer[]): FamePlayer[] {
  const list = Array.isArray(players) ? players : [];
  const totals = new Map<string, number>();
  for (const standing of rankingStandings(list)) totals.set(standing.address, standing.total);
  return list.map((player) => ({
    ...player,
    points: totals.get(String(player.address || '').toLowerCase()) ?? 0,
  }));
}

/** Bote del mes: 0,5 % del excedente ocioso, nunca más que la hucha. */
export function monthlyPrizeBudgetUsd(
  poolCashUsd: number,
  poolNavUsd: number,
  huchaUsd?: number
): number {
  const cash = asNumber(poolCashUsd);
  const nav = asNumber(poolNavUsd);
  const floor = (nav * RANKING_PRIZE_FLOOR_BP) / 10000;
  const surplus = Math.max(0, cash - floor);
  if (surplus <= 0) return 0;
  const fromSurplus = (surplus * RANKING_PRIZE_BUDGET_BP) / 10000;
  if (huchaUsd === undefined || !Number.isFinite(Number(huchaUsd))) return fromSurplus;
  return Math.min(fromSurplus, asNumber(huchaUsd));
}

/** Reparto proporcional a los puntos, solo entre quien puede cobrar. */
export function attachRankingPrizes(players: FamePlayer[], budgetUsd: number): Map<string, number> {
  const list = Array.isArray(players) ? players : [];
  const budget = asNumber(budgetUsd);
  const prizes = new Map<string, number>();
  if (budget <= 0) return prizes;
  const standings = rankingStandings(list);
  let total = 0;
  for (const standing of standings) {
    if (!standing.eligible) continue;
    total += standing.total;
  }
  if (total <= 0) return prizes;
  for (const standing of standings) {
    if (!standing.eligible) continue;
    prizes.set(standing.address, (budget * standing.total) / total);
  }
  return prizes;
}
