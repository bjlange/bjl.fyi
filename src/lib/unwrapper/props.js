import * as THREE from 'three';
import { canvasTexture, rng } from './kit.js';

export function buildSheep(kit) {
	const { add, geo } = kit;
	const g = new THREE.Group();
	const wool = '#f6efe2';
	const dark = '#4a3f42';
	const coat = new THREE.Group();
	coat.position.y = 0.58;
	g.add(coat);
	add(coat, geo.ball(0.36, 0.32, 0.46), wool);
	// what's underneath, for after the sneeze
	const bare = new THREE.Group();
	bare.position.y = 0.56;
	bare.visible = false;
	g.add(bare);
	add(bare, geo.ball(0.23, 0.22, 0.4), '#f0b8a6');
	for (let i = 0; i < 5; i++) {
		const band = add(bare, geo.tube(0.255, 0.255, 0.1), i % 2 ? '#f4efe4' : '#c8232f', 0, 0, -0.2 + i * 0.1);
		band.rotation.x = Math.PI / 2;
	}
	const n = kit.poly ? 26 : 46;
	const r = rng(4);
	for (let i = 0; i < n; i++) {
		const y = 1 - (2 * (i + 0.5)) / n;
		const a = i * 2.39996;
		const q = Math.sqrt(1 - y * y);
		const s = (kit.poly ? 0.16 : 0.125) * (0.85 + r() * 0.35);
		const m = add(coat, kit.felt ? new THREE.TorusGeometry(s * 0.6, s * 0.44, 8, 14) : geo.ball(s, s, s, kit.poly ? 0 : 1), wool, Math.cos(a) * q * 0.36, y * 0.31, Math.sin(a) * q * 0.46);
		if (kit.felt) m.lookAt(Math.cos(a) * q * 3, 0.58 + y * 3, Math.sin(a) * q * 3);
	}
	for (const [x, z] of [[-0.17, 0.24], [0.17, 0.24], [-0.17, -0.24], [0.17, -0.24]]) add(g, geo.limb(0.055, 0.22), dark, x, 0.17, z);
	const h = new THREE.Group();
	h.position.set(0, 0.84, 0.52);
	g.add(h);
	add(h, geo.ball(0.17, 0.22, 0.19), dark);
	add(h, geo.ball(0.125, 0.1, 0.12), '#6a5a5c', 0, -0.11, 0.11);
	for (const k of [-1, 1]) {
		const e = add(h, geo.ball(0.13, 0.05, 0.065), dark, k * 0.23, 0.04, -0.02);
		e.rotation.z = -k * 0.35;
		add(h, geo.ball(0.06), '#fff', k * 0.075, 0.05, 0.155, { hard: true });
		add(h, geo.ball(0.03), '#151010', k * 0.065, 0.045, 0.208, { hard: true });
		add(h, geo.ball(0.012), '#2a2022', k * 0.035, -0.09, 0.228, { hard: true });
	}
	for (const [x, y, z] of [[0, 0.22, 0.03], [-0.1, 0.19, 0], [0.1, 0.19, 0], [0, 0.2, -0.09]]) add(h, geo.ball(0.095), wool, x, y, z);
	Object.assign(g.userData, { head: h, coat, bare });
	return g;
}

