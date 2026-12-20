import { buildPlacementData, CHAMFER_BIT, TILE_BIT } from "../../placement-data.js";
import { CONNECTOR_SIDES, SIDE_FOR_ROTATION, normalizeConnectorSettings } from "./connectors.js";

export const BOARD_CORNER_CHAMFER = 4.2;
export const BORDER_CHAMFER_CLEARANCE = 0.15;

export function planBorders(config) {
	const settings = normalizeConnectorSettings(config.connectorSettings);
	const grid = config.exportGrid;
	const { boardW, boardH, connectorNodes } = buildPlacementData(grid, config.tileSizeValue);
	const tileSize = config.tileSizeValue;
	const strips = [];
	const horizontal = side => side === "Top" || side === "Bottom";
	const sideUsesCorner = (side, x, y) => settings.borderSides.includes(side) && (grid[y]?.[x] & TILE_BIT);
	if (!["Full", "Lite"].includes(config.fullOrLite)) return strips;
	if (settings.borderStandalone) {
		const extension = settings.borderCorners ? settings.borderDepth : 0;
		return [{
			side: "Standalone",
			length: settings.borderCells * tileSize + 2 * extension,
			left: extension,
			right: extension,
			pockets: Array.from({ length: settings.borderCells - 1 }, (_, i) =>
				extension + (i + 1) * tileSize),
			fillStart: settings.borderFillChamfers,
			fillEnd: settings.borderFillChamfers,
		}];
	}

	for (const side of CONNECTOR_SIDES.filter(side => settings.borderSides.includes(side))) {
		const across = horizontal(side);
		const cells = across ? boardW : boardH;
		const row = side === "Top" ? 0 : boardH - 1;
		const col = side === "Left" ? 0 : boardW - 1;
		const filled = index => Boolean((across ? grid[row]?.[index] : grid[index]?.[col]) & TILE_BIT);
		const edge = across ? (side === "Top" ? 1 : -1) * boardH * tileSize / 2
			: (side === "Right" ? 1 : -1) * boardW * tileSize / 2;
		const enabledPockets = new Set(connectorNodes
			.filter(([x, y, rotation]) => SIDE_FOR_ROTATION[rotation] === side &&
				Math.abs((across ? y : x) - edge) < 1e-6)
			.map(([x, y]) => Math.round((across ? x : -y) / tileSize + cells / 2)));
		let start = 0;
		while (start < cells) {
			if (!filled(start)) {
				start++;
				continue;
			}
			let end = start + 1;
			while (end < cells && filled(end)) end++;
			const wallRow = side === "Top" ? 0 : boardH;
			const wallCol = side === "Left" ? 0 : boardW;
			const adjacentStart = across ? "Left" : "Top";
			const adjacentEnd = across ? "Right" : "Bottom";
			const atStartCorner = start === 0 && sideUsesCorner(adjacentStart,
				across ? 0 : col, across ? row : 0);
			const atEndCorner = end === cells && sideUsesCorner(adjacentEnd,
				across ? boardW - 1 : col, across ? row : boardH - 1);
			const miterStart = settings.borderCorners && atStartCorner;
			const miterEnd = settings.borderCorners && atEndCorner;
			const left = miterStart ? settings.borderDepth : 0;
			const right = miterEnd ? settings.borderDepth : 0;
			const span = (end - start) * tileSize;
			const isChamfered = index => Boolean(
				(across ? grid[wallRow]?.[index] : grid[index]?.[wallCol]) & CHAMFER_BIT,
			);
			const fillStart = settings.borderFillChamfers && isChamfered(start);
			const fillEnd = settings.borderFillChamfers && isChamfered(end);
			const pockets = [];
			for (let i = start + 1; i < end; i++) {
				if (enabledPockets.has(i)) pockets.push(left + (i - start) * tileSize);
			}
			strips.push({side, length: span + left + right, left, right, pockets, fillStart, fillEnd});
			start = end;
		}
	}
	return strips;
}
