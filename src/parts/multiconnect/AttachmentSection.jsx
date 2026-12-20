import { $, If, signal } from "refui";
import ConfigGroup from "../../components/ConfigGroup.jsx";
import BoundSelect from "../../components/BoundSelect.jsx";
import { CHIP_BUTTON_CLASS, COMPACT_INPUT_CLASS } from "../../ui-styles.js";
import { DEFAULT_ATTACHMENT, MOUNTING_FACES } from "./attachment-settings.js";
import { MAX_STL_BYTES } from "./stl.js";

export default function AttachmentSection({ source, pose, openPreview }) {
	const error = signal("");
	const update = (key, value) => { pose.value = {...pose.value,[key]:value}; };
	const hasSource = $(() => !!source.value);
	return <ConfigGroup title="Attach to STL" expanded>
		<label class="grid gap-1 text-xs">STL model
			<input type="file" accept=".stl" class="min-w-0 text-xs" on:change={event => {
				const field = event.currentTarget;
				const file = field.files[0];
				field.value = "";
				if (!file) return;
				if (!/\.stl$/i.test(file.name) || !file.size || file.size > MAX_STL_BYTES) {
					error.value = "Choose a non-empty STL up to 10 MiB.";
					return;
				}
				source.value = file;
				pose.value = {...DEFAULT_ATTACHMENT};
				error.value = "";
				openPreview();
			}}/>
		</label>
		<If condition={error}>{() => <p role="alert" class="text-xs text-red-600 dark:text-red-300">{error}</p>}</If>
		<If condition={hasSource}>{() => <>
			<p class="break-all text-xs">{$(() => source.value?.name)}</p>
			<p class="text-xs">Blue is the imported part. Orange is the plate. Choose a side of the model, then adjust the offsets.</p>
			<label class="grid gap-1 text-xs">Mounting face
				<BoundSelect class={COMPACT_INPUT_CLASS} value={$(() => pose.value.face)}
					on:change={event => {
						pose.value = {...DEFAULT_ATTACHMENT, face:event.target.value,
							joinedView:pose.value.joinedView};
					}}>
					{MOUNTING_FACES.map(({id,label}) => <option value={id}>{label}</option>)}
				</BoundSelect>
			</label>
			<div class="grid grid-cols-3 gap-2">
				{["x","y","z"].map(axis => <label class="grid gap-1 text-xs">
					{axis === "z" ? "Depth offset (mm)" : axis.toUpperCase() + " offset (mm)"}
					<input type="number" step="0.1" class={COMPACT_INPUT_CLASS} prop:value={$(() => pose.value[axis])}
						on:change={event => {
							const field = event.currentTarget;
							if (Number.isFinite(field.valueAsNumber)) {
								update(axis, Math.min(1000,Math.max(-1000,field.valueAsNumber)));
							}
							field.value = pose.value[axis];
						}}/>
				</label>)}
				{["x","y","z"].map(axis => <label class="grid gap-1 text-xs">
					{axis === "z" ? "Spin on face" : "Tilt " + axis.toUpperCase()}
					<BoundSelect class={COMPACT_INPUT_CLASS} value={$(() => pose.value["r"+axis])}
						on:change={e => update("r"+axis, Number(e.target.value))}>
						{[0,90,180,270].map(deg => <option value={deg}>{deg + "°"}</option>)}
					</BoundSelect>
				</label>)}
			</div>
			<label class="flex items-center gap-2 text-xs">
				<input type="checkbox" checked={$(() => pose.value.joinedView)}
					on:change={event => update("joinedView",event.target.checked)}/>
				Preview joined solid
			</label>
			<div class="flex flex-wrap gap-2">
				<button type="button" class={CHIP_BUTTON_CLASS} on:click={() => {pose.value = {...DEFAULT_ATTACHMENT, face:pose.value.face, joinedView:pose.value.joinedView};}}>Reset position</button>
				<button type="button" class={CHIP_BUTTON_CLASS} on:click={() => {source.value = null;}}>Remove STL</button>
			</div>
			<p class="text-xs">A negative depth moves the plate into the model. For recessed or sloped areas, adjust the offsets and tilt. Rotate the 3D view to inspect the opposite side.</p>
			<p class="text-xs">Imported files and position are kept for this page session.</p>
		</>}</If>
	</ConfigGroup>;
}
