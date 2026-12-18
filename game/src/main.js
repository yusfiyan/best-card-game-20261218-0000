// EMBER LEDGER entry point: wires engine, rendering, and input
// together, fits the 1280x720 stage to the window, and honours
// ?shot= staging for screenshots.

import { createRun } from './engine.js';
import { renderScreen } from './render.js';
import { createUiState, handleCardClick, handleActionClick, handleKey } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
const shotName = params.get('shot');

let seed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : 7;
let state;
let ui;

if (shotName) {
  ({ state, ui } = stageShot(shotName, seed));
} else {
  state = createRun(seed);
  ui = createUiState();
}

const app = document.getElementById('app');
app.innerHTML = '<div class="stage" id="stage"></div>';
const stage = document.getElementById('stage');

export function fitStageToWindow() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  stage.style.transform = `scale(${scale})`;
}

export function drawScreen() {
  stage.innerHTML = renderScreen(state, ui);
  fitStageToWindow();
}

function restartRun() {
  seed += 1;
  state = createRun(seed);
  ui = createUiState();
  ui.screen = 'game';
  drawScreen();
}

stage.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action]');
  if (!target) return;
  const action = target.dataset.action;
  if (action === 'card') {
    handleCardClick(state, ui, Number(target.dataset.index));
  } else {
    const signal = handleActionClick(state, ui, action);
    if (signal === 'restart') {
      restartRun();
      return;
    }
  }
  drawScreen();
});

window.addEventListener('keydown', (event) => {
  if (event.key === ' ') event.preventDefault();
  const signal = handleKey(state, ui, event.key);
  if (signal === 'restart') {
    restartRun();
    return;
  }
  drawScreen();
});

window.addEventListener('resize', fitStageToWindow);

drawScreen();
