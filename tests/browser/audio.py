"""Volumen de la música de cada paisaje: sin saturar, sin silencios y sin valores inválidos."""

SECONDS = 24
RENDER = """async (seconds) => {
  const { Ambient } = await import('/src/audio/ambient.js');
  const { LANDSCAPES } = await import('/src/art/landscapes/index.js');
  const rate = 44100;
  return Promise.all(LANDSCAPES.map(async ({ id, tune }) => {
    const context = new OfflineAudioContext(2, rate * seconds, rate);
    const gain = new GainNode(context, { gain: 0.5 });
    gain.connect(context.destination);
    const ambient = await Ambient.create(context, gain, tune);
    ambient.tick();
    for (let t = 0.4; t < seconds - 1; t += 0.4) context.suspend(t).then(() => { ambient.tick(); context.resume(); });
    const samples = (await context.startRendering()).getChannelData(0);
    let peak = 0, invalid = 0;
    const volumes = [];
    for (let from = 0; from < samples.length; from += rate * 4) {
      let energy = 0;
      for (const value of samples.subarray(from, from + rate * 4)) {
        if (!Number.isFinite(value)) invalid++;
        peak = Math.max(peak, Math.abs(value));
        energy += value * value;
      }
      volumes.push(+Math.sqrt(energy / (rate * 4)).toFixed(3));
    }
    return { id, peak, invalid, volumes };
  }));
}"""


def run(lab):
    page = lab.phone()
    page.goto(lab.url)
    for tune in page.evaluate(RENDER, SECONDS):
        healthy = tune['peak'] < 1 and not tune['invalid'] and min(tune['volumes'][1:]) > 0
        lab.check(healthy, f"{tune['id']:10} pico {tune['peak']:.2f}   volumen cada 4 s {tune['volumes']}", f"inválidos: {tune['invalid']}")
