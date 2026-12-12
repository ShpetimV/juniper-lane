// All synthesis is local. One-shot textures are rendered once, then repitched
// per contact. Long sounds use the audio clock, independent of rendering speed.
const TAU = 2 * Math.PI;
const rate = 24000;
const between = (lo, hi) => lo + Math.random() * (hi - lo);
const white = () => Math.random() * 2 - 1;
const hz = note => 440 * 2 ** ((note - 69) / 12);

// Number 17 faces west. Defaults when the caller omits a sound's world anchor.
const door = [9, 1.3, 2.25], counter = [14.85, 1.38, 1.75];
const anchors = {
  open: door, close: door, radio: [14.95, 1.25, -2.52],
  boil: counter, pour: counter, wipe: [9, 1.8, -1.5]
};
function position(node,x,y,z) {
  if (!node.positionX) return node.setPosition(x,y,z);
  node.positionX.value = x;
  node.positionY.value = y;
  node.positionZ.value = z;
}

function mono(ctx, seconds, write) {
  const b = ctx.createBuffer(1, Math.ceil(seconds * rate), rate);
  write(b.getChannelData(0));
  return b;
}

// Two nested envelopes, heel compression followed by the roll onto the toe.
function snowContact(ctx) {
  return mono(ctx, .53, data => {
    for (const [start, level, decay] of [[0, 1, .062], [between(.09,.16), .74, .085]]) {
      let low = 0, high = 0;
      const off = Math.floor(start * rate);
      const frequency = between(84, 126);
      for (let i = off; i < data.length; i++) {
        const t = (i - off) / rate;
        const n = white();
        low += .068 * (n - low);
        high += .56 * (n - high);
        const p = level * Math.min(1, t * 140) * Math.exp(-t / decay);
        const weight = Math.sin(TAU * (frequency - t * 140) * t) * Math.exp(-t * 26);
        data[i] += p * (low * 1.03 + high * .19 + weight * .21);
      }
      // Irregular clusters of ice crystals breaking under pressure.
      for (let g = 0; g < 110; g++) {
        const j = off + Math.floor(Math.random() ** 1.6 * rate * .23);
        const width = Math.floor(between(33, 255));
        const a = level * between(.018, .16) * Math.exp(-(j-off) / (rate*decay));
        let last = 0;
        for (let i = 0; i < width; i++) {
          last += .7 * (white() - last);
          data[j+i] += last * a * (1-i/width);
        }
      }
    }
  });
}

// A dry wood fire, with several fine ticks following each pop.
function embers(ctx) {
  return mono(ctx, 11, data => {
    for (let i = 0; i < 180; i++) {
      let j = Math.floor(between(0, data.length-rate*.24));
      const level = .015 + .28 * Math.random() ** 5;
      for (let k = 0; k < 4; k++) {
        const f = between(350, 1800);
        const length = Math.floor(between(90, 860));
        for (let m = 0; m < length; m++) {
          const a = Math.exp(-5*m/length) * level / (1 + k);
          data[j+m] += (.73*white() + .4*Math.sin(TAU*m*f/rate))*a;
        }
        j += Math.floor(between(20, 1220));
      }
    }
  });
}

function water(ctx, heating) {
  const duration = heating ? 3.87 : 1.52;
  return mono(ctx, duration+.12, data => {
    for (let i = 0; i < (heating ? 940 : 450); i++) {
      const x = heating ? Math.sqrt(Math.random()) : Math.random();
      const j = Math.floor(x * duration * rate);
      const frequency = between(230, 780) * (heating ? 1.7 : .78+x);
      const level = between(.02, .12) * Math.min(1, x*9, (1-x)*12);
      const width = Math.floor(between(300, 1680));
      for (let m = 0; m < width; m++) {
        const t = m / width;
        data[j+m] += level * Math.sin(TAU * frequency * m/rate * (1 + t*.33)) *
          Math.min(1, 60*t) * Math.exp(-6*t);
      }
    }
  });
}

