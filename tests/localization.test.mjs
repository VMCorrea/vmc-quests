import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {btn, details, localizeCard} from "../scripts/view.mjs";

const json = path => JSON.parse(readFileSync(new URL("../" + path, import.meta.url), "utf8"));
const languages = Object.fromEntries(json("module.json").languages.map(({lang, path}) => [lang, json(path).VMCQ]));

test("English and Brazilian Portuguese have matching, nonempty translations", () => {
  assert.deepEqual(Object.keys(languages.en).sort(), Object.keys(languages["pt-BR"]).sort());
  for (const labels of Object.values(languages)) {
    for (const value of Object.values(labels)) assert.ok(value.trim());
  }
});

test("buttons and shared cards follow the reader's language and preserve quest text", () => {
  let lang = "en";
  globalThis.game = {i18n:{localize:key => languages[lang][key.slice(5)]}};
  globalThis.document = {createElement:() => ({content:{querySelectorAll:() => []}})};
  const html = details({categories:[]}, {
    title:"Ingredientes para Drusilla",contact:"Drusilla",objectives:[],rewards:[]
  });
  assert.match(btn("pin"),/>Track</);
  assert.match(html,/Ingredientes para Drusilla/);
  assert.match(html,/Quest giver/);
  const labels = [...html.matchAll(/data-vq-label="(\w+)"/g)].map(([,vqLabel]) => ({dataset:{vqLabel}}));
  lang = "pt-BR";
  localizeCard({querySelectorAll:() => labels});
  assert.match(btn("pin"),/>Rastrear</);
  assert.deepEqual(labels.map(el => el.textContent), ["Contratante"]);
});
