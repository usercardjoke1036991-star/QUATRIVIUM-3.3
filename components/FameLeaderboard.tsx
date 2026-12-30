import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useI18n } from '../i18n/LanguageContext';
import type { TranslationKey } from '../i18n/translations';
import { useTheme } from '../theme/ThemeContext';
import { useFameLeaderboard } from '../hooks/useFameLeaderboard';
import { useRankingOnChain } from '../hooks/useRankingOnChain';
import { useUserProfile } from '../profile/ProfileContext';
import { labelForProfile } from '../services/userProfile';
import {
  formatRankLabel,
  getRankForLevel,
  rankGalleryRow,
  rankLabelColor,
} from '../constants/ranks';
import { isRankingConfigured } from '../constants/rankingConfig';
import { formatUSD } from '../utils/formatters';
import { addressToInviteCode } from '../utils/inviteCode';
import {
  FAME_BOARD_KINDS,
  FAME_PAGE_SIZE,
  fameBoardMetric,
  sortFameBoard,
  type FameBoardKind,
  type FamePlayer,
  type PodiumPlace,
} from '../utils/fameRankings';
import {
  RANKING_TABLE_SIZE,
  RANKING_UNLOCK_LEVEL,
  SCORING_BOARDS,
  attachRankingPoints,
  attachRankingPrizes,
  divisionOfPlace,
  divisionRoman,
  monthlyPrizeBudgetUsd,
  rankingPeriodAt,
  rankingStandings,
  type RankingStanding,
  type ScoringBoard,
} from '../utils/rankingPoints';
import {
  clampReferralPage,
  referralPageCount,
  sliceReferralPage,
  visibleReferralPages,
} from '../utils/referralPages';
import { AppIcon } from './icons';
import { AppText } from './AppText';
import { AppSubsection } from './AppSection';
import { DivisionFrame } from './DivisionFrame';
import { RankFrame } from './RankFrame';
import { RankGem } from './RankGem';

interface FameLeaderboardProps {
  enabled: boolean;
  unlocked?: boolean;
  walletAddress?: string;
  poolCashUsd?: number;
  poolNavUsd?: number;
  huchaUsd?: number;
  claiming?: boolean;
  onClaim?: (periodo: number) => void;
  onClaimOther?: (periodo: number, who: string) => void;
  onEnter?: () => void;
  onClosePeriod?: (periodo: number) => void;
}

const BOARD_TITLE: Record<FameBoardKind, TranslationKey> = {
  points: 'fameBoardPoints',
  referrals: 'fameBoardReferrals',
  loans: 'fameBoardLoans',
  streak: 'fameBoardStreak',
  level: 'fameBoardLevel',
  fame: 'fameBoardFame',
  bonuses: 'fameBoardBonuses',
};

const PLACE_LABEL: Record<PodiumPlace, TranslationKey> = {
  1: 'famePlace1',
  2: 'famePlace2',
  3: 'famePlace3',
};

/** Los tres marcos de la última piedra (I, II y III) para los tres primeros de cada tabla. */
const TOP_FRAMES = rankGalleryRow('master');

/** Tablas que tienen puesto y puntos. Fama y Bonos son vitrina: se ven, no pagan. */
const PLACED_BOARDS: readonly FameBoardKind[] = ['points', ...SCORING_BOARDS];

function isScoring(kind: FameBoardKind): kind is ScoringBoard {
  return (SCORING_BOARDS as readonly string[]).includes(kind);
}

function metricLine(
  player: FamePlayer,
  kind: FameBoardKind,
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string
): string {
  if (kind === 'points') return t('fameMetricPoints', { points: player.points || 0 });
  if (kind === 'referrals') return t('fameMetricReferrals', { count: player.referrals });
  if (kind === 'loans') {
    return t('fameMetricLoans', {
      paid: player.loansPaid,
      requested: player.loansRequested,
      amount: formatUSD(player.paidUsd),
    });
  }
  if (kind === 'fame') return t('fameMetricFame', { points: player.fame });
  if (kind === 'streak') return t('fameMetricStreak', { count: player.streakDays || 0 });
  if (kind === 'level') return t('fameMetricLevel', { level: player.level || 1 });
  return t('fameMetricBonuses', {
    count: player.bonuses || 0,
    amount: formatUSD(player.bonusUsd || 0),
  });
}