export function buildBeaver(kit) {
	const { add, geo, mat } = kit;
	const g = new THREE.Group();
	const fur = '#8a5a35';
	const light = '#c99a68';
	add(g, geo.ball(0.35, 0.42, 0.32), fur, 0, 0.46, 0);
	add(g, geo.ball(0.25, 0.32, 0.12), light, 0, 0.43, 0.24);
	const tail = canvasTexture(256, 256, (c) => {
		c.fillStyle = '#5b4033';
		c.fillRect(0, 0, 256, 256);
		c.strokeStyle = '#3d2a22';
		c.lineWidth = 5;
		for (let i = -256; i < 512; i += 22) {
			c.beginPath();
			c.moveTo(i, 0);
			c.lineTo(i + 256, 256);
			c.moveTo(i + 256, 0);
			c.lineTo(i, 256);
			c.stroke();
		}
	});
	const t = add(g, geo.ball(0.19, 0.38, 0.045), mat('#ffffff', { map: tail }), 0.42, 0.36, -0.2);
	t.rotation.set(-0.2, 0, -0.75);
	const h = new THREE.Group();
	h.position.set(0, 1.0, 0.05);
	g.add(h);
	add(h, geo.ball(0.29, 0.26, 0.26), fur);
	for (const k of [-1, 1]) {
		add(h, geo.ball(0.08, 0.08, 0.05), fur, k * 0.21, 0.21, -0.02);
		add(h, geo.ball(0.045, 0.045, 0.03), light, k * 0.21, 0.21, 0.025);
		add(h, geo.ball(0.115, 0.095, 0.1), light, k * 0.08, -0.07, 0.23);
		add(h, geo.ball(0.065), '#fff', k * 0.105, 0.075, 0.205, { hard: true });
		add(h, geo.ball(0.034), '#151010', k * 0.095, 0.075, 0.258, { hard: true });
		add(h, geo.box(0.062, 0.125, 0.035, 0.012), '#fff6d8', k * 0.033, -0.2, 0.27, { hard: true });
		add(g, geo.ball(0.13, 0.07, 0.2), '#5b4033', k * 0.19, 0.07, 0.2);
		const a = add(g, geo.limb(0.065, 0.16), fur, k * 0.27, 0.55, 0.22);
		a.rotation.set(-0.9, 0, -k * 0.5);
	}
	add(h, geo.ball(0.06, 0.045, 0.045), '#241816', 0, 0.0, 0.32, { hard: true });
	Object.assign(g.userData, { head: h, tail: t });
	return g;
}

export function paper(base, kind) {
	const t = canvasTexture(256, 256, (c) => {
		c.fillStyle = base;
		c.fillRect(0, 0, 256, 256);
		c.fillStyle = c.strokeStyle = 'rgba(255,255,255,.85)';
		if (kind === 'dots') for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) {
			c.beginPath();
			c.arc(i * 32 + 16, j * 64 + (i % 2 ? 48 : 16), 8, 0, 7);
			c.fill();
		}
		if (kind === 'stripes') for (let i = -256; i < 256; i += 64) {
			c.beginPath();
			c.moveTo(i, 0);
			c.lineTo(i + 28, 0);
			c.lineTo(i + 284, 256);
			c.lineTo(i + 256, 256);
			c.fill();
		}
		if (kind === 'finn') {
			c.fillStyle = '#2456a4';
			for (const [x, y] of [[64, 64], [192, 192], [192, 64], [64, 192]]) {
				c.fillRect(x - 28, y - 7, 56, 14);
				c.fillRect(x - 17, y - 24, 14, 48);
			}
		}
		if (kind === 'stars') for (const [x, y] of [[64, 64], [192, 192], [192, 40], [60, 190]]) {
			c.lineWidth = 7;
			for (let a = 0; a < 3; a++) {
				const q = (a * Math.PI) / 3;
				c.beginPath();
				c.moveTo(x - Math.cos(q) * 24, y - Math.sin(q) * 24);
				c.lineTo(x + Math.cos(q) * 24, y + Math.sin(q) * 24);
				c.stroke();
			}
		}
	});
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	return t;
}

