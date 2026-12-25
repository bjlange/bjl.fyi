// The Lange living room, as in the photos. The window wall is at -z, the long sofa at +z.
import * as THREE from 'three';
import { canvasTexture, rng } from './kit.js';
import { buildGift, buildLamp, buildTree, buildWindow, floral } from './props.js';

export const ROOM = { x: 7, back: -4.2, front: 7.2, h: 4.55 };
const PEACH = '#efb08c';
const WHITE = '#f6f0e8';

function sofa(kit, seats) {
	const { add, geo, mat } = kit;
	const g = new THREE.Group();
	const m = mat('#ffffff', { map: floral() });
	const W = seats * 0.95;
	add(g, geo.box(W + 0.3, 0.42, 0.95), m, 0, 0.32, 0);
	for (let i = 0; i < seats; i++) {
		const x = (i - (seats - 1) / 2) * 0.95;
		add(g, geo.box(0.92, 0.2, 0.88), m, x, 0.62, 0.06);
		add(g, geo.box(0.93, 0.72, 0.28), m, x, 1.02, -0.34).rotation.x = -0.14;
	}
	for (const k of [-1, 1]) {
		add(g, geo.box(0.3, 0.78, 1.02), m, k * (W / 2 + 0.16), 0.48, 0);
		const pillow = add(g, geo.box(0.46, 0.46, 0.16), m, k * (W / 2 - 0.26), 0.94, 0.02);
		pillow.rotation.set(-0.3, -k * 0.5, 0);
	}
	return g;
}

function wingChair(kit) {
	const { add, geo, mat } = kit;
	const g = new THREE.Group();
	const zig = canvasTexture(256, 256, (c) => {
		c.fillStyle = '#d8cdb8';
		c.fillRect(0, 0, 256, 256);
		c.lineWidth = 13;
		for (let y = -40; y < 300; y += 42) {
			c.strokeStyle = (y / 42) % 2 ? '#a9a79c' : '#bfae8e';
			c.beginPath();
			for (let x = 0; x <= 256; x += 32) c.lineTo(x, y + (x % 64 ? 28 : 0));
			c.stroke();
		}
	});
	const m = mat('#ffffff', { map: zig });
	add(g, geo.box(0.95, 0.34, 0.9), m, 0, 0.55, 0);
	add(g, geo.box(0.95, 1.3, 0.2), m, 0, 1.15, -0.42).rotation.x = -0.1;
	for (const k of [-1, 1]) {
		add(g, geo.box(0.16, 0.62, 0.42), m, k * 0.48, 1.42, -0.22).rotation.y = k * 0.2;
		add(g, geo.box(0.2, 0.42, 0.82), m, k * 0.5, 0.82, 0.02);
		for (const z of [-0.36, 0.36]) add(g, geo.box(0.08, 0.4, 0.08), '#6f3821', k * 0.4, 0.2, z);
	}
	const throwRug = canvasTexture(256, 256, (c) => {
		c.fillStyle = '#f3ead6';
		c.fillRect(0, 0, 256, 256);
		for (const [x, y] of [[70, 60], [190, 60], [70, 190], [190, 190]]) {
			c.fillStyle = '#3f6b46';
			for (const q of [0.4, 2.4, 4.4]) {
				c.beginPath();
				c.ellipse(x + Math.cos(q) * 18, y + Math.sin(q) * 18, 17, 8, q, 0, 7);
				c.fill();
			}
			c.fillStyle = '#b3202c';
			c.beginPath();
			c.arc(x, y, 9, 0, 7);
			c.fill();
		}
	});
	add(g, geo.box(0.7, 0.72, 0.03), mat('#ffffff', { map: throwRug }), 0, 1.5, -0.28).rotation.x = -0.1;
	return g;
}

