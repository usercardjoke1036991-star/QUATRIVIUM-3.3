const { expect } = require('chai');
const fs = require('fs');
const path = require('path');

const read = (...parts) => fs.readFileSync(path.join(__dirname, '..', ...parts), 'utf8');

describe('Tope de tasa, condiciones de canje y frase en desorden', function () {
  it('la app pide el préstamo con la tasa que mostró en pantalla', function () {
    const service = read('services', 'quatriviumCreditService.ts');
    expect(service).to.include('requestLoanWithCap');
    expect(service).to.include('tasaMaximaBP');
    const config = read('constants', 'contractConfig.ts');
    expect(config).to.include('function requestLoanWithCap(');
    expect(config).to.include('error RateExceeded()');
    const txs = read('hooks', 'useWeb3Transactions.ts');
    expect(txs).to.include('tasaMaximaBP');
    const home = read('hooks', 'useHomeHandlers.ts');
    expect(home).to.include('Math.max(tier.interestBps, userInfo.curveRateBps || 0)');
    expect(home).to.include("method: 'requestLoanWithCap'");
    const errors = read('utils', 'txErrors.ts');
    expect(errors).to.include("['RateExceeded', 'errRateChanged']");
    const es = JSON.parse(read('i18n', 'locales', 'es.json'));
    expect(es.errRateChanged).to.match(/tasa de inter/i);
  });

  it('el canje muestra las cuatro condiciones y apaga el botón si falta una', function () {
    const section = read('components', 'FameCanjeSection.tsx');
    for (const key of [
      'canjeCondTitle',
      'canjeCondAlta',
      'canjeCondNivel1',
      'canjeCondLimpio',
      'canjeCondFama',
      'canjeCondBlocked',
    ]) {
      expect(section, `falta la clave ${key} en FameCanjeSection`).to.include(key);
    }
    expect(section).to.include('conditions.every');
    expect(section).to.not.include('canjeNoLevelLock');
    expect(section).to.include('conditionsOk');
    const config = read('constants', 'contractConfig.ts');
    expect(config).to.include('function isCommissionReady(');
    const service = read('services', 'quatriviumCreditService.ts');
    expect(service).to.include('cobradorListo: async');
    const balances = read('hooks', 'useWeb3Balances.ts');
    expect(balances).to.include('cobradorListo: listo');
    const home = read('app', 'index.tsx');
    expect(home).to.include('cobradorListo={Boolean(userInfo.cobradorListo)}');
    const es = JSON.parse(read('i18n', 'locales', 'es.json'));
    expect(es.canjeCondAlta).to.match(/alta pagada/i);
    expect(es.canjeCondNivel1).to.match(/registro en la red/i);
  });

  it('la frase se pide en desorden y sirve para 12 y 24 palabras', function () {
    require('./loadTsApp.cjs');
    const { buildPhraseQuiz, isPhraseQuizSolved, splitPhrase } = require('../utils/phraseQuiz.ts');
    const doce =
      'abandon ability able about above absent absorb abstract absurd abuse access accident';
    const quiz = buildPhraseQuiz(doce, () => 0.42);
    expect(quiz).to.not.equal(null);
    expect(quiz.positions).to.have.length(4);
    expect(quiz.answers).to.have.length(4);
    expect(quiz.options.length).to.be.at.least(4);
    const words = splitPhrase(doce);
    quiz.positions.forEach((pos, i) => {
      expect(quiz.answers[i]).to.equal(words[pos - 1]);
    });
    expect(isPhraseQuizSolved(quiz, quiz.answers)).to.equal(true);
    expect(isPhraseQuizSolved(quiz, [...quiz.answers].reverse())).to.equal(false);
    expect(isPhraseQuizSolved(quiz, quiz.answers.slice(1))).to.equal(false);

    const veinticuatro = Array.from({ length: 24 }, (_, i) => `w${i}`).join(' ');
    const q24 = buildPhraseQuiz(veinticuatro, () => 0.1);
    expect(q24.positions).to.have.length(4);
    expect(buildPhraseQuiz('una dos tres')).to.equal(null);

    const component = read('components', 'PhraseQuiz.tsx');
    expect(component).to.include('phraseQuizTitle');
    expect(component).to.include('onSolved');
    const gate = read('components', 'AppLockGate.tsx');
    expect(gate).to.include('<PhraseQuiz');
    const security = read('components', 'SecuritySettings.tsx');
    expect(security).to.include('<PhraseQuiz');
  });
});