function rankingIdentity(profile: Parameters<typeof labelForProfile>[0], address: string) {
  const code = addressToInviteCode(address);
  return { name: labelForProfile(profile, code), code };
}

function placeOf(rank: number): PodiumPlace | 0 {
  if (rank === 1) return 1;
  if (rank === 2) return 2;
  if (rank === 3) return 3;
  return 0;
}

export const FameLeaderboard: React.FC<FameLeaderboardProps> = ({
  enabled,
  unlocked = true,
  walletAddress = '',
  poolCashUsd = 0,
  poolNavUsd = 0,
  huchaUsd,
  claiming = false,
  onClaim,
  onClaimOther,
  onEnter,
  onClosePeriod,
}) => {
  const { t } = useI18n();
  const { colors, isDark } = useTheme();
  const { data, isLoading, error, refetch } = useFameLeaderboard(enabled, walletAddress);
  const { lookup, refreshDirectory } = useUserProfile();
  const [kind, setKind] = useState<FameBoardKind>('points');
  const [page, setPage] = useState(1);

  const players = useMemo(() => attachRankingPoints(data.players), [data.players]);
  const standings = useMemo(() => rankingStandings(players), [players]);
  const standingBy = useMemo(
    () => new Map<string, RankingStanding>(standings.map((row) => [row.address, row])),
    [standings]
  );
  const budget = monthlyPrizeBudgetUsd(poolCashUsd, poolNavUsd, huchaUsd);
  const prizes = useMemo(() => attachRankingPrizes(players, budget), [players, budget]);
  const myKey = String(walletAddress || '').toLowerCase();
  const mine = useMemo(
    () => players.find((player) => String(player.address || '').toLowerCase() === myKey),
    [players, myKey]
  );
  const ranked = useMemo(
    () =>
      sortFameBoard(players, kind)
        .filter((player) => fameBoardMetric(player, kind) > 0)
        .slice(0, RANKING_TABLE_SIZE),
    [players, kind]
  );
  const totalPages = referralPageCount(ranked.length, FAME_PAGE_SIZE);
  const safePage = clampReferralPage(page, totalPages);
  const pageRows = sliceReferralPage(ranked, safePage, FAME_PAGE_SIZE);
  const pointsPlace = useMemo(() => {
    if (!myKey) return 0;
    const ordered = sortFameBoard(players, 'points').filter(
      (player) => fameBoardMetric(player, 'points') > 0
    );
    const index = ordered.findIndex(
      (player) => String(player.address || '').toLowerCase() === myKey
    );
    if (index < 0 || index >= RANKING_TABLE_SIZE) return 0;
    return index + 1;
  }, [players, myKey]);
  const mineStanding = standingBy.get(myKey);
  const periodo = rankingPeriodAt(Date.now());
  const canClaim =
    isRankingConfigured() &&
    Boolean(onClaim) &&
    Boolean(mineStanding?.eligible) &&
    (mineStanding?.total || 0) > 0;
  const claimAddresses = useMemo(
    () => (kind === 'points' && unlocked ? pageRows.map((player) => player.address) : []),
    [kind, unlocked, pageRows]
  );
  const { status: chainStatus, claims: prevClaims } = useRankingOnChain(
    enabled && unlocked,
    walletAddress,
    claimAddresses,
    data
  );

  useEffect(() => {
    setPage(1);
  }, [kind]);

  useEffect(() => {
    if (page !== safePage) setPage(safePage);
  }, [page, safePage]);

  useEffect(() => {
    const wallets = [
      ...new Set([...ranked.map((player) => player.address), walletAddress].filter(Boolean)),
    ];
    if (!wallets.length) return;
    refreshDirectory(wallets).catch(() => {});
  }, [ranked, walletAddress, refreshDirectory]);

  const standingLine = (player: FamePlayer): string => {
    if (!isScoring(kind)) return '';
    const standing = standingBy.get(String(player.address || '').toLowerCase());
    const board = standing?.boards[kind];
    if (!board || board.place <= 0) return t('fameNoPlace');
    return t('fameStandingLine', {
      place: board.place,
      mult: board.multiplier.toFixed(2).replace('.', ','),
      points: board.points,
    });
  };

  const prizeLine = (player: FamePlayer): string => {
    if (kind !== 'points') return '';
    if (player.delinquent) return t('famePrizeMora');
    if ((player.level || 0) < RANKING_UNLOCK_LEVEL) return t('fameBelowLevel');
    return t('famePrizeLine', {
      amount: formatUSD(prizes.get(String(player.address || '').toLowerCase()) || 0),
    });
  };

  /** Cantidad y puesto de la billetera que mira, para la lista «Sus resultados». */
  const myNumberLine = (item: FameBoardKind): string => {
    if (!mine) return '';
    const amount = metricLine(mine, item, t);
    if (!PLACED_BOARDS.includes(item)) return amount;
    const place =
      item === 'points'
        ? pointsPlace
        : isScoring(item)
          ? mineStanding?.boards[item]?.place || 0
          : 0;
    const placeText = place > 0 ? t('fameMyPlace', { place }) : t('fameNoPlace');
    return `${amount} · ${placeText}`;
  };

  const placeFrame = (place: number) => {
    const top = placeOf(place);
    if (top) {
      const frame = TOP_FRAMES[top - 1] || TOP_FRAMES[TOP_FRAMES.length - 1];
      return (
        <RankFrame level={frame.level} size={30} showLabel={false}>
          <AppText style={[styles.framePlace, { color: frame.light }]} numberOfLines={1}>
            {place}
          </AppText>
        </RankFrame>
      );
    }
    const division = divisionOfPlace(place);
    return (
      <DivisionFrame
        division={division}
        place={place}
        size={34}
        textColor={colors.text}
        label={t('fameDivision', { roman: divisionRoman(division) })}
      />
    );
  };

  const levelFrame = (player: FamePlayer) => {
    const rankStyle = getRankForLevel(player.level || 1);
    return (
      <RankFrame level={rankStyle.level} size={18} showLabel={false}>
        <RankGem rank={rankStyle} size={16} />
      </RankFrame>
    );
  };

  /** Fila de «Sus resultados». Solo es botón cuando la tabla ya se puede abrir. */
  const myRowFor = (item: FameBoardKind, interactive: boolean) => {
    const active = interactive && item === kind;
    const name = (
      <AppText
        style={[styles.myName, { color: active ? colors.primary : colors.text }]}
        numberOfLines={1}
      >
        {t(BOARD_TITLE[item])}
      </AppText>
    );
    const value = (
      <AppText style={[styles.myValue, { color: colors.textMuted }]} numberOfLines={2}>
        {myNumberLine(item)}
      </AppText>
    );
    if (!interactive) {
      return (
        <View key={item} style={[styles.myRow, { borderColor: colors.border }]}>
          {name}
          {value}
        </View>
      );
    }
    return (
      <TouchableOpacity
        key={item}
        onPress={() => setKind(item)}
        style={[
          styles.myRow,
          { borderColor: active ? colors.primary : colors.border },
          active && { backgroundColor: colors.chip },
        ]}
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
        accessibilityLabel={`${t(BOARD_TITLE[item])} ${myNumberLine(item)}`}
      >
        {name}
        {value}
      </TouchableOpacity>
    );
  };

  /** Ventanita plegable con la introducción de la clasificación. */
  const intro = (
    <View style={styles.intro}>
      <AppSubsection title={t('fameIntroTitle')} defaultOpen={false}>
        <AppText style={[styles.live, { color: colors.textMuted, marginBottom: 0 }]}>
          {t('fameBoardLead')}
        </AppText>
      </AppSubsection>
    </View>
  );

  if (!unlocked) {
    return (
      <View>
        {intro}
        <View
          style={[
            styles.locked,
            { borderColor: colors.border, backgroundColor: colors.surface, marginBottom: 12 },
          ]}
        >
          <AppIcon name="lock" size={22} color={colors.primary} />
          <AppText style={[styles.live, { color: colors.textMuted, marginBottom: 0 }]}>
            {t('fameLockedLead')}
          </AppText>
        </View>
        <View
          style={[styles.myBox, { borderColor: colors.border, backgroundColor: colors.surface }]}
        >
          <AppText style={[styles.myTitle, { color: colors.text }]}>
            {t('fameMyNumbersTitle')}
          </AppText>
          {mine?.delinquent ? (
            <AppText style={[styles.moraNote, { color: colors.danger }]}>
              {t('famePrizeMora')}
            </AppText>
          ) : null}
          {FAME_BOARD_KINDS.map((item) => myRowFor(item, false))}
        </View>
        {isLoading && !players.length ? <ActivityIndicator color={colors.primary} /> : null}
        {error ? (
          <AppText style={[styles.warn, { color: colors.danger }]}>{t('configWarn')}</AppText>
        ) : null}
      </View>
    );
  }

  return (
    <View>
      {intro}
      <AppText style={[styles.live, { color: colors.textMuted }]}>{t('fameBoardLive')}</AppText>

      <View style={[styles.myBox, { borderColor: colors.border, backgroundColor: colors.surface }]}>
        <AppText style={[styles.myTitle, { color: colors.text }]}>
          {t('fameMyNumbersTitle')}
        </AppText>
        {mine?.delinquent ? (
          <AppText style={[styles.moraNote, { color: colors.danger }]}>
            {t('famePrizeMora')}
          </AppText>
        ) : null}
        {FAME_BOARD_KINDS.map((item) => myRowFor(item, true))}
      </View>

      {chainStatus && !chainStatus.entered && onEnter ? (
        <View style={styles.chainBox}>
          <AppText style={[styles.live, { color: colors.warnText }]}>{t('fameEnterNote')}</AppText>
          <TouchableOpacity
            disabled={claiming}
            onPress={onEnter}
            style={[
              styles.chainBtn,
              { backgroundColor: colors.primary },
              claiming && styles.pageDisabled,
            ]}
            accessibilityRole="button"
            accessibilityLabel={t('fameEnterBtn')}
          >
            <AppText style={[styles.claimText, { color: colors.onPrimary }]}>
              {t('fameEnterBtn')}
            </AppText>
          </TouchableOpacity>
        </View>
      ) : null}

      {chainStatus && chainStatus.needsClose && onClosePeriod ? (
        <View style={styles.chainBox}>
          <AppText style={[styles.live, { color: colors.warnText }]}>
            {t('fameCloseMonthNote')}
          </AppText>
          <TouchableOpacity
            disabled={claiming}
            onPress={() => onClosePeriod(chainStatus.previousPeriod)}
            style={[
              styles.chainBtn,
              { backgroundColor: colors.chip },
              claiming && styles.pageDisabled,
            ]}
            accessibilityRole="button"
            accessibilityLabel={t('fameCloseMonthBtn')}
          >
            <AppText style={[styles.claimText, { color: colors.text }]}>
              {t('fameCloseMonthBtn')}
            </AppText>
          </TouchableOpacity>
        </View>
      ) : null}

      <AppText style={[styles.live, { color: colors.textMuted }]}>{t('famePrizeRules')}</AppText>

      {players.length ? (
        <AppText style={[styles.live, { color: colors.textMuted }]}>
          {t('famePrizeBudget', { amount: formatUSD(budget) })}
        </AppText>
      ) : null}

      {!isRankingConfigured() ? (
        <AppText style={[styles.live, { color: colors.warnText }]}>{t('fameRankPending')}</AppText>
      ) : null}

      {isLoading && !ranked.length ? <ActivityIndicator color={colors.primary} /> : null}
      {error ? (
        <AppText style={[styles.warn, { color: colors.danger }]}>{t('configWarn')}</AppText>
      ) : null}
      {data.partial ? (
        <AppText style={[styles.live, { color: colors.warnText }]}>{t('fameBoardPartial')}</AppText>
      ) : null}

      {!isLoading && !ranked.length ? (
        <AppText style={[styles.live, { color: colors.textMuted }]}>{t('fameBoardEmpty')}</AppText>
      ) : null}

      {ranked.length ? (
        <View>
          <AppText style={[styles.live, { color: colors.textMuted }]}>
            {totalPages > 1
              ? t('fameBoardPageOf', {
                  board: t(BOARD_TITLE[kind]),
                  page: String(safePage),
                  pages: String(totalPages),
                })
              : t(BOARD_TITLE[kind])}
          </AppText>
          {pageRows.map((player, index) => {
            const place = 1 + (safePage - 1) * FAME_PAGE_SIZE + index;
            const profile = lookup(player.address);
            const { name, code } = rankingIdentity(profile, player.address);
            const mineRow =
              walletAddress && player.address.toLowerCase() === walletAddress.toLowerCase();
            const rankStyle = getRankForLevel(player.level || 1);
            const standing = standingLine(player);
            const prize = prizeLine(player);
            const otherClaim =
              kind === 'points' ? prevClaims[player.address.toLowerCase()] : undefined;
            const canClaimOther =
              Boolean(onClaimOther) &&
              Boolean(chainStatus) &&
              Boolean(otherClaim && otherClaim.prizeUsd > 0 && !otherClaim.claimed) &&
              player.address.toLowerCase() !== myKey;
            const top = placeOf(place);
            return (
              <View
                key={`${kind}-${player.address}`}
                style={[
                  styles.row,
                  { borderColor: colors.border, backgroundColor: colors.surface },
                ]}
              >
                <View style={styles.frames}>
                  {placeFrame(place)}
                  {levelFrame(player)}
                </View>
                <View style={styles.rowText}>
                  <AppText style={[styles.rowName, { color: colors.text }]} numberOfLines={2}>
                    {name}
                    {mineRow ? ` · ${t('fameYou')}` : ''}
                  </AppText>
                  {player.delinquent ? (
                    <View style={[styles.moraBadge, { borderColor: colors.danger }]}>
                      <AppIcon name="warning" size={11} color={colors.danger} />
                      <AppText style={[styles.moraBadgeText, { color: colors.danger }]}>
                        {t('delinquent')}
                      </AppText>
                    </View>
                  ) : null}
                  {name !== code ? (
                    <AppText
                      style={[styles.rowCode, { color: colors.textMuted }]}
                      numberOfLines={1}
                    >
                      {code}
                    </AppText>
                  ) : null}
                  <AppText style={[styles.rowMeta, { color: colors.textMuted }]}>
                    {t('fameBoardUser', { number: player.userNumber })}
                  </AppText>
                  {top ? (
                    <AppText style={[styles.rowMeta, { color: colors.primary }]} numberOfLines={1}>
                      {t(PLACE_LABEL[top])}
                    </AppText>
                  ) : null}
                  <AppText
                    style={[styles.rowMeta, { color: rankLabelColor(rankStyle, isDark) }]}
                    numberOfLines={1}
                  >
                    {formatRankLabel(rankStyle, t(rankStyle.nameKey))}
                  </AppText>
                  <AppText style={[styles.rowMetric, { color: colors.primary }]} numberOfLines={2}>
                    {metricLine(player, kind, t)}
                  </AppText>
                  {standing ? (
                    <AppText
                      style={[styles.rowMeta, { color: colors.textMuted }]}
                      numberOfLines={2}
                    >
                      {standing}
                    </AppText>
                  ) : null}
                  {prize ? (
                    <AppText
                      style={[
                        styles.rowMeta,
                        { color: player.delinquent ? colors.danger : colors.textMuted },
                      ]}
                      numberOfLines={2}
                    >
                      {prize}
                    </AppText>
                  ) : null}
                  {canClaimOther ? (
                    <TouchableOpacity
                      disabled={claiming}
                      onPress={() => {
                        if (chainStatus) onClaimOther?.(chainStatus.previousPeriod, player.address);
                      }}
                      style={[
                        styles.otherClaim,
                        { borderColor: colors.primary },
                        claiming && styles.pageDisabled,
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={t('fameClaimOtherBtn')}
                    >
                      <AppText style={[styles.otherClaimText, { color: colors.primary }]}>
                        {t('fameClaimOtherBtn')}
                      </AppText>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            );
          })}
          {totalPages > 1 ? (
            <View style={styles.pager}>
              <TouchableOpacity
                disabled={safePage <= 1}
                onPress={() => setPage(safePage - 1)}
                style={[
                  styles.pageChip,
                  { borderColor: colors.border },
                  safePage <= 1 && styles.pageDisabled,
                ]}
              >
                <AppText style={[styles.pageChipText, { color: colors.text }]}>‹</AppText>
              </TouchableOpacity>
              {visibleReferralPages(safePage, totalPages).map((item, index) =>
                item === 'gap' ? (
                  <AppText
                    key={`gap-${index}`}
                    style={[styles.pageGap, { color: colors.textMuted }]}
                  >
                    …
                  </AppText>
                ) : (
                  <TouchableOpacity
                    key={item}
                    onPress={() => setPage(item)}
                    style={[
                      styles.pageChip,
                      {
                        borderColor: item === safePage ? colors.primary : colors.border,
                        backgroundColor: item === safePage ? colors.chip : colors.surface,
                      },
                    ]}
                  >
                    <AppText style={[styles.pageChipText, { color: colors.text }]}>{item}</AppText>
                  </TouchableOpacity>
                )
              )}
              <TouchableOpacity
                disabled={safePage >= totalPages}
                onPress={() => setPage(safePage + 1)}
                style={[
                  styles.pageChip,
                  { borderColor: colors.border },
                  safePage >= totalPages && styles.pageDisabled,
                ]}
              >
                <AppText style={[styles.pageChipText, { color: colors.text }]}>›</AppText>
              </TouchableOpacity>
            </View>
          ) : null}
        </View>
      ) : null}

      <TouchableOpacity
        disabled={!canClaim || claiming}
        onPress={() => onClaim?.(periodo)}
        style={[
          styles.claim,
          { backgroundColor: canClaim ? colors.primary : colors.chip },
          claiming && styles.pageDisabled,
        ]}
        accessibilityRole="button"
        accessibilityLabel={t('fameClaim')}
        accessibilityState={{ disabled: !canClaim || claiming }}
      >
        <AppText
          style={[styles.claimText, { color: canClaim ? colors.onPrimary : colors.textMuted }]}
        >
          {t('fameClaim')}
        </AppText>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => void refetch()}
        style={styles.refresh}
        accessibilityRole="button"
      >
        <AppIcon name="refresh" size={16} color={colors.primary} />
        <AppText style={[styles.refreshText, { color: colors.primary }]}>
          {t('referralRefresh')}
        </AppText>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  live: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 10,
  },
  intro: {
    marginBottom: 12,
  },
  locked: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },
  myBox: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 10,
    gap: 6,
    marginBottom: 12,
  },
  myTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 2,
  },
  moraNote: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 2,
  },
  moraBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 1,
    marginTop: 3,
  },
  moraBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  myRow: {
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 7,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  myName: {
    fontSize: 13,
    fontWeight: '800',
  },
  myValue: {
    flex: 1,
    fontSize: 12,
    textAlign: 'right',
  },
  row: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 8,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  frames: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  framePlace: {
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  rowText: {
    flex: 1,
  },
  rowName: {
    fontSize: 15,
    fontWeight: '800',
  },
  rowCode: {
    fontFamily: 'monospace',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 1,
  },
  rowMeta: {
    fontSize: 11,
    marginTop: 2,
  },
  rowMetric: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  pager: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
    marginBottom: 8,
  },
  pageChip: {
    minWidth: 34,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  pageChipText: {
    fontSize: 13,
    fontWeight: '700',
  },
  pageGap: {
    fontSize: 16,
    paddingHorizontal: 4,
  },
  pageDisabled: {
    opacity: 0.35,
  },
  claim: {
    marginTop: 12,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  claimText: {
    fontSize: 14,
    fontWeight: '800',
  },
  chainBox: {
    marginBottom: 12,
    gap: 8,
  },
  chainBtn: {
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  otherClaim: {
    marginTop: 6,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 8,
    alignSelf: 'flex-start',
  },
  otherClaimText: {
    fontSize: 12,
    fontWeight: '700',
  },
  warn: {
    fontSize: 13,
    marginBottom: 8,
  },
  refresh: {
    marginTop: 8,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  refreshText: {
    fontWeight: '700',
    fontSize: 13,
  },
});
