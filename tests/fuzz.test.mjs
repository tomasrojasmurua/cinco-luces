import test from 'node:test';
import assert from 'node:assert/strict';
import { applyAction, createGame, RuleError, viewFor } from '../src/core/game.js';
import { possibleHands } from '../src/core/deduction.js';
import { createRng } from '../src/core/rng.js';
import { packet } from '../src/net/mqtt.js';

const JUNK = [null, undefined, {}, 'x', 7, { type: 'x' }, { type: 'reveal' }, { type: 'reveal', color: 'length' }, { type: 'reveal', color: 9 },
  { type: 'sort' }, { type: 'sort', tile: 99 }, { type: 'compare', tile: 1, slot: 'length' }, { type: 'compare', tile: 1, slot: -1 },
  { type: 'call' }, { type: 'call', numbers: null }, { type: 'call', numbers: [1, 2, 3, 4, 'a'] }];

function check(state) {
  const all = [...state.supply.flat(), ...state.pool, ...state.racks.flatMap((r) => [...r.tiles, ...r.sorted.flat(), ...r.compared.flat().map((c) => c.tile)])];
  assert.equal(all.length, 60);
  assert.equal(new Set(all).size, 60, 'ningún farol se pierde ni se repite');
  if (state.phase !== 'over') assert.equal(state.racks[state.turn].status, 'playing');
  for (const rack of state.racks) {
    rack.sorted.forEach((stack, k) => stack.forEach((t) => assert.ok((k === 0 || rack.tiles[k - 1] < t) && (k === 5 || t < rack.tiles[k]))));
  }
}

test('miles de jugadas al azar, válidas y absurdas, nunca rompen la partida', () => {
  let ends = { final: 0, over: 0 };
  for (let seed = 1; seed <= 400; seed++) {
    const rng = createRng(seed);
    const pick = (list) => list[Math.floor(rng() * list.length)];
    let state = createGame(2 + (seed % 3), seed);
    while (state.phase !== 'over' && state.phase !== 'final') {
      for (const junk of JUNK) {
        assert.throws(() => applyAction(state, pick([state.turn, 0]), junk), RuleError, JSON.stringify(junk));
      }
      let action;
      if (rng() < 0.01) action = { type: 'call', numbers: [1, 2, 3, 4, 5] };
      else if (state.phase === 'reveal') action = { type: 'reveal', color: pick(state.supply.flatMap((s, c) => (s.length ? [c] : []))) };
      else if (state.phase === 'mark') action = { type: 'pass' };
      else action = rng() < 0.5 ? { type: 'sort', tile: pick(state.pool) } : { type: 'compare', tile: pick(state.pool), slot: Math.floor(rng() * 5) };
      state = applyAction(state, state.turn, action).state;
      check(state);
      state.racks.forEach((rack, seat) => {
        if (rack.status !== 'playing' || state.phase === 'over') return;
        assert.ok(possibleHands(viewFor(state, seat)).some((h) => h.join() === rack.tiles.join()));
      });
    }
    ends[state.phase] += 1;
    // Sin pistas se canta por turnos: siempre termina, aunque todos fallen.
    while (state.phase === 'final') {
      const before = state.turn;
      state = applyAction(state, state.turn, { type: 'call', numbers: [1, 2, 3, 4, 5] }).state;
      assert.ok(state.phase === 'over' || state.turn !== before);
      check(state);
    }
  }
  assert.ok(ends.final > 0 && ends.over > 0, JSON.stringify(ends));
});

test('los bytes MQTT coinciden con la especificación 3.1.1', () => {
  assert.deepEqual([...packet(0xc0, new Uint8Array(0))], [0xc0, 0]);
  assert.deepEqual([...packet(0x30, new Uint8Array(321)).slice(0, 3)], [0x30, 0xc1, 0x02]); // ejemplo 321 del estándar
});
