// Tests für den Helfer-Worker mit nachgebautem fetch (ohne echten Gemini-Aufruf)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import worker, { buildPrompt } from "../worker/worker.js";

const data = JSON.parse(readFileSync(new URL("../data/steckbriefe.json", import.meta.url)));
let geminiCalls = [];
globalThis.fetch = async (url, opts) => {
  url = String(url);
  if (url.endsWith("steckbriefe.json")) return new Response(JSON.stringify(data));
  if (url.includes("generativelanguage.googleapis.com")) {
    geminiCalls.push({ url, opts });
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"art":"loesung","verweis":"M1","text":"Nutze die US-ROM.","schritte":["US-ROM verwenden"],"frage":null}' }] } }] }));
  }
  throw new Error("unerwartet: " + url);
};
const env = { GEMINI_API_KEY: "test-key" };
const ORIGIN = "https://teddytang0206.github.io";
const req = (body, origin = ORIGIN, ip = "1.1.1.1") => new Request("https://w.example/", {
  method: "POST", headers: { "Content-Type": "application/json", Origin: origin, "CF-Connecting-IP": ip }, body: JSON.stringify(body) });

let r = await worker.fetch(req({ id: "minish-cap", frage: "Texte fehlen, deutsche ROM", lang: "de" }), env);
assert.equal(r.status, 200); assert.match((await r.json()).text, /"verweis":"M1"/);
assert.equal(r.headers.get("Access-Control-Allow-Origin"), ORIGIN);
assert.equal(geminiCalls[0].opts.headers["x-goog-api-key"], "test-key");
assert.ok(!geminiCalls[0].url.includes("test-key"), "Key nicht in der URL");
const sent = JSON.parse(geminiCalls[0].opts.body).contents[0].parts[0].text;
assert.match(sent, /tmc-android/); assert.match(sent, /FRAGE:\nTexte fehlen/);

r = await worker.fetch(req({ id: "minish-cap", frage: "x" }, "https://evil.example"), env); assert.equal(r.status, 403);
r = await worker.fetch(req({ id: "gibt-es-nicht", frage: "x" }), env); assert.equal(r.status, 404);
r = await worker.fetch(req({ id: "minish-cap", frage: "   " }), env); assert.equal(r.status, 400);
r = await worker.fetch(new Request("https://w.example/", { method: "GET", headers: { Origin: ORIGIN } }), env); assert.equal(r.status, 405);
r = await worker.fetch(new Request("https://w.example/", { method: "OPTIONS", headers: { Origin: ORIGIN } }), env); assert.equal(r.status, 204);
r = await worker.fetch(req({ id: "minish-cap", frage: "x" }, ORIGIN, "2.2.2.2"), {}); assert.equal(r.status, 503);

// Begrenzung: die 7. Frage in einer Minute von derselben IP wird abgelehnt
let last;
for (let i = 0; i < 7; i++) last = await worker.fetch(req({ id: "minish-cap", frage: "Frage " + i }, ORIGIN, "3.3.3.3"), env);
assert.equal(last.status, 429);

// Englischer Prompt
assert.match(buildPrompt(data.find(e => e.id === "minish-cap"), "help", "en"), /English/);
console.log("worker.test: alle Tests bestanden");
