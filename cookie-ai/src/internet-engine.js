(function createCookieInternet(globalScope) {
  const endpoint = 'https://ru.wikipedia.org/w/api.php';
  const wikidataEndpoint = 'https://www.wikidata.org/w/api.php';

  function buildUrl(query) {
    const parameters = new URLSearchParams({
      action: 'query',
      generator: 'search',
      gsrsearch: query,
      gsrlimit: '1',
      prop: 'extracts|info',
      exintro: '1',
      explaintext: '1',
      exsentences: '2',
      inprop: 'url',
      redirects: '1',
      format: 'json',
      formatversion: '2',
      origin: '*',
    });
    return `${endpoint}?${parameters.toString()}`;
  }

  function parseResponse(data) {
    const page = data?.query?.pages?.[0];
    if (!page?.title || !page?.extract) return null;
    const extract = page.extract.trim().slice(0, 700);
    return {
      title: page.title,
      extract: extract.length === 700 ? `${extract.replace(/\s+\S*$/, '')}…` : extract,
      url: page.fullurl || `https://ru.wikipedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, '_'))}`,
    };
  }

  async function search(query, fetcher = globalScope.fetch) {
    if (typeof fetcher !== 'function') throw new Error('браузер не поддерживает интернет-запросы');
    const response = await fetcher(buildUrl(query), { method: 'GET', mode: 'cors' });
    if (!response.ok) throw new Error(`интернет-база вернула ошибку ${response.status}`);
    return parseResponse(await response.json());
  }

  function buildWikidataUrl(query) {
    const parameters = new URLSearchParams({
      action: 'wbsearchentities', search: query, language: 'ru', uselang: 'ru',
      limit: '1', format: 'json', origin: '*',
    });
    return `${wikidataEndpoint}?${parameters.toString()}`;
  }

  function parseWikidataResponse(data) {
    const entity = data?.search?.[0];
    if (!entity?.id || !entity?.label) return null;
    return {
      title: entity.label,
      extract: entity.description || 'Краткое описание отсутствует.',
      url: entity.concepturi || `https://www.wikidata.org/wiki/${entity.id}`,
      source: 'Wikidata',
    };
  }

  function contentWords(text) {
    const stopWords = new Set(['что', 'кто', 'где', 'когда', 'как', 'про', 'это', 'такое', 'расскажи', 'найди', 'покажи', 'почему']);
    return text.toLocaleLowerCase('ru-RU').replace(/ё/g, 'е').match(/[a-zа-я0-9]+/giu)?.filter((word) => word.length > 2 && !stopWords.has(word)) || [];
  }

  function isRelevant(query, result) {
    if (!result) return false;
    const queryWords = contentWords(query);
    if (!queryWords.length) return false;
    const resultText = `${result.title} ${result.extract}`.toLocaleLowerCase('ru-RU').replace(/ё/g, 'е');
    return queryWords.some((word) => resultText.includes(word));
  }

  function shouldSearch(query) {
    const text = query.toLocaleLowerCase('ru-RU').replace(/ё/g, 'е').trim();
    if (/^(?:привет|здравствуй|как дела|спасибо|пожалуйста|пока|да|нет|ага|понятно|давай дружить|будем друзьями|ты мой друг|мне грустно|мне весело)/u.test(text)) return false;
    return /(?:кто|что|где|когда|почему|зачем|как|расскажи|найди|объясни|фильм|мультфильм|мультик|игра|книга)/u.test(text)
      || contentWords(text).length >= 2;
  }

  async function searchWikidata(query, fetcher = globalScope.fetch) {
    if (typeof fetcher !== 'function') throw new Error('браузер не поддерживает интернет-запросы');
    const response = await fetcher(buildWikidataUrl(query), { method: 'GET', mode: 'cors' });
    if (!response.ok) throw new Error(`Wikidata вернула ошибку ${response.status}`);
    return parseWikidataResponse(await response.json());
  }

  async function searchMultiple(query, fetcher = globalScope.fetch) {
    const settled = await Promise.allSettled([
      search(query, fetcher),
      searchWikidata(query, fetcher),
    ]);
    const sources = settled
      .filter((result) => result.status === 'fulfilled' && result.value)
      .map((result, index) => ({
        ...result.value,
        source: result.value.source || (index === 0 ? 'Википедия' : 'Wikidata'),
      }))
      .filter((result) => isRelevant(query, result));
    if (!sources.length) {
      const error = settled.find((result) => result.status === 'rejected');
      if (error) throw error.reason;
    }
    return { query, sources };
  }

  const api = {
    buildUrl, parseResponse, search,
    buildWikidataUrl, parseWikidataResponse, searchWikidata, searchMultiple,
    isRelevant, shouldSearch,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  globalScope.CookieInternet = api;
}(typeof window !== 'undefined' ? window : globalThis));

