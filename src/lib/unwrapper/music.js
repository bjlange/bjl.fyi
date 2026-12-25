// The soundtrack: a medley of two public-domain carols, played by a small synthesised band.

// Melodies are note:beats (one beat if left out). Chords are one or two to a bar.
export const TUNES = {
	jingle: {
		beats: 4,
		melody: `E5 E5 E5:2 | E5 E5 E5:2 | E5 G5 C5:1.5 D5:.5 | E5:4 | F5 F5 F5:1.5 F5:.5 | F5 E5 E5 E5:.5 E5:.5 | E5 D5 D5 E5 | D5:2 G5:2 |
			E5 E5 E5:2 | E5 E5 E5:2 | E5 G5 C5:1.5 D5:.5 | E5:4 | F5 F5 F5:1.5 F5:.5 | F5 E5 E5 E5:.5 E5:.5 | G5 G5 F5 D5 | C5:4`,
		chords: 'C | Am | C | C7 | F | C | D7 | G7 | C | Am | C | C7 | F | C A7 | Dm G7 | C'
	},
	dashing: {
		beats: 4,
		melody: `G4 E5 D5 C5 | G4:3 G4:.5 G4:.5 | G4 E5 D5 C5 | A4:4 | A4 F5 E5 D5 | B4:4 | G5 G5 F5 D5 | E5:4 |
			G4 E5 D5 C5 | G4:4 | G4 E5 D5 C5 | A4:3 A4 | A4 F5 E5 D5 | G5 G5 G5 G5 | A5 G5 F5 D5 | C5:2 G5:2`,
		chords: 'C | C | C C7 | F | Dm | G7 | G7 | C | C | C | C C7 | F | Dm | G7 | G7 | C G7'
	},
	deck: {
		beats: 4,
		melody: `G5:1.5 F5:.5 E5 D5 | C5 D5 E5 C5 | D5:.5 E5:.5 F5:.5 D5:.5 E5:1.5 D5:.5 | C5 B4 C5:2 |
			G5:1.5 F5:.5 E5 D5 | C5 D5 E5 C5 | D5:.5 E5:.5 F5:.5 D5:.5 E5:1.5 D5:.5 | C5 B4 C5:2 |
			D5:1.5 E5:.5 F5 D5 | E5:1.5 F5:.5 G5 D5 | E5:.5 F#5:.5 G5 A5:.5 B5:.5 C6 | B5 A5 G5:2 |
			G5:1.5 F5:.5 E5 D5 | C5 D5 E5 C5 | A5:.5 A5:.5 A5:.5 A5:.5 G5:1.5 F5:.5 | E5 D5 C5:2`,
		chords: 'C | Am | G7 C | G7 C | C | Am | G7 C | G7 C | G7 | C G7 | Em Am | D7 G7 | C | Am | F C | G7 C'
	}
};

// What the band plays, round and round. The tempo and key stay put so it runs together as one piece.
const BPM = 172;
export const SET = [
	{ tune: 'jingle', lead: ['piano', 'bell'], bass: 'two', comp: 'stride', drums: 'brush' },
	{ tune: 'dashing', lead: ['vibes', 'piano'], bass: 'two', comp: 'stride', drums: 'brush', strings: true },
	{ tune: 'jingle', lead: ['piano', 'bell'], harmony: 'vibes', bass: 'walk', comp: 'swing', drums: 'swing', strings: true },
	{ tune: 'deck', lead: ['bell', 'piano'], harmony: 'vibes', bass: 'walk', comp: 'swing', drums: 'swing', strings: true }
];

