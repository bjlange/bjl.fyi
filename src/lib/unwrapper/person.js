import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvasTexture, mix, rng, smooth } from './kit.js';

const D = Math.PI / 180;

// Point on the (slightly egg-shaped) head. az 0 = nose, el 90 = crown.
function headPoint(s, az, el, off = 0) {
	const { w, h, jaw, square = 2, d = w * 0.98 } = s.head;
	let x = Math.cos(el * D) * Math.sin(az * D);
	let y = Math.sin(el * D);
	let z = Math.cos(el * D) * Math.cos(az * D);
	if (square !== 2) {
		// superellipsoid: 2 is round, higher is boxier
		const q = Math.pow(Math.abs(x) ** square + Math.abs(y) ** square + Math.abs(z) ** square, -1 / square);
		x *= q;
		y *= q;
		z *= q;
	}
	const k = y < 0 ? 1 - jaw * Math.pow(-y, 1.4) : 1;
	const v = new THREE.Vector3(x * w * k, y * h, z * d * (1 - (1 - k) * 0.4));
	return v.addScaledVector(new THREE.Vector3(x, y, z), off);
}

function grid(nu, nv, fn) {
	const pos = [];
	const uv = [];
	const idx = [];
	for (let j = 0; j <= nv; j++)
		for (let i = 0; i <= nu; i++) {
			const p = fn(i / nu, j / nv);
			pos.push(p.x, p.y, p.z);
			uv.push(i / nu, 1 - j / nv);
		}
	for (let j = 0; j < nv; j++)
		for (let i = 0; i < nu; i++) {
			const a = j * (nu + 1) + i;
			const b = a + nu + 1;
			idx.push(a, b, a + 1, b, b + 1, a + 1);
		}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	g.setIndex(idx);
	g.computeVertexNormals();
	return g;
}

// A hair "helmet" whose lower edge is hem(az); the rim curls back in for thickness.
function hairShell(kit, s, { hem, thick = () => 0.05, flare = 0, seg = 20, rows = 6 }) {
	const nu = kit.poly ? seg : 96;
	const nv = kit.poly ? rows : 26;
	const { h } = s.head;
	const at = (az, d, t) => {
		// d = "degrees" travelled down from the crown; past the equator, hang straight down
		const el = 90 - d;
		if (el >= 0) return headPoint(s, az, el, t);
		const y = (el / 90) * h * 1.4;
		const p = headPoint(s, az, 0, t + flare * -y);
		p.y = y;
		return p;
	};
	return grid(nu, nv + 2, (u, v) => {
		const az = u * 360 - 180;
		const j = Math.round(v * (nv + 2));
		const y = hem(az);
		let d1 = 90 + (-y / (h * 1.4)) * 90;
		if (y >= 0) {
			// find the latitude that really sits at height y, whatever the head shape
			let lo = 0;
			let hi = 90;
			for (let k = 0; k < 14; k++) {
				const mid = (lo + hi) / 2;
				if (headPoint(s, az, mid).y < y) lo = mid;
				else hi = mid;
			}
			d1 = 90 - lo;
		}
		const f = Math.min(1, j / nv);
		const d = f * d1;
		const t = thick(az, 90 - d);
		if (j <= nv) return at(az, d, t);
		return at(az, d1 - (j - nv) * 1.5, j === nv + 1 ? t * 0.45 : -0.02);
	});
}

/* ---------- faces ---------- */

const FAZ = 72;
const FEL = 58;