export function buildGift(kit, { size = [0.6, 0.5, 0.6], color = '#c8232f', ribbon = '#f4e6c0', kind = 'dots', label } = {}) {
	const { add, geo, mat } = kit;
	const [w, h, d] = size;
	const g = new THREE.Group();
	add(g, geo.box(w, h, d, 0.03), mat('#ffffff', { map: paper(color, kind) }), 0, h / 2, 0);
	add(g, geo.box(w * 0.16, h + 0.015, d + 0.015, 0.01), ribbon, 0, h / 2, 0);
	add(g, geo.box(w + 0.015, h + 0.015, d * 0.16, 0.01), ribbon, 0, h / 2, 0);
	for (const k of [-1, 1]) {
		const b = add(g, geo.ring(w * 0.15, w * 0.055), ribbon, k * w * 0.17, h + w * 0.1, 0);
		b.scale.set(1.25, 0.8, 1);
		b.rotation.z = k * 0.45;
	}
	add(g, geo.ball(w * 0.075), ribbon, 0, h + w * 0.06, 0);
	if (label) {
		const tex = canvasTexture(512, 256, (c) => {
			c.fillStyle = '#fff9ea';
			c.fillRect(0, 0, 512, 256);
			c.strokeStyle = color;
			c.lineWidth = 14;
			c.strokeRect(14, 14, 484, 228);
			c.fillStyle = '#4a2a20';
			c.textAlign = 'center';
			c.textBaseline = 'middle';
			c.font = '600 44px Georgia, serif';
			c.fillText('To:', 256, 72);
			c.font = `700 ${label.length > 8 ? 66 : 92}px Georgia, serif`;
			c.fillText(label, 256, 158);
		});
		const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.2), new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide }));
		tag.position.set(w * 0.1, h * 0.52, d / 2 + 0.035);
		tag.rotation.z = -0.1;
		tag.castShadow = true;
		g.add(tag);
	}
	return g;
}

const LIGHTS = ['#ff3b3b', '#3fdc6d', '#4a5bff', '#ffc53a', '#8a4dff'];

export function buildTree(kit) {
	const { geo, mat, mesh, add } = kit;
	const g = new THREE.Group();
	const r = rng(12);
	const green = kit.toy ? '#23683f' : kit.poly ? '#2a6a45' : '#2f6b45';
	add(g, geo.tube(0.11, 0.13, 0.8), '#6b4a32', 0, 0.1, 0);
	const tiers = 6;
	const R = (y) => 1.12 * (1 - (y - 0.3) / 3.0);
	for (let i = 0; i < tiers; i++) {
		const y = 0.35 + i * 0.44;
		const cone = new THREE.ConeGeometry(R(y) + 0.05, 0.92, kit.poly ? 9 : 64, kit.poly ? 1 : 6, false);
		if (!kit.poly) {
			// scalloped branches
			const p = cone.attributes.position;
			for (let k = 0; k < p.count; k++) {
				const a = Math.atan2(p.getZ(k), p.getX(k));
				const down = 0.5 - p.getY(k) / 0.92;
				const f = 1 + 0.09 * down * Math.cos(a * 12 + i * 2);
				p.setX(k, p.getX(k) * f);
				p.setZ(k, p.getZ(k) * f);
				p.setY(k, p.getY(k) - 0.05 * down * down * (1 + Math.cos(a * 12 + i * 2)));
			}
			cone.computeVertexNormals();
		}
		const m = mesh(cone, mat(green), { fuzz: 0.03 });
		m.position.y = y + 0.46;
		m.rotation.y = i * 0.6;
		g.add(m);
	}
	const count = 190;
	const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.026, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), count);
	const M = new THREE.Matrix4();
	for (let i = 0; i < count; i++) {
		const t = i / count;
		const y = 0.42 + t * 2.75;
		const within = ((y - 0.35) % 0.44) / 0.92;
		const tier = Math.min(tiers - 1, Math.floor((y - 0.35) / 0.44));
		const rad = Math.max(0.03, (R(0.35 + tier * 0.44) + 0.05) * (1 - (y > 2.99 ? (y - 2.55) / 0.92 : within)) + 0.03);
		const a = i * 2.39996;
		M.makeTranslation(Math.cos(a) * rad, y, Math.sin(a) * rad);
		bulbs.setMatrixAt(i, M);
		bulbs.setColorAt(i, new THREE.Color(LIGHTS[i % 5]).multiplyScalar(1.5));
		if (i % 6 === 0 && i < 170) {
			const c = ['#e8e2d6', '#cf2b35', '#e0b04a', '#e8e2d6'][(i / 6) % 4];
			const b = a + 0.5 + r() * 0.3;
			add(g, geo.ball(0.065), c, Math.cos(b) * (rad + 0.02), y - 0.05, Math.sin(b) * (rad + 0.02), kit.felt ? {} : { hard: true });
		}
	}
	g.add(bulbs);
	// angel topper
	add(g, new THREE.ConeGeometry(0.11, 0.28, kit.poly ? 6 : 20), '#f7efe0', 0, 3.56, 0);
	add(g, geo.ball(0.065), '#f6c6a8', 0, 3.75, 0);
	for (const k of [-1, 1]) add(g, geo.ball(0.11, 0.06, 0.025), '#f7efe0', k * 0.12, 3.62, -0.04).rotation.z = k * 0.5;
	const halo = add(g, geo.ring(0.055, 0.01), '#f0c14a', 0, 3.84, 0);
	halo.rotation.x = Math.PI / 2.3;
	g.userData.bulbs = bulbs;
	return g;
}

