import { $, If } from "refui";
import BoundSelect from "../../components/BoundSelect.jsx";
import { COMPACT_INPUT_CLASS, SECTION_CLASS, SECTION_TITLE_CLASS } from "../../ui-styles.js";
import { CONNECTOR_SIDES, MAX_CONNECTOR_COUNT, normalizeConnectorSettings } from "./connectors.js";

export default function ConnectorSection({ settings, plan }) {
	const update = patch => { settings.value = normalizeConnectorSettings({...settings.value, ...patch}); };
	const count = $(() => settings.value.count ?? "");
	const mode = $(() => settings.value.mode === "border" ? "off" : settings.value.mode);
	return <div class={SECTION_CLASS}>
		<div class={SECTION_TITLE_CLASS}>Connectors</div>
		<If condition={$(() => plan.value.supported)}>{() => <>
			<label class="grid gap-1 text-xs">Connector output
				<BoundSelect class={COMPACT_INPUT_CLASS} value={mode}
					on:change={event => update({mode:event.target.value})}>
					<option value="off">Board only</option>
					<option value="packed">Board + connectors in cells</option>
					<option value="only">Connectors only</option>
					<option value="overflow">Connectors that did not fit</option>
				</BoundSelect>
			</label>
			<If condition={$(() => mode.value !== "off")}>{() => <>
				<fieldset class="grid grid-cols-2 gap-2 text-xs">
					<legend class="mb-2">Count pockets on these sides</legend>
					<label class="col-span-2 flex items-center gap-2">
						<input type="checkbox" checked={$(() => settings.value.sides.length === CONNECTOR_SIDES.length)}
							on:change={event => update({sides:event.target.checked ? CONNECTOR_SIDES : []})}/>
						All sides
					</label>
					{CONNECTOR_SIDES.map(side => <label class="flex items-center gap-2">
						<input type="checkbox" checked={$(() => settings.value.sides.includes(side))}
							on:change={event => update({sides:event.target.checked
								? [...settings.value.sides,side] : settings.value.sides.filter(value => value !== side)})}/>
						{$(() => side + " (" + plan.value.counts[side] + ")")}
					</label>)}
				</fieldset>
				<div class="grid grid-cols-2 gap-3">
					<label class="grid gap-1 text-xs">Quantity override
						<input type="number" step="1" min="0" max={MAX_CONNECTOR_COUNT} class={COMPACT_INPUT_CLASS}
							placeholder={$(() => "Auto (" + plan.value.automatic + ")")} prop:value={count}
							on:change={event => {
								const field = event.currentTarget;
								update({count:field.valueAsNumber});
								field.value = count.value;
							}}/>
					</label>
					<label class="grid gap-1 text-xs">Extra clearance per face (mm)
						<input type="number" step="0.05" min="0" max="0.35" class={COMPACT_INPUT_CLASS}
							prop:value={$(() => settings.value.clearance)}
							on:change={event => {
								const field = event.currentTarget;
								update({clearance:field.valueAsNumber});
								field.value = settings.value.clearance;
							}}/>
					</label>
				</div>
				<p class="text-xs">{$(() => mode.value === "packed"
					? "Use STL or 3MF. Check first-layer spacing if you add a brim."
					: "Use 3D to preview the standalone export.")}</p>
				<p class="text-xs">{$(() => {
					const p = plan.value;
					if (p.settings.mode === "only") return p.positions.length + " connectors in this export";
					if (p.settings.mode === "overflow") return p.positions.length + " connectors left to print separately";
					return p.packed.length + " of " + p.requested + " packed · " + p.remaining + " to print separately";
				})}</p>
				<If condition={$(() => !plan.value.automatic && count.value === "")}>{() =>
					<p class="text-xs">Enable pockets using Presets → Connectors or enter a quantity.</p>
				}</If>
			</>}</If>
		</>}</If>
		<If condition={$(() => !plan.value.supported)}>{() =>
			<p class="text-xs">Connector export is available for Full and Lite boards.</p>
		}</If>
	</div>;
}