// mood: 'smile' | 'wow' | 'blink'
function drawFace(g, S, s, kit, mood = 'smile') {
	const X = (az) => ((az + FAZ) / (2 * FAZ)) * S;
	const Y = (el) => ((FEL - el) / (2 * FEL)) * S;
	const line = (c, w, pts) => {
		g.strokeStyle = c;
		g.lineWidth = w;
		g.lineCap = g.lineJoin = 'round';
		g.beginPath();
		g.moveTo(pts[0], pts[1]);
		g.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]);
		g.stroke();
	};
	const ell = (c, x, y, rx, ry, rot = 0) => {
		g.fillStyle = c;
		g.beginPath();
		g.ellipse(x, y, rx, ry, rot, 0, 7);
		g.fill();
	};

	for (const k of [-1, 1]) {
		const x = X(k * 36);
		const y = Y(-15);
		const gr = g.createRadialGradient(x, y, 0, x, y, 95);
		gr.addColorStop(0, kit.felt ? 'rgba(232,90,80,.6)' : 'rgba(238,110,95,.38)');
		gr.addColorStop(kit.felt ? 0.6 : 0.3, kit.felt ? 'rgba(232,90,80,.45)' : 'rgba(238,110,95,.28)');
		gr.addColorStop(1, 'rgba(238,110,95,0)');
		if (kit.poly) ell('rgba(238,110,95,.28)', x, y, 52, 40);
		else {
			g.fillStyle = gr;
			g.fillRect(x - 100, y - 100, 200, 200);
		}

		const ex = X(k * 18.5);
		const ey = Y(4);
		if (mood === 'blink') {
			line('#2a1d1a', 11, [ex - 30, ey + 4, ex, ey - 26, ex + 30, ey + 4]);
		} else if (kit.toy) {
			ell('#fff', ex, ey, 45, 50);
			ell(s.eyes, ex - k * 5, ey + 3, 32, 38);
			ell('#17110f', ex - k * 5, ey + 3, 20, 26);
			ell('#fff', ex - k * 5 + 11, ey - 13, 10, 11);
			line('#2a1d18', s.lashes ? 15 : 10, [ex - 48, ey - 16, ex, ey - 78, ex + 48, ey - 16]);
			if (s.lashes) line('#2a1d18', 11, [ex + k * 46, ey - 18, ex + k * 58, ey - 24, ex + k * 68, ey - 38]);
		} else if (kit.poly) {
			ell('#2a1d1a', ex, ey, 23, 34);
			ell('#fff', ex + 7, ey - 12, 7, 8);
			if (s.lashes) line('#2a1d1a', 10, [ex + k * 16, ey - 22, ex + k * 28, ey - 28, ex + k * 40, ey - 42]);
		} else if (s.lashes) {
			line('#2a1d1a', 9, [ex + k * 18, ey - 30, ex + k * 34, ey - 38, ex + k * 48, ey - 56]);
			line('#2a1d1a', 9, [ex + k * 4, ey - 42, ex + k * 12, ey - 52, ex + k * 18, ey - 72]);
		}
		const by = Y((kit.toy ? 17.5 : 16) - (s.browDrop || 0) + (mood === 'wow' ? 5 : 0));
		if (!kit.felt)
			line(s.brow, s.browW * (kit.poly ? 1.35 : 1.15), s.browFlat ? [ex - k * 46, by + 7, ex + k * 8, by - 13, ex + k * 54, by + 15] : [ex - k * 42, by + 8, ex, by - 30, ex + k * 50, by + 12]);
		if (s.lines && !kit.poly) {
			line('rgba(150,75,50,.32)', 6, [X(k * 13), Y(-13), X(k * 25), Y(-19), X(k * 27), Y(-30)]);
			line('rgba(150,75,50,.28)', 5, [ex + k * 66, ey + 2, ex + k * 80, ey - 6, ex + k * 92, ey - 14]);
			line('rgba(150,75,50,.28)', 5, [ex + k * 66, ey + 14, ex + k * 80, ey + 16, ex + k * 92, ey + 14]);
		}
	}

	const mw = 108 * s.mouth;
	const mx = X(0);
	const my = Y(-24);
	if (s.facial === 'goatee') {
		g.globalAlpha = kit.poly ? 1 : 0.8;
		line(s.facialColor, 26, [mx - 82, my + 0, mx - 48, my - 38, mx - 4, my - 34]);
		line(s.facialColor, 26, [mx + 82, my + 0, mx + 48, my - 38, mx + 4, my - 34]);
		ell(s.facialColor, mx, my + 106, 17, 22);
		g.globalAlpha = 1;
	}
	if (s.facial === 'beard') {
		// The mouth is painted over this afterwards, so shapes can run underneath it.
		g.fillStyle = s.facialColor;
		// full moustache, from just under the nose out past the mouth corners
		g.beginPath();
		g.moveTo(mx, my - 50);
		g.bezierCurveTo(mx + 40, my - 64, mx + 104, my - 44, mx + 134, my + 14);
		g.lineTo(mx + 142, my + 150);
		g.lineTo(mx + 92, my + 150);
		g.quadraticCurveTo(mx + 104, my + 70, mx + 84, my + 16);
		g.lineTo(mx - 84, my + 16);
		g.quadraticCurveTo(mx - 104, my + 70, mx - 92, my + 150);
		g.lineTo(mx - 142, my + 150);
		g.lineTo(mx - 134, my + 14);
		g.bezierCurveTo(mx - 104, my - 44, mx - 40, my - 64, mx, my - 50);
		g.fill();
		// solid from the lower lip to the chin
		g.beginPath();
		g.moveTo(mx - 112, my + 40);
		g.lineTo(mx + 112, my + 40);
		g.lineTo(mx + 120, my + 180);
		g.lineTo(mx - 120, my + 180);
		g.fill();
	}
	if (mood === 'wow') {
		ell('#7d2a2a', mx, my + 34, 50, 62);
		ell('#e2706c', mx, my + 72, 30, 20);
	} else if (kit.felt) {
		g.setLineDash([20, 17]);
		line('#7c2325', 13, [mx - mw, my - 12, mx, my + 118, mx + mw, my - 12]);
		g.setLineDash([]);
	} else {
		const path = () => {
			g.beginPath();
			g.moveTo(mx - mw, my - 14);
			g.quadraticCurveTo(mx, my + 20, mx + mw, my - 14);
			g.quadraticCurveTo(mx + mw * 0.62, my + 78, mx, my + 80);
			g.quadraticCurveTo(mx - mw * 0.62, my + 78, mx - mw, my - 14);
			g.closePath();
		};
		path();
		g.fillStyle = '#7d2a2a';
		g.fill();
		g.save();
		path();
		g.clip();
		if (kit.toy) ell('#e2706c', mx, my + 88, 56, 28);
		g.fillStyle = '#fffdf8';
		g.beginPath();
		g.moveTo(mx - mw, my - 30);
		g.lineTo(mx + mw, my - 30);
		g.lineTo(mx + mw, my + 14);
		g.quadraticCurveTo(mx, my + 84, mx - mw, my + 14);
		g.fill();
		g.restore();
		path();
		g.strokeStyle = s.lips || '#8f4038';
		g.lineWidth = s.lips ? 11 : 7;
		g.lineJoin = 'round';
		g.stroke();
	}
}