export function floral() {
	const t = canvasTexture(512, 512, (c) => {
		c.fillStyle = '#5b6d80';
		c.fillRect(0, 0, 512, 512);
		const r = rng(22);
		const wrap = (x, y, f) => {
			for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) {
				c.save();
				c.translate(x + dx, y + dy);
				f();
				c.restore();
			}
		};
		for (let i = 0; i < 16; i++) {
			const x = (i % 4) * 128 + r() * 50 + (Math.floor(i / 4) % 2) * 60;
			const y = Math.floor(i / 4) * 128 + r() * 40;
			const a = r() * 6;
			const leaf = i % 2 === 0;
			wrap(x, y, () => {
				c.rotate(a);
				c.fillStyle = leaf ? '#8fa3ad' : '#7a8fa0';
				for (const k of [-1, 1]) {
					c.beginPath();
					c.ellipse(k * 42, 10, 30, 11, k * 0.5, 0, 7);
					c.fill();
				}
				c.fillStyle = '#e3b594';
				for (let p = 0; p < 6; p++) {
					c.beginPath();
					c.arc(Math.cos(p * 1.047) * 17, Math.sin(p * 1.047) * 17, 14, 0, 7);
					c.fill();
				}
				c.fillStyle = '#f3d3b4';
				c.beginPath();
				c.arc(0, 0, 14, 0, 7);
				c.fill();
				c.fillStyle = '#c98a68';
				c.beginPath();
				c.arc(0, 0, 6, 0, 7);
				c.fill();
			});
		}
	});
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	return t;
}

export function buildLoveseat(kit) {
	const { add, geo, mat } = kit;
	const g = new THREE.Group();
	const m = mat('#ffffff', { map: floral(), ...(kit.felt ? { sheen: 0 } : {}) });
	add(g, geo.box(2.2, 0.5, 0.95, 0.08), m, 0, 0.33, 0);
	for (const k of [-1, 1]) {
		add(g, geo.box(0.86, 0.2, 0.85, 0.09), m, k * 0.44, 0.65, 0.07);
		const b = add(g, geo.box(0.9, 0.72, 0.3, 0.13), m, k * 0.45, 1.03, -0.33);
		b.rotation.x = -0.14;
		add(g, geo.box(0.32, 0.8, 1, 0.14), m, k * 1.06, 0.5, 0);
	}
	return g;
}

