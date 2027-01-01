/* Shared by scroll-invite.html and invitevideo.html
   - Joy.petals(canvas)  : falling flower petals
   - JoyMusic            : synthesized shehnai + tanpura + soft dholak (raga Yaman, original tune)
   To use a real song instead, drop it in as assets/music.mp3 — it is played automatically when present. */
(function () {
  /* ================= falling petals ================= */
  const COLORS = ['#f8bbd0', '#f48fb1', '#f06292', '#ffe0b2', '#ffcc80', '#ffb300', '#fff3e0', '#ffffff', '#e57399'];
  const Joy = {};
  Joy.petals = function (cv, count) {
    const cx = cv.getContext('2d');
    let petals = [];
    const n = count || (innerWidth < 700 ? 28 : 55);
    const make = (fromTop, fast) => ({
      x: Math.random() * cv.width, y: fromTop ? -20 - Math.random() * cv.height * (fast ? 1.2 : 0) : Math.random() * cv.height,
      s: 7 + Math.random() * 10, rot: Math.random() * 6.28, vr: (Math.random() - .5) * .04,
      vy: (fast ? 2.6 : .7) + Math.random() * 1.1, ph: Math.random() * 6.28, sw: .6 + Math.random() * 1.2,
      flip: Math.random() * 6.28, vf: .02 + Math.random() * .04, c: COLORS[Math.floor(Math.random() * COLORS.length)], a: .75 + Math.random() * .25
    });
    function size() { cv.width = innerWidth; cv.height = innerHeight; }
    size(); addEventListener('resize', size);
    petals = Array.from({ length: n }, () => make(false));
    (function draw() {
      cx.clearRect(0, 0, cv.width, cv.height);
      for (const p of petals) {
        p.ph += .012; p.flip += p.vf; p.rot += p.vr;
        p.y += p.vy; p.x += Math.sin(p.ph) * p.sw;
        if (p.y > cv.height + 24) { Object.assign(p, make(true)); p.x = Math.random() * cv.width; }
        cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.scale(1, Math.max(.25, Math.abs(Math.cos(p.flip))));
        cx.globalAlpha = p.a; cx.fillStyle = p.c; cx.shadowColor = 'rgba(190,80,110,.25)'; cx.shadowBlur = 4;
        const s = p.s; cx.beginPath(); cx.moveTo(0, -s);
        cx.bezierCurveTo(s * .95, -s * .4, s * .7, s * .85, 0, s); cx.bezierCurveTo(-s * .7, s * .85, -s * .95, -s * .4, 0, -s);
        cx.fill(); cx.restore();
      }
      requestAnimationFrame(draw);
    })();
    Joy.burst = k => { for (let i = 0; i < k; i++) petals.push(make(true, true)); setTimeout(() => { petals.length = Math.max(n, petals.length - k); }, 9000); };
  };
  /* drifting golden bokeh lights (cinematic) */
  Joy.bokeh = function (cv) {
    const cx = cv.getContext('2d'); let bs = [];
    function size() {
      cv.width = innerWidth; cv.height = innerHeight;
      bs = Array.from({ length: 24 }, () => ({ x: Math.random() * cv.width, y: Math.random() * cv.height, r: 18 + Math.random() * 64, vx: (Math.random() - .5) * .25, vy: -.1 - Math.random() * .35, a: .1 + Math.random() * .2, ph: Math.random() * 6.28 }));
    }
    size(); addEventListener('resize', size);
    (function draw() {
      cx.clearRect(0, 0, cv.width, cv.height);
      for (const b of bs) {
        b.x += b.vx; b.y += b.vy; b.ph += .012; if (b.y < -b.r) { b.y = cv.height + b.r; b.x = Math.random() * cv.width; }
        const a = b.a * (.6 + .4 * Math.sin(b.ph)), g = cx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
        g.addColorStop(0, `rgba(255,228,150,${a})`); g.addColorStop(.7, `rgba(255,200,110,${a * .6})`); g.addColorStop(1, 'rgba(255,200,110,0)');
        cx.fillStyle = g; cx.beginPath(); cx.arc(b.x, b.y, b.r, 0, 6.283); cx.fill();
      }
      requestAnimationFrame(draw);
    })();
  };
  window.Joy = Joy;

  /* ================= music ================= */
  const SA = 293.66, BEAT = 60 / 84;                       // Sa = D, ~84 bpm
  const R = { 'Ni_': 15 / 16, Sa: 1, Re: 9 / 8, Ga: 5 / 4, Mt: 45 / 32, Pa: 3 / 2, Dha: 5 / 3, Ni: 15 / 8, Sa2: 2, Re2: 9 / 4, Ga2: 5 / 2 };
  const parse = s => s.trim().split(/\s+/).map(x => { const [n, b] = x.split(':'); return [n === '-' ? 0 : SA * R[n], +b]; });
  const PH = {
    A: parse('Ni_:1 Re:1 Ga:1 Re:1 Ga:1 Mt:1 Pa:2 Mt:1 Ga:1 Re:1 Ni_:1 Re:1 Sa:3 -:1'),
    B: parse('Pa:1 Dha:1 Ni:1 Dha:1 Ni:1 Sa2:1 Re2:2 Sa2:1 Ni:1 Dha:1 Pa:1 Mt:1 Ga:1 Re:1 Ga:3 -:1'),
    C: parse('Ga2:1 Re2:1 Sa2:1 Ni:1 Dha:2 Pa:2 Mt:1 Ga:1 Re:1 Ga:1 Re:1 Sa:4')
  };
  const SONG = ['A', 'B', 'A', 'C'].map(k => PH[k]);
  const SONG_BEATS = SONG.reduce((t, ph) => t + ph.reduce((u, n) => u + n[1], 0), 0);
  const SONG_LEN = SONG_BEATS * BEAT;

  function score(ctx, out, t0, dur, opt) {
    opt = opt || {};
    const tEnd = t0 + dur, sr = ctx.sampleRate;
    const G = (v = 0) => { const g = ctx.createGain(); g.gain.value = v; return g; };
    const master = G(.9), comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(out);
    if (opt.fade) { master.gain.setValueAtTime(.9, tEnd - 2); master.gain.linearRampToValueAtTime(0, tEnd - .1); }
    const L = Math.floor(sr * 2.8), ir = ctx.createBuffer(2, L, sr);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 2.2); }
    const rev = ctx.createConvolver(); rev.buffer = ir; const revG = G(.4); rev.connect(revG); revG.connect(master);
    const bus = G(1); bus.connect(master); bus.connect(rev);
    const noiseBuf = ctx.createBuffer(1, sr, sr); { const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }

    /* shehnai voice: reedy saw -> nasal formants, gentle vibrato */
    const vin = G(1), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4200;
    const vout = G(.55); lp.connect(vout); vout.connect(bus);
    [[1000, 3, 1.3], [2300, 4, 1]].forEach(([f, q, g]) => { const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; const bg = G(g); vin.connect(b); b.connect(bg); bg.connect(lp); });
    const dry = G(.3); vin.connect(dry); dry.connect(lp);
    const lfo = ctx.createOscillator(), lfoG = G(11); lfo.frequency.value = 5.3; lfo.connect(lfoG); lfo.start(t0); lfo.stop(tEnd + 1);
    function note(t, f, len, prev) {
      const end = t + len, e = G(0); e.connect(vin);
      e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(.9, t + .05);
      e.gain.linearRampToValueAtTime(.7, t + Math.min(.4, len * .5)); e.gain.setValueAtTime(.7, Math.max(t + .5 * len, end - .12)); e.gain.linearRampToValueAtTime(0, end + .08);
      [0, 7].forEach(c => {
        const o = ctx.createOscillator(); o.type = 'sawtooth'; o.detune.value = c; lfoG.connect(o.detune);
        if (prev && prev !== f) { o.frequency.setValueAtTime(prev, t); o.frequency.exponentialRampToValueAtTime(f, t + .08); } else o.frequency.value = f;
        o.connect(e); o.start(t); o.stop(end + .1);
      });
    }
    /* tanpura + dholak */
    function pluck(t, f) {
      const g = G(0), lf = ctx.createBiquadFilter(); lf.type = 'lowpass'; lf.frequency.setValueAtTime(3000, t); lf.frequency.exponentialRampToValueAtTime(500, t + 2.5);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.07, t + .01); g.gain.exponentialRampToValueAtTime(.0008, t + 3.2);
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(lf); lf.connect(g); g.connect(bus); o.start(t); o.stop(t + 3.3);
    }
    function thump(t, v) {
      const o = ctx.createOscillator(), g = G(0); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(70, t + .16);
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .32); o.connect(g); g.connect(bus); o.start(t); o.stop(t + .35);
    }
    function tick(t, v) {
      const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = G(0); n.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = 2500;
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .07); n.connect(f); f.connect(g); g.connect(bus); n.start(t); n.stop(t + .1);
    }
    const tp = [SA * .75, SA, SA, SA / 2];
    for (let t = t0, i = 0; t < tEnd; t += BEAT * 1.5, i++) pluck(t, tp[i % 4]);
    const intro = opt.first === false ? 0 : 8 * BEAT;
    const kher = [[0, .5, 0], [1, .1, 1], [2, .12, 1], [3, .22, 0], [4, .4, 0], [5, .1, 1], [6, .16, 0], [7, .1, 1]];   // [matra, vol, isTick]
    for (let t = t0 + intro, m = 0; t < tEnd; t += BEAT / 2, m++) { const [, v, k] = kher[m % 8]; k ? tick(t, v) : thump(t, v); }

    /* melody, cycled through the phrases until the time is up */
    let t = t0 + (opt.first === false ? 0 : 4 * BEAT), prev = null;
    while (t < tEnd) {
      for (const ph of SONG) for (const [f, b] of ph) {
        if (t >= tEnd) break;
        const len = Math.min(b * BEAT * .96, tEnd - t);
        if (f) { note(t, f, len, prev); prev = f; } else prev = null;
        t += b * BEAT;
      }
      prev = null;
    }
  }

  async function renderWav(dur) {
    const sr = 44100, ctx = new OfflineAudioContext(2, Math.ceil(sr * dur), sr);
    score(ctx, ctx.destination, 0, dur, { fade: true });
    const buf = await ctx.startRendering(), n = buf.length, ch = [buf.getChannelData(0), buf.getChannelData(1)];
    const bytes = new Uint8Array(44 + n * 4), v = new DataView(bytes.buffer);
    const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 4, true);
    for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) v.setInt16(44 + i * 4 + c * 2, Math.max(-1, Math.min(1, ch[c][i])) * 32767, true);
    let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s);
  }

  /* live playback: assets/music.mp3 only (no built-in substitute; a visible note is shown if it can't be played) */
  const MUSIC = 'assets/music.mp3?v=3';
  function musicNotice(msg) {
    const n = document.createElement('div'); n.textContent = msg;
    n.style.cssText = 'position:fixed;left:50%;bottom:4.5rem;transform:translateX(-50%);z-index:200;padding:.6rem 1.2rem;background:#fff;color:#a00;border:1px solid #a00;border-radius:8px;font:14px sans-serif';
    document.body.appendChild(n); setTimeout(() => n.remove(), 8000);
  }
  let ctx = null, outG = null, audio = null, muted = false, timer = null;
  function synthLoop() {
    ctx = new (window.AudioContext || window.webkitAudioContext)(); ctx.resume();
    outG = ctx.createGain(); outG.gain.value = muted ? 0 : 1; outG.connect(ctx.destination);
    let next = ctx.currentTime + .1, first = true;
    const sched = () => { while (next < ctx.currentTime + 12) { score(ctx, outG, next, SONG_LEN, { first }); first = false; next += SONG_LEN; } };
    sched(); timer = setInterval(sched, 3000);
  }
  const JoyMusic = {
    score, renderWav, songLength: SONG_LEN,
    MUSIC,
    musicNotice,
    start() {
      audio = new Audio(MUSIC); audio.loop = true; audio.volume = 1; audio.muted = muted;
      audio.addEventListener('error', () => musicNotice('Music file not found: assets/music.mp3 (upload it together with the page)'));
      audio.play().catch(e => { if (e.name !== 'NotSupportedError') musicNotice('Tap the music button to start the song'); });
    },
    toggle() {
      muted = !muted;
      if (audio) audio.muted = muted;
      if (outG) outG.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, .05);
      return !muted;
    }
  };
  window.JoyMusic = JoyMusic;
})();
