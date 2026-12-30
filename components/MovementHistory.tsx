import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useI18n } from '../i18n/LanguageContext';
import { useTheme } from '../theme/ThemeContext';
import type { TranslationKey } from '../i18n/translations';
import { movementBelongsToWorld } from '../utils/historyWorld';
import {
  loadMoraHistory,
  loadMovementHistory,
  type Movement,
  type MovementKind,
} from '../services/movementHistory';
import { isLoanMovement, isTransferMovement, type MoraSpell } from '../utils/moraHistory';
import { formatAddress } from '../utils/formatters';
import {
  clampReferralPage,
  referralPageCount,
  sliceReferralPage,
  visibleReferralPages,
} from '../utils/referralPages';
import { AppSubsection } from './AppSection';
import { AppText } from './AppText';
import type { IconName } from './icons';

const SECTION_PAGE_SIZE = 8;

type SectionKey = 'loans' | 'transfers' | 'bonuses' | 'support' | 'access';

const FIRST_PAGES: Record<SectionKey, number> = {
  loans: 1,
  transfers: 1,
  bonuses: 1,
  support: 1,
  access: 1,
};

const KIND_KEY: Record<MovementKind, TranslationKey> = {
  loan: 'historyLoan',
  payment: 'historyPayment',
  transfer_out: 'historyTransferOut',
  transfer_in: 'historyTransferIn',
  bonus: 'historyBonus',
  donation: 'historyDonation',
  access: 'historyAccess',
};

function formatWhen(timestamp: number): string {
  if (!timestamp) return '—';
  return new Date(timestamp).toLocaleString();
}

const MovementCard: React.FC<{ item: Movement }> = ({ item }) => {
  const { t } = useI18n();
  const { colors } = useTheme();
  const hidePeer = item.kind === 'access' || item.kind === 'donation';
  const peer = hidePeer
    ? ''
    : item.kind === 'transfer_out' || item.kind === 'payment'
      ? item.to
      : item.from;
  return (
    <View style={[styles.card, { borderColor: colors.border, backgroundColor: colors.card }]}>
      <AppText style={[styles.kind, { color: colors.primary }]}>{t(KIND_KEY[item.kind])}</AppText>
      <AppText style={[styles.amount, { color: colors.text }]}>{item.amountLabel}</AppText>
      {peer ? (
        <AppText style={[styles.meta, { color: colors.textMuted }]}>
          {item.kind === 'transfer_out' || item.kind === 'payment'
            ? t('historyTo')
            : t('historyFrom')}
          {': '}
          {formatAddress(peer)}
        </AppText>
      ) : null}
      <AppText style={[styles.meta, { color: colors.textMuted }]}>
        {formatWhen(item.timestamp)}
      </AppText>
      {item.dueAt ? (
        <AppText style={[styles.meta, { color: colors.textMuted }]}>
          {t('historyDue')}: {formatWhen(item.dueAt)}
        </AppText>
      ) : null}
    </View>
  );
};

const MoraCard: React.FC<{ item: MoraSpell }> = ({ item }) => {
  const { t } = useI18n();
  const { colors } = useTheme();
  return (
    <View style={[styles.card, { borderColor: colors.border, backgroundColor: colors.card }]}>
      <AppText style={[styles.kind, { color: colors.danger }]}>{t('historyMora')}</AppText>
      <AppText style={[styles.meta, { color: colors.text }]}>
        {formatWhen(item.startedAt)}
        {' · '}
        {item.endedAt ? formatWhen(item.endedAt) : t('historyMoraOpenNow')}
      </AppText>
      <AppText style={[styles.meta, { color: colors.textMuted }]}>
        {t('historyMoraDays', { days: String(item.days) })}
      </AppText>
      <AppText style={[styles.meta, { color: colors.textMuted }]}>
        {t('historyMoraFame', { points: String(item.fameLost) })}
      </AppText>
      <AppText style={[styles.meta, { color: colors.textMuted }]}>
        {item.benefitsBlocked ? t('historyMoraBlocked') : t('historyMoraOpen')}
      </AppText>
    </View>
  );
};

