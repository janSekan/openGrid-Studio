export const DEFAULT_ATTACHMENT = {
	face: "top", x: 0, y: 0, z: -0.4, rx: 0, ry: 0, rz: 0, joinedView: false,
};

const faces = {
	top:    {label:"Top (+Z)",    axis:2, positive:true,  x:[1,0,0],  y:[0,1,0],  rotation:[0,0,0]},
	bottom: {label:"Bottom (−Z)", axis:2, positive:false, x:[1,0,0],  y:[0,-1,0], rotation:[180,0,0]},
	right:  {label:"Right (+X)",  axis:0, positive:true,  x:[0,0,-1], y:[0,1,0],  rotation:[0,90,0]},
	left:   {label:"Left (−X)",   axis:0, positive:false, x:[0,0,1],  y:[0,1,0],  rotation:[0,-90,0]},
	back:   {label:"Back (+Y)",   axis:1, positive:true,  x:[1,0,0],  y:[0,0,-1], rotation:[-90,0,0]},
	front:  {label:"Front (−Y)",  axis:1, positive:false, x:[1,0,0],  y:[0,0,1],  rotation:[90,0,0]},
};

export const MOUNTING_FACES = Object.entries(faces).map(([id,{label}]) => ({id,label}));

export function attachmentFrame(bounds, pose) {
	const face = Object.hasOwn(faces, pose.face) ? faces[pose.face] : faces.top;
	const origin = bounds.min.map((min, index) => (min + bounds.max[index]) / 2);
	origin[face.axis] = face.positive ? bounds.max[face.axis] : bounds.min[face.axis];
	const position = origin.map((coord, index) =>
		coord + face.x[index] * pose.x + face.y[index] * pose.y +
		(index === face.axis ? pose.z * (face.positive ? 1 : -1) : 0));
	return { rotation:face.rotation, position };
}
