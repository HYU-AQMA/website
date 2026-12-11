import { readFile, rename, rm, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { fetchWorks, mergePublications } from "./openalex.mjs";

const folder = new URL("../public/data/", import.meta.url);
async function readData(filename, variable) {
  const text = (await readFile(new URL(filename, folder), "utf8")).trim();
  const marker = "window." + variable + " = ";
  const start = text.indexOf(marker);
  if (start < 0 || !text.endsWith(";")) throw new Error("Invalid data file: " + filename);
  return JSON.parse(text.slice(start + marker.length, -1));
}
function request(input, options) {
  const url = new URL(input);
  const headers = new Headers(options.headers);
  if (url.origin === "https://api.openalex.org" && process.env.OPENALEX_API_KEY) {
    headers.set("Authorization", "Bearer " + process.env.OPENALEX_API_KEY);
  }
  return fetch(url,{...options,headers,redirect:"manual"});
}
const [archive, previous, works] = await Promise.all([
  readData("publications.js", "AQMA_PUBLICATIONS"),
  readData("publication-updates.js", "AQMA_PUBLICATION_UPDATES"),
  fetchWorks(request)
]);
if (!Array.isArray(archive) || !archive.length || !Array.isArray(previous.papers) || !previous.dates) {
  throw new Error("Incomplete archive; keep the published copy.");
}
const {snapshot,added,revised} = mergePublications(archive, previous, works, new Date().toISOString());
const output = new URL("publication-updates.js", folder);
const temp = new URL("." + randomUUID() + ".tmp", folder);
try {
  await writeFile(temp, "window.AQMA_PUBLICATION_UPDATES = " + JSON.stringify(snapshot) + ";\n", {flag:"wx"});
  await rename(temp, output);
} finally {
  await rm(temp, {force:true});
}
console.log(JSON.stringify({checked:snapshot.checkedAt,added,revised,archived:archive.length+snapshot.papers.length}));
