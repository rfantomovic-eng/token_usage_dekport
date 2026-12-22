/**
 * Цены DeepSeek и OpenAI для расчёта стоимости токенов.
 *
 * DeepSeek (снимок 21.12.2026): скидка (off-peak) — половина цены пика;
 * пик — по будням 01:00–04:00 и 06:00–10:00 UTC, кроме праздников Китая.
 * Время DeepSeek считает по Пекину (UTC+8, без перехода на летнее время).
 *
 * OpenAI (снимок 22.12.2026): у gpt-6.2-astra и gpt-6.3-astra нет
 * почасовых скидок. Standard-цены зависят от длины контекста: до 272K
 * включительно — short, свыше 272K — long (ставки применяются ко всему
 * запросу). Цены за 1M токенов в долларах США.
 */
export const PRICE_AS_OF = '2026-12-22';
export const PRICE_SOURCE = 'https://developers.openai.com/api/docs/pricing';
export const DEEPSEEK_PRICE_AS_OF = '2026-12-21';
export const DEEPSEEK_PRICE_SOURCE = 'https://api-docs.deepseek.com/quick_start/pricing';
export const OPENAI_PRICE_AS_OF = '2026-12-22';
export const OPENAI_PRICE_SOURCE = 'https://developers.openai.com/api/docs/pricing';

export const BEIJING_OFFSET_MINUTES = 480;
export const PEAK_WINDOWS_BEIJING = [
  [9, 12],
  [14, 18],
];

/** Праздники Китая, когда скидка DeepSeek действует весь день (правительство КНР). */
const HOLIDAY_RANGES = [
  ['2026-01-01', '2026-01-03'],
  ['2026-02-15', '2026-02-23'],
  ['2026-04-04', '2026-04-06'],
  ['2026-05-01', '2026-05-05'],
  ['2026-06-19', '2026-06-21'],
  ['2026-09-25', '2026-09-27'],
  ['2026-10-01', '2026-10-07'],
  ['2027-01-01', '2027-01-03'],
  ['2027-02-05', '2027-02-13'],
  ['2027-04-03', '2027-04-05'],
  ['2027-05-01', '2027-05-05'],
  ['2027-06-09', '2027-06-09'],
  ['2027-09-15', '2027-09-15'],
  ['2027-10-01', '2027-10-07'],
];

function expandRanges(ranges) {
  const dates = [];
  for (const [from, to] of ranges) {
    let cursor = new Date(`${from}T00:00:00Z`).getTime();
    const end = new Date(`${to}T00:00:00Z`).getTime();
    while (cursor <= end) {
      dates.push(new Date(cursor).toISOString().slice(0, 10));
      cursor += 24 * 60 * 60 * 1000;
    }
  }
  return dates;
}

export const HOLIDAYS = [...new Set(expandRanges(HOLIDAY_RANGES))].sort();
const HOLIDAY_SET = new Set(HOLIDAYS);

/** Маршруты провайдеров DSH, для которых применим наш прайс. */
export const PROVIDERS = {
  deepseek: {
    id: 'deepseek',
    title: 'DeepSeek',
    kind: 'scheduled',
    officialRoutes: ['deepseek-official', 'deepseek', 'deepseek-account'],
    priceAsOf: DEEPSEEK_PRICE_AS_OF,
    priceSource: DEEPSEEK_PRICE_SOURCE,
  },
  openai: {
    id: 'openai',
    title: 'OpenAI',
    kind: 'standard',
    officialRoutes: ['openai'],
    priceAsOf: OPENAI_PRICE_AS_OF,
    priceSource: OPENAI_PRICE_SOURCE,
  },
};

export const OFFICIAL_PROVIDERS = new Set(
  Object.values(PROVIDERS).flatMap((provider) => provider.officialRoutes),
);

export const OPENAI_LONG_CONTEXT_THRESHOLD = 272_000;

/**
 * Ставки за 1M токенов в долларах США.
 *
 * input — некэшированный вход (cache miss), cacheRead — чтение из кэша,
 * cacheWrite — запись в кэш (30 минут для OpenAI), output — ответ.
 * У DeepSeek cacheWrite не тарифицируется и равен нулю.
 */