export function buildLamp(kit) {
	const { add, geo, mat } = kit;
	const g = new THREE.Group();
	add(g, geo.box(0.8, 0.07, 0.8, 0.02), '#84452a', 0, 0.8, 0);
	for (const x of [-0.32, 0.32]) for (const z of [-0.32, 0.32]) add(g, geo.box(0.07, 0.78, 0.07, 0.01), '#6f3821', x, 0.39, z);
	const vase = canvasTexture(256, 256, (c) => {
		c.fillStyle = '#f3ece0';
		c.fillRect(0, 0, 256, 256);
		const r = rng(5);
		for (let i = 0; i < 90; i++) {
			c.fillStyle = ['#8c93b0', '#c18d92', '#93a58c'][i % 3];
			c.beginPath();
			c.arc(r() * 256, r() * 256, 4 + r() * 4, 0, 7);
			c.fill();
		}
	});
	add(g, geo.lathe([[0.1, 0], [0.13, 0.05], [0.2, 0.34], [0.17, 0.46], [0.08, 0.52]]), mat('#ffffff', { map: vase, hard: true }), 0, 0.84, 0);
	const seg = kit.poly ? 8 : 48;
	const shade = new THREE.CylinderGeometry(0.22, 0.4, 0.46, seg * (kit.poly ? 1 : 2), 1, true);
	if (!kit.poly) {
		const p = shade.attributes.position;
		for (let i = 0; i < p.count; i++) if (i % 2) {
			p.setX(i, p.getX(i) * 0.95);
			p.setZ(i, p.getZ(i) * 0.95);
		}
		shade.computeVertexNormals();
	}
	const s = new THREE.Mesh(shade, new THREE.MeshStandardMaterial({ color: '#fff0cf', emissive: '#ffcf86', emissiveIntensity: 0.75, side: THREE.DoubleSide, flatShading: kit.poly }));
	s.position.y = 1.62;
	g.add(s);
	const l = new THREE.PointLight('#ffb765', 7, 6, 1.6);
	l.position.y = 1.75;
	g.add(l);
	return g;
}

export function buildWindow(kit) {
	const { add, geo } = kit;
	const g = new THREE.Group();
	const W = 3.4;
	const H = 2.1;
	const view = canvasTexture(1024, 640, (c) => {
		const gr = c.createLinearGradient(0, 0, 0, 640);
		gr.addColorStop(0, '#3f6fae');
		gr.addColorStop(0.65, '#8fb4d6');
		gr.addColorStop(1, '#5d7a92');
		c.fillStyle = gr;
		c.fillRect(0, 0, 1024, 640);
		c.fillStyle = '#33475c';
		c.beginPath();
		c.moveTo(0, 640);
		for (let x = 0; x <= 1024; x += 32) c.lineTo(x, 470 + 24 * Math.sin(x / 70) + 14 * Math.sin(x / 23));
		c.lineTo(1024, 640);
		c.fill();
		const r = rng(8);
		const branch = (x, y, a, l, w) => {
			if (w < 1) return;
			const x2 = x + Math.cos(a) * l;
			const y2 = y + Math.sin(a) * l;
			c.strokeStyle = '#2c3848';
			c.lineWidth = w;
			c.beginPath();
			c.moveTo(x, y);
			c.lineTo(x2, y2);
			c.stroke();
			branch(x2, y2, a - 0.25 - r() * 0.35, l * 0.77, w * 0.66);
			branch(x2, y2, a + 0.2 + r() * 0.35, l * 0.77, w * 0.66);
		};
		for (const x of [130, 420, 700, 930]) branch(x, 640, -1.57, 130, 15);
		c.fillStyle = '#fff';
		c.fillRect(0, 560, 1024, 14);
		for (let x = 0; x < 1024; x += 34) c.fillRect(x, 560, 10, 80);
	});
	const v = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: view }));
	v.position.z = 0.02;
	g.add(v);
	const white = '#f4efe8';
	for (const k of [-1, 1]) {
		add(g, geo.box(W + 0.36, 0.17, 0.14, 0.02), white, 0, (k * H) / 2 + k * 0.06, 0.06, { fuzz: 0 });
		add(g, geo.box(0.17, H + 0.2, 0.14, 0.02), white, k * (W / 2 + 0.06), 0, 0.06, { fuzz: 0 });
	}
	for (let i = 1; i < 4; i++) add(g, geo.box(0.12, H, 0.1, 0.02), white, -W / 2 + (i * W) / 4, 0, 0.06, { fuzz: 0 });
	for (let i = 0; i < 4; i++) add(g, geo.box(0.025, H, 0.04, 0.005), white, -W / 2 + ((i + 0.5) * W) / 4, 0, 0.05, { fuzz: 0 });
	for (const y of [-H / 6, H / 6]) add(g, geo.box(W, 0.025, 0.04, 0.005), white, 0, y, 0.05, { fuzz: 0 });
	return g;
}
