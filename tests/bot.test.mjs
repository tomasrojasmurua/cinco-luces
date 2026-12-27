import test from 'node:test';
import assert from 'node:assert/strict';
import { applyAction, createGame, viewFor } from '../src/core/game.js';
import { possibleHands } from '../src/core/deduction.js';
import { chooseCall, chooseMove } from '../src/ai/bot.js';
import { createRng } from '../src/core/rng.js';

/** Juega una partida completa; cada bot canta cuando está seguro. */
function play(levels, seed) {
  const rng = createRng(seed ^ 0xabc);
  let state = createGame(levels.length, seed);
  while (state.phase !== 'over') {
    const seat = state.turn;
    const view = viewFor(state, seat);
    const truth = state.racks[seat].tiles.join();
    assert.ok(possibleHands(view).some((h) => h.join() === truth), 'la mano real siempre es posible');
    const action = chooseCall(view, levels[seat], rng) ?? chooseMove(view, levels[seat], rng);
    state = applyAction(state, seat, action).state;
    assert.ok(state.turnCount < 200);
  }
  return state;
}

test('las partidas entre bots siempre terminan y la dificultad importa', () => {
  const wins = [0, 0];
  let turns = 0;
  for (let seed = 1; seed <= 120; seed++) {
    const flip = seed % 2;
    const result = play(flip ? [0, 2] : [2, 0], seed);
    wins[flip ? result.winner : 1 - result.winner] += 1;
    turns += result.turnCount;
  }
  console.log(`fácil ${wins[0]} · experto ${wins[1]} · turnos medios ${(turns / 120).toFixed(1)}`);
  assert.ok(wins[1] > wins[0] * 2);
});

test('mesas de 3 y 4', () => {
  let turns = 0;
  for (let seed = 1; seed <= 40; seed++) turns += play([1, 2, 0, 1].slice(0, 3 + (seed % 2)), seed).turnCount;
  console.log(`turnos medios ${(turns / 40).toFixed(1)}`);
});
