import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { useI18n } from '../i18n/LanguageContext';
import { useTheme } from '../theme/ThemeContext';
import { buildPhraseQuiz, isPhraseQuizSolved } from '../utils/phraseQuiz';
import { AppText } from './AppText';

interface PhraseQuizProps {
  phrase: string;
  onSolved: () => void;
}

/**
 * Verificación de la frase: pide 4 palabras en el orden en que aparecen,
 * con distractores sacados de la misma frase. Sirve para 12 y 24 palabras.
 */
export function PhraseQuiz({ phrase, onSolved }: PhraseQuizProps) {
  const { t } = useI18n();
  const { colors } = useTheme();
  const quiz = useMemo(() => buildPhraseQuiz(phrase), [phrase]);
  const [chosen, setChosen] = useState<string[]>([]);
  const [wrong, setWrong] = useState(false);
  const [solved, setSolved] = useState(false);

  useEffect(() => {
    setChosen([]);
    setWrong(false);
    setSolved(false);
  }, [phrase]);

  if (!quiz) return null;
  const total = quiz.answers.length;

  const pick = (word: string) => {
    if (solved) return;
    const next = [...chosen, word];
    if (next.length < total) {
      setChosen(next);
      setWrong(false);
      return;
    }
    if (isPhraseQuizSolved(quiz, next)) {
      setChosen(next);
      setSolved(true);
      setWrong(false);
      onSolved();
      return;
    }
    setChosen([]);
    setWrong(true);
  };

  return (
    <View style={styles.stack}>
      <AppText style={[styles.title, { color: colors.text }]}>{t('phraseQuizTitle')}</AppText>
      <AppText style={[styles.lead, { color: colors.textMuted }]}>{t('phraseQuizLead')}</AppText>
      <View style={styles.slots}>
        {quiz.positions.map((position, index) => (
          <View
            key={`${position}-${index}`}
            style={[styles.slot, { borderColor: colors.border, backgroundColor: colors.surface }]}
          >
            <AppText style={[styles.slotLabel, { color: colors.textMuted }]}>
              {t('phraseQuizSlot', { n: String(position) })}
            </AppText>
            <AppText style={[styles.slotWord, { color: colors.text }]}>
              {chosen[index] || '—'}
            </AppText>
          </View>
        ))}
      </View>
      <View style={styles.options}>
        {quiz.options.map((word, index) => (
          <TouchableOpacity
            key={`${word}-${index}`}
            disabled={solved}
            onPress={() => pick(word)}
            style={[styles.option, { borderColor: colors.border, backgroundColor: colors.chip }]}
          >
            <AppText style={{ color: colors.text }}>{word}</AppText>
          </TouchableOpacity>
        ))}
      </View>
      {wrong ? (
        <AppText style={[styles.warn, { color: colors.warnText }]}>{t('phraseQuizWrong')}</AppText>
      ) : null}
      {solved ? (
        <AppText style={[styles.warn, { color: colors.success }]}>{t('phraseQuizDone')}</AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 8 },
  title: { fontSize: 14, fontWeight: '700' },
  lead: { fontSize: 12, lineHeight: 18 },
  slots: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slot: {
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 10,
    minWidth: 84,
  },
  slotLabel: { fontSize: 11 },
  slotWord: { fontSize: 14, fontWeight: '700' },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: { borderWidth: 1, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 12 },
  warn: { fontSize: 12, lineHeight: 18 },
});
