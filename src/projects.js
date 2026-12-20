import { valid as validMulticonnect } from "./parts/multiconnect/model.js";
import { listPartMetadata } from "./parts/index.js";

const parts = listPartMetadata().map(p => p.id);
const draftKey = part => "studio.project." + part;

async function request(path = "", method = "GET", data) {
	const response = await fetch("/api/projects" + path, {
		method, headers: { "Content-Type": "application/json" },
		body: JSON.stringify(data),
	});
	if (response.status === 204) return;
	const result = await response.json();
	if (!response.ok) throw Error(typeof result.detail === "string" ? result.detail : "Invalid project.");
	return result;
}

function validate({part, config}) {
	const size = n => Number.isInteger(n) && n > 0;
	if (!parts.includes(part) || !config || typeof config !== "object" ||
		(part === "multiconnect" && !validMulticonnect(config)) ||
		(["opengrid-board", "pipeware"].includes(part) && (!size(config.width) || !size(config.height))) ||
		(part === "pipeware" && !Array.isArray(config.pipewarePlacements)) ||
		(part === "picarail" && !Array.isArray(config.screwHoleTiles)) ||
		(part === "opengrid-board" && (!Array.isArray(config.maskGrid) ||
			config.maskGrid.length !== 2 * config.height + 1 ||
			!config.maskGrid.every(row => Array.isArray(row) && row.length === 2 * config.width + 1 &&
				row.every(Number.isInteger))))) throw Error("Invalid or unsupported configuration.");
}

export function forgetProjects() {
	for (const part of parts) localStorage.removeItem(draftKey(part));
}

export async function showProjects(manager, part, config) {
	if (!config) return;
	const key = draftKey(part);
	let active = JSON.parse(localStorage.getItem(key) || "null");
	const dialog = document.createElement("dialog");
	dialog.className = "projects";
	dialog.setAttribute("aria-label", "Projects");
	document.body.append(dialog);
	dialog.onclose = () => dialog.remove();
	dialog.showModal();

	function remember(project) {
		active = project && {id: project.id, name: project.name, updated: project.updated};
		localStorage.setItem(key, JSON.stringify(active));
	}
	function element(parent, tag, text) {
		const node = document.createElement(tag);
		node.textContent = text;
		parent.append(node);
		return node;
	}
	function button(parent, label, action) {
		const btn = element(parent, "button", label);
		btn.onclick = async () => {
			btn.disabled = true;
			try { await action(); }
			catch (error) { alert(error.message); }
			finally { btn.disabled = false; }
		};
	}
	function restore(project) {
		validate(project);
		if (!confirm("Replace the browser draft for " + project.part + "? Save changes first if needed.")) return;
		manager.savePartConfig(project.part, project.config);
		localStorage.setItem(draftKey(project.part), JSON.stringify(project.id ?
			{id: project.id, name: project.name, updated: project.updated} : null));
		location.hash = project.part;
		location.reload();
	}
	const path = p => "/" + p.id + "?revision=" + encodeURIComponent(p.updated);
	async function save(asCopy) {
		const name = asCopy || !active ? prompt("Project name", "")?.trim() : active.name;
		if (!name) return;
		const data = {part, config, name};
		validate(data);
		remember(active && !asCopy ? await request(path(active), "PUT", data) :
			await request("", "POST", data));
		await render();
	}
	async function render() {
		dialog.replaceChildren();
		const header = element(dialog, "header", "");
		element(header, "strong", active?.name || "Untitled · " + part);
		button(header, "Close", () => dialog.close());
		const actions = element(dialog, "nav", "");
		button(actions, "New", () => {
			if (!confirm("Reset this draft to defaults?")) return;
			remember(null);
			manager.savePartConfig(part, {});
			location.reload();
		});
		button(actions, "Save", () => save(false));
		button(actions, "Save as", () => save(true));
		button(actions, "Export JSON", () => {
			const link = document.createElement("a");
			link.href = URL.createObjectURL(new Blob([JSON.stringify({version: 1, part, config})],
				{type: "application/json"}));
			link.download = (active?.name || part) + ".json";
			link.click();
			setTimeout(() => URL.revokeObjectURL(link.href), 5000);
		});
		button(actions, "Import JSON", () => {
			const input = document.createElement("input");
			input.type = "file";
			input.accept = ".json";
			input.onchange = async () => {
				try {
					const data = JSON.parse(await input.files[0].text());
					if (data.version !== 1) throw Error("Unsupported version.");
					restore({part: data.part, config: data.config});
				} catch (error) { alert(error.message); }
			};
			input.click();
		});
		element(dialog, "p", "Drafts autosave in this browser. Save updates the database.");
		const list = element(dialog, "section", "");
		let rows;
		try { rows = await request(); }
		catch { list.textContent = "Project database unavailable."; return; }
		if (!rows.length) list.textContent = "No saved projects yet.";
		for (const p of rows) {
			const row = element(list, "article", "");
			element(row, "strong", p.name);
			element(row, "p", p.part + " · Created " + new Date(p.created).toLocaleString() +
				" · Updated " + new Date(p.updated).toLocaleString());
			button(row, "Open", async () => restore(await request("/" + p.id)));
			for (const label of ["Rename", "Duplicate"]) {
				button(row, label, async () => {
					const copy = label === "Duplicate";
					const name = prompt("Project name", p.name + (copy ? " copy" : ""))?.trim();
					if (!name || name === p.name) return;
					const data = {...await request("/" + p.id), name};
					const saved = copy ? await request("", "POST", data) : await request(path(p), "PUT", data);
					if (!copy && active?.id === p.id && active.updated === p.updated) remember(saved);
					await render();
				});
			}
			button(row, "Delete", async () => {
				if (!confirm("Delete “" + p.name + "”?")) return;
				await request(path(p), "DELETE");
				if (active?.id === p.id) remember(null);
				await render();
			});
		}
	}
	await render();
}
