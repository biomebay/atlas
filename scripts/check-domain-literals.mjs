#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const candidates = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
	.split("\0")
	.filter(Boolean);

const scannedExtensions = /\.(ts|tsx|js|jsx|mjs|cjs|css|json|html|xml|txt|yml|yaml)$/i;
const ignoredPaths = [
	/^scripts\/check-domain-literals\.mjs$/,
	/(^|\/)dist\//,
	/(^|\/)\.next\//,
	/(^|\/)node_modules\//,
	/(^|\/)paraglide\//,
];
const domainPattern = /fasberry\.(?:fun|su)|biomebay\.gg/g;
const violations = [];

for (const file of candidates) {
	if (!scannedExtensions.test(file) || ignoredPaths.some((path) => path.test(file))) continue;

	let content;
	try {
		content = readFileSync(file, "utf8");
	} catch {
		continue;
	}

	for (const match of content.matchAll(domainPattern)) {
		const line = content.slice(0, match.index).split("\n").length;
		violations.push(`${file}:${line}: ${match[0]}`);
	}
}

if (violations.length > 0) {
	console.error("Hardcoded project domains found; use the configured URL env vars instead:");
	for (const violation of violations) console.error(`  ${violation}`);
	process.exit(1);
}

console.log("domain literals: clean");
