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

const faceConfig = {...config, width:28, height:28, count:1, length:22};
for (const [face, axis, extreme, edge] of [
	["top",2,"max",0], ["bottom",2,"min",-5],
	["right",0,"max",38], ["left",0,"min",-38],
	["back",1,"max",24], ["front",1,"min",-24],
]) {
	const c = {...faceConfig, attachment:{face}};
	const exported = await worker.renderer.renderExport(c);
	const solid = readStl(api,exported.bytes.buffer);
	const target = edge + (extreme === "max" ? 6.1 : -6.1);
	assert.ok(Math.abs(solid.boundingBox()[extreme][axis] - target) < 0.00002, face);
	assert.equal(solid.decompose().length,1);
	solid.delete();
	await assert.rejects(worker.renderer.renderExport({...c,attachment:{face,z:0.1}}),/needs to overlap/);
}

// A plate can seal a recess. Its inner boundary is a negative-volume shell,
// and must not be mistaken for a second disconnected solid.
const recess = api.Manifold.cube([62,34,2]).translate(7,7,-0.1);
const recessed = source.subtract(recess);
const sealedFile = new Blob([buildBinaryStlFromModels([recessed])]);
const sealed = await worker.renderer.renderExport({...defaults,sourceFile:sealedFile,attachment:{face:"bottom"}});
const cavityShells = readStl(api,sealed.bytes.buffer).decompose().map(shell => shell.volume());
assert.equal(cavityShells.filter(volume => volume > 0).length,1);
assert.ok(cavityShells.some(volume => volume < 0));
