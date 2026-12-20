import { manifoldToGLTFDoc } from "manifold-3d/lib/scene-builder";
import { toArrayBuffer as export3mfToArrayBuffer } from "manifold-3d/lib/export-3mf";
import {
	buildAsciiStlFromModels,
	buildBinaryStlFromModels,
	buildPreviewMeshFromModels,
} from "../pipeware/geometry/exporters.js";
import { getManifoldApi, warmManifoldRuntime } from "../shared/geometry/manifold-runtime.js";
import { build } from "./geometry.js";

async function render(config, format) {
	const {Manifold} = await getManifoldApi();
	const model = build(Manifold, config);
	try {
		if (!format) return {mesh: buildPreviewMeshFromModels([model])};
		if (format === "3mf") {
			const doc = await manifoldToGLTFDoc(model);
			return {bytes: new Uint8Array(await export3mfToArrayBuffer(doc)), mimeType:"model/3mf", extension:"3mf"};
		}
		const write = format === "stl-ascii" ? buildAsciiStlFromModels : buildBinaryStlFromModels;
		return {bytes:write([model]), mimeType:"model/stl", extension:"stl"};
	} finally {
		model.delete();
	}
}

export const worker = {
	id:"multiconnect",
	renderer:{warm:warmManifoldRuntime, renderPreviewMesh:render, renderExport:render},
};
