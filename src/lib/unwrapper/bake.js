// Merges the many little static meshes under a node into a handful of draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const tinted = new Map();

export function bake(node, keep = []) {
	node.updateMatrixWorld(true);
	const inv = node.matrixWorld.clone().invert();
	const found = [];
	(function walk(o) {
		for (const c of o.children) {
			if (keep.includes(c)) continue;
			if (c.isMesh && !c.isInstancedMesh) found.push(c);
			walk(c);
		}
	})(node);
	const groups = new Map();
	for (const m of found) {
		const mt = m.material;
		const plain = mt.isMeshStandardMaterial && !mt.map && !mt.transparent && mt.emissive.getHex() === 0;
		const key = `${plain ? [mt.side, mt.roughness, mt.flatShading] : mt.uuid}|${m.castShadow}|${m.receiveShadow}`;
		if (!groups.has(key)) groups.set(key, { plain, mt, cast: m.castShadow, receive: m.receiveShadow, geos: [] });
		const src = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
		if (!src.attributes.normal) src.computeVertexNormals();
		const n = src.attributes.position.count;
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', src.attributes.position);
		g.setAttribute('normal', src.attributes.normal);
		if (plain) {
			const col = new Float32Array(n * 3);
			const own = mt.vertexColors && src.attributes.color;
			for (let i = 0; i < n; i++) {
				col[i * 3] = mt.color.r * (own ? own.getX(i) : 1);
				col[i * 3 + 1] = mt.color.g * (own ? own.getY(i) : 1);
				col[i * 3 + 2] = mt.color.b * (own ? own.getZ(i) : 1);
			}
			g.setAttribute('color', new THREE.BufferAttribute(col, 3));
		} else g.setAttribute('uv', src.attributes.uv || new THREE.BufferAttribute(new Float32Array(n * 2), 2));
		g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
		groups.get(key).geos.push(g);
	}
	for (const m of found) m.removeFromParent();
	for (const { plain, mt, cast, receive, geos } of groups.values()) {
		let material = mt;
		if (plain) {
			const k = [mt.side, mt.roughness, mt.flatShading].join();
			if (!tinted.has(k)) tinted.set(k, new THREE.MeshStandardMaterial({ vertexColors: true, side: mt.side, roughness: mt.roughness, flatShading: mt.flatShading }));
			material = tinted.get(k);
		}
		const out = new THREE.Mesh(mergeGeometries(geos), material);
		out.castShadow = cast;
		out.receiveShadow = receive;
		node.add(out);
	}
	return node;
}
