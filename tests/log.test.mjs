import test from "node:test";
import assert from "node:assert/strict";
import {read, save} from "../scripts/storage.mjs";
import {empty} from "../scripts/model.mjs";

const hooks = {};
const values = new Map();
const configs = {};
const packs = new Map();
let log, raw, serial = 0;
globalThis.Hooks = {on:(key,fn) => hooks[key] = fn, once:(key,fn) => hooks[key] = fn};
globalThis.game = {
  user:{isGM:true}, packs, i18n:{localize:key => key,has:() => false},
  settings:{
    register(ns,key,config) {
      configs[key] = config;
      values.set(key,config.default);
    },
    get:(ns,key) => values.get(key),
    set(ns,key,v) {
      values.set(key,v);
      configs[key].onChange(v);
    }
  }
};
globalThis.document = {
  getElementById:() => null,
  createElement:() => ({content:{querySelectorAll:() => []}})
};
globalThis.foundry = {
  utils:{randomID:() => "id" + ++serial},
  applications:{api:{ApplicationV2:class {
    async render() {
      log = this;
      this.html = await this._renderHTML();
    }
    bringToFront() {}
  }}},
  documents:{collections:{CompendiumCollection:{
    async createCompendium({ownership,type}) {
      const doc = {getFlag:() => raw,setFlag:(ns,key,value) => raw = value};
      const pack = {ownership,documentName:type,index:[],configure() {},getDocument:() => doc,
        documentClass:{create(entry) { pack.index.push(entry); return doc; }}};
      packs.set("world.vmc-quests",pack);
      return pack;
    }
  }}}
};
await import("../scripts/main.mjs");
hooks.init();
const controls = {tokens:{tools:{}}};
hooks.getSceneControlButtons(controls);
const open = controls.tokens.tools["vmc-quests"].onChange;

test("GM can publish, activate, share safely and send back. Player can only read", async () => {
  assert.equal(configs.tracker.scope,"user");
  await open();
  await log.act("new");
  assert.match(log.html,/prose-mirror/);
  await log.act("cancel");
  const data = empty();
  data.boards.push({id:"board1",title:"Town",visible:true});
  data.quests.push({id:"quest1",state:"board",board:"board1",title:"Rescue",notes:"classified",
    visible:{title:true},objectives:[],rewards:[{text:"classified",visible:false}]});
  await save(data);
  await open();
  await log.act("nav","board1");
  assert.match(log.html,/Rescue/);
  await log.act("details","quest1");
  assert.match(log.html,/classified/);
  await log.act("activate");
  assert.doesNotMatch(log.html,/Rescue/);
  await log.act("nav","active");
  await log.act("details","quest1");
  let chat;
  globalThis.ChatMessage = {create:({content}) => chat = content};
  await log.act("chat");
  assert.match(chat,/Rescue/);
  assert.doesNotMatch(chat,/classified/);
  await log.act("show");
  assert.equal(values.get("show").id,"quest1");
  await log.act("back");
  assert.equal((await read()).quests[0].state,"board");
  await assert.rejects(save(data),/conflict/);
  game.user.isGM = false;
  await open();
  await log.act("nav","board1");
  await log.act("details","quest1");
  assert.match(log.html,/Rescue/);
  assert.doesNotMatch(log.html,/classified|VMCQ.archive|data-action="edit"/);
  await log.act("activate");
  assert.equal((await read()).quests[0].state,"board");
  await assert.rejects(save(data),/permissions/);
  game.user.isGM = true;
  packs.get("world.vmc-quests").ownership.PLAYER = "OBSERVER";
  await assert.rejects(read(),/permissions/);
});
