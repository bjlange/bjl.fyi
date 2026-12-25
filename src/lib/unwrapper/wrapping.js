// Gift paper that really tears (jagged patches), over a cardboard box that really opens.
import * as THREE from 'three';
import { canvasTexture, rng } from './kit.js';
import { paper } from './props.js';

function buildCarton(kit, [w, h, d]) {
	const { add, geo, mat } = kit;
	const g = new THREE.Group();
	const card = mat('#c99b66');
	const inside = mat('#a97c4c');
	const T = 0.022;
	add(g, geo.box(w, T, d), inside, 0, T / 2, 0);
	for (const k of [-1, 1]) {
		add(g, geo.box(w, h, T), card, 0, h / 2, k * (d / 2 - T / 2));
		add(g, geo.box(T, h, d), card, k * (w / 2 - T / 2), h / 2, 0);
	}
	const flaps = [];
	const flap = (x, z, fw, fd, cx, cz, axis, dir) => {
		const p = new THREE.Group();
		p.position.set(x, h + (axis === 'z' ? 0.004 : 0.014), z);
		add(p, geo.box(fw, 0.014, fd), card, cx, 0, cz);
		g.add(p);
		flaps.push((v) => (p.rotation[axis] = dir * v * 2.25));
	};
	flap(-w / 2, 0, w / 2, d, w / 4, 0, 'z', 1);
	flap(w / 2, 0, w / 2, d, -w / 4, 0, 'z', -1);
	flap(0, d / 2, w, d / 2, 0, -d / 4, 'x', 1);
	flap(0, -d / 2, w, d / 2, 0, d / 4, 'x', -1);
	const tape = add(g, geo.box(w + 0.012, 0.012, d * 0.1), '#e2c89a', 0, h + 0.026, 0);
	for (const k of [-1, 1]) add(tape, geo.box(0.01, h * 0.22, d * 0.1), '#e2c89a', k * (w / 2 + 0.004), -h * 0.11, 0);
	g.userData = {
		tape,
		open(v) {
			tape.visible = v <= 0;
			flaps.forEach((f, i) => f(Math.min(1, Math.max(0, i < 2 ? v * 1.5 - 0.5 : v * 1.5))));
		}
	};
	return g;
}