/* ---------- clothes ---------- */

const TW = 2048;
const TH = 896;

function knitRow(g, y, cell, rows, colors) {
	const w = rows[0].length;
	const n = Math.round(TW / (w * cell));
	const c = TW / (n * w);
	// keep a whole motif (not a seam) at centre front
	const shift = n % 2 ? 0 : Math.floor(w / 2);
	rows.forEach((row, j) => {
		for (let i = 0; i < n * w; i++) {
			const col = colors[row[(i + shift) % w]];
			const x = i * c;
			if (!col) continue;
			g.fillStyle = col;
			g.fillRect(x, y + j * cell, c + 0.5, cell + 0.5);
		}
	});
}

const DIAMOND = ['...w...w', '..wbw.wb', '.wbrbwbr', 'wbrrrbwb', '.wbrbwbr', '..wbw.wb', '...w...w'];
const DIAMONDS = ['....w....w', '...wbw..wb', '..wb.bwwb.', '.wb.r.bb.r', 'wb.rrr..rr', '.wb.r.bb.r', '..wb.bwwb.', '...wbw..wb', '....w....w'];
const ZIG = ['w.......w.......', 'ww.....www.....w', '.ww...ww.ww...ww', '..ww.ww...ww.ww.', '...www.....www..', '....w.......w...'];
const CROSS = ['w...w...', '.w.w..r.', '..w..rrr', '.w.w..r.', 'w...w...'];
const DOTS = ['w.....', '......', '......', '...w..', '......', '......'];

