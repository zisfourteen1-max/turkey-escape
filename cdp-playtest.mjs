// Real playtest + screenshots for Gobble Dash via CDP.
// Launches headless Chrome, opens the game, and plays it with genuine
// Input.dispatchKeyEvent key presses, steering by reading window.__game state.
// Then takes the 4 screenshots from shots.json via the game's ?shot= scenes.
// Exits 0 only if: title -> play -> end (caught or escaped) -> restart all happen
// with zero console errors/exceptions, and all 4 screenshots are written.
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const CHROME = process.env.HOME + '/workspace/work/makefun-fps/chrome-linux64/chrome';
const PORT = 9224;
const BASE = 'http://localhost:8080/';
const SHOTS = JSON.parse(readFileSync(new URL('./shots.json', import.meta.url), 'utf8'));
const SHOT_DIR = new URL('./screenshots/', import.meta.url).pathname;
const TIMEOUT_MS = 300_000;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];
const log = (...a) => console.log(`[${new Date().toISOString().slice(11, 19)}]`, ...a);

const chrome = spawn(CHROME, [
  '--headless=new', '--no-sandbox', '--disable-dev-shm-usage',
  '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
  // The headless window loses 143 px to its own chrome: 863 here gives a
  // 1280x720 viewport, so screenshots come out exactly 1280x720.
  '--window-size=1280,863', `--remote-debugging-port=${PORT}`, 'about:blank',
], { stdio: 'ignore' });

let ws;
let msgId = 0;
const pending = new Map();
const held = new Set();

async function waitForDebugger() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (res.ok) return;
    } catch { /* not up yet */ }
    await sleep(500);
  }
  throw new Error('chrome debugger never came up');
}

async function connect(url) {
  await waitForDebugger();
  const res = await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' });
  if (!res.ok) throw new Error('/json/new failed: ' + res.status);
  const target = await res.json();
  log('target opened:', target.url);
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = reject;
  });
  socket.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
    } else if (msg.method === 'Runtime.exceptionThrown') {
      errors.push('exception: ' + JSON.stringify(msg.params.exceptionDetails).slice(0, 500));
    } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      errors.push('console.error: ' + JSON.stringify(msg.params.args).slice(0, 500));
    } else if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
      errors.push('log.error: ' + msg.params.entry.text + ' ' + (msg.params.entry.url || ''));
    }
  };
  const send = (method, params = {}) => new Promise((resolve) => {
    const id = ++msgId;
    pending.set(id, resolve);
    socket.send(JSON.stringify({ id, method, params }));
  });
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Page.enable');
  return { send, socket, targetId: target.id };
}

const KEYCODES = {
  Space: 32, ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39,
  ShiftLeft: 16, KeyR: 82, KeyP: 80, KeyH: 72,
};
const KEYVALUES = {
  Space: ' ', ArrowUp: 'ArrowUp', ArrowDown: 'ArrowDown',
  ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight',
  ShiftLeft: 'Shift', KeyR: 'r', KeyP: 'p', KeyH: 'h',
};

async function key(send, code, type) {
  await send('Input.dispatchKeyEvent', {
    type, code, key: KEYVALUES[code] ?? code,
    windowsVirtualKeyCode: KEYCODES[code] ?? 0, nativeVirtualKeyCode: KEYCODES[code] ?? 0,
  });
}
async function keyDown(send, code) {
  if (held.has(code)) return;
  held.add(code);
  await key(send, code, 'keyDown');
}
async function keyUp(send, code) {
  if (!held.has(code)) return;
  held.delete(code);
  await key(send, code, 'keyUp');
}
async function tap(send, code) {
  await keyDown(send, code);
  await sleep(80);
  await keyUp(send, code);
}

async function evalJs(send, expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true });
  return r.result?.result?.value ?? null;
}

async function getState(send) {
  return evalJs(send, `(() => { const g = window.__game; if (!g) return null;
    return { screen: g.screen, score: g.score, dist: g.distance, lives: g.lives,
      pursuit: g.pursuit, stage: g.stage, escaped: g.escaped, caught: g.caught }; })()`);
}

