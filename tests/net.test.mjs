import test from 'node:test';
import assert from 'node:assert/strict';
import { concat, packet, readPackets } from '../src/net/mqtt.js';
import { cleanCode, CODE_LENGTH, createCode, deriveSecret } from '../src/net/secret.js';

test('los paquetes sobreviven a llegar cortados y pegados', () => {
  const bodies = [1, 127, 128, 5000].map((n) => new Uint8Array(n).fill(n & 255));
  const stream = concat(...bodies.map((body) => packet(0x30, body)));
  for (const cut of [1, 2, 3, 130, 1000, stream.length - 1]) {
    const first = readPackets(stream.slice(0, cut));
    const second = readPackets(concat(first.rest, stream.slice(cut)));
    assert.deepEqual([...first.packets, ...second.packets].map((p) => p.body), bodies);
    assert.equal(second.rest.length, 0);
  }
});

test('los códigos son legibles y se limpian al escribirlos', () => {
  for (let i = 0; i < 50; i++) assert.match(createCode(), new RegExp(`^[A-HJKMNP-Z2-9]{${CODE_LENGTH}}$`));
  assert.equal(cleanCode(' ab-c2 3zz'), 'ABC23');
});

test('solo quien conoce el código lee los mensajes', async () => {
  const [a, same, other] = await Promise.all(['ABCDE', 'ABCDE', 'ABCDF'].map(deriveSecret));
  const sealed = await a.seal({ hola: 'ñandú' });
  assert.equal(a.topic, same.topic);
  assert.notEqual(a.topic, other.topic);
  assert.deepEqual(await same.open(sealed), { hola: 'ñandú' });
  assert.equal(await other.open(sealed), null);
});