export const MODELS = {
  'deepseek-flash': {
    id: 'deepseek-flash',
    provider: 'deepseek',
    title: 'DeepSeek Flash',
    aliases: ['deepseek-v4-flash', 'deepseek-v4-flash-vision-exp'],
    tariffs: {
      peak: { input: 0.3, cacheRead: 0.006, cacheWrite: 0, output: 1.2 },
      offPeak: { input: 0.15, cacheRead: 0.003, cacheWrite: 0, output: 0.6 },
    },
  },
  'deepseek-v4-pro': {
    id: 'deepseek-v4-pro',
    provider: 'deepseek',
    title: 'DeepSeek V4 Pro',
    aliases: [],
    tariffs: {
      peak: { input: 1.32, cacheRead: 0.044, cacheWrite: 0, output: 3.96 },
      offPeak: { input: 0.66, cacheRead: 0.022, cacheWrite: 0, output: 1.98 },
    },
  },
  'gpt-6.2-astra': {
    id: 'gpt-6.2-astra',
    provider: 'openai',
    title: 'GPT-6.2 Astra',
    aliases: [],
    contextWindow: 1_050_000,
    longContextThreshold: OPENAI_LONG_CONTEXT_THRESHOLD,
    cacheRetention: '30m',
    tariffs: {
      'standard-short': { input: 8, cacheRead: 0.4, cacheWrite: 10, cacheWrite12h: 20, output: 40 },
      'standard-long': { input: 16, cacheRead: 0.8, cacheWrite: 20, cacheWrite12h: 40, output: 60 },
    },
    modes: {
      batch: { multiplier: 0.5 },
      background2h: { multiplier: 0.7 },
      background8h: { multiplier: 0.6 },
      fast: { multiplier: 2 },
      ultrafast: {
        multiplier: 3,
        promoChangesAt: '2027-03-01T08:00:00.000Z',
        afterMultiplier: 6,
      },
    },
  },
  'gpt-6.3-astra': {
    id: 'gpt-6.3-astra',
    provider: 'openai',
    title: 'GPT-6.3 Astra',
    aliases: [],
    contextWindow: 1_050_000,
    longContextThreshold: OPENAI_LONG_CONTEXT_THRESHOLD,
    cacheRetention: '30m',
    tariffs: {
      'standard-short': { input: 8, cacheRead: 0.4, cacheWrite: 10, cacheWrite12h: 20, output: 40 },
      'standard-long': { input: 16, cacheRead: 0.8, cacheWrite: 20, cacheWrite12h: 40, output: 60 },
    },
    modes: {
      batch: { multiplier: 0.5 },
      background2h: { multiplier: 0.7 },
      background8h: { multiplier: 0.6 },
      fast: { multiplier: 2 },
    },
  },
};

/** Кратности цены DeepSeek: пик дороже скидки в два раза. */
export const PEAK_MULTIPLIER = 2;

export function resolveModel(name) {
  if (!name) return null;
  const value = String(name);
  if (MODELS[value]) return MODELS[value];
  for (const model of Object.values(MODELS)) {
    if (model.aliases.includes(value)) return model;
  }
  return null;
}

/** Маршрут провайдера DSH относится к официальному API этой модели? */
export function isOfficialProvider(modelId, providerRoute) {
  const model = resolveModel(modelId);
  if (!model) return false;
  return PROVIDERS[model.provider]?.officialRoutes.includes(providerRoute) ?? false;
}

/** Для клиента: маршруты, для которых модель тарифицируется по нашему прайсу. */
export function officialRoutesOf(model) {
  return PROVIDERS[model.provider]?.officialRoutes ?? [];
}

/* ------------------------------------------------------------------ */
/* DeepSeek: расписание пика и скидки                                  */
/* ------------------------------------------------------------------ */

