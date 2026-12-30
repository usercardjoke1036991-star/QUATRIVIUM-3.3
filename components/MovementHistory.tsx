import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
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
import { AppSubsection } from './AppSection';
import { AppText } from './AppText';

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
      <AppSubsection title={t('historyLoans')} defaultOpen icon="bank">
        {!loading && !loans.length ? (
          <AppText style={[styles.empty, { color: colors.textMuted }]}>
            {t('historyLoanEmpty')}
          </AppText>
        ) : null}
        {loans.map((item) => (
          <MovementCard key={item.id} item={item} />
        ))}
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
      </AppSubsection>
      <AppSubsection title={t('historyTransfers')} defaultOpen icon="wallet">
        {!loading && !transfers.length ? (
          <AppText style={[styles.empty, { color: colors.textMuted }]}>
            {t('historyTransferEmpty')}
          </AppText>
        ) : null}
        {transfers.map((item) => (
          <MovementCard key={item.id} item={item} />
        ))}
      </AppSubsection>
      <AppSubsection title={t('historyBonuses')} defaultOpen icon="star">
        {!loading && !bonuses.length ? (
          <AppText style={[styles.empty, { color: colors.textMuted }]}>
            {t('historyBonusEmpty')}
          </AppText>
        ) : null}
        {bonuses.map((item) => (
          <MovementCard key={item.id} item={item} />
        ))}
      </AppSubsection>
      <AppSubsection title={t('historySupport')} defaultOpen icon="deposit">
        {!loading && !donations.length ? (
          <AppText style={[styles.empty, { color: colors.textMuted }]}>
            {t('historySupportEmpty')}
          </AppText>
        ) : null}
        {donations.map((item) => (
          <MovementCard key={item.id} item={item} />
        ))}
      </AppSubsection>
      <AppSubsection title={t('historyAccess')} defaultOpen icon="id">
        {!loading && !access.length ? (
          <AppText style={[styles.empty, { color: colors.textMuted }]}>
            {t('historyAccessEmpty')}
          </AppText>
        ) : null}
        {access.map((item) => (
          <MovementCard key={item.id} item={item} />
        ))}
      </AppSubsection>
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
});