async function closeTarget(targetId) {
  try {
    await fetch(`http://127.0.0.1:${PORT}/json/close/${targetId}`);
  } catch { /* ignore */ }
}

async function main() {
  // ---- Part 1: real playtest with keyboard ----
  const play = await connect(BASE + '?seed=42');
  const send = play.send;
  await sleep(2500);
  const t0 = Date.now();
  let sawTitle = false;
  let sawPlay = false;
  let sawOver = false;
  let sawRestart = false;
  let maxDist = 0;
  let maxScore = 0;
  let lastJump = 0;
  let endKind = '';

  while (Date.now() - t0 < TIMEOUT_MS) {
    const s = await getState(send);
    if (!s) { await sleep(500); continue; }
    if (s.screen === 'title') sawTitle = true;
    if (s.screen === 'play') sawPlay = true;
    maxDist = Math.max(maxDist, s.dist);
    maxScore = Math.max(maxScore, s.score);
    if (s.screen === 'over' && !sawOver) {
      sawOver = true;
      endKind = s.escaped ? 'ESCAPED' : 'CAUGHT';
      log('END SCREEN:', endKind, JSON.stringify(s));
      await sleep(600);
      await tap(send, 'KeyR');
      await sleep(800);
      const s2 = await getState(send);
      if (s2 && s2.screen === 'play') {
        sawRestart = true;
        log('RESTART OK:', JSON.stringify(s2));
      }
      break;
    }
    if (s.screen === 'title') {
      await tap(send, 'Space');
      await sleep(300);
      continue;
    }
    if (s.screen === 'paused') {
      await tap(send, 'KeyP');
      await sleep(300);
      continue;
    }
    // Playing: hop rhythmically, dash when the farmer closes in.
    const now = Date.now();
    if (now - lastJump > 900) {
      lastJump = now;
      await tap(send, 'Space');
    }
    if (s.pursuit > 65) await keyDown(send, 'ShiftLeft');
    else await keyUp(send, 'ShiftLeft');
    await sleep(120);
  }
  for (const code of [...held]) await keyUp(send, code);
  log('PLAYTEST: title', sawTitle, 'play', sawPlay, 'over', sawOver, endKind,
    'restart', sawRestart, 'maxDist', maxDist, 'maxScore', maxScore);
  log('CONSOLE ERRORS:', errors.length ? errors : 'none');
  const playOk = sawTitle && sawPlay && sawOver && sawRestart && maxDist > 200 && errors.length === 0;
  log(playOk ? 'PLAYTEST PASS' : 'PLAYTEST FAIL');
  play.socket.close();
  await closeTarget(play.targetId);
  await sleep(500);

  // ---- Part 2: screenshots from the staged ?shot= scenes ----
  let shotsOk = true;
  for (const shot of SHOTS) {
    const tab = await connect(BASE + shot.query);
    const s2 = tab.send;
    let ready = false;
    for (let i = 0; i < 40; i += 1) {
      await sleep(250);
      if (await evalJs(s2, 'window.__shotReady === true')) { ready = true; break; }
    }
    if (!ready) {
      log('SHOT NOT READY:', shot.name);
      shotsOk = false;
      tab.socket.close();
      await closeTarget(tab.targetId);
      continue;
    }
    await sleep(300);
    const shot2 = await s2('Page.captureScreenshot', { format: 'jpeg', quality: 88 });
    const data = shot2.result?.data;
    if (!data) {
      log('SHOT CAPTURE FAILED:', shot.name);
      shotsOk = false;
    } else {
      writeFileSync(SHOT_DIR + shot.name, Buffer.from(data, 'base64'));
      log('SHOT SAVED:', shot.name);
    }
    tab.socket.close();
    await closeTarget(tab.targetId);
    await sleep(400);
  }

  log(shotsOk && playOk ? 'ALL PASS' : 'FAILURES PRESENT');
  try { ws?.close(); } catch { /* ignore */ }
  chrome.kill();
  process.exit(playOk && shotsOk ? 0 : 1);
}

main().catch((err) => {
  console.error('playtest driver error:', err);
  try { chrome.kill(); } catch { /* already dead */ }
  process.exit(2);
});
