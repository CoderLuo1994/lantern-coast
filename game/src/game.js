// Boot and the one loop: input every frame, the world in fixed steps, then the view. Four screens:
// title, play, paused (with the map) and over, and the interactions that join them.

import { BEST_KEY, STEP } from './constants.js';
import { createControls, ACTION_CONFIRM, ACTION_MAP, ACTION_PAUSE } from './controls.js';
import { createTerrain } from './terrain.js';
import { createTraveler, FOOT } from './travelers.js';
import { createPickups } from './pickups.js';
import { createQuests, DUSK, PLAYING, WON } from './quests.js';
import { createSound } from './sound.js';
import { createView, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './view.js';
import { applyShot } from './scenes.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const terrain = createTerrain(seed);
const pickups = createPickups(seed, terrain);
const view = createView(canvas);
const controls = createControls(canvas);
const sound = createSound();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function runGame() {
  const harbor = terrain.markById.get('harbor');
  const traveler = createTraveler(terrain, harbor);
  const quests = createQuests();
  let screen = SCREEN_TITLE;
  let showMap = false;
  let accumulator = 0;
  let last = performance.now();
  let clock = 0;
  let best = readBest();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    quests.reset();
    traveler.state.x = harbor.x * 32 + 16;
    traveler.state.y = harbor.y * 32 + 16;
    traveler.state.mode = FOOT;
    traveler.state.shells = 0;
    traveler.state.carried = 0;
    pickups.reset();
    for (const v of traveler.vehicles) v.taken = false;
    accumulator = 0;
    screen = SCREEN_PLAY;
    quests.say('light the lanterns before dusk: E at a landmark');
    announce('Playing. Light every lantern before dusk.');
  }

  function interact() {
    if (screen !== SCREEN_PLAY || quests.state.status !== PLAYING) return;
    sound.unlock();
    const near = traveler.vehicleNear();
    if (near) {
      const what = traveler.mount(near);
      if (what.startsWith('boarded')) sound.pickup();
      else sound.wrong();
      quests.say(what);
      announce(`${traveler.modeName()}.`);
      return;
    }
    if (traveler.state.mode !== FOOT) {
      const what = traveler.dismount();
      quests.say(what);
      announce(`${traveler.modeName()}.`);
      return;
    }
    const mark = traveler.markNear();
    if (mark) {
      if (mark.id === 'harbor' && quests.state.lit.has('harbor')) {
        quests.refill();
        sound.pickup();
        return;
      }
      if (quests.light(mark.id)) sound.light();
      else sound.wrong();
      announce(quests.state.messages[0]?.text ?? '');
      return;
    }
    quests.say('nothing here to use');
  }

  function handleActions() {
    const actions = controls.takeActions();
    if (actions & ACTION_CONFIRM) sound.unlock();
    if (screen === SCREEN_TITLE && actions & ACTION_CONFIRM) startGame();
    else if (screen === SCREEN_OVER && actions & ACTION_CONFIRM) startGame();
    else if (screen === SCREEN_PLAY) {
      if (actions & ACTION_PAUSE) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      }
      if (actions & ACTION_MAP) showMap = !showMap;
    } else if (screen === SCREEN_PAUSED) {
      if (actions & ACTION_MAP) showMap = !showMap;
      if (actions & (ACTION_PAUSE | ACTION_CONFIRM)) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
  }

  function step(dt) {
    clock += dt;
    if (screen === SCREEN_TITLE) {
      quests.tick(0);
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    traveler.step(dt, controls.move());
    const got = pickups.collect(traveler.state.x, traveler.state.y);
    if (got > 0) {
      traveler.state.shells += got;
      sound.pickup();
    }
    quests.tick(dt);
    if (quests.state.status === WON) {
      sound.win();
      const score = quests.state.score + Math.round(quests.state.time) * 2;
      if (score > best) {
        best = score;
        saveBest(best);
      }
      screen = SCREEN_OVER;
      announce(`You lit the coast! Score ${score}.`);
    } else if (quests.state.status === DUSK) {
      sound.lose();
      screen = SCREEN_OVER;
      announce(`Dusk fell. ${quests.state.lit.size} of ${quests.total} lanterns lit.`);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    accumulator += dt;
    handleActions();
    let first = true;
    while (accumulator >= STEP) {
      if (first && controls.interactHeld() && screen === SCREEN_PLAY) interact();
      first = false;
      step(STEP);
      accumulator -= STEP;
    }
    view.draw({ terrain, traveler, quests, pickups, screen, showMap, time: clock });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Lantern Coast. Press Space to start.');
  // ?play=1 starts at once, for screenshots and play-testing without a key press.
  if (params.get('play') === '1') startGame();
  const shot = params.get('shot');
  if (shot) {
    startGame();
    applyShot(shot === 'map' ? 'play' : shot, { traveler, quests, terrain });
    if (shot === 'end') screen = SCREEN_OVER;
    if (shot === 'map') {
      screen = SCREEN_PAUSED;
      showMap = true;
    }
  }
  requestAnimationFrame(frame);
}

runGame();
