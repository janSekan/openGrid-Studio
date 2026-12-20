export const MULTICONNECT = {
	id: "multiconnect",
	name: "Multiconnect",
	description: "Standard mounting plates, slot cutters and fit tests",
	kind: "board",
	slug: "multiconnect",
	accessories: [],
	load: () => import("./frontend.jsx").then(m => m.part),
};
