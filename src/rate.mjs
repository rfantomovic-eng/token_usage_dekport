/**
 * Курс доллара США к рублю по данным ЦБ РФ.
 *
 * Сеть может быть недоступна — тогда работает запасной курс из конфига.
 * Успешный курс кэшируется на 6 часов; обновление идёт в фоне и не
 * задерживает ответы панели.
 */
const CBR_URL = 'https://www.cbr.ru/scripts/XML_daily.asp';
const CACHE_MS = 6 * 60 * 60 * 1000;

function parseCbrUsd(xml) {
  const block = String(xml ?? '').match(/<Valute[^>]*ID="R01235"[^>]*>([\s\S]*?)<\/Valute>/);
  if (!block) return null;
  const value = block[1].match(/<Value>([^<]+)<\/Value>/);
  if (!value) return null;
  const rate = Number.parseFloat(value[1].replace(',', '.'));
  if (!Number.isFinite(rate) || rate <= 0) return null;
  return { rate, asOf: new Date().toISOString().slice(0, 10) };
}

export function createRateService({ fallback = 80, fetchRate = true, logger, fetchImpl = fetch } = {}) {
  let current = { rate: fallback, asOf: null, source: 'fallback', fetchedAt: 0 };
  let pending = null;
  const cacheMs = CACHE_MS;

  async function load() {
    if (!fetchRate) return current;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      let response;
      try {
        response = await fetchImpl(CBR_URL, { signal: controller.signal });
      } finally {
        clearTimeout(timer);
      }
      if (!response?.ok) throw new Error(`cbr: HTTP ${response?.status}`);
      const text = await response.text();
      const parsed = parseCbrUsd(text);
      if (!parsed) throw new Error('cbr: курс USD не найден');
      current = { rate: parsed.rate, asOf: parsed.asOf, source: 'cbr', fetchedAt: Date.now() };
    } catch (error) {
      logger?.warn?.(`token-usage-dekport: курс ЦБ не получен: ${error?.message || error}`);
    }
    return current;
  }

  function refresh() {
    if (pending) return pending;
    pending = load().finally(() => {
      pending = null;
    });
    return pending;
  }

  function get() {
    if (fetchRate && Date.now() - current.fetchedAt > cacheMs) refresh();
    return current;
  }

  return { get, refresh };
}

export { parseCbrUsd };
