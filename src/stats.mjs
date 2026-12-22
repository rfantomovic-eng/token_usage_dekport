/**
 * Разбор журнала сессии: токены, модель и стоимость по времени каждого
 * запроса (пик дороже скидки вдвое).
 */
import { costAt, isOfficialProvider, isPeak, resolveModel } from './pricing.mjs';

export function emptyUsage() {
  return { inputTokens: 0, cacheReadTokens: 0, outputTokens: 0, cacheWriteTokens: 0 };
}

function modelOfEvent(event, fallback) {
  if (event.type === 'request/context' && event.data) {
    return { provider: event.data.provider ?? null, model: event.data.model ?? null };
  }
  if (event.type === 'request/header' && event.data?.header?.config) {
    return { provider: event.data.header.config.provider ?? null, model: event.data.header.config.model ?? null };
  }
  return null;
}

/** Сводит события сессии в итог по токенам и стоимости. `turn` ограничивает одним ходом. */
export function summarizeEvents(events, { turn } = {}) {
  let provider = null;
  let model = null;
  let requests = 0;
  let pricedRequests = 0;
  let unpricedRequests = 0;
  let peakRequests = 0;
  let offPeakRequests = 0;
  let standardRequests = 0;
  let costUsd = 0;
  let startedAt = null;
  let endedAt = null;
  const tokens = emptyUsage();
  const limited = turn !== undefined;

  for (const event of events) {
    if (limited) {
      if (event.type === 'turn/start' && event.data?.turn === turn) startedAt = event.time;
      if (event.type === 'turn/end' && event.data?.turn === turn) endedAt = event.time;
    }
    const route = modelOfEvent(event, { provider, model });
    if (route) {
      if (route.provider) provider = route.provider;
      if (route.model) model = route.model;
      continue;
    }
    if (event.type !== 'assistant/message' || !event.data?.usage) continue;
    if (limited && event.data.turn !== turn) continue;

    const usage = event.data.usage;
    const source = event.data.message?.source ?? {};
    const messageProvider = source.provider ?? provider;
    const messageModel = source.model ?? model;
    const messageInfo = resolveModel(messageModel);
    if (messageInfo?.provider === 'openai') {
      standardRequests += 1;
    } else {
      const peak = isPeak(event.time);
      if (peak) peakRequests += 1;
      else offPeakRequests += 1;
    }

    tokens.inputTokens += usage.inputTokens ?? 0;
    tokens.outputTokens += usage.outputTokens ?? 0;
    tokens.cacheReadTokens += usage.cacheReadTokens ?? 0;
    tokens.cacheWriteTokens += usage.cacheWriteTokens ?? 0;
    requests += 1;

    if (messageInfo && isOfficialProvider(messageModel, messageProvider)) {
      const value = costAt(messageModel, usage, event.time);
      if (value !== null) {
        costUsd += value;
        pricedRequests += 1;
      } else {
        unpricedRequests += 1;
      }
    } else {
      unpricedRequests += 1;
    }

    if (startedAt === null || event.time < startedAt) startedAt = event.time;
    if (endedAt === null || event.time > endedAt) endedAt = event.time;
  }

  return {
    provider,
    model,
    modelKnown: Boolean(resolveModel(model)),
    requests,
    pricedRequests,
    unpricedRequests,
    priced: unpricedRequests === 0 && requests > 0,
    peakRequests,
    offPeakRequests,
    standardRequests,
    tokens,
    totalTokens: tokens.inputTokens + tokens.cacheReadTokens + tokens.cacheWriteTokens + tokens.outputTokens,
    costUsd,
    startedAt,
    endedAt,
  };
}

export function createStatsService({ sessions, sessionPersistence, tokenMeter, logger }) {
  const cache = new Map();

  async function eventsFor(sessionId) {
    const live = sessions?.get?.(sessionId);
    if (live) {
      return { events: live.snapshotEvents(), session: live };
    }
    if (!sessionPersistence?.open) return null;
    const handle = await sessionPersistence.open(sessionId, 'read');
    try {
      const read = await handle.read(0);
      return { events: read.events ?? [], session: null };
    } finally {
      await handle.close();
    }
  }

  async function state(sessionId) {
    if (!sessionId) return { ok: false, error: 'нужен sessionId' };
    const live = sessions?.get?.(sessionId);
    const cacheKey = live ? `${sessionId}:${live.seq}` : null;
    if (cacheKey && cache.has(cacheKey)) return cache.get(cacheKey);

    let eventsResult;
    try {
      eventsResult = await eventsFor(sessionId);
    } catch (error) {
      logger?.warn?.(`token-usage-dekport: журнал сессии не прочитан: ${error?.message || error}`);
      eventsResult = null;
    }
    if (!eventsResult) return { ok: false, error: 'сессия не найдена' };

    const summary = summarizeEvents(eventsResult.events);
    const pressure = eventsResult.session && tokenMeter?.contextPressure
      ? tokenMeter.contextPressure(eventsResult.session)
      : {};

    const data = {
      ok: true,
      sessionId,
      ...summary,
      context: {
        pressureTokens: pressure.pressureTokens ?? null,
        projectedTokens: pressure.projectedTokens ?? null,
        contextWindow: pressure.contextWindow ?? null,
      },
      serverNow: Date.now(),
      isPeak: isPeak(Date.now()),
    };
    if (cacheKey) {
      if (cache.size > 64) cache.clear();
      cache.set(cacheKey, data);
    }
    return data;
  }

  async function turn(sessionId, turnNumber) {
    if (!sessionId) return { ok: false, error: 'нужен sessionId' };
    let eventsResult;
    try {
      eventsResult = await eventsFor(sessionId);
    } catch (error) {
      return { ok: false, error: error?.message || String(error) };
    }
    if (!eventsResult) return { ok: false, error: 'сессия не найдена' };
    const summary = summarizeEvents(eventsResult.events, { turn: turnNumber });
    return { ok: true, sessionId, turn: turnNumber, ...summary, serverNow: Date.now() };
  }

  return { state, turn };
}