/** Paginador de una sección: solo se pinta si hay más de una página. */
const SectionPager: React.FC<{
  page: number;
  totalPages: number;
  onPage: (page: number) => void;
}> = ({ page, totalPages, onPage }) => {
  const { t } = useI18n();
  const { colors } = useTheme();
  const safe = clampReferralPage(page, totalPages);
  return (
    <View style={styles.pager}>
      <AppText style={[styles.pageMeta, { color: colors.textMuted }]}>
        {t('referralPageOf', { page: String(safe), pages: String(totalPages) })}
      </AppText>
      <View style={styles.pagerRow}>
        <TouchableOpacity
          disabled={safe <= 1}
          onPress={() => onPage(safe - 1)}
          style={[
            styles.pageChip,
            { borderColor: colors.border },
            safe <= 1 && styles.pageDisabled,
          ]}
        >
          <AppText style={[styles.pageChipText, { color: colors.text }]}>{'‹'}</AppText>
        </TouchableOpacity>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pageRow}
        >
          {visibleReferralPages(safe, totalPages).map((item, index) =>
            item === 'gap' ? (
              <AppText key={`gap-${index}`} style={[styles.pageGap, { color: colors.textMuted }]}>
                …
              </AppText>
            ) : (
              <TouchableOpacity
                key={item}
                onPress={() => onPage(item)}
                style={[
                  styles.pageChip,
                  {
                    borderColor: colors.border,
                    backgroundColor: item === safe ? colors.primary : colors.surface,
                  },
                ]}
              >
                <AppText
                  style={[
                    styles.pageChipText,
                    { color: item === safe ? colors.onPrimary : colors.text },
                  ]}
                >
                  {String(item)}
                </AppText>
              </TouchableOpacity>
            )
          )}
        </ScrollView>
        <TouchableOpacity
          disabled={safe >= totalPages}
          onPress={() => onPage(safe + 1)}
          style={[
            styles.pageChip,
            { borderColor: colors.border },
            safe >= totalPages && styles.pageDisabled,
          ]}
        >
          <AppText style={[styles.pageChipText, { color: colors.text }]}>{'›'}</AppText>
        </TouchableOpacity>
      </View>
    </View>
  );
};

/** Sección con su historial: vacío, tarjetas de la página actual y paginador si hace falta. */
const HistorySection: React.FC<{
  title: string;
  icon: IconName;
  rows: Movement[];
  empty: string;
  loading: boolean;
  page: number;
  onPage: (page: number) => void;
  /** Solo Acceso de pago único no pagina: no crece (un pago por cuenta). */
  paged?: boolean;
  children?: React.ReactNode;
}> = ({ title, icon, rows, empty, loading, page, onPage, paged = true, children }) => {
  const { colors } = useTheme();
  const totalPages = paged ? referralPageCount(rows.length, SECTION_PAGE_SIZE) : 0;
  const safePage = clampReferralPage(page, totalPages);
  const visibleRows = paged ? sliceReferralPage(rows, safePage, SECTION_PAGE_SIZE) : rows;
  return (
    <AppSubsection title={title} defaultOpen icon={icon}>
      {!loading && !rows.length ? (
        <AppText style={[styles.empty, { color: colors.textMuted }]}>{empty}</AppText>
      ) : null}
      {visibleRows.map((item) => (
        <MovementCard key={item.id} item={item} />
      ))}
      {totalPages > 1 ? (
        <SectionPager page={safePage} totalPages={totalPages} onPage={onPage} />
      ) : null}
      {children}
    </AppSubsection>
  );
};

