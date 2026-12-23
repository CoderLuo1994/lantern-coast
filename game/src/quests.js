// The task of the coast: take lantern oil from the harbor and light every landmark before dusk.
// It owns the clock, what is left, the passing messages and the win or lose state.

import { DAY_LENGTH, DELIVERIES } from './constants.js';

export const PLAYING = 0;
export const WON = 1;
export const DUSK = 2;

export function createQuests() {
  const total = DELIVERIES.length;
  const state = {
    time: DAY_LENGTH,
    lit: new Set(),
    oil: 1,
    status: PLAYING,
    messages: [],
    score: 0,
  };
  let messageAge = 0;

  function say(text) {
    state.messages.unshift({ text, age: 0 });
    state.messages = state.messages.slice(0, 3);
    messageAge = 0;
  }

  return {
    state,
    total,
    say,
    /** Seconds left, as mm:ss. */
    clock() {
      const t = Math.max(0, state.time);
      const m = Math.floor(t / 60);
      const s = Math.floor(t % 60);
      return `${m}:${String(s).padStart(2, '0')}`;
    },
    remaining() {
      return DELIVERIES.filter((id) => !state.lit.has(id));
    },
    isNext(id) {
      return this.remaining()[0] === id;
    },
    /** Lights a landmark if it is the next one due; returns true when it counted. */
    light(id) {
      if (state.status !== PLAYING) return false;
      if (state.lit.has(id)) {
        say('already lit');
        return false;
      }
      if (!this.isNext(id)) {
        say(`not yet: light ${this.remaining()[0] ?? ''} first`);
        return false;
      }
      state.lit.add(id);
      state.score += 100;
      if (state.lit.size === total) {
        state.status = WON;
        say('every lantern burns: the coast is lit!');
      } else {
        say(`lantern lit (${state.lit.size}/${total})`);
      }
      return true;
    },
    /** Advances the clock and message ages. */
    tick(dt) {
      if (state.status !== PLAYING) return;
      state.time -= dt;
      if (state.time <= 0) {
        state.time = 0;
        state.status = DUSK;
        say('dusk fell: the lanterns went out');
      }
      for (const m of state.messages) m.age += dt;
      messageAge += dt;
    },
    /** Picks up oil at the harbor; keeps a small reserve so a lost delivery is not fatal. */
    refill() {
      if (state.oil < 3) {
        state.oil += 1;
        say('took another flask of oil');
      } else {
        say('your pack is full');
      }
    },
    reset() {
      state.time = DAY_LENGTH;
      state.lit.clear();
      state.oil = 1;
      state.status = PLAYING;
      state.messages = [];
      state.score = 0;
      messageAge = 0;
    },
  };
}
