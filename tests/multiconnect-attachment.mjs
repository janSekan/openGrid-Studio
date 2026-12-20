import assert from "node:assert/strict";
import {getManifoldApi} from "../src/parts/shared/geometry/manifold-runtime.js";
import {
	buildAsciiStlFromModels,
	buildBinaryStlFromModels,
} from "../src/parts/pipeware/geometry/exporters.js";
import {readStl} from "../src/parts/multiconnect/stl.js";
import {defaults} from "../src/parts/multiconnect/model.js";
import {worker} from "../src/parts/multiconnect/worker.js";

const api = await getManifoldApi();
const source = api.Manifold.cube([76,48,5]);
const binary = buildBinaryStlFromModels([source]);
const ascii = buildAsciiStlFromModels([source]);
for (const bytes of [binary,ascii]) {
	const imported = readStl(api, bytes.buffer);
	assert.ok(Math.abs(imported.volume() - 76*48*5) < 0.0001);
	imported.delete();
	const config = {...defaults,sourceFile:new Blob([bytes])};
	const {mesh} = await worker.renderer.renderPreviewMesh(config);
	assert.equal(mesh.attachmentIndexStart,36);
	const out = await worker.renderer.renderExport(config);
	const joined = readStl(api,out.bytes.buffer);
	assert.equal(joined.decompose().length,1);
	assert.ok(joined.volume() > source.volume());
	joined.delete();
}
const config = {...defaults,sourceFile:new Blob([binary])};
await assert.rejects(worker.renderer.renderExport({...config,attachment:{z:0}}),/needs to overlap/);
await assert.rejects(worker.renderer.renderExport({...config,attachment:{x:200}}),/needs to overlap/);
const rotated = await worker.renderer.renderExport({...config,attachment:{rz:90}});
assert.ok(rotated.bytes.length > 84);
const invalid = new TextEncoder().encode("solid invalid\nendsolid invalid");
assert.throws(() => readStl(api,invalid.buffer), /closed solid/);
