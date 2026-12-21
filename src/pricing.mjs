/**
 * Цены и тарифные окна DeepSeek.
 *
 * Снимок официальной страницы https://api-docs.deepseek.com/quick_start/pricing
 * на 21.12.2026: скидка (off-peak) — половина цены пика; пик — по будням
 * 01:00–04:00 и 06:00–10:00 UTC, кроме праздников Китая. Время DeepSeek
 * считает по Пекину (UTC+8, без перехода на летнее время).
 */
export const PRICE_AS_OF = '2026-12-21';
export const PRICE_SOURCE = 'https://api-docs.deepseek.com/quick_start/pricing';

export const BEIJING_OFFSET_MINUTES = 480;
export const PEAK_WINDOWS_BEIJING = [
  [9, 12],
  [14, 18],
];

/** Праздники Китая, когда скидка действует весь день (по данным правительства КНР). */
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

/** Цены за 1M токенов в долларах США. cacheRead — попадание в кэш, cacheMiss — новый вход. */
export const MODELS = {
  'deepseek-flash': {
    id: 'deepseek-flash',
    title: 'DeepSeek Flash',
    aliases: ['deepseek-v4-flash', 'deepseek-v4-flash-vision-exp'],
    peak: { cacheRead: 0.006, cacheMiss: 0.3, output: 1.2 },
    offPeak: { cacheRead: 0.003, cacheMiss: 0.15, output: 0.6 },
  },
  'deepseek-v4-pro': {
    id: 'deepseek-v4-pro',
    title: 'DeepSeek V4 Pro',
    aliases: [],
    peak: { cacheRead: 0.044, cacheMiss: 1.32, output: 3.96 },
    offPeak: { cacheRead: 0.022, cacheMiss: 0.66, output: 1.98 },
  },
};

export const OFFICIAL_PROVIDERS = new Set(['deepseek-official', 'deepseek', 'deepseek-account']);

/** Кратности цены: пик дороже скидки в два раза. */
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

/** Пик ли сейчас (по пекинскому календарю). */
export function isPeak(timestamp) {
  const parts = beijingParts(timestamp);
  if (parts.weekday === 0 || parts.weekday === 6) return false;
  if (HOLIDAY_SET.has(parts.date)) return false;
  return PEAK_WINDOWS_BEIJING.some(([from, to]) => parts.minutes >= from * 60 && parts.minutes < to * 60);
}

/** Ближайшая смена тарифа (мс) или null, если в ближайшие 10 дней её нет. */
export function nextSwitch(timestamp) {
  const current = isPeak(timestamp);
  let cursor = Math.ceil(timestamp / 60000) * 60000;
  for (let step = 0; step < 60 * 24 * 10; step += 1) {
    if (cursor > timestamp && isPeak(cursor) !== current) return cursor;
    cursor += 60000;
  }
  return null;
}

/** Начало ближайшего дешёвого окна: сейчас, если уже скидка. */
export function nextOffPeakStart(timestamp) {
  if (!isPeak(timestamp)) return timestamp;
  return nextSwitch(timestamp) ?? timestamp;
}

/** Начало ближайшего пикового окна (для подсказки «до подорожания»). */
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

/** Интервалы пика [from, to] на указанное число дней вперёд (epoch ms). */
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

/** Кратность тарифа: 2 в пик, 1 в скидку. */
export function priceMultiplier(modelId, tariff) {
  const model = resolveModel(modelId);
  if (!model) return 1;
  return tariff === 'peak' ? PEAK_MULTIPLIER : 1;
}

/**
 * Стоимость одного запроса в долларах по бакетам usage.
 * inputTokens — некэшированный вход (cache miss), cacheReadTokens — попадание в кэш.
 */
export function costUsd(modelId, usage, tariff) {
  const model = resolveModel(modelId);
  if (!model) return null;
  const rates = tariff === 'peak' ? model.peak : model.offPeak;
  const miss = Number(usage?.inputTokens ?? 0);
  const hit = Number(usage?.cacheReadTokens ?? 0);
  const write = Number(usage?.cacheWriteTokens ?? 0);
  const output = Number(usage?.outputTokens ?? 0);
  return (
    (miss * rates.cacheMiss + hit * rates.cacheRead + write * rates.cacheRead + output * rates.output) / 1_000_000
  );
}

/** Стоимость запроса по времени его события: определяем пик/скидку по timestamp. */
export function costAt(modelId, usage, timestamp) {
  return costUsd(modelId, usage, isPeak(timestamp) ? 'peak' : 'offPeak');
}

/** Полный каталог для клиента: цены, окна, праздники, курс и состояние тарифа. */
export function catalogPayload(now, { usdRub = 80, usdRubAsOf = null, usdRubSource = 'fallback' } = {}) {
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
      models: Object.values(MODELS).map((model) => ({
        id: model.id,
        title: model.title,
        aliases: model.aliases,
        peak: model.peak,
        offPeak: model.offPeak,
      })),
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