const mirror = (top) => [...top, ...top.slice(0, -1).reverse()];
const MOTIFS = {
	reindeer: ['.w.w.w.w.........', '.www.www.........', '...w.w...........', '..wwww...........', 'rwwwwww..........', '....wwww.........', '....wwwwwwwwww...', '....wwwwwwwwwww..', '.....wwwwwwwww...', '.....w.w...w.w...', '.....w.w...w.w...', '.....w.w...w.w...'],
	snowflake: mirror(['......w......', '..w..www..w..', '...w..w..w...', '....w.w.w....', '..w..www..w..', '.wwwwwrwwwww.']),
	tree: ['......r......', '......w......', '.....www.....', '....wwwww....', '.....www.....', '....wrwww....', '...wwwwwww...', '....wwwww....', '...wwwrwww...', '..wwwwwwwww..', '......w......'],
	heart: ['..............', '..rr.rr...w...', '.rrrrrrr.www..', '.rrrrrrr..w...', '..rrrrr.......', '...rrr....w...', '....r....www..', '..........w...']
};

function drawTorso(g, W, H, s, kit) {
	const cx = W / 2;
	const cell = kit.poly ? 19 : 13;
	g.fillStyle = s.main;
	g.fillRect(0, 0, W, H);
	const panel = (color, top, bottom, y0 = 0, y1 = H) => {
		g.fillStyle = color;
		g.beginPath();
		g.moveTo(cx - top, y0);
		g.lineTo(cx + top, y0);
		g.lineTo(cx + bottom, y1);
		g.lineTo(cx - bottom, y1);
		g.fill();
	};
	const edge = (color, w, top, bottom, y1 = H) => {
		g.strokeStyle = color;
		g.lineWidth = w;
		for (const k of [-1, 1]) {
			g.beginPath();
			g.moveTo(cx + k * top, 0);
			g.lineTo(cx + k * bottom, y1);
			g.stroke();
		}
	};
	const dot = (c, x, y, r) => {
		g.fillStyle = c;
		g.beginPath();
		g.arc(x, y, r, 0, 7);
		g.fill();
	};
	const C = { w: '#f1eee6', r: '#d2323a', b: '#5b82c9' };
	switch (s.outfit) {
		case 'nordic': {
			let y = 150;
			for (const r of [ZIG, DIAMONDS, ZIG, CROSS, DIAMOND]) {
				knitRow(g, y, cell, r, C);
				y += (r.length + 1.3) * cell;
				if (kit.poly && y > 520) break;
			}
			for (; y < H - 70; y += cell * 6) knitRow(g, y, cell, DOTS, C);
			break;
		}
		case 'nordicCardigan': {
			let y = 170;
			for (const r of [ZIG, CROSS, ZIG]) {
				knitRow(g, y, cell, r, { w: C.w, r: '#7d0f1c' });
				y += (r.length + 1) * cell;
			}
			for (; y < H - 90; y += cell * 6) knitRow(g, y, cell, DOTS, C);
			panel('#f7f1e6', 190, 60, 0, 420);
			edge('#8f1420', 60, 215, 10, 440);
			panel('#8f1420', 9, 9, 430);
			edge(C.w, 9, 246, 24, 455);
			g.fillStyle = C.w;
			g.fillRect(cx + 18, 450, 7, H);
			g.fillRect(cx - 25, 450, 7, H);
			break;
		}
		case 'fairisle': {
			const colors = { w: '#f4efe4', r: s.accent, b: s.accent };
			let y = s.vneck ? 90 : 130;
			for (const m of [ZIG, CROSS, MOTIFS[s.motif], ZIG]) {
				knitRow(g, y, cell, m, colors);
				y += (m.length + 1.2) * cell;
			}
			for (; y < H - 90; y += cell * 6) knitRow(g, y, cell, DOTS, colors);
			// ribbed hem
			g.fillStyle = 'rgba(0,0,0,.22)';
			for (let x = 0; x < W; x += 32) g.fillRect(x, H - 55, 16, 55);
			if (s.vneck) {
				panel(s.main, 215, 0, 0, 330);
				panel(s.skin, 165, 0, 0, 250);
				g.strokeStyle = '#d9a93c';
				g.lineWidth = 6;
				g.beginPath();
				g.moveTo(cx - 90, 30);
				g.quadraticCurveTo(cx - 50, 125, cx, 150);
				g.quadraticCurveTo(cx + 50, 125, cx + 90, 30);
				g.stroke();
				dot('#e8b94a', cx, 160, 19);
			}
			break;
		}
	}
}

