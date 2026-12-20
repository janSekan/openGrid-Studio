import { layout } from "./model.js";

// One convex layer between two rounded footprints. The straight end opens
// at y=0. The arc centre stays fixed through the 45 degree transition.
function layer(M, x, stop, z1, r1, z2, r2, start) {
	const points = [];
	for (const [z,r] of [[z1,r1],[z2,r2]]) {
		points.push([x-r,start,z], [x+r,start,z]);
		for (let i=0; i<=48; i++) {
			const a = Math.PI*i/48;
			points.push([x+r*Math.cos(a), stop+r*Math.sin(a), z]);
		}
	}
	return M.hull(points);
}

function cutter(M, slot, bottom, margin, own) {
	const {x, stop, gap, radius, neck, depth} = slot;
	const shoulder = bottom + 1 + Math.SQRT2 * gap;
	return own(M.union([
		own(layer(M,x,stop,bottom,radius,shoulder,radius,-margin)),
		own(layer(M,x,stop,shoulder,radius,shoulder+2.5,neck,-margin)),
		own(layer(M,x,stop,shoulder+2.5,neck,bottom+depth+margin,neck,-margin)),
	]));
}

// Engraved seven-segment clearance marks, in millimetres.
function marks(M, slot, c, own) {
	const cuts = [];
	const bars = [[0,4,2.6,.6],[2,2,.6,2.6],[2,0,.6,2.6],
		[0,0,2.6,.6],[0,0,.6,2.6],[0,2,.6,2.6],[0,2,2.6,.6]];
	const digits = {0:"012345",1:"12",2:"01643",5:"05623"};
	let x = slot.x - 6;
	function cut([dx,dy,w,h]) {
		const block = own(M.cube([w,h,.7]));
		cuts.push(own(block.translate(x+dx,c.height-9+dy,c.thickness-.5)));
	}
	for (const ch of slot.gap.toFixed(2)) {
		if (ch === ".") cut([0,0,.8,.8]);
		else for (const index of digits[ch]) cut(bars[index]);
		x += ch === "." ? 1.8 : 3.9;
	}
	return cuts;
}

export function build(M, config) {
	const c = layout(config);
	if (c.holeError) throw Error(c.holeError);
	const negative = c.mode === "negative";
	const objects = [];
	const own = object => { objects.push(object); return object; };
	try {
		const tools = c.slots.map(s => cutter(M,s,negative ? 0 : c.thickness-s.depth,negative ? 0 : .1,own));
		for (const hole of c.holes) {
			const {x,y,bore,head,seatDepth,floorClearance,floor} = hole;
			const seatTop = floor - floorClearance;
			const seatBottom = seatTop - seatDepth;
			const cylinder = (height, low, high, z) =>
				own(own(M.cylinder(height, low / 2, high / 2, 64)).translate(x,y,z));
			tools.push(cylinder(seatBottom + 0.2, bore, bore, -0.1));
			tools.push(cylinder(seatDepth, c.holeType === "cone" ? bore : head, head, seatBottom));
			tools.push(cylinder(floorClearance + 0.1, head, head, seatTop));
		}
		if (c.mode === "calibration") {
			for (const slot of c.slots) tools.push(...marks(M,slot,c,own));
		}
		const body = negative ? M.union(tools) :
			own(M.cube([c.width,c.height,c.thickness])).subtract(own(M.union(tools)));
		if (body.status() !== "NoError" || body.isEmpty()) {
			body.delete();
			throw Error("Could not build Multiconnect geometry.");
		}
		return body;
	} finally {
		for (const item of objects) item.delete();
	}
}
