export const MAX_STL_BYTES = 10 * 1024 * 1024;
const MAX_TRIANGLES = 200000;
const COORDINATE_LIMIT = 100000;

export function readStl(api, buffer) {
	const {Mesh, Manifold} = api;
	if (buffer.byteLength > MAX_STL_BYTES) throw Error("STL must be 10 MiB or smaller.");
	const data = new DataView(buffer);
	const triangles = data.byteLength >= 84 ? data.getUint32(80, true) : 0;
	const positions = [];
	const indices = [];
	const byPosition = new Map();

	function vertex(x, y, z) {
		const point = [x, y, z].map(Math.fround);
		if (!point.every(value => Number.isFinite(value) && Math.abs(value) <= COORDINATE_LIMIT)) {
			throw Error("The STL has invalid coordinates.");
		}
		const key = point.join(",");
		if (!byPosition.has(key)) {
			byPosition.set(key, positions.length / 3);
			positions.push(...point);
		}
		indices.push(byPosition.get(key));
		if (indices.length > MAX_TRIANGLES * 3) throw Error("STL exceeds 200,000 triangles.");
	}

	if (triangles && 84 + triangles * 50 === data.byteLength) {
		for (let facet = 0; facet < triangles; facet++) {
			for (let at = 96 + 50 * facet, end = at + 36; at < end; at += 12) {
				vertex(data.getFloat32(at,true), data.getFloat32(at+4,true), data.getFloat32(at+8,true));
			}
		}
	} else {
		const text = new TextDecoder().decode(buffer);
		if (!/^\s*solid\b/i.test(text) || !/\bendsolid\b/i.test(text)) throw Error("Invalid or truncated STL.");
		const number = String.raw`[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?`;
		const pattern = new RegExp(String.raw`^\s*vertex\s+(${number})\s+(${number})\s+(${number})\s*$`, "gmi");
		for (const match of text.matchAll(pattern)) vertex(Number(match[1]), Number(match[2]), Number(match[3]));
		if ((text.match(/\bendfacet\b/gi)?.length ?? 0) * 3 !== indices.length) {
			throw Error("Invalid ASCII STL facets.");
		}
	}
	if (indices.length < 12 || indices.length % 3) throw Error("The STL has too few triangles for a closed solid.");
	let solid;
	try {
		const mesh = new Mesh({
			numProp: 3,
			vertProperties: new Float32Array(positions),
			triVerts: new Uint32Array(indices),
		});
		solid = Manifold.ofMesh(mesh);
		if (solid.status() !== "NoError" || solid.isEmpty() || solid.volume() <= 0) {
			throw Error("Invalid solid");
		}
		return solid;
	} catch {
		solid?.delete();
		throw Error("The STL must be a closed solid with consistent faces. Repair the mesh and import it again.");
	}
}
