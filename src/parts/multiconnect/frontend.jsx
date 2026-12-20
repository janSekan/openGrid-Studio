import AttachmentSection from "./AttachmentSection.jsx";
import { DEFAULT_ATTACHMENT } from "./attachment-settings.js";
import ConfigGroup from "../../components/ConfigGroup.jsx";
import CompatibilityUnlock from "../../components/CompatibilityUnlock.jsx";
import { $, signal, If, For } from "refui";
import BoundSelect from "../../components/BoundSelect.jsx";
import { COMPACT_INPUT_CLASS, SECTION_TITLE_CLASS } from "../../ui-styles.js";
import { MULTICONNECT } from "./metadata.js";
import { defaults, limits, valid, layout } from "./model.js";

function createController({initialConfig}) {
	const state = signal(valid(initialConfig) ? {...defaults,...initialConfig} : {...defaults});
	const source = signal(null);
	const pose = signal({...DEFAULT_ATTACHMENT});
	const config = () => ({...state.value});
	return {
		state, source, pose, plan: $(() => layout(state.value)), getConfigState:config,
		buildExportConfig() {
			const base = config();
			const file = source.value;
			const attachment = pose.value;
			if (base.mode !== "plate" || !file) return base;
			return {...base, attachment, sourceFile:file, sourceName:file.name};
		},
		applyConfig: c => { state.value = {...defaults,...c}; },
	};
}

function Field({state, name, label, step = 1, locked}) {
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
			prop:disabled={locked} value={$(() => state.value[name])} on:change={change}/>
	</label>;
}

function Panel({section}) {
	const {state,plan,source,pose,openPreview} = section;
	const unlocked = signal(false);
	const mode = $(() => state.value.mode);
	const holeType = $(() => state.value.holeType);
	return <div class="grid gap-4 text-slate-700 dark:text-slate-200">
		<div class={SECTION_TITLE_CLASS}>Multiconnect · Standard</div>
		<BoundSelect aria-label="Output" class={COMPACT_INPUT_CLASS} value={mode}
			on:change={e => {state.value = {...state.value,mode:e.target.value};}}>
			<option value="plate">Mounting plate</option>
			<option value="negative">Negative tool</option>
			<option value="calibration">Calibration plate</option>
		</BoundSelect>
		<If condition={$(() => mode.value !== "calibration")}>{() =>
			<ConfigGroup title="Main dimensions" expanded>
				<div class="grid grid-cols-2 gap-3">
					<If condition={$(() => mode.value === "plate")}>{() => <>
						<Field state={state} name="width" label="Min width (mm)"/>
						<Field state={state} name="height" label="Min height (mm)"/>
						<Field state={state} name="thickness" label="Min thickness (mm)" step={0.1}/>
					</>}</If>
					<Field state={state} name="length" label="Slot length (mm)"/>
				</div>
			</ConfigGroup>}
		</If>
		<If condition={$(() => mode.value !== "calibration")}>{() =>
			<ConfigGroup title="Slots" expanded>
				<CompatibilityUnlock unlocked={unlocked} nonstandard={$(() => state.value.pitch !== 28)}/>
				<div class="grid grid-cols-2 gap-3">
					<Field state={state} name="count" label="Slots"/>
					<Field state={state} name="pitch" label="Pitch (mm)" locked={$(() => !unlocked.value)}/>
					<Field state={state} name="clearance" label="Clearance (mm)" step={0.05}/>
				</div>
			</ConfigGroup>}
		</If>
		<If condition={$(() => mode.value === "plate")}>{() =>
			<ConfigGroup title="Mounting holes">
				<div class="grid grid-cols-2 gap-3">
					<label class="grid gap-1 text-xs">Recess type
						<BoundSelect class={COMPACT_INPUT_CLASS} value={holeType}
							on:change={e => {state.value = {...state.value,holeType:e.target.value};}}>
							<option value="off">Off</option>
							<option value="cone">Countersink 90°</option>
							<option value="flat">Flat-bottom recess</option>
						</BoundSelect>
					</label>
					<If condition={$(() => holeType.value !== "off")}>{() => <>
						<label class="grid gap-1 text-xs">Holes per slot
							<input type="number" step="1" min="1" class={COMPACT_INPUT_CLASS}
								max={$(() => plan.value.maxHoleRows)}
								prop:disabled={$(() => !plan.value.maxHoleRows)}
								value={$(() => Math.min(state.value.holeRows,plan.value.maxHoleRows) || "")}
								on:change={e => {
									const rows = Math.max(1,Math.min(plan.value.maxHoleRows,Math.round(e.target.valueAsNumber || 1)));
									e.target.value = rows;
									state.value = {...state.value,holeRows:rows};
								}}/>
						</label>
						<span class="col-span-2 text-xs">{$(() => plan.value.maxHoleRows ?
							"Maximum per slot: " + plan.value.maxHoleRows : "")}</span>
						<Field state={state} name="screwDiameter" label="Screw diameter (mm)" step={0.1}/>
						<Field state={state} name="headDiameter" label="Measured head diameter (mm)" step={0.1}/>
						<If condition={$(() => holeType.value === "flat")}>{() =>
							<Field state={state} name="headHeight" label="Measured head height (mm)" step={0.1}/>
						}</If>
					</>}</If>
				</div>
			</ConfigGroup>}
		</If>
		<If condition={$(() => mode.value === "plate")}>{() =>
			<AttachmentSection source={source} pose={pose} openPreview={openPreview}/>
		}</If>
		<div class="grid gap-2 text-sm rounded-xl p-3 bg-slate-100 dark:bg-slate-800">
			<span role="alert" class="text-red-600 dark:text-red-300">{$(() => plan.value.holeError)}</span>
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
	const holes = $(() => plan.value.holes.map(h => ({
		...h, id: JSON.stringify([h,plan.value.height]), cy:plan.value.height-h.y,
	})));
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
		<For entries={holes} track="id">{({item}) =>
			<g>
				<circle attr:cx={item.x} attr:cy={item.cy} attr:r={item.head/2} attr:fill="var(--tile)"/>
				<circle attr:cx={item.x} attr:cy={item.cy} attr:r={item.bore/2} attr:fill="#34495e"/>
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
	configPanel:{create:({app, partController})=>({
		Component:Panel,
		section:{...partController,openPreview:app.actions.open3DPreview},
	})},
	editors:{preview2D:{create:editor}},
	buildExportFilename(config,format) {
		if (config.sourceFile) {
			const name = config.sourceName.replace(/\.stl$/i, "").replace(/[^a-zA-Z0-9_-]+/g, "-");
			return (name || "model") + "-multiconnect." + format.extension;
		}
		const c=layout(config);
		return "multiconnect-"+c.mode+"-"+(c.mode==="calibration" ? "0.10-0.25" :
			[c.width,c.height,c.thickness,c.count,c.pitch,c.length,c.clearance].join("_"))+(c.holes.length ? "-"+[c.holeType,c.screwDiameter,c.headDiameter,c.headHeight,c.holes.length/c.count].join("_") : "")+"."+format.extension;
	},
};
