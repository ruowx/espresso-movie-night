// Original score in 6/8. Each row spans two bars. Melody entries are
// [eighth-note offset, MIDI pitch, velocity] with rests left implicit.
const phrases = [
  [[38,45,53,64], [[1,69,.74],[4,76,.86],[5.5,74,.65],[9,65,.50]]],
  [[34,41,53,62], [[.5,72,.72],[3,69,.60],[7,65,.54]]],
  [[41,48,57,67], [[2,60,.35],[6,69,.73],[8,72,.57],[9.6,76,.40]]],
  [[36,43,52,62], [[0,74,.68],[4,67,.54]]],
  [[38,45,53,64], [[1,69,.75],[4,76,.81],[5.5,77,.56],[8,81,.65],[10,79,.49]]],
  [[31,43,53,62], [[0,74,.77],[3,69,.68],[7,65,.54],[9,67,.44]]],
  [[34,41,53,60], [[1,62,.69],[6,72,.71],[7.5,69,.54],[10,65,.50]]],
  [[33,45,52,62], [[2,64,.56],[6.5,76,.58]]],
  [[38,45,53,60], [[0,69,.69],[2,65,.56],[3.5,64,.58],[6,62,.64],[10,69,.46]]],
  [[41,48,57,64], [[0,72,.70],[7,76,.46],[8.5,77,.53]]],
  [[36,43,52,62], [[.5,79,.76],[4,74,.60],[6,72,.49],[10,67,.46]]],
  [[31,43,58,62], [[3,69,.62],[7,70,.56],[9,74,.47]]],
  [[34,41,53,60], [[1,77,.72],[3,76,.51],[4,72,.52],[8,69,.44]]],
  [[29,41,57,67], [[.5,65,.62],[3,60,.44],[6,67,.51],[9.5,69,.39]]],
  [[40,47,55,62], [[1,71,.67],[5,74,.56],[6.5,67,.50],[10,64,.38]]],
  [[33,45,52,62], [[0,69,.63],[4.5,62,.48]]],
];
const eighth = 60 / (56 * 3);
const barPair = eighth * 12;
const hz = note => 440 * 2 ** ((note - 69) / 12);
const random = (lo, hi) => lo + Math.random() * (hi - lo);

function gain(context, level, destination) {
  const node = context.createGain();
  node.gain.value = level;
  node.connect(destination);
  return node;
}

function filter(context, type, frequency, q) {
  const node = context.createBiquadFilter();
  node.type = type;
  node.frequency.value = frequency;
  node.Q.value = q;
  return node;
}

function panTo(context, destination, pan) {
  if (!pan || !context.createStereoPanner) return destination;
  const stereo = context.createStereoPanner();
  stereo.pan.value = pan;
  stereo.connect(destination);
  return stereo;
}

// A stereo stone room. Scattered early reflections precede a progressively
// darker diffuse tail. The near field and the orchestra use separate sends.
function room(context, output) {
  const rate = context.sampleRate;
  const impulse = context.createBuffer(2, Math.ceil(rate * 2.55), rate);
  const lowDecay = Math.exp(-2.85 / rate), highDecay = Math.exp(-6.5 / rate);
  for (let side = 0; side < 2; side++) {
    const data = impulse.getChannelData(side);
    let low = 0, dark = .89, bright = .38;
    for (let i = Math.round(rate * .038); i < data.length; i++) {
      const white = random(-1, 1);
      low += .24 * (white - low);
      data[i] = low * dark + white * bright;
      dark *= lowDecay;
      bright *= highDecay;
    }
    for (const delay of [.021, .033, .046, .068, .091, .124]) {
      data[Math.floor(rate * (delay + Math.random() * .007))] += 4 * Math.exp(-11 * delay);
    }
  }
  const space = context.createConvolver();
  space.buffer = impulse;
  space.connect(output);
  return space;
}

