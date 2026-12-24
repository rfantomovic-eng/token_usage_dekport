/** Отрисовка виджета через react-dom/server (React берётся из профиля DSH). */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const PROFILE = process.env.DSH_PROFILE_DIR || join(process.env.HOME || '', '.dsh', 'profiles', 'web');
const require = createRequire(join(PROFILE, 'package.json'));

let React;
let renderToString;
try {
  React = require('react');
  renderToString = require('react-dom/server').renderToString;
} catch {
  console.log('skip: React из профиля DSH недоступен');
  process.exit(0);
}

const storage = new Map();
const listeners = () => () => {};
globalThis.window = {
  __ModuleLoader__: { load: (definition) => (globalThis.__captured = definition) },
  localStorage: {
    getItem: (key) => (storage.has(key) ? storage.get(key) : null),
    setItem: (key, value) => storage.set(key, String(value)),
  },
  addEventListener: listeners,
  removeEventListener: listeners,
  dispatchEvent: () => true,
};
globalThis.document = {
  head: { appendChild() {} },
  createElement: () => ({ dataset: {}, style: {}, textContent: '', remove() {} }),
  addEventListener() {},
  removeEventListener() {},
};
globalThis.CustomEvent = class CustomEvent {
  constructor(type, init) {
    this.type = type;
    this.detail = init?.detail;
  }
};

const source = readFileSync(join(ROOT, 'client.js'), 'utf8');
new Function('window', 'module', 'exports', 'require', source)(
  globalThis.window,
  { exports: {} },
  {},
  (name) => (name === 'react' ? React : require(name)),
);
const captured = globalThis.__captured;
const plugin = captured.factory((name) => (name === 'react' ? React : require(name)));
const services = { locale: { getSnapshot: () => ({ active: 'ru' }), subscribe: () => () => {} } };

const widget = renderToString(React.createElement(plugin.__components.Widget, { services }));
assert.match(widget, /tud-pill/);
assert.match(widget, /tud-root/);

const selectorHook = (selector) => {
  if (typeof selector !== 'function') throw new Error('standard selector hook called without a selector');
  return selector({ draft: '' });
};
const slotProps = { sessionId: 's', useInput: selectorHook, useProjection: () => undefined, input: { draft: '' } };
const Composer = () => plugin.__components.Composer({ services, slotProps });
const Tail = () => plugin.__components.TurnTail({ services, slotProps: { ...slotProps, turn: { turn: 1 } } });
assert.equal(renderToString(React.createElement(Composer)), '');
assert.equal(renderToString(React.createElement(Tail)), '');
const Schedule = () => plugin.__components.Schedule({
  services,
  slotProps: { ...slotProps, inputActions: { setDraft() {}, submit() {} } },
});
assert.equal(renderToString(React.createElement(Schedule)), '');
const indicator = renderToString(React.createElement(plugin.__components.Indicator, { services }));
assert.match(indicator, /tud-header-dot/);

console.log('ok   Widget / Composer / TurnTail / Schedule / Indicator отрисованы без ошибок');
