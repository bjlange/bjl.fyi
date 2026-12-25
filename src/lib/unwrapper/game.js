// Super Lange Present Unwrapper 2026: scene, flow, cut scenes and basketball.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { makeKit, mix } from './kit.js';
import { FAMILY } from './family.js';
import { buildPerson } from './person.js';
import { buildBeaver, buildSheep } from './props.js';
import { buildRoom } from './room.js';
import { buildWrapped, crumple } from './wrapping.js';
import { bake } from './bake.js';
import { createAudio } from './audio.js';
import { GIFTS } from './gifts.js';
import { createNordic } from './nordic-scenes.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = THREE.MathUtils.clamp;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const inOut = (t) => t * t * (3 - 2 * t);
const outBack = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
const outBounce = (t) => {
	if (t < 0.364) return 7.56 * t * t;
	if (t < 0.727) return 7.56 * (t -= 0.545) * t + 0.75;
	if (t < 0.909) return 7.56 * (t -= 0.818) * t + 0.9375;
	return 7.56 * (t -= 0.955) * t + 0.984;
};
const linear = (t) => t;

const TABLE_Y = 0.735;
const TABLE = V(0, TABLE_Y, 2.2);
const SHOT = {
	title: { pos: [-3.4, 2.7, 6.3], at: [0.7, 2.3, -1.6], fov: 56 },
	pick: { pos: [1.1, 2.75, 6.3], at: [1.3, 1.2, -0.6], fov: 54 },
	table: { pos: [0, 2.45, 5.25], at: [0, 1.36, 1.7], fov: 42 },
	close: { pos: [0.5, 2.4, 4.9], at: [0, 1.45, 2.0], fov: 43 },
	room: { pos: [0.4, 3.1, 6.2], at: [-0.4, 0.95, -0.8], fov: 54 },
	eyes: { pos: [0, 2.05, 4.45], at: [0, 1.22, 2.0], fov: 56 },
	shoot: { pos: [0, 2.15, 4.95], at: [0, 1.3, -0.6], fov: 52 }
};
const LAYERS = {
	ingrid: [{ size: [0.95, 0.72, 0.85], color: '#c8232f', kind: 'dots', ribbon: '#f4e6c0', label: 'Ingrid' }],
	haluk: [{ size: [0.85, 0.85, 0.8], color: '#1f6a5a', kind: 'stripes', ribbon: '#e9b94e', label: 'Haluk' }],
	both: [
		{ size: [1.05, 0.82, 0.95], color: '#2f5f9e', kind: 'stars', ribbon: '#e6343f', label: 'Ingrid & Haluk' },
		{ size: [0.74, 0.58, 0.68], color: '#c8232f', kind: 'stripes', ribbon: '#f4e6c0', cols: 2, rows: 2 },
		{ size: [0.46, 0.36, 0.44], color: '#e0a33a', kind: 'dots', ribbon: '#1f6a5a', cols: 2, rows: 1 }
	],
	nordic: [{ size: [1.0, 0.7, 0.85], color: '#f6f3ec', kind: 'finn', ribbon: '#2456a4', label: 'Ingrid & Haluk', tagColor: '#2456a4' }]
};
const SPOTS = { ingrid: [2.5, 0.25, -0.1], haluk: [3.45, 0.5, 0.1], both: [4.5, 0.2, -0.15], nordic: [5.6, 0.6, -0.3] };

// left to right, with the two who get the presents in the middle
const LINEUP = ['Brian', 'Allison', 'Ingrid', 'Haluk', 'Stephen', 'Teresa'];

