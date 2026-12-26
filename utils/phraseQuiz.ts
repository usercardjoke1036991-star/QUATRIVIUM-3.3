/** Verificación de la frase: se piden 4 palabras en orden, mezcladas con distractores. */
export interface PhraseQuiz {
  /** Posiciones originales (1-based) de las palabras pedidas, en orden ascendente. */
  positions: number[];
  /** Palabra correcta de cada posición pedida. */
  answers: string[];
  /** Opciones barajadas: las respuestas más distractores sacados de la misma frase. */
  options: string[];
}

function barajar<T>(list: readonly T[], rand: () => number): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const a = copy[i];
    copy[i] = copy[j];
    copy[j] = a;
  }
  return copy;
}

export function splitPhrase(phrase: string): string[] {
  return String(phrase || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

export function buildPhraseQuiz(
  phrase: string,
  rand: () => number = Math.random,
  picks = 4
): PhraseQuiz | null {
  const words = splitPhrase(phrase);
  if (words.length < picks + 1) return null;
  const indexes = barajar(
    words.map((_, i) => i),
    rand
  )
    .slice(0, picks)
    .sort((a, b) => a - b);
  const answers = indexes.map((i) => words[i]);
  const otros = words.filter((word, i) => !indexes.includes(i) && !answers.includes(word));
  const distractores = barajar(Array.from(new Set(otros)), rand).slice(0, picks);
  return {
    positions: indexes.map((i) => i + 1),
    answers,
    options: barajar([...answers, ...distractores], rand),
  };
}

export function isPhraseQuizSolved(quiz: PhraseQuiz, chosen: readonly string[]): boolean {
  if (chosen.length !== quiz.answers.length) return false;
  return quiz.answers.every((word, i) => chosen[i] === word);
}
