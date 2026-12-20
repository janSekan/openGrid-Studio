import { build } from "./geometry.js";
import { layout } from "./model.js";
import { readStl } from "./stl.js";

import { DEFAULT_ATTACHMENT, attachmentFrame } from "./attachment-settings.js";

export async function renderAttachment(api, config, consume, preview) {
	const owned = [];
	const own = solid => { owned.push(solid); return solid; };
	try {
		const file = config.sourceFile;
		const source = own(readStl(api, await file.arrayBuffer()));
		const {min,max} = source.boundingBox();
		const body = own(source.translate(-(min[0]+max[0])/2, -(min[1]+max[1])/2, -max[2]));
		const {Manifold} = api;
		const plate = own(build(Manifold, config));
		const {width,height,thickness} = layout(config);
		const pose = {...DEFAULT_ATTACHMENT, ...config.attachment};
		const frame = attachmentFrame(body.boundingBox(), pose);
		const place = solid => {
			const centered = own(solid.translate(-width/2,-height/2,0));
			const rotated = own(centered.rotate(pose.rx,pose.ry,pose.rz));
			const oriented = own(rotated.rotate(frame.rotation));
			return own(oriented.translate(frame.position));
		};
		const adapter = place(plate);
		if (preview && !pose.joinedView) return await consume([body,adapter], true);

		const overlap = own(body.intersect(adapter));
		if (overlap.volume() <= 0.001) throw Error("The plate needs to overlap the imported solid. Move it into the model a little.");
		const envelope = own(Manifold.cube([width,height,thickness]));
		const voids = own(envelope.subtract(plate));
		const union = own(Manifold.union([body,adapter]));
		const result = own(union.subtract(place(voids)));
		if (result.status() !== "NoError" || result.isEmpty()) throw Error("Could not join the plate and the imported model.");
		const solids = result.decompose();
		for (const solid of solids) own(solid);
		if (solids.filter(shell => shell.volume() > 0).length !== 1) throw Error("The result has separate pieces. Move the plate until the export is one connected solid.");
		return await consume([result]);
	} finally {
		for (const solid of owned.reverse()) solid.delete();
	}
}
