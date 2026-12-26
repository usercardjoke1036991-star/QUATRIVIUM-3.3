export const FAME_PAGE_SIZE = 10;
export const RANKING_UNLOCK_LEVEL = 15;

export type FameBoardKind =
  | 'points'
  | 'referrals'
  | 'loans'
  | 'streak'
  | 'level'
  | 'fame'
  | 'bonuses';

export const FAME_BOARD_KINDS: FameBoardKind[] = [
  'points',
  'referrals',
  'loans',
  'streak',
  'level',
  'fame',
  'bonuses',
];

export interface FamePlayer {
  address: string;
  userNumber: number;
  referrals: number;
  loansRequested: number;
  loansPaid: number;
  paidUsd: number;
  fame: number;
  streakDays: number;
  level: number;
  bonuses: number;
  bonusUsd: number;
  delinquent: boolean;
  points: number;
}

export function rankingVisible(level: number): boolean {
  return Number.isFinite(level) && level >= RANKING_UNLOCK_LEVEL;
}

export function fameBoardMetric(player: FamePlayer, kind: FameBoardKind): number {
  if (kind === 'points') return Number(player.points) || 0;
  if (kind === 'referrals') return Number(player.referrals) || 0;
  if (kind === 'fame') return Number(player.fame) || 0;
  if (kind === 'streak') return Number(player.streakDays) || 0;
  if (kind === 'level') return Number(player.level) || 0;
  if (kind === 'bonuses') {
    const usd = Number(player.bonusUsd) || 0;
    const count = Number(player.bonuses) || 0;
    return usd * 1e6 + count;
  }
  // Préstamos: lo pagado en LUSD manda (es la escalera 100/500/2.000/10.000/50.000).
  return Number(player.paidUsd) || 0;
}

export function sortFameBoard(players: FamePlayer[], kind: FameBoardKind): FamePlayer[] {
  const list = Array.isArray(players) ? [...players] : [];
  return list.sort((left, right) => {
    const delta = fameBoardMetric(right, kind) - fameBoardMetric(left, kind);
    if (delta !== 0) return delta;
    const levelDelta = (right.level || 0) - (left.level || 0);
    if (levelDelta !== 0) return levelDelta;
    return (left.userNumber || 0) - (right.userNumber || 0);
  });
}

export function podiumPlayers(players: FamePlayer[], kind: FameBoardKind): FamePlayer[] {
  return sortFameBoard(players, kind)
    .filter((row) => fameBoardMetric(row, kind) > 0)
    .slice(0, 3);
}

export type PodiumPlace = 1 | 2 | 3;

export function podiumPlace(rank: number): PodiumPlace | 0 {
  if (rank === 1) return 1;
  if (rank === 2) return 2;
  if (rank === 3) return 3;
  return 0;
}

export function rankedFameRows(
  players: FamePlayer[],
  kind: FameBoardKind
): {
  player: FamePlayer;
  rank: number;
  place: PodiumPlace | 0;
}[] {
  return sortFameBoard(players, kind).map((player, index) => {
    const rank = index + 1;
    return { player, rank, place: podiumPlace(rank) };
  });
}

export function fameListAfterPodium<T>(rows: T[]): T[] {
  return Array.isArray(rows) && rows.length > 3 ? rows.slice(3) : [];
}
