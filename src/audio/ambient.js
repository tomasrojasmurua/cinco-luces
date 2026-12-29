/**
 * Música generativa para respirar: colchón de acordes, cuerdas pulsadas al azar dentro de una
 * escala y sonidos de la naturaleza. Cada paisaje aporta su escala, su tempo y su ambiente.
 */

/** @typedef {import('../art/landscapes/index.js').Tune} Tune */
/** @typedef {import('../art/landscapes/index.js').Ambience} Ambience */

const BEAT = 0.95;
const BEATS_PER_BAR = 8;
const LOOKAHEAD = 1.5;
/** Grados de la escala que forman cada acorde: siempre consonantes. */
const CHORDS = [[0, 2, 3], [3, 0, 4], [1, 3, 0], [2, 4, 1]];

const hz = (/** @type {number} */ midi) => 440 * 2 ** ((midi - 69) / 12);
const pick = (/** @type {number} */ n) => Math.floor(Math.random() * n);

export class Ambient {
  /** @type {AudioContext} */ #ctx;
  /** @type {GainNode} */ #dry;
  /** @type {GainNode} */ #echo;
  /** @type {GainNode} */ #nature;
  /** @type {AudioBuffer} */ #noise;
  /** @type {Tune} */ #tune;
  /** @type {AudioScheduledSourceNode[]} */ #beds = [];
  #bar = 0;
  #next = 0;
  #melody = 4;

  /** Prepara los sonidos de base y arranca. @param {AudioContext} ctx @param {AudioNode} output @param {Tune} tune */
  static async create(ctx, output, tune) {
    return new Ambient(ctx, output, tune, await noiseBuffer(ctx), await hallImpulse(ctx));
  }

  /** @param {AudioContext} ctx @param {AudioNode} output @param {Tune} tune @param {AudioBuffer} noise @param {AudioBuffer} hallBuffer */
  constructor(ctx, output, tune, noise, hallBuffer) {
    this.#ctx = ctx;
    this.#tune = tune;
    this.#dry = new GainNode(ctx, { gain: 0.8 });
    this.#echo = new GainNode(ctx, { gain: 0.75 });
    this.#nature = new GainNode(ctx, { gain: 0 });
    this.#noise = noise;
    const hall = new ConvolverNode(ctx, { buffer: hallBuffer });
    const delay = new DelayNode(ctx, { delayTime: BEAT * 0.75, maxDelayTime: 2 });
    const feedback = new GainNode(ctx, { gain: 0.32 });
    this.#dry.connect(output);
    this.#echo.connect(hall).connect(output);
    this.#echo.connect(delay).connect(feedback).connect(delay);
    delay.connect(hall);
    this.#nature.connect(output);
    this.#startNature();
  }

