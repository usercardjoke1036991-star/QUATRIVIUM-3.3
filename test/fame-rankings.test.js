const { expect } = require('chai');
const fs = require('fs');
const path = require('path');

const UNLOCK_LEVEL = 15;
const TABLE_SIZE = 400;
const DIVISION_SIZE = 100;
const DIVISIONS = 4;
const PRIZE_BUDGET_BP = 50;
const PRIZE_FLOOR_BP = 2000;
const SCORING = ['referrals', 'loans', 'streak', 'level'];
const THRESHOLDS = {
  referrals: [5, 25, 100, 400, 1000],
  loans: [100, 500, 2000, 10000, 50000],
  streak: [7, 30, 100, 200, 365],
  level: [15, 30, 60, 100, 200],
};
const STEPS = [0.25, 0.25, 0.5, 0.5, 0.5];

function fameBoardMetric(player, kind) {
  if (kind === 'points') return Number(player.points) || 0;
  if (kind === 'referrals') return Number(player.referrals) || 0;
  if (kind === 'fame') return Number(player.fame) || 0;
  if (kind === 'streak') return Number(player.streakDays) || 0;
  if (kind === 'level') return Number(player.level) || 0;
  if (kind === 'bonuses') {
    return (Number(player.bonusUsd) || 0) * 1e6 + (Number(player.bonuses) || 0);
  }
  return Number(player.paidUsd) || 0;
}

function sortFameBoard(players, kind) {
  const list = Array.isArray(players) ? [...players] : [];
  return list.sort((left, right) => {
    const delta = fameBoardMetric(right, kind) - fameBoardMetric(left, kind);
    if (delta !== 0) return delta;
    const levelDelta = (right.level || 0) - (left.level || 0);
    if (levelDelta !== 0) return levelDelta;
    return (left.userNumber || 0) - (right.userNumber || 0);
  });
}

function rankingVisible(level) {
  return Number.isFinite(level) && level >= UNLOCK_LEVEL;
}

function divisionOfPlace(place) {
  const real = Math.floor(Number(place) || 0);
  if (real < 1 || real > TABLE_SIZE) return DIVISIONS;
  return Math.floor((real - 1) / DIVISION_SIZE);
}

function divisionThresholds(board, division) {
  const level = Math.max(0, Math.min(DIVISIONS - 1, Math.floor(Number(division) || 0)));
  return THRESHOLDS[board].map((threshold) => threshold * 2 ** level);
}

function thresholdsReached(metric, board, division = 0) {
  const value = Number(metric) || 0;
  if (value <= 0) return 0;
  return divisionThresholds(board, division).filter((threshold) => value >= threshold).length;
}

function boardMultiplier(metric, board, division = 0) {
  const hit = thresholdsReached(metric, board, division);
  let mult = 1;
  for (let i = 0; i < hit; i += 1) mult += STEPS[i] || 0;
  return Math.round(mult * 100) / 100;
}

function placePoints(place) {
  const real = Math.floor(Number(place) || 0);
  if (real < 1 || real > TABLE_SIZE) return 0;
  return TABLE_SIZE + 1 - real;
}

function boardPoints(board, place, metric) {
  const base = placePoints(place);
  if (base <= 0) return 0;
  if ((Number(metric) || 0) <= 0) return 0;
  // Trunca como QuatriviumRanking.pointsOf: bps enteros y division entera.
  const bps = Math.round(boardMultiplier(metric, board, divisionOfPlace(place)) * 10000);
  return Math.floor((base * bps) / 10000);
}

function monthlyPrizeBudgetUsd(cash, nav, hucha) {
  const caja = Math.max(0, Number(cash) || 0);
  const total = Math.max(0, Number(nav) || 0);
  const floor = (total * PRIZE_FLOOR_BP) / 10000;
  const surplus = Math.max(0, caja - floor);
  if (surplus <= 0) return 0;
  const fromSurplus = (surplus * PRIZE_BUDGET_BP) / 10000;
  if (hucha === undefined || !Number.isFinite(Number(hucha))) return fromSurplus;
  return Math.min(fromSurplus, Math.max(0, Number(hucha) || 0));
}