const BODY = {
	toy: { leg: 0.42, torso: 0.82, headScale: 1, profile: [[0.27, 0], [0.31, 0.1], [0.3, 0.4], [0.29, 0.6], [0.2, 0.76], [0.1, 0.82]], arm: 0.085, armLen: 0.4, legR: 0.115, sh: 0.25, headGap: 0.42 },
	poly: { leg: 0.6, torso: 0.86, headScale: 0.84, profile: [[0.24, 0], [0.27, 0.12], [0.31, 0.45], [0.34, 0.68], [0.22, 0.82], [0.09, 0.86]], arm: 0.085, armLen: 0.5, legR: 0.12, sh: 0.33, headGap: 0.36 },
	felt: { leg: 0.24, torso: 0.86, headScale: 0.98, profile: [[0.36, 0], [0.42, 0.08], [0.38, 0.32], [0.29, 0.6], [0.19, 0.78], [0.1, 0.86]], arm: 0.08, armLen: 0.36, legR: 0.075, sh: 0.23, headGap: 0.42 }
};

/* ---------- hair ---------- */

function buildHair(kit, s, head) {
	const m = kit.mat(s.hair, { side: THREE.DoubleSide });
	const put = (g) => {
		const h = kit.mesh(g, m, { fuzz: 0.018 });
		head.add(h);
		return h;
	};
	const strands = kit.poly ? () => 0 : (az) => Math.sin(az * D * 34) * 0.006 + Math.sin(az * D * 13) * 0.007;
	const r = rng(s.name.length * 31 + s.name.charCodeAt(0));
	const curls = [];
	const curl = (p, size) => {
		const g = kit.felt && size > 0.05 ? new THREE.TorusGeometry(size * 0.62, size * 0.42, 8, 14) : kit.geo.ball(size, size, size, kit.poly ? 0 : 1);
		const q = new THREE.Euler(r() * 6, r() * 6, r() * 6);
		g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(q));
		g.translate(p.x, p.y, p.z);
		curls.push(g);
	};
	const flush = () => curls.length && put(mergeGeometries(curls));

	switch (s.hairStyle) {
		case 'crop': {
			// One continuous cut: tight sides fading up into a short, choppy top.
			const g = hairShell(kit, s, {
				seg: 44,
				rows: 13,
				hem: (az) => {
					const a = Math.abs(az);
					if (a < 62) return 0.35 - 0.035 * smooth(32, 54, a) + 0.008 * Math.sin(az * D * 14);
					if (a < 88) return mix(0.315, -0.07, smooth(58, 72, a));
					return mix(-0.07, a > 102 ? -0.2 : 0.05, smooth(90, 116, a));
				},
				thick: (az, el) => {
					const fade = smooth(-20, 62, el);
					const chop = Math.sin(az * D * 11 + el * 0.31) * Math.sin(el * 0.42 - az * D * 7);
					// taper into the forehead so the front edge doesn't overhang
					const rim = Math.abs(az) < 66 ? mix(0.3, 1, smooth(30, 50, el)) : 1;
					return 0.006 + 0.048 * fade * rim + 0.017 * chop * smooth(18, 46, el) * (1 - smooth(76, 86, el));
				}
			});
			// barber's fade: sides and nape lighten slightly toward the skin
			const pos = g.attributes.position;
			const dark = new THREE.Color(s.hair);
			const light = dark.clone().lerp(new THREE.Color(s.skin), 0.3);
			const tint = [];
			for (let i = 0; i < pos.count; i++) tint.push(...light.clone().lerp(dark, smooth(-0.14, 0.26, pos.getY(i))).toArray());
			g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
			head.add(kit.mesh(g, kit.mat('#ffffff', { side: THREE.DoubleSide, vertexColors: true })));
			break;
		}
		case 'bob':
			put(hairShell(kit, s, {
				hem: (az) => {
					const a = Math.abs(az);
					const bangs = 0.2 + 0.13 * smooth(-50, 24, -az) * (1 - smooth(20, 60, -az));
					return mix(bangs, -0.33 + 0.03 * Math.sin(az * D * 9), smooth(46, 64, a));
				},
				thick: (az, el) => 0.06 + strands(az) + 0.045 * smooth(-20, 30, el),
				flare: -0.06
			}));
			break;
		case 'long':
			put(hairShell(kit, s, {
				hem: (az) => {
					const a = Math.abs(az);
					const part = 0.4 - 0.0042 * Math.abs(az + 14);
					return mix(part, -0.56, smooth(44, 62, a));
				},
				thick: (az, el) => 0.05 + strands(az) - 0.022 * Math.exp(-((az + 14) ** 2) / 60) * smooth(30, 50, el),
				flare: 0.1
			}));
			break;
		case 'fringe':
			// well-receded: short sides and back, whisper-thin on top
			put(hairShell(kit, s, {
				hem: (az) => {
					const a = Math.abs(az);
					const front = 0.475 - 0.1 * smooth(25, 62, a);
					return mix(front, a > 100 ? -0.17 : 0.02, a < 95 ? smooth(60, 84, a) : 1);
				},
				thick: (az, el) => mix(0.006, 0.02, smooth(-20, 12, el)) * mix(1, 0.6, smooth(28, 58, el)) + strands(az) * 0.3
			}));
			break;
		case 'recedingCurls': {
			// close base layer so no scalp shows between the curls
			put(hairShell(kit, s, {
				hem: (az) => {
					const a = Math.abs(az);
					return mix(0.52, a > 104 ? -0.12 : 0.1, smooth(50, 92, a));
				},
				thick: () => 0.02
			}));
			const n = kit.poly ? 84 : 150;
			for (let i = 0; i < n; i++) {
				const el = 90 - Math.acos(1 - (i / n) * 1.12) / D;
				const az = ((i * 137.5) % 360) - 180;
				const a = Math.abs(az);
				if (a < 78 && el < mix(66, 40, smooth(50, 78, a))) continue;
				if (a < 100 && el < 6) continue;
				const size = (kit.poly ? 0.12 : 0.075) * (0.8 + r() * 0.5) * (0.75 + 0.45 * smooth(20, 70, el));
				curl(headPoint(s, az, el, 0.03 + 0.035 * smooth(30, 80, el)), size);
			}
			flush();
			break;
		}
		case 'curls': {
			put(hairShell(kit, s, {
				hem: (az) => mix(0.3, -0.5, smooth(48, 66, Math.abs(az))),
				thick: () => 0.05,
				flare: 0.08
			}));
			const n = kit.poly ? 80 : 210;
			for (let i = 0; i < n; i++) {
				const t = i / n;
				const az = ((i * 137.5) % 360) - 180;
				const a = Math.abs(az);
				const size = (kit.poly ? 0.115 : 0.07) * (0.8 + r() * 0.55);
				if (t < 0.55) {
					const el = 90 - (t / 0.55) * 92;
					if (a < 52 && el < 34) continue;
					curl(headPoint(s, az, el, 0.07 + r() * 0.03), size);
				} else {
					if (a < 58) continue;
					const y = mix(0, -0.62, (t - 0.55) / 0.45);
					const rad = s.head.w + 0.08 + -y * 0.14 + r() * 0.04;
					curl(new THREE.Vector3(Math.sin(az * D) * rad, y, Math.cos(az * D) * rad), size * 1.12);
				}
			}
			// curly bangs
			for (let i = -4; i <= 4; i++) {
				curl(headPoint(s, i * 11 + r() * 4, 34 + r() * 7, 0.05), kit.poly ? 0.085 : 0.066);
				curl(headPoint(s, i * 12 + r() * 4, 47 + r() * 6, 0.06), kit.poly ? 0.1 : 0.075);
			}
			flush();
			break;
		}
	}
}

