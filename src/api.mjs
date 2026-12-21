/**
 * HTTP-поверхность плагина: `/token-usage-dekport/api/*`.
 *
 * Только чтение и одна операция записи — постановка отложенного запуска в
 * штатное расписание DSH (по явному нажатию кнопки в интерфейсе).
 */
import { catalogPayload, isPeak, nextOffPeakStart } from './pricing.mjs';

export const API_PREFIX = '/token-usage-dekport/api';

function json(res, status, value) {
  const body = JSON.stringify(value);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(body),
  });
  res.end(body);
}

function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}

async function readJsonBody(req, limit = 256 * 1024) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > limit) throw new Error('тело запроса слишком большое');
    chunks.push(chunk);
  }
  if (chunks.length === 0) return {};
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

function messageOf(error) {
  return error && typeof error === 'object' && typeof error.message === 'string' ? error.message : String(error);
}

/**
 * @param {{config: object, stats: object, rate: object, schedule: object|undefined, logger?: object}} state
 */
export function createApiHandler(state) {
  const { config, stats, rate, logger } = state;

  async function handler(req, res) {
    try {
      if (!sameOrigin(req)) {
        json(res, 403, { ok: false, error: 'cross-origin' });
        return;
      }
      const url = new URL(req.url ?? '/', 'http://local');
      const route = url.pathname.startsWith(API_PREFIX) ? url.pathname.slice(API_PREFIX.length) : '';
      const method = req.method ?? 'GET';

      if (route === '/ping') {
        json(res, 200, { ok: true, version: config.version, api: API_PREFIX });
        return;
      }

      if (route === '/catalog') {
        const currentRate = rate?.get?.() ?? { rate: config.usdRub, asOf: null, source: 'fallback' };
        const payload = catalogPayload(Date.now(), {
          usdRub: currentRate.rate,
          usdRubAsOf: currentRate.asOf,
          usdRubSource: currentRate.source,
        });
        payload.defaults = {
          warnTokens: config.warnTokens,
          warnUsd: config.warnUsd,
          expectedOutputTokens: config.expectedOutputTokens,
        };
        json(res, 200, payload);
        return;
      }

      if (route === '/state') {
        const sessionId = url.searchParams.get('sessionId') ?? '';
        const result = await stats.state(sessionId);
        json(res, result.ok ? 200 : 404, { ...result, isPeak: isPeak(Date.now()) });
        return;
      }

      if (route === '/turn') {
        const sessionId = url.searchParams.get('sessionId') ?? '';
        const turnNumber = Number.parseInt(url.searchParams.get('turn') ?? '', 10);
        if (!Number.isFinite(turnNumber)) {
          json(res, 400, { ok: false, error: 'нужен номер хода' });
          return;
        }
        const result = await stats.turn(sessionId, turnNumber);
        json(res, result.ok ? 200 : 404, result);
        return;
      }

      if (route === '/schedule') {
        if (method !== 'POST') {
          json(res, 405, { ok: false, error: 'нужен POST' });
          return;
        }
        const body = await readJsonBody(req).catch(() => null);
        if (!body) {
          json(res, 400, { ok: false, error: 'нужно JSON-тело' });
          return;
        }
        const sessionId = String(body.sessionId ?? '').trim();
        const prompt = String(body.prompt ?? '');
        if (!sessionId) {
          json(res, 400, { ok: false, error: 'нужен sessionId' });
          return;
        }
        if (!prompt.trim()) {
          json(res, 400, { ok: false, error: 'пустой текст задачи' });
          return;
        }
        if (prompt.length > 200000) {
          json(res, 400, { ok: false, error: 'текст задачи слишком большой' });
          return;
        }
        if (!state.schedule || typeof state.schedule.create !== 'function') {
          json(res, 503, { ok: false, error: 'расписание недоступно в этой сборке DSH' });
          return;
        }

        const now = Date.now();
        let atMs;
        if (body.at) {
          atMs = Date.parse(String(body.at));
          if (!Number.isFinite(atMs)) {
            json(res, 400, { ok: false, error: 'неверное время запуска' });
            return;
          }
        } else {
          atMs = nextOffPeakStart(now + 5000);
        }
        if (atMs <= now + 1000) {
          json(res, 400, { ok: false, error: 'время запуска уже прошло; укажите будущее' });
          return;
        }

        try {
          const entry = await state.schedule.create({
            title: 'Token Usage Dekport: отложенный запуск',
            prompt,
            timing: { kind: 'at', at: new Date(atMs).toISOString() },
            target: { kind: 'session', sessionId },
          });
          json(res, 200, {
            ok: true,
            id: entry?.id ?? null,
            scheduledAt: entry?.scheduledAt ?? new Date(atMs).toISOString(),
            at: new Date(atMs).toISOString(),
            isPeakNow: isPeak(now),
          });
        } catch (error) {
          logger?.warn?.(`token-usage-dekport: расписание не создано: ${messageOf(error)}`);
          json(res, 400, { ok: false, error: messageOf(error) });
        }
        return;
      }

      json(res, 404, { ok: false, error: 'нет такого метода' });
    } catch (error) {
      logger?.warn?.(`token-usage-dekport: ${messageOf(error)}`);
      json(res, 500, { ok: false, error: messageOf(error) });
    }
  }

  return handler;
}