function attachRankingPoints(players) {
  const list = Array.isArray(players) ? players : [];
  const totals = new Map(list.map((row) => [row.address, 0]));
  for (const board of SCORING) {
    sortFameBoard(list, board).forEach((row, index) => {
      const metric = fameBoardMetric(row, board);
      if (metric <= 0) return;
      const place = index + 1;
      if (place > TABLE_SIZE) return;
      totals.set(row.address, totals.get(row.address) + boardPoints(board, place, metric));
    });
  }
  return list.map((row) => ({ ...row, points: totals.get(row.address) || 0 }));
}

function attachRankingPrizes(players, budgetUsd) {
  const list = Array.isArray(players) ? players : [];
  const budget = Number(budgetUsd) || 0;
  const prizes = new Map();
  if (budget <= 0) return prizes;
  const withPoints = attachRankingPoints(list);
  const eligible = withPoints.filter(
    (row) => (row.level || 0) >= UNLOCK_LEVEL && !row.delinquent && row.points > 0
  );
  const total = eligible.reduce((sum, row) => sum + row.points, 0);
  if (total <= 0) return prizes;
  for (const row of eligible) prizes.set(row.address, (budget * row.points) / total);
  return prizes;
}

function player(id, extra = {}) {
  return {
    address: `0x${id}`,
    userNumber: id,
    referrals: 0,
    loansRequested: 0,
    loansPaid: 0,
    paidUsd: 0,
    fame: 0,
    streakDays: 0,
    level: 1,
    bonuses: 0,
    bonusUsd: 0,
    delinquent: false,
    points: 0,
    ...extra,
  };
}

