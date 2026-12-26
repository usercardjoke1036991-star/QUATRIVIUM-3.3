import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, TouchableOpacity, View } from 'react-native';
import {
  CANJE_LUSD_BUTTONS,
  FAMA_CANJE_POR_LUSD,
  FAMA_PER_LUSD,
  famaNeededForUsdt,
  maxCanjeUsdt,
} from '../constants/fama';
import { useI18n } from '../i18n/LanguageContext';
import { useTheme } from '../theme/ThemeContext';
import { formatUSD, parsePositiveDecimal } from '../utils/formatters';
import { AppText, AppTextInput } from './AppText';
import { AppIcon } from './icons';

interface FameCanjeSectionProps {
  famaVisible: number;
  famaRed?: number;
  famaRacha?: number;
  famaRedCanjeada?: number;
  famaRedDisponible?: number;
  altaPagada?: boolean;
  cobradorListo?: boolean;
  sinBloqueo?: boolean;
  canRedeem: boolean;
  tokenSymbol: string;
  isPaying?: boolean;
  onRedeemRed?: (fama: number) => void;
}

/**
 * Canje de fama. En los contratos actuales solo la fama de red se convierte en LUSD
 * (canjearFamaRed). La fama de donar o aportar es de perfil y la de racha se cobra en Racha.
 */
