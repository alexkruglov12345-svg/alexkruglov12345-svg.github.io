(function createCookieSearch(globalScope) {
  function normalize(text) {
    return text.toLocaleLowerCase('ru-RU').replace(/ё/g, 'е').replace(/[^a-zа-я0-9\s-]/giu, ' ').replace(/\s+/g, ' ').trim();
  }

  function tokens(text) {
    return new Set(normalize(text).split(' ').filter((word) => word.length > 2));
  }

  function collectRecords() {
    const records = [];
    const add = (title, text, source) => records.push({ title, text, source });

    for (const lesson of globalScope.CookieMath?.topicLessons || []) {
      add(lesson.keys[0], lesson.answer, 'математика');
    }
    for (const lesson of globalScope.CookieRussian?.lessons || []) {
      add(lesson[0], `${lesson[1]} ${lesson[2]}`, 'русский язык');
    }
    for (const lesson of globalScope.CookieKnowledge?.lessons || []) {
      add(lesson.keys[0], `${lesson.short} ${lesson.detail}`, lesson.subject);
    }
    for (const lesson of globalScope.CookieSkills?.lessons || []) {
      add(lesson[1][0], `${lesson[2]} ${lesson[3]}`, lesson[0]);
    }
    for (const game of globalScope.CookieGames?.games || []) {
      add(game[0], `${game[2]}. ${game[3]}`, 'игры');
    }
    for (const media of globalScope.CookieMedia?.titles || []) {
      add(media[0], media[3], media[2] === 'film' ? 'фильмы' : 'анимация');
    }
    for (const node of Object.values(globalScope.CookieIntelligence?.graph || {})) {
      add(node.label, `${node.label} — ${node.isA}. ${(node.related || []).join(' ')}`, 'граф знаний');
    }
    try {
      const documents = JSON.parse(globalScope.localStorage?.getItem('cookie-ai-documents') || '[]');
      for (const document of documents) {
        const content = String(document.content || '');
        for (let position = 0; position < content.length; position += 900) {
          add(document.name, content.slice(position, position + 900), `файл: ${document.name}`);
        }
      }
    } catch {
      // В среде без localStorage локальные документы просто не индексируются.
    }
    return records;
  }

  function search(query, limit = 3) {
    const queryText = normalize(query);
    const queryTokens = tokens(queryText);
    if (!queryText) return [];

    return collectRecords()
      .map((record) => {
        const title = normalize(record.title);
        const recordTokens = tokens(`${record.title} ${record.text}`);
        const overlap = [...queryTokens].filter((word) => recordTokens.has(word)).length;
        const exactBonus = title.includes(queryText) || queryText.includes(title) ? 4 : 0;
        return { ...record, score: overlap + exactBonus };
      })
      .filter((record) => record.score > 0)
      .sort((left, right) => right.score - left.score || left.title.localeCompare(right.title, 'ru'))
      .slice(0, limit);
  }

  function format(query) {
    const results = search(query);
    if (!results.length) return 'В локальной базе ничего близкого не нашлось 🍪 Попробуй другое ключевое слово.';
    return `Нашёл в локальной базе:\n${results.map((item) => `• ${item.title} (${item.source}): ${item.text}`).join('\n')}`;
  }

  function searchDocuments(query, limit = 3) {
    return search(query, 20)
      .filter((record) => record.source.startsWith('файл:'))
      .slice(0, limit);
  }

  function formatDocuments(query) {
    const results = searchDocuments(query);
    if (!results.length) return 'В импортированных файлах ничего подходящего не нашлось 🍪';
    return `Нашёл в файлах:\n${results.map((item) => `• ${item.title}: ${item.text}`).join('\n')}`;
  }

  const api = { search, format, searchDocuments, formatDocuments, collectRecords };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  globalScope.CookieSearch = api;
}(typeof window !== 'undefined' ? window : globalThis));

