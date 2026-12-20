import { buildPlacementData } from "../../placement-data.js";

export const CONNECTOR_SIDES = ["Top", "Right", "Bottom", "Left"];
export const SIDE_FOR_ROTATION = { "-90": "Top", 180: "Right", 90: "Bottom", 0: "Left" };
export const CONNECTOR_LENGTH = 10;
export const CONNECTOR_WIDTH = 5;
export const CONNECTOR_THICKNESS = 2.2;
export const MAX_CONNECTOR_COUNT = 500;

export function normalizeConnectorSettings(settings) {
	const { mode, sides, count, clearance, borderSides, borderDepth, borderCorners, borderFillChamfers, borderStandalone, borderCells } = settings ?? {};
	return {
		mode: ["packed", "only", "overflow", "border"].includes(mode) ? mode : "off",
		sides: Array.isArray(sides) ? CONNECTOR_SIDES.filter(side => sides.includes(side)) : [...CONNECTOR_SIDES],
		count: Number.isFinite(count) ? Math.min(MAX_CONNECTOR_COUNT, Math.max(0, Math.round(count))) : null,
		clearance: Number.isFinite(clearance) ? Math.min(0.35, Math.max(0, clearance)) : 0.1,
		borderSides: Array.isArray(borderSides) ? CONNECTOR_SIDES.filter(side => borderSides.includes(side)) : [...CONNECTOR_SIDES],
		borderDepth: Number.isFinite(borderDepth) ? Math.min(40, Math.max(6.2, borderDepth)) : 7,
		borderCorners: borderCorners !== false,
		borderFillChamfers: borderFillChamfers !== false,
		borderStandalone: borderStandalone === true,
		borderCells: Number.isFinite(borderCells) ? Math.min(30, Math.max(1, Math.round(borderCells))) : 2,
	};
}

export function planConnectors(config) {
	const settings = normalizeConnectorSettings(config.connectorSettings);
	const {connectorNodes, tileCenters} = buildPlacementData(config.exportGrid, config.tileSizeValue);
	const counts = Object.fromEntries(CONNECTOR_SIDES.map(side => [side, 0]));
	const supported = ["Full", "Lite"].includes(config.fullOrLite);
	if (supported) for (const [, , rotation] of connectorNodes) counts[SIDE_FOR_ROTATION[rotation]]++;
	const automatic = settings.sides.reduce((total, side) => total + counts[side], 0);
	const requested = supported ? settings.count ?? Math.min(MAX_CONNECTOR_COUNT, automatic) : 0;
	const packed = [];
	// The central 14 × 16 mm rectangle clears the aperture on a tile of at least 24 mm.
	// Keep adjacent parts 4 mm apart and reserve the rest for clearance from the panel.
	if (supported && !config.addAdhesiveBase && config.tileSizeValue >= 24) {
		for (const [x, y] of tileCenters) {
			for (const offset of [4.5, -4.5]) {
				if (packed.length >= requested) break;
				packed.push([x, y + offset]);
			}
			if (packed.length >= requested) break;
		}
	}
	const remaining = requested - packed.length;
	const standalone = settings.mode === "only" ? requested : settings.mode === "overflow" ? remaining : 0;
	const positions = Array.from({length: standalone}, (_, index) => [
		(index % 10) * 14, -Math.floor(index / 10) * 9,
	]);
	return {settings, counts, automatic, requested, packed, remaining, positions, supported};
}
