import assert from "node:assert/strict";
import {getManifoldApi} from "../src/parts/shared/geometry/manifold-runtime.js";
import {buildEdgeConnector} from "../src/parts/opengrid-board/connector-geometry.js";
import {planConnectors} from "../src/parts/opengrid-board/connectors.js";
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