  /** @param {Tune} tune */
  change(tune) {
    if (tune === this.#tune) return;
    this.#tune = tune;
    this.#bar = 0;
    this.#next = Math.max(this.#next, this.#ctx.currentTime + 0.4);
    this.#startNature();
  }

  /** Compone por adelantado; llamar seguido. */
  tick() {
    const now = this.#ctx.currentTime;
    if (this.#next < now) this.#next = now + 0.2;
    if (this.#next - now > LOOKAHEAD) return;
    const beat = BEAT / this.#tune.tempo;
    const chord = CHORDS[Math.floor(this.#bar / 2) % CHORDS.length];
    if (this.#bar % 2 === 0) this.#pad(chord, this.#next, beat * BEATS_PER_BAR * 2);
    this.#phrase(chord, this.#next, beat);
    this.#creatures(this.#next, beat * BEATS_PER_BAR);
    this.#next += beat * BEATS_PER_BAR;
    this.#bar += 1;
  }

  /** Nota de la escala; los grados mayores que la escala suben de octava. @param {number} degree */
  #midi(degree) {
    const { root, scale } = this.#tune;
    return root + scale[((degree % scale.length) + scale.length) % scale.length] + 12 * Math.floor(degree / scale.length);
  }

  /** @param {number[]} chord @param {number} at @param {number} length */
  #pad(chord, at, length) {
    const ctx = this.#ctx;
    const filter = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 380, Q: 0.4 });
    filter.frequency.setValueAtTime(320, at);
    filter.frequency.linearRampToValueAtTime(900, at + length * 0.5);
    filter.frequency.linearRampToValueAtTime(320, at + length);
    filter.connect(this.#dry);
    filter.connect(this.#echo);
    const voices = [this.#midi(chord[0]) - 24, ...chord.map((degree) => this.#midi(degree) - 12), this.#midi(chord[1])];
    for (const [i, midi] of voices.entries()) {
      for (const detune of [-5, 6]) {
        const osc = new OscillatorNode(ctx, { type: i ? 'triangle' : 'sine', frequency: hz(midi), detune });
        const env = new GainNode(ctx, { gain: 0 });
        env.gain.setValueAtTime(0, at);
        env.gain.linearRampToValueAtTime(i ? 0.075 : 0.17, at + length * 0.3);
        env.gain.setValueAtTime(i ? 0.075 : 0.17, at + length * 0.7);
        env.gain.linearRampToValueAtTime(0, at + length * 1.15);
        osc.connect(env).connect(filter);
        osc.start(at);
        osc.stop(at + length * 1.2);
      }
    }
  }

  /** Melodía que camina por la escala y deja silencios. @param {number[]} chord @param {number} at @param {number} beat */
  #phrase(chord, at, beat) {
    const resting = this.#bar % 4 === 3;
    for (let i = 0; i < BEATS_PER_BAR; i++) {
      const human = Math.random() * 0.03;
      if (i % 4 === 0) this.#pluck(this.#midi(chord[(i / 4) % 3]), at + i * beat + human, 0.24);
      if (resting || Math.random() > (i % 2 ? 0.22 : 0.52)) continue;
      const step = pick(5) - 2;
      this.#melody = Math.min(9, Math.max(3, this.#melody + step));
      this.#pluck(this.#midi(this.#melody), at + i * beat + human, 0.3 + Math.random() * 0.12);
      if (Math.random() < 0.16) this.#pluck(this.#midi(this.#melody + 1), at + (i + 0.5) * beat, 0.2);
    }
    if (this.#bar % 4 === 0) this.#bell(this.#midi(chord[0] + 10), at + beat * 2);
  }

  /** Cuerda pulsada, parecida a un koto. @param {number} midi @param {number} at @param {number} volume */
  #pluck(midi, at, volume) {
    const ctx = this.#ctx;
    const env = new GainNode(ctx, { gain: 0 });
    const filter = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 2600 });
    filter.frequency.setValueAtTime(2600, at);
    filter.frequency.exponentialRampToValueAtTime(500, at + 0.9);
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(volume, at + 0.006);
    env.gain.exponentialRampToValueAtTime(volume * 0.3, at + 0.35);
    env.gain.exponentialRampToValueAtTime(0.0008, at + 2.6);
    for (const [type, ratio, level] of /** @type {[OscillatorType, number, number][]} */ ([['triangle', 1, 0.8], ['sine', 2, 0.22], ['sine', 3.01, 0.08]])) {
      const osc = new OscillatorNode(ctx, { type, frequency: hz(midi) * ratio });
      osc.frequency.setValueAtTime(hz(midi) * ratio * 1.006, at);
      osc.frequency.exponentialRampToValueAtTime(hz(midi) * ratio, at + 0.08);
      osc.connect(new GainNode(ctx, { gain: level })).connect(filter);
      osc.start(at);
      osc.stop(at + 2.7);
    }
    filter.connect(env);
    env.connect(this.#dry);
    env.connect(this.#echo);
  }

  /** Cuenco que resuena largo. @param {number} midi @param {number} at */
  #bell(midi, at) {
    for (const [ratio, level, length] of [[1, 0.1, 6], [2.76, 0.035, 4], [5.4, 0.012, 2.4]]) {
      this.#tone(this.#echo, hz(midi) * ratio, at, length, level);
    }
  }

  /** @param {AudioNode} output @param {number} frequency @param {number} at @param {number} length @param {number} volume @param {number} [slideTo] */
  #tone(output, frequency, at, length, volume, slideTo) {
    const osc = new OscillatorNode(this.#ctx, { type: 'sine', frequency });
    const env = new GainNode(this.#ctx, { gain: 0 });
    if (slideTo) {
      osc.frequency.setValueAtTime(frequency, at);
      osc.frequency.linearRampToValueAtTime(slideTo, at + length);
    }
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(volume, at + Math.min(0.02, length / 3));
    env.gain.exponentialRampToValueAtTime(0.0005, at + length);
    osc.connect(env).connect(output);
    osc.start(at);
    osc.stop(at + length + 0.05);
  }

  /** Pájaros o grillos, según el paisaje. @param {number} at @param {number} length */
  #creatures(at, length) {
    if (this.#tune.ambience.includes('birds')) {
      for (let call = 0; call < 2; call++) {
        if (Math.random() < 0.4) continue;
        const start = at + Math.random() * length;
        const base = 2100 + Math.random() * 1300;
        for (let i = 0; i < 2 + pick(4); i++) this.#tone(this.#echo, base + pick(500), start + i * 0.13, 0.09, 0.022, base + pick(1100));
      }
    }
    if (this.#tune.ambience.includes('deep')) {
      for (let i = 0; i < 5; i++) { // burbujas y, a veces, una ballena a lo lejos
        const base = 260 + Math.random() * 420;
        this.#tone(this.#echo, base, at + Math.random() * length, 0.09, 0.03, base * 1.9);
      }
      if (this.#bar % 3 === 1) this.#tone(this.#echo, 170 + pick(60), at + Math.random() * 2, 2.6, 0.05, 95 + pick(150));
    }
    if (this.#tune.ambience.includes('rain')) {
      for (let i = 0; i < 9; i++) this.#tone(this.#nature, 900 + pick(1500), at + Math.random() * length, 0.03, 0.02);
    }
    if (this.#tune.ambience.includes('night')) {
      for (let chirp = 0; chirp < 3; chirp++) {
        const start = at + ((chirp + Math.random() * 0.5) * length) / 3;
        for (let i = 0; i < 5; i++) this.#tone(this.#nature, 4100, start + i * 0.055, 0.035, 0.03);
      }
    }
  }

  /** Agua y viento: ruido filtrado que sube y baja. */
  #startNature() {
    const ctx = this.#ctx;
    for (const bed of this.#beds) bed.stop(ctx.currentTime + 0.5);
    this.#beds = [];
    this.#nature.gain.cancelScheduledValues(ctx.currentTime);
    this.#nature.gain.setTargetAtTime(1, ctx.currentTime, 1.5);
    for (const kind of this.#tune.ambience) {
      if (kind === 'water') this.#bed('lowpass', 520, 0.17, 0.09, 0.1);
      if (kind === 'rain') this.#bed('highpass', 1300, 0.65, 0.07, 0.15);
      if (kind === 'deep') this.#bed('lowpass', 210, 0.5, 0.06, 0.35);
      if (kind === 'wind') this.#bed('bandpass', 340, 0.24, 0.05, 0.2);
    }
  }

  /** @param {BiquadFilterType} type @param {number} frequency @param {number} level @param {number} rate @param {number} sweep */
  #bed(type, frequency, level, rate, sweep) {
    const ctx = this.#ctx;
    const source = new AudioBufferSourceNode(ctx, { buffer: this.#noise, loop: true });
    const filter = new BiquadFilterNode(ctx, { type, frequency, Q: type === 'bandpass' ? 0.8 : 0.3 });
    const swell = new GainNode(ctx, { gain: level });
    const tide = new OscillatorNode(ctx, { frequency: rate });
    tide.connect(new GainNode(ctx, { gain: level * 0.6 })).connect(swell.gain);
    tide.connect(new GainNode(ctx, { gain: frequency * sweep })).connect(filter.frequency);
    source.connect(filter).connect(swell).connect(this.#nature);
    source.start();
    tide.start();
    this.#beds.push(source, tide);
  }
}

/** Llena un arreglo por tramos cortos, cediendo el paso entre uno y otro: el primer toque no se congela. @param {Float32Array} data @param {(i: number) => number} sample */
async function fill(data, sample) {
  for (let i = 0; i < data.length;) {
    const until = performance.now() + 4;
    while (i < data.length && performance.now() < until) for (const end = Math.min(data.length, i + 512); i < end; i++) data[i] = sample(i);
    await new Promise((resume) => { setTimeout(resume, 8); });
  }
}

/** Ruido suave para agua, viento y lluvia. @param {BaseAudioContext} ctx */
async function noiseBuffer(ctx) {
  const buffer = new AudioBuffer({ length: ctx.sampleRate * 3, sampleRate: ctx.sampleRate });
  const { length } = buffer;
  let smooth = 0;
  await fill(buffer.getChannelData(0), (i) => {
    smooth = smooth * 0.94 + (Math.random() * 2 - 1) * 0.2;
    return smooth * Math.min(1, i / 2000, (length - i) / 2000); // el final se funde con el comienzo: sin clic
  });
  return buffer;
}

/** Eco de un valle: ruido que se apaga en dos segundos y medio. @param {BaseAudioContext} ctx */
async function hallImpulse(ctx) {
  const length = Math.floor(ctx.sampleRate * 2.5);
  const buffer = new AudioBuffer({ length, numberOfChannels: 2, sampleRate: ctx.sampleRate });
  for (let channel = 0; channel < 2; channel++) {
    let smooth = 0;
    await fill(buffer.getChannelData(channel), (i) => {
      const t = i / length;
      smooth += (Math.random() * 2 - 1 - smooth) * (0.7 - t * 0.55);
      return smooth * (1 - t) ** 3;
    });
  }
  return buffer;
}