function piano(kit) {
	const { add, geo } = kit;
	const g = new THREE.Group();
	const blk = { hard: true, roughness: 0.25 };
	add(g, geo.box(2.3, 1.75, 0.5), '#17161a', 0, 0.9, -0.25, blk);
	add(g, geo.box(2.36, 0.08, 0.6), '#201f24', 0, 1.8, -0.25, blk);
	add(g, geo.box(2.3, 0.14, 0.5), '#17161a', 0, 0.92, 0.18, blk);
	add(g, geo.box(2.06, 0.05, 0.3), '#f8f4ea', 0, 1.01, 0.22);
	for (let i = 0; i < 25; i++) if (![2, 6].includes(i % 7)) add(g, geo.box(0.04, 0.05, 0.18), '#17161a', -0.98 + i * 0.081, 1.05, 0.17);
	for (const k of [-1, 1]) add(g, geo.box(0.12, 0.88, 0.12), '#17161a', k * 1.05, 0.44, 0.34, blk);
	add(g, geo.box(0.95, 0.12, 0.42), '#1d1c20', 0, 0.62, 0.95, blk);
	for (const x of [-0.4, 0.4]) for (const z of [0.8, 1.1]) add(g, geo.box(0.07, 0.56, 0.07), '#1d1c20', x, 0.28, z);
	add(g, geo.box(0.42, 0.05, 0.3), '#f1e9da', 0.1, 0.71, 0.95);
	return g;
}

function picture(kit, w, h, draw) {
	const g = new THREE.Group();
	kit.add(g, kit.geo.box(w + 0.14, h + 0.14, 0.05), '#b18a45');
	const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: canvasTexture(384, Math.round((384 * h) / w), draw), roughness: 0.6 }));
	p.position.z = 0.03;
	g.add(p);
	return g;
}

const birches = (c, W, H) => {
	c.fillStyle = '#efe6d6';
	c.fillRect(0, 0, W, H);
	c.fillStyle = '#b3aba0';
	c.fillRect(36, 40, W - 72, H - 80);
	c.fillStyle = '#8b867f';
	c.fillRect(36, H * 0.42, W - 72, H * 0.12);
	c.fillStyle = '#e9e2d6';
	const r = rng(3);
	for (let x = 60; x < W - 50; x += 26) c.fillRect(x + r() * 10, 40, 5 + r() * 5, H * 0.42);
	c.globalAlpha = 0.4;
	for (let x = 60; x < W - 50; x += 26) c.fillRect(x + r() * 10, H * 0.54, 6, H * 0.3);
	c.globalAlpha = 1;
};
const pavilion = (c, W, H) => {
	c.fillStyle = '#c9ccd8';
	c.fillRect(0, 0, W, H);
	c.fillStyle = '#8e95ad';
	c.fillRect(0, H * 0.72, W, H * 0.28);
	c.fillStyle = '#6f7691';
	c.fillRect(30, H * 0.34, W - 90, H * 0.36);
	c.fillStyle = '#dfe1ea';
	for (let x = 46; x < W - 80; x += 42) {
		c.beginPath();
		c.arc(x + 13, H * 0.52, 13, Math.PI, 0);
		c.rect(x, H * 0.52, 26, H * 0.18);
		c.fill();
	}
	c.fillStyle = '#4f5673';
	c.fillRect(20, H * 0.27, W - 70, 9);
};

function coffeeTable(kit) {
	const { add, geo } = kit;
	const g = new THREE.Group();
	for (const x of [-0.62, 0.62]) for (const z of [-0.4, 0.4]) add(g, geo.box(0.1, 0.68, 0.1), '#6d4a30', x, 0.34, z);
	for (const y of [0.12, 0.62]) {
		for (const z of [-0.4, 0.4]) add(g, geo.box(1.24, 0.07, 0.07), '#6d4a30', 0, y, z);
		for (const x of [-0.62, 0.62]) add(g, geo.box(0.07, 0.07, 0.8), '#6d4a30', x, y, 0);
	}
	const sh = new THREE.Shape();
	const W = 1.05;
	const D = 0.75;
	const c = 0.22;
	[[-W + c, -D], [W - c, -D], [W, -D + c], [W, D - c], [W - c, D], [-W + c, D], [-W, D - c], [-W, -D + c]].forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
	const glass = new THREE.Mesh(
		new THREE.ExtrudeGeometry(sh, { depth: 0.045, bevelEnabled: false }),
		new THREE.MeshStandardMaterial({ color: '#b9dbd2', transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0.1 })
	);
	glass.rotation.x = -Math.PI / 2;
	glass.position.y = 0.69;
	glass.receiveShadow = true;
	g.add(glass);
	return g;
}