export const MovementHistory: React.FC<{
  walletAddress: string;
  enabled: boolean;
  level?: number;
}> = ({ walletAddress, enabled, level = 1 }) => {
  const { t } = useI18n();
  const { colors } = useTheme();
  const [items, setItems] = useState<Movement[]>([]);
  const [mora, setMora] = useState<MoraSpell[]>([]);
  const [partial, setPartial] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [pages, setPages] = useState<Record<SectionKey, number>>(FIRST_PAGES);

  useEffect(() => {
    if (!enabled || !walletAddress) return;
    let cancelled = false;
    const load = () => {
      setLoading(true);
      setError(false);
      Promise.all([loadMovementHistory(walletAddress), loadMoraHistory(walletAddress, level)])
        .then(([snapshot, moraSnap]) => {
          if (cancelled) return;
          setItems(snapshot.items);
          setMora(moraSnap.items);
          setPartial(snapshot.partial || moraSnap.partial);
          setPages(FIRST_PAGES);
        })
        .catch(() => {
          if (!cancelled) setError(true);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [enabled, walletAddress, level]);

  const sectionPage = (key: SectionKey) => (page: number) => {
    setPages((current) => ({ ...current, [key]: page }));
  };

  const transfers = useMemo(
    () => items.filter((item) => isTransferMovement(item.kind) && movementBelongsToWorld(item)),
    [items]
  );
  const loans = useMemo(
    () => items.filter((item) => isLoanMovement(item.kind) && movementBelongsToWorld(item)),
    [items]
  );
  const bonuses = useMemo(
    () => items.filter((item) => item.kind === 'bonus' && movementBelongsToWorld(item)),
    [items]
  );
  const donations = useMemo(
    () => items.filter((item) => item.kind === 'donation' && movementBelongsToWorld(item)),
    [items]
  );
  const access = useMemo(
    () => items.filter((item) => item.kind === 'access' && movementBelongsToWorld(item)),
    [items]
  );

  return (
    <View>
      {loading ? <ActivityIndicator color={colors.primary} style={styles.spinner} /> : null}
      {error ? (
        <AppText style={[styles.warn, { color: colors.danger }]}>{t('referralLoadError')}</AppText>
      ) : null}
      {partial && (items.length > 0 || mora.length > 0) ? (
        <AppText style={[styles.warn, { color: colors.warnText }]}>{t('historyPartial')}</AppText>
      ) : null}
      <HistorySection
        title={t('historyLoans')}
        icon="bank"
        rows={loans}
        empty={t('historyLoanEmpty')}
        loading={loading}
        page={pages.loans}
        onPage={sectionPage('loans')}
      >
        <AppSubsection title={t('historyMora')} defaultOpen icon="warning">
          {!loading && !mora.length ? (
            <AppText style={[styles.empty, { color: colors.textMuted }]}>
              {t('historyMoraEmpty')}
            </AppText>
          ) : null}
          {mora.map((item) => (
            <MoraCard key={item.id} item={item} />
          ))}
        </AppSubsection>
      </HistorySection>
      <HistorySection
        title={t('historyTransfers')}
        icon="wallet"
        rows={transfers}
        empty={t('historyTransferEmpty')}
        loading={loading}
        page={pages.transfers}
        onPage={sectionPage('transfers')}
      />
      <HistorySection
        title={t('historyBonuses')}
        icon="star"
        rows={bonuses}
        empty={t('historyBonusEmpty')}
        loading={loading}
        page={pages.bonuses}
        onPage={sectionPage('bonuses')}
      />
      <HistorySection
        title={t('historySupport')}
        icon="deposit"
        rows={donations}
        empty={t('historySupportEmpty')}
        loading={loading}
        page={pages.support}
        onPage={sectionPage('support')}
      />
      <HistorySection
        title={t('historyAccess')}
        icon="id"
        rows={access}
        empty={t('historyAccessEmpty')}
        loading={loading}
        page={pages.access}
        onPage={sectionPage('access')}
        paged={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  spinner: {
    marginVertical: 12,
  },
  warn: {
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 8,
  },
  empty: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 4,
    marginBottom: 8,
  },
  card: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  kind: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  amount: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 4,
    marginBottom: 4,
  },
  meta: {
    fontSize: 12,
    lineHeight: 17,
  },
  pager: {
    marginTop: 2,
    marginBottom: 10,
  },
  pageMeta: {
    fontSize: 12,
    marginBottom: 6,
  },
  pagerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pageRow: {
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 2,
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
});