// Elastic stick-slip at the hinges excites several resonances of the wood.
// Varying angular speed and friction keep the two panels out of phase.
function hinge(context, pitch) {
  const rate = 24000;
  const sample = context.createBuffer(1, Math.ceil(rate * 2.18), rate);
  const data = sample.getChannelData(0);
  let phase = 0, friction = 1, impulse = 0, step = 0, pressure = 0;
  for (let i = 0; i < data.length; i++) {
    if (i % 24 === 0) {
      const t = i / rate;
      const speed = Math.sin(t / 2.18 * Math.PI);
      step = pitch * (9 + 64 * speed + 11 * Math.sin(t * 8) + 5 * Math.sin(t * 23)) / rate;
      pressure = .63 + .37 * Math.sin(t * 13);
    }
    phase += step * friction;
    if (phase > 1) {
      phase -= 1;
      friction = random(.907, 1.093);
      impulse = random(.38, .99);
    }
    data[i] = impulse * random(.38, 1) * pressure;
    impulse *= .931;
  }
  return sample;
}

export class Soundtrack {
  constructor() {
    this.active = false;
    this.sources = new Set();
    this.effects = new Set();
    this.cueBuses = [];
    this.visibility = () => {
      if (!this.active) return;
      if (document.hidden) {
        clearInterval(this.timer);
        this.ctx.suspend().catch(() => {});
      } else {
        this.ctx.resume().then(() => this.schedule()).catch(() => {});
      }
    };
  }

  init(Context) {
    const c = this.ctx = new Context();
    this.master = gain(c, 0, c.destination);
    const limiter = c.createDynamicsCompressor();
    limiter.threshold.value = -15;
    limiter.knee.value = 9;
    limiter.ratio.value = 5;
    limiter.attack.value = .004;
    limiter.release.value = .3;
    limiter.connect(this.master);
    const reverb = room(c, limiter);
    this.far = gain(c, .67, limiter);
    this.far.connect(gain(c, .8, reverb));
    this.near = gain(c, 1, limiter);
    this.near.connect(gain(c, .26, reverb));
    this.bow = c.createPeriodicWave(new Float32Array(10),
      Float32Array.of(0,1,.42,.26,.125,.12,.056,.033,.038,.016));
    this.noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = random(-1, 1);
    this.hinges = [hinge(c, .91), hinge(c, 1.24)];
    document.addEventListener('visibilitychange', this.visibility);
  }

