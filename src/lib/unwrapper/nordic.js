// Models for the fourth present: a reindeer, a sleigh and Nordic home goods.
import * as THREE from 'three';
import { canvasTexture } from './kit.js';
import { bake } from './bake.js';

const BIRCH = '#e3c08e';
const BLUE = '#2456a4';

function finnishFlag(w = 0.72) {
	const h = (w * 11) / 18;
	const tex = canvasTexture(360, 220, (c) => {
		c.fillStyle = '#ffffff';
		c.fillRect(0, 0, 360, 220);
		c.fillStyle = '#003580';
		c.fillRect(100, 0, 60, 220);
		c.fillRect(0, 80, 360, 60);
	});
	const g = new THREE.PlaneGeometry(w, h, 8, 1);
	g.translate(w / 2, 0, 0);
	const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.8 }));
	m.castShadow = true;
	const rest = g.attributes.position.array.slice();
	m.userData.wave = (t) => {
		const p = g.attributes.position;
		for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(rest[i * 3] * 9 - t * 9) * 0.05 * (rest[i * 3] / w));
		p.needsUpdate = true;
	};
	return m;
}

export function buildFlagpole(kit, h = 1) {
	const g = new THREE.Group();
	kit.add(g, kit.geo.tube(0.018, 0.018, h), '#f4f1ea', 0, h / 2, 0);
	kit.add(g, kit.geo.ball(0.035), '#e9b94e', 0, h, 0);
	const flag = finnishFlag();
	flag.position.y = h - 0.24;
	g.add(flag);
	g.userData.flag = flag;
	return g;
}

export function buildReindeer(kit) {
	const { add, geo } = kit;
	const g = new THREE.Group();
	const fur = '#8d6a4d';
	const pale = '#e2d2bd';
	const dark = '#4b382d';
	const body = new THREE.Group();
	body.position.y = 0.95;
	g.add(body);
	add(body, geo.ball(0.31, 0.31, 0.56), fur);
	add(body, geo.ball(0.25, 0.2, 0.45), pale, 0, -0.13, 0.03);
	add(body, geo.ball(0.09, 0.1, 0.09), pale, 0, 0.12, -0.56);
	add(body, geo.box(0.66, 0.05, 0.12), '#c8232f', 0, 0.02, 0.18);
	add(body, geo.box(0.05, 0.62, 0.12), '#c8232f', 0.3, 0, 0.18);
	add(body, geo.box(0.05, 0.62, 0.12), '#c8232f', -0.3, 0, 0.18);
	const neck = add(body, geo.limb(0.17, 0.42, 0.2), pale, 0, 0.3, 0.52);
	neck.rotation.x = 0.55;
	const scarf = add(body, geo.ring(0.19, 0.07), BLUE, 0, 0.36, 0.56);
	scarf.rotation.x = Math.PI / 2 + 0.45;
	bake(body);

	const head = new THREE.Group();
	head.position.set(0, 0.62, 0.72);
	body.add(head);
	add(head, geo.ball(0.2, 0.2, 0.23), fur);
	add(head, geo.ball(0.135, 0.125, 0.19), pale, 0, -0.07, 0.22);
	add(head, geo.ball(0.07, 0.06, 0.055), '#d8323c', 0, -0.02, 0.41);
	for (const k of [-1, 1]) {
		add(head, geo.ball(0.065), '#fff', k * 0.1, 0.07, 0.16);
		add(head, geo.ball(0.034), '#151010', k * 0.095, 0.07, 0.215);
		add(head, geo.ball(0.14, 0.055, 0.06), fur, k * 0.25, 0.07, -0.05).rotation.z = k * 0.35;
		const antler = (x, y, z, len, rz, rx = 0) => {
			const b = add(head, geo.tube(0.02, 0.032, len), dark, k * x, y, z);
			b.rotation.set(rx, 0, -k * rz);
		};
		antler(0.17, 0.32, -0.03, 0.36, 0.6);
		antler(0.29, 0.6, -0.05, 0.36, 0.1);
		antler(0.38, 0.47, 0.0, 0.24, 1.15);
		antler(0.36, 0.72, 0.02, 0.24, 0.8);
		antler(0.13, 0.34, 0.12, 0.24, 0.1, 0.9);
	}
	bake(head);
	const legs = [[-0.17, 0.34], [0.17, 0.34], [-0.17, -0.34], [0.17, -0.34]].map(([x, z]) => {
		const l = new THREE.Group();
		l.position.set(x, 0.82, z);
		add(l, geo.limb(0.06, 0.62, 0.05), fur, 0, -0.36, 0);
		add(l, geo.box(0.11, 0.1, 0.14), dark, 0, -0.76, 0.02);
		bake(l);
		g.add(l);
		return l;
	});
	const pole = buildFlagpole(kit, 1.25);
	pole.position.set(0, 0.25, -0.22);
	pole.rotation.x = -0.18;
	body.add(pole);
	g.userData = { body, head, legs, flag: pole.userData.flag };
	return g;
}

