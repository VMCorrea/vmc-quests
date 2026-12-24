import {empty, move, removeBoard, section, states} from "./model.mjs";
import {ID, get, set, read, save, publish} from "./storage.mjs";
import {btn, category, details, esc, localizeCard, option, picture, t, title} from "./view.mjs";
import {collect, editAction, editor} from "./editor.mjs";
import {change, defaults, prefs, settings, toggle, track} from "./tracker.mjs";

const gm = () => game.user.isGM;
const find = (items, id) => items.find(item => item.id === id);
const uid = () => foundry.utils.randomID();
const report = error => {
  console.error(ID, error);
  ui.notifications.error(t(game.i18n.has("VMCQ." + error.message) ? error.message : "error"));
};

function tile(data, q) {
  const total = q.objectives.length;
  const done = q.objectives.filter(o => o.status === "complete").length;
  return `<button class="vq-tile" draggable="${gm()}" data-action="details" data-id="${q.id}">
    ${picture(q.image)}<span>${category(data,q)}<strong>${title(q)}</strong>
    ${q.location ? esc(q.location) : ""}
    ${total ? `<small>${done}/${total} · ${t("objectives")}</small><progress max="${total}" value="${done}"></progress>` : ""}
    </span></button>`;
}

function actions(data, q) {
  if (q.state === "trash") return btn("restore");
  const isPublic = find(get("public").quests, q.id);
  const pin = prefs().pins.includes(q.id) ? "unpin" : "pin";
  let html = q.state === "active" ? btn(pin) : "";
  if (!gm()) return html;
  html += btn("edit", "pen", q.id);
  if (isPublic) html += btn("show","eye") + btn("chat","comment");
  if (q.state !== "active") html += btn("activate");
  else html += btn("finish") + btn("lose");
  if (q.state !== "board" && find(data.boards, q.board)) html += btn("back");
  return html + `<select name="move">${option("",t("move"))}
    ${q.state === "archive" ? "" : option("archive",t("archive"))}
    ${data.boards.filter(b => b.id !== section(q)).map(b => option(b.id,b.title)).join("")}
    </select>` + btn("trash","trash","","delete");
}

class Log extends foundry.applications.api.ApplicationV2 {
  static DEFAULT_OPTIONS = {id: "vmc-quests", classes: ["vq"], window: {title: "VMC Quests", resizable: true},
    position: {width: 900, height: 660}};
  tab = "active";
  kind = "quests";

  async _renderHTML() {
    const data = this.data;
    const board = find(data.boards, this.tab);
    const q = find(data.quests, this.selected);
    const list = data.quests.filter(q => section(q) === this.tab);
    const nav = (id, label = t(id)) => `<button data-action="nav" data-id="${id}" class="${this.tab === id ? "chosen" : ""}">
      ${esc(label)} <small>${data.quests.filter(q => section(q) === id).length}</small></button>`;
    const manage = (kind,id) => btn(kind,"pen",id,"edit") + btn("delete","trash",id);
    const sidebar = `<nav><h4>${t("quests")}</h4>${states.map(k => nav(k)).join("")}
      <h4>${t("boards")}${gm() ? btn("boards","plus","","add") : ""}</h4>
      ${data.boards.map(b => nav(b.id, (b.visible === false ? "🔒 " : "") + (b.icon || "") + " " + b.title)).join("")}
      ${gm() ? `<h4>${t("private")}</h4>${nav("archive")}${nav("trash")}${btn("categories")}` : ""}
      ${btn("settings")}</nav>`;
    let body;
    if (this.draft || this.page === "settings") {
      body = `<h2>${t(this.draft ? this.kind : "settings")}</h2>
        ${this.draft ? editor(this.kind,data,this.draft) : settings()}
        <footer>${btn("cancel")}${btn("save")}</footer>`;
    } else if (this.page === "categories") {
      body = `<h2>${t("categories")} ${btn("category","plus","","add")}</h2>` +
        data.categories.map(c => `<div class="vq-row">${category(data,{category:c.id})}
          ${manage("category",c.id)}</div>`).join("");
    } else if (q) {
      body = `<div class="vq-row">${btn("cancel","arrow-left","", "close")}${actions(data,q)}</div>${details(data,q)}`;
    } else {
      const cards = !prefs().list;
      body = `<div class="vq-row"><h2>${board ? esc(board.title) : t(this.tab)}</h2>
        ${board && gm() ? btn("earlier","arrow-up",board.id,"up") + btn("later","arrow-down",board.id,"down") + manage("boards",board.id) : ""}
        ${gm() && !["trash","done","failed"].includes(this.tab) ? btn("new") : ""}</div>
        ${board ? picture(board.image) + esc(board.description) : ""}
        <div class="vq-row"><input type="search" placeholder="${t("search")}">
        <select name="filter">${option("",t("categories"))}${data.categories.map(c => option(c.id,c.title)).join("")}</select>
        ${btn("cards","table-cells-large")}${btn("list","list")}</div>
        <div class="vq-grid ${cards ? "" : "vq-list"}">${list.map(q => tile(data,q)).join("") || t("empty")}</div>`;
    }
    return `<div class="vq-layout">${this.draft ? sidebar.replace("<nav>","<nav inert>") : sidebar}<main>${body}</main></div>`;
  }

