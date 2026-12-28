import React from 'react';
import { View, StyleSheet } from 'react-native';
import { UserBalances } from '../hooks/useWeb3Balances';
import { useI18n } from '../i18n/LanguageContext';
import { useTheme } from '../theme/ThemeContext';
import { TokenLogo } from './icons';
import { AppText } from './AppText';

interface BalanceDisplayProps {
  balances: UserBalances;
  selectedTokenSymbol: string;
}

export const BalanceDisplay: React.FC<BalanceDisplayProps> = ({
  balances,
  selectedTokenSymbol,
}) => {
  const { t } = useI18n();
  const { colors } = useTheme();
  return (
    <View>
      <View style={styles.balanceItem}>
        <View style={styles.valueRow}>
          <TokenLogo symbol={selectedTokenSymbol} size={18} />
          <AppText style={[styles.balanceValue, { color: colors.connect }]}>
            {balances.moneyUnconfirmed ? '—' : balances.tokenBalance} {selectedTokenSymbol}
          </AppText>
        </View>
      </View>
      {balances.moneyUnconfirmed ? (
        <AppText style={[styles.hint, { color: colors.warnText || colors.textMuted }]}>
          {t('rpcMoneyUnconfirmed')}
        </AppText>
      ) : null}
      <AppText style={[styles.hint, { color: colors.textMuted }]}>{t('walletVsPoolHint')}</AppText>
    </View>
  );
};

const styles = StyleSheet.create({
  balanceItem: {
    marginBottom: 8,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  balanceValue: {
    fontSize: 18,
    fontWeight: '600',
  },
  hint: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 4,
  },
});
