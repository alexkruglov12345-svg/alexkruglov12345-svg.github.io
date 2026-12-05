(function createCookieQuiz(globalScope) {
  const banks = {
    math: [
      ['Сколько будет 7 + 5?', ['12']], ['Сколько будет 24 : 6?', ['4']],
      ['Чему равен квадрат числа 6?', ['36']], ['Сколько составляет 25% от 200?', ['50']],
      ['Реши: x + 3 = 7', ['4', 'x=4', 'x = 4']],
    ],
    russian: [
      ['На какие вопросы отвечает именительный падеж?', ['кто что', 'кто? что?']],
      ['Как пишется: жы или жи?', ['жи']], ['Какая часть речи отвечает на вопрос «что делать?»', ['глагол']],
      ['Сколько падежей в русском языке?', ['6', 'шесть']], ['Нужна ли запятая в «Я знаю что ты придёшь»?', ['да']],
    ],
    biology: [
      ['Основная единица живого организма?', ['клетка']], ['Где хранится наследственная информация?', ['днк', 'в днк']],
      ['Как называется процесс создания органических веществ с помощью света?', ['фотосинтез']],
      ['Какой орган перекачивает кровь?', ['сердце']], ['Что изучает генетика?', ['наследственность', 'наследственность и изменчивость']],
    ],
    history: [
      ['В каком году произошло Крещение Руси?', ['988']], ['Когда началась Первая мировая война?', ['1914']],
      ['В какие годы шла Вторая мировая война?', ['1939 1945', '1939-1945']],
      ['Кто провёл масштабные реформы в России в начале XVIII века?', ['петр i', 'петр первый', 'пётр i']],
      ['Как называется наука о развитии исторического знания?', ['историография']],
    ],
    mixed: [],
  };
  banks.mixed = [banks.math[0], banks.russian[1], banks.biology[0], banks.history[0], banks.math[3]];

  const topicAliases = {
    математика: 'math', русский: 'russian', биология: 'biology', история: 'history',
    смешанная: 'mixed', смешанный: 'mixed', math: 'math', russian: 'russian',
  };

  function normalize(text) {
    return text.toLocaleLowerCase('ru-RU').replace(/ё/g, 'е').replace(/[^a-zа-я0-9]+/giu, ' ').trim();
  }

  function start(topic = 'mixed') {
    const key = topicAliases[normalize(topic)] || topicAliases[topic] || 'mixed';
    const questions = (banks[key] || banks.mixed).map(([question, answers]) => ({ question, answers }));
    return { topic: key, questions, index: 0, score: 0, active: true };
  }

  function prompt(session) {
    if (!session?.active) return 'Викторина не запущена.';
    return `Вопрос ${session.index + 1}/${session.questions.length}: ${session.questions[session.index].question}`;
  }

  function answer(session, userAnswer) {
    if (!session?.active) return { text: 'Викторина не запущена.', finished: true };
    const current = session.questions[session.index];
    const normalized = normalize(userAnswer);
    const skipped = /^(?:не знаю|незнаю|не уверен|не уверена|пропустить|пропусти|пас)$/u.test(normalized);
    const correct = current.answers.some((answerValue) => normalize(answerValue) === normalized);
    if (correct) session.score += 1;
    session.index += 1;
    if (session.index >= session.questions.length) {
      session.active = false;
      const reaction = skipped
        ? `Ничего страшного 🍪 Правильный ответ: ${current.answers[0]}.`
        : correct ? 'Верно!' : `Неверно. Правильный ответ: ${current.answers[0]}.`;
      return {
        text: `${reaction} Итог: ${session.score}/${session.questions.length} 🍪`,
        finished: true,
      };
    }
    const reaction = skipped
      ? `Ничего страшного 🍪 Правильный ответ: ${current.answers[0]}.`
      : correct ? 'Верно!' : `Неверно. Правильный ответ: ${current.answers[0]}.`;
    return {
      text: `${reaction}\n${prompt(session)}`,
      finished: false,
    };
  }

  const api = { start, prompt, answer, banks };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  globalScope.CookieQuiz = api;
}(typeof window !== 'undefined' ? window : globalThis));

