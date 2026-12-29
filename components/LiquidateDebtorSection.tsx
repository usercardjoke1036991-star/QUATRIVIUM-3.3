import { isAddress } from 'ethers';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useI18n } from '../i18n/LanguageContext';
import { useTheme } from '../theme/ThemeContext';
import { AppText, AppTextInput } from './AppText';
import { AppIcon } from './icons';

interface LiquidateDebtorSectionProps {
  tokenSymbol: string;
  tokenAddress?: string;
  isLoading?: boolean;
  onLiquidar?: (debtorAddress: string, tokenAddress: string) => void;
}

/**
 * Puerta abierta a la liquidación de un préstamo vencido (`liquidate`). El contrato la permite
 * a cualquier billetera pasada la gracia de 30 días y paga el 5 % de lo cubierto por el seguro.
 */
export const LiquidateDebtorSection: React.FC<LiquidateDebtorSectionProps> = ({
  tokenSymbol,
  tokenAddress = '',
  isLoading = false,
  onLiquidar,
}) => {
  const { t } = useI18n();
  const { colors } = useTheme();
  const [debtor, setDebtor] = useState('');

  if (!onLiquidar || !tokenAddress) return null;

  const submit = () => {
    const addr = debtor.trim();
    if (!isAddress(addr)) {
      Alert.alert(t('admin'), t('adminInvalidAddress'));
      return;
    }
    Alert.alert(t('liquidarTitle'), t('liquidarConfirm'), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('ready'),
        style: 'destructive',
        onPress: () => {
          onLiquidar(addr, tokenAddress);
          setDebtor('');
        },
      },
    ]);
  };

  return (
    <View style={styles.wrap}>
      <AppText style={[styles.meta, { color: colors.textMuted }]}>{t('liquidarLead')}</AppText>
      <AppTextInput
        value={debtor}
        onChangeText={setDebtor}
        autoCapitalize="none"
        autoCorrect={false}
        placeholder={t('liquidarAddressPlaceholder')}
        placeholderTextColor={colors.textMuted}
        style={[
          styles.input,
          { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface },
        ]}
      />
      <TouchableOpacity
        disabled={isLoading}
        onPress={submit}
        style={[styles.button, { backgroundColor: '#B42318' }]}
        accessibilityRole="button"
        accessibilityLabel={t('liquidarBtn')}
      >
        {isLoading ? (
          <ActivityIndicator color="#fff" size="small" />
        ) : (
          <View style={styles.btnRow}>
            <AppIcon name="warning" size={16} color="#fff" />
            <AppText style={[styles.buttonText, { color: '#fff' }]}>
              {t('liquidarBtn')} ({tokenSymbol})
            </AppText>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    gap: 8,
  },
  meta: {
    fontSize: 12,
    lineHeight: 17,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  button: {
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
