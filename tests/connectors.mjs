import {planBorders} from "../src/parts/opengrid-board/borders.js";
import assert from "node:assert/strict";
import {getManifoldApi} from "../src/parts/shared/geometry/manifold-runtime.js";
import {buildEdgeConnector} from "../src/parts/opengrid-board/connector-geometry.js";
import {planConnectors, normalizeConnectorSettings} from "../src/parts/opengrid-board/connectors.js";
import {renderOpenGridBoardPreviewMesh} from "../src/parts/opengrid-board/direct-geometry.js";
import {OPEN_GRID_BOARD_DEFAULT_CONFIG as defaults} from "../src/parts/opengrid-board/default-config.js";
import {buildRectangleMask,applyPreset,sanitizeMask} from "../src/parts/opengrid-board/model.js";

const {CrossSection} = await getManifoldApi();
const mask = applyPreset(buildRectangleMask(2, 2), 2, 2, "connectors_edge");
const exportGrid = sanitizeMask(mask, 2, 2);
const fullSize = buildEdgeConnector(CrossSection, 0).boundingBox();
const loose = buildEdgeConnector(CrossSection, 0.1).boundingBox();
assert.deepEqual(fullSize.max, [5, 2.5, 2.2]);
assert.ok(loose.max[0] < fullSize.max[0] && loose.max[2] < fullSize.max[2]);

for (const fullOrLite of ["Full", "Lite"]) {
	const config = {...defaults, exportGrid, fullOrLite, width:2, height:2,
		connectorSettings:{mode:"packed", sides:["Top", "Right"]}};
	const plan = planConnectors(config);
	assert.deepEqual(plan.counts, {Top:1, Right:1, Bottom:1, Left:1});
	assert.equal(plan.packed.length, 2);
	assert.equal(plan.remaining, 0);
	const packed = await renderOpenGridBoardPreviewMesh(config);
	const bare = await renderOpenGridBoardPreviewMesh({...config, connectorSettings:{mode:"off"}});
	assert.deepEqual(packed.mesh.bounds, bare.mesh.bounds);
	assert.ok(packed.mesh.indices.length > bare.mesh.indices.length);
	const overflow = planConnectors({...config, connectorSettings:{mode:"overflow",count:10}});
	assert.equal(overflow.packed.length, 8);
	assert.equal(overflow.positions.length, 2);
	assert.equal(planConnectors({...config, addAdhesiveBase:true}).packed.length, 0);
}

assert.equal(normalizeConnectorSettings().clearance, 0.1);
assert.equal(normalizeConnectorSettings({clearance:0}).clearance, 0);
for (const [fullOrLite, thickness] of [["Lite",4],["Full",6.8]]) {
	const config = {...defaults, exportGrid, fullOrLite, width:2, height:2, connectorSettings:{mode:"border"}};
	assert.deepEqual(planBorders(config).map(strip => [strip.length, strip.pockets]),
		[[70,[35]],[70,[35]],[70,[35]],[70,[35]]]);
	const {mesh} = await renderOpenGridBoardPreviewMesh(config);
	assert.deepEqual(mesh.bounds.max.map(value => Number(value.toFixed(5))), [70,52.6,thickness]);
	const top = planBorders({...config, connectorSettings:{mode:"border",borderSides:["Top"]}});
	assert.deepEqual(top, [{side:"Top",length:56,left:0,right:0,pockets:[28],fillStart:true,fillEnd:true}]);
}

for (const [fullOrLite, thickness] of [["Lite",4],["Full",6.8]]) {
	const config = {...defaults, exportGrid, fullOrLite, connectorSettings:{
		mode:"border", borderStandalone:true, borderCells:3, borderSides:[],
	}};
	assert.deepEqual(planBorders(config), [{
		side:"Standalone", length:98, left:7, right:7, pockets:[35,63],
		fillStart:true, fillEnd:true,
	}]);
	const {mesh} = await renderOpenGridBoardPreviewMesh(config);
	assert.deepEqual(mesh.bounds.max, [98,7,thickness]);
}
