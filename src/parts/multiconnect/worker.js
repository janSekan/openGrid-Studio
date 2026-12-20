import { renderAttachment } from "./attachment.js";
import { manifoldToGLTFDoc } from "manifold-3d/lib/scene-builder";
import { toArrayBuffer as export3mfToArrayBuffer } from "manifold-3d/lib/export-3mf";
import {
	buildAsciiStlFromModels,
	buildBinaryStlFromModels,
	buildPreviewMeshFromModels,
} from "../pipeware/geometry/exporters.js";
import { getManifoldApi, warmManifoldRuntime } from "../shared/geometry/manifold-runtime.js";
import { build } from "./geometry.js";

function consumeModels(format) {
	return async (models, showAttachment = false) => {
		const [model] = models;
		if (!format) {
			const mesh = buildPreviewMeshFromModels(models);
			if (showAttachment) mesh.attachmentIndexStart = model.numTri() * 3;
			return {mesh};
		}
		if (format === "3mf") {
			const doc = await manifoldToGLTFDoc(model);
			return {bytes: new Uint8Array(await export3mfToArrayBuffer(doc)), mimeType:"model/3mf", extension:"3mf"};
		}
		const write = format === "stl-ascii" ? buildAsciiStlFromModels : buildBinaryStlFromModels;
		return {bytes:write(models), mimeType:"model/stl", extension:"stl"};
	};
}

async function render(config, format) {
	const api = await getManifoldApi();
	const consume = consumeModels(format);
	if (config.sourceFile && config.mode === "plate") {
		return renderAttachment(api, config, consume, !format);
	}
	const model = build(api.Manifold, config);
	try {
		return await consume([model]);
	} finally {
		model.delete();
	}
}

export const worker = {
	id:"multiconnect",
	renderer: {
		warm: warmManifoldRuntime,
		renderPreviewMesh: config => render(config),
		renderExport: (config, format = "stl-binary") => render(config, format),
	},
};