  _replaceHTML(html, root) {
    root.innerHTML = html;
    if (gm()) {
      root.ondragstart = e => {
        const tile = e.target.closest(".vq-tile");
        if (tile) e.dataTransfer.setData("application/vmc-quest",tile.dataset.id);
      };
      root.ondragover = e => {
        if (e.target.closest(".vq-tile")) e.preventDefault();
      };
      root.ondrop = e => {
        const tile = e.target.closest(".vq-tile");
        const id = e.dataTransfer.getData("application/vmc-quest");
        if (!tile || !id || this.busy || id === tile.dataset.id) return;
        e.preventDefault();
        const next = structuredClone(this.data);
        const q = find(next.quests,id);
        const target = find(next.quests,tile.dataset.id);
        if (!q || !target || section(q) !== section(target)) return;
        const index = next.quests.indexOf(target);
        next.quests.splice(next.quests.indexOf(q),1);
        next.quests.splice(index,0,q);
        this.busy = true;
        save(next).then(() => {
          this.data = next;
          return this.render();
        }).catch(report).finally(() => { this.busy = false; });
      };
    }
    root.onclick = e => {
      const button = e.target.closest("button[data-action][data-id]");
      if (!button || this.busy) return;
      this.busy = true;
      this.act(button.dataset.action, button.dataset.id, root, button).catch(report).finally(() => { this.busy = false; });
    };
    root.oninput = e => {
      if (!e.target.matches('[type="search"],[name="filter"]')) return;
      const term = root.querySelector('[type="search"]').value.toLowerCase();
      const filter = root.querySelector('[name="filter"]').value;
      for (const tile of root.querySelectorAll(".vq-tile")) {
        const q = find(this.data.quests,tile.dataset.id);
        tile.hidden = Boolean((filter && q.category !== filter) ||
          ![q.title,q.location,q.tags].join(" ").toLowerCase().includes(term));
      }
    };
    root.onchange = e => {
      if (e.target.name !== "move" || !e.target.value || !gm() || this.busy) return;
      this.busy = true;
      this.act("move",e.target.value,root).catch(report).finally(() => { this.busy = false; });
    };
  }