/* ---------- glasses ---------- */

// Thin wire frames: roundish lenses with a flatter, angular top edge.
function buildGlasses(kit, s, head) {
	const metal = kit.mat(s.glasses, { hard: true, metalness: 0.45, roughness: 0.3, flatShading: false });
	const lensMat = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.13, roughness: 0.1, depthWrite: false });
	const wire = (pts, closed = false) =>
		head.add(kit.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed, 'catmullrom', 0.3), closed ? 60 : 14, 0.0095, 6, closed), metal, { fuzz: 0 }));
	const size = 1.2;
	const outline = [[0.05, 0.1], [0.096, 0.055], [0.108, 0], [0.09, -0.062], [0.045, -0.104], [0, -0.115], [-0.045, -0.104], [-0.09, -0.062], [-0.108, 0], [-0.096, 0.055], [-0.05, 0.1]].map(([x, y]) => [x * size, y * size]);
	for (const k of [-1, 1]) {
		const c = new THREE.Vector3(k * 0.166, 0.014, s.head.w + 0.012);
		const at = (x, y) => new THREE.Vector3(x, y, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), k * 0.24).add(c);
		wire(outline.map(([x, y]) => at(x, y)), true);
		const lens = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)))), lensMat);
		lens.position.copy(c);
		lens.rotation.y = k * 0.24;
		head.add(lens);
		// arm back to the ear
		wire([at(k * 0.12, 0.055), headPoint(s, k * 48, 7, 0.035), headPoint(s, k * 72, 6, 0.025), headPoint(s, k * 96, 3, 0.025)]);
	}
	const z = s.head.w + 0.035;
	wire([new THREE.Vector3(-0.046, 0.045, z), new THREE.Vector3(0, 0.062, z + 0.012), new THREE.Vector3(0.046, 0.045, z)]);
}