function nativityTable(kit) {
	const { add, geo } = kit;
	const g = new THREE.Group();
	const brass = '#a8884e';
	add(g, geo.box(2, 0.06, 0.55), '#2a2422', 0, 0.95, 0);
	for (const x of [-0.85, 0.85]) for (const z of [-0.2, 0.2]) add(g, geo.box(0.07, 0.93, 0.07), brass, x, 0.46, z);
	for (const z of [-0.2, 0.2]) add(g, geo.box(1.7, 0.06, 0.06), brass, 0, 0.12, z);
	// card basket
	add(g, geo.box(0.44, 0.2, 0.32), '#a8733e', -0.7, 1.08, 0);
	for (let i = 0; i < 4; i++) add(g, geo.box(0.3, 0.26, 0.015), ['#f4efe4', '#dfe8ef', '#f1ddd0', '#ffffff'][i], -0.76 + i * 0.03, 1.24, -0.09 + i * 0.06).rotation.y = 0.2 - i * 0.12;
	// stable and figures
	for (const k of [-1, 1]) {
		add(g, geo.box(0.05, 0.32, 0.3), '#6b4527', k * 0.2, 1.14, -0.02);
		add(g, geo.box(0.34, 0.035, 0.38), '#7d5430', k * 0.12, 1.36, -0.02).rotation.z = -k * 0.6;
	}
	for (const [x, z, c, s] of [[-0.09, 0.08, '#3f62a8', 1], [0.09, 0.08, '#8a5a35', 1.1], [-0.3, 0.14, '#b3202c', 0.9], [0.32, 0.12, '#6a4a8a', 0.95], [0.42, 0.16, '#c08a1e', 0.9]]) {
		add(g, new THREE.ConeGeometry(0.05 * s, 0.17 * s, 6), c, x, 0.98 + 0.085 * s, z);
		add(g, geo.ball(0.03), '#f1c3a4', x, 0.98 + 0.19 * s, z);
	}
	add(g, geo.box(0.09, 0.05, 0.06), '#e6cf8a', 0, 1.01, 0.15);
	// advent wreath
	const wreath = add(g, geo.ring(0.17, 0.05), '#2c5a3a', 0.75, 1.02, 0);
	wreath.rotation.x = Math.PI / 2;
	[['#4b2a5e', -0.13, 0], ['#4b2a5e', 0.13, 0], ['#e79aae', 0, 0.13], ['#4b2a5e', 0, -0.13]].forEach(([c, x, z]) => {
		add(g, geo.tube(0.016, 0.02, 0.36), c, 0.75 + x, 1.2, z);
		const f = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.06, 5), new THREE.MeshBasicMaterial({ color: '#ffd36b' }));
		f.position.set(0.75 + x, 1.41, z);
		g.add(f);
	});
	return g;
}

function stocking(kit, color) {
	const { add, geo } = kit;
	const g = new THREE.Group();
	add(g, geo.box(0.2, 0.42, 0.07), color, 0, 0, 0);
	add(g, geo.box(0.32, 0.18, 0.07), color, 0.06, -0.25, 0);
	add(g, geo.box(0.24, 0.13, 0.09), '#f7f1e6', 0, 0.23, 0);
	return g;
}