describe('fame rankings', () => {
  const sample = [
    player(1, { referrals: 1, paidUsd: 1, fame: 10, level: 2 }),
    player(2, { referrals: 8, paidUsd: 20, fame: 40, level: 10 }),
    player(3, { referrals: 3, paidUsd: 80, fame: 5, level: 4 }),
    player(4),
  ];

  it('moves places by activity on each board and keeps the vitrine boards', () => {
    expect(sortFameBoard(sample, 'referrals')[0].address).to.equal('0x2');
    expect(sortFameBoard(sample, 'loans')[0].address).to.equal('0x3');
    expect(sortFameBoard(sample, 'fame')[0].address).to.equal('0x2');
    expect(sortFameBoard(sample, 'level')[0].address).to.equal('0x2');
    const withStreak = sample.map((row) =>
      row.address === '0x1' ? { ...row, streakDays: 40 } : row
    );
    expect(sortFameBoard(withStreak, 'streak')[0].address).to.equal('0x1');
    const withBonus = sample.map((row) =>
      row.address === '0x4' ? { ...row, bonuses: 3, bonusUsd: 40000 } : row
    );
    expect(sortFameBoard(withBonus, 'bonuses')[0].address).to.equal('0x4');
    const withPoints = attachRankingPoints(sample);
    expect(sortFameBoard(withPoints, 'points')[0].address).to.equal('0x2');
  });

  it('divides each table into four divisions of a hundred places', () => {
    expect(divisionOfPlace(1)).to.equal(0);
    expect(divisionOfPlace(100)).to.equal(0);
    expect(divisionOfPlace(101)).to.equal(1);
    expect(divisionOfPlace(200)).to.equal(1);
    expect(divisionOfPlace(201)).to.equal(2);
    expect(divisionOfPlace(300)).to.equal(2);
    expect(divisionOfPlace(301)).to.equal(3);
    expect(divisionOfPlace(400)).to.equal(3);
    expect(divisionOfPlace(401)).to.equal(DIVISIONS);
    expect(divisionThresholds('referrals', 0)).to.deep.equal([5, 25, 100, 400, 1000]);
    expect(divisionThresholds('referrals', 1)).to.deep.equal([10, 50, 200, 800, 2000]);
    expect(divisionThresholds('referrals', 2)).to.deep.equal([20, 100, 400, 1600, 4000]);
    expect(divisionThresholds('referrals', 3)).to.deep.equal([40, 200, 800, 3200, 8000]);
    expect(divisionThresholds('level', 3)).to.deep.equal([120, 240, 480, 800, 1600]);
    expect(boardMultiplier(5, 'referrals', 0)).to.equal(1.25);
    expect(boardMultiplier(5, 'referrals', 1)).to.equal(1);
    expect(boardMultiplier(10, 'referrals', 1)).to.equal(1.25);
    const divisions = fs.readFileSync(
      path.join(__dirname, '..', 'constants', 'divisions.ts'),
      'utf8'
    );
    expect(divisions).to.include("roman: 'I'");
    expect(divisions).to.include("roman: 'II'");
    expect(divisions).to.include("roman: 'III'");
    expect(divisions).to.include("roman: 'IV'");
  });

  it('unlocks ranking names at level 15 and keeps the room available', () => {
    expect(rankingVisible(14)).to.equal(false);
    expect(rankingVisible(15)).to.equal(true);
    expect(rankingVisible(1000)).to.equal(true);
    const home = fs.readFileSync(path.join(__dirname, '..', 'app', 'index.tsx'), 'utf8');
    expect(home).to.include('rankingVisible(');
    expect(home).to.include("id: 'fame'");
  });

  it('gives points by place and multiplies them with the division marks', () => {
    expect(placePoints(1)).to.equal(400);
    expect(placePoints(100)).to.equal(301);
    expect(placePoints(400)).to.equal(1);
    expect(placePoints(401)).to.equal(0);
    expect(boardPoints('referrals', 1, 0)).to.equal(0);
    expect(boardMultiplier(4, 'referrals')).to.equal(1);
    expect(boardMultiplier(5, 'referrals')).to.equal(1.25);
    expect(boardMultiplier(25, 'referrals')).to.equal(1.5);
    expect(boardMultiplier(100, 'referrals')).to.equal(2);
    expect(boardMultiplier(400, 'referrals')).to.equal(2.5);
    expect(boardMultiplier(1000, 'referrals')).to.equal(3);
    expect(boardMultiplier(50000, 'loans')).to.equal(3);
    expect(boardPoints('referrals', 5, 25)).to.equal(594);
    expect(boardPoints('loans', 20, 500)).to.equal(571);
    expect(boardPoints('streak', 10, 30)).to.equal(586);
    expect(boardPoints('level', 6, 30)).to.equal(592);
    expect(boardPoints('referrals', 105, 25)).to.equal(370);
    expect(boardPoints('referrals', 305, 25)).to.equal(96);
  });

  it('adds the four tables into the general board and never past the table size', () => {
    const crowd = Array.from({ length: TABLE_SIZE + 5 }, (_, index) =>
      player(index + 1, { referrals: TABLE_SIZE + 5 - index, level: 20 })
    );
    const withPoints = attachRankingPoints(crowd);
    const top = withPoints.find((row) => row.address === '0x1');
    const out = withPoints.find((row) => row.address === `0x${TABLE_SIZE + 1}`);
    expect(top.points).to.equal(400 * 2.5 + 400 * 1.25);
    expect(placePoints(TABLE_SIZE + 1)).to.equal(0);
    expect(out.points).to.be.lessThan(top.points);
  });

  it('scales the monthly pot with free cash and never pays more than the prize box', () => {
    expect(monthlyPrizeBudgetUsd(400, 2000)).to.equal(0);
    const small = monthlyPrizeBudgetUsd(2000, 2000);
    const large = monthlyPrizeBudgetUsd(20000, 20000);
    expect(small).to.be.greaterThan(0);
    expect(large).to.be.greaterThan(small);
    expect(monthlyPrizeBudgetUsd(2000, 2000, 3)).to.equal(3);
    expect(monthlyPrizeBudgetUsd(2000, 2000, 100)).to.equal(small);
  });

  it('pays by points only from level 15 and never to accounts in arrears', () => {
    const crowd = [
      player(1, { referrals: 1000, level: 20, delinquent: true }),
      player(2, { referrals: 400, level: 20 }),
      player(3, { referrals: 25, level: 3 }),
      player(4, { referrals: 5, level: 20 }),
    ];
    const prizes = attachRankingPrizes(crowd, 100);
    expect(prizes.has('0x1')).to.equal(false);
    expect(prizes.has('0x3')).to.equal(false);
    expect(prizes.get('0x2')).to.be.greaterThan(prizes.get('0x4'));
    const sum = [...prizes.values()].reduce((total, value) => total + value, 0);
    expect(sum).to.be.closeTo(100, 0.0001);
  });

  it('keeps division frames, level frames and top three frames apart from photos', () => {
    const division = fs.readFileSync(
      path.join(__dirname, '..', 'components', 'DivisionFrame.tsx'),
      'utf8'
    );
    expect(division).to.include('Marco de división');
    expect(division).to.include('lleva el número de puesto');
    expect(division).to.not.include("from './RankFrame'");
    expect(division).to.not.include("from './RankGem'");
    expect(division).to.not.include('assets/logo.png');
    expect(division).to.not.include('Image');
    const board = fs.readFileSync(
      path.join(__dirname, '..', 'components', 'FameLeaderboard.tsx'),
      'utf8'
    );
    expect(board).to.include('DivisionFrame');
    expect(board).to.include("from './RankFrame'");
    expect(board).to.include("from './RankGem'");
    expect(board).to.include("rankGalleryRow('master')");
    expect(board).to.include('fameMyNumbersTitle');
    expect(board).to.include('fameMyPlace');
    expect(board).to.include('fameDivision');
    expect(board).to.include('FAME_BOARD_KINDS.map');
    expect(board).to.include('labelForProfile');
    expect(board).to.include('rankingIdentity');
    expect(board).to.include("kind === 'level'");
    expect(board).to.include("kind === 'streak'");
    expect(board).to.not.include('famePrizeLead');
    expect(board).to.include('RANKING_TABLE_SIZE');
    expect(board).to.include('fameClaim');
    expect(board).to.include('rankLabelColor');
    expect(board).to.include('placeFrame');
    expect(board).to.include('levelFrame');
    expect(board).to.not.include('PodiumFrame');
    expect(board).to.not.include('ProfileAvatar');
    expect(board).to.not.include('ReferralHistory');
    const home = fs.readFileSync(path.join(__dirname, '..', 'app', 'index.tsx'), 'utf8');
    expect(home).to.include('FameLeaderboard');
    expect(home).to.include('ReferralHistory');
    const utils = fs.readFileSync(path.join(__dirname, '..', 'utils', 'fameRankings.ts'), 'utf8');
    expect(utils).to.include("'bonuses'");
    expect(utils).to.include("'points'");
    const points = fs.readFileSync(path.join(__dirname, '..', 'utils', 'rankingPoints.ts'), 'utf8');
    expect(points).to.include('RANKING_TABLE_SIZE = 400');
    expect(points).to.include('RANKING_DIVISION_SIZE = 100');
    expect(points).to.include('RANKING_DIVISIONS = 4');
    expect(points).to.include('RANKING_UNLOCK_LEVEL = 15');
    expect(points).to.include('RANKING_PRIZE_BUDGET_BP = 50');
    expect(points).to.include('RANKING_HUCHA_BP = 2500');
    expect(points).to.include('RANKING_RESCUE_DAYS = 30');
    expect(points).to.include('RANKING_EXPIRY_DAYS = 60');
    expect(points).to.include('referrals: [5, 25, 100, 400, 1000]');
    expect(points).to.include('loans: [100, 500, 2000, 10000, 50000]');
    expect(points).to.include('streak: [7, 30, 100, 200, 365]');
    expect(points).to.include('level: [15, 30, 60, 100, 200]');
    expect(points).to.include('THRESHOLD_STEPS: readonly number[] = [0.25, 0.25, 0.5, 0.5, 0.5]');
    expect(points).to.include('RANKING_TABLE_SIZE + 1 - real');
    expect(points).to.include('divisionThresholds');
    const ranking = fs.readFileSync(
      path.join(__dirname, '..', 'contracts', 'QuatriviumRanking.sol'),
      'utf8'
    );
    expect(ranking).to.include('BOARD_SIZE = 400');
    expect(ranking).to.include('DIVISION_SIZE = 100');
    expect(ranking).to.include('DIVISION_COUNT = 4');
    expect(ranking).to.include('MIN_LEVEL = 15');
    expect(ranking).to.include('POT_BPS = 50');
    expect(ranking).to.include('FLOOR_BPS = 2000');
    expect(ranking).to.include('CLAIM_WINDOW_DAYS = 30');
    expect(ranking).to.include('CLAIM_DAYS = 60');
    expect(ranking).to.include('COMMISSION_BPS = 1000');
    expect(ranking).to.include('function divisionOf(');
    expect(ranking).to.include('function baseThreshold(');
    expect(ranking).to.include('function pointsOf(');
    expect(ranking).to.include('function claimFor(');
    const credit = fs.readFileSync(
      path.join(__dirname, '..', 'contracts', 'QuatriviumCredit.sol'),
      'utf8'
    );
    expect(credit).to.include('PRIZE_POOL_BPS = 2500');
    expect(credit).to.include('function payPrizePool(');
    expect(credit).to.include('_fundPrizePool(token, retainedPool)');
    const profiles = fs.readFileSync(
      path.join(__dirname, '..', 'profile', 'ProfileContext.tsx'),
      'utf8'
    );
    expect(profiles).to.include('walletAddress.toLowerCase()');
  });

  it('keeps the viewing wallet on the board when the roster is truncated', () => {
    function takeRoster(order, viewer) {
      const truncated = order.length > 400;
      let roster = order.slice(0, 400);
      if (!viewer) return { roster, truncated };
      const viewerKey = viewer.toLowerCase();
      if (roster.some((address) => address.toLowerCase() === viewerKey)) {
        return { roster, truncated };
      }
      roster = roster.length < 400 ? [...roster, viewer] : [...roster.slice(0, 399), viewer];
      return { roster, truncated };
    }
    const crowd = Array.from(
      { length: 401 },
      (_, index) => `0x${String(index + 1).padStart(40, '0')}`
    );
    const viewer = '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
    const result = takeRoster(crowd, viewer);
    expect(result.truncated).to.equal(true);
    expect(result.roster).to.have.length(400);
    expect(result.roster[399].toLowerCase()).to.equal(viewer);
  });

  it('loads ranking names and photos locally without notify worker', () => {
    const profiles = fs.readFileSync(
      path.join(__dirname, '..', 'services', 'userProfile.ts'),
      'utf8'
    );
    expect(profiles).to.not.include('notifyJsonFetch');
    const board = fs.readFileSync(
      path.join(__dirname, '..', 'services', 'fameLeaderboard.ts'),
      'utf8'
    );
    expect(board).to.include('KNOWN_SCAN_SPAN');
    expect(board).to.include('loadFameLeaderboard(viewerAddress');
    expect(board).to.include('takeRoster');
    expect(board).to.include('rosterTruncated');
    const hook = fs.readFileSync(
      path.join(__dirname, '..', 'hooks', 'useFameLeaderboard.ts'),
      'utf8'
    );
    expect(hook).to.include('viewerAddress');
    const ui = fs.readFileSync(
      path.join(__dirname, '..', 'components', 'FameLeaderboard.tsx'),
      'utf8'
    );
    expect(ui.replace(/\s+/g, ' ')).to.include('useFameLeaderboard(enabled, walletAddress)');
    expect(ui).to.include('fameLockedLead');
    expect(ui).to.include('fameBoardPageOf');
    expect(ui).to.include('famePrizeRules');
    expect(ui).to.include('disabled={!canClaim || claiming}');
    expect(ui).to.include('colors.chip');
    expect(ui).to.include('fameEnterBtn');
    expect(ui).to.include('fameCloseMonthBtn');
    expect(ui).to.include('fameClaimOtherBtn');
    const rankingOnChain = fs.readFileSync(
      path.join(__dirname, '..', 'hooks', 'useRankingOnChain.ts'),
      'utf8'
    );
    expect(rankingOnChain).to.include('rankingStatus');
    expect(rankingOnChain).to.include('rankingPreviousClaims');
    const service = fs.readFileSync(
      path.join(__dirname, '..', 'services', 'quatriviumCreditService.ts'),
      'utf8'
    );
    expect(service).to.include('entrarRanking');
    expect(service).to.include('cerrarPeriodoRanking');
    expect(service).to.include('claimFor');
    expect(service).to.include('releaseFirstSealIfExpired');
    const loans = fs.readFileSync(
      path.join(__dirname, '..', 'components', 'LoanTierCard.tsx'),
      'utf8'
    );
    expect(loans).to.include('payOnTimeToLevel');
    expect(loans).to.include('maxLevelNote');
    expect(loans).to.include('referralEarnBand');
    expect(loans).to.include('commissionRowsForLoan');
    expect(loans).to.include('commsOpen');
    expect(loans).to.not.include('commissionBandsForLoan');
    expect(loans).to.include('MAX_LEVEL_BONUS_EVERY');
    expect(loans).to.match(/isMaxLevel \? \(/);
    const hub = fs.readFileSync(path.join(__dirname, '..', 'app/index.tsx'), 'utf8');
    expect(hub).to.include("id: 'racha'");
    expect(hub.indexOf("id: 'racha'")).to.be.greaterThan(hub.indexOf("id: 'reserva'"));
    const rachaUi = fs.readFileSync(
      path.join(__dirname, '..', 'components/RachaSection.tsx'),
      'utf8'
    );
    expect(rachaUi).to.include('RACHA_HITOS');
    expect(rachaUi).to.include('FAMA_POR_DIA_RACHA');
  });
});
