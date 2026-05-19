import { readdirSync, statSync, readFileSync } from "node:fs";
import { join as pathJoin, basename, extname, dirname } from "node:path";

function recurseFS(path, handler, depth = 0) {
    const stat = statSync(path);
    if (stat.isFile()) {
        return [handler(path, depth)];
    }
    const files = readdirSync(path);
    return files.flatMap(f => recurseFS(pathJoin(path, f), handler, depth + 1)).filter(v => v !== undefined);
}

const jsonMetadataFields = {
    id: "string",
    author: "object",
    name: "string",
    description: "string",
    prefix: "string",
    main_file: "string",
};

function checkSMODSMetadata(path, depth) {
    const ext = extname(path);
    if (ext === ".lua") {
        return {type: "lua", path, depth};
    } else if (ext === ".json") {
        return {type: "json", path, depth};
    }
}

function checkLovelyMetadata(path, depth) {
    const base = basename(path);
    if (depth === 1 && base === "lovely.toml") {
        return [path, depth];
    }
    const ext = extname(path);
    const dir = basename(dirname(path));
    if (depth === 2 && dir === "lovely" && ext === ".toml") {
        return [path, depth];
    }
}

function checkJSONMetadataFile(path) {
    let f = readFileSync(path, "utf8");
    try {
        f = JSON.parse(f);
    } catch (e) {
        return false
    }
    return Object.entries(jsonMetadataFields).every(([key, type]) => typeof f[key] === type);
}

function checkLuaMetadata(path) {
    let f = readFileSync(path, "utf8");
    f = f.replaceAll("\r\n", "\n");
    return f.startsWith("--- STEAMODDED HEADER\n"); // TODO: Does this need to be more verbose?
}

function getSteamoddedMetadata(path) {
    const files = recurseFS(path, checkSMODSMetadata);
    if (!files.length) return false;
    const res = [];
    for (const file of files) {
        if (file.type === "json") {
            if (checkJSONMetadataFile(file.path)) {
                res.push(file.path);
            }
        } else if (file.type === "lua") {
            if (checkLuaMetadata(file.path)) {
                res.push(file.path);
            }
        }
    }
    return res;
}

function getLovelyMetadata(path) {
    return recurseFS(path, checkLovelyMetadata);
}

function parseJSONMetadata(path) {
    let f = readFileSync(path, "utf8");
    const d = JSON.parse(f);

        return {
            ...d,
            type: "JSON",
            id: d.id,
            version: d.version,
        }
}

function parseHeaderMetadata(path) {
    const f = readFileSync(path, "utf8");

    const id = f.match(/--- MOD_ID: ([^ \n]+)\n/)?.[1]
    const name = f.match(/--- MOD_NAME: ([^ \n]+)\n/)?.[1]
    const version = f.match(/--- VERSION: (.+?)\n/)?.[1]
    const deps = f.match(/--- (?:DEPENDENCIES|DEPS|DEPENDS): \[(.+?)\]/)?.[1]?.split(",").map(d => d.trim().match(/(^.*?)[<>]/)?.[1])
    const description = f.match(/--- MOD_DESCRIPTION: ([^ \n]+)\n/)?.[1]

    return {
        type: "header",
        id,
        name,
        version,
        description,
        path,
        deps,
    }
}

function parseSteamoddedMetadata(path) {
    const ext = extname(path);

    if (ext === ".json") return parseJSONMetadata(path);
    else if (ext === ".lua") return parseHeaderMetadata(path);
    else throw new Error("weird metadata bro");
}

function checkMod(path) {
    const lovely = getLovelyMetadata(path) || [];
    let smods = getSteamoddedMetadata(path) || [];

    if (!lovely.length && !lovely.length) throw new Error("Mod doesn't seem valid (no signs of lovely or smods anywhere)");

    smods = smods.map(parseSteamoddedMetadata);

    return {smods, lovely}
}

//console.log(getSteamoddedMetadata("./repos/debugplus"));
//console.log(getSteamoddedMetadata("./repos/jammod"));
//console.log(getLovelyMetadata("./repos/debugplus"));
//console.log(getLovelyMetadata("./repos/jammod"));

// console.log(checkMod("./repos/debugplus").smods);
// console.log(checkMod("./repos/cryptid").smods);
// console.log(checkMod("./repos/jammod").smods);

export {
    getSteamoddedMetadata,
    checkMod,
    getLovelyMetadata,
}