  async act(action,id,root,button) {
    const data = this.data;
    const q = find(data.quests,this.selected);
    const setting = this.page === "settings";
    if (action === "nav") this.tab = id;
    else if (action === "details") this.selected = id;
    else if (action === "settings") this.page = action;
    else if (action === "reset" && setting) return change({x:null,y:null});
    else if (action === "save" && setting) {
      const update = {};
      for (const el of root.querySelectorAll("input")) update[el.name] = el.type === "range" ? el.valueAsNumber : el.checked;
      await change(update);
    } else if (["list","cards"].includes(action)) await change({list:action === "list"});
    else if (["pin","unpin"].includes(action)) await toggle("pins",q.id);
    else if (action !== "cancel") {
      if (!gm()) return;
      if (["add","up","down","remove","browse"].includes(action)) return editAction(action,button,id);
      if (action === "categories") this.page = action;
      else if (["new","edit","boards","category"].includes(action)) {
        this.kind = ({boards:"boards",category:"categories"})[action] || "quests";
        this.draft = find(data[this.kind],id) ?? {id:uid()};
        if (action === "new") Object.assign(this.draft,{state:"archive",objectives:[],rewards:[]});
        if (action === "new" && this.tab === "active") move(data,this.draft,"active");
        if (action === "new" && find(data.boards,this.tab)) move(data,this.draft,this.tab);
        this.page = null;
        return this.render();
      } else if (["show","chat"].includes(action)) {
        const shared = get("public");
        const visible = find(shared.quests,q.id);
        if (!visible) return;
        if (action === "show") return set("show",{id:q.id,nonce:uid()});
        return ChatMessage.create({content:details(shared,visible)});
      } else {
        const next = structuredClone(data);
        const target = find(next.quests,this.selected);
        if (action === "earlier" || action === "later") {
          const i = next.boards.findIndex(b => b.id === id);
          const j = i + (action === "earlier" ? -1 : 1);
          if (!next.boards[j]) return;
          [next.boards[i],next.boards[j]] = [next.boards[j],next.boards[i]];
        } else if (action === "save") {
          const item = collect(root,this.kind,this.draft);
          if (!item) return;
          const existing = find(next[this.kind],item.id);
          if (existing) Object.assign(existing,item);
          else next[this.kind].push(item);
          if (this.kind === "quests") this.tab = section(item);
          if (this.kind === "boards") this.tab = item.id;
        } else if (action === "delete" || action === "trash") {
          if (!await foundry.applications.api.DialogV2.confirm({window:{title:t("delete")},content:t("confirm")})) return;
          if (action === "trash") move(next,target,"trash");
          else if (this.page === "categories") {
            next.categories = next.categories.filter(c => c.id !== id);
            for (const quest of next.quests) if (quest.category === id) quest.category = "";
          } else {
            removeBoard(next,id);
            this.tab = "archive";
          }
        } else {
          move(next,target,action === "move" ? id :
            ({activate:"active",finish:"done",lose:"failed",back:"board",restore:"restore"})[action]);
        }
        await save(next);
        this.data = next;
        if (this.kind === "categories" && this.draft) this.page = "categories";
      }
    }
    if (["nav","cancel","save"].includes(action)) {
      this.draft = null;
      if (this.page !== "categories" || action !== "save") this.page = null;
    }
    if (!["details","pin","unpin"].includes(action)) this.selected = null;
    return this.render();
  }
}

let log;
async function openLog(id) {
  const data = await read();
  if (gm()) await publish(data);
  log ??= new Log();
  if (log.rendered && log.draft) return log.bringToFront();
  log.data = data;
  log.draft = null;
  log.page = id === "settings" ? id : null;
  const q = find(data.quests,id);
  log.selected = q?.id;
  log.tab = q ? section(q) : "active";
  await log.render({force:true});
  log.bringToFront();
}

function refresh() {
  track(id => openLog(id).catch(report));
  if (!log?.rendered || log.draft || log.busy || log.page === "settings") return;
  read().then(data => {
    log.data = data;
    if (![...states,"archive","trash"].includes(log.tab) && !find(data.boards,log.tab)) log.tab = "active";
    return log.render();
  }).catch(report);
}

Hooks.once("init", () => {
  const register = (key,scope,value,onChange) => game.settings.register(ID,key,
    {scope,type:Object,default:value,config:false,onChange});
  register("public","world",empty(),refresh);
  register("tracker","user",defaults,() => track(id => openLog(id).catch(report)));
  register("show","world",{},value => {
    if (!gm() && find(get("public").quests,value.id)) openLog(value.id).catch(report);
  });
});
Hooks.once("ready", () => {
  if (gm()) read().then(publish).catch(report);
  refresh();
  window.addEventListener("resize",() => track(id => openLog(id).catch(report)));
});
Hooks.on("getSceneControlButtons", controls => {
  const tools = controls.tokens?.tools;
  if (tools) tools[ID] = {name:ID,title:"VMC Quests",icon:"fa-solid fa-book-open",
    order:Object.keys(tools).length + 1,button:true,onChange:() => openLog().catch(report)};
});

Hooks.on("renderChatMessageHTML", (_message, html) => localizeCard(html));
