import { readFile } from "node:fs/promises"

const data = JSON.parse(await readFile("data.json", "utf8"))

const fin = {};

for (const [m, v, s] of data) {
    for (const md of s.smods) {
        if (!fin[md.id]) {
            fin[md.id] = []
        }
        fin[md.id].push({
            id: md.id,
            name: md.name,
            version: md.version,
            smods: md,
            description: md.description,
            external_id: v.full_name,
            download_url: v.download_url,
            ref: `ts:${m.full_name}`,
        });
    }
}

console.log(JSON.stringify(fin))
