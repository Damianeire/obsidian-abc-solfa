import { App, Notice, PluginSettingTab, Setting, type SettingDefinitionGroup, type SettingDefinitionItem } from "obsidian";
import type AbcSolfaPlugin from "./main.ts";
import type { Layers } from "./layers.ts";
import type { SyllableStyle, TonicRule } from "./solfa.ts";
import { SIZES, SOLFA_SIZES } from "./size.ts";
import { INSTRUMENTS, type Instrument } from "./playback.ts";

// The page the notation sits on. Cream and white keep black ink in any theme (colours
// in styles.css; the cream is thesession.org's); "theme" follows the Obsidian theme,
// so the notation goes light on dark in a dark theme.
export type Paper = "cream" | "white" | "theme";
export const PAPERS: Paper[] = ["cream", "white", "theme"];

export interface AbcSolfaSettings {
	layers: Layers;
	tonicRule: TonicRule;
	syllableStyle: SyllableStyle;
	octaveMarks: boolean;
	rhythmSyllables: boolean;
	handleAbcBlocks: boolean; // show ```abc blocks too, not only ```abc-solfa
	size: number; // size of the sol-fa and rhythm sticks, 1 for normal
	solfaSize: number; // sol-fa compared with the rhythm syllables when the staff is off, 1 for the same
	paper: Paper;
	instrument: Instrument; // what the Play button plays the tune on
}

export const DEFAULT_SETTINGS: AbcSolfaSettings = {
	layers: { staff: true, solfa: true, sticks: true },
	tonicRule: "key-signature",
	syllableStyle: "full",
	octaveMarks: true,
	rhythmSyllables: true,
	handleAbcBlocks: false,
	size: 1,
	solfaSize: 2,
	paper: "cream",
	instrument: "piano",
};

// The settings tab, described once. Obsidian 1.13+ draws it from getSettingDefinitions()
// (which also puts the settings in Obsidian's settings search); older versions call
// display(), which draws the same rows with Setting.
type Key =
	| "handleAbcBlocks" | "paper" | "instrument"
	| "layers.staff" | "layers.solfa" | "layers.sticks"
	| "size" | "solfaSize" | "rhythmSyllables"
	| "tonicRule" | "syllableStyle" | "octaveMarks";

type Row =
	| { kind: "note"; name: string; desc: string }
	| { kind: "heading"; name: string }
	| { kind: "toggle"; key: Key; name: string; desc: string }
	| { kind: "dropdown"; key: Key; name: string; desc: string; options: Record<string, string> };

const percent = (sizes: number[]) => Object.fromEntries(sizes.map((v) => [String(v), `${Math.round(v * 100)}%`]));

const ROWS: Row[] = [
	{
		kind: "note",
		name: "Defaults for every block",
		desc: "These are the defaults for every block. A block can override them on its fence line, for example: ```abc-solfa solfa=off",
	},
	{
		kind: "dropdown",
		key: "handleAbcBlocks",
		name: "Code blocks to show",
		desc: "Choose \"Only abc-solfa\" to keep another ABC plugin for plain ```abc blocks and use ```abc-solfa for tunes with sol-fa and rhythm. With \"Both abc and abc-solfa\", turn any other ABC plugin off. Takes effect after reloading Obsidian.",
		options: { both: "Both abc and abc-solfa", solfa: "Only abc-solfa" },
	},
	{
		kind: "dropdown",
		key: "paper",
		name: "Paper",
		desc: "Cream or white shows the tune as black ink on paper, in light and dark themes alike. Follow theme draws it in the theme's text colour on the note background.",
		options: { cream: "Cream", white: "White", theme: "Follow theme" },
	},
	{
		kind: "dropdown",
		key: "instrument",
		name: "Instrument",
		desc: "The instrument tunes are played on. The sounds are recordings of real instruments, downloaded the first time a tune is played.",
		options: Object.fromEntries(Object.entries(INSTRUMENTS).map(([k, v]) => [k, v.label])),
	},

	{ kind: "heading", name: "Layers shown by default" },
	{ kind: "toggle", key: "layers.staff", name: "Staff", desc: "The notated music." },
	{ kind: "toggle", key: "layers.solfa", name: "Sol-fa", desc: "Syllables under each note." },
	{ kind: "toggle", key: "layers.sticks", name: "Rhythm sticks", desc: "Kodály stick notation with rhythm syllables, above the staff or on its own." },
	{
		kind: "dropdown",
		key: "size",
		name: "Overall size",
		desc: "How large the sol-fa and rhythm are, together. The - and + buttons on each block change this.",
		options: percent(SIZES),
	},
	{
		kind: "dropdown",
		key: "solfaSize",
		name: "Sol-fa compared with rhythm",
		desc: "How large the sol-fa is next to the rhythm syllables when the staff is off. Under the staff the sol-fa has to fit between the notes, so it follows the overall size only.",
		options: percent(SOLFA_SIZES),
	},

	{ kind: "heading", name: "Rhythm" },
	{
		kind: "toggle",
		key: "rhythmSyllables",
		name: "Rhythm syllables",
		desc: "Show ta, ti-ti and the other rhythm syllables under the sticks. Turn this off to show the sticks alone.",
	},

	{ kind: "heading", name: "Sol-fa" },
	{
		kind: "dropdown",
		key: "tonicRule",
		name: "Where do sits",
		desc: "Key signature: do is the major tonic of the key signature, so minor tunes are la-based, Dorian tunes re-based and Mixolydian tunes so-based (Kodály practice). Home note: do is always the tune's home note, with altered syllables such as me and ta.",
		options: { "key-signature": "Key signature", "mode-final": "Home note" },
	},
	{
		kind: "dropdown",
		key: "syllableStyle",
		name: "Syllable style",
		desc: "Full words (do re mi) or letters (d r m).",
		options: { full: "Full words", letters: "Letters" },
	},
	{
		kind: "toggle",
		key: "octaveMarks",
		name: "Octave marks",
		desc: "Mark notes above the main octave with ' and below it with , (for example d' and l,).",
	},
];