const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const pitch = (s) => PC[s[0]] + (s[1] === '#' ? 1 : 0);
const CHORDS = { '': [0, 4, 7, 9], 7: [0, 4, 10, 14], m: [0, 3, 7, 10] };
function chord(s) {
	const [, root, kind] = s.match(/^([A-G]#?)(.*)$/);
	return { root: pitch(root), tones: CHORDS[kind].map((i) => (pitch(root) + i) % 12), third: kind === 'm' ? 3 : 4 };
}
export const parse = (tune) => ({
	beats: tune.beats,
	bars: tune.melody.split('|').map((b) => {
		let at = 0;
		return b.trim().split(/\s+/).map((s) => {
			const [n, d = 1] = s.split(':');
			const note = { at, dur: +d, midi: pitch(n) + 12 * (+n.at(-1) + 1) };
			at += +d;
			return note;
		});
	}),
	chords: tune.chords.split('|').map((b) => b.trim().split(/\s+/).map(chord))
});

const hz = (m) => 440 * 2 ** ((m - 69) / 12);
/** The lowest note with this pitch class at or above `low`. */
const above = (pc, low) => low + ((((pc - low) % 12) + 12) % 12);

// [pan, reverb, volume]
const CHANNELS = { lead: [0, 0.25, 1], bell: [0.35, 0.4, 1], comp: [-0.35, 0.16, 1.7], strings: [0.2, 0.45, 2.2], bass: [0, 0.04, 0.72], drums: [-0.1, 0.1, 1.6] };

export function createMusic(ctx, out) {
	const wave = (h) => ctx.createPeriodicWave(new Float32Array(h.length + 1), new Float32Array([0, ...h]));
	const WAVES = {
		piano: wave([1, 0.5, 0.28, 0.2, 0.1, 0.07, 0.04]),
		strings: wave([1, 0.55, 0.38, 0.28, 0.2, 0.15, 0.11, 0.08]),
		bass: wave([1, 0.45, 0.2, 0.09, 0.04])
	};
	const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
	const nd = noise.getChannelData(0);
	for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

	// A living-room-sized reverb, so the notes don't stop dead.
	const room = ctx.createConvolver();
	const ir = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 1.7), ctx.sampleRate);
	for (let c = 0; c < 2; c++) {
		const d = ir.getChannelData(c);
		let lp = 0;
		for (let i = 0; i < d.length; i++) {
			lp += (Math.random() * 2 - 1 - lp) * 0.35;
			d[i] = lp * (1 - i / d.length) ** 3.2;
		}
	}
	room.buffer = ir;
	room.connect(out);

	const ch = {};
	for (const [name, [pan, wet, vol]] of Object.entries(CHANNELS)) {
		const g = (ch[name] = ctx.createGain());
		g.gain.value = vol;
		const p = ctx.createStereoPanner();
		p.pan.value = pan;
		const w = ctx.createGain();
		w.gain.value = wet;
		g.connect(p);
		p.connect(out);
		p.connect(w).connect(room);
	}

	/** One note. It falls towards `sus` while held, then releases. */
	function note(to, t, midi, dur, vol, { w, type = 'sine', attack = 0.005, decay = 0.4, sus = 0, rel = 0.08, ratio = 1, cut, cents = 0 }) {
		const o = ctx.createOscillator();
		if (w) o.setPeriodicWave(WAVES[w]);
		else o.type = type;
		const f = hz(midi) * ratio;
		o.frequency.value = f;
		o.detune.value = cents;
		const g = ctx.createGain();
		g.gain.setValueAtTime(0, t);
		g.gain.linearRampToValueAtTime(vol, t + attack);
		g.gain.setTargetAtTime(vol * sus, t + attack, decay);
		g.gain.setTargetAtTime(0, t + Math.max(dur, attack + 0.02), rel);
		const end = t + Math.max(dur, attack + 0.02) + rel * 7;
		if (cut) {
			const lp = ctx.createBiquadFilter();
			lp.type = 'lowpass';
			lp.frequency.setValueAtTime(cut[0], t);
			lp.frequency.setTargetAtTime(cut[1], t, cut[2]);
			o.connect(lp).connect(g);
		} else o.connect(g);
		g.connect(to);
		o.start(t);
		o.stop(end);
	}
	function burst(to, t, dur, vol, type, freq, q = 0.8, attack = 0.002) {
		const s = ctx.createBufferSource();
		s.buffer = noise;
		s.loop = true;
		const f = ctx.createBiquadFilter();
		f.type = type;
		f.frequency.value = freq;
		f.Q.value = q;
		const g = ctx.createGain();
		g.gain.setValueAtTime(0, t);
		g.gain.linearRampToValueAtTime(vol, t + attack);
		g.gain.setTargetAtTime(0, t + attack, dur / 3);
		s.connect(f).connect(g).connect(to);
		s.start(t, Math.random() * 0.9);
		s.stop(t + attack + dur * 2);
	}

	const play = {
		piano: (c, t, m, d, v) => note(c.lead, t, m, Math.max(d, 0.25), v * 0.5, { w: 'piano', decay: 0.45, rel: 0.12, cut: [5200, 1300, 0.25] }),
		bell(c, t, m, d, v) {
			note(c.bell, t, m + 12, 0.9, v * 0.2, { decay: 0.35, rel: 0.25 });
			note(c.bell, t, m + 12, 0.12, v * 0.07, { ratio: 2.76, decay: 0.06 });
		},
		vibes(c, t, m, d, v) {
			note(c.lead, t, m, Math.max(d, 0.5), v * 0.44, { decay: 0.7, rel: 0.25 });
			note(c.lead, t, m, 0.2, v * 0.1, { ratio: 4, decay: 0.09 });
		}
	};
	const drum = {
		kick(c, t, v) {
			const o = ctx.createOscillator();
			const g = ctx.createGain();
			o.frequency.setValueAtTime(120, t);
			o.frequency.exponentialRampToValueAtTime(46, t + 0.09);
			g.gain.setValueAtTime(v * 0.7, t);
			g.gain.setTargetAtTime(0, t + 0.01, 0.06);
			o.connect(g).connect(c.drums);
			o.start(t);
			o.stop(t + 0.45);
		},
		brush: (c, t, v) => burst(c.drums, t, 0.16, v * 0.2, 'bandpass', 2600, 0.5, 0.012),
		snare(c, t, v) {
			burst(c.drums, t, 0.13, v * 0.26, 'bandpass', 2100, 0.5);
			note(c.drums, t, 55, 0.05, v * 0.16, { decay: 0.03, rel: 0.03 });
		},
		ride: (c, t, v) => burst(c.drums, t, 0.16, v * 0.09, 'highpass', 7500),
		sleigh(c, t, v) {
			burst(c.drums, t, 0.12, v * 0.17, 'bandpass', 8200, 2.2);
			burst(c.drums, t + 0.028, 0.1, v * 0.1, 'bandpass', 9800, 3);
		}
	};
	// [drum, beat, loudness] for a bar of four.
	const GROOVES = {
		brush: [['kick', 0, 0.6], ['brush', 1, 0.9], ['kick', 2, 0.5], ['brush', 3, 1], ['sleigh', 0, 1], ['sleigh', 1, 0.6], ['sleigh', 2, 0.9], ['sleigh', 3, 0.6], ['sleigh', 3.5, 0.4]],
		swing: [['kick', 0, 0.55], ['snare', 1, 0.7], ['kick', 2, 0.45], ['snare', 3, 0.8], ['ride', 0, 1], ['ride', 1, 1.2], ['ride', 1.5, 0.7], ['ride', 2, 1], ['ride', 3, 1.2], ['ride', 3.5, 0.7], ['sleigh', 1, 0.7], ['sleigh', 3, 0.8]]
	};

	const tunes = Object.fromEntries(Object.entries(TUNES).map(([k, t]) => [k, parse(t)]));
	let section = 0;
	let bar = 0;
	let nextBar = ctx.currentTime + 0.1;

	function playBar(t0) {
		const c = ch;
		const sec = SET[section];
		const tune = tunes[sec.tune];
		const spb = 60 / BPM;
		const { beats } = tune;
		// Swing: off-beat eighths land late. Everything is also nudged a hair, like people playing.
		const when = (b) => {
			const f = b % 1;
			const at = Math.abs(f - 0.5) > 0.01 ? b : b + 0.14;
			return t0 + at * spb + (b ? Math.random() * 0.008 : 0);
		};
		const chords = tune.chords[bar];
		const at = (b) => chords[Math.min(chords.length - 1, Math.floor((b / beats) * chords.length))];
		const next = (tune.chords[bar + 1] ?? tune.chords[0])[0];
		const last = bar === tune.bars.length - 1;

		for (const n of tune.bars[bar]) {
			const t = when(n.at);
			const d = n.dur * spb;
			const m = n.midi;
			const v = (n.at % 2 === 0 ? 1 : 0.86) * (0.95 + Math.random() * 0.08);
			sec.lead.forEach((i, k) => play[i](c, t, m, d, v * (k ? 0.7 : 1)));
			if (sec.harmony) {
				// The nearest chord note at least a third below the tune.
				let h = m - 3;
				while (!at(n.at).tones.includes(h % 12)) h--;
				play[sec.harmony](c, t, h, d, v * 0.5);
			}
			// A run up the chord while a long note holds.
			if (n.dur >= 3) {
				const run = at(n.at).tones.map((p) => above(p, 79)).sort((a, b) => a - b);
				run.push(run[0] + 12);
				run.forEach((r, i) => {
					const b = n.at + 1 + i * 0.5;
					if (b < beats) play.bell(c, when(b), r - 12, 0.3, 0.55);
				});
			}
		}

		// Bass
		const low = (pc) => above(pc, 36);
		const bassNote = (b, m, len, v = 1) => note(c.bass, when(b), m, len * spb * 0.85, v * 0.6, { w: 'bass', attack: 0.006, decay: 0.4, sus: 0.15, rel: 0.05, cut: [1500, 420, 0.09] });
		if (sec.bass === 'two') {
			bassNote(0, low(at(0).root), 1.3);
			bassNote(2, chords.length > 1 ? low(at(2).root) : low(at(2).root + 7), 1.3, 0.85);
		} else {
			const a = at(0);
			const b = at(2);
			const r = low(a.root);
			const to = low(next.root);
			const lead = to + (r > to ? 1 : -1);
			const line = chords.length > 1 ? [r, r + a.third, low(b.root), lead] : bar % 2 ? [r, r + 7, r + a.third, lead] : [r, r + a.third, r + 7, lead];
			line.forEach((m, i) => bassNote(i, m, 1, i % 2 ? 0.82 : 1));
		}

		// Chords
		const hit = (b, len, v) => {
			for (const p of at(b).tones) note(c.comp, when(b), above(p, 55), len * spb, v * 0.13, { w: 'piano', decay: 0.3, rel: 0.07, cut: [3200, 900, 0.18] });
		};
		if (sec.comp === 'stride') (hit(1, 0.4, 1), hit(3, 0.4, 0.95));
		else [[[0, 0.9], [1.5, 0.5]], [[1, 0.5], [2.5, 0.8]], [[0.5, 0.5], [2, 0.4], [3.5, 0.4]], [[1.5, 0.9], [3, 0.4]]][bar % 4].forEach(([b, l]) => hit(b, l, 1));

		// Strings
		if (sec.strings) {
			chords.forEach((h, i) => {
				const len = (beats / chords.length) * spb;
				const t = t0 + i * len;
				for (const p of h.tones.slice(0, 3)) {
					const m = above(p, 60);
					for (const cents of [-7, 7]) note(c.strings, t, m, len, 0.032, { w: 'strings', attack: Math.min(0.25, len * 0.4), decay: 1, sus: 0.9, rel: 0.16, cents, cut: [1500, 1500, 1] });
				}
			});
		}

		for (const [d, b, v] of GROOVES[sec.drums]) drum[d](c, when(b), v * (0.9 + Math.random() * 0.2));
		if (last) for (let i = 0; i < 6; i++) drum.sleigh(c, t0 + (beats - 1.5 + i / 4) * spb, 0.35 + i * 0.13);

		nextBar = t0 + beats * spb;
		if (++bar >= tune.bars.length) {
			bar = 0;
			section = (section + 1) % SET.length;
		}
	}

	return {
		/** Call this often: it writes the music a little over a second ahead, so a slow frame can't leave a gap. */
		tick(ahead = 1.3) {
			if (nextBar < ctx.currentTime - 0.1) nextBar = ctx.currentTime + 0.05;
			while (nextBar < ctx.currentTime + ahead) playBar(nextBar);
		}
	};
}
