// Headless browser smoke test: loads the game, clicks Play,
// plays cards, ends turns, uses keyboard shortcuts, and fails
// on any console error or uncaught exception.

import { spawn } from 'node:child_process';

const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`;
const PORT = 19222;
const GAME_URL = 'http://localhost:18080/?seed=7';

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${PORT}`, '--window-size=1280,720', 'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function pageSocketUrl() {
  for (let i = 0; i < 40; i += 1) {
    try {
      const res = await fetch(`http://localhost:${PORT}/json/list`);
      const targets = await res.json();
      const page = targets.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch { /* chrome not up yet */ }
    await sleep(250);
  }
  throw new Error('chrome debugging port never came up');
}

const ws = new WebSocket(await pageSocketUrl());
await new Promise((r) => ws.addEventListener('open', r, { once: true }));

let nextId = 1;
const pending = new Map();
const problems = [];
ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg);
    pending.delete(msg.id);
  }
  if (msg.method === 'Runtime.exceptionThrown') {
    problems.push(`exception: ${msg.params.exceptionDetails.text}`);
  }
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    problems.push(`console.error: ${msg.params.args.map((a) => a.value ?? a.description).join(' ')}`);
  }
  if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
    problems.push(`log: ${msg.params.entry.text}`);
  }
});

function send(method, params = {}) {
  const id = nextId++;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve) => pending.set(id, resolve));
}

async function evaluate(expression) {
  const msg = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (msg.result.exceptionDetails) throw new Error(msg.result.exceptionDetails.text);
  return msg.result.result.value;
}

await send('Page.enable');
await send('Runtime.enable');
await send('Log.enable');
await send('Page.navigate', { url: GAME_URL });
await sleep(1500);

const titleSeen = await evaluate(`document.body.innerText.includes('EMBER LEDGER') && !!document.querySelector('[data-action="play"]')`);
console.log('title screen with Play button:', titleSeen);

await evaluate(`document.querySelector('[data-action="play"]').click()`);
await sleep(300);
const duelSeen = await evaluate(`!!document.querySelector('.screen-duel') && document.querySelectorAll('.card-hand').length`);
console.log('duel screen hand cards:', duelSeen);

const bossHpBefore = await evaluate(`document.querySelector('.boss-panel .hp-numbers').textContent`);
await evaluate(`document.querySelector('.card-hand').click()`);
await sleep(200);
await evaluate(`document.dispatchEvent(new KeyboardEvent('keydown', { key: '1', bubbles: true }))`);
await sleep(200);
const bossHpAfterPlay = await evaluate(`document.querySelector('.boss-panel .hp-numbers').textContent`);
console.log(`boss HP before play: ${bossHpBefore} -> after plays: ${bossHpAfterPlay}`);

await evaluate(`document.querySelector('[data-action="end-turn"]').click()`);
await sleep(300);
const afterTurn = await evaluate(`({
  playerHp: document.querySelector('.player-stats .hp-numbers').textContent,
  hand: document.querySelectorAll('.card-hand').length,
  log: document.querySelector('.log-box').innerText.slice(0, 80),
})`);
console.log('after end turn:', JSON.stringify(afterTurn));

await evaluate(`document.querySelector('[data-action="shield-mode"]').click()`);
await sleep(150);
await evaluate(`document.querySelector('.card-hand').click()`);
await sleep(200);
const shieldText = await evaluate(`document.querySelector('.player-chips').innerText`);
console.log('after shield discard, chips:', shieldText.replace(/\n/g, ' | '));

await evaluate(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'h', bubbles: true }))`);
await sleep(200);
const helpSeen = await evaluate(`!!document.querySelector('.help-card')`);
console.log('help overlay opens:', helpSeen);

console.log('console problems:', problems.length);
problems.forEach((p) => console.log(' -', p));

ws.close();
chrome.kill();
process.exit(problems.length === 0 && titleSeen && duelSeen >= 5 ? 0 : 1);
