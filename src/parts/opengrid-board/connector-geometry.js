import {CONNECTOR_THICKNESS} from "./connectors.js";

export function buildEdgeConnector(CrossSection, clearance) {
	const disc = CrossSection.circle(2.5, 96);
	// Rounded lobes on a shared neck. Dimensions based on the David D interface.
	const body = CrossSection.hull([disc.translate(-2.5, 0), disc.translate(2.5, 0)]);
	const waist = CrossSection.circle(3.25, 96);
	const profile = body.subtract(waist.translate(0, 5.5)).subtract(waist.translate(0, -5.5));
	const outline = clearance ? profile.offset(-clearance, "Round") : profile;
	return outline.extrude(CONNECTOR_THICKNESS - 2 * clearance);
}
