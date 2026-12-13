// Stereo field recordings, listener-relative foley and world-space sources.
// The Web Audio clock keeps the score and one-shot tails independent of FPS.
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

// Seconds in the trimmed, padded mono bank. See audio/CREDITS.md for sources.
const cues = {
  open: [0,1], close: [1,1.5], click: [2.5,.5], china: [3,.5],
  boil: [3.5,4.5], pour: [8,1.75], sip: [9.75,.75], breath: [10.5,1.25],
  mailOpen: [11.75,.75], mailClose: [12.5,.75], impact: [13.25,.75]
};
const trackBanks = { powder:[0,16], crust:[16,12], heel:[28,8], plank:[36,8] };
// Decoding is independent of the frame loop. No network request at play time.
async function decode(ctx, name) {
  const encoded = globalThis.sounds?.[name];
  if (!encoded) throw new Error('Missing audio asset ' + name);
  const raw = atob(encoded.slice(encoded.indexOf(',') + 1));
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return ctx.decodeAudioData(bytes.buffer);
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
    this.foot = -1;
    this.banks = Object.create(null);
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
  pan(out, amount) {
    if (!this.ctx.createStereoPanner) return out;
    const pan = this.ctx.createStereoPanner();
    pan.pan.value = amount;
    pan.connect(out);
    return pan;
  }
  slice(out, buffer, at, offset, duration, volume, rate) {
    if (!buffer || volume <= .001) return;
    const s = this.ctx.createBufferSource();
    s.buffer = buffer;
    s.playbackRate.value = rate;
    s.connect(this.gain(out,volume));
    s.start(at,offset,duration);
    return s;
  }
  cue(out, name, at, volume, rate = 1) {
    return this.slice(out,this.house,at,...cues[name],volume,rate);
  }
  // Draw every take once, keeping recently used sounds out of the next
  // few draws across shuffle boundaries. Each layer has its own rotation.
  draw(name, first, count) {
    const bank = this.banks[name] ??= { pool:[], recent:[] };
    if (!bank.pool.length) bank.pool = Array.from({length:count},(_,i)=>first+i);
    const ready = bank.pool.filter(i => !bank.recent.includes(i));
    const pick = ready[Math.floor(Math.random()*ready.length)];
    bank.pool.splice(bank.pool.indexOf(pick),1);
    bank.recent.unshift(pick);
    bank.recent.length = Math.min(3,bank.recent.length);
    return pick;
  }
  track(out, name, at, volume, rate) {
    const id = this.draw(name,...trackBanks[name]);
    return this.slice(out,this.tracks,at,id*.625,.625,volume,rate);
  }
  cloth(out, at, volume, rate) {
    const id = this.draw('cloth',0,8);
    return this.slice(out,this.house,at,14+id*.5,.5,volume,rate);
  }
  step({surface='snow',side=1,speed=1.9,depth=.65} = {}) {
    if (!this.ctx || this.paused || this.muted || !this.tracks) return;
    const at = this.ctx.currentTime+.005;
    const pace = Math.min(1,Math.max(0,(speed-.5)/2.9));
    const pressure = (.76+.38*pace)*between(.925,1.055);
    const rate = (.91+.17*pace)*between(.964,1.037);
    const out = this.pan(this.effects,side*between(.105,.19));
    if (surface === 'rug') {
      const felt=this.filter(out,'lowpass',1050);
      this.track(felt,'heel',at,pressure*.104,rate*.88);
      this.cloth(out,at+.019,pressure*.109,rate*.78);
    } else if (surface === 'wood' || surface === 'porch') {
      const porch = surface === 'porch';
      this.track(out,'heel',at,pressure*(porch ? .16 : .207),rate*between(.94,1));
      this.track(out,'plank',at+between(.006,.034),pressure*(porch ? .206 : .085),rate*(porch ? .91 : 1.01));
      // A little packed snow sheds from the tread on the outside stairs.
      if (porch) this.track(out,'crust',at+.041,.073*pressure,rate*.86);
    } else {
      // On packed paths the bright fracture arrives with the heel. In a
      // drift, powder takes the player's weight before the toe rolls in.
      const fill = surface === 'ice' ? .12 : Math.max(.34,Math.min(1,depth));
      const weight = (.145+.189*fill)*pressure;
      this.track(out,'powder',at,weight,rate*(1.08-.15*fill));
      this.track(out,'crust',at+between(.002,.018)+fill*.048,
        (.214-.129*fill)*pressure,rate*between(.91,1.04));
    }
    this.cloth(this.pan(this.effects,-side*.18),at+between(.068,.144),
      (.023+.038*pace)*pressure,rate*between(.83,1.04));
  }
  async load(name) {
    try {
      const buffer = await decode(this.ctx,name);
      if (name === 'tracks.wav') this.tracks = buffer;
      if (name === 'house.wav') this.house = buffer;
      if (name === 'wind.mp3' || name === 'hearth.mp3') {
        const isWind = name === 'wind.mp3';
        const target = isWind ? this.outdoors : this.spatial(this.room,[13.25,.78,-3.55],2.9);
        const loop = this.gain(target,0);
        const at = this.ctx.currentTime;
        loop.gain.setTargetAtTime(isWind ? .115 : .185,at,.47);
        this.sample(loop,buffer,at,1,isWind ? 1 : .956,true);
        if (isWind) this.wind = loop;
      }
    } catch (error) {
      console.warn('Juniper Lane could not decode ' + name,error);
    }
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
    this.wall.connect(this.reverb);
    this.noise = mono(c, 6.7, a => {
      for (let j = 0; j < a.length; j++) a[j] = white();
    });
    this.ready = Promise.all(['tracks.wav','house.wav','wind.mp3','hearth.mp3']
      .map(name => this.load(name)));
    this.nextChime = c.currentTime + between(14,37);
    this.nextGust = c.currentTime + between(1.4,4.5);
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
      this.bells(this.spatial(this.outdoors,[7.45,2.56,3.3],3.2),t,.015);
      this.nextChime = t + between(33,71);
    }
    if (this.wind && t > this.nextGust) {
      this.wind.gain.setTargetAtTime(between(.084,.137),t,between(1.7,3.6));
      this.nextGust = t + between(5.4,11.8);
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
    this.radio.gain.setTargetAtTime(this.radioOn ? .38 : 0,t,.035);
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
    const t = this.ctx.currentTime+.005;
    if (['snow','wood','ice','porch'].includes(name)) {
      this.step({surface:name,side:this.foot *= -1});
      return;
    }
    const out = this.spatial(this.effects,pos,name === 'impact' ? 4.2 : 1.7);
    const cue = (sound,delay,gain,rate=1) => this.cue(out,sound,t+delay,gain,rate);
    const sleeve = (delay,gain,rate) => this.cloth(out,t+delay,gain,rate);
    switch (name) {
      case 'breath':
        cue('breath',0,between(.048,.072),between(.76,.92));
        break;
      case 'open':
        cue('open',0,.32,between(.91,1.02));
        sleeve(.117,.068,.84);
        break;
      case 'close':
        cue('close',.08,.38,.936);
        break;
      case 'mailbox':
        this.mailOpen = !this.mailOpen;
        cue(this.mailOpen ? 'mailOpen' : 'mailClose',0,.274,between(.88,.98));
        break;
      case 'boil':
        cue('click',0,.15);
        this.cue(this.filter(out,'highpass',285),'boil',t+.067,.163,1.105);
        cue('click',3.898,.135,.85);
        break;
      case 'pour':
        cue('china',0,.144,.98);
        cue('pour',.586,.219,1.21);
        cue('china',2.053,.144,.889);
        break;
      case 'sip':
        sleeve(0,.062,.92);
        cue('sip',.46,.155,between(.895,1));
        sleeve(.933,.044,.86);
        break;
      case 'pack':
        sleeve(0,.146,.92);
        this.track(out,'powder',t+.022,.211,between(.79,.94));
        this.track(out,'crust',t+.116,.115,between(.865,.976));
        break;
      case 'throw':
        this.cloth(this.pan(out,.23),t,.227,between(1.12,1.29));
        this.track(out,'crust',t+.044,.056,1.27);
        break;
      case 'impact':
        cue('impact',0,.50,between(.83,1.065));
        this.track(out,'powder',t,.37,between(1.12,1.39));
        break;
      case 'chime':
        cue('click',0,.104,1.19);
        this.bells(out,t+.05,.037);
        break;
      case 'radio':
        cue('click',0,.162,1.21);
        this.toggleRadio(pos);
        break;
      case 'wipe':
        sleeve(0,.211,.911);
        sleeve(.369,.199,.836);
        this.track(out,'crust',t+.14,.048,.736);
        break;
      case 'switch': cue('china',0,.172,.94); break;
    }
  }
}
