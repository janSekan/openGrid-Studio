export default function ConfigGroup({ title, expanded = false, children }) {
	return <details open={expanded} class="group border-t border-slate-200 dark:border-slate-800">
		<summary class="flex cursor-pointer list-none items-center gap-2 py-3 text-xs font-semibold
			text-slate-700 dark:text-slate-200 [&::-webkit-details-marker]:hidden">
			<span class="inline-block text-slate-500 transition-transform group-open:rotate-90" aria-hidden="true">›</span>
			{title}
		</summary>
		<div class="grid gap-4 pb-3">{children}</div>
	</details>;
}
