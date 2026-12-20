import { If } from "refui";

export default function CompatibilityUnlock({ unlocked, nonstandard }) {
	return <div class="grid gap-1 text-xs">
		<label class="flex items-center gap-2">
			<input type="checkbox" checked={unlocked}
				on:change={event => { unlocked.value = event.target.checked; }}/>
			Unlock compatibility dimensions
		</label>
		<If condition={nonstandard}>{() =>
			<p class="text-amber-700 dark:text-amber-300">Custom dimensions may prevent parts from fitting.</p>
		}</If>
	</div>;
}