// A felted keyboard with inharmonic upper partials and a detuned second string.
function keySample(ctx, base) {
  return mono(ctx, 3.5, data => {
    const freqs = [1, 1.003, 2.001, 3.004, 4.025, 6.06, 8.13];
    const levels = [.43,.21,.19,.12,.07,.042,.03];
    for (let i = 0; i < freqs.length; i++) {
      const phaseStep = TAU * hz(base) * freqs[i] / rate;
      let a = levels[i];
      const damping = Math.exp(-(1.14 + i*i*.18)/rate);
      for (let j = 0; j < data.length; j++, a *= damping) {
        data[j] += a * Math.sin(phaseStep * j);
      }
    }
    for (let i = 0; i < data.length; i++) {
      data[i] *= Math.min(1, i / 250, (data.length-1-i) / 4000);
    }
  });
}

// Original miniature in 3/4. Bass, two inner voices, then the melody.
const waltz = [
  [38, 54, 61, 69, 73, 76], [37, 52, 57, 76, 74, 73],
  [35, 50, 57, 71,  0, 69], [30, 49, 57, 66,  0,  0],
  [31, 50, 59, 67, 69, 71], [38, 54, 61, 74, 73, 69],
  [40, 55, 62, 66,  0, 67], [33, 55, 61, 64,  0,  0],
  [38, 54, 61, 66, 69, 73], [42, 57, 64, 76,  0, 78],
  [43, 59, 62, 81, 78, 74], [42, 57, 64, 73,  0, 69],
  [40, 55, 62, 71, 74, 76], [33, 55, 61, 73, 71, 69],
  [38, 54, 61, 64, 66, 62], [33, 52, 59,  0,  0, 64]
];