export function buildWrapped(kit, { size, color, kind, ribbon, label, from, tagColor = color, cols = 3, rows = 2, seed = 1 }) {
	const { add, geo } = kit;
	const [w, h, d] = size;
	const r = rng(seed);
	const root = new THREE.Group();
	const carton = buildCarton(kit, [w - 0.02, h - 0.03, d - 0.02]);
	carton.visible = false;
	root.add(carton);

	// a solid block hides the carton's seams until the first tear
	const map = paper(color, kind);
	const front = new THREE.MeshStandardMaterial({ map, roughness: 0.55 });
	const back = new THREE.MeshStandardMaterial({ color: '#f6f1e8', roughness: 0.9, side: THREE.BackSide });
	const V = (x, y, z) => new THREE.Vector3(x, y, z);
	const faces = [
		{ o: V(-w / 2, 0, d / 2), u: V(w, 0, 0), v: V(0, h, 0), n: V(0, 0, 1), yaw: 0 },
		{ o: V(w / 2, 0, d / 2), u: V(0, 0, -d), v: V(0, h, 0), n: V(1, 0, 0), yaw: -Math.PI / 2 },
		{ o: V(w / 2, 0, -d / 2), u: V(-w, 0, 0), v: V(0, h, 0), n: V(0, 0, -1), yaw: Math.PI },
		{ o: V(-w / 2, 0, -d / 2), u: V(0, 0, d), v: V(0, h, 0), n: V(-1, 0, 0), yaw: Math.PI / 2 },
		{ o: V(-w / 2, h, d / 2), u: V(w, 0, 0), v: V(0, 0, -d), n: V(0, 1, 0), yaw: null }
	];
	const patches = [];
	faces.forEach((f, fi) => {
		const ny = fi === 4 ? cols : rows;
		const grid = [];
		for (let j = 0; j <= ny; j++)
			for (let i = 0; i <= cols; i++) {
				const jx = i > 0 && i < cols ? ((r() - 0.5) * 0.45) / cols : 0;
				const jy = j > 0 && j < ny ? ((r() - 0.5) * 0.45) / ny : 0;
				grid.push([i / cols + jx, j / ny + jy]);
			}
		const at = (i, j) => j * (cols + 1) + i;
		const edges = new Map();
		const edge = (a, b, rim) => {
			const key = a < b ? `${a}_${b}` : `${b}_${a}`;
			if (!edges.has(key)) {
				const [A, B] = a < b ? [grid[a], grid[b]] : [grid[b], grid[a]];
				const n = 4;
				const mids = [];
				for (let k = 1; k <= n; k++) {
					const t = k / (n + 1);
					const jag = rim ? 0 : (k % 2 ? 1 : -1) * (0.018 + r() * 0.03);
					mids.push([A[0] + (B[0] - A[0]) * t - (B[1] - A[1]) * jag * 3, A[1] + (B[1] - A[1]) * t + (B[0] - A[0]) * jag * 3]);
				}
				edges.set(key, mids);
			}
			const m = edges.get(key);
			return [grid[a], ...(a < b ? m : [...m].reverse())];
		};
		for (let j = 0; j < ny; j++)
			for (let i = 0; i < cols; i++) {
				const [a, b, c, e] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
				const poly = [...edge(a, b, j === 0), ...edge(b, c, i === cols - 1), ...edge(c, e, j === ny - 1), ...edge(e, a, i === 0)];
				const cu = poly.reduce((s, p) => s + p[0], 0) / poly.length;
				const cv = poly.reduce((s, p) => s + p[1], 0) / poly.length;
				const pt = (u, v) => f.o.clone().addScaledVector(f.u, u).addScaledVector(f.v, v).addScaledVector(f.n, 0.008);
				const mid = pt(cu, cv);
				const pos = [0, 0, 0];
				const uv = [];
				const lu = f.u.length() / 0.6;
				const lv = f.v.length() / 0.6;
				uv.push(cu * lu, cv * lv);
				const idx = [];
				poly.forEach(([u, v], k) => {
					const q = pt(u, v).sub(mid);
					pos.push(q.x, q.y, q.z);
					uv.push(u * lu, v * lv);
					idx.push(0, k + 1, ((k + 1) % poly.length) + 1);
				});
				const g = new THREE.BufferGeometry();
				g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
				g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
				g.setIndex(idx);
				g.computeVertexNormals();
				const m = new THREE.Mesh(g, front);
				m.position.copy(mid);
				m.castShadow = m.receiveShadow = true;
				m.userData = { face: fi, i, j, normal: f.n };
				root.add(m);
				patches.push(m);
			}
	});

	const bow = new THREE.Group();
	add(bow, geo.box(w * 0.14, h + 0.03, d + 0.035), ribbon, 0, h / 2, 0);
	add(bow, geo.box(w + 0.035, h + 0.03, d * 0.14), ribbon, 0, h / 2, 0);
	for (const k of [-1, 1]) {
		const b = add(bow, geo.ring(w * 0.15, w * 0.055), ribbon, k * w * 0.17, h + w * 0.11, 0);
		b.scale.set(1.25, 0.8, 1);
		b.rotation.z = k * 0.45;
	}
	add(bow, geo.ball(w * 0.08), ribbon, 0, h + w * 0.07, 0);
	root.add(bow);
	if (label) {
		const tex = canvasTexture(512, 256, (c) => {
			c.fillStyle = '#fff9ea';
			c.fillRect(0, 0, 512, 256);
			c.strokeStyle = tagColor;
			c.lineWidth = 14;
			c.strokeRect(14, 14, 484, 228);
			c.fillStyle = '#4a2a20';
			c.textAlign = 'center';
			c.textBaseline = 'middle';
			c.font = "44px 'Lilita One', sans-serif";
			c.fillText('To', 256, 54);
			c.font = `${label.length > 8 ? 66 : 100}px 'Lilita One', sans-serif`;
			c.fillText(label, 256, from ? 122 : 156);
			if (from) {
				c.fillStyle = tagColor;
				c.font = "40px 'Lilita One', sans-serif";
				c.fillText(`From ${from}`, 256, 200);
			}
		});
		const tag = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.68, w * 0.34), new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide }));
		tag.position.set(w * 0.08, h * 0.5, d / 2 + 0.04);
		tag.rotation.z = -0.08;
		tag.castShadow = true;
		bow.add(tag);
	}
	return {
		root,
		size,
		patches,
		bow,
		carton,
		map,
		back,
		/** Which way to turn so the most remaining paper faces the player. */
		bestYaw() {
			const n = [0, 0, 0, 0];
			for (const p of patches) if (p.userData.face < 4) n[p.userData.face]++;
			const m = Math.max(...n);
			return m ? faces[n.indexOf(m)].yaw : null;
		}
	};
}

export function crumple(map, seed) {
	const g = new THREE.IcosahedronGeometry(0.17, 2);
	const p = g.attributes.position;
	const v = new THREE.Vector3();
	for (let i = 0; i < p.count; i++) {
		v.fromBufferAttribute(p, i);
		const k = 1 + 0.17 * Math.sin(v.x * 47 + seed) * Math.sin(v.y * 53 + seed * 2) + 0.12 * Math.sin(v.z * 61 + seed * 3);
		p.setXYZ(i, v.x * k, v.y * k, v.z * k);
	}
	g.computeVertexNormals();
	const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, roughness: 0.7, flatShading: true }));
	m.castShadow = true;
	return m;
}
