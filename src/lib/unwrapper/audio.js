// All sound is synthesised, so there is nothing to download.
export function createAudio() {
	let ctx;
	let master;
	let music;
	let muted = false;
	let noise;
	let timer;
	let beat = 0;
	let nextAt = 0;

	function unlock() {
		if (ctx) {
			if (ctx.state === 'suspended') ctx.resume();
			return;
		}
		const AC = window.AudioContext || window.webkitAudioContext;
		if (!AC) return;
		ctx = new AC();
		master = ctx.createGain();
		master.gain.value = muted ? 0 : 0.7;
		const comp = ctx.createDynamicsCompressor();
		master.connect(comp).connect(ctx.destination);
		music = ctx.createGain();
		music.gain.value = 0.16;
		music.connect(master);
		noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
		const d = noise.getChannelData(0);
		for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
		nextAt = ctx.currentTime + 0.1;
		timer = setInterval(schedule, 60);
	}

	const env = (g, t, a, peak, dur) => {
		g.gain.setValueAtTime(0.0001, t);
		g.gain.exponentialRampToValueAtTime(peak, t + a);
		g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
	};
	function tone(f0, f1, dur, { type = 'sine', vol = 0.3, at = 0, attack = 0.006, out = master } = {}) {
		if (!ctx) return;
		const t = ctx.currentTime + at;
		const o = ctx.createOscillator();
		const g = ctx.createGain();
		o.type = type;
		o.frequency.setValueAtTime(f0, t);
		o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
		env(g, t, attack, vol, dur);
		o.connect(g).connect(out);
		o.start(t);
		o.stop(t + dur + 0.02);
	}
	function hiss(f0, f1, dur, { vol = 0.3, q = 1, at = 0, type = 'bandpass', attack = 0.004 } = {}) {
		if (!ctx) return;
		const t = ctx.currentTime + at;
		const s = ctx.createBufferSource();
		s.buffer = noise;
		s.loop = true;
		const f = ctx.createBiquadFilter();
		f.type = type;
		f.Q.value = q;
		f.frequency.setValueAtTime(f0, t);
		f.frequency.exponentialRampToValueAtTime(f1, t + dur);
		const g = ctx.createGain();
		env(g, t, attack, vol, dur);
		s.connect(f).connect(g).connect(master);
		s.start(t, Math.random() * 0.5);
		s.stop(t + dur + 0.02);
	}

	// Two public-domain carols, as [midi note, eighth notes].
	const JINGLE = [[76, 2], [76, 2], [76, 4], [76, 2], [76, 2], [76, 4], [76, 2], [79, 2], [72, 3], [74, 1], [76, 8], [77, 2], [77, 2], [77, 3], [77, 1], [77, 2], [76, 2], [76, 2], [76, 1], [76, 1], [76, 2], [74, 2], [74, 2], [76, 2], [74, 4], [79, 4],
		[76, 2], [76, 2], [76, 4], [76, 2], [76, 2], [76, 4], [76, 2], [79, 2], [72, 3], [74, 1], [76, 8], [77, 2], [77, 2], [77, 3], [77, 1], [77, 2], [76, 2], [76, 2], [76, 1], [76, 1], [79, 2], [79, 2], [77, 2], [74, 2], [72, 8]];
	const DECK_A = [[79, 3], [77, 1], [76, 2], [74, 2], [72, 2], [74, 2], [76, 2], [72, 2], [74, 1], [76, 1], [77, 1], [74, 1], [76, 3], [74, 1], [72, 2], [71, 2], [72, 4]];
	const SONG = [...JINGLE, ...DECK_A, ...DECK_A];
	const STEP = 0.158;
	const hz = (m) => 440 * 2 ** ((m - 69) / 12);
	function schedule() {
		if (!ctx || ctx.state !== 'running') return;
		if (nextAt < ctx.currentTime - 1) nextAt = ctx.currentTime + 0.05;
		while (nextAt < ctx.currentTime + 0.25) {
			const [n, len] = SONG[beat % SONG.length];
			const at = Math.max(0, nextAt - ctx.currentTime);
			const d = Math.min(1.1, len * STEP * 1.6);
			tone(hz(n), hz(n), d, { type: 'triangle', vol: 0.5, at, out: music });
			tone(hz(n + 12), hz(n + 12), d * 0.6, { vol: 0.22, at, out: music });
			if (len >= 2) {
				const root = n >= 77 ? 53 : n === 74 || n === 71 || n === 79 ? 55 : 48;
				tone(hz(root), hz(root), 0.3, { type: 'triangle', vol: 0.45, at, out: music });
			}
			nextAt += len * STEP;
			beat++;
		}
	}

	const sfx = {
		rip() {
			const d = 0.16 + Math.random() * 0.14;
			hiss(1800 + Math.random() * 1500, 5200, d, { vol: 0.5, q: 0.7 });
			for (let i = 0; i < 5; i++) hiss(3500, 2500, 0.03, { vol: 0.35, at: Math.random() * d });
		},
		pop: () => tone(300, 900, 0.12, { vol: 0.4 }),
		click: () => tone(700, 500, 0.06, { type: 'triangle', vol: 0.25 }),
		whoosh: () => hiss(300, 1600, 0.35, { vol: 0.3, attack: 0.12 }),
		thud: () => {
			tone(150, 45, 0.22, { vol: 0.7 });
			hiss(400, 120, 0.12, { vol: 0.25, type: 'lowpass' });
		},
		rattle: () => {
			for (let i = 0; i < 6; i++) hiss(500, 300, 0.05, { vol: 0.4, at: i * 0.07 });
		},
		boing: () => {
			tone(160, 520, 0.18, { type: 'triangle', vol: 0.4 });
			tone(520, 220, 0.3, { type: 'triangle', vol: 0.3, at: 0.17 });
		},
		baa(vol = 0.5, dur = 0.95) {
			if (!ctx) return;
			const t = ctx.currentTime;
			const o = ctx.createOscillator();
			o.type = 'sawtooth';
			o.frequency.setValueAtTime(330, t);
			o.frequency.linearRampToValueAtTime(265, t + dur);
			const lfo = ctx.createOscillator();
			lfo.frequency.value = 9;
			const lg = ctx.createGain();
			lg.gain.value = 26;
			lfo.connect(lg).connect(o.frequency);
			const out = ctx.createGain();
			env(out, t, 0.06, vol, dur);
			for (const [f, q, v] of [[820, 5, 1], [1500, 7, 0.7], [2700, 6, 0.3]]) {
				const b = ctx.createBiquadFilter();
				b.type = 'bandpass';
				b.frequency.value = f;
				b.Q.value = q;
				const g = ctx.createGain();
				g.gain.value = v * 2;
				o.connect(b).connect(g).connect(out);
			}
			out.connect(master);
			for (const n of [o, lfo]) {
				n.start(t);
				n.stop(t + dur + 0.05);
			}
		},
		inhale: () => hiss(500, 2400, 0.8, { vol: 0.22, attack: 0.6 }),
		sneeze: () => {
			hiss(3200, 500, 0.45, { vol: 0.8, q: 0.5 });
			tone(420, 90, 0.35, { type: 'sawtooth', vol: 0.3 });
		},
		chomp: () => {
			hiss(900, 400, 0.07, { vol: 0.6 });
			tone(220, 120, 0.06, { type: 'square', vol: 0.12 });
		},
		creak: () => tone(110, 210, 1.1, { type: 'sawtooth', vol: 0.12, attack: 0.3 }),
		crash: () => {
			tone(110, 30, 0.6, { vol: 0.9 });
			hiss(2600, 200, 0.8, { vol: 0.7, q: 0.4 });
			for (let i = 0; i < 9; i++) tone(1600 + Math.random() * 2400, 1500, 0.3, { vol: 0.08, at: 0.05 + Math.random() * 0.6 });
		},
		piano: () => [36, 37, 41, 44, 48, 49, 54, 59, 63, 66].forEach((n, i) => tone(hz(n), hz(n), 1.8, { type: 'triangle', vol: 0.16, at: i * 0.012 })),
		scurry: () => {
			for (let i = 0; i < 4; i++) hiss(700, 350, 0.04, { vol: 0.2, at: i * 0.06 });
		},
		scream: () => {
			for (let i = 0; i < 6; i++) {
				const f = 420 + i * 95 + Math.random() * 40;
				tone(f, f * 1.7, 0.55, { type: 'triangle', vol: 0.09, at: Math.random() * 0.15, attack: 0.04 });
			}
		},
		jingle: () => [0, 4, 7, 12].forEach((n, i) => tone(hz(84 + n), hz(84 + n), 0.5, { vol: 0.16, at: i * 0.07 })),
		cheer: () => {
			for (let i = 0; i < 6; i++) {
				const f = 260 + i * 62 + Math.random() * 30;
				tone(f, f * 1.45, 0.65, { type: 'triangle', vol: 0.1, at: Math.random() * 0.12, attack: 0.08 });
			}
			for (let i = 0; i < 14; i++) hiss(1400, 1100, 0.04, { vol: 0.22, at: 0.1 + Math.random() * 0.9 });
		},
		gasp: () => hiss(700, 1900, 0.4, { vol: 0.25, q: 2, attack: 0.2 }),
		swish: () => {
			hiss(4000, 900, 0.28, { vol: 0.5 });
			tone(880, 1320, 0.25, { vol: 0.2, at: 0.08 });
		},
		aww: () => tone(330, 215, 0.6, { type: 'triangle', vol: 0.2, attack: 0.08 }),
		bonk: () => tone(500, 180, 0.14, { type: 'square', vol: 0.18 }),
		splat: () => tone(600 + Math.random() * 500, 180, 0.12, { vol: 0.14 }),
		rumble: () => hiss(90, 220, 1.4, { vol: 0.9, type: 'lowpass', attack: 1.1 }),
		fanfare: () => [[67, 0], [72, 0.14], [76, 0.28], [79, 0.42], [84, 0.62]].forEach(([n, at]) => {
			tone(hz(n), hz(n), 0.5, { type: 'square', vol: 0.09, at });
			tone(hz(n), hz(n), 0.6, { type: 'triangle', vol: 0.25, at });
		})
	};
	return {
		unlock,
		play(name, ...a) {
			if (!ctx || muted) return;
			sfx[name]?.(...a);
		},
		duck(on) {
			if (ctx) music.gain.setTargetAtTime(on ? 0.05 : 0.16, ctx.currentTime, 0.3);
		},
		setMuted(m) {
			muted = m;
			if (ctx) master.gain.setTargetAtTime(m ? 0 : 0.7, ctx.currentTime, 0.02);
		},
		dispose() {
			clearInterval(timer);
			ctx?.close();
		}
	};
}
