/**
 * Token Usage Dekport — хост-часть.
 *
 * Отдаёт каталог цен и тарифных окон DeepSeek, считает стоимость сессии и
 * хода по времени запросов, ставит отложенный запуск в штатное расписание
 * DSH. Клиентская часть — виджет, предупреждение над полем ввода и карточка
 * в чате.
 */
import { readFileSync } from 'node:fs';

import { API_PREFIX, createApiHandler } from './src/api.mjs';
import { createRateService } from './src/rate.mjs';
import { createStatsService } from './src/stats.mjs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

export const name = 'token-usage-dekport';
export const version = pkg.version;
export const inject = ['webServer'];

function clamp(value, min, max, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

function normalizeConfig(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  return {
    usdRub: clamp(source.usdRub, 1, 1000, 80),
    warnTokens: clamp(source.warnTokens, 1, 10_000_000, 40000),
    warnUsd: clamp(source.warnUsd, 0.0001, 1000, 0.05),
    expectedOutputTokens: clamp(source.expectedOutputTokens, 100, 1_000_000, 8000),
    fetchRate: source.fetchRate !== false,
    version,
  };
}

function safeGet(ctx, service) {
  if (!ctx || typeof ctx.get !== 'function') return undefined;
  try {
    return ctx.get(service);
  } catch {
    return undefined;
  }
}

function wrapLogger(base) {
  const make = (level) => (message, ...args) => {
    try {
      const fn = base?.[level];
      if (typeof fn === 'function') fn.call(base, message, ...args);
    } catch {
      // лог не должен ронять плагин
    }
  };
  return { info: make('info'), warn: make('warn'), error: make('error'), debug: make('debug') };
}

export function apply(ctx, rawConfig) {
  const config = normalizeConfig(rawConfig);
  const logger = wrapLogger(ctx?.logger ?? console);
  const rate = createRateService({ fallback: config.usdRub, fetchRate: config.fetchRate, logger });
  const stats = createStatsService({
    sessions: safeGet(ctx, 'sessions'),
    sessionPersistence: safeGet(ctx, 'sessionPersistence'),
    tokenMeter: safeGet(ctx, 'tokenMeter'),
    logger,
  });
  const schedule = safeGet(ctx, 'schedule');
  const handler = createApiHandler({
    config,
    stats,
    rate,
    schedule,
    logger,
  });

  const effect = typeof ctx.effect === 'function' ? ctx.effect.bind(ctx) : (factory) => factory();
  effect(
    () => ctx.webServer.register({ kind: 'prefix', path: API_PREFIX, handler }),
    'token-usage-dekport: http api',
  );

  // Курс ЦБ обновляется в фоне; панель не ждёт сеть.
  rate.refresh?.();

  logger.info(
    `token-usage-dekport: активен${schedule ? ', расписание доступно' : ', расписание недоступно'}`,
  );
}
