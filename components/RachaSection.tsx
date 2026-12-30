import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, TouchableOpacity, View } from 'react-native';
import {
  FAMA_POR_DIA_RACHA,
  RACHA_BONO_USDT,
  RACHA_GRACIA_DIAS,
  RACHA_HITOS,
} from '../constants/racha';
import { useI18n } from '../i18n/LanguageContext';
import { useTheme } from '../theme/ThemeContext';
import { formatUSD } from '../utils/formatters';
import { AppText } from './AppText';
import { AppIcon } from './icons';

export interface RachaView {
  dias: number;
  diasMax: number;
  ultimoDia: number;
  famaDias: number;
  hitoCobrado: number;
  siguienteHito: number;
  bonoPendienteUsd: number;
  graciaVigente: boolean;
}

interface RachaSectionProps {
  racha: RachaView;
  canUse: boolean;
  isPaying?: boolean;
  visible?: boolean;
  onClaim: () => void;
}

function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const hms = [hours, minutes, seconds].map((part) => String(part).padStart(2, '0')).join(':');
  return days > 0 ? `${days} d ${hms}` : hms;
}

export function RachaSection({
  racha,
  canUse,
  isPaying = false,
  visible = true,
  onClaim,
}: RachaSectionProps) {
  const { t } = useI18n();
  const { colors } = useTheme();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!visible) return undefined;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [visible]);

  const graceEndMs = racha.ultimoDia > 0 ? (racha.ultimoDia + 3) * 86_400_000 : 0;
  const inGraceNow = racha.graciaVigente && now < graceEndMs;

  return (
    <View style={styles.stack}>
      <AppText style={[styles.meta, { color: colors.textMuted }]}>
        {t('rachaHow', {
          fame: String(FAMA_POR_DIA_RACHA),
          grace: String(RACHA_GRACIA_DIAS),
        })}
      </AppText>
      <AppText style={[styles.stat, { color: colors.success }]}>
        {t('rachaDays', { count: String(racha.dias) })}
      </AppText>
      <AppText style={[styles.meta, { color: colors.textMuted }]}>
        {t('rachaPeak', { count: String(racha.diasMax) })}
      </AppText>
      <AppText style={[styles.meta, { color: colors.textMuted }]}>
        {t('rachaFameDays', { count: String(racha.famaDias) })}
      </AppText>
      <AppText style={[styles.meta, { color: colors.textMuted }]}>{t('rachaDecayNote')}</AppText>
      <AppText style={[styles.meta, { color: colors.textMuted }]}>
        {racha.ultimoDia <= 0
          ? t('rachaNoStreakYet')
          : inGraceNow
            ? t('rachaGraceTimer', { time: formatClock(graceEndMs - now) })
            : t('rachaGraceOutTimer', { time: formatClock(now - graceEndMs) })}
      </AppText>

      {RACHA_HITOS.map((hito, index) => {
        const amount = RACHA_BONO_USDT[index];
        const claimed = racha.hitoCobrado >= hito;
        const isNext = racha.siguienteHito === hito;
        const ready = Boolean(canUse && isNext && racha.dias >= hito && racha.bonoPendienteUsd > 0);
        return (
          <TouchableOpacity
            key={hito}
            disabled={!ready || isPaying}
            onPress={onClaim}
            style={[
              styles.btn,
              {
                backgroundColor: ready ? colors.primary : colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            {isPaying && ready ? (
              <ActivityIndicator color={colors.onPrimary} />
            ) : (
              <View style={styles.btnRow}>
                <AppIcon
                  name="star"
                  size={16}
                  color={ready ? colors.onPrimary : colors.textMuted}
                />
                <AppText style={{ color: ready ? colors.onPrimary : colors.textMuted }}>
                  {claimed
                    ? t('rachaDayClaimed', { days: String(hito), amount: formatUSD(amount) })
                    : t('rachaClaimDay', { days: String(hito), amount: formatUSD(amount) })}
                </AppText>
              </View>
            )}
          </TouchableOpacity>
        );
      })}

      {!canUse ? (
        <AppText style={[styles.warn, { color: colors.warnText }]}>{t('rachaLegacy')}</AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 8 },
  meta: { fontSize: 13, lineHeight: 18 },
  stat: { fontSize: 22, fontWeight: '700' },
  warn: { fontSize: 13, lineHeight: 18 },
  btn: {
    marginTop: 4,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  btnRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