/** Пекинские дата, день недели (0 — воскресенье) и минуты от полуночи. */
export function beijingParts(timestamp) {
  const date = new Date(timestamp + BEIJING_OFFSET_MINUTES * 60 * 1000);
  return {
    date: date.toISOString().slice(0, 10),
    weekday: date.getUTCDay(),
    minutes: date.getUTCHours() * 60 + date.getUTCMinutes(),
  };
}

export function isHoliday(timestamp) {
  return HOLIDAY_SET.has(beijingParts(timestamp).date);
}

/** Пик ли сейчас (по пекинскому календарю DeepSeek). */
export function isPeak(timestamp) {
  const parts = beijingParts(timestamp);
  if (parts.weekday === 0 || parts.weekday === 6) return false;
  if (HOLIDAY_SET.has(parts.date)) return false;
  return PEAK_WINDOWS_BEIJING.some(([from, to]) => parts.minutes >= from * 60 && parts.minutes < to * 60);
}

/** Ближайшая смена тарифа DeepSeek (мс) или null, если в ближайшие 10 дней её нет. */
export function nextSwitch(timestamp) {
  const current = isPeak(timestamp);
  let cursor = Math.ceil(timestamp / 60000) * 60000;
  for (let step = 0; step < 60 * 24 * 10; step += 1) {
    if (cursor > timestamp && isPeak(cursor) !== current) return cursor;
    cursor += 60000;
  }
  return null;
}

/** Начало ближайшего дешёвого окна DeepSeek: сейчас, если уже скидка. */
export function nextOffPeakStart(timestamp) {
  if (!isPeak(timestamp)) return timestamp;
  return nextSwitch(timestamp) ?? timestamp;
}

/** Начало ближайшего пикового окна DeepSeek. */
export function nextPeakStart(timestamp) {
  let cursor = Math.ceil(timestamp / 60000) * 60000;
  for (let step = 0; step < 60 * 24 * 10; step += 1) {
    if (cursor > timestamp && isPeak(cursor)) return cursor;
    cursor += 60000;
  }
  return null;
}

function beijingMidnightUtc(dateString) {
  return new Date(`${dateString}T00:00:00Z`).getTime() - BEIJING_OFFSET_MINUTES * 60 * 1000;
}

/** Интервалы пика DeepSeek [from, to] на указанное число дней вперёд (epoch ms). */
export function peakRanges(timestamp, days = 14) {
  const ranges = [];
  const startDate = new Date(Date.parse(`${beijingParts(timestamp).date}T00:00:00Z`) - 24 * 60 * 60 * 1000);
  for (let offset = 0; offset <= days + 1; offset += 1) {
    const dayDate = new Date(startDate.getTime() + offset * 24 * 60 * 60 * 1000);
    const dateString = dayDate.toISOString().slice(0, 10);
    const weekday = dayDate.getUTCDay();
    if (weekday === 0 || weekday === 6 || HOLIDAY_SET.has(dateString)) continue;
    const midnight = beijingMidnightUtc(dateString);
    for (const [from, to] of PEAK_WINDOWS_BEIJING) {
      ranges.push({ from: midnight + from * 3600000, to: midnight + to * 3600000 });
    }
  }
  return ranges.sort((left, right) => left.from - right.from);
}

/* ------------------------------------------------------------------ */
/* Расчёт стоимости                                                    */
/* ------------------------------------------------------------------ */

/** Ставка модели для конкретного снимка usage и времени запроса. */
export function tariffFor(modelId, usage, timestamp) {
  const model = resolveModel(modelId);
  if (!model) return null;
  if (model.provider === 'deepseek') return isPeak(timestamp) ? 'peak' : 'offPeak';
  if (model.provider === 'openai') {
    const promptTokens =
      Number(usage?.inputTokens ?? 0) +
      Number(usage?.cacheReadTokens ?? 0) +
      Number(usage?.cacheWriteTokens ?? 0);
    return promptTokens > (model.longContextThreshold ?? OPENAI_LONG_CONTEXT_THRESHOLD)
      ? 'standard-long'
      : 'standard-short';
  }
  return null;
}

