import assert from "node:assert/strict";
import {getManifoldApi} from "../src/parts/shared/geometry/manifold-runtime.js";
import {defaults,layout,valid} from "../src/parts/multiconnect/model.js";
import {build} from "../src/parts/multiconnect/geometry.js";

const {Manifold:M} = await getManifoldApi();
const near = (a,b) => assert.ok(Math.abs(a-b)<0.00001, a+" != "+b);
const plate = build(M,defaults);
const tool = build(M,{...defaults,mode:"negative"});
assert.equal(plate.decompose().length,1);
assert.deepEqual(plate.boundingBox().max,[84,56,6.5]);
near(plate.volume()+tool.volume(),84*56*6.5);
const cutters = tool.decompose().sort((a,b)=>a.boundingBox().min[0]-b.boundingBox().min[0]);
assert.equal(cutters.length,3);
for (const [i,m] of cutters.entries()) {
	const {min,max}=m.boundingBox();
	near(max[0]-min[0],20.3);
	near((max[0]+min[0])/2,14+28*i);
	near(max[1],42);
	near(max[2],4.15);
	const neck=m.slice(4).bounds();
	near(neck.max[0]-neck.min[0],15.3);
}
const test=build(M,{...defaults,mode:"calibration"});
assert.equal(test.decompose().length,1);
assert.deepEqual(test.boundingBox().max,[112,56,6.5]);
for (const [i,gap] of [0.1,0.15,0.2,0.25].entries()) {
	const probe=M.cube([1,1,7]).translate(14+28*i,10,0);
	near(test.intersect(probe).volume(),6.5-4-gap);
}
assert.equal(layout({...defaults,count:5}).width,140);
assert.equal(valid({...defaults,count:1.5}),false);
assert.equal(valid({...defaults,mode:"other"}),false);
assert.equal(build(M,{...defaults,count:1,width:28,length:22,height:28,thickness:5.5,clearance:.4}).decompose().length,1);
near(build(M,{...defaults,count:1,mode:"negative"}).boundingBox().max[2],4.15);