export function FameCanjeSection({
  famaVisible,
  famaRed = 0,
  famaRacha = 0,
  famaRedCanjeada = 0,
  famaRedDisponible = 0,
  altaPagada = false,
  cobradorListo = false,
  sinBloqueo = false,
  canRedeem,
  tokenSymbol,
  isPaying = false,
  onRedeemRed,
}: FameCanjeSectionProps) {
  const { t } = useI18n();
  const { colors } = useTheme();
  const [amount, setAmount] = useState('1');
  const parsed = parsePositiveDecimal(amount);
  const usdtWanted = parsed ? Math.floor(Number(parsed)) : 0;
  const famaNeed = famaNeededForUsdt(usdtWanted);
  const available = famaRedDisponible;
  const maxUsdt = maxCanjeUsdt(available);
  const conditions = [
    { key: 'alta', label: t('canjeCondAlta'), ok: altaPagada },
    { key: 'nivel1', label: t('canjeCondNivel1'), ok: cobradorListo },
    { key: 'limpio', label: t('canjeCondLimpio'), ok: sinBloqueo },
    { key: 'fama', label: t('canjeCondFama'), ok: available >= FAMA_CANJE_POR_LUSD },
  ];
  const conditionsOk = conditions.every((condition) => condition.ok);
  const ready = Boolean(
    canRedeem && conditionsOk && usdtWanted >= 1 && famaNeed > 0 && famaNeed <= available
  );

  return (
    <View style={styles.stack}>
      <AppText style={[styles.lead, { color: colors.textMuted }]}>{t('canjeLead')}</AppText>
      <AppText style={[styles.meta, { color: colors.textMuted }]}>{t('canjeCondTitle')}</AppText>
      <View style={styles.stack}>
        {conditions.map((condition) => (
          <AppText
            key={condition.key}
            style={[styles.meta, { color: condition.ok ? colors.success : colors.warnText }]}
          >
            {`${condition.ok ? '✓' : '✗'} ${condition.label}`}
          </AppText>
        ))}
      </View>
      {!conditionsOk ? (
        <AppText style={[styles.warn, { color: colors.warnText }]}>{t('canjeCondBlocked')}</AppText>
      ) : null}
      <AppText style={[styles.meta, { color: colors.textMuted }]}>
        {t('canjeHow', {
          fameUsdt: String(FAMA_PER_LUSD),
          rate: String(FAMA_CANJE_POR_LUSD),
        })}
      </AppText>
      <AppText style={[styles.stat, { color: colors.text }]}>
        {t('canjeViaCaja', { points: String(famaVisible) })}
      </AppText>
      <AppText style={[styles.stat, { color: colors.text }]}>
        {t('canjeViaRed', { points: String(famaRed) })}
      </AppText>
      <AppText style={[styles.meta, { color: colors.textMuted }]}>
        {t('canjeViaRacha', { points: String(famaRacha) })}
      </AppText>
      <AppText style={[styles.stat, { color: colors.primary }]}>
        {t('canjeRedAvailable', { points: String(famaRedDisponible) })}
      </AppText>
      <AppText style={[styles.meta, { color: colors.textMuted }]}>
        {t('canjeRedeemed', { points: String(famaRedCanjeada) })}
      </AppText>

      {!canRedeem ? (
        <AppText style={[styles.warn, { color: colors.warnText }]}>{t('canjeLegacy')}</AppText>
      ) : null}

      <View style={styles.row}>
        {CANJE_LUSD_BUTTONS.map((usd) => {
          const need = famaNeededForUsdt(usd);
          const enabled = canRedeem && conditionsOk && !isPaying && need <= available;
          return (
            <TouchableOpacity
              key={usd}
              disabled={!enabled}
              onPress={() => setAmount(String(usd))}
              style={[
                styles.chip,
                {
                  borderColor: colors.border,
                  backgroundColor: usdtWanted === usd ? colors.primary : colors.surface,
                },
              ]}
            >
              <AppText
                style={{
                  color:
                    usdtWanted === usd
                      ? colors.onPrimary
                      : enabled
                        ? colors.text
                        : colors.textMuted,
                }}
              >
                {formatUSD(usd)}
              </AppText>
            </TouchableOpacity>
          );
        })}
      </View>

      <AppText style={[styles.label, { color: colors.primary }]}>
        {t('canjeAmount')} ({tokenSymbol})
      </AppText>
      <AppTextInput
        value={amount}
        onChangeText={setAmount}
        keyboardType="decimal-pad"
        placeholder="1"
        editable={canRedeem && !isPaying}
        style={[styles.input, { borderColor: colors.border, color: colors.text }]}
      />
      {usdtWanted >= 1 && famaNeed > available ? (
        <AppText style={[styles.warn, { color: colors.warnText }]}>
          {t('canjeNeed', { points: String(famaNeed - available) })}
        </AppText>
      ) : usdtWanted >= 1 ? (
        <AppText style={[styles.meta, { color: colors.textMuted }]}>
          {t('canjeUsdtOut', { amount: formatUSD(usdtWanted) })}
        </AppText>
      ) : null}
      {maxUsdt > 0 ? (
        <AppText style={[styles.meta, { color: colors.textMuted }]}>
          {t('canjeButton', { amount: formatUSD(maxUsdt) })}
        </AppText>
      ) : null}

      <TouchableOpacity
        disabled={!ready || isPaying}
        onPress={() => onRedeemRed?.(famaNeed)}
        style={[styles.btn, { backgroundColor: ready ? colors.primary : colors.chip }]}
      >
        {isPaying ? (
          <ActivityIndicator color={colors.onPrimary} size="small" />
        ) : (
          <View style={styles.btnRow}>
            <AppIcon name="pay" size={18} color={ready ? colors.onPrimary : colors.textMuted} />
            <AppText
              style={[styles.btnText, { color: ready ? colors.onPrimary : colors.textMuted }]}
            >
              {t('canjeButton', { amount: formatUSD(Math.max(1, usdtWanted)) })}
            </AppText>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 8 },
  lead: { fontSize: 13, lineHeight: 20 },
  meta: { fontSize: 12, lineHeight: 18 },
  stat: { fontSize: 15, fontWeight: '700' },
  warn: { fontSize: 13, lineHeight: 18 },
  label: { fontSize: 13, fontWeight: '600', marginTop: 4 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  chip: { borderWidth: 1, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 12 },
  btn: { borderRadius: 12, paddingVertical: 12, alignItems: 'center', marginTop: 6 },
  btnRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  btnText: { fontSize: 15, fontWeight: '700' },
});
