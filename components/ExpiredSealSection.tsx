import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { useI18n } from '../i18n/LanguageContext';
import { useTheme } from '../theme/ThemeContext';
import { AppText } from './AppText';

interface ExpiredSealSectionProps {
  isLoading?: boolean;
  onLiberar?: () => void;
}

/** Limpieza del sello de primera vencido: el contrato la permite a cualquiera. */
export const ExpiredSealSection: React.FC<ExpiredSealSectionProps> = ({
  isLoading = false,
  onLiberar,
}) => {
  const { t } = useI18n();
  const { colors } = useTheme();
  if (!onLiberar) return null;
  return (
    <View style={[styles.box, { borderColor: colors.border, backgroundColor: colors.surface }]}>
      <AppText style={[styles.note, { color: colors.textMuted }]}>{t('selloVencidoNote')}</AppText>
      <TouchableOpacity
        disabled={isLoading}
        onPress={onLiberar}
        style={[styles.btn, { backgroundColor: colors.chip }]}
        accessibilityRole="button"
        accessibilityLabel={t('selloLiberarBtn')}
      >
        <AppText style={[styles.btnText, { color: colors.text }]}>{t('selloLiberarBtn')}</AppText>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  box: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 8,
    marginBottom: 12,
  },
  note: {
    fontSize: 12,
    lineHeight: 17,
  },
  btn: {
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  btnText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