export function buildRoom(kit) {
	const { add, geo } = kit;
	const room = new THREE.Group();
	const { x: X, back, front, h: H } = ROOM;
	const depth = front - back;
	const midZ = (front + back) / 2;
	const plain = (m) => {
		m.castShadow = false;
		return m;
	};
	const wall = (w, hh, x, y, z, ry, color = PEACH) => {
		const m = plain(add(room, new THREE.PlaneGeometry(w, hh), color, x, y, z));
		m.rotation.y = ry;
		return m;
	};

	const carpet = canvasTexture(256, 256, (c) => {
		c.fillStyle = '#e0d0bc';
		c.fillRect(0, 0, 256, 256);
		const r = rng(6);
		for (let i = 0; i < 2600; i++) {
			c.fillStyle = r() > 0.5 ? 'rgba(255,248,235,.35)' : 'rgba(150,125,100,.16)';
			c.fillRect(r() * 256, r() * 256, 3, 3);
		}
	});
	carpet.wrapS = carpet.wrapT = THREE.RepeatWrapping;
	carpet.repeat.set(9, 8);
	plain(add(room, new THREE.PlaneGeometry(X * 2, depth), kit.mat('#ffffff', { map: carpet }), 0, 0, midZ)).rotation.x = -Math.PI / 2;
	plain(add(room, new THREE.PlaneGeometry(X * 2, depth), kit.mat('#f3e6d6', { emissive: '#8a6a50', emissiveIntensity: 0.6 }), 0, H, midZ)).rotation.x = Math.PI / 2;

	wall(X * 2, H, 0, H / 2, back, 0);
	wall(X * 2, H, 0, H / 2, front, Math.PI);
	// left wall, around the hall doorway (z -2.4 to 0)
	const sideWall = (x, ry, a, b) => {
		wall(a - back, H, x, H / 2, (a + back) / 2, ry);
		wall(front - b, H, x, H / 2, (front + b) / 2, ry);
		wall(b - a, H - 3, x, 3 + (H - 3) / 2, (a + b) / 2, ry);
		for (const z of [a, b]) add(room, geo.box(0.12, 3.08, 0.14), WHITE, x, 1.54, z);
		add(room, geo.box(0.12, 0.14, b - a + 0.14), WHITE, x, 3.05, (a + b) / 2);
	};
	sideWall(-X, Math.PI / 2, -2.4, 0);
	sideWall(X, -Math.PI / 2, 0.3, 2.4);

	// hall beyond the double doors
	wall(5, H, -X - 2, H / 2, -1.2, Math.PI / 2, '#6d7355');
	const hallFloor = plain(add(room, new THREE.PlaneGeometry(2.2, 5), '#5a3524', -X - 1.1, 0.005, -1.2));
	hallFloor.rotation.x = -Math.PI / 2;
	const wreath = add(room, geo.ring(0.3, 0.1), '#e9e2cd', -X - 1.9, 2.3, -1.2);
	wreath.rotation.y = Math.PI / 2;
	for (const [z, dir] of [[-2.4, -1], [0, 1]]) {
		const door = new THREE.Group();
		add(door, geo.box(0.07, 2.95, 1.15), WHITE, 0, 1.49, 0);
		for (const y of [0.62, 1.62, 2.5]) for (const dz of [-0.27, 0.27]) add(door, geo.box(0.02, y > 2.2 ? 0.42 : 0.78, 0.38), '#e9e1d6', 0.045, y, dz);
		add(door, geo.ball(0.05), '#b08a45', 0.09, 1.4, -dir * 0.46);
		door.position.set(-X + 0.1, 0, z + dir * 0.66);
		room.add(door);
		const s = stocking(kit, dir > 0 ? '#b3202c' : '#1f6b43');
		s.position.set(-X + 0.2, 1.75, z + dir * 0.66);
		s.rotation.y = Math.PI / 2;
		room.add(s);
	}
	// dining room beyond the right opening
	wall(5, H, X + 2.6, H / 2, 1.4, -Math.PI / 2, '#8d5a48');
	plain(add(room, new THREE.PlaneGeometry(2.8, 5), '#6f4a38', X + 1.4, 0.005, 1.4)).rotation.x = -Math.PI / 2;
	add(room, geo.box(1.1, 0.08, 1.7), '#2f6d6c', X + 1.7, 1.05, 1.4);
	add(room, geo.box(0.9, 1, 0.2), '#5a3524', X + 1.7, 0.5, 1.4);
	for (const k of [-1, 0, 1]) add(room, geo.tube(0.09, 0.07, 0.18), '#fff0cf', X + 1.7, 3.0, 1.4 + k * 0.32);

	// trim
	const run = (len, x, z, along) => {
		for (const [y, hh, t] of [[H - 0.12, 0.2, 0.12], [H - 0.03, 0.08, 0.2]]) plain(add(room, along === 'x' ? geo.box(len, hh, t) : geo.box(t, hh, len), WHITE, x, y, z));
	};
	run(X * 2, 0, back + 0.06, 'x');
	run(X * 2, 0, front - 0.06, 'x');
	run(depth, -X + 0.06, midZ, 'z');
	run(depth, X - 0.06, midZ, 'z');
	for (const z of [back + 0.03, front - 0.03]) plain(add(room, geo.box(X * 2, 0.18, 0.05), WHITE, 0, 0.09, z));
	for (const [x, a, b] of [[-X, back, -2.4], [-X, 0, front], [X, back, 0.3], [X, 2.4, front]]) plain(add(room, geo.box(0.05, 0.18, b - a), WHITE, x, 0.09, (a + b) / 2));

	const put = (o, x, y, z, ry = 0, s = 1) => {
		o.position.set(x, y, z);
		o.rotation.y = ry;
		o.scale.setScalar(s);
		room.add(o);
		return o;
	};
	put(buildWindow(kit), 0.1, 2.45, back + 0.03, 0, 1.16);
	put(nativityTable(kit), -4.4, 0, back + 0.42);
	const pictures = [-4.4, 5.75].map((x) => put(picture(kit, 0.95, 1.25, birches), x, 2.65, back + 0.04));
	put(piano(kit), X - 0.55, 0, -1.75, -Math.PI / 2);
	// things that are going to get knocked over
	const loose = {};
	const pile = [[0, 0, 0.62, 0.42, '#2f5f9e', 'stars'], [0.66, 0.05, 0.5, 0.5, '#c8232f', 'stripes'], [0.3, 0.02, 0.5, 0.36, '#1f6a5a', 'dots']];
	loose.pile = pile.map(([dx, dz, w, h, color, kind], i) => put(buildGift(kit, { size: [w, h, w], color, kind }), -4.5 + dx, i === 2 ? 0.52 : 0, -1.9 + dz, i * 0.3));
	for (const z of [-2.05, -1.45]) put(picture(kit, 0.3, 0.36, birches), X - 0.04, 2.5, z, -Math.PI / 2);
	put(sofa(kit, 3), 0.1, 0, back + 0.72);
	put(sofa(kit, 2), X - 1.0, 0, 3.75, -Math.PI / 2);
	loose.chair = put(wingChair(kit), -5.7, 0, 1.6, Math.PI / 2 - 0.25);
	put(sofa(kit, 3), 0, 0, front - 0.75, Math.PI);
	put(picture(kit, 2.1, 1.1, pavilion), 0, 2.7, front - 0.04, Math.PI);
	put(buildLamp(kit), 2.35, 0, front - 0.65);
	loose.lamp = put(buildLamp(kit), -6.2, 0, back + 0.75);
	loose.pictures = pictures;
	const table = put(coffeeTable(kit), 0, 0, 2.2);

	const tree = new THREE.Group();
	const t = buildTree(kit);
	t.position.y = 0.28;
	t.scale.setScalar(1.02);
	tree.add(t);
	tree.position.set(4.0, 0, -2.35);
	tree.userData = t.userData;
	room.add(tree);
	return { room, tree, table, loose };
}