/* ---------- the whole person ---------- */

export function buildPerson(kit, s) {
	const B = BODY[kit.style];
	const { add, geo, mat } = kit;
	const root = new THREE.Group();
	root.name = s.name;
	const body = new THREE.Group();
	root.add(body);

	for (const k of [-1, 1]) {
		add(body, geo.limb(B.legR, B.leg - 0.06), s.pants, k * 0.14, B.leg / 2 + 0.05, 0);
		if (kit.poly) add(body, geo.box(0.19, 0.12, 0.32), '#3a2c26', k * 0.15, 0.06, 0.06);
		else add(body, geo.ball(0.115, 0.085, 0.175), '#3a2c26', k * 0.15, 0.075, 0.06);
	}

	const tGeo = geo.lathe(B.profile);
	tGeo.scale(1, 1, 0.8);
	const tex = canvasTexture(TW, TH, (g, W, H) => drawTorso(g, W, H, s, kit));
	add(body, tGeo, mat('#ffffff', { map: tex, ...(kit.felt ? { sheen: 0 } : {}) }), 0, B.leg, 0);

	const top = B.leg + B.torso;
	add(body, geo.tube(0.12, 0.13, 0.2), s.skin, 0, top + 0.02, 0, { fuzz: 0 });
	const collar = (c, y, r, t) => {
		const q = add(body, geo.ring(r, t), c, 0, y, 0.01);
		q.rotation.x = Math.PI / 2 - 0.12;
	};
	if (s.outfit === 'nordicCardigan') {
		collar('#f7f1e6', top + 0.01, 0.13, 0.05);
		collar('#a81a28', top - 0.07, 0.2, 0.055);
	} else if (!s.vneck) {
		if (s.shirt) collar(s.shirt, top + 0.012, 0.13, 0.042);
		collar(s.main, top - (s.shirt ? 0.05 : 0.02), s.shirt ? 0.175 : 0.145, 0.045);
	}

	const arms = [];
	for (const k of [-1, 1]) {
		const sh = new THREE.Group();
		sh.position.set(k * B.sh, top - 0.17, 0);
		sh.rotation.z = k * (kit.felt ? 0.42 : 0.24);
		add(sh, geo.limb(B.arm, B.armLen), s.main, 0, -B.armLen / 2, 0);
		for (const [y, c] of [[0.33, '#f4efe4'], [0.43, s.accent], [0.53, '#f4efe4']]) {
			const band = add(sh, geo.tube(B.arm + 0.006, B.arm + 0.006, 0.032), c, 0, -B.armLen * y, 0, { fuzz: 0.01 });
			if (kit.poly) band.scale.set(1.08, 1, 1.08);
		}
		const hand = add(sh, kit.poly ? geo.ball(0.09, 0.1, 0.09, 0) : geo.ball(0.1), s.skin, 0, -B.armLen - 0.1, 0);
		if (kit.felt) add(hand, geo.ball(0.042, 0.06, 0.042), s.skin, -k * 0.085, 0.03, 0.03);
		body.add(sh);
		arms.push(sh);
	}

	const head = new THREE.Group();
	head.scale.setScalar(B.headScale);
	head.position.y = top + B.headGap * (s.head.h / 0.56) + 0.06;
	body.add(head);
	const hg = grid(kit.poly ? (s.head.square ? 16 : 12) : 48, kit.poly ? 8 : 36, (u, v) => headPoint(s, u * 360 - 180, 90 - v * 180));
	add(head, hg, s.skin, 0, 0, 0, { fuzz: 0.01 });

	const fg = grid(40, 40, (u, v) => headPoint(s, mix(-FAZ, FAZ, u), mix(FEL, -FEL, v), kit.felt ? 0.014 : 0.006));
	const face = new THREE.Mesh(
		fg,
		new THREE.MeshStandardMaterial({
			map: canvasTexture(1024, 1024, (g, S) => drawFace(g, S, s, kit)),
			transparent: true,
			roughness: 0.6,
			polygonOffset: true,
			polygonOffsetFactor: -2
		})
	);
	head.add(face);
	const moods = { smile: face.material.map };
	const setMood = (mood) => {
		moods[mood] ||= canvasTexture(1024, 1024, (g, S) => drawFace(g, S, s, kit, mood));
		face.material.map = moods[mood];
	};

	const nose = headPoint(s, 0, -8, 0);
	const nc = new THREE.Color(s.skin).lerp(new THREE.Color('#e8745c'), kit.felt ? 0.4 : 0.14);
	const noseCol = '#' + nc.getHexString();
	if (kit.toy) add(head, geo.ball(0.058, 0.062, 0.07), noseCol, nose.x, nose.y, nose.z + 0.015);
	else if (kit.poly) {
		const n = add(head, new THREE.ConeGeometry(0.075, 0.19, 4), noseCol, nose.x, nose.y + 0.03, nose.z + 0.02);
		n.rotation.set(-0.25, 0, 0);
		if (s.nose) {
			n.scale.set(1.08, s.nose, 1.12);
			n.position.y += 0.012;
		}
	} else add(head, geo.ball(0.075), noseCol, nose.x, nose.y, nose.z + 0.035);

	for (const k of [-1, 1]) {
		const e = headPoint(s, k * 92, -3, 0.01);
		if (s.hairStyle !== 'curls' && s.hairStyle !== 'long' && s.hairStyle !== 'bob')
			add(head, geo.ball(0.05, 0.095, 0.065), s.skin, e.x, e.y, e.z);
		if (kit.felt) {
			const p = headPoint(s, k * 18.5, 4, 0.012);
			add(head, geo.ball(0.052, 0.058, 0.04), '#1a1210', p.x, p.y, p.z, { hard: true, roughness: 0.08 });
			const pts = [-9, 0, 10].map((d, i) => headPoint(s, k * (18.5 + d), [17, 18.5, 14][i], 0.018));
			add(head, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.009 + s.browW * 0.0008, 8), s.brow);
		}
	}

	if (s.facial === 'beard') {
		const bt = (az) => {
			const a = Math.abs(az);
			return mix(mix(-42, -27, smooth(7, 22, a)), 4, smooth(46, 76, a));
		};
		const g = grid(kit.poly ? 22 : 48, kit.poly ? 5 : 14, (u, v) => {
			const az = mix(-94, 94, u);
			return headPoint(s, az, mix(bt(az), -80, v), 0.011 * smooth(0, 0.22, v) * (1 - 0.6 * smooth(78, 94, Math.abs(az))) + 0.004);
		});
		add(head, g, mat(s.facialColor, { side: THREE.DoubleSide }));
	}
	if (s.facial === 'goatee') {
		// the chin half of a vandyke: a little wedge, separate from the moustache
		const g = grid(kit.poly ? 6 : 24, kit.poly ? 4 : 14, (u, v) => {
			const x = u * 2 - 1;
			const el = mix(-37 - 5 * x * x, -74, v);
			const rim = (1 - x ** 4) * smooth(0, 0.25, v);
			return headPoint(s, x * mix(17, 44, v), el, 0.006 + 0.036 * rim);
		});
		add(head, g, mat(s.facialColor, { side: THREE.DoubleSide }));
	}
	if (s.glasses) buildGlasses(kit, s, head);
	buildHair(kit, s, head);

	root.scale.setScalar(s.height);
	root.userData = { top, setMood, body, head, arms, armRest: arms.map((a) => a.rotation.z) };
	return root;
}
