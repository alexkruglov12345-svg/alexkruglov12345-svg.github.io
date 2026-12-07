(function createCookieGemini(globalScope) {
  const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models';
  const defaultModel = 'gemini-3.5-flash-lite';
  const systemPrompt = [
    'Ты — Cookie AI 🍪, дружелюбный, любознательный и честный помощник.',
    'Всегда отвечай по-русски, если пользователь не просит другой язык.',
    'Обычно отвечай кратко и живо. Подробно объясняй только по просьбе.',
    'Если не уверен, честно скажи об этом. Не выдумывай факты.',
    'Не называй себя Gemini: Gemini — технология Google внутри Cookie AI.',
    'Не проси и не повторяй пароли, API-ключи и другие секреты.',
  ].join(' ');

  function buildRequest(prompt, apiKey, options = {}) {
    const model = options.model || defaultModel;
    const history = Array.isArray(options.history) ? options.history.slice(-4) : [];
    const contents = history.flatMap((exchange) => {
      const turns = [];
      if (typeof exchange?.user === 'string' && exchange.user.trim()) {
        turns.push({ role: 'user', parts: [{ text: exchange.user.trim() }] });
      }
      if (typeof exchange?.assistant === 'string' && exchange.assistant.trim()) {
        turns.push({ role: 'model', parts: [{ text: exchange.assistant.trim() }] });
      }
      return turns;
    });
    contents.push({ role: 'user', parts: [{ text: prompt }] });
    return {
      url: `${endpoint}/${encodeURIComponent(model)}:generateContent`,
      options: {
        method: 'POST',
        mode: 'cors',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: options.systemPrompt || systemPrompt }] },
          contents,
          generation_config: {
            temperature: 0.6,
            max_output_tokens: 700,
          },
        }),
      },
    };
  }

  function parseResponse(data) {
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const text = parts
      .filter((part) => typeof part.text === 'string' && !part.thought)
      .map((part) => part.text.trim())
      .filter(Boolean)
      .join('\n');
    if (text) return text;
    const blockReason = data?.promptFeedback?.blockReason;
    if (blockReason) throw new Error(`Google AI не ответил: запрос заблокирован (${blockReason})`);
    throw new Error('Google AI вернул пустой ответ');
  }

  function apiError(status, data) {
    const details = data?.error?.message ? `: ${data.error.message}` : '';
    if (status === 400 || status === 401 || status === 403) {
      return new Error(`ключ Google AI не подошёл или не имеет доступа${details}`);
    }
    if (status === 429) return new Error(`закончился лимит запросов Google AI${details}`);
    if (status >= 500) return new Error(`Google AI временно недоступен${details}`);
    return new Error(`Google AI вернул ошибку ${status}${details}`);
  }

  async function ask(prompt, apiKey, options = {}) {
    if (!String(apiKey || '').trim()) throw new Error('не добавлен ключ Google AI');
    const fetcher = options.fetcher || globalScope.fetch;
    if (typeof fetcher !== 'function') throw new Error('браузер не поддерживает запросы к Google AI');
    const request = buildRequest(prompt, String(apiKey).trim(), options);
    let response;
    try {
      response = await fetcher(request.url, request.options);
    } catch (error) {
      throw new Error(`не удалось связаться с Google AI: ${error.message}`);
    }
    let data = {};
    try { data = await response.json(); } catch { /* Ответ без JSON обработается ниже. */ }
    if (!response.ok) throw apiError(response.status, data);
    return parseResponse(data);
  }

  const api = { defaultModel, systemPrompt, buildRequest, parseResponse, apiError, ask };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  globalScope.CookieGemini = api;
}(typeof window !== 'undefined' ? window : globalThis));

