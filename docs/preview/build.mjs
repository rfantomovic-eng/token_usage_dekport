/**
 * Генерация скриншотов для README.
 *
 * Рендерит настоящие компоненты client.js в макете интерфейса DSH:
 *   node docs/preview/build.mjs
 *
 * Нужны: профиль DSH (React UMD, playwright-core) и браузер Playwright.
 * Пути можно переопределить: DSH_PROFILE_DIR, CHROME_PATH, PLAYWRIGHT_MODULE.
 * В этом окружении браузерные библиотеки лежат в ~/.local/browserlibs.
 * Chromium в headless-режиме требует установленных системных библиотек.
 */
import http from 'node:http';
import { existsSync, mkdirSync, readdirSync, statSync, createReadStream } from 'node:fs';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

import { catalogPayload, costUsd, nextOffPeakStart } from '../../src/pricing.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const PROFILE = process.env.DSH_PROFILE_DIR || join(process.env.HOME || '', '.dsh', 'profiles', 'web');
const PROFILE_PACKAGE = join(PROFILE, 'package.json');
const profileRequire = createRequire(PROFILE_PACKAGE);

const { chromium } = profileRequire(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const BROWSERLIBS = join(process.env.HOME || '', '.local', 'browserlibs', 'usr', 'lib', 'x86_64-linux-gnu');
if (existsSync(BROWSERLIBS) && !String(process.env.LD_LIBRARY_PATH || '').includes(BROWSERLIBS)) {
  process.env.LD_LIBRARY_PATH = [BROWSERLIBS, process.env.LD_LIBRARY_PATH].filter(Boolean).join(':');
}
const REACT_UMD = join(PROFILE, 'node_modules/react/umd/react.production.min.js');
const REACT_DOM_UMD = join(PROFILE, 'node_modules/react-dom/umd/react-dom.production.min.js');

const DRAFT =
  'Проанализируй все ветки хаба: статусы, незакоммиченные изменения и карточки задач. Собери сводку для планёрки, отметь риски и предложи, что взять в работу на неделе.';
const OPENAI_DRAFT =
  'Проведи глубокий аудит репозитория: архитектура, тесты, обработка ошибок и производительность. Подготовь список находок с приоритетами и план исправлений на неделю.';
const CONTEXT_TOKENS = 624500;

function findChrome() {
  if (process.env.CHROME_PATH && existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH;
  try {
    const expected = chromium.executablePath();
    if (expected && existsSync(expected)) return expected;
  } catch {
    // playwright-core может быть без установленного браузера
  }
  const cache = process.env.PLAYWRIGHT_BROWSERS_PATH || join(process.env.HOME || '', '.cache', 'ms-playwright');
  if (!existsSync(cache)) return null;
  const entries = readdirSync(cache).sort().reverse();
  for (const entry of entries) {
    if (!entry.startsWith('chromium_headless_shell-')) continue;
    const candidate = join(cache, entry, 'chrome-headless-shell-linux64', 'chrome-headless-shell');
    if (existsSync(candidate)) return candidate;
  }
  for (const entry of entries) {
    if (!entry.startsWith('chromium-')) continue;
    const candidate = join(cache, entry, 'chrome-linux64', 'chrome');
    if (existsSync(candidate)) return candidate;
    const candidateHeadless = join(cache, entry, 'chrome-linux', 'chrome');
    if (existsSync(candidateHeadless)) return candidateHeadless;
  }
  return null;
}

function buildData({
  scene,
  theme,
  now,
  widgetOpen,
  widgetTab,
  provider = 'deepseek-official',
  model = 'deepseek-v4-pro',
  contextTokens = CONTEXT_TOKENS,
  contextLabel,
  mockChat = 'deepseek',
  mockTitle,
  draft,
}) {
  const nowMs = Date.parse(now);
  const isOpenAi = provider === 'openai';
  const catalog = catalogPayload(nowMs, { usdRub: 80.42, usdRubAsOf: '2026-12-21', usdRubSource: 'cbr' });
  catalog.defaults = { warnTokens: 40000, warnUsd: 0.05, expectedOutputTokens: 8000 };
  const startedAt = nowMs - 420000;
  const endedAt = nowMs - 60000;
  const contextWindow = isOpenAi ? 272000 : 1000000;
  const turnTokens = isOpenAi
    ? { inputTokens: 18450, cacheReadTokens: 512300, cacheWriteTokens: 12000, outputTokens: 3120 }
    : { inputTokens: 18450, cacheReadTokens: 512300, cacheWriteTokens: 0, outputTokens: 3120 };
  const turnTotal = Object.values(turnTokens).reduce((sum, value) => sum + value, 0);
  const turnCost = costUsd(model, turnTokens, isOpenAi ? 'standard-short' : 'peak') ?? 0;
  const stateTokens = { inputTokens: 86400, cacheReadTokens: 5140000, outputTokens: 61200, cacheWriteTokens: 0 };
  return {
    scene,
    theme,
    now: nowMs,
    widgetOpen: Boolean(widgetOpen),
    widgetTab: widgetTab || 'deepseek',
    draft: draft || (mockChat === 'openai' ? OPENAI_DRAFT : DRAFT),
    modelId: model,
    contextLabel: contextLabel || (isOpenAi ? `${Math.round(contextTokens / 1000)}k / 272K` : '624.5k / 1.0M'),
    mockChat,
    mockTitle: mockTitle || (mockChat === 'openai' ? 'Ревью PR #482' : 'Проверка веток хаба'),
    turnNumber: 7,
    scheduleAt: new Date(nextOffPeakStart(nowMs + 5000)).toISOString(),
    pressure: {
      pressureTokens: Math.round(contextTokens * 0.99),
      projectedTokens: contextTokens,
      contextWindow,
    },
    usage: {
      uncachedInputTokens: stateTokens.inputTokens,
      outputTokens: stateTokens.outputTokens,
      cacheReadTokens: stateTokens.cacheReadTokens,
      cacheWriteTokens: stateTokens.cacheWriteTokens,
    },
    catalog,
    state: {
      ok: true,
      sessionId: 'preview-session',
      provider,
      model,
      modelKnown: true,
      requests: 12,
      pricedRequests: 12,
      unpricedRequests: 0,
      priced: true,
      peakRequests: isOpenAi ? 0 : 9,
      offPeakRequests: isOpenAi ? 0 : 3,
      standardRequests: isOpenAi ? 12 : 0,
      tokens: stateTokens,
      totalTokens: stateTokens.inputTokens + stateTokens.cacheReadTokens + stateTokens.outputTokens + stateTokens.cacheWriteTokens,
      costUsd: costUsd(model, stateTokens, isOpenAi ? 'standard-short' : 'peak') ?? 0,
      startedAt,
      endedAt,
      context: {
        pressureTokens: Math.round(contextTokens * 0.99),
        projectedTokens: contextTokens,
        contextWindow,
      },
      serverNow: nowMs,
      isPeak: catalog.isPeak,
    },
    turn: {
      ok: true,
      sessionId: 'preview-session',
      turn: 7,
      provider,
      model,
      modelKnown: true,
      requests: 3,
      pricedRequests: 3,
      unpricedRequests: 0,
      priced: true,
      peakRequests: isOpenAi ? 0 : 3,
      offPeakRequests: 0,
      standardRequests: isOpenAi ? 3 : 0,
      tokens: turnTokens,
      totalTokens: turnTotal,
      costUsd: turnCost,
      startedAt,
      endedAt,
    },
  };
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
};

function serveRepo() {
  const server = http.createServer((req, res) => {
    try {
      const url = new URL(req.url || '/', 'http://local');
      const path = resolve(ROOT, `.${decodeURIComponent(url.pathname)}`);
      if (!path.startsWith(ROOT + sep)) throw new Error('outside');
      if (!existsSync(path) || !statSync(path).isFile()) throw new Error('missing');
      res.writeHead(200, { 'content-type': MIME[extname(path).toLowerCase()] || 'application/octet-stream' });
      createReadStream(path).pipe(res);
    } catch {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('not found');
    }
  });
  return new Promise((accept) => {
    server.listen(0, '127.0.0.1', () => accept({ server, base: `http://127.0.0.1:${server.address().port}` }));
  });
}

async function shoot(browser, base, spec) {
  const context = await browser.newContext({
    viewport: spec.viewport,
    deviceScaleFactor: spec.dsf || 1,
    timezoneId: 'Europe/Moscow',
    locale: 'ru-RU',
    colorScheme: spec.theme,
  });
  const page = await context.newPage();
  const data = buildData(spec);
  await page.addInitScript(
    ({ data, nowMs }) => {
      window.__PREVIEW__ = data;
      window.__TUD_DEF__ = null;
      window.__ModuleLoader__ = { load(definition) { window.__TUD_DEF__ = definition; } };
      const RealDate = Date;
      class FakeDate extends RealDate {
        constructor(...args) {
          if (args.length === 0) super(nowMs);
          else super(...args);
        }
        static now() { return nowMs; }
      }
      window.Date = FakeDate;
      const json = (payload, status = 200) =>
        Promise.resolve(new Response(JSON.stringify(payload), { status, headers: { 'content-type': 'application/json' } }));
      window.fetch = (input) => {
        const url = typeof input === 'string' ? input : input?.url || '';
        if (url.includes('/token-usage-dekport/api/catalog')) return json(data.catalog);
        if (url.includes('/token-usage-dekport/api/state')) return json(data.state);
        if (url.includes('/token-usage-dekport/api/turn')) return json(data.turn);
        if (url.includes('/token-usage-dekport/api/schedule')) return json({ ok: true, scheduledAt: data.scheduleAt });
        return json({ ok: false, error: `not found: ${url}` }, 404);
      };
      try {
        localStorage.setItem('dsh-token-usage-dekport.open', data.widgetOpen ? '1' : '0');
        localStorage.setItem('dsh-token-usage-dekport.tab', data.widgetTab || 'deepseek');
      } catch {
        // file:// или приватный режим
      }
    },
    { data, nowMs: data.now },
  );

  await page.goto(`${base}/docs/preview/index.html`);
  await page.addScriptTag({ path: REACT_UMD });
  await page.addScriptTag({ path: REACT_DOM_UMD });
  await page.addScriptTag({ path: join(ROOT, 'client.js') });
  await page.addScriptTag({ path: join(ROOT, 'docs/preview/preview.js') });

  if (spec.waitFor) await page.waitForSelector(spec.waitFor, { timeout: 15000 });
  await page.waitForTimeout(700);

  const file = join(ROOT, spec.outDir || 'docs/screenshots', spec.file);
  if (spec.file === 'icon-256.png') {
    await page.addStyleTag({ content: 'html,body{background:transparent !important}' });
    await page.screenshot({ path: file, omitBackground: true });
  } else if (spec.clipTo) {
    const box = await page.locator(spec.clipTo).first().boundingBox();
    if (!box) throw new Error(`нет элемента ${spec.clipTo} для ${spec.file}`);
    const pad = spec.padding ?? 24;
    const clip = {
      x: Math.max(0, box.x - pad),
      y: Math.max(0, box.y - pad),
      width: Math.min(spec.viewport.width - Math.max(0, box.x - pad), box.width + pad * 2),
      height: Math.min(spec.viewport.height - Math.max(0, box.y - pad), box.height + pad * 2),
    };
    await page.screenshot({ path: file, clip });
  } else {
    await page.screenshot({ path: file });
  }
  await context.close();
  console.log(`ok   ${spec.file}`);
}

async function main() {
  mkdirSync(join(ROOT, 'docs/screenshots'), { recursive: true });
  const chrome = findChrome();
  if (!chrome) {
    console.error('Не найден Chromium: задай CHROME_PATH');
    process.exitCode = 1;
    return;
  }
  const { server, base } = await serveRepo();
  const browser = await chromium.launch({
    executablePath: chrome,
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--force-color-profile=srgb', '--hide-scrollbars'],
  });
  try {
    const apps = { viewport: { width: 1440, height: 900 } };
    await shoot(browser, base, {
      file: 'app.png',
      scene: 'widget',
      theme: 'dark',
      now: '2026-12-21T09:10:00Z',
      widgetOpen: true,
      dsf: 1.5,
      viewport: apps.viewport,
      waitFor: '.tud-panel',
    });
    await shoot(browser, base, {
      file: 'widget.png',
      scene: 'widget',
      theme: 'dark',
      now: '2026-12-21T09:10:00Z',
      widgetOpen: true,
      dsf: 2,
      viewport: apps.viewport,
      clipTo: '.tud-root',
      padding: 26,
      waitFor: '.tud-panel',
    });
    await shoot(browser, base, {
      file: 'widget-offpeak.png',
      scene: 'widget',
      theme: 'light',
      now: '2026-12-21T10:30:00Z',
      widgetOpen: true,
      dsf: 2,
      viewport: apps.viewport,
      clipTo: '.tud-root',
      padding: 26,
      waitFor: '.tud-panel',
    });
    await shoot(browser, base, {
      file: 'openai.png',
      scene: 'widget',
      theme: 'dark',
      now: '2026-12-21T09:10:00Z',
      widgetOpen: true,
      widgetTab: 'openai',
      dsf: 2,
      viewport: apps.viewport,
      clipTo: '.tud-root',
      padding: 26,
      waitFor: '.tud-panel',
    });
    await shoot(browser, base, {
      file: 'reminder.png',
      scene: 'chat',
      theme: 'dark',
      now: '2026-12-21T09:10:00Z',
      widgetOpen: false,
      dsf: 2,
      viewport: { width: 980, height: 820 },
      waitFor: '.tud-chatcard',
    });
    await shoot(browser, base, {
      file: 'openai-chat.png',
      scene: 'chat',
      theme: 'dark',
      now: '2026-12-21T09:10:00Z',
      widgetOpen: false,
      provider: 'openai',
      model: 'gpt-6.3-astra',
      contextTokens: 180000,
      mockChat: 'openai',
      dsf: 2,
      viewport: { width: 980, height: 820 },
      waitFor: '.tud-chatcard',
    });
    await shoot(browser, base, {
      file: 'hero.png',
      scene: 'hero',
      theme: 'dark',
      now: '2026-12-21T09:10:00Z',
      widgetOpen: true,
      dsf: 1,
      viewport: { width: 1600, height: 620 },
      waitFor: '.tud-panel',
    });
    await shoot(browser, base, {
      file: 'icon-256.png',
      scene: 'icon',
      theme: 'dark',
      now: '2026-12-21T09:10:00Z',
      widgetOpen: false,
      dsf: 1,
      viewport: { width: 256, height: 256 },
      outDir: 'docs',
      waitFor: '.icon-stage img',
    });
  } finally {
    await browser.close();
    server.close();
  }
}

await main();