  async enable() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context || document.hidden) return false;
    try {
      clearTimeout(this.sleep);
      if (!this.ctx) this.init(Context);
      const c = this.ctx;
      const resumed = c.resume();
      if (!this.active) {
        this.active = true;
        this.phrase = 0;
        this.next = c.currentTime + .04;
        this.master.gain.cancelScheduledValues(c.currentTime);
        this.master.gain.setTargetAtTime(.86, c.currentTime, .019);
        this.schedule();
      }
      await resumed;
      return this.active && c.state === 'running';
    } catch {
      this.dispose();
      return false;
    }
  }

  mute() {
    if (!this.active) return;
    this.active = false;
    clearInterval(this.timer);
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(0, now, .008);
    for (const src of this.sources) src.stop(now + .045);
    this.sources.clear();
    this.effects.clear();
    this.cueBuses.length = 0;
    // Let the master finish fading before releasing the audio device.
    this.sleep = setTimeout(() => {
      if (!this.active && this.ctx) this.ctx.suspend().catch(() => {});
    }, 250);
  }

  dispose() {
    this.mute();
    clearTimeout(this.sleep);
    document.removeEventListener('visibilitychange', this.visibility);
    if (this.ctx) this.ctx.close().catch(() => {});
    this.ctx = this.master = this.far = this.near = this.noise = this.hinges = this.bow = null;
  }

  // Every voice has a finite lifetime, even looped noise beds and scheduled
  // notes that are muted before they begin.
  voice(source, out, start, length, attack, volume, pan, sustained = false) {
    const c = this.ctx;
    const env = gain(c, 0, panTo(c, out, pan));
    const end = start + length;
    const g = env.gain;
    g.setValueAtTime(0, start);
    g.linearRampToValueAtTime(volume, start + attack);
    if (sustained) {
      g.linearRampToValueAtTime(volume * .78, start + length * .68);
      g.linearRampToValueAtTime(0, end);
    } else {
      g.exponentialRampToValueAtTime(.00001, end);
    }
    source.node.connect(env);
    const src = source.input;
    this.sources.add(src);
    if (this.cueBuses.includes(out)) this.effects.add(src);
    src.onended = () => {
      this.sources.delete(src);
      this.effects.delete(src);
      src.disconnect();
      env.disconnect();
    };
    if (src.loop) src.start(start, random(0, 2));
    else src.start(start);
    src.stop(end + .01);
  }

  tone(out, t, freq, level, length, pan, attack = .006, endHz = freq, bowed = false) {
    const osc = this.ctx.createOscillator();
    if (bowed) osc.setPeriodicWave(this.bow);
    osc.frequency.setValueAtTime(freq, t);
    if (endHz !== freq) osc.frequency.exponentialRampToValueAtTime(endHz, t + length);
    this.voice({ input:osc, node:osc }, out, t, length, attack, level, pan, bowed);
  }

  rustle(out, t, freq, level, length, pan, attack, q = 1, endHz = freq, sample = this.noise) {
    const input = this.ctx.createBufferSource();
    input.buffer = sample;
    input.loop = sample === this.noise;
    const node = filter(this.ctx, 'bandpass', freq, q);
    input.connect(node);
    if (endHz !== freq) {
      node.frequency.setValueAtTime(freq, t);
      node.frequency.exponentialRampToValueAtTime(endHz, t + length);
    }
    this.voice({input, node}, out, t, length, attack, level, pan, attack > .05);
  }

  bell(t, note, level, pan, out = this.far) {
    const frequency = hz(note);
    // The upper, slightly inharmonic bars decay faster than the resonator.
    for (const [ratio, amplitude, length] of [[1,1,4.6],[2.01,.19,1.6],[3.98,.078,.8],[5.39,.05,.35]]) {
      this.tone(out, t, frequency * ratio, level * amplitude, length, pan, .009);
    }
  }

  schedule() {
    clearInterval(this.timer);
    if (!this.active || document.hidden) return;
    const tick = () => {
      const now = this.ctx.currentTime;
      if (this.next > now + .6) return;
      const t = Math.max(this.next, now + .025);
      const [chord, melody] = phrases[this.phrase];
      this.phrase = (this.phrase + 1) % phrases.length;
      this.next = t + barPair;
      chord.forEach((pitch, i) => {
        const level = [.067,.045,.033,.019][i];
        const fundamental = hz(pitch);
        for (const side of [-1, 1]) {
          const freq = fundamental * (1 + side * .0027);
          this.tone(this.far, t + random(0,.14), freq, level, barPair + 1.66,
            side * (.16 + i * .18), random(1.35, 2.6), freq * random(.994,1.006), true);
        }
      });
      for (const [beat, note, touch] of melody) {
        this.bell(t + beat * eighth + random(0,.04), note, touch * .106, (note - 70) * .032);
      }
      // Crossfade drafts, low fire roar, and isolated, localized embers.
      this.rustle(this.far, t, random(220,330), .086, barPair + 2.4, -.68, 2.1, 2.3, 145);
      this.rustle(this.near, t, 118, .21, barPair + 2.6, .55, 1.81, .85, 196);
      this.rustle(this.near, t, 1800, .009, barPair + 2.4, .51, 2.2, 1.2, 810);
      for (let i = 0; i < 13; i++) {
        this.rustle(this.near, t + Math.random() * barPair, random(930,5200),
          random(.012,.065), random(.02,.17), random(.18,.78), .001, 1.3);
      }
    };
    tick();
    this.timer = setInterval(tick, 300);
  }

  play(cue) {
    if (!this.active || document.hidden) return;
    const t = this.ctx.currentTime + .022;
    // Cancel future foley when the guest skips or reverses a transition.
    for (const bus of this.cueBuses) bus.gain.setTargetAtTime(0, t, .017);
    for (const src of this.effects) src.stop(t + .09);
    this.effects.clear();
    const close = gain(this.ctx, 1, this.near);
    const distant = gain(this.ctx, 1, this.far);
    this.cueBuses = [close, distant];
    const pattern = (notes, offset, spacing, level) => notes.forEach((note, i) => {
      this.bell(t + offset + i * spacing, note, level * .91 ** i, -.43 + .86 * i / notes.length, distant);
    });
    const knock = (when, level, pan) => {
      this.rustle(close, when, 850, level, .15, pan, .002, .77, 350);
      this.tone(close, when, 172, level * .76, .26, pan, .003, 66);
      this.tone(close, when, 88, level, .55, pan, .007, 47);
    };
    switch (cue) {
      case 'unlock':
        for (const [offset, level] of [[0,.17],[.098,.12],[.286,.26]]) {
          const start = t + offset;
          this.rustle(close, start, 3130, level, .12, -.09, .002, .7);
          this.tone(close, start, 1220, level * .22, .31, .04);
          this.tone(close, start, 1943, level * .14, .22, .04);
          knock(start, level * .77, -.07);
        }
        this.rustle(close, t + .12, 490, .13, .21, .11, .08, 1.1, 2140);
        knock(t + .54, .22, -.35);
        this.hinges.forEach((sample, i) => {
          const start = t + .55 + i * .092;
          const pan = i ? .58 : -.58;
          for (const [freq, level] of [[142,2.08],[313,1.96],[769,1.32],[1730,.75]]) {
            this.rustle(close, start, freq * (1 + i * .14), level, 2.08, pan, .27, 5, freq, sample);
          }
          this.rustle(close, start + .16 + i * .6, 912, 3.6, .8, pan, .18, 14, 486, sample);
          knock(start + .12 + i * 1.42, .087, pan);
        });
        this.rustle(distant, t + .58, 105, .46, 2.75, .1, .72, 1.4, 58);
        this.rustle(distant, t + 1.21, 280, .12, 2.43, -.31, 1.46, .83, 1776);
        pattern([74,81,88,86], .42, .16, .069);
        pattern([62,69,74,81], 2.68, .146, .075);
        break;
      case 'letter':
        knock(t, .106, 0);
        for (let i = 0; i < 7; i++) {
          this.rustle(close, t + i * .011, random(1350,5000), .19 - i * .018, .07, -.1, .001);
        }
        for (const [offset, length, pan] of [[.14,.31,-.22],[.44,.42,.28],[.86,.68,-.08],[1.52,.53,.16]]) {
          const start = t + offset;
          this.rustle(close, start, 395, .093, length, pan, length * .28, .62, 2240);
          this.rustle(close, start, 4700, .036, length, pan, length * .46, 1.4, 2400);
          for (let i = 0; i < 9; i++) {
            this.rustle(close, start + random(.04, length), random(1300,4200), random(.027,.11),
              random(.04,.13), pan, .002, .95);
          }
        }
        pattern([81,86,88], 1.47, .18, .057);
        break;
      case 'hall':
        this.rustle(distant, t, 163, .23, 2.76, .17, 1.33, 1.05, 972);
        pattern([50,57,64,69,74], .08, .161, .116);
        break;
      case 'clock':
        for (let i = 0; i < 4; i++) {
          const when = t + i * .5;
          const side = i % 2 ? .24 : -.24;
          this.rustle(close, when, 2280, .098, .058, side, .002);
          this.tone(close, when, i % 2 ? 917 : 739, .061, .17, side);
        }
        pattern([50,62,81], .073, .053, .089);
        break;
      case 'confirm':
        knock(t, .175, .07);
        pattern([62,69,76,81,86], .084, .121, .109);
        this.rustle(distant, t, 440, .079, 1.46, -.2, .54, 1.4, 2400);
        break;
      case 'ending':
        pattern([50,57,65,76,74], .08, .33, .117);
        break;
    }
  }
}
