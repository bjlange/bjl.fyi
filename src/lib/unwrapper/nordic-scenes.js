// The fourth present's cut scene: a reindeer delivers Nordic home goods by sleigh.
import * as THREE from 'three';
import { mix } from './kit.js';
import { buildFlagpole, buildGoods, buildReindeer, buildSleigh } from './nordic.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const linear = (t) => t;
const outBack = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;

export function createNordic(ctx) {
	const { kit, scene, audio, people, everyone, loose, TABLE, TABLE_Y, tween, wait, camTo, chase, shake, say, shock, cheer, lookAll } = ctx;
	const { bowlOver, knock, puff, goHome, jiggle, flaps, tossBox } = ctx;
	const goods = buildGoods(kit);
	// where everything ends up: [x, y, z, turn]
	const HOME = {
		rug: [0, 0, 2.2, 0],
		chair: [-3.7, 0, 3.0, 0.9],
		stoolA: [3.0, 0, 2.3, 0],
		stoolB: [3.65, 0, 2.95, 0.6],
		shelf: [-2.75, 0, -3.95, 0],
		pendant: [0, 3.45, 0.3, 0],
		vase: [-0.8, TABLE_Y, 1.9, 0],
		candles: [0.82, TABLE_Y, 2.5, 0.3],
		pot: [0.82, TABLE_Y, 1.8, 0]
	};
	for (const g of Object.values(goods)) scene.add(g);
	const reindeer = buildReindeer(kit);
	const sleigh = buildSleigh(kit);
	reindeer.visible = sleigh.visible = false;
	scene.add(reindeer, sleigh);
	let visited = false;

	/** Sends one thing spinning through the air to where it belongs. */
	function fling(name, from, { ms = 900, h = 1.6, spin = 1 } = {}) {
		const o = goods[name];
		const [x, y, z, ry] = HOME[name];
		const p0 = from.clone();
		o.visible = true;
		audio.play('whoosh');
		return tween(ms, (t) => {
			o.position.set(mix(p0.x, x, t), mix(p0.y, y, t) + Math.sin(t * Math.PI) * h, mix(p0.z, z, t));
			o.rotation.set((1 - t) * 6.283 * spin, ry + (1 - t) * 5, 0);
			o.scale.setScalar(mix(0.35, 1, Math.min(1, t * 2)));
		}, linear).then(() => {
			audio.play('thud');
			shake(0.09);
			puff(o.position, 7);
		});
	}

	function gallop(t, ph) {
		const { legs, body, flag, head } = reindeer.userData;
		legs.forEach((l, i) => (l.rotation.x = Math.sin(ph + (i > 1 ? 2.4 : 0) + (i % 2) * 0.5) * 0.85));
		body.position.y = 0.95 + Math.abs(Math.sin(ph)) * 0.12;
		body.rotation.x = Math.sin(ph) * 0.1;
		head.rotation.x = -Math.sin(ph) * 0.15;
		flag.userData.wave(t);
	}
	function stand() {
		reindeer.userData.legs.forEach((l) => (l.rotation.x = 0));
		reindeer.userData.body.rotation.x = 0;
		reindeer.userData.body.position.y = 0.95;
	}
	/** Reindeer in front, sleigh swinging along behind on the same path. */
	function drive(pts, ms, hits = []) {
		const curve = new THREE.CatmullRomCurve3(pts.map((p) => V(p[0], 0, p[1])), false, 'centripetal');
		const len = curve.getLength();
		const gap = 1.75 / len;
		const start = gap;
		const todo = [...hits];
		const dir = V(0, 0, 0);
		let step = 0;
		return tween(ms, (q) => {
			const t = mix(start, 1, q);
			curve.getPointAt(t, reindeer.position);
			curve.getTangentAt(Math.min(0.999, t), dir);
			reindeer.rotation.y = Math.atan2(dir.x, dir.z);
			curve.getPointAt(Math.max(0, t - gap), sleigh.position);
			dir.copy(reindeer.position).sub(sleigh.position);
			sleigh.rotation.y = Math.atan2(dir.x, dir.z);
			sleigh.rotation.z = Math.sin(q * 34) * 0.1;
			gallop(q * (ms / 1000), (q * len) * 2.6);
			if (Math.floor(q * len * 0.9) !== step) {
				step = Math.floor(q * len * 0.9);
				audio.play('scurry');
				audio.play('jingle');
				puff(sleigh.position, 4);
				shake(0.07);
			}
			while (todo.length && q >= todo[0].at) todo.shift().fn();
		}, linear);
	}

	async function reindeerScene(L) {
		camTo('close', 900);
		audio.play('jingle');
		await jiggle(L.root, 600);
		await flaps(L);
		const flag = buildFlagpole(kit, 0.9);
		flag.position.copy(TABLE);
		scene.add(flag);
		audio.play('pop');
		await tween(500, (t) => (flag.position.y = TABLE_Y + mix(-0.4, 0.45, t)), outBack);
		await wait(500);
		say('Ingrid', 'It’s… a flag?');
		await tween(1500, (t) => flag.userData.flag.userData.wave(t * 1.5), linear);
		say('Stephen', 'Wait for it…');
		audio.play('rumble');
		tween(1500, (t) => shake(0.03 + t * 0.2), linear);
		await wait(1300);

		say();
		reindeer.visible = sleigh.visible = true;
		visited = true;
		reindeer.position.set(-8.6, 0, -1.2);
		lookAll(reindeer);
		shock(everyone, 6);
		audio.play('scream');
		audio.play('crash');
		shake(0.4);
		chase(reindeer, 54);
		tossBox(L, 2.0, 4.4);
		tween(500, (t) => flag.scale.setScalar(Math.max(0.001, 1 - t))).then(() => flag.removeFromParent());
		const off = () => V(sleigh.position.x, 1.0, sleigh.position.z);
		await drive([[-10.6, -1.2], [-8.6, -1.2], [-5.4, -1.0], [-3.2, -0.5], [-0.6, -0.3], [1.5, -0.1], [2.1, 1.3], [1.9, 3.2], [0.2, 4.0], [-1.9, 3.7]], 4600, [
			{ at: 0.14, fn: () => {
				knock(loose.lamp, 'x', 1.35, 'crash');
				knock(loose.pile[2], 'x', 2.2, 'thud', [0.5, 0.9]);
			} },
			{ at: 0.2, fn: () => fling('shelf', off(), { h: 1.8 }) },
			{ at: 0.27, fn: () => bowlOver(people.brian, -1) },
			{ at: 0.31, fn: () => (bowlOver(people.allison, 1), fling('pendant', off(), { h: 0.3 })) },
			{ at: 0.37, fn: () => bowlOver(people.ingrid, -1) },
			{ at: 0.43, fn: () => (bowlOver(people.haluk, 1), audio.play('scream')) },
			{ at: 0.48, fn: () => bowlOver(people.stephen, -1) },
			{ at: 0.53, fn: () => (bowlOver(people.teresa, 1), fling('stoolA', off())) },
			{ at: 0.6, fn: () => fling('stoolB', off()) },
			{ at: 0.66, fn: () => fling('rug', off(), { h: 1.2, spin: 2 }) },
			{ at: 0.73, fn: () => fling('vase', off()) },
			{ at: 0.79, fn: () => fling('candles', off()) },
			{ at: 0.85, fn: () => fling('pot', off()) },
			{ at: 0.91, fn: () => fling('chair', off(), { h: 1.9 }) }
		]);
		// skids to a stop, very pleased
		audio.play('whoosh');
		const r0 = reindeer.rotation.y;
		camTo({ pos: [0.1, 1.9, 6.3], at: [-1.6, 1.25, 2.6], fov: 50 }, 600);
		await tween(500, (t) => (reindeer.rotation.y = r0 + Math.atan2(Math.sin(0.5 - r0), Math.cos(0.5 - r0)) * t));
		stand();
		await wait(700);
		say('Reindeer', 'Hyvää joulua!');
		audio.play('jingle');
		const { head, flag: f } = reindeer.userData;
		await tween(1900, (t) => {
			head.rotation.z = Math.sin(t * 12) * 0.16 * (1 - t);
			f.userData.wave(t * 2);
		}, linear);
		lookAll(null);
		say('Teresa', 'Express delivery!');
		cheer(everyone, 2);
		audio.play('cheer');
		camTo('room', 700);
		await wait(1500);
		say();
		goHome(700);
		await drive([[-0.2, 3.9], [-1.9, 3.7], [-3.4, 1.4], [-5.2, -0.6], [-7.2, -1.2], [-10.2, -1.2]], 1700);
		reindeer.visible = sleigh.visible = false;
		await camTo('table', 600);
	}

	return {
		play: reindeerScene,
		finale() {
			if (!visited) return;
			reindeer.visible = true;
			reindeer.position.set(3.05, 0, 0.3);
			reindeer.rotation.y = -0.45;
			stand();
			tween(3e6, (t) => reindeer.userData.flag.userData.wave(t * 3000), linear);
		}
	};
}
