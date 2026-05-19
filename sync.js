import { writeFile, rm } from "node:fs/promises"
import { spawn } from 'node:child_process';
import { checkMod } from "./parser.js"

async function unzip(zip, dir) {
	const child = spawn("unzip", [zip, "-d", dir]);

	child.stdout.pipe(process.stdout);
	child.stderr.pipe(process.stderr);

	const exitCode = await new Promise((resolve) => {
		child.on('close', resolve);
	});

	if (exitCode !== 0) {
		throw new Error(`Process exited with code ${exitCode}`);
	}

	return { exitCode };
} 

const valid = [];
const blacklist = ["ebkr-r2modman", "Kesomannen-GaleModManager"];

async function updateIndex() {
	const data = await fetch("https://thunderstore.io/c/balatro/api/v1/package")

	if (!data.ok) throw new Error("not ok");

	const json = await data.json();

	await rm("test.zip", {force: true, recursive: true});
	await rm("test", {force: true, recursive: true});
	for (const m of json) {
		if (blacklist.includes(m.full_name)) continue;
		for (const v of m.versions) {
			try {
				console.log("downloader");
				const mod = await fetch(v.download_url);
				console.log("writer");
				await writeFile("test.zip", Buffer.from(await mod.arrayBuffer()))
				console.log("unzipper");
				await unzip("test.zip", "test")
				let modInfo 
				try {
					modInfo = checkMod("test");
				} catch (e) {}
				if (!modInfo) console.log(`${m.full_name} v${v.version_number} doesn't appear to be a valid mod.`);
				else valid.push([m, v, modInfo]);
			} catch(e) {
				console.log(e)
			} finally {
				console.log("finallyer");
				await rm("test.zip", {force: true, recursive: true});
				await rm("test", {force: true, recursive: true});
			}
		}
	}
	return json
}

await updateIndex();

console.log(JSON.stringify(valid))