export class AbcSolfaSettingTab extends PluginSettingTab {
	constructor(app: App, private plugin: AbcSolfaPlugin) {
		super(app, plugin);
	}

	getSettingDefinitions(): SettingDefinitionItem[] {
		const out: SettingDefinitionItem[] = [];
		let group: SettingDefinitionGroup | null = null;
		for (const row of ROWS) {
			if (row.kind === "heading") {
				group = { type: "group", heading: row.name, items: [] };
				out.push(group);
				continue;
			}
			const def: SettingDefinitionItem =
				row.kind === "note" ? { name: row.name, desc: row.desc }
				: row.kind === "toggle" ? { name: row.name, desc: row.desc, control: { type: "toggle", key: row.key } }
				: { name: row.name, desc: row.desc, control: { type: "dropdown", key: row.key, options: row.options } };
			if (group) group.items!.push(def);
			else out.push(def);
		}
		return out;
	}

	getControlValue(key: string): unknown {
		return this.read(key as Key);
	}

	async setControlValue(key: string, value: unknown): Promise<void> {
		this.write(key as Key, value);
		await this.plugin.saveSettings();
		if (key === "handleAbcBlocks") new Notice("Reload Obsidian to change which code blocks ABC Sol-fa shows.");
	}

	// For Obsidian before 1.13, which doesn't use getSettingDefinitions().
	display(): void {
		const { containerEl } = this;
		containerEl.empty();
		for (const row of ROWS) {
			if (row.kind === "note") {
				containerEl.createEl("p", { text: row.desc, cls: "setting-item-description" });
			} else if (row.kind === "heading") {
				new Setting(containerEl).setHeading().setName(row.name);
			} else if (row.kind === "toggle") {
				new Setting(containerEl)
					.setName(row.name)
					.setDesc(row.desc)
					.addToggle((t) => t.setValue(this.read(row.key) as boolean).onChange((v) => this.setControlValue(row.key, v)));
			} else {
				new Setting(containerEl)
					.setName(row.name)
					.setDesc(row.desc)
					.addDropdown((d) =>
						d.addOptions(row.options)
							.setValue(this.read(row.key) as string)
							.onChange((v) => this.setControlValue(row.key, v)),
					);
			}
		}
	}

	/** The value a control shows: booleans for toggles, option keys for dropdowns. */
	private read(key: Key): boolean | string {
		const s = this.plugin.settings;
		switch (key) {
			case "handleAbcBlocks": return s.handleAbcBlocks ? "both" : "solfa";
			case "paper": return s.paper;
			case "instrument": return s.instrument in INSTRUMENTS ? s.instrument : DEFAULT_SETTINGS.instrument;
			case "layers.staff": return s.layers.staff;
			case "layers.solfa": return s.layers.solfa;
			case "layers.sticks": return s.layers.sticks;
			case "size": return String(SIZES.includes(s.size) ? s.size : 1);
			case "solfaSize": return String(SOLFA_SIZES.includes(s.solfaSize) ? s.solfaSize : DEFAULT_SETTINGS.solfaSize);
			case "rhythmSyllables": return s.rhythmSyllables;
			case "tonicRule": return s.tonicRule;
			case "syllableStyle": return s.syllableStyle;
			case "octaveMarks": return s.octaveMarks;
		}
	}

	private write(key: Key, value: unknown) {
		const s = this.plugin.settings;
		switch (key) {
			case "handleAbcBlocks": s.handleAbcBlocks = value === "both"; break;
			case "paper": s.paper = value as Paper; break;
			case "instrument": s.instrument = value as Instrument; break;
			case "layers.staff": s.layers.staff = value as boolean; break;
			case "layers.solfa": s.layers.solfa = value as boolean; break;
			case "layers.sticks": s.layers.sticks = value as boolean; break;
			case "size": s.size = Number(value); break;
			case "solfaSize": s.solfaSize = Number(value); break;
			case "rhythmSyllables": s.rhythmSyllables = value as boolean; break;
			case "tonicRule": s.tonicRule = value as TonicRule; break;
			case "syllableStyle": s.syllableStyle = value as SyllableStyle; break;
			case "octaveMarks": s.octaveMarks = value as boolean; break;
		}
	}
}
