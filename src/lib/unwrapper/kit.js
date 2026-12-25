// Shape + material factory. Every model is built through a "kit", so the same
// family can be rendered in any of the three art directions.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const STYLES = ['toy', 'poly', 'felt'];

export function rng(seed = 1) {
	let s = seed >>> 0;
	return () => {
		s = (s + 0x6d2b79f5) >>> 0;
		let t = Math.imul(s ^ (s >>> 15), 1 | s);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

export const smooth = (a, b, x) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};
export const mix = (a, b, t) => a + (b - a) * t;

export function canvasTexture(w, h, draw) {
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	draw(c.getContext('2d'), w, h);
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	return t;
}

function noiseTexture(size, seed, blur) {
	const r = rng(seed);
	const t = canvasTexture(size, size, (g) => {
		const d = g.createImageData(size, size);
		for (let i = 0; i < d.data.length; i += 4) {
			const v = r() * 255;
			d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
			d.data[i + 3] = 255;
		}
		g.putImageData(d, 0, 0);
		if (blur) {
			g.filter = `blur(${blur}px)`;
			g.drawImage(g.canvas, 0, 0);
		}
	});
	t.colorSpace = THREE.NoColorSpace;
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	return t;
}

export function makeKit(style) {
	const poly = style === 'poly';
	const felt = style === 'felt';
	const fuzzNoise = felt ? noiseTexture(256, 7, 0.6) : null;
	const bump = felt ? noiseTexture(256, 3, 1) : null;
	if (felt) {
		fuzzNoise.repeat.set(3, 2);
		bump.repeat.set(3, 2);
	}
	const cache = new Map();

	function mat(color, o = {}) {
		const key = o.map ? null : JSON.stringify([color, o]);
		if (key && cache.has(key)) return cache.get(key);
		const { hard, ...rest } = o;
		let m;
		if (poly) {
			m = new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...rest });
		} else if (felt && !hard) {
			m = new THREE.MeshPhysicalMaterial({
				color,
				roughness: 1,
				sheen: 0.6,
				sheenRoughness: 0.6,
				sheenColor: new THREE.Color(color).lerp(new THREE.Color('#fff'), 0.4),
				bumpMap: bump,
				bumpScale: 1.5,
				...rest
			});
			m.userData.fuzzy = true;
		} else {
			m = new THREE.MeshPhysicalMaterial({
				color,
				roughness: hard ? 0.2 : 0.5,
				clearcoat: hard ? 0.8 : 0.25,
				clearcoatRoughness: 0.35,
				...rest
			});
		}
		if (key) cache.set(key, m);
		return m;
	}

	// Felt gets a few alpha-tested shells pushed out along the normals: cheap fuzz.
	function mesh(geo, material, { fuzz = 0.014, shadow = true } = {}) {
		const m = new THREE.Mesh(geo, material);
		m.castShadow = m.receiveShadow = shadow;
		if (material.userData.fuzzy && fuzz) {
			const shells = 5;
			for (let i = 1; i <= shells; i++) {
				const g = geo.clone();
				const p = g.attributes.position;
				const n = g.attributes.normal;
				const d = (fuzz * i) / shells;
				for (let k = 0; k < p.count; k++)
					p.setXYZ(k, p.getX(k) + n.getX(k) * d, p.getY(k) + n.getY(k) * d, p.getZ(k) + n.getZ(k) * d);
				const sm = material.clone();
				sm.bumpMap = null;
				sm.alphaMap = fuzzNoise;
				sm.alphaTest = 0.46 + 0.035 * i;
				sm.side = THREE.FrontSide;
				sm.userData = {};
				const s = new THREE.Mesh(g, sm);
				s.receiveShadow = true;
				m.add(s);
			}
		}
		return m;
	}

	const geo = {
		ball(rx, ry = rx, rz = rx, detail = 1) {
			const g = poly ? new THREE.IcosahedronGeometry(1, detail) : new THREE.SphereGeometry(1, 28, 20);
			g.scale(rx, ry, rz);
			if (!poly) g.computeVertexNormals();
			return g;
		},
		limb(r, len, r2 = r) {
			if (poly) return new THREE.CylinderGeometry(r, r2 * 1.1, len + r, 6);
			return new THREE.CapsuleGeometry(r, len, 8, 18);
		},
		tube(rt, rb, h, seg = 32) {
			return new THREE.CylinderGeometry(rt, rb, h, poly ? 7 : seg, 1);
		},
		box(w, h, d, r = 0.04) {
			if (poly) return new THREE.BoxGeometry(w, h, d);
			return new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
		},
		ring(r, t) {
			return poly ? new THREE.TorusGeometry(r, t, 5, 8) : new THREE.TorusGeometry(r, t, 14, 36);
		},
		lathe(pts, seg = 40) {
			const curve = new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y)));
			return new THREE.LatheGeometry(curve.getPoints(poly ? 5 : 28), poly ? 8 : seg, Math.PI);
		}
	};

	function add(parent, g, color, x = 0, y = 0, z = 0, o = {}) {
		const { fuzz, ...mo } = o;
		const m = mesh(g, color.isMaterial ? color : mat(color, mo), fuzz === undefined ? {} : { fuzz });
		m.position.set(x, y, z);
		parent.add(m);
		return m;
	}

	return { style, poly, felt, toy: style === 'toy', mat, mesh, geo, add };
}
