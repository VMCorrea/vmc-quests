import {empty, project} from "./model.mjs";

export const ID = "vmc-quests";
export const get = key => game.settings.get(ID, key);
export const set = (key, value) => game.settings.set(ID, key, value);
const packId = "world.vmc-quests";
const ownership = {PLAYER: "NONE", TRUSTED: "NONE", ASSISTANT: "OWNER", GAMEMASTER: "OWNER"};

function check(pack) {
  if (pack.documentName !== "JournalEntry" || pack.locked ||
      ["PLAYER", "TRUSTED"].some(role => pack.ownership[role] !== "NONE")) throw Error("permissions");
}

// A world setting is readable by players. Only the filtered projection belongs there.
async function record(create) {
  if (!game.user.isGM) throw Error("permissions");
  let pack = game.packs.get(packId);
  if (!pack && create) {
    pack = await foundry.documents.collections.CompendiumCollection.createCompendium({
      name: ID, label: "VMC Quests", type: "JournalEntry", ownership
    });
    await pack.configure({ownership});
  }
  if (!pack) return;
  check(pack);
  const entry = pack.index.find(d => d.name === ID);
  if (entry) return pack.getDocument(entry._id);
  if (pack.index.size) throw Error("permissions");
  if (create) return pack.documentClass.create({name: ID}, {pack: pack.collection});
}

export async function read() {
  if (!game.user.isGM) return get("public");
  const doc = await record(false);
  const raw = doc?.getFlag(ID, "data");
  if (!raw && get("public").revision) throw Error("missing");
  return raw ? JSON.parse(raw) : empty();
}

export async function save(data) {
  const doc = await record(true);
  const current = JSON.parse(doc.getFlag(ID, "data") || "{}");
  if (current.revision !== data.revision) throw Error("conflict");
  data.revision = foundry.utils.randomID();
  await doc.setFlag(ID, "data", JSON.stringify(data));
  await publish(data);
}

export async function publish(data) {
  if (game.user.isGM && data.revision !== get("public").revision) {
    await set("public", {...project(data), revision: data.revision});
  }
}
