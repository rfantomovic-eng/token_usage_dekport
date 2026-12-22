/**
 * Проверки Token Usage Dekport: node test/run-all.mjs
 */
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

import {
  HOLIDAYS,
  catalogPayload,
  costAt,
  costUsd,
  isOfficialProvider,
  isPeak,
  nextOffPeakStart,
  nextSwitch,
  openAiModeMultiplier,
  resolveModel,
  tariffFor,
} from '../src/pricing.mjs';
import { summarizeEvents } from '../src/stats.mjs';
import { createApiHandler } from '../src/api.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const results = [];

async function test(name, fn) {
  try {
    await fn();
    results.push({ name, ok: true });
  } catch (error) {
    results.push({ name, ok: false, error });
  }
}

async function main() {
  await test('цены: пик и скидка по пекинскому времени', () => {
    // 2026-12-21 — понедельник.
    assert.equal(isPeak(Date.parse('2026-12-21T02:00:00Z')), true, '02:00 UTC = 10:00 Пекин — пик');
    assert.equal(isPeak(Date.parse('2026-12-21T05:00:00Z')), false, '05:00 UTC = 13:00 Пекин — скидка');
    assert.equal(isPeak(Date.parse('2026-12-21T07:00:00Z')), true, '07:00 UTC = 15:00 Пекин — пик');
    assert.equal(isPeak(Date.parse('2026-12-21T11:00:00Z')), false, '11:00 UTC = 19:00 Пекин — скидка');
    assert.equal(isPeak(Date.parse('2026-12-26T02:00:00Z')), false, 'суббота — скидка весь день');
    assert.equal(isPeak(Date.parse('2026-10-01T02:00:00Z')), false, 'праздник КНР — скидка весь день');
    assert.equal(HOLIDAYS.includes('2027-02-05'), true);
  });

  await test('следующая смена тарифа и начало дешёвого окна', () => {
    assert.equal(new Date(nextSwitch(Date.parse('2026-12-21T01:30:00Z'))).toISOString(), '2026-12-21T04:00:00.000Z');
    assert.equal(new Date(nextSwitch(Date.parse('2026-12-21T04:30:00Z'))).toISOString(), '2026-12-21T06:00:00.000Z');
    assert.equal(new Date(nextSwitch(Date.parse('2026-12-21T06:30:00Z'))).toISOString(), '2026-12-21T10:00:00.000Z');
    assert.equal(new Date(nextSwitch(Date.parse('2026-12-21T10:30:00Z'))).toISOString(), '2026-12-22T01:00:00.000Z');
    assert.equal(
      new Date(nextOffPeakStart(Date.parse('2026-12-21T02:00:00Z'))).toISOString(),
      '2026-12-21T04:00:00.000Z',
    );
    const offPeakNow = Date.parse('2026-12-21T05:00:00Z');
    assert.equal(nextOffPeakStart(offPeakNow), offPeakNow);
  });

  await test('стоимость запроса: flash и v4-pro, пик вдвое дороже', () => {
    const usage = { inputTokens: 1000, cacheReadTokens: 2000, outputTokens: 1000, cacheWriteTokens: 0 };
    const peak = costUsd('deepseek-flash', usage, 'peak');
    const off = costUsd('deepseek-flash', usage, 'offPeak');
    assert.ok(Math.abs(peak - (0.3 * 1000 + 0.006 * 2000 + 1.2 * 1000) / 1e6) < 1e-12);
    assert.ok(Math.abs(peak - off * 2) < 1e-12);
    assert.equal(resolveModel('deepseek-v4-flash').id, 'deepseek-flash');
    assert.equal(resolveModel('deepseek-v4-pro').id, 'deepseek-v4-pro');
    assert.equal(resolveModel('unknown'), null);
    assert.equal(costUsd('unknown', usage, 'peak'), null);
  });

  await test('OpenAI: тарифы Standard, short/long и маршрут провайдера', () => {
    const short = { inputTokens: 1000, cacheReadTokens: 2000, cacheWriteTokens: 500, outputTokens: 1000 };
    const shortCost = costUsd('gpt-6.2-astra', short, 'standard-short');
    assert.ok(Math.abs(shortCost - (8 * 1000 + 0.4 * 2000 + 10 * 500 + 40 * 1000) / 1e6) < 1e-12);
    const long = { inputTokens: 272_001, cacheReadTokens: 0, cacheWriteTokens: 0, outputTokens: 1000 };
    assert.equal(tariffFor('gpt-6.2-astra', long, Date.parse('2026-12-21T02:00:00Z')), 'standard-long');
    const exact = { inputTokens: 272_000, cacheReadTokens: 0, cacheWriteTokens: 0, outputTokens: 1000 };
    assert.equal(tariffFor('gpt-6.2-astra', exact, Date.parse('2026-12-21T02:00:00Z')), 'standard-short');
    const longCost = costUsd('gpt-6.2-astra', long, 'standard-long');
    assert.ok(Math.abs(longCost - (16 * 272_001 + 60 * 1000) / 1e6) < 1e-12);
    // У OpenAI нет почасовой скидки: цена не зависит от времени запроса.
    const atPeak = costAt('gpt-6.3-astra', short, Date.parse('2026-12-21T02:00:00Z'));
    const atOffPeak = costAt('gpt-6.3-astra', short, Date.parse('2026-12-21T05:00:00Z'));
    assert.equal(atPeak, atOffPeak);
    assert.equal(isOfficialProvider('gpt-6.2-astra', 'openai'), true);
    assert.equal(isOfficialProvider('gpt-6.2-astra', 'openrouter'), false);
    assert.equal(isOfficialProvider('deepseek-flash', 'deepseek-official'), true);
    assert.equal(resolveModel('gpt-6.3-astra').provider, 'openai');
    assert.equal(openAiModeMultiplier('gpt-6.2-astra', 'fast'), 2);
    assert.equal(openAiModeMultiplier('gpt-6.2-astra', 'ultrafast', Date.parse('2026-12-22T00:00:00Z')), 3);
    assert.equal(openAiModeMultiplier('gpt-6.2-astra', 'ultrafast', Date.parse('2027-03-01T09:00:00Z')), 6);
    assert.equal(openAiModeMultiplier('gpt-6.3-astra', 'ultrafast', Date.parse('2026-12-22T00:00:00Z')), 1);
  });

  await test('сводка событий OpenAI: standard-запросы и стоимость', () => {
    const events = [
      { type: 'request/context', time: Date.parse('2026-12-21T02:00:00Z'), data: { provider: 'openai', model: 'gpt-6.3-astra' } },
      {
        type: 'assistant/message',
        time: Date.parse('2026-12-21T02:00:05Z'),
        data: {
          turn: 1,
          step: 1,
          usage: { inputTokens: 1000, cacheReadTokens: 2000, cacheWriteTokens: 500, outputTokens: 1000 },
          message: { source: { provider: 'openai', model: 'gpt-6.3-astra' } },
        },
      },
      {
        type: 'assistant/message',
        time: Date.parse('2026-12-21T02:00:10Z'),
        data: {
          turn: 1,
          step: 2,
          usage: { inputTokens: 1000, cacheReadTokens: 0, cacheWriteTokens: 0, outputTokens: 1000 },
          message: { source: { provider: 'openrouter', model: 'gpt-6.3-astra' } },
        },
      },
    ];
    const summary = summarizeEvents(events);
    assert.equal(summary.requests, 2);
    assert.equal(summary.standardRequests, 2);
    assert.equal(summary.pricedRequests, 1);
    assert.equal(summary.unpricedRequests, 1);
    assert.equal(summary.provider, 'openai');
    assert.equal(summary.model, 'gpt-6.3-astra');
    const one = summarizeEvents(events, { turn: 1 });
    assert.equal(one.requests, 2);
  });

  await test('сводка событий: модель из request/context и стоимость по времени', () => {
    const events = [
      { type: 'request/context', time: Date.parse('2026-12-21T01:50:00Z'), data: { provider: 'deepseek-official', model: 'deepseek-flash' } },
      {
        type: 'assistant/message',
        time: Date.parse('2026-12-21T02:00:00Z'),
        data: {
          turn: 1,
          step: 1,
          usage: { inputTokens: 1000, outputTokens: 1000, cacheReadTokens: 0, cacheWriteTokens: 0 },
          message: { source: { provider: 'deepseek-official', model: 'deepseek-flash' } },
        },
      },
      {
        type: 'assistant/message',
        time: Date.parse('2026-12-21T05:00:00Z'),
        data: {
          turn: 1,
          step: 2,
          usage: { inputTokens: 1000, outputTokens: 1000, cacheReadTokens: 0, cacheWriteTokens: 0 },
          message: { source: { provider: 'deepseek-official', model: 'deepseek-flash' } },
        },
      },
    ];
    const summary = summarizeEvents(events);
    assert.equal(summary.requests, 2);
    assert.equal(summary.peakRequests, 1);
    assert.equal(summary.offPeakRequests, 1);
    assert.equal(summary.tokens.inputTokens, 2000);
    assert.equal(summary.tokens.outputTokens, 2000);
    assert.equal(summary.priced, true);
    assert.ok(Math.abs(summary.costUsd - (0.0015 + 0.00075)) < 1e-12);
    const onlyFirst = summarizeEvents(events, { turn: 1 });
    assert.equal(onlyFirst.requests, 2);
    const otherTurn = summarizeEvents(events, { turn: 2 });
    assert.equal(otherTurn.requests, 0);
  });

  await test('каталог: окна, праздники, курс и модели', () => {
    const payload = catalogPayload(Date.parse('2026-12-21T02:00:00Z'), { usdRub: 80.5, usdRubAsOf: '2026-12-21', usdRubSource: 'cbr' });
    assert.equal(payload.isPeak, true);
    assert.equal(payload.pricing.models.length, 4);
    assert.equal(payload.pricing.providers.length, 2);
    assert.ok(payload.pricing.models.some((model) => model.id === 'gpt-6.2-astra' && model.provider === 'openai'));
    assert.equal(payload.usdRub.rate, 80.5);
    assert.ok(payload.peakRanges.length > 10);
    assert.ok(payload.schedule.holidays.includes('2026-10-01'));
    assert.ok(new Date(payload.nextSwitchAt).toISOString() === '2026-12-21T04:00:00.000Z');
  });

  await test('HTTP API: каталог, состояние, ход, расписание', async () => {
    const scheduled = [];
    const state = {
      config: {
        version: '0.1.0',
        usdRub: 80,
        warnTokens: 40000,
        warnUsd: 0.05,
        expectedOutputTokens: 8000,
      },
      rate: { get: () => ({ rate: 80.5, asOf: '2026-12-21', source: 'cbr' }) },
      stats: {
        state: async (sessionId) => ({ ok: true, sessionId, model: 'deepseek-flash', requests: 1 }),
        turn: async (sessionId, turn) => ({ ok: true, sessionId, turn, requests: 1 }),
      },
      schedule: {
        create: async (request) => {
          scheduled.push(request);
          return { id: 'sched-1', scheduledAt: request.timing.at };
        },
      },
      logger: { warn() {} },
    };
    const server = http.createServer(createApiHandler(state));
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const base = `http://127.0.0.1:${server.address().port}/token-usage-dekport/api`;
    try {
      const catalog = await (await fetch(`${base}/catalog`)).json();
      assert.equal(catalog.ok, true);
      assert.equal(catalog.usdRub.rate, 80.5);
      assert.equal(catalog.defaults.warnTokens, 40000);

      const sessionState = await (await fetch(`${base}/state?sessionId=abc`)).json();
      assert.equal(sessionState.ok, true);
      assert.equal(sessionState.model, 'deepseek-flash');

      const turn = await (await fetch(`${base}/turn?sessionId=abc&turn=2`)).json();
      assert.equal(turn.turn, 2);

      const at = new Date(Date.now() + 3600000).toISOString();
      const scheduleResponse = await fetch(`${base}/schedule`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ sessionId: 'abc', prompt: 'сделай отчёт', at }),
      });
      const scheduleResult = await scheduleResponse.json();
      assert.equal(scheduleResult.ok, true);
      assert.equal(scheduled.length, 1);
      assert.equal(scheduled[0].target.kind, 'session');
      assert.equal(scheduled[0].target.sessionId, 'abc');
      assert.equal(scheduled[0].timing.kind, 'at');
      assert.equal(scheduled[0].prompt, 'сделай отчёт');
      assert.ok(scheduled[0].title.length <= 120);

      const wrongMethod = await fetch(`${base}/schedule`);
      assert.equal(wrongMethod.status, 405);

      const empty = await fetch(`${base}/schedule`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ sessionId: 'abc', prompt: '   ' }),
      });
      assert.equal(empty.status, 400);
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  await test('клиентский модуль: id, apply, словари', async () => {
    const source = await readFile(join(ROOT, 'client.js'), 'utf8');
    let captured = null;
    const reactStub = {
      createElement: (...args) => ({ args }),
      Fragment: Symbol('Fragment'),
      useState: (value) => [typeof value === 'function' ? value() : value, () => {}],
      useEffect: () => {},
      useMemo: (fn) => fn(),
      useCallback: (fn) => fn,
      useRef: (value) => ({ current: value }),
    };
    const sandbox = { __ModuleLoader__: { load: (definition) => (captured = definition) } };
    new Function('window', 'module', 'exports', 'require', source)(
      sandbox,
      { exports: {} },
      {},
      (name) => {
        if (name === 'react') return reactStub;
        throw new Error(`неожиданный require: ${name}`);
      },
    );
    assert.ok(captured);
    assert.equal(captured.id, 'dsh-token-usage-dekport');
    const plugin = captured.factory((name) => {
      if (name === 'react') return reactStub;
      throw new Error(`неожиданный require: ${name}`);
    });
    assert.equal(typeof plugin.apply, 'function');
    assert.deepEqual(plugin.inject, ['slots']);
  });

  await test('манифест и ресурсы', async () => {
    const manifest = JSON.parse(await readFile(join(ROOT, 'package.json'), 'utf8'));
    assert.equal(manifest.name, 'dsh-token-usage-dekport');
    assert.equal(manifest.dsh.bundle.patch, './cordis.patch.yml');
    assert.ok(manifest.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-conversation'));
    for (const file of ['index.mjs', 'client.js', 'cordis.patch.yml', 'locale/ru.json', 'locale/en.json', 'icon.svg']) {
      await readFile(join(ROOT, file));
    }
    const ru = JSON.parse(await readFile(join(ROOT, 'locale', 'ru.json'), 'utf8'));
    assert.equal(ru.meta.title, 'Token Usage Dekport');
  });

  for (const result of results) {
    if (result.ok) console.log(`ok   ${result.name}`);
    else console.log(`FAIL ${result.name}\n     ${result.error?.stack ?? result.error}`);
  }
  const failed = results.filter((result) => !result.ok).length;
  console.log(`\n${results.length - failed}/${results.length} проверок прошло`);
  if (failed > 0) process.exitCode = 1;
}

await main();
