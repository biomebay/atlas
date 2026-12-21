import { Editor } from "@tiptap/react";
import { afterEach, describe, expect, it } from "vitest";
import {
	applyLink,
	createEditorExtensions,
	isHostnameAllowed,
	removeLink,
	validateLinkUrl,
} from "./editor.model";

const MAIN_DOMAIN = import.meta.env.VITE_MAIN_DOMAIN;
const WIKI_URL = `https://${MAIN_DOMAIN}/wiki`;
const START_URL = `https://${MAIN_DOMAIN}/start`;

const editors: Editor[] = [];

const createEditor = (content = "<p>hello world</p>") => {
	const editor = new Editor({ extensions: createEditorExtensions(), content });
	editors.push(editor);
	return editor;
};

afterEach(() => {
	for (const editor of editors.splice(0)) editor.destroy();
});

describe("link whitelist", () => {
	it("allows the configured project domain and its subdomains", () => {
		expect(isHostnameAllowed(MAIN_DOMAIN)).toBe(true);
		expect(isHostnameAllowed(`volume.${MAIN_DOMAIN}`)).toBe(true);
		expect(isHostnameAllowed("discord.gg")).toBe(true);
	});

	it("rejects foreign hosts", () => {
		expect(isHostnameAllowed("evil.example")).toBe(false);
		expect(isHostnameAllowed("")).toBe(false);
	});
});

describe("validateLinkUrl", () => {
	it("adds the https scheme to a bare host", () => {
		expect(validateLinkUrl(`${MAIN_DOMAIN}/wiki`)).toEqual({ ok: true, url: WIKI_URL });
	});

	it("rejects empty, malformed and unsafe urls", () => {
		expect(validateLinkUrl("   ")).toEqual({ ok: false, reason: "empty" });
		expect(validateLinkUrl("javascript:alert(1)")).toEqual({ ok: false, reason: "protocol" });
		expect(validateLinkUrl("https://evil.example/x")).toEqual({ ok: false, reason: "domain" });
	});
});

describe("applyLink", () => {
	it("links the current selection", () => {
		const editor = createEditor();
		editor.commands.selectAll();

		expect(applyLink(editor, WIKI_URL)).toEqual({
			ok: true,
			url: WIKI_URL,
		});
		expect(editor.getHTML()).toContain(`href="${WIKI_URL}"`);
	});

	it("replaces an existing link instead of stacking marks", () => {
		const editor = createEditor();
		editor.commands.selectAll();

		applyLink(editor, "https://discord.gg/X4x6Unj89g");
		applyLink(editor, START_URL);

		const html = editor.getHTML();
		expect(html).toContain(`href="${START_URL}"`);
		expect(html).not.toContain("discord.gg");
		expect(html.match(/<a /g)).toHaveLength(1);
	});

	it("does not link a disallowed domain", () => {
		const editor = createEditor();
		editor.commands.selectAll();

		expect(applyLink(editor, "https://evil.example/x")).toEqual({ ok: false, reason: "domain" });
		expect(editor.getHTML()).not.toContain("<a");
	});

	it("inserts the url as linked text when nothing is selected", () => {
		const editor = createEditor("<p>text</p>");
		editor.commands.setTextSelection(1);

		expect(applyLink(editor, `${MAIN_DOMAIN}/wiki`).ok).toBe(true);
		expect(editor.getHTML()).toContain(`<a target="_blank" rel="noopener noreferrer nofollow" href="${WIKI_URL}"`);
	});
});

describe("link selection", () => {
	it("unlinks only the selected part of a link", () => {
		const editor = createEditor("<p>hello world</p>");
		editor.commands.selectAll();
		applyLink(editor, WIKI_URL);

		editor.commands.setTextSelection({ from: 1, to: 6 });
		removeLink(editor);

		const html = editor.getHTML();
		expect(html).toContain("hello");
		expect(html.match(/<a /g)).toHaveLength(1);
		expect(html).toMatch(/<a [^>]*> world<\/a>/);
	});

	it("relinks only the selected part when a new url is applied", () => {
		const editor = createEditor("<p>hello world</p>");
		editor.commands.selectAll();
		applyLink(editor, WIKI_URL);

		editor.commands.setTextSelection({ from: 1, to: 6 });
		applyLink(editor, "https://discord.gg/X4x6Unj89g");

		const html = editor.getHTML();
		expect(html).toContain('href="https://discord.gg/X4x6Unj89g"');
		expect(html).toContain(`href="${WIKI_URL}"`);
	});
});

describe("removeLink", () => {
	it("removes the whole link under the cursor", () => {
		const editor = createEditor();
		editor.commands.selectAll();
		applyLink(editor, WIKI_URL);

		// Cursor inside the link, not a selection: extendMarkRange must cover it.
		editor.commands.setTextSelection(3);
		removeLink(editor);

		expect(editor.getHTML()).not.toContain("<a");
		expect(editor.getHTML()).toContain("hello world");
	});
});
