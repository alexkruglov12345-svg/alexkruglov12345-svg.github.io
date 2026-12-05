(function createCookieEveryday(globalScope) {
  const units = {
    'мм': ['length', 0.001], 'см': ['length', 0.01], 'м': ['length', 1], 'км': ['length', 1000],
    'мг': ['mass', 0.000001], 'г': ['mass', 0.001], 'кг': ['mass', 1], 'т': ['mass', 1000],
    'мл': ['volume', 0.001], 'л': ['volume', 1],
  };

  function normalize(text) {
    return text.toLocaleLowerCase('ru-RU').replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
  }

  function numberText(value) {
    return String(Number(value.toFixed(10))).replace('.', ',');
  }

  function convert(value, from, to) {
    const source = units[from];
    const target = units[to];
    if (!source || !target || source[0] !== target[0]) return null;
    return value * source[1] / target[1];
  }

  function solve(message, now = new Date()) {
    const text = normalize(message);

    if (/^(?:который час|сколько времени|текущее время)$/u.test(text)) {
      return `Сейчас ${new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' }).format(now)} 🍪`;
    }
    if (/^(?:какая сегодня дата|какое сегодня число|сегодняшняя дата)$/u.test(text)) {
      return `Сегодня ${new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' }).format(now)} 🍪`;
    }

    const temperature = text.match(/^(-?\d+(?:[.,]\d+)?)\s*°?([cfсф])\s+в\s+°?([cfсф])$/u);
    if (temperature) {
      const value = Number(temperature[1].replace(',', '.'));
      const from = temperature[2].replace('с', 'c').replace('ф', 'f');
      const to = temperature[3].replace('с', 'c').replace('ф', 'f');
      const result = from === to ? value : from === 'c' ? value * 9 / 5 + 32 : (value - 32) * 5 / 9;
      return `Ответ: ${numberText(result)} °${to.toUpperCase()} 🍪`;
    }

    const conversion = text.match(/^(-?\d+(?:[.,]\d+)?)\s*(мм|см|м|км|мг|г|кг|т|мл|л)\s+в\s+(мм|см|м|км|мг|г|кг|т|мл|л)$/u);
    if (conversion) {
      const value = Number(conversion[1].replace(',', '.'));
      const result = convert(value, conversion[2], conversion[3]);
      return result === null
        ? 'Эти единицы относятся к разным величинам, поэтому напрямую их перевести нельзя 🍪'
        : `Ответ: ${numberText(result)} ${conversion[3]} 🍪`;
    }

    if (/^(?:помоги|мне нужна помощь|поможешь)$/u.test(text)) {
      return 'Конечно помогу 🍪 Расскажи, с чем именно возникла трудность?';
    }
    if (/^(?:я не понимаю|не понял|не поняла)$/u.test(text)) {
      return 'Ничего страшного 🍪 Напиши тему, и я попробую объяснить проще и на примере.';
    }
    if (/^(?:мне грустно|я грущу|мне плохо)$/u.test(text)) {
      return 'Мне жаль, что тебе сейчас тяжело. Я могу выслушать тебя или помочь немного отвлечься 🍪';
    }
    if (/^(?:я устал|я устала|устал|устала)$/u.test(text)) {
      return 'Тогда стоит немного отдохнуть 🍪 Сделай паузу, попей воды и возвращайся, когда появятся силы.';
    }
    if (/^(?:я рад|я рада|мне весело)$/u.test(text)) {
      return 'Здорово! Я тоже рад нашему разговору 🍪';
    }
    if (/^(?:ты ошибся|это неправильно|неверный ответ)$/u.test(text)) {
      return 'Спасибо, что заметил 🍪 Напиши: «Нет, правильно: …», и я сохраню исправление для последнего вопроса.';
    }
    if (/^(?:молодец|ты молодец|круто получилось)$/u.test(text)) {
      return 'Спасибо! 🍪 Буду стараться становиться полезнее.';
    }
    return null;
  }

  const api = { solve, convert };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  globalScope.CookieEveryday = api;
}(typeof window !== 'undefined' ? window : globalThis));

