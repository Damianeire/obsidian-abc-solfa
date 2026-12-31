import { App, Notice, PluginSettingTab, Setting } from "obsidian";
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

export class AbcSolfaSettingTab extends PluginSettingTab {
	constructor(app: App, private plugin: AbcSolfaPlugin) {
		super(app, plugin);
	}

	display(): void {
		const { containerEl } = this;
		const s = this.plugin.settings;
		containerEl.empty();

		containerEl.createEl("p", {
			text: "These are the defaults for every block. A block can override them on its fence line, for example: ```abc-solfa solfa=off",
			cls: "setting-item-description",
		});

		new Setting(containerEl)
			.setName("Code blocks to show")
			.setDesc("Choose \"Only abc-solfa\" to keep another ABC plugin for plain ```abc blocks and use ```abc-solfa for tunes with sol-fa and rhythm. With \"Both abc and abc-solfa\", turn any other ABC plugin off. Takes effect after reloading Obsidian.")
			.addDropdown((d) =>
				d
					.addOption("both", "Both abc and abc-solfa")
					.addOption("solfa", "Only abc-solfa")
					.setValue(s.handleAbcBlocks ? "both" : "solfa")
					.onChange((v) => this.save(() => {
						s.handleAbcBlocks = v === "both";
						new Notice("Reload Obsidian to change which code blocks ABC Sol-fa shows.");
					})),
			);

		new Setting(containerEl)
			.setName("Paper")
			.setDesc("Cream or white shows the tune as black ink on paper, in light and dark themes alike. Follow theme draws it in the theme's text colour on the note background.")
			.addDropdown((d) =>
				d
					.addOption("cream", "Cream")
					.addOption("white", "White")
					.addOption("theme", "Follow theme")
					.setValue(s.paper)
					.onChange((v) => this.save(() => (s.paper = v as Paper))),
			);

		new Setting(containerEl)
			.setName("Instrument")
			.setDesc("The instrument tunes are played on. The sounds are recordings of real instruments, downloaded the first time a tune is played.")
			.addDropdown((d) => {
				for (const [k, v] of Object.entries(INSTRUMENTS)) d.addOption(k, v.label);
				d.setValue(s.instrument in INSTRUMENTS ? s.instrument : DEFAULT_SETTINGS.instrument)
					.onChange((v) => this.save(() => (s.instrument = v as Instrument)));
			});

		new Setting(containerEl).setHeading().setName("Layers shown by default");
		new Setting(containerEl)
			.setName("Staff")
			.setDesc("The notated music.")
			.addToggle((t) => t.setValue(s.layers.staff).onChange((v) => this.save(() => (s.layers.staff = v))));
		new Setting(containerEl)
			.setName("Sol-fa")
			.setDesc("Syllables under each note.")
			.addToggle((t) => t.setValue(s.layers.solfa).onChange((v) => this.save(() => (s.layers.solfa = v))));
		new Setting(containerEl)
			.setName("Rhythm sticks")
			.setDesc("Kodály stick notation with rhythm syllables, above the staff or on its own.")
			.addToggle((t) => t.setValue(s.layers.sticks).onChange((v) => this.save(() => (s.layers.sticks = v))));

		new Setting(containerEl)
			.setName("Overall size")
			.setDesc("How large the sol-fa and rhythm are, together. The - and + buttons on each block change this.")
			.addDropdown((d) => {
				for (const v of SIZES) d.addOption(String(v), `${Math.round(v * 100)}%`);
				d.setValue(String(SIZES.includes(s.size) ? s.size : 1))
					.onChange((v) => this.save(() => (s.size = Number(v))));
			});

		new Setting(containerEl)
			.setName("Sol-fa compared with rhythm")
			.setDesc("How large the sol-fa is next to the rhythm syllables when the staff is off. Under the staff the sol-fa has to fit between the notes, so it follows the overall size only.")
			.addDropdown((d) => {
				for (const v of SOLFA_SIZES) d.addOption(String(v), `${Math.round(v * 100)}%`);
				d.setValue(String(SOLFA_SIZES.includes(s.solfaSize) ? s.solfaSize : DEFAULT_SETTINGS.solfaSize))
					.onChange((v) => this.save(() => (s.solfaSize = Number(v))));
			});

		new Setting(containerEl).setHeading().setName("Rhythm");
		new Setting(containerEl)
			.setName("Rhythm syllables")
			.setDesc("Show ta, ti-ti and the other rhythm syllables under the sticks. Turn this off to show the sticks alone.")
			.addToggle((t) => t.setValue(s.rhythmSyllables).onChange((v) => this.save(() => (s.rhythmSyllables = v))));

		new Setting(containerEl).setHeading().setName("Sol-fa");
		new Setting(containerEl)
			.setName("Where do sits")
			.setDesc("Key signature: do is the major tonic of the key signature, so minor tunes are la-based, Dorian tunes re-based and Mixolydian tunes so-based (Kodály practice). Key signature, minor always on la: the same, but Dorian and other minor-sounding modes are la-based too, so a tune in E Dorian has E as la and C sharp as fi. Home note: do is always the tune's home note, with altered syllables such as me and ta. The menu above a tune changes this for that tune alone.")
			.addDropdown((d) =>
				d
					.addOption("key-signature", "Key signature")
					.addOption("la-minor", "Key signature, minor always on la")
					.addOption("mode-final", "Home note")
					.setValue(s.tonicRule)
					.onChange((v) => this.save(() => (s.tonicRule = v as TonicRule))),
			);
		new Setting(containerEl)
			.setName("Syllable style")
			.setDesc("Full words (do re mi) or letters (d r m).")
			.addDropdown((d) =>
				d
					.addOption("full", "Full words")
					.addOption("letters", "Letters")
					.setValue(s.syllableStyle)
					.onChange((v) => this.save(() => (s.syllableStyle = v as SyllableStyle))),
			);
		new Setting(containerEl)
			.setName("Octave marks")
			.setDesc("Mark notes above the main octave with ' and below it with , (for example d' and l,).")
			.addToggle((t) => t.setValue(s.octaveMarks).onChange((v) => this.save(() => (s.octaveMarks = v))));
	}

	private async save(change: () => void) {
		change();
		await this.plugin.saveSettings();
	}
}
