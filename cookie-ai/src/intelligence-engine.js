(function createCookieIntelligence(globalScope) {
  const typoMap = new Map([
    ['мтаматика', 'математика'], ['матиматика', 'математика'], ['матемотика', 'математика'],
    ['руский', 'русский'], ['русскийй', 'русский'], ['падежы', 'падежи'], ['падижи', 'падежи'],
    ['беология', 'биология'], ['биалогия', 'биология'], ['исторея', 'история'],
    ['физека', 'физика'], ['химея', 'химия'], ['геогрофия', 'география'],
    ['инфарматика', 'информатика'], ['литературра', 'литература'],
    ['деленье', 'деление'], ['умнажение', 'умножение'], ['уровнение', 'уравнение'],
    ['мультфилм', 'мультфильм'], ['мултик', 'мультик'], ['компютер', 'компьютер'],
    ['прозводная', 'производная'], ['интегралл', 'интеграл'], ['сталеца', 'столица'],
    ['незнаю', 'не знаю'], ['неадо', 'не надо'], ['фиьмы', 'фильмы'],
    ['комьпютер', 'компьютер'], ['загрущзи', 'загрузи'], ['обьясни', 'объясни'],
    ['всмысле', 'в смысле'], ['матешу', 'математику'], ['уневера', 'универа'],
  ]);

  const knownWords = [
    'математика', 'математику', 'деление', 'умножение', 'уравнение', 'производная', 'интеграл',
    'русский', 'падежи', 'биология', 'история', 'физика', 'химия', 'география',
    'информатика', 'литература', 'английский', 'компьютер', 'фильмы', 'мультфильм',
    'мультик', 'викторина', 'объясни', 'подробнее', 'правильно', 'интернет', 'память',
    'загрузи', 'дружить', 'помоги', 'переведи', 'столица', 'посчитай', 'проверь',
  ];

  function editDistance(left, right) {
    const previous = Array.from({ length: right.length + 1 }, (_, index) => index);
    for (let row = 1; row <= left.length; row += 1) {
      const current = [row];
      for (let column = 1; column <= right.length; column += 1) {
        current[column] = Math.min(
          current[column - 1] + 1,
          previous[column] + 1,
          previous[column - 1] + (left[row - 1] === right[column - 1] ? 0 : 1),
        );
      }
      for (let index = 0; index < current.length; index += 1) previous[index] = current[index];
    }
    return previous[right.length];
  }

  function correctKnownWord(word) {
    const lower = word.toLocaleLowerCase('ru-RU').replace(/ё/g, 'е');
    if (lower.length < 5 || knownWords.includes(lower)) return word;
    const candidates = knownWords.filter((known) => known[0] === lower[0] && Math.abs(known.length - lower.length) <= 1 && editDistance(lower, known) === 1);
    if (candidates.length !== 1) return word;
    const corrected = candidates[0];
    return word[0] === word[0].toLocaleUpperCase('ru-RU')
      ? corrected[0].toLocaleUpperCase('ru-RU') + corrected.slice(1)
      : corrected;
  }

  const graph = {
    'земля': { label: 'Земля', isA: 'планета', partOf: 'солнечная система', related: ['Солнце', 'Луна'] },
    'солнце': { label: 'Солнце', isA: 'звезда', partOf: 'солнечная система', related: ['Земля', 'планеты'] },
    'луна': { label: 'Луна', isA: 'естественный спутник', partOf: 'солнечная система', related: ['Земля'] },
    'планета': { label: 'планета', isA: 'небесное тело', related: ['звезда', 'спутник', 'орбита'] },
    'звезда': { label: 'звезда', isA: 'небесное тело', related: ['планета', 'галактика'] },
    'солнечная система': { label: 'Солнечная система', isA: 'планетная система', partOf: 'млечный путь', related: ['Солнце', 'планеты'] },
    'млечный путь': { label: 'Млечный Путь', isA: 'галактика', related: ['Солнечная система'] },
    'клетка': { label: 'клетка', isA: 'структурная единица живого организма', partOf: 'организм', related: ['ДНК', 'ткань'] },
    'днк': { label: 'ДНК', isA: 'нуклеиновая кислота', partOf: 'клетка', related: ['ген', 'наследственность'] },
    'ген': { label: 'ген', isA: 'участок ДНК', related: ['наследственность', 'белок'] },
    'сердце': { label: 'сердце', isA: 'орган', partOf: 'кровеносная система', related: ['кровь', 'сосуды'] },
    'нейрон': { label: 'нейрон', isA: 'нервная клетка', partOf: 'нервная система', related: ['мозг', 'синапс'] },
    'вода': { label: 'вода', isA: 'химическое вещество', consistsOf: 'водорода и кислорода', related: ['круговорот воды', 'жизнь'] },
    'атом': { label: 'атом', isA: 'частица химического элемента', consistsOf: 'ядра и электронной оболочки', related: ['молекула', 'элемент'] },
    'фильм': { label: 'фильм', isA: 'аудиовизуальное произведение', related: ['кино', 'режиссёр', 'сценарий'] },
    'мультфильм': { label: 'мультфильм', isA: 'анимационное произведение', related: ['анимация', 'персонаж', 'сюжет'] },
    'компьютерная игра': { label: 'компьютерная игра', isA: 'интерактивное произведение', related: ['геймплей', 'жанр', 'разработчик'] },
  };

  function normalize(text) {
    return text.toLocaleLowerCase('ru-RU').replace(/ё/g, 'е').replace(/[?!.,:;]+$/g, '').replace(/\s+/g, ' ').trim();
  }

  function correctQuery(message) {
    if (/^(?:\/learn|исправь|проверь текст|придумай|напиши историю)/iu.test(message.trim())) return message;
    let result = message;
    for (const [wrong, right] of typoMap) {
      const pattern = new RegExp(`(^|[^а-яё])${wrong}(?=$|[^а-яё])`, 'giu');
      result = result.replace(pattern, (match, before) => `${before}${right}`);
    }
    result = result.replace(/[а-яё]+/giu, (word) => correctKnownWord(word));
    return result;
  }

  function findConcept(fragment) {
    const text = normalize(fragment);
    return Object.entries(graph)
      .sort((left, right) => right[0].length - left[0].length)
      .find(([key]) => text.includes(key));
  }

  function isKindOf(childKey, parentText, visited = new Set()) {
    if (visited.has(childKey)) return false;
    visited.add(childKey);
    const node = graph[childKey];
    if (!node?.isA) return false;
    const parent = normalize(parentText);
    if (normalize(node.isA) === parent || normalize(node.isA).includes(parent)) return true;
    const next = Object.keys(graph).find((key) => normalize(node.isA).includes(key));
    return next ? isKindOf(next, parent, visited) : false;
  }

  function answerRelation(message) {
    const text = normalize(message);
    let match = text.match(/^(?:к чему относится|чем является)\s+(.+)$/u);
    if (match) {
      const concept = findConcept(match[1]);
      return concept ? `${concept[1].label} — это ${concept[1].isA} 🍪` : null;
    }

    match = text.match(/^(?:частью чего является|куда входит)\s+(.+)$/u);
    if (match) {
      const concept = findConcept(match[1]);
      if (!concept) return null;
      return concept[1].partOf
        ? `${concept[1].label} входит в состав: ${concept[1].partOf} 🍪`
        : `Я пока не сохранил, частью чего является ${concept[1].label} 🍪`;
    }

    match = text.match(/^(?:из чего состоит)\s+(.+)$/u);
    if (match) {
      const concept = findConcept(match[1]);
      if (!concept) return null;
      return concept[1].consistsOf
        ? `${concept[1].label} состоит из ${concept[1].consistsOf} 🍪`
        : `У меня пока нет точной схемы состава для понятия «${concept[1].label}» 🍪`;
    }

    match = text.match(/^(?:с чем связано|что связано с)\s+(.+)$/u);
    if (match) {
      const concept = findConcept(match[1]);
      return concept?.[1].related?.length
        ? `${concept[1].label} связано с понятиями: ${concept[1].related.join(', ')} 🍪`
        : null;
    }

    match = text.match(/^(.+?)\s+это\s+(.+)$/u);
    if (match) {
      const child = findConcept(match[1]);
      if (!child) return null;
      const yes = isKindOf(child[0], match[2]);
      return yes
        ? `Да. ${child[1].label} относится к понятию «${match[2]}» 🍪`
        : `По моей базе — нет. ${child[1].label} — это ${child[1].isA} 🍪`;
    }
    return null;
  }

  function clarificationFor(message, hasContext) {
    const text = normalize(message);
    if (/^(?:объясни|расскажи|помоги|покажи)$/u.test(text)) {
      return 'Конечно 🍪 Только уточни, что именно нужно объяснить или показать?';
    }
    if (/^(?:что это|кто это|про него|про нее|расскажи про это)$/u.test(text) && !hasContext) {
      return 'Уточни, пожалуйста, о каком предмете, человеке или произведении идёт речь 🍪';
    }
    if (text.length < 2) return 'Напиши вопрос чуть подробнее, пожалуйста 🍪';
    return null;
  }

  function reason(message) {
    const text = normalize(message).replace(/,/g, '.');
    let match = text.match(/^что\s+(больше|меньше)\s*[:—-]?\s*(-?\d+(?:\.\d+)?)\s+(?:или|и)\s+(-?\d+(?:\.\d+)?)$/u);
    if (match) {
      const left = Number(match[2]);
      const right = Number(match[3]);
      if (left === right) return `Числа равны: ${left} = ${right} 🍪`;
      const result = match[1] === 'больше' ? Math.max(left, right) : Math.min(left, right);
      return `Ответ: ${result} 🍪`;
    }

    match = text.match(/^(?:истина ли|верно ли)\s*,?\s*что\s+(-?\d+(?:\.\d+)?)\s*(>|<|>=|<=|=)\s*(-?\d+(?:\.\d+)?)$/u);
    if (match) {
      const left = Number(match[1]);
      const right = Number(match[3]);
      const checks = {
        '>': left > right, '<': left < right, '>=': left >= right,
        '<=': left <= right, '=': left === right,
      };
      return checks[match[2]] ? 'Да, это верное утверждение 🍪' : 'Нет, это утверждение неверно 🍪';
    }
    return null;
  }

  const api = { correctQuery, answerRelation, clarificationFor, reason, editDistance, graph };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  globalScope.CookieIntelligence = api;
}(typeof window !== 'undefined' ? window : globalThis));