export async function createGame(canvas, emit) {
	try {
		await document.fonts.load("40px 'Lilita One'");
	} catch {
		/* the label falls back to a system font */
	}
	const kit = makeKit('poly');
	const { add, geo } = kit;
	const audio = createAudio();
	const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
	let ratio = Math.min(1.75, devicePixelRatio);
	renderer.setPixelRatio(ratio);
	renderer.shadowMap.enabled = true;
	renderer.toneMapping = THREE.NeutralToneMapping;
	const scene = new THREE.Scene();
	scene.background = new THREE.Color('#d99a78');
	scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
	scene.environmentIntensity = 0.35;
	const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);

	// ---- state shared with the page ----
	const state = { phase: 'title', hint: '', caption: null, opened: [], card: null, score: 0, tries: 0, shotsLeft: 0, pop: '', turn: '' };
	const set = (o) => emit({ ...Object.assign(state, o) });
	let calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

	// ---- cast and set ----
	const { room, tree, loose } = buildRoom(kit);
	const standalone = [tree, loose.chair, loose.lamp, ...loose.pile, ...loose.pictures];
	scene.add(room);
	bake(room, standalone);
	bake(tree);
	for (const o of standalone.slice(1)) bake(o);

	const people = {};
	const everyone = FAMILY.map((s, i) => {
		const p = buildPerson(kit, s);
		const u = p.userData;
		const slot = LINEUP.indexOf(s.name);
		const face = u.head.children.find((c) => c.material?.transparent);
		bake(u.head, [face]);
		u.arms.forEach((a) => bake(a));
		bake(u.body, [u.head, ...u.arms]);
		for (const m of ['wow', 'blink', 'smile']) u.setMood(m);
		Object.assign(u, { spec: s, i, home: V((slot - 2.5) * 0.98 - 0.45, 0, slot % 2 ? 0.05 : -0.12), cheer: 0, panic: 0, blinkAt: rand(1, 5), look: null, pose: null, mood: 'smile', air: 0, down: 0 });
		p.position.copy(u.home);
		p.scale.setScalar(s.height);
		scene.add(p);
		people[s.name.toLowerCase()] = p;
		return p;
	});
	const sheep = buildSheep(kit);
	const beaver = buildBeaver(kit);
	bake(sheep.userData.head);
	bake(sheep.userData.coat);
	bake(sheep.userData.bare);
	bake(sheep, [sheep.userData.head, sheep.userData.coat, sheep.userData.bare]);
	bake(beaver.userData.head);
	bake(beaver, [beaver.userData.head, beaver.userData.tail]);
	for (const a of [sheep, beaver]) {
		a.visible = false;
		scene.add(a);
	}
	const hat = new THREE.Group();
	add(hat, geo.tube(0.13, 0.17, 0.09), '#f4efe4', 0, 0, 0);
	add(hat, new THREE.ConeGeometry(0.155, 0.24, 7), '#1f6b43', 0, 0.15, 0);
	add(hat, geo.ball(0.06), '#c8232f', 0, 0.28, 0);
	const scarf = add(hat, geo.ring(0.17, 0.055), '#c8232f', 0, -0.5, -0.06);
	scarf.rotation.x = 1.3;
	hat.position.set(0, 0.27, 0);
	hat.visible = false;
	sheep.userData.head.add(hat);

	const bag = new THREE.Group();
	const bagSkin = new THREE.MeshStandardMaterial({ color: '#3a3b46', roughness: 0.28, side: THREE.DoubleSide, flatShading: true });
	const bagMesh = new THREE.Mesh(new THREE.LatheGeometry([[0.02, -0.98], [0.24, -0.96], [0.38, -0.8], [0.4, -0.6], [0.36, -0.4], [0.34, -0.2], [0.38, -0.07], [0.41, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 12), bagSkin);
	{
		// scrunch it up so it reads as thin plastic
		const p = bagMesh.geometry.attributes.position;
		for (let i = 0; i < p.count; i++) {
			const a = Math.atan2(p.getZ(i), p.getX(i));
			const y = p.getY(i);
			const k = 1 + 0.13 * Math.sin(a * 5 + y * 9) * Math.min(1, -y * 5) + 0.07 * Math.sin(a * 3 - y * 14);
			p.setXYZ(i, p.getX(i) * k, y + (y > -0.01 ? 0.05 * Math.sin(a * 6) : 0.03 * Math.sin(a * 4)), p.getZ(i) * k);
		}
		bagMesh.geometry.computeVertexNormals();
	}
	bagMesh.castShadow = true;
	bag.add(bagMesh);
	const rim = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.013, 5, 16), new THREE.MeshStandardMaterial({ color: '#e6343f' }));
	rim.rotation.x = Math.PI / 2;
	bag.add(rim);
	bag.visible = false;
	scene.add(bag);

	// ---- light ----
	scene.add(new THREE.HemisphereLight('#fff1e2', '#b08a78', 0.85));
	const key = new THREE.DirectionalLight('#ffe3c0', 2.0);
	key.position.set(-3.5, 7.5, 8);
	key.target.position.set(0, 0.5, 0.5);
	key.castShadow = true;
	key.shadow.mapSize.set(2048, 2048);
	Object.assign(key.shadow.camera, { left: -8, right: 8, top: 7, bottom: -6, far: 22 });
	key.shadow.normalBias = 0.03;
	key.shadow.radius = 4;
	const glow = new THREE.PointLight('#7a5cff', 6, 5, 1.5);
	glow.position.set(4.6, 2.6, -1.4);
	scene.add(key, key.target, glow);

	// ---- time: everything runs off one clock so testing can fast-forward it ----
	let now = 0;
	let speed = 1;
	let dead = false;
	let jobs = [];
	const tween = (ms, fn, ease = inOut) =>
		new Promise((done) => {
			fn(0);
			jobs.push({ t0: now, d: Math.max(0.001, ms / 1000), fn, ease, done });
		});
	const wait = (ms) => tween(ms, () => {});

	const cam = { pos: V(...SHOT.title.pos), at: V(...SHOT.title.at), fov: SHOT.title.fov, shake: 0, follow: null, id: 0 };
	function camTo(shot, ms = 1200) {
		const s = typeof shot === 'string' ? SHOT[shot] : shot;
		const id = ++cam.id;
		cam.follow = null;
		const p0 = cam.pos.clone();
		const a0 = cam.at.clone();
		const f0 = cam.fov;
		const p1 = V(...s.pos);
		const a1 = V(...s.at);
		return tween(ms, (t) => {
			if (id !== cam.id) return;
			cam.pos.lerpVectors(p0, p1, t);
			cam.at.lerpVectors(a0, a1, t);
			cam.fov = mix(f0, s.fov, t);
		});
	}
	const shake = (n) => (cam.shake = Math.max(cam.shake, calm ? n * 0.15 : n));
	const say = (who, text) => set({ caption: text ? { who, text } : null });

	// ---- people ----
	function mood(p, m, secs = 0) {
		p.userData.mood = m;
		p.userData.setMood(m);
		p.userData.moodUntil = secs ? now + secs : 0;
	}
	const allBut = (...skip) => everyone.filter((p) => !skip.includes(p));
	function cheer(list = everyone, secs = 1.6) {
		for (const p of list) p.userData.cheer = now + secs + rand(0, 0.3);
	}
	function shock(list = everyone, secs = 1.6) {
		for (const p of list) {
			mood(p, 'wow', secs + rand(0, 0.5));
			p.userData.panic = now + secs + rand(0, 0.4);
		}
	}
	const lookAll = (o) => everyone.forEach((p) => (p.userData.look = o));
	function moveTo(p, x, z, ms = 900) {
		const from = p.position.clone();
		const u = p.userData;
		return tween(ms, (t) => {
			p.position.x = mix(from.x, x, t);
			p.position.z = mix(from.z, z, t);
			u.air = Math.abs(Math.sin(t * Math.PI * Math.max(2, Math.round(ms / 220)))) * 0.09 * (t < 1 ? 1 : 0);
		}, linear);
	}
	const goHome = (ms = 900) => Promise.all(everyone.map((p) => moveTo(p, p.userData.home.x, p.userData.home.z, ms)));
	/** Flattens someone, then has them spring back up. */
	async function bowlOver(p, dir = 1, stay = 1300) {
		const u = p.userData;
		if (u.down) return;
		u.down = 1;
		mood(p, 'wow', stay / 1000 + 1);
		audio.play('bonk');
		await tween(420, (t) => {
			p.rotation.x = -1.45 * t;
			p.rotation.z = dir * 0.35 * t;
			u.air = Math.sin(t * Math.PI) * 0.55 + t * 0.14;
		}, linear);
		audio.play('thud');
		shake(0.1);
		await wait(stay + rand(0, 500));
		await tween(380, (t) => {
			p.rotation.x = -1.45 * (1 - t);
			p.rotation.z = dir * 0.35 * (1 - t);
			u.air = 0.14 * (1 - t) + Math.sin(t * Math.PI) * 0.25;
		}, inOut);
		u.air = 0;
		u.down = 0;
	}

	// ---- knocking things over ----
	const knocked = new Set();
	function knock(o, axis, angle, sound = 'crash', slide = [0, 0]) {
		if (knocked.has(o)) return;
		knocked.add(o);
		audio.play(sound);
		shake(0.16);
		const p0 = o.position.clone();
		const r0 = o.rotation[axis];
		tween(850, (t) => {
			o.rotation[axis] = r0 + angle * outBounce(t);
			o.position.x = p0.x + slide[0] * inOut(t);
			o.position.z = p0.z + slide[1] * inOut(t);
			if (p0.y > 0.1 && p0.y < 1) o.position.y = p0.y * (1 - outBounce(t));
		}, linear);
		puff(o.position, 8);
	}

	// ---- particles: one instanced pool of little lumps ----
	const POOL = 420;
	const lumps = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.9 }), POOL);
	lumps.castShadow = true;
	lumps.frustumCulled = false;
	scene.add(lumps);
	const parts = Array.from({ length: POOL }, () => ({ life: 0, p: V(0, -9, 0), v: V(0, 0, 0), s: 0, g: 9, drag: 0, home: null }));
	const M = new THREE.Matrix4();
	const Q = new THREE.Quaternion();
	const E = new THREE.Euler();
	const tmp = V(0, 0, 0);
	const col = new THREE.Color();
	for (let i = 0; i < POOL; i++) {
		lumps.setMatrixAt(i, M.makeScale(0, 0, 0));
		lumps.setColorAt(i, col.set('#fff'));
	}
	let nextPart = 0;
	function spawn(p, v, { color = '#fff', s = 0.05, life = 1, g = 9, drag = 0 } = {}) {
		const i = nextPart++ % POOL;
		const q = parts[i];
		q.p.copy(p);
		q.v.copy(v);
		Object.assign(q, { life, max: life, s, g, drag, home: null });
		lumps.setColorAt(i, col.set(color));
		lumps.instanceColor.needsUpdate = true;
		return q;
	}
	function burst(p, n, power, colors, o = {}) {
		const out = [];
		for (let i = 0; i < n; i++) {
			const v = V(rand(-1, 1), rand(0.1, 1.5), rand(-1, 1)).multiplyScalar(power * rand(0.5, 1));
			out.push(spawn(p, v, { ...o, s: (o.s || 0.05) * rand(0.6, 1.4), life: (o.life || 1) * rand(0.7, 1.2), color: pick(colors) }));
		}
		return out;
	}
	const puff = (p, n = 6) => burst(V(p.x, p.y + 0.1, p.z), n, 1.1, ['#efe3d2', '#dccbb8'], { s: 0.07, life: 0.6, g: 1, drag: 3 });
	const confetti = (p, n = 60) => burst(p, n, 4.2, ['#e6343f', '#2f8f57', '#ffd36b', '#f4efe4', '#4a78d0'], { s: 0.035, life: 2.6, g: 4, drag: 1.2 });

	// ---- ice cream ----
	const CONES = 170;
	const scoopy = new THREE.Group();
	add(scoopy, new THREE.ConeGeometry(0.075, 0.22, 7), '#dda45c', 0, -0.09, 0).rotation.x = Math.PI;
	add(scoopy, geo.ball(0.09), '#5a3122', 0, 0.06, 0);
	add(scoopy, geo.ball(0.065), '#6d3d2a', 0, 0.16, 0);
	bake(scoopy);
	const coneSrc = scoopy.children[0];
	const cones = new THREE.InstancedMesh(coneSrc.geometry, coneSrc.material, CONES);
	cones.castShadow = true;
	cones.frustumCulled = false;
	cones.count = 0;
	scene.add(cones);
	const conePhys = [];
	function shootCone(from, v) {
		if (conePhys.length >= CONES) return;
		conePhys.push({ p: from.clone(), v, r: V(rand(0, 6), rand(0, 6), rand(0, 6)), w: V(rand(-9, 9), rand(-9, 9), rand(-9, 9)), rest: false });
		cones.count = conePhys.length;
	}
	const makeCone = () => new THREE.Mesh(coneSrc.geometry, coneSrc.material);

	// ---- gifts ----
	const gifts = {};
	Object.entries(LAYERS).forEach(([id, layers], n) => {
		const built = layers.map((l, k) => {
			const w = buildWrapped(kit, { ...l, from: k ? '' : GIFTS[id].from, seed: n * 10 + k + 1 });
			bake(w.carton, w.carton.children);
			bake(w.bow, w.bow.children.filter((c) => c.material?.map));
			w.root.visible = k === 0;
			w.root.traverse((o) => (o.userData.gift = id));
			w.total = w.patches.length;
			scene.add(w.root);
			return w;
		});
		built[0].root.position.set(SPOTS[id][0], 0, SPOTS[id][1]);
		built[0].root.rotation.y = SPOTS[id][2];
		gifts[id] = { id, layers: built, opened: false, scraps: [] };
	});
	let hover = null;
	let cur = null;
	let layer = null;
	let layerN = 0;

	const debris = [];
	const up = V(0, 1, 0);
	function ripPatch(m, push) {
		const i = layer.patches.indexOf(m);
		if (i < 0) return;
		layer.patches.splice(i, 1);
		layer.carton.visible = true;
		const n = m.userData.normal.clone().applyQuaternion(layer.root.getWorldQuaternion(new THREE.Quaternion()));
		scene.attach(m);
		const back = new THREE.Mesh(m.geometry, layer.back);
		m.add(back);
		const v = n.multiplyScalar(rand(0.8, 1.7)).add(V(rand(-0.8, 0.8), rand(1.6, 3), rand(0, 0.8)));
		if (push) v.add(push);
		debris.push({ m, v, w: V(rand(-9, 9), rand(-9, 9), rand(-9, 9)), rest: false });
		cur.scraps.push(m);
		audio.play('rip');
		shake(0.02);
		if (Math.random() < 0.16) mood(pick(everyone), 'wow', 0.7);
	}
	let turning = false;
	async function afterRip() {
		const L = layer;
		if (!L || state.phase !== 'rip') return;
		if (L.patches.length <= 2) {
			set({ phase: 'busy', hint: '' });
			while (L.patches.length) {
				ripPatch(L.patches[0]);
				await wait(110);
			}
			cheer(everyone, 0.9);
			audio.play('cheer');
			await wait(500);
			set({ phase: 'box', hint: layerN ? 'And open that one too' : 'Click the box to open it' });
			return;
		}
		if (turning) return;
		const yaw = L.bestYaw();
		if (yaw === null) return;
		const facing = L.patches.filter((p) => {
			const n = p.userData.normal;
			return n.y < 0.5 && Math.cos(Math.atan2(n.x, n.z) + L.root.rotation.y) > 0.7;
		}).length;
		if (facing) return;
		turning = true;
		const r0 = L.root.rotation.y;
		const d = Math.atan2(Math.sin(yaw - r0), Math.cos(yaw - r0));
		audio.play('whoosh');
		await tween(320, (t) => (L.root.rotation.y = r0 + d * t));
		turning = false;
		afterRip();
	}
	async function pullBow() {
		const b = layer.bow;
		if (!b.parent || layer.bowGone) return;
		layer.bowGone = true;
		scene.attach(b);
		audio.play('pop');
		audio.play('whoosh');
		const p0 = b.position.clone();
		await tween(700, (t) => {
			b.position.set(p0.x + t * 1.6, p0.y + Math.sin(t * 2.6) * 1.1, p0.z - t * 0.6);
			b.rotation.z = -t * 5;
			b.scale.setScalar(1 - t * t);
		}, linear);
		b.removeFromParent();
	}

	async function choose(id) {
		const g = gifts[id];
		if (state.phase !== 'pick' || g.opened) return;
		cur = g;
		layerN = 0;
		layer = g.layers[0];
		hover = null;
		set({ phase: 'busy', hint: '', caption: null });
		audio.play('pop');
		enterEyes(players(), 'eyes', 1300);
		lookAll(layer.root);
		const r = layer.root;
		const p0 = r.position.clone();
		const y0 = r.rotation.y;
		await tween(950, (t) => {
			r.position.lerpVectors(p0, TABLE, t);
			r.position.y += Math.sin(t * Math.PI) * 1.3;
			r.rotation.y = mix(y0, Math.PI * 2, t);
		});
		r.rotation.y = 0;
		audio.play('thud');
		shake(0.05);
		cheer(players(), 1.4);
		set({ phase: 'rip', hint: 'Drag across the paper to rip it off' });
	}

	// ---- playing as Ingrid and Haluk: they come round the table and we look out of their eyes ----
	const players = () => (people[cur.id] ? [people[cur.id]] : [people.ingrid, people.haluk]);
	const ASIDE = { Ingrid: [-2.3, 5.7], Haluk: [3.3, 5.5] };
	const hands = [-1, 1].map((side) => ({ side, arm: null, who: null, at: V(side * 0.4, -1.2, -0.85) }));
	const armsOf = new Map([people.ingrid, people.haluk].map((p) => [p, p.userData.arms.map((a) => {
		const c = a.clone(true);
		c.traverse((o) => (o.castShadow = false));
		c.visible = false;
		camera.add(c);
		return c;
	})]));
	scene.add(camera);
	let eyes = false; // true once they're out of sight behind the camera
	let eyesId = 0;
	let pointed = false;
	/** One player brings both hands; two bring one each. */
	function wear(list) {
		hands.forEach((h, i) => {
			if (h.arm) h.arm.visible = false;
			h.who = list[i % list.length];
			h.arm = armsOf.get(h.who)[i];
		});
	}
	function enterEyes(list, shot, ms) {
		wear(list);
		const id = ++eyesId;
		return Promise.all([camTo(shot, ms), ...list.map((p) => moveTo(p, ...ASIDE[p.userData.spec.name], 900))]).then(() => {
			if (id === eyesId) eyes = true;
		});
	}
	function lowerHands() {
		eyesId++;
		eyes = false;
	}
	function leaveEyes() {
		lowerHands();
		return Promise.all(players().map((p) => moveTo(p, p.userData.home.x, p.userData.home.z, 1000)));
	}
	const down = V(0, -1, 0);
	const want = V(0, 0, 0);
	const reach = V(0, 0, 0);
	function updateHands(dt) {
		const D = 0.85;
		const H = D * Math.tan((camera.fov * Math.PI) / 360);
		const W = H * camera.aspect;
		const k = 1 - Math.exp(-dt * 16);
		for (const h of hands) {
			if (!h.arm) continue;
			const { side } = h;
			const u = h.who.userData;
			want.set(side * Math.min(W * 0.8, H * 0.95), -H * 0.86 + Math.sin(now * 2 + side) * 0.012, -D);
			if (!eyes) want.y = -1.4;
			else if (state.phase === 'shoot' && ball) {
				camera.worldToLocal(want.copy(ball.m.position));
				want.x += side * 0.15;
				want.y -= 0.05;
			} else if (state.phase === 'flying' && ball?.age < 0.6) want.set(side * 0.2, H * 0.15, -D);
			else if (now < u.panic) want.set(side * H * 0.9 + Math.sin(now * 24 + side) * 0.05, -H * 0.35 + Math.cos(now * 27) * 0.05, -D);
			else if (now < u.cheer) want.set(side * H * 0.85, -H * 0.3 + Math.sin(now * 13 + side) * 0.07, -D);
			else if (pointed && ['rip', 'box'].includes(state.phase) && ptr.x >= 0 === side > 0) {
				// the nearer hand goes wherever you point
				want.set(ptr.x * W, ptr.y * H - 0.075, -D);
				if (held) want.y += Math.sin(now * 40) * 0.008;
			}
			h.at.lerp(want, k);
			h.arm.visible = h.at.y > -1.2;
			reach.set(side * 0.5, -1.0, 0.15).sub(h.at).negate().normalize();
			h.arm.quaternion.setFromUnitVectors(down, reach);
			h.arm.position.copy(h.at).addScaledVector(reach, -0.6);
		}
	}

	const jiggle = (o, ms, amt = 0.05) => {
		const p = o.position.clone();
		return tween(ms, (t) => {
			const k = t < 1 ? amt : 0;
			o.position.x = p.x + Math.sin(now * 55) * k;
			o.rotation.z = Math.sin(now * 47) * k;
		}, linear);
	};
	const flaps = (L, ms = 350) => tween(ms, (t) => L.carton.userData.open(Math.max(0.01, t)), outBack);

	async function openBox() {
		if (state.phase !== 'box') return;
		set({ phase: 'scene', hint: '' });
		audio.duck(true);
		if (cur.id !== 'both') leaveEyes();
		if (cur.id === 'both') await nested();
		else if (cur.id === 'nordic') await nordic.play(layer);
		else await (cur.id === 'ingrid' ? sheepScene : beaverScene)();
		audio.duck(false);
		cur.opened = true;
		audio.play('fanfare');
		confetti(V(0, 1.6, 2.4), 70);
		cheer(everyone, 3);
		say();
		set({ phase: 'card', card: cur.id, opened: [...state.opened, cur.id] });
	}
	/** Chucks the empty box across the room. */
	function tossBox(L, x, z, ms = 900) {
		const r = L.root;
		const p0 = r.position.clone();
		return tween(ms, (t) => {
			r.position.set(mix(p0.x, x, t), p0.y * (1 - t) + Math.sin(t * Math.PI) * 1.5, mix(p0.z, z, t));
			r.rotation.set(t * Math.PI * 2, t * 2, 0);
		}, linear).then(() => {
			audio.play('thud');
			puff(r.position);
		});
	}

	/** Runs an animal along a path. hits: [{ at: 0..1, fn }] fire as it passes. */
	function run(a, pts, ms, hits = [], hop = 0.22) {
		const curve = new THREE.CatmullRomCurve3(pts.map((p) => V(...p)), false, 'centripetal');
		const todo = [...hits];
		let step = -1;
		const steps = Math.round(ms / 240);
		return tween(ms, (t) => {
			curve.getPointAt(t, a.position);
			const ph = t * steps;
			a.position.y += Math.abs(Math.sin(ph * Math.PI)) * hop;
			curve.getTangentAt(Math.min(0.999, t), tmp);
			a.rotation.y = Math.atan2(tmp.x, tmp.z);
			a.rotation.x = Math.sin(ph * Math.PI * 2) * 0.2;
			if (Math.floor(ph) !== step) {
				step = Math.floor(ph);
				audio.play('scurry');
				puff(a.position, 3);
			}
			while (todo.length && t >= todo[0].at) todo.shift().fn();
		}, linear).then(() => (a.rotation.x = 0));
	}
	/** Keeps the camera on something that's moving. */
	function chase(o, fov = 46, pos = [0.2, 2.9, 6.2]) {
		cam.id++;
		cam.follow = { o, fov, pos: V(...pos) };
	}
	async function leap(a, to, ms = 700, h = 1.2) {
		const p0 = a.position.clone();
		await tween(ms, (t) => {
			a.position.lerpVectors(p0, to, t);
			a.position.y += Math.sin(t * Math.PI) * h;
			a.rotation.x = mix(-0.5, 0.5, t) * (t < 1 ? 1 : 0);
		}, linear);
		audio.play('thud');
		puff(a.position);
		shake(0.08);
	}

	async function sheepScene() {
		const L = layer;
		const S = sheep.userData;
		const size = 0.95;
		camTo('close', 900);
		await jiggle(L.root, 600);
		audio.play('baa', 0.18, 0.5);
		mood(people.ingrid, 'wow', 1.5);
		say('The box', 'baa?');
		await wait(900);
		audio.play('rattle');
		shake(0.07);
		await jiggle(L.root, 700, 0.09);
		await flaps(L);
		say();
		audio.play('boing');
		sheep.visible = true;
		sheep.position.copy(TABLE);
		sheep.rotation.set(0, 0, 0);
		await tween(380, (t) => {
			sheep.scale.setScalar(mix(0.4, 0.8, t));
			sheep.position.y = TABLE_Y + mix(-0.1, 0.32, t);
		}, outBack);
		shock(everyone, 1.6);
		audio.play('gasp');
		lookAll(S.head);
		for (const a of [-0.8, 0.8, 0]) {
			const r0 = S.head.rotation.y;
			await tween(170, (t) => (S.head.rotation.y = mix(r0, a, t)));
			await wait(260);
		}
		say('Sheep', 'BAAAAAA!');
		audio.play('baa', 0.7, 1.1);
		shake(0.14);
		await wait(850);

		// it's loose
		say();
		tossBox(L, 1.9, 4.2);
		shock(everyone, 5);
		audio.play('scream');
		chase(sheep, 50);
		sheep.scale.setScalar(size);
		await leap(sheep, V(-1.9, 0, 1.6), 650);
		await run(sheep, [[-1.9, 0, 1.6], [-4.4, 0, 1.7], [-5.5, 0, 0.4], [-5.4, 0, -1.9], [-4.2, 0, -2.0], [-3.1, 0, -0.7]], 2600, [
			{ at: 0.3, fn: () => knock(loose.chair, 'z', 1.45, 'thud', [-0.2, 0.1]) },
			{ at: 0.58, fn: () => knock(loose.lamp, 'x', 1.35, 'crash') },
			{ at: 0.72, fn: () => {
				knock(loose.pile[2], 'x', 2.2, 'thud', [0.5, 0.9]);
				knock(loose.pile[0], 'z', 1.57, 'crash', [-0.3, 0.7]);
				knock(loose.pile[1], 'z', -1.57, 'rattle', [0.7, 0.3]);
				knock(loose.pictures[0], 'z', 0.42, 'bonk');
			} }
		]);
		say('Brian', 'Look out!');
		// straight through the family like bowling pins
		await run(sheep, [[-3.1, 0, -0.7], [-1.6, 0, -0.25], [0.2, 0, -0.2], [2.1, 0, -0.6], [2.7, 0, -1.6]], 1500, [
			{ at: 0.06, fn: () => (bowlOver(people.brian, -1), audio.play('scream'), shake(0.25)) },
			{ at: 0.24, fn: () => bowlOver(people.allison, 1) },
			// Ingrid's seen a sheep before
			{ at: 0.32, fn: () => tween(520, (t) => (people.ingrid.userData.air = Math.sin(t * Math.PI) * 0.95), linear) },
			{ at: 0.58, fn: () => (bowlOver(people.haluk, 1), shake(0.25)) },
			{ at: 0.72, fn: () => bowlOver(people.stephen, -1) },
			{ at: 0.86, fn: () => bowlOver(people.teresa, 1) }
		]);
		say();
		await run(sheep, [[2.7, 0, -1.6], [2.4, 0, 0.9], [1.7, 0, 1.6]], 750);
		await leap(sheep, V(0, TABLE_Y, 2.2), 600, 0.9);
		sheep.rotation.set(0, 0, 0);

		// the sneeze
		camTo('close', 500);
		await wait(500);
		say('Sheep', 'Ah… aah…');
		audio.play('inhale');
		await tween(1000, (t) => {
			S.coat.scale.setScalar(1 + 0.45 * t);
			S.head.rotation.x = -0.7 * t;
		});
		await wait(250);
		say('Sheep', 'CHOO!');
		audio.play('sneeze');
		shake(0.5);
		S.coat.visible = false;
		S.bare.visible = true;
		S.head.rotation.x = 0.4;
		const tufts = burst(V(0, 1.35, 2.2), 150, 4.4, ['#f6efe2', '#fffaf0', '#e9dfcf'], { s: 0.12, life: 30, g: 1.6, drag: 1.9 });
		shock(everyone, 2.4);
		audio.play('scream');
		for (const p of allBut(people.ingrid)) tween(300, (t) => (p.position.z = p.userData.home.z - 0.35 * t));
		await wait(1200);
		await tween(300, (t) => (S.head.rotation.x = 0.4 * (1 - t)));
		say('Sheep', '…baa.');
		audio.play('baa', 0.22, 0.5);
		await wait(1300);

		// Ingrid sees only one thing: free wool
		const I = people.ingrid;
		say('Ingrid', 'Free wool!!');
		cam.id++;
		camTo({ pos: [-0.65, 2.1, 4.6], at: [-0.8, 1.35, 0.6], fov: 40 }, 600);
		I.userData.pose = 'knit';
		mood(I, 'smile');
		tufts.forEach((q) => {
			q.home = I;
			q.life = rand(1.2, 2.6);
		});
		const rattle = setInterval(() => !dead && audio.play('click'), 90);
		await wait(2500);
		clearInterval(rattle);
		I.userData.pose = null;
		audio.play('jingle');
		cheer([I], 1.5);
		hat.visible = true;
		camTo('close', 500);
		await tween(450, (t) => hat.scale.setScalar(Math.max(0.01, t)), outBack);
		say('Sheep', 'BAA!');
		audio.play('baa', 0.5, 0.8);
		cheer(everyone, 1.8);
		await tween(900, (t) => (sheep.position.y = TABLE_Y + Math.abs(Math.sin(t * Math.PI * 3)) * 0.35), linear);
		say();
		goHome(600);
		leap(sheep, V(-2.7, 0, 1.75), 700, 0.8).then(() => (sheep.rotation.y = 0.6));
		sheep.userData.free = true;
		await camTo('table', 700);
	}

	async function beaverScene() {
		const L = layer;
		const B = beaver.userData;
		camTo('close', 900);
		audio.play('chomp');
		await jiggle(L.root, 500);
		say('The box', '*chomp chomp chomp*');
		for (let i = 0; i < 5; i++) {
			audio.play('chomp');
			shake(0.05);
			burst(V(rand(-0.3, 0.3), 1.5, 2.6), 6, 1.6, ['#c99b66', '#e0bb88'], { s: 0.035, life: 0.8 });
			await jiggle(L.root, 190, 0.04);
		}
		mood(people.haluk, 'wow', 1.6);
		await flaps(L, 220);
		say();
		audio.play('boing');
		beaver.visible = true;
		beaver.rotation.set(0, 0, 0);
		beaver.position.copy(TABLE);
		await tween(360, (t) => {
			beaver.scale.setScalar(mix(0.4, 0.75, t));
			beaver.position.y = TABLE_Y + mix(-0.1, 0.42, t);
		}, outBack);
		shock(everyone, 1.6);
		audio.play('gasp');
		lookAll(B.head);
		await wait(1100);
		say('Beaver', '…tree.');
		await tween(400, (t) => (B.head.rotation.y = 0.85 * t));
		lookAll(tree);
		camTo({ pos: [0.6, 2.2, 5.6], at: [2.5, 1.7, -1.2], fov: 46 }, 700);
		await wait(1100);
		say('Teresa', 'Oh no.');
		shock(everyone, 5.5);
		await wait(900);
		say();

		// wrong way first: laps of the room, springboarding off people
		audio.play('scream');
		lookAll(B.head);
		B.head.rotation.y = 0;
		tossBox(L, -2.2, 4.1);
		chase(beaver, 50);
		beaver.scale.setScalar(0.9);
		await leap(beaver, V(-1.7, 0, 1.5), 600);
		await run(beaver, [[-1.7, 0, 1.5], [-3.7, 0, 1.3], [-4.3, 0, -0.5], [-3.7, 0, -1.4], [-2.95, 0, -0.75]], 1700, [
			{ at: 0.35, fn: () => knock(loose.chair, 'z', 1.45, 'thud', [-0.2, 0.1]) },
			{ at: 0.7, fn: () => {
				knock(loose.pile[2], 'x', 2.2, 'thud', [0.5, 0.9]);
				knock(loose.pile[1], 'z', -1.57, 'crash', [0.7, 0.3]);
				knock(loose.lamp, 'x', 1.35, 'crash');
			} }
		]);
		for (const p of [people.allison, people.ingrid, people.haluk, people.teresa]) {
			const y = (p.userData.top + 0.72) * p.userData.spec.height;
			await leap(beaver, V(p.position.x, y, p.position.z), 430, 0.55);
			audio.play('boing');
			mood(p, 'wow', 3);
			if (p === people.allison) say('Allison', 'It’s on my HEAD!');
			tween(300, (t) => (p.scale.y = p.userData.spec.height * (1 - Math.sin(t * Math.PI) * 0.28)), linear);
			if (p === people.teresa) bowlOver(p, 1);
			if (p === people.ingrid) say();
		}
		// boot the other presents out of the way (and out of shot)
		const others = Object.values(gifts).filter((g) => g !== cur && !g.opened).map((g) => g.layers[0].root);
		const slideGift = (r, x, z) => {
			const p0 = r.position.clone();
			return tween(500, (t) => r.position.set(mix(p0.x, x, t), Math.sin(t * Math.PI) * 0.4, mix(p0.z, z, t)), linear).then(() => audio.play('thud'));
		};
		others.forEach((r, i) => slideGift(r, 5.9, 0.9 + i * 1.05));
		await leap(beaver, V(3.3, 0, -0.9), 500, 0.6);
		await run(beaver, [[3.3, 0, -0.9], [2.85, 0, -2.3], [4.0, 0, -3.5], [5.3, 0, -2.5], [4.2, 0, -1.2]], 1100, [
			{ at: 0.55, fn: () => knock(loose.pictures[1], 'z', -0.5, 'bonk') }
		]);

		// lunch
		beaver.position.set(3.35, 0, -1.55);
		beaver.rotation.y = 2.5;
		camTo({ pos: [4.0, 1.7, 2.6], at: [3.9, 1.15, -2.0], fov: 46 }, 500);
		await wait(350);
		for (let i = 0; i < 9; i++) {
			audio.play('chomp');
			shake(0.09);
			burst(V(3.8, 0.35, -1.9), 9, 2.6, ['#e0bb88', '#c99b66', '#2a6a45'], { s: 0.045, life: 0.9 });
			B.head.rotation.x = 0.35;
			tree.rotation.z = Math.sin(i * 2.4) * 0.03;
			await wait(75);
			B.head.rotation.x = -0.15;
			await wait(75);
		}
		B.head.rotation.x = 0;
		await wait(350);
		audio.play('creak');
		say('Stephen', 'TIMBERRRR!');
		shock(everyone, 3.4);
		camTo({ pos: [4.4, 2.7, 5.4], at: [3.3, 1.5, -1.6], fov: 62 }, 600);
		await tween(1700, (t) => (tree.rotation.z = -0.86 * t ** 3), linear);
		audio.play('crash');
		audio.play('piano');
		audio.play('scream');
		shake(0.75);
		burst(V(6.2, 2.0, -2.2), 70, 3.4, ['#2a6a45', '#cf2b35', '#e0b04a', '#e8e2d6'], { s: 0.055, life: 1.8 });
		everyone.forEach((p, i) => tween(520, (t) => (p.userData.air = Math.sin(t * Math.PI) * (0.45 + (i % 3) * 0.12)), linear));
		tween(500, (t) => (tree.rotation.z = -0.86 + Math.sin(t * Math.PI) * 0.13), linear);
		await wait(1700);
		say('Beaver', '*happy tail slap*');
		camTo({ pos: [3.9, 1.5, 2.2], at: [3.8, 0.95, -1.5], fov: 44 }, 500);
		beaver.rotation.y = -0.3;
		for (let i = 0; i < 4; i++) {
			audio.play('thud');
			shake(0.05);
			await tween(240, (t) => (beaver.position.y = Math.sin(t * Math.PI) * 0.22), linear);
		}
		await wait(300);

		// a very quick repair
		say('Stephen', 'It’s fine. It’s fine!');
		camTo({ pos: [3.4, 2.7, 5.6], at: [2.6, 1.5, -1.4], fov: 56 }, 600);
		await wait(500);
		audio.play('whoosh');
		await tween(700, (t) => (tree.rotation.z = mix(-0.86, 0.1, t)), outBack);
		others.forEach((r) => slideGift(r, SPOTS[r.userData.gift][0], SPOTS[r.userData.gift][1]));
		const tape = add(tree, geo.tube(0.2, 0.22, 0.24), '#b9bfc8', 0, 0.22, 0);
		tape.scale.setScalar(1.05);
		audio.play('jingle');
		cheer(everyone, 1.8);
		await wait(1200);
		say();
		goHome(600);
		await camTo('table', 700);
	}

	async function nested() {
		const L = layer;
		await jiggle(L.root, 450);
		await flaps(L);
		if (layerN < 2) {
			const next = cur.layers[layerN + 1];
			next.root.visible = true;
			next.root.scale.setScalar(0.9);
			next.root.position.copy(TABLE);
			lookAll(next.root);
			audio.play('boing');
			await tween(450, (t) => (next.root.position.y = TABLE_Y + 1.25 * t), outBack);
			shock(everyone, 1.3);
			say(layerN ? 'Haluk' : 'Ingrid', layerN ? 'ANOTHER one?!' : 'It’s… another present?');
			audio.play('gasp');
			await tossBox(L, layerN ? 2.3 : -2.3, 4.0, 750);
			await tween(300, (t) => {
				next.root.position.y = TABLE_Y + 1.25 * (1 - outBounce(t));
				next.root.scale.setScalar(mix(0.9, layerN ? 1.35 : 1.1, t));
			}, linear);
			audio.play('thud');
			await wait(500);
			say();
			layer = next;
			layerN++;
			set({ phase: 'rip', hint: layerN > 1 ? 'One more…' : 'Rip that one open too' });
			await new Promise((r) => (resumeNested = r));
			set({ phase: 'scene', hint: '' });
			return nested();
		}
		return iceCream();
	}
	let resumeNested = null;

	async function iceCream() {
		const top = V(0, TABLE_Y + 0.5, 2.2);
		leaveEyes();
		camTo('close', 700);
		await wait(700);
		say('Everyone', '…');
		await wait(900);
		const v = () => V(rand(-3.6, 3.6), rand(4.6, 7.4), rand(-5.2, 1.6));
		audio.play('pop');
		shootCone(top, V(0.5, 3.4, 1.0));
		await wait(900);
		say('Haluk', 'One ice cream?');
		await wait(1100);
		audio.play('rumble');
		say();
		mood(people.haluk, 'wow', 6);
		const box = layer.root;
		await tween(1400, (t) => {
			shake(0.05 + t * 0.3);
			box.position.x = Math.sin(now * 60) * 0.05 * t;
			box.scale.setScalar(1.35 * (1 + 0.25 * t));
		}, linear);
		shock(everyone, 6);
		audio.play('scream');
		audio.play('crash');
		camTo('room', 450);
		shake(0.6);
		say('Everyone', 'ICE CREAAAAAM!');
		let hit = 0;
		const order = [people.stephen, people.brian, people.teresa, people.allison];
		for (let i = 0; i < 64; i++) {
			for (let k = 0; k < 2; k++) shootCone(top, v());
			if (i % 2 === 0) audio.play('splat');
			shake(0.22);
			box.position.y = TABLE_Y + Math.abs(Math.sin(i)) * 0.12;
			// direct hits
			if (i % 12 === 9 && order[hit]) coneHat(order[hit++]);
			if (i === 26) bowlOver(people.brian, -1, 1500);
			if (i === 40) knock(loose.lamp, 'x', 1.35, 'crash');
			if (i === 46) knock(loose.pictures[0], 'z', 0.42, 'bonk');
			if (i === 52) knock(loose.pile[2], 'x', 2.2, 'thud', [0.5, 0.9]);
			await wait(58);
		}
		// recoil: the empty box rockets off
		audio.play('whoosh');
		tossBox(layer, 1.6, 4.3, 800);
		await wait(900);
		say();
		// one perfect catch each
		for (const p of [people.ingrid, people.haluk]) {
			const c = makeCone();
			const arm = p.userData.arms[1];
			arm.add(c);
			p.userData.pose = 'hold';
			c.scale.setScalar(1.35);
			p.userData.cone = c;
			tween(500, (t) => c.position.set(0, mix(-3.5, -0.64, t), 0.02), outBounce).then(() => audio.play('pop'));
			await wait(260);
		}
		camTo({ pos: [-0.45, 2.1, 4.4], at: [-0.45, 1.5, 0], fov: 38 }, 700);
		mood(people.ingrid, 'smile');
		mood(people.haluk, 'smile');
		await wait(900);
		say('Ingrid & Haluk', 'Mmm, chocolate.');
		await wait(1900);
		say();
		await camTo('table', 700);
	}
	function coneHat(p) {
		const c = makeCone();
		const head = p.userData.head;
		const y = p.userData.spec.head.h * 0.5 + (/curl/i.test(p.userData.spec.hairStyle) ? 0.46 : p.userData.spec.hairStyle === 'bob' ? 0.45 : 0.37);
		c.rotation.z = Math.PI + rand(-0.25, 0.25);
		c.scale.setScalar(1.5);
		head.add(c);
		tween(330, (t) => (c.position.y = mix(3.5, y, t)), linear).then(() => {
			audio.play('splat');
			audio.play('bonk');
			mood(p, 'wow', 2.5);
			tween(260, (t) => (p.scale.y = p.userData.spec.height * (1 - Math.sin(t * Math.PI) * 0.2)), linear);
		});
	}

	// ---- the fourth present lives in its own file ----
	const nordic = createNordic({
		kit, scene, audio, people, everyone, loose, TABLE, TABLE_Y, tween, wait, camTo, chase, shake, say, shock, cheer, lookAll,
		bowlOver, knock, puff, goHome, jiggle, flaps, tossBox
	});
	// ---- wrapping-paper basketball ----
	const START = V(0, 1.45, 3.75);
	const RIM = 1.12;
	const G = 9.8;
	let balls = [];
	let ball = null;
	let aim = null;
	let sway = 0;
	let swing = 0; // how far Stephen is swinging the bag
	let streak = 0;
	let level = 0; // goes up with every basket: he starts moving, then moves faster
	let help = 0; // goes up with every miss: he opens the bag wider and runs for the ball
	let mouth = 1;
	let landing = null;
	// the aiming arc: a round ribbon whose points get moved along the throw
	const STEPS = 48;
	const SIDES = 8;
	const arc = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, SIDES, STEPS, true), new THREE.MeshBasicMaterial({ color: '#ffd36b', side: THREE.DoubleSide }));
	arc.visible = false;
	arc.frustumCulled = false;
	const across = V(0, 0, 0);
	const over = V(0, 0, 0);
	const along = V(0, 0, 0);
	function drawArc(p, v, t) {
		const a = arc.geometry.attributes.position;
		across.set(-v.z, 0, v.x).normalize();
		for (let i = 0; i <= STEPS; i++) {
			const q = (t * i) / STEPS;
			along.set(v.x, v.y - G * q, v.z).normalize();
			over.crossVectors(across, along);
			const r = 0.008 + 0.024 * (i / STEPS); // widens with distance so it looks even
			for (let k = 0; k <= SIDES; k++) {
				const c = Math.cos((k / SIDES) * Math.PI * 2) * r;
				const s = Math.sin((k / SIDES) * Math.PI * 2) * r;
				a.setXYZ(i * (SIDES + 1) + k, p.x + v.x * q + across.x * c + over.x * s, p.y + v.y * q - 0.5 * G * q * q + across.y * c + over.y * s, p.z + v.z * q + across.z * c + over.z * s);
			}
		}
		a.needsUpdate = true;
	}
	const mark = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 6, 20), new THREE.MeshBasicMaterial({ color: '#ffd36b' }));
	mark.rotation.x = Math.PI / 2;
	mark.visible = false;
	scene.add(arc, mark);
	const launch = (a) => {
		const v = 4.6 + clamp(a.power, 0, 1) * 2.8;
		const el = 0.95;
		return V(v * Math.cos(el) * Math.sin(a.angle), v * Math.sin(el), -v * Math.cos(el) * Math.cos(a.angle));
	};
	/** Where the ball sits while it's pulled back. It's thrown from here, so the arc starts here too. */
	const pulled = (a) => V(-Math.sin(a.angle) * a.power * 0.2, START.y - a.power * 0.05, START.z + a.power * 0.15);
	/** When and where a throw comes down to the height of the bag. */
	const lands = (p, v) => {
		const t = (v.y + Math.sqrt(Math.max(0, v.y * v.y + 2 * G * (p.y - RIM)))) / G;
		return { t, x: p.x + v.x * t, z: p.z + v.z * t };
	};
	let quipId = 0;
	function quip(text) {
		const id = ++quipId;
		say('Stephen', text);
		wait(1900).then(() => id === quipId && state.caption?.who === 'Stephen' && say());
	}
	async function basketball() {
		set({ phase: 'busy', card: null });
		audio.play('whoosh');
		const S = people.stephen;
		const who = players();
		for (const p of [people.ingrid, people.haluk]) p.userData.pose = null;
		const ready = enterEyes(who, 'shoot', 1100);
		moveTo(people.brian, -3.0, -0.7);
		moveTo(people.allison, -2.1, -0.6);
		moveTo(people.teresa, 1.9, -0.7);
		for (const p of [people.ingrid, people.haluk]) if (!who.includes(p)) moveTo(p, 2.8, -0.9);
		// the paper on the floor scrunches itself up
		cur.scraps.forEach((m, i) => {
			const p0 = m.position.clone();
			const d = debris.find((q) => q.m === m);
			if (d) d.rest = true;
			tween(500 + i * 8, (t) => {
				m.position.lerpVectors(p0, START, t);
				m.position.y += Math.sin(t * Math.PI) * 0.6;
				m.scale.setScalar(1 - 0.9 * t);
				m.rotation.z += 0.2;
			}).then(() => m.removeFromParent());
		});
		await Promise.all([ready, moveTo(S, 0, -0.9, 900)]);
		S.userData.pose = 'bag';
		bag.visible = true;
		audio.play('rip');
		set({ shotsLeft: who.length > 1 ? 4 : 3 });
		nextBall();
	}
	let shooter = null;
	/** A new player steps up: Stephen starts over, standing still. */
	async function newTurn(p) {
		streak = level = help = sway = 0;
		landing = null;
		if (shooter) {
			lowerHands();
			await wait(350);
		}
		shooter = p;
		p.userData.cheer = p.userData.panic = 0; // hands down from the last celebration
		wear([p]);
		eyes = true;
		say();
		audio.play('jingle');
		set({ turn: `${p.userData.spec.name}’s turn!` });
		await wait(1300);
		set({ turn: '' });
		quip('Right in here!');
	}
	async function nextBall() {
		// joint presents: two shots for Ingrid, then two for Haluk
		const who = players();
		const p = who.length > 1 && state.shotsLeft <= 2 ? who[1] : who[0];
		if (p !== shooter) await newTurn(p);
		ball = { m: crumple(cur.layers[state.shotsLeft % cur.layers.length].map, state.shotsLeft + 1), v: null, live: true, spin: V(rand(-6, 6), rand(-6, 6), 0) };
		ball.m.position.copy(START);
		scene.add(ball.m);
		balls.push(ball);
		lookAll(ball.m);
		aim = null;
		landing = null;
		const b = ball.m;
		tween(300, (t) => b.scale.setScalar(Math.max(0.01, t * 0.75)), outBack);
		set({ phase: 'shoot', hint: `${who.length > 1 ? `${shooter.userData.spec.name}’s shot: p` : 'P'}ull back, aim the arc, then let go` });
	}
	function shoot(a) {
		if (state.phase !== 'shoot' || !ball || ball.v) return;
		if (a.power < 0.08) return;
		ball.v = launch(a);
		ball.m.position.copy(pulled(a));
		landing = lands(ball.m.position, ball.v);
		ball.age = 0;
		arc.visible = false;
		aim = null;
		audio.play('whoosh');
		set({ phase: 'flying', hint: '', shotsLeft: state.shotsLeft - 1, tries: state.tries + 1 });
	}
	async function shotDone(made) {
		const S = people.stephen;
		// no point announcing a change that the next player won't see
		const more = state.shotsLeft > 0 && !(players().length > 1 && state.shotsLeft === 2);
		if (made) {
			streak++;
			level++;
			if (!more) say();
			else if (help || level === 1) quip(help ? 'Told you I’d get it!' : 'Too easy. Try it with me moving!');
			else if (level === 3) quip('Faster!');
			help = 0;
			set({ score: state.score + 1, pop: ['Swish!', 'Nothing but bag!', 'She shoots, she scores!', 'On fire!', 'Unstoppable!'][Math.min(4, streak - 1)].replace('She shoots, she scores!', 'Slam dunk!') });
			audio.play('swish');
			audio.play('cheer');
			cheer(everyone.filter((p) => p !== S), 1.3);
			confetti(V(bag.position.x, 1.4, bag.position.z), 30);
			shake(0.06);
		} else {
			streak = level = 0;
			help = Math.min(3, help + 1);
			if (more) quip(['Here, I’ll open it wider.', 'I’ll come and get it!', 'Just throw it, I’ve got you.'][help - 1]);
			set({ pop: pick(['So close!', 'Airball!', 'Off the rug!', 'Nope!']) });
			audio.play('aww');
		}
		await wait(1050);
		set({ pop: '' });
		if (state.shotsLeft > 0) return nextBall();
		await wait(200);
		endBasketball();
	}
	async function endBasketball() {
		const S = people.stephen;
		set({ phase: 'busy', hint: '' });
		S.userData.pose = null;
		audio.play('whoosh');
		const p0 = bag.position.clone();
		say();
		lowerHands();
		shooter = null;
		tween(600, (t) => bag.position.set(p0.x, p0.y + Math.sin(t * 3) * 0.8, p0.z - t * 1.5), linear).then(() => (bag.visible = false));
		for (const b of balls) tween(400, (t) => b.m.scale.setScalar(Math.max(0.001, 1 - t))).then(() => b.m.removeFromParent());
		balls = [];
		ball = null;
		for (const L of cur.layers) {
			const r = L.root;
			tween(500, (t) => r.scale.setScalar(Math.max(0.001, 1 - t))).then(() => (r.visible = false));
		}
		lookAll(null);
		await goHome(900);
		if (state.opened.length === Object.keys(gifts).length) return finale();
		toPick();
	}
	function toPick() {
		camTo('pick', 1300);
		lookAll(null);
		set({ phase: 'pick', hint: state.opened.length ? 'Pick the next present' : 'Pick a present', caption: null, card: null });
	}
	async function finale() {
		camTo({ pos: [0.35, 2.4, 6.9], at: [0.35, 1.4, -0.2], fov: 42 }, 1400);
		moveTo(sheep, -1.6, 1.3, 1);
		sheep.rotation.y = 0.35;
		beaver.position.set(1.6, 0, 1.3);
		beaver.rotation.y = -0.3;
		nordic.finale();
		audio.play('fanfare');
		audio.play('cheer');
		cheer(everyone, 9999);
		set({ phase: 'finale', hint: '' });
		while (!dead && state.phase === 'finale') {
			confetti(V(rand(-3, 3), 3.4, rand(0, 2)), 40);
			await wait(1100);
		}
	}

	// ---- input ----
	const ray = new THREE.Raycaster();
	const ptr = new THREE.Vector2(0, 0);
	const px = { x: 0, y: 0 };
	let held = false;
	function point(e) {
		const r = canvas.getBoundingClientRect();
		const x = ((e.clientX - r.left) / r.width) * 2 - 1;
		const y = 1 - ((e.clientY - r.top) / r.height) * 2;
		const d = { x: x - ptr.x, y: y - ptr.y };
		ptr.set(x, y);
		px.x = e.clientX;
		px.y = e.clientY;
		pointed = true;
		return d;
	}
	const cast = (list, deep = true) => {
		ray.setFromCamera(ptr, camera);
		return ray.intersectObjects(list, deep)[0];
	};
	const giftAt = () => cast(Object.values(gifts).filter((g) => !g.opened).map((g) => g.layers[0].root))?.object.userData.gift;
	function ripAt(d) {
		if (state.phase !== 'rip' || !layer) return;
		if (!layer.bowGone) {
			if (cast([layer.root])) pullBow();
			return;
		}
		const hit = cast(layer.patches, false);
		if (!hit) return;
		ripPatch(hit.object, V(clamp(d.x * 22, -3, 3), clamp(d.y * 14, -1, 2.5), 0));
		afterRip();
	}
	function ripAny() {
		if (state.phase !== 'rip') return;
		if (!layer.bowGone) return pullBow();
		if (layer.patches.length) {
			ripPatch(pick(layer.patches));
			afterRip();
		}
	}
	function clickBox() {
		if (state.phase !== 'box') return;
		if (resumeNested) {
			const r = resumeNested;
			resumeNested = null;
			r();
		} else openBox();
	}
	function onDown(e) {
		audio.unlock();
		point(e);
		held = true;
		canvas.setPointerCapture?.(e.pointerId);
		if (state.phase === 'pick') {
			const id = giftAt();
			if (id) choose(id);
		} else if (state.phase === 'rip') ripAt({ x: 0, y: 0 });
		else if (state.phase === 'box' && cast([layer.root])) clickBox();
		else if (state.phase === 'shoot') aim = { x0: px.x, y0: px.y, power: 0, angle: 0 };
	}
	function onMove(e) {
		const d = point(e);
		if (state.phase === 'pick') {
			hover = giftAt() || null;
			canvas.style.cursor = hover ? 'pointer' : '';
		} else if (state.phase === 'rip') {
			canvas.style.cursor = 'grab';
			if (held) ripAt(d);
		} else if (state.phase === 'box') canvas.style.cursor = cast([layer.root]) ? 'pointer' : '';
		else if (state.phase === 'shoot') {
			canvas.style.cursor = 'grab';
			if (held && aim) {
				const h = canvas.clientHeight;
				aim.power = clamp((px.y - aim.y0) / (h * 0.32), 0, 1);
				aim.angle = clamp((-(px.x - aim.x0) / h) * 1.3, -0.7, 0.7);
			}
		} else canvas.style.cursor = '';
	}
	function onUp() {
		held = false;
		if (state.phase === 'shoot' && aim) {
			const a = aim;
			aim = null;
			arc.visible = false;
			shoot(a);
		}
	}
	const keyAim = { power: 0.45, angle: 0 };
	function onKey(e) {
		if (e.target.closest?.('button, a, dialog')) return;
		const act = e.key === ' ' || e.key === 'Enter';
		if (act && ['rip', 'box', 'shoot'].includes(state.phase)) {
			e.preventDefault();
			if (state.phase === 'rip') ripAny();
			else if (state.phase === 'box') clickBox();
			else shoot({ ...keyAim });
		} else if (state.phase === 'shoot' && e.key.startsWith('Arrow')) {
			e.preventDefault();
			keyAim.angle = clamp(keyAim.angle + (e.key === 'ArrowRight' ? 0.03 : e.key === 'ArrowLeft' ? -0.03 : 0), -0.7, 0.7);
			keyAim.power = clamp(keyAim.power + (e.key === 'ArrowUp' ? 0.03 : e.key === 'ArrowDown' ? -0.03 : 0), 0.1, 1);
			aim = keyAim;
		}
	}
	canvas.addEventListener('pointerdown', onDown);
	canvas.addEventListener('pointermove', onMove);
	canvas.addEventListener('pointerup', onUp);
	canvas.addEventListener('pointercancel', onUp);
	window.addEventListener('keydown', onKey);

	// ---- frame ----
	function resize() {
		const { clientWidth: w, clientHeight: h } = canvas;
		if (!w || !h) return;
		renderer.setSize(w, h, false);
		camera.aspect = w / h;
	}
	const ro = new ResizeObserver(resize);
	ro.observe(canvas);
	resize();

	const qa = new THREE.Quaternion();
	const headPos = V(0, 0, 0);
	const target = V(0, 0, 0);
	const drift = new THREE.Vector2();
	function updatePeople(t, dt) {
		const k = 1 - Math.exp(-dt * 11);
		for (const p of everyone) {
			const u = p.userData;
			const i = u.i;
			if (u.moodUntil && now > u.moodUntil) mood(p, 'smile');
			if (u.mood === 'smile' && now > u.blinkAt) {
				u.setMood('blink');
				if (now > u.blinkAt + 0.12) {
					u.setMood('smile');
					u.blinkAt = now + rand(2, 6);
				}
			}
			const cheering = now < u.cheer;
			const panic = now < u.panic;
			const b = Math.sin(t * 2.4 + i * 1.3);
			const hop = u.down ? 0 : cheering ? Math.abs(Math.sin(t * 8 + i)) * 0.16 : panic ? Math.abs(Math.sin(t * 17 + i)) * 0.05 : 0;
			p.position.y = u.air + hop;
			u.body.scale.y = 1 + b * 0.012;
			let a0 = u.armRest[0] + b * 0.03;
			let a1 = u.armRest[1] - b * 0.03;
			let rx = 0;
			if (panic || u.down) {
				a0 = -2.5 + Math.sin(t * 26 + i) * 0.4;
				a1 = 2.5 + Math.cos(t * 24 + i) * 0.4;
			} else if (cheering) {
				a0 = -2.6 + Math.sin(t * 11 + i) * 0.22;
				a1 = 2.6 + Math.sin(t * 12 + i) * 0.22;
			}
			if (u.pose === 'bag') [a0, a1, rx] = [-0.12, 0.12, -1.25];
			if (u.pose === 'knit') [a0, a1, rx] = [0.35 + Math.sin(t * 40) * 0.25, -0.35 + Math.cos(t * 37) * 0.25, -1.2 + Math.sin(t * 45) * 0.2];
			u.arms[0].rotation.z += (a0 - u.arms[0].rotation.z) * k;
			u.arms[1].rotation.z += ((u.pose === 'hold' ? 0.25 : a1) - u.arms[1].rotation.z) * k;
			u.arms[0].rotation.x += (rx - u.arms[0].rotation.x) * k;
			u.arms[1].rotation.x += ((u.pose === 'hold' ? -1.9 : rx) - u.arms[1].rotation.x) * k;
			// whatever else happens, the ice cream stays the right way up
			if (u.cone) u.cone.quaternion.copy(u.arms[1].quaternion).invert();
			// heads follow whatever is going on
			let yaw = Math.sin(t * 0.7 + i * 1.7) * 0.14;
			let tilt = 0;
			if (u.look) {
				u.look.getWorldPosition(target);
				u.head.getWorldPosition(headPos);
				target.sub(headPos);
				yaw = clamp(Math.atan2(target.x, target.z), -1.1, 1.1);
				tilt = clamp(-Math.atan2(target.y, Math.hypot(target.x, target.z)), -0.5, 0.45);
			}
			u.head.rotation.y += (yaw - u.head.rotation.y) * k;
			u.head.rotation.x += (tilt - u.head.rotation.x) * k;
			u.head.rotation.z = Math.sin(t * 1.3 + i * 2) * 0.05 + (panic ? Math.sin(t * 30 + i) * 0.07 : 0);
		}
	}
	const overTable = (p) => Math.abs(p.x) < 1.05 && Math.abs(p.z - 2.2) < 0.75;
	/** Height of whatever is underneath: the table, the couch under the window, or the floor. */
	const ground = (p) => (overTable(p) ? TABLE_Y : Math.abs(p.x - 0.1) < 1.6 && p.z < -2.95 ? 0.72 : 0);
	function updateDebris(dt) {
		for (const d of debris) {
			if (d.rest) continue;
			d.v.y -= 7 * dt;
			d.v.multiplyScalar(Math.exp(-dt * 1.3));
			d.m.position.addScaledVector(d.v, dt);
			d.m.rotation.x += d.w.x * dt;
			d.m.rotation.y += d.w.y * dt;
			d.m.rotation.z += d.w.z * dt;
			const floor = ground(d.m.position) + 0.02;
			if (d.m.position.y < floor && d.v.y < 0) {
				d.m.position.y = floor + Math.random() * 0.02;
				d.rest = true;
				const q0 = d.m.quaternion.clone();
				const q1 = new THREE.Quaternion().setFromUnitVectors(d.m.userData.normal, up).premultiply(qa.setFromAxisAngle(up, rand(0, 6)).clone());
				tween(160, (t) => d.m.quaternion.slerpQuaternions(q0, q1, t));
			}
		}
	}
	function updateParts(dt) {
		for (let i = 0; i < POOL; i++) {
			const q = parts[i];
			if (q.life <= 0) {
				if (q.s) {
					q.s = 0;
					lumps.setMatrixAt(i, M.makeScale(0, 0, 0));
				}
				continue;
			}
			q.life -= dt;
			if (q.home) {
				target.copy(q.home.position);
				target.y += 1.15;
				target.z += 0.45;
				target.sub(q.p);
				const d = target.length();
				target.normalize();
				q.v.addScaledVector(target, dt * 26);
				q.v.addScaledVector(tmp.crossVectors(up, target), dt * 13);
				q.v.multiplyScalar(Math.exp(-dt * 3));
				if (d < 0.25) q.life = 0;
			} else {
				q.v.y -= q.g * dt;
				q.v.multiplyScalar(Math.exp(-dt * q.drag));
			}
			q.p.addScaledVector(q.v, dt);
			if (q.p.y < 0.03) {
				q.p.y = 0.03;
				q.v.multiplyScalar(0.3);
				q.v.y = Math.abs(q.v.y);
			}
			const s = q.s * Math.min(1, Math.max(0, q.life) * (q.home ? 0.7 : 4));
			Q.setFromEuler(E.set(q.life * 5 + i, q.life * 4, i));
			lumps.setMatrixAt(i, M.compose(q.p, Q, tmp.setScalar(Math.max(0, s))));
		}
		lumps.instanceMatrix.needsUpdate = true;
	}
	function updateCones(dt) {
		if (!conePhys.length) return;
		conePhys.forEach((c, i) => {
			if (!c.rest) {
				c.v.y -= G * dt;
				c.p.addScaledVector(c.v, dt);
				c.r.addScaledVector(c.w, dt);
				c.p.x = clamp(c.p.x, -6.6, 6.6);
				c.p.z = clamp(c.p.z, -3.9, 5.4);
				if (c.p.y > 4.3) {
					c.p.y = 4.3;
					c.v.y *= -0.4;
				}
				const floor = ground(c.p) + 0.08;
				if (c.p.y < floor) {
					c.p.y = floor;
					if (Math.abs(c.v.y) < 1.4) {
						c.rest = true;
						c.r.set(1.35, 0, c.r.z);
					} else {
						c.v.y *= -0.35;
						c.v.x *= 0.5;
						c.v.z *= 0.5;
						c.w.multiplyScalar(0.4);
					}
				}
			}
			cones.setMatrixAt(i, M.compose(c.p, Q.setFromEuler(E.set(c.r.x, c.r.y, c.r.z)), tmp.setScalar(1.15)));
		});
		cones.instanceMatrix.needsUpdate = true;
	}
	function updateBalls(t, dt) {
		const S = people.stephen;
		if (S.userData.pose === 'bag') {
			const n = Math.min(4, level);
			sway += dt * [0, 0.9, 1.3, 1.7, 2.1][n];
			swing += ([0, 0.5, 0.75, 0.95, 1.1][n] - swing) * Math.min(1, dt * 1.5);
			if (state.phase === 'shoot' || state.phase === 'flying') {
				const chasing = help && landing && ball?.live;
				const gx = chasing ? clamp(landing.x, -1.5, 1.5) : Math.sin(sway) * swing;
				const gz = chasing ? clamp(landing.z - 0.78, -1.9, 0.1) : -0.9;
				const max = (chasing ? [0, 0.35, 0.8, 1.5][help] : 3) * dt;
				S.position.x += clamp(gx - S.position.x, -max, max);
				S.position.z += clamp(gz - S.position.z, -max, max);
			}
			mouth += (1 + help * 0.2 - mouth) * Math.min(1, dt * 6);
			bag.scale.set(mouth, 1, mouth);
			bag.position.set(S.position.x, RIM, S.position.z + 0.78);
		}
		if (aim && state.phase === 'shoot') {
			const v = launch(aim);
			const from = pulled(aim);
			const end = lands(from, v);
			arc.visible = mark.visible = aim.power >= 0.08;
			drawArc(from, v, end.t);
			mark.position.set(end.x, RIM, end.z);
			if (ball && !ball.v) ball.m.position.copy(from);
		} else arc.visible = mark.visible = false;
		for (const b of balls) {
			if (!b.v || b.stop) continue;
			b.age += dt;
			const p = b.m.position;
			const py = p.y;
			p.addScaledVector(b.v, dt);
			p.y -= 0.5 * G * dt * dt;
			b.v.y -= G * dt;
			b.m.rotation.x += b.spin.x * dt;
			b.m.rotation.y += b.spin.y * dt;
			if (b.live) {
				const dx = p.x - bag.position.x;
				const dz = p.z - bag.position.z;
				const flat = Math.hypot(dx, dz);
				if (py >= bag.position.y && p.y < bag.position.y && b.v.y < 0 && flat < 0.45 * mouth) {
					b.live = false;
					b.stop = true;
					tween(200, (q) => b.m.scale.setScalar(Math.max(0.001, 0.75 * (1 - q))));
					tween(250, (q) => bagMesh.scale.set(1 + Math.sin(q * Math.PI) * 0.15, 1 + Math.sin(q * Math.PI) * 0.12, 1 + Math.sin(q * Math.PI) * 0.15), linear);
					shotDone(true);
					continue;
				}
				if (p.y < bag.position.y && p.y > 0.35 && flat < 0.5 * mouth) {
					b.v.x = dx * 3;
					b.v.z = Math.abs(b.v.z) * 0.35;
				}
				S.userData.head.getWorldPosition(headPos);
				if (!b.bonked && headPos.distanceTo(p) < 0.45) {
					b.bonked = true;
					b.v.set(rand(-1, 1), 2.4, 1.9);
					audio.play('bonk');
					mood(S, 'wow', 1);
					shake(0.06);
				}
			}
			const floor = ground(p) + 0.16;
			if (p.y < floor && b.v.y < 0) {
				p.y = floor;
				b.v.y *= -0.42;
				b.v.x *= 0.7;
				b.v.z *= 0.7;
				b.spin.multiplyScalar(0.6);
				if (b.live) audio.play('thud');
				if (Math.abs(b.v.y) < 0.5) b.stop = true;
				if (b.live && p.z < 3.2) {
					b.live = false;
					shotDone(false);
				}
			}
			p.x = clamp(p.x, -6.7, 6.7);
			const wall = Math.abs(p.x - 0.1) < 1.6 && p.y < 1.4 ? -3.4 : -3.9;
			if (p.z < wall) {
				p.z = wall;
				b.v.z *= -0.4;
			}
			if (b.live && b.age > 3.5) {
				b.live = false;
				shotDone(false);
			}
		}
	}

	let last = performance.now();
	let slow = 0;
	let frames = 0;
	renderer.setAnimationLoop(() => {
		const ms = performance.now() - last;
		last += ms;
		// trade sharpness for smoothness on slower laptops
		if (ms < 200 && document.visibilityState === 'visible') {
			frames++;
			if (ms > 22) slow++;
			if (frames === 90) {
				if (slow > 45 && ratio > 1) {
					ratio = Math.max(1, ratio - 0.25);
					renderer.setPixelRatio(ratio);
					resize();
				}
				frames = slow = 0;
			}
		}
		let left = Math.min(0.05, ms / 1000) * speed;
		while (left > 0) {
			const dt = Math.min(0.05, left);
			left -= dt;
			now += dt;
			const run = jobs;
			jobs = [];
			for (const j of run) {
				const t = Math.min(1, (now - j.t0) / j.d);
				j.fn(t >= 1 ? j.ease(1) : j.ease(t));
				if (t >= 1) j.done();
				else jobs.push(j);
			}
			updateDebris(dt);
			updateParts(dt);
			updateCones(dt);
			updateBalls(now, dt);
			updatePeople(now, dt);
		}
		const dt = Math.min(0.05, ms / 1000);
		for (const g of Object.values(gifts)) {
			if (g.opened || g === cur) continue;
			const r = g.layers[0].root;
			const want = hover === g.id && state.phase === 'pick' ? 1.1 + Math.sin(now * 9) * 0.02 : 1;
			r.scale.setScalar(r.scale.x + (want - r.scale.x) * 0.2);
		}
		if (sheep.userData.free) sheep.userData.head.rotation.z = Math.sin(now * 1.8) * 0.12;
		if (state.phase !== 'scene') beaver.userData.head.rotation.y = Math.sin(now * 1.5) * 0.25;

		if (cam.follow) {
			const f = cam.follow;
			const k = 1 - Math.exp(-dt * 6);
			target.copy(f.o.position);
			target.x *= 0.75;
			target.y = 0.95 + target.y * 0.35;
			cam.at.lerp(target, k);
			cam.pos.lerp(f.pos, k * 0.6);
			cam.fov += (f.fov - cam.fov) * k * 0.6;
		}
		drift.lerp(ptr, 0.04);
		const still = state.phase === 'rip' || state.phase === 'shoot' || calm ? 0.05 : 0.22;
		camera.position.copy(cam.pos);
		camera.position.x += drift.x * still;
		camera.position.y += drift.y * still * 0.5;
		if (state.phase === 'title' && !calm) camera.position.x += Math.sin(now * 0.25) * 0.5;
		const sh = cam.shake;
		camera.position.x += Math.sin(now * 71) * sh * 0.32;
		camera.position.y += Math.sin(now * 83 + 1) * sh * 0.32;
		camera.lookAt(cam.at);
		camera.rotation.z += Math.sin(now * 59) * sh * 0.09;
		cam.shake *= Math.exp(-dt * 4.2);
		const half = Math.tan((cam.fov * Math.PI) / 360) * Math.max(1, 1.6 / camera.aspect);
		camera.fov = (Math.atan(half) * 360) / Math.PI;
		camera.updateProjectionMatrix();
		camera.updateMatrixWorld();
		updateHands(dt);
		renderer.render(scene, camera);
	});

	set({});
	return {
		start() {
			audio.unlock();
			audio.play('jingle');
			cheer(everyone, 1.6);
			toPick();
		},
		choose,
		hover: (id) => (hover = id),
		closeCard() {
			if (state.phase === 'card') basketball();
		},
		setMuted: (m) => audio.setMuted(m),
		setCalm: (c) => (calm = c),
		dispose() {
			dead = true;
			jobs = [];
			renderer.setAnimationLoop(null);
			ro.disconnect();
			window.removeEventListener('keydown', onKey);
			audio.dispose();
			renderer.dispose();
		},
		debug: { state, ripAny, clickBox, shoot, people, cam, sheep, beaver, renderer, bag, START, setSpeed: (s) => (speed = s) }
	};
}
