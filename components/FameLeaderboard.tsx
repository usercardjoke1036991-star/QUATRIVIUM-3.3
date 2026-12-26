import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useI18n } from '../i18n/LanguageContext';
import type { TranslationKey } from '../i18n/translations';
import { useTheme } from '../theme/ThemeContext';
import { useFameLeaderboard } from '../hooks/useFameLeaderboard';
import { useUserProfile } from '../profile/ProfileContext';
import { labelForProfile } from '../services/userProfile';
import { formatRankLabel, getRankForLevel, rankLabelColor } from '../constants/ranks';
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
import { PodiumFrame } from './PodiumFrame';
import { ProfileAvatar } from './ProfileAvatar';

interface FameLeaderboardProps {
  enabled: boolean;
  unlocked?: boolean;
  walletAddress?: string;
  poolCashUsd?: number;
  poolNavUsd?: number;
  huchaUsd?: number;
  claiming?: boolean;
  onClaim?: (periodo: number) => void;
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
}) => {
  const { t } = useI18n();
  const { colors, isDark } = useTheme();
  const { data, isLoading, error, refetch } = useFameLeaderboard(
    enabled && unlocked,
    walletAddress
  );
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
  const ranked = useMemo(
    () => sortFameBoard(players, kind).filter((player) => fameBoardMetric(player, kind) > 0),
    [players, kind]
  );
  const podium = ranked.slice(0, 3);
  const rest = ranked.length > 3 ? ranked.slice(3) : [];
  const totalPages = referralPageCount(rest.length, FAME_PAGE_SIZE);
  const safePage = clampReferralPage(page, totalPages);
  const pageRows = sliceReferralPage(rest, safePage, FAME_PAGE_SIZE);
  const mineStanding = standingBy.get(walletAddress.toLowerCase());
  const periodo = rankingPeriodAt(Date.now());
  const canClaim =
    isRankingConfigured() &&
    Boolean(onClaim) &&
    Boolean(mineStanding?.eligible) &&
    (mineStanding?.total || 0) > 0;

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

  const first = podium[0];
  const second = podium[1];
  const third = podium[2];

  const standingLine = (player: FamePlayer): string => {
    if (!isScoring(kind)) return '';
    const standing = standingBy.get(player.address.toLowerCase());
    const board = standing?.boards[kind];
    if (!board || board.place <= 0) return t('fameNoPlace');
    return t('fameStandingLine', {
      place: board.place,
      mult: board.multiplier.toFixed(2),
      points: board.points,
    });
  };

  const prizeLine = (player: FamePlayer): string => {
    if (kind !== 'points') return '';
    if (player.delinquent) return t('famePrizeMora');
    if ((player.level || 0) < RANKING_UNLOCK_LEVEL) return t('fameBelowLevel');
    return t('famePrizeLine', {
      amount: formatUSD(prizes.get(player.address.toLowerCase()) || 0),
    });
  };

  const renderFace = (
    player: FamePlayer,
    size: number,
    place: PodiumPlace | 0,
    caption: string
  ) => {
    const profile = lookup(player.address);
    const rank = getRankForLevel(player.level || 1);
    const face = (
      <ProfileAvatar
        profile={profile}
        wallet={player.address}
        size={size}
        level={rank.level}
        rankName={t(rank.nameKey)}
        showRankLabel
        publicView
      />
    );
    if (!place) return face;
    return (
      <PodiumFrame place={place} label={caption} showLabel>
        {face}
      </PodiumFrame>
    );
  };

  const renderPerson = (player: FamePlayer, place: number, size: number) => {
    const profile = lookup(player.address);
    const { name, code } = rankingIdentity(profile, player.address);
    const mineRow = walletAddress && player.address.toLowerCase() === walletAddress.toLowerCase();
    const rankStyle = getRankForLevel(player.level || 1);
    const boardPlace = placeOf(place);
    const standing = standingLine(player);
    const prize = prizeLine(player);
    return (
      <View style={styles.person}>
        {renderFace(
          player,
          size,
          boardPlace,
          t(boardPlace ? PLACE_LABEL[boardPlace] : 'fameBoardUser', { number: player.userNumber })
        )}
        <AppText style={[styles.name, { color: colors.text }]} numberOfLines={2}>
          {name}
          {mineRow ? ` · ${t('fameYou')}` : ''}
        </AppText>
        {name !== code ? (
          <AppText style={[styles.code, { color: colors.textMuted }]} numberOfLines={1}>
            {code}
          </AppText>
        ) : null}
        <AppText style={[styles.meta, { color: colors.textMuted }]}>
          {t('fameBoardUser', { number: player.userNumber })}
          {place ? ` · #${place}` : ''}
        </AppText>
        <AppText
          style={[styles.meta, { color: rankLabelColor(rankStyle, isDark) }]}
          numberOfLines={2}
        >
          {formatRankLabel(rankStyle, t(rankStyle.nameKey))}
        </AppText>
        <AppText style={[styles.metric, { color: colors.primary }]} numberOfLines={2}>
          {metricLine(player, kind, t)}
        </AppText>
        {standing ? (
          <AppText style={[styles.meta, { color: colors.textMuted }]} numberOfLines={2}>
            {standing}
          </AppText>
        ) : null}
        {prize ? (
          <AppText
            style={[styles.meta, { color: player.delinquent ? colors.danger : colors.textMuted }]}
            numberOfLines={2}
          >
            {prize}
          </AppText>
        ) : null}
      </View>
    );
  };

  if (!unlocked) {
    return (
      <View
        style={[styles.locked, { borderColor: colors.border, backgroundColor: colors.surface }]}
      >
        <AppIcon name="lock" size={22} color={colors.primary} />
        <AppText style={[styles.lockedTitle, { color: colors.text }]}>
          {t('fameBoardLocked')}
        </AppText>
        <AppText style={[styles.live, { color: colors.textMuted, marginBottom: 0 }]}>
          {t('famePrizeLead')}
        </AppText>
      </View>
    );
  }

  return (
    <View>
      <AppText style={[styles.live, { color: colors.textMuted }]}>{t('fameBoardLead')}</AppText>
      <AppText style={[styles.live, { color: colors.textMuted }]}>{t('fameBoardLive')}</AppText>
      <View style={styles.chips}>
        {FAME_BOARD_KINDS.map((item) => {
          const active = item === kind;
          return (
            <TouchableOpacity
              key={item}
              onPress={() => setKind(item)}
              style={[
                styles.chip,
                {
                  borderColor: active ? colors.primary : colors.border,
                  backgroundColor: colors.surface,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel={t(BOARD_TITLE[item])}
            >
              <AppText style={[styles.chipText, { color: active ? colors.primary : colors.text }]}>
                {t(BOARD_TITLE[item])}
              </AppText>
            </TouchableOpacity>
          );
        })}
      </View>

      <AppText style={[styles.live, { color: colors.textMuted }]}>{t('famePrizeLead')}</AppText>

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

      {!isLoading && !podium.length && !rest.length ? (
        <AppText style={[styles.live, { color: colors.textMuted }]}>{t('fameBoardEmpty')}</AppText>
      ) : null}

      {podium.length ? (
        <View
          style={[styles.podium, { borderColor: colors.border, backgroundColor: colors.surface }]}
        >
          {first ? <View style={styles.firstSlot}>{renderPerson(first, 1, 64)}</View> : null}
          <View style={styles.sideRow}>
            <View style={styles.sideSlot}>{second ? renderPerson(second, 2, 48) : null}</View>
            <View style={styles.sideSlot}>{third ? renderPerson(third, 3, 48) : null}</View>
          </View>
        </View>
      ) : null}

      {rest.length ? (
        <View>
          {totalPages > 1 ? (
            <AppText style={[styles.live, { color: colors.textMuted }]}>
              {t('famePageOf', { page: String(safePage), pages: String(totalPages) })}
            </AppText>
          ) : null}
          {pageRows.map((player, index) => {
            const place = 4 + (safePage - 1) * FAME_PAGE_SIZE + index;
            const profile = lookup(player.address);
            const { name, code } = rankingIdentity(profile, player.address);
            const mineRow =
              walletAddress && player.address.toLowerCase() === walletAddress.toLowerCase();
            const rankStyle = getRankForLevel(player.level || 1);
            const standing = standingLine(player);
            const prize = prizeLine(player);
            return (
              <View
                key={`${kind}-${player.address}`}
                style={[
                  styles.row,
                  { borderColor: colors.border, backgroundColor: colors.surface },
                ]}
              >
                <AppText style={[styles.placeNum, { color: colors.textMuted }]}>#{place}</AppText>
                {renderFace(player, 48, 0, '')}
                <View style={styles.rowText}>
                  <AppText style={[styles.rowName, { color: colors.text }]} numberOfLines={2}>
                    {name}
                    {mineRow ? ` · ${t('fameYou')}` : ''}
                  </AppText>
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

      {canClaim ? (
        <TouchableOpacity
          disabled={claiming}
          onPress={() => onClaim?.(periodo)}
          style={[
            styles.claim,
            { backgroundColor: colors.primary },
            claiming && styles.pageDisabled,
          ]}
          accessibilityRole="button"
          accessibilityLabel={t('fameClaim')}
        >
          <AppText style={[styles.claimText, { color: colors.onPrimary }]}>
            {t('fameClaim')}
          </AppText>
        </TouchableOpacity>
      ) : null}

      <AppText style={[styles.live, { color: colors.textMuted, marginTop: 10 }]}>
        {t('fameTableNote', { size: RANKING_TABLE_SIZE })}
      </AppText>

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
  locked: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },
  lockedTitle: {
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  podium: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    marginBottom: 14,
  },
  firstSlot: {
    alignItems: 'center',
    marginBottom: 8,
  },
  sideRow: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'flex-start',
    gap: 8,
  },
  sideSlot: {
    flex: 1,
    alignItems: 'center',
  },
  person: {
    alignItems: 'center',
    gap: 4,
    maxWidth: 160,
  },
  name: {
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
  },
  code: {
    fontFamily: 'monospace',
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
  meta: {
    fontSize: 11,
    textAlign: 'center',
  },
  metric: {
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  row: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  placeNum: {
    fontSize: 13,
    fontWeight: '800',
    width: 40,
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
