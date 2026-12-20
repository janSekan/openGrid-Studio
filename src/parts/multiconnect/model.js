export const screwDefaults = {
	holeType: "off", screwDiameter: 3, headDiameter: 6, headHeight: 2, holeRows: 1,
};

export const defaults = {
	...screwDefaults, mode: "plate", width: 84, height: 56, thickness: 6.5,
	count: 3, pitch: 28, length: 42, clearance: 0.15,
};

export const limits = {
	width: [28, 600], height: [28, 600], thickness: [5.5, 30],
	screwDiameter: [2.5, 5], headDiameter: [3, 14], headHeight: [0.5, 8],
	holeRows: [1, 30], count: [1, 16], pitch: [24, 60], length: [22, 597], clearance: [0.05, 0.4],
};
export const modes = ["plate", "negative", "calibration"];

export function valid(c) {
	c = {...screwDefaults, ...c};
	return ["off", "cone", "flat"].includes(c.holeType) && modes.includes(c.mode) && Object.entries(limits).every(([k,[min,max]]) =>
		Number.isFinite(c[k]) && c[k] >= min && c[k] <= max) && Number.isInteger(c.count) && Number.isInteger(c.holeRows);
}

export function layout(config) {
	if (!valid(config)) throw Error("Invalid Multiconnect settings");
	const test = config.mode === "calibration";
	const c = test ? {...defaults, mode: config.mode, width: 112, count: 4} : {...screwDefaults, ...config};
	// Preserve at least 3 mm beyond the closed end and 3.6 mm at each side.
	c.width = Math.max(c.width, (c.count - 1) * c.pitch + 28);
	c.height = Math.max(c.height, c.length + 3);
	const slots = Array.from({length: c.count}, (_, i) => {
		const gap = test ? [0.10, 0.15, 0.20, 0.25][i] : c.clearance;
		return {
			x: c.width / 2 + (i - (c.count - 1) / 2) * c.pitch,
			gap, radius: 10 + gap, neck: 7.5 + gap,
			stop: c.length - 10 - gap, depth: 4 + gap,
		};
	});
	const holes = [];
	let holeError = "";
	let maxHoleRows = 0;
	if (c.mode === "plate" && c.holeType !== "off") {
		const bore = c.screwDiameter + 0.4;
		const head = c.headDiameter + 0.4;
		const floorClearance = 0.3;
		const seatDepth = c.holeType === "cone" ? (head - bore) / 2 : c.headHeight;
		const inset = head / 2 + 1;
		const first = inset;
		const last = c.length - inset;
		const spacing = 20;
		if (head <= bore) {
			holeError = "Head diameter must exceed screw diameter.";
		} else if (head + 0.4 > 2 * slots[0].neck || last < first) {
			holeError = "The screw head needs a longer slot or a smaller diameter.";
		} else {
			maxHoleRows = Math.min(Math.floor(c.height / spacing), 1 + Math.floor((last - first) / spacing));
			const rows = Math.min(c.holeRows, maxHoleRows);
			const halfSpan = (rows - 1) * spacing / 2;
			const center = Math.min(last - halfSpan, Math.max(first + halfSpan, c.height / 2));
			const depth = slots[0].depth;
			const required = depth + floorClearance + seatDepth + 1.5;
			c.thickness = Math.max(c.thickness, Math.ceil(required * 100) / 100);
			for (const {x} of slots) {
				for (let row = 0; row < rows; row++) {
					const y = center - halfSpan + row * spacing;
					holes.push({x, y, bore, head, seatDepth, floorClearance, floor: c.thickness - depth});
				}
			}
		}
	}
	return {...c, slots, holes, holeError, maxHoleRows};
}