export function buildSleigh(kit) {
	const { add, geo } = kit;
	const g = new THREE.Group();
	for (const k of [-1, 1]) {
		add(g, geo.box(0.06, 0.06, 1.35), '#5d3d28', k * 0.36, 0.06, 0);
		add(g, geo.box(0.06, 0.34, 0.06), '#5d3d28', k * 0.36, 0.2, 0.72).rotation.x = 0.5;
		for (const z of [-0.4, 0.35]) add(g, geo.box(0.05, 0.28, 0.05), '#5d3d28', k * 0.36, 0.2, z);
		add(g, geo.box(0.06, 0.42, 1.15), '#c8232f', k * 0.42, 0.56, 0);
		add(g, geo.box(0.07, 0.05, 1.2), '#e9b94e', k * 0.42, 0.78, 0);
	}
	add(g, geo.box(0.9, 0.07, 1.15), '#a81a28', 0, 0.36, 0);
	add(g, geo.box(0.9, 0.62, 0.07), '#c8232f', 0, 0.66, -0.58);
	add(g, geo.box(0.9, 0.42, 0.07), '#c8232f', 0, 0.56, 0.58);
	return bake(g);
}

/** Home goods, each standing on its own origin. */
export function buildGoods(kit) {
	const { add, geo, mat } = kit;
	const make = (fn) => {
		const g = new THREE.Group();
		fn(g);
		bake(g);
		g.visible = false;
		return g;
	};
	const stool = (seat) => make((g) => {
		add(g, geo.tube(0.25, 0.25, 0.06), seat, 0, 0.56, 0);
		for (let i = 0; i < 3; i++) {
			const a = i * 2.094 + 0.5;
			add(g, geo.box(0.07, 0.56, 0.07), BIRCH, Math.cos(a) * 0.19, 0.27, Math.sin(a) * 0.19).rotation.y = -a;
		}
	});
	const stripes = canvasTexture(512, 256, (c) => {
		c.fillStyle = '#efe9dc';
		c.fillRect(0, 0, 512, 256);
		[[30, 26, BLUE], [76, 12, '#8fa9b8'], [120, 40, '#dfa93f'], [240, 32, BLUE], [352, 40, '#dfa93f'], [424, 12, '#8fa9b8'], [456, 26, BLUE]].forEach(([x, w, col]) => {
			c.fillStyle = col;
			c.fillRect(x, 0, w, 256);
		});
	});
	return {
		rug: make((g) => add(g, geo.box(3.5, 0.016, 2.3), mat('#ffffff', { map: stripes }), 0, 0.01, 0)),
		chair: make((g) => {
			for (const k of [-1, 1]) {
				add(g, geo.box(0.07, 0.06, 0.95), BIRCH, k * 0.38, 0.05, 0);
				add(g, geo.box(0.07, 0.62, 0.06), BIRCH, k * 0.38, 0.34, 0.45).rotation.x = -0.12;
				add(g, geo.box(0.08, 0.05, 0.9), BIRCH, k * 0.38, 0.64, 0.03);
				add(g, geo.box(0.07, 0.62, 0.06), BIRCH, k * 0.38, 0.34, -0.42).rotation.x = 0.12;
			}
			add(g, geo.box(0.68, 0.13, 0.72), '#5f8b8a', 0, 0.42, 0.06).rotation.x = -0.1;
			add(g, geo.box(0.68, 0.86, 0.13), '#5f8b8a', 0, 0.86, -0.4).rotation.x = -0.28;
			add(g, geo.box(0.42, 0.36, 0.13), '#dfa93f', 0.08, 0.68, -0.18).rotation.x = -0.3;
		}),
		stoolA: stool('#c8232f'),
		stoolB: stool('#f4f1ea'),
		shelf: make((g) => {
			for (const k of [-1, 1]) add(g, geo.box(0.05, 1.7, 0.32), BIRCH, k * 0.45, 0.85, 0);
			for (let i = 0; i < 4; i++) add(g, geo.box(0.9, 0.05, 0.32), BIRCH, 0, 0.12 + i * 0.5, 0);
			['#c8232f', BLUE, '#dfa93f', '#5f8b8a', '#2b2b33'].forEach((c, i) => add(g, geo.box(0.07, 0.28 + (i % 3) * 0.05, 0.22), c, -0.34 + i * 0.085, 0.8, 0));
			add(g, geo.ball(0.13), '#f4f1ea', 0.24, 0.27, 0);
			add(g, geo.tube(0.1, 0.07, 0.2), '#5f8b8a', 0.2, 0.75, 0);
			add(g, geo.tube(0.08, 0.1, 0.22), '#dfa93f', -0.2, 1.26, 0);
			add(g, geo.ball(0.13, 0.09, 0.13), '#c8232f', 0.18, 1.23, 0);
		}),
		pendant: make((g) => {
			add(g, geo.tube(0.01, 0.01, 1), '#2b2b33', 0, 0.7, 0);
			add(g, new THREE.CylinderGeometry(0.09, 0.36, 0.26, 10), '#dfa93f', 0, 0.12, 0);
			add(g, geo.ball(0.11), new THREE.MeshBasicMaterial({ color: '#fff0c4' }), 0, 0, 0);
		}),
		vase: make((g) => {
			const s = new THREE.Shape();
			for (let i = 0; i <= 24; i++) {
				const a = (i / 24) * Math.PI * 2;
				const r = 0.115 + 0.035 * Math.sin(a * 3 + 0.6) + 0.015 * Math.sin(a * 5);
				if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
				else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
			}
			const e = new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: false });
			e.rotateX(-Math.PI / 2);
			add(g, e, '#5aa0b8');
			for (let i = 0; i < 4; i++) {
				const b = add(g, geo.tube(0.007, 0.009, 0.4), '#6d4a30', (i - 1.5) * 0.045, 0.4, 0);
				b.rotation.z = (1.5 - i) * 0.2;
				add(g, geo.ball(0.035), '#c8232f', (i - 1.5) * 0.09, 0.6, 0);
			}
		}),
		candles: make((g) => {
			[[-0.12, 0.16], [0.02, 0.28], [0.14, 0.1]].forEach(([x, h], i) => {
				add(g, geo.tube(0.045, 0.055, h), ['#5f8b8a', '#dfa93f', '#c8232f'][i], x, h / 2, i % 2 ? -0.04 : 0.05);
				add(g, geo.tube(0.016, 0.016, 0.2), '#fffaf0', x, h + 0.1, i % 2 ? -0.04 : 0.05);
				add(g, new THREE.ConeGeometry(0.018, 0.055, 5), new THREE.MeshBasicMaterial({ color: '#ffd36b' }), x, h + 0.23, i % 2 ? -0.04 : 0.05);
			});
		}),
		pot: make((g) => {
			add(g, geo.tube(0.075, 0.1, 0.2), '#f4f1ea', 0, 0.1, 0);
			add(g, geo.ball(0.03), BIRCH, 0, 0.22, 0);
			add(g, geo.ring(0.06, 0.014), BIRCH, -0.11, 0.11, 0);
			add(g, geo.tube(0.018, 0.026, 0.12), '#f4f1ea', 0.11, 0.14, 0).rotation.z = -0.8;
		})
	};
}
