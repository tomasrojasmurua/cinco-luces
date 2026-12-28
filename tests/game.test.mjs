import test from 'node:test';
import assert from 'node:assert/strict';
import { applyAction, createGame, notchFor, viewFor } from '../src/core/game.js';
import { colorOf, sparksOf, tilesOfColor } from '../src/core/tiles.js';

const code = (expected) => (error) => error.code === expected;

test('60 faroles: 12 por color y 4 de cada cantidad de chispas por color', () => {
  for (let color = 0; color < 5; color++) {
    const tiles = tilesOfColor(color);
    assert.equal(tiles.length, 12);
    assert.ok(tiles.every((n) => colorOf(n) === color));
    for (const sparks of [1, 2, 3]) assert.equal(tiles.filter((n) => sparksOf(n) === sparks).length, 4);
  }
});

test('la preparación reparte un farol de cada color y no pierde ninguno', () => {
  for (const players of [2, 3, 4]) {
    const g = createGame(players, 7);
    for (const rack of g.racks) {
      assert.equal(new Set(rack.tiles.map(colorOf)).size, 5);
      assert.deepEqual(rack.tiles, [...rack.tiles].sort((a, b) => a - b));
    }
    assert.equal(new Set(g.pool.map(colorOf)).size, 5);
    assert.equal(new Set([...g.racks.flatMap((r) => r.tiles), ...g.pool, ...g.supply.flat()]).size, 60);
  }
});

test('se juega de 2 a 4', () => {
  for (const players of [1, 5]) assert.throws(() => createGame(players, 1), code('player-count'));
});

test('un turno es destapar y luego preguntar', () => {
  const g = createGame(2, 1);
  const me = g.turn;
  assert.throws(() => applyAction(g, me, { type: 'sort', tile: g.pool[0] }), code('wrong-phase'));
  assert.throws(() => applyAction(g, 1 - me, { type: 'reveal', color: 0 }), code('not-your-turn'));
  const revealed = applyAction(g, me, { type: 'reveal', color: 2 }).state;
  assert.equal(revealed.pool.length, 6);
  const tile = revealed.pool[0];
  const { state, events } = applyAction(revealed, me, { type: 'sort', tile });
  assert.deepEqual(state.racks[me].sorted[notchFor(g.racks[me].tiles, tile)], [tile]);
  assert.equal(state.pool.length, 5);
  assert.equal(state.turn, me, 'sigue siendo su turno mientras tacha');
  assert.equal(state.phase, 'mark');
  assert.deepEqual(events.map((e) => e.type), ['sort']);
  assert.throws(() => applyAction(state, 1 - me, { type: 'reveal', color: 0 }), code('not-your-turn'));
  const passed = applyAction(state, me, { type: 'pass' });
  assert.equal(passed.state.turn, 1 - me);
  assert.equal(passed.state.phase, 'reveal');
  assert.throws(() => applyAction(passed.state, 1 - me, { type: 'pass' }), code('wrong-phase'));
  assert.equal(g.pool.length, 5, 'el estado original no cambia');
});

test('comparar responde solo si coinciden las chispas', () => {
  const g = createGame(2, 5);
  const me = g.turn;
  const s = applyAction(g, me, { type: 'reveal', color: 0 }).state;
  for (const tile of s.pool) {
    const { events } = applyAction(s, me, { type: 'compare', tile, slot: 3 });
    assert.equal(events[0].match, sparksOf(tile) === sparksOf(g.racks[me].tiles[3]));
  }
});

test('el historial guarda lo visto por la mesa, en orden', () => {
  let s = createGame(2, 8);
  const tile = s.pool[0];
  s = applyAction(s, s.turn, { type: 'reveal', color: 1 }).state;
  s = applyAction(s, s.turn, { type: 'sort', tile }).state;
  assert.deepEqual(viewFor(s, 0).log.map((e) => e.type), ['reveal', 'sort']);
  s = applyAction(s, s.turn, { type: 'pass' }).state;
  assert.equal(viewFor(s, 0).log.length, 2, 'pasar no ensucia el historial');
  delete s.log; // partida guardada por una versión anterior
  assert.deepEqual(viewFor(s, 0).log, []);
  assert.equal(applyAction(s, s.turn, { type: 'reveal', color: 0 }).state.log.length, 1);
});

test('se puede cantar fuera de turno y acertar gana al instante', () => {
  const g = createGame(3, 9);
  const other = (g.turn + 1) % 3;
  const { state } = applyAction(g, other, { type: 'call', numbers: g.racks[other].tiles });
  assert.equal(state.winner, other);
  assert.equal(state.phase, 'over');
});

test('fallar elimina, salta el turno y gana quien queda', () => {
  const g = createGame(3, 9);
  const wrong = [1, 2, 3, 4, 5];
  const a = g.turn;
  const first = applyAction(g, a, { type: 'call', numbers: wrong }).state;
  assert.equal(first.racks[a].status, 'out');
  assert.notEqual(first.turn, a);
  assert.throws(() => applyAction(first, a, { type: 'call', numbers: wrong }), code('eliminated'));
  const second = applyAction(first, first.turn, { type: 'call', numbers: wrong }).state;
  assert.equal(second.phase, 'over');
  assert.equal(second.racks[second.winner].status, 'won');
});

test('quien falla mientras tacha cede el turno', () => {
  let s = createGame(3, 4);
  const me = s.turn;
  s = applyAction(s, me, { type: 'reveal', color: 0 }).state;
  s = applyAction(s, me, { type: 'sort', tile: s.pool[0] }).state;
  s = applyAction(s, me, { type: 'call', numbers: [1, 2, 3, 4, 5] }).state;
  assert.notEqual(s.turn, me);
  assert.equal(s.phase, 'reveal');
});

test('cantar exige cinco números ascendentes', () => {
  const g = createGame(2, 3);
  for (const numbers of [[1, 2, 3], [5, 4, 3, 2, 1], [0, 1, 2, 3, 4], [1, 2, 3, 4, 61], 'x']) {
    assert.throws(() => applyAction(g, 0, { type: 'call', numbers }), code('bad-call'));
  }
});

test('la vista nunca filtra tus propios números mientras juegas', () => {
  const g = createGame(4, 11);
  for (let seat = 0; seat < 4; seat++) {
    const view = viewFor(g, seat);
    assert.ok(view.racks[seat].slots.every((s) => s.tile === null));
    assert.ok(view.racks.every((r, i) => i === seat || r.slots.every((s) => s.tile !== null)));
    assert.ok(view.supply.every((n) => typeof n === 'number'));
  }
});
