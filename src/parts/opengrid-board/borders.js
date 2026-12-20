import { buildPlacementData, TILE_BIT } from "../../placement-data.js";
import { CONNECTOR_SIDES, SIDE_FOR_ROTATION, normalizeConnectorSettings } from "./connectors.js";

export function planBorders(config) {
	const settings = normalizeConnectorSettings(config.connectorSettings);
	const grid = config.exportGrid;
	const { boardW, boardH, connectorNodes } = buildPlacementData(grid, config.tileSizeValue);
	const tileSize = config.tileSizeValue;
	const strips = [];
	const horizontal = side => side === "Top" || side === "Bottom";
	const sideUsesCorner = (side, x, y) => settings.borderSides.includes(side) && (grid[y]?.[x] & TILE_BIT);
	if (!["Full", "Lite"].includes(config.fullOrLite)) return strips;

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
			const left = settings.borderCorners && across && start === 0 &&
				sideUsesCorner("Left", 0, row) ? settings.borderDepth : 0;
			const right = settings.borderCorners && across && end === cells &&
				sideUsesCorner("Right", boardW - 1, row) ? settings.borderDepth : 0;
			const pockets = [];
			for (let i = start + 1; i < end; i++) {
				if (enabledPockets.has(i)) pockets.push(left + (i - start) * tileSize);
			}
			strips.push({side, length: (end - start) * tileSize + left + right, pockets});
			start = end;
		}
	}
	return strips;
}