export class WinterAudio {
  constructor() {
    this.muted = this.paused = this.radioOn = false;
    this.lastStep = 0;
    this.voices = new Set();
  }
  start() {
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Context) return;
    if (!this.ctx) {
      this.ctx = new Context({latencyHint:'interactive'});
      this.setup();
    }
    this.pause(false);
  }
  pause(value) {
    this.paused = !!value;
    if (!this.ctx) return;
    clearTimeout(this.suspendTimer);
    if (value) {
      this.suspendTimer = setTimeout(() => {
        if (this.paused) this.ctx.suspend().catch(() => {});
      }, 200);
    } else if (this.ctx.state !== 'running') {
      this.ctx.resume().catch(() => {});
    }
    this.setLevel();
  }
  mute(value) {
    this.muted = !!value;
    if (this.ctx) this.setLevel();
  }
  setLevel() {
    const g = this.master.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(this.muted || this.paused ? 0 : .82, t, .036);
  }
  gain(out, value = 1) {
    const node = this.ctx.createGain();
    node.gain.value = value;
    node.connect(out);
    return node;
  }
  filter(out, type, frequency, q = .707) {
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = frequency;
    f.Q.value = q;
    f.connect(out);
    return f;
  }
  spatial(out, pos, ref = 1.7) {
    if (!pos) return out;
    const p = this.ctx.createPanner();
    p.panningModel = 'HRTF';
    p.distanceModel = 'inverse';
    p.refDistance = ref;
    p.rolloffFactor = 1.06;
    position(p,pos.x ?? pos[0],pos.y ?? pos[1],pos.z ?? pos[2]);
    p.connect(out);
    return p;
  }
  sample(out, buffer, time, level, speed = 1, loop = false) {
    const s = this.ctx.createBufferSource();
    s.buffer = buffer;
    s.playbackRate.value = speed;
    s.loop = loop;
    s.connect(this.gain(out, level));
    s.start(time, loop ? between(0, buffer.duration) : 0);
    return s;
  }
  envelope(out, time, duration, level, attack, hold = 0) {
    const v = this.gain(out, 0);
    const g = v.gain;
    g.setValueAtTime(0, time);
    g.linearRampToValueAtTime(level, time + attack);
    if (hold) g.setValueAtTime(level, time + attack + hold);
    g.exponentialRampToValueAtTime(.00001, time + duration);
    return v;
  }
  tone(out, t, duration, level, from, to = from, attack = .004, type = 'sine') {
    const s = this.ctx.createOscillator();
    s.type = type;
    s.frequency.setValueAtTime(from,t);
    if (to !== from) s.frequency.exponentialRampToValueAtTime(to,t+duration);
    s.connect(this.envelope(out,t,duration,level,attack));
    s.start(t);
    s.stop(t+duration+.01);
    return s;
  }
  hiss(out, t, duration, level, from, to, attack, hold = 0, q = .77) {
    const v = this.envelope(out, t, duration, level, attack, hold);
    const f = this.filter(v,'bandpass',from,q);
    f.frequency.setValueAtTime(from,t);
    f.frequency.exponentialRampToValueAtTime(to,t+duration);
    this.sample(f,this.noise,t,1,1,true).stop(t+duration+.02);
  }
  setup() {
    const c = this.ctx;
    this.master = this.gain(c.destination, 0);
    this.air = this.filter(this.master,'lowpass',13500);
    this.outdoors = this.gain(this.air);
    this.wall = this.filter(this.master,'lowpass',520);
    this.room = this.gain(this.wall,.025);
    this.effects = this.gain(this.master);
    // Short stereo early reflections, with the room send opened on entry.
    const convolver = c.createConvolver();
    const ir = c.createBuffer(2, Math.floor(c.sampleRate*.64), c.sampleRate);
    for (let ear = 0; ear < 2; ear++) {
      const d = ir.getChannelData(ear);
      let smooth = 0;
      for (let j = Math.floor(c.sampleRate*.013); j < d.length; j++) {
        smooth += .37*(white()-smooth);
        d[j] = smooth * Math.exp(-7.8*j/d.length);
      }
    }
    convolver.buffer = ir;
    convolver.connect(this.master);
    this.reverb = this.gain(convolver,.055);
    this.effects.connect(this.reverb);
    this.room.connect(this.reverb);
    this.noise = mono(c, 6.7, a => {
      for (let j = 0; j < a.length; j++) a[j] = white();
    });
    this.contacts = Array.from({length:5}, () => snowContact(c));
    this.boiling = water(c,true);
    this.pouring = water(c,false);
    const t = c.currentTime;
    // Uncorrelated wind on the two sides. Slow fluctuations in speed and colour.
    for (const side of [-1,1]) {
      const pan = c.createStereoPanner();
      pan.pan.value = .76*side;
      pan.connect(this.outdoors);
      const sweep = this.gain(pan,.155);
      const gust = this.filter(this.filter(sweep,'highpass',96),'lowpass',510);
      this.sample(gust,this.noise,t,1,1+side*.065,true);
      const airy = this.filter(pan,'bandpass',1120+side*185,1.45);
      this.sample(airy,this.noise,t,.023,.81+side*.042,true);
      for (const [dest, speed, depth] of [[sweep.gain,.081+.016*side,.072],
          [gust.frequency,.039+.009*side,185]]) {
        const osc = c.createOscillator();
        osc.frequency.value = speed;
        osc.connect(this.gain(dest,depth));
        osc.start(t);
      }
    }
    const hearth = this.spatial(this.room,[13.25,.78,-3.55],2.9);
    this.sample(this.filter(hearth,'lowpass',4600),embers(c),t,.34,1,true);
    this.sample(this.filter(hearth,'lowpass',305),this.noise,t,.19,.86,true);
    this.nextChime = t + between(12,26);
    this.nextBird = t + between(24,40);
  }
  update(dt,camera,inside,doorOpen) {
    if (!this.ctx || this.paused) return;
    const t = this.ctx.currentTime;
    const l = this.ctx.listener;
    camera.updateWorldMatrix(true,false);
    const m = camera.matrixWorld.elements;
    position(l,m[12],m[13],m[14]);
    if (l.forwardX) {
      l.forwardX.value = -m[8];
      l.forwardY.value = -m[9];
      l.forwardZ.value = -m[10];
      l.upX.value = m[4];
      l.upY.value = m[5];
      l.upZ.value = m[6];
    } else {
      l.setOrientation(-m[8],-m[9],-m[10],m[4],m[5],m[6]);
    }
    const state = (inside ? 2 : 0) + (doorOpen ? 1 : 0);
    if (this.acoustics !== state) {
      this.acoustics = state;
      this.outdoors.gain.setTargetAtTime(inside ? doorOpen ? .38 : .115 : 1,t,.26);
      this.air.frequency.setTargetAtTime(inside ? doorOpen ? 2800 : 650 : 13500,t,.23);
      this.room.gain.setTargetAtTime(inside ? 1 : doorOpen ? .58 : .045,t,.23);
      this.wall.frequency.setTargetAtTime(inside ? 12500 : doorOpen ? 3200 : 520,t,.19);
      this.reverb.gain.setTargetAtTime(inside ? .21 : .055,t,.25);
    }
    if (t > this.nextChime) {
      this.bells(this.spatial(this.outdoors,[7.45,2.56,3.3],3.2),t,.024);
      this.nextChime = t + between(33,71);
    }
    if (t > this.nextBird) {
      const owl = this.spatial(this.outdoors, [between(-18,16),8,-19],7);
      for (const [delay, length, pitch] of [[0,.8,416],[.81,.34,384],[1.17,1.14,395]]) {
        this.tone(owl,t+delay,length,.029,pitch,pitch*.895,length*.26);
        this.tone(owl,t+delay,length,.003,pitch*2,pitch*1.8,length*.22);
      }
      this.nextBird = t + between(59,108);
    }
    if (this.radioOn) this.scheduleRadio(t);
  }
  bells(out,t,level) {
    for (const [offset,note] of [[0,86],[.16,93],[.48,88],[1.15,81]]) {
      const f = hz(note), start = t + offset + between(0,.09);
      this.tone(out,start,2.7,level,f);
      this.tone(out,start,2.3,level*.4,f*1.002);
      this.tone(out,start,1.4,level*.11,f*2.72);
    }
  }
  toggleRadio(pos) {
    if (!this.radio) {
      this.keys = [45,63,76].map(note => keySample(this.ctx,note));
      const receiver = this.spatial(this.room,pos,2.2);
      this.radio = this.gain(this.filter(this.filter(receiver,'highpass',115),'lowpass',3100),0);
      this.sample(this.radio,this.noise,this.ctx.currentTime,.014,.8,true);
    }
    this.radioOn = !this.radioOn;
    const t = this.ctx.currentTime;
    this.radio.gain.setTargetAtTime(this.radioOn ? .46 : 0,t,.035);
    if (!this.radioOn) {
      for (const sound of this.voices) sound.stop(t+.19);
      this.voices.clear();
      return;
    }
    this.bar = 0;
    this.barTime = t+.16;
    this.scheduleRadio(t);
  }
  scheduleRadio(now) {
    if (this.barTime > now+.9) return;
    const t = Math.max(this.barTime,now+.02), beat = .805;
    const [bass,mid,high,...tune] = waltz[this.bar];
    const note = (n,offset,level) => {
      if (!n) return;
      const index = n < 52 ? 0 : n < 71 ? 1 : 2;
      const ratio = hz(n)/hz([45,63,76][index]) * between(.998,1.002);
      const sound = this.sample(this.radio,this.keys[index],t+offset*beat+between(0,.017),
        level * between(.89,1),ratio);
      this.voices.add(sound);
      sound.onended = () => this.voices.delete(sound);
    };
    note(bass,0,.24);
    note(mid, .57,.143);
    note(high,1.01,.14);
    note(mid,2.03,.099);
    note(high,2.09,.084);
    for (let i = 0; i < 3; i++) note(tune[i],i,.22-i*.018);
    this.barTime = t+beat*3;
    this.bar = (this.bar+1) % waltz.length;
  }
  play(name,pos = anchors[name]) {
    if (!this.ctx || this.paused) return;
    const t = this.ctx.currentTime + .007;
    const out = this.spatial(this.effects,pos);
    const tone = (...args) => this.tone(out,...args);
    const hiss = (...args) => this.hiss(out,...args);
    const snap = (time,level=1) => {
      hiss(time,.083,.19*level,2400,530,.001);
      tone(time,.105,.088*level,550,290);
    };
    const cup = (time,level=1) => {
      hiss(time,.063,.078*level,1550,740,.001);
      tone(time,.36,.036*level,1037);
      tone(time,.21,.022*level,1664);
      tone(time,.08,.061*level,219,153);
    };
    switch (name) {
      case 'snow': {
        this.lastStep = (this.lastStep+1+Math.floor(between(0,4)))%this.contacts.length;
        this.sample(this.filter(out,'lowpass',4700),this.contacts[this.lastStep],
          t,between(.34,.42),between(.88,1.06));
        break;
      }
      case 'wood':
        for (const [time,level] of [[t,1],[t+between(.083,.127),.54]]) {
          tone(time,.35,.12*level,between(110,129),71);
          tone(time,.26,.051*level,between(196,224),198);
          tone(time,.14,.024*level,414,391);
          hiss(time,.195,.17*level,702,250,.007);
        }
        if (Math.random() < .28) tone(t+.07,.32,.025,315,412,.072,'triangle');
        break;
      case 'breath':
        hiss(t,1.76,.061,880,510,.27,.105);
        hiss(t+.14,1.35,.019,1840,1060,.18);
        hiss(t,1.59,.059,340,260,.22,.11,1.85);
        break;
      case 'open':
      case 'close': {
        const shut = name === 'close';
        if (!shut) { snap(t,.83); snap(t+.075,.65); }
        const creak = tone(t+.089,.59,.035,shut?411:316,shut?281:395,.14,'triangle');
        const wobble = this.ctx.createOscillator();
        wobble.frequency.value = 28;
        wobble.connect(this.gain(creak.frequency,13));
        wobble.start(t);
        wobble.stop(t+.7);
        hiss(t+.065,.64,.094,516,312,.12);
        if (shut) {
          tone(t+.47,.48,.16,118,66);
          hiss(t+.47,.32,.28,398,199,.006);
          snap(t+.495);
        }
        break;
      }
      case 'mailbox':
        snap(t);
        tone(t+.04,.34,.028,790,492,.032,'triangle');
        for (const [f,a] of [[203,.09],[486,.057],[983,.027],[1688,.014]]) {
          tone(t+.249,.61,a,f);
        }
        hiss(t+.24,.27,.166,1680,348,.005);
        break;
      case 'boil':
        snap(t,.76);
        this.sample(out,this.boiling,t,.24);
        hiss(t+.08,3.95,.245,195,810,2.98,.46);
        hiss(t+.32,3.74,.076,715,2160,2.84,.42);
        tone(t+2.35,1.6,.027,760,918,.87);
        snap(t+3.92);
        break;
      case 'pour':
        this.sample(out,this.pouring,t,.52);
        hiss(t,1.58,.163,1230,2070,.14,1.06);
        hiss(t+.08,1.44,.115,308,538,.17,.89,2.1);
        cup(t+1.56);
        break;
      case 'sip':
        hiss(t,.8,.101,745,473,.12,.18);
        hiss(t+.08,.47,.035,1980,845,.058,.09);
        tone(t+.47,.24,.049,216,113,.034);
        cup(t+.85,.55);
        break;
      case 'chime': this.bells(out,t,.041); break;
      case 'radio': snap(t,.7); this.toggleRadio(pos); break;
      case 'wipe':
        hiss(t,.55,.172,870,1810,.12);
        hiss(t+.26,.65,.125,1600,615,.116);
        break;
      case 'switch': snap(t,.74); snap(t+.047,.42); break;
    }
  }
}
