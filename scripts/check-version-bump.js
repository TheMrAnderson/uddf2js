const fs = require("fs");
const { execSync } = require("child_process");

const baseRef = process.env.BASE_REF;
if (!baseRef) {
	console.log("Skipping version bump check: BASE_REF is not set.");
	process.exit(0);
}

const impactfulPrefixes = ["src/", "dist/"];
const impactfulFiles = new Set([
	"package.json",
	"tsconfig.json"
]);

function run(command) {
	return execSync(command, { encoding: "utf8" }).trim();
}

function getChangedFiles() {
	const output = run(`git diff --name-only origin/${baseRef}...HEAD`);
	return output ? output.split("\n").filter(Boolean) : [];
}

function hasImpactfulChanges(files) {
	return files.some((file) => impactfulFiles.has(file) || impactfulPrefixes.some((prefix) => file.startsWith(prefix)));
}

function getBaseVersion() {
	try {
		const basePkg = run(`git show origin/${baseRef}:package.json`);
		return JSON.parse(basePkg).version;
	} catch (error) {
		console.error(`Failed to read package.json from origin/${baseRef}.`);
		throw error;
	}
}

function getHeadVersion() {
	return JSON.parse(fs.readFileSync("package.json", "utf8")).version;
}

const changedFiles = getChangedFiles();
if (!hasImpactfulChanges(changedFiles)) {
	console.log("No publish-impacting changes detected; version bump not required.");
	process.exit(0);
}

const baseVersion = getBaseVersion();
const headVersion = getHeadVersion();

if (baseVersion === headVersion) {
	console.error(`Version bump required: package-impacting files changed, but version is still ${headVersion}.`);
	process.exit(1);
}

console.log(`Version bump check passed: ${baseVersion} -> ${headVersion}`);
