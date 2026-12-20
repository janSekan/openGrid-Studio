import { $, signal, If, For } from "refui";
import BoundSelect from "../../components/BoundSelect.jsx";
import { COMPACT_INPUT_CLASS, SECTION_TITLE_CLASS } from "../../ui-styles.js";
import { MULTICONNECT } from "./metadata.js";
import { defaults, limits, valid, layout } from "./model.js";

function createController({initialConfig}) {
	const state = signal(valid(initialConfig) ? initialConfig : {...defaults});
	const config = () => ({...state.value});
	return {state, plan: $(() => layout(state.value)), getConfigState:config,
		buildExportConfig:config, applyConfig: c => { state.value = {...defaults,...c}; }};
}

function Field({state, name, label, step = 1}) {
	const [min,max] = limits[name];
	const change = e => {
		let n = e.target.valueAsNumber;
		if (!Number.isFinite(n)) n = state.value[name];
		n = Math.min(max,Math.max(min,Number(n.toFixed(name === "count" ? 0 : 2))));
		e.target.value = n;
		state.value = {...state.value,[name]:n};
	};
	return <label class="grid gap-1 text-xs">{label}
		<input class={COMPACT_INPUT_CLASS} type="number" min={min} max={max} step={step}
			value={$(() => state.value[name])} on:change={change}/>
	</label>;
}

function Panel({section}) {
	const {state,plan} = section;
	const mode = $(() => state.value.mode);
	return <div class="grid gap-4 text-slate-700 dark:text-slate-200">
		<div class={SECTION_TITLE_CLASS}>Multiconnect · Standard</div>
		<BoundSelect aria-label="Output" class={COMPACT_INPUT_CLASS} value={mode}
			on:change={e => {state.value = {...state.value,mode:e.target.value};}}>
			<option value="plate">Mounting plate</option>
			<option value="negative">Negative tool</option>
			<option value="calibration">Calibration plate</option>
		</BoundSelect>
		<If condition={$(() => mode.value === "plate")}>{() =>
			<div class="grid grid-cols-2 gap-3">
				<Field state={state} name="width" label="Min width (mm)"/>
				<Field state={state} name="height" label="Min height (mm)"/>
				<Field state={state} name="thickness" label="Thickness (mm)" step={0.1}/>
			</div>}
		</If>
		<If condition={$(() => mode.value !== "calibration")}>{() =>
			<div class="grid grid-cols-2 gap-3">
				<Field state={state} name="count" label="Slots"/>
				<Field state={state} name="pitch" label="Pitch (mm)"/>
				<Field state={state} name="length" label="Length (mm)"/>
				<Field state={state} name="clearance" label="Clearance (mm)" step={0.05}/>
			</div>}
		</If>
		<div class="grid gap-2 text-sm rounded-xl p-3 bg-slate-100 dark:bg-slate-800">
			<strong>{$(() => {
				const c = plan.value;
				return c.mode === "negative" ? c.count + " cutters · " + (4+c.clearance).toFixed(2) + " mm deep" :
					[c.width,c.height,c.thickness].map(n=>Number(n.toFixed(2))).join(" × ") + " mm";
			})}</strong>
			<span>{$(() => mode.value === "calibration" ?
				"Test left to right: 0.10, 0.15, 0.20, 0.25 mm per side. Slide in from the open edge." :
				mode.value === "negative" ? "Subtract from a flat face. Align the narrow face with the surface and the entry with an edge." :
				"Clearance is per side. The plate grows to fit all slots. Open ends face down in 2D.")}</span>
		</div>
	</div>;
}

function Layers({scene}) {
	const {plan} = scene;
	const outline = (s,r,h) => {
		const y = h-s.stop;
		return "M " + (s.x-r) + " " + h + " V " + y + " a " + r + " " + r + " 0 0 1 " + (2*r) + " 0 V " + h + " Z";
	};
	const slots = $(() => {
		const c = plan.value;
		return c.slots.map(s => ({id:JSON.stringify([s,c.height,c.mode]),x:s.x,
			outer:outline(s,s.radius,c.height),inner:outline(s,s.neck,c.height),
			label:c.mode === "calibration" ? s.gap.toFixed(2) : ""}));
	});
	return <g attr:transform="translate(40 40) scale(5)">
		<rect attr:width={$(()=>plan.value.width)} attr:height={$(()=>plan.value.height)}
			attr:fill={$(()=>plan.value.mode === "negative" ? "none" : "var(--tile)")}/>
		<For entries={slots} track="id">{({item}) =>
			<g>
				<path attr:d={item.outer} attr:fill="#34495e"/>
				<path attr:d={item.inner} attr:fill={$(()=>plan.value.mode === "negative" ? "var(--tile)" : "var(--workspace)")}/>
				<text attr:x={item.x} attr:y="9" attr:font-size="5" attr:text-anchor="middle" attr:fill="white">{item.label}</text>
			</g>}
		</For>
	</g>;
}

function editor({partController:{plan}}) {
	return {renderers:{Layers},scene:{plan,svgW:$(()=>plan.value.width*5+80),svgH:$(()=>plan.value.height*5+80)},
		actions:{readAction:()=>null,performAction:()=>{}}};
}

export const part = {
	id:MULTICONNECT.id, metadata:MULTICONNECT,
	capabilities:{preview:true,exportFormats:["stl-binary","stl-ascii","3mf"],textExport:null},
	createDefaultConfig:()=>({...defaults}), createController,
	configPanel:{create:({partController})=>({Component:Panel,section:partController})},
	editors:{preview2D:{create:editor}},
	buildExportFilename(config,format) {
		const c=layout(config);
		return "multiconnect-"+c.mode+"-"+(c.mode==="calibration" ? "0.10-0.25" :
			[c.width,c.height,c.thickness,c.count,c.pitch,c.length,c.clearance].join("_"))+"."+format.extension;
	},
};
