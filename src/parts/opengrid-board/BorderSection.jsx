import ConfigGroup from "../../components/ConfigGroup.jsx";
import { $, If } from "refui";
import { COMPACT_INPUT_CLASS } from "../../ui-styles.js";
import { CONNECTOR_SIDES, normalizeConnectorSettings } from "./connectors.js";

export default function BorderSection({ settings, strips, supported }) {
	const standalone = $(() => settings.value.borderStandalone);
	const enabled = $(() => settings.value.mode === "border");
	const update = patch => { settings.value = normalizeConnectorSettings({...settings.value, ...patch}); };
	return <If condition={supported}>{() => <ConfigGroup title="Borders">
		<label class="flex items-center gap-2 text-sm">
			<input type="checkbox" checked={enabled}
				on:change={event => update({mode:event.target.checked ? "border" : "off"})}/>
			Export border strips
		</label>
		<If condition={enabled}>{() => <>
			<label class="flex items-center gap-2 text-xs">
				<input type="checkbox" checked={standalone}
					on:change={event => update({borderStandalone:event.target.checked})}/>
				Standalone strip
			</label>
			<If condition={standalone}>{() =>
				<label class="grid gap-1 text-xs">Length in tiles
					<input type="number" min="1" max="30" step="1" class={COMPACT_INPUT_CLASS}
						prop:value={$(() => settings.value.borderCells)}
						on:change={event => {
							const field = event.currentTarget;
							update({borderCells:field.valueAsNumber});
							field.value = settings.value.borderCells;
						}}/>
				</label>
			}</If>
			<If condition={$(() => !standalone.value)}>{() =>
			<fieldset class="grid grid-cols-2 gap-2 text-xs">
				<legend class="mb-2">Outside edges</legend>
				<label class="col-span-2 flex items-center gap-2">
					<input type="checkbox" checked={$(() => settings.value.borderSides.length === CONNECTOR_SIDES.length)}
						on:change={event => update({borderSides:event.target.checked ? CONNECTOR_SIDES : []})}/>
					All border sides
				</label>
				{CONNECTOR_SIDES.map(side => <label class="flex items-center gap-2">
					<input type="checkbox" checked={$(() => settings.value.borderSides.includes(side))}
						on:change={event => update({borderSides:event.target.checked
							? [...settings.value.borderSides,side] : settings.value.borderSides.filter(value => value !== side)})}/>
					{side}
				</label>)}
			</fieldset>}
			</If>
			<label class="grid gap-1 text-xs">Border width (mm)
				<input class={COMPACT_INPUT_CLASS} type="number" step="0.1" min="6.2" max="40"
					prop:value={$(() => settings.value.borderDepth)}
					on:change={event => {
						const field = event.currentTarget;
						update({borderDepth:field.valueAsNumber});
						field.value = settings.value.borderDepth;
					}}/>
			</label>
			<label class="flex items-center gap-2 text-xs">
				<input type="checkbox" checked={$(() => settings.value.borderCorners)}
					on:change={event => update({borderCorners:event.target.checked})}/>
				{$(() => standalone.value ? "45° joint at both ends" : "45° joints where two selected sides meet")}
			</label>
			<label class="flex items-center gap-2 text-xs">
				<input type="checkbox" checked={$(() => settings.value.borderFillChamfers)}
					on:change={event => update({borderFillChamfers:event.target.checked})}/>
				Fill chamfered panel corners
			</label>
			<p class="text-xs">{$(() => {
				const parts = strips.value;
				const pockets = parts.reduce((sum, strip) => sum + strip.pockets.length, 0);
				return parts.length + " strips · " + pockets + " matching pockets";
			})}</p>
			<p class="text-xs">Use 3D to preview strips. Enable the board's connector pockets before exporting.</p>
		</>}</If>
	</ConfigGroup>}</If>;
}