/**
 * Стоимость запроса в долларах по бакетам usage.
 * inputTokens — некэшированный вход, cacheReadTokens — попадание в кэш,
 * cacheWriteTokens — запись в кэш. У DeepSeek cacheWrite не тарифицируется.
 */
export function costUsd(modelId, usage, tariff) {
  const model = resolveModel(modelId);
  if (!model) return null;
  const rates = model.tariffs[tariff];
  if (!rates) return null;
  const miss = Number(usage?.inputTokens ?? 0);
  const hit = Number(usage?.cacheReadTokens ?? 0);
  const write = Number(usage?.cacheWriteTokens ?? 0);
  const output = Number(usage?.outputTokens ?? 0);
  return (
    (miss * rates.input +
      hit * rates.cacheRead +
      write * rates.cacheWrite +
      output * rates.output) /
    1_000_000
  );
}

/** Стоимость запроса по времени его события (DeepSeek — пик/скидка, OpenAI — short/long). */
export function costAt(modelId, usage, timestamp) {
  const tariff = tariffFor(modelId, usage, timestamp);
  if (!tariff) return null;
  return costUsd(modelId, usage, tariff);
}

/** Размер контекста OpenAI, при котором включаются long-ставки. */
export function openAiTier(usage, model) {
  const threshold = model?.longContextThreshold ?? OPENAI_LONG_CONTEXT_THRESHOLD;
  const promptTokens =
    Number(usage?.inputTokens ?? 0) +
    Number(usage?.cacheReadTokens ?? 0) +
    Number(usage?.cacheWriteTokens ?? 0);
  return promptTokens > threshold ? 'standard-long' : 'standard-short';
}

/** Кратность OpenAI-режима относительно Standard (1 — обычный запрос). */
export function openAiModeMultiplier(modelId, mode, at = Date.now()) {
  const model = resolveModel(modelId);
  if (!model || model.provider !== 'openai') return 1;
  const entry = model.modes?.[mode];
  if (!entry) return 1;
  if (mode === 'ultrafast' && entry.promoChangesAt && at >= Date.parse(entry.promoChangesAt)) {
    return entry.afterMultiplier ?? entry.multiplier ?? 1;
  }
  return entry.multiplier ?? 1;
}

/* ------------------------------------------------------------------ */
/* Каталог для клиента                                                 */
/* ------------------------------------------------------------------ */

/** Полный каталог: модели обоих провайдеров, окна DeepSeek, праздники, курс. */
export function catalogPayload(now, { usdRub = 80, usdRubAsOf = null, usdRubSource = 'fallback' } = {}) {
  const providers = Object.values(PROVIDERS).map((provider) => ({
    id: provider.id,
    title: provider.title,
    kind: provider.kind,
    officialRoutes: [...provider.officialRoutes],
    priceAsOf: provider.priceAsOf,
    priceSource: provider.priceSource,
  }));
  const models = Object.values(MODELS).map((model) => {
    const { aliases, ...rest } = model;
    return {
      ...rest,
      aliases: [...aliases],
      officialRoutes: officialRoutesOf(model),
      contextWindow: model.contextWindow ?? null,
      longContextThreshold: model.longContextThreshold ?? null,
    };
  });

  return {
    ok: true,
    now,
    isPeak: isPeak(now),
    nextSwitchAt: nextSwitch(now),
    nextOffPeakAt: nextOffPeakStart(now),
    nextPeakAt: nextPeakStart(now),
    priceAsOf: PRICE_AS_OF,
    priceSource: PRICE_SOURCE,
    pricing: {
      unit: 1_000_000,
      currency: 'USD',
      peakMultiplier: PEAK_MULTIPLIER,
      providers,
      models,
    },
    schedule: {
      offsetMinutes: BEIJING_OFFSET_MINUTES,
      peakWindowsBeijing: PEAK_WINDOWS_BEIJING,
      weekdaysOnly: true,
      holidays: HOLIDAYS,
    },
    peakRanges: peakRanges(now, 14),
    usdRub: {
      rate: usdRub,
      asOf: usdRubAsOf,
      source: usdRubSource,
    },
  };
}
