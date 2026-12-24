import {get, set} from "./storage.mjs";
import {btn, check, objectives, t, title} from "./view.mjs";

export const defaults = {pins: [], collapsed: [], width: 290, opacity: 85};
export const prefs = () => get("tracker");
export const change = update => set("tracker", {...prefs(), ...update});
export const toggle = (key, id) => change({[key]: prefs()[key].includes(id) ?
  prefs()[key].filter(v => v !== id) : [...prefs()[key], id]});

export function settings() {
  const p = prefs();
  return ["hide", "hideDone", "hideFail", "lock"].map(k => check(k, p[k])).join("") +
    `<label>${t("width")}<input name="width" type="range" min="200" max="500" value="${p.width}"></label>
    <label>${t("opacity")}<input name="opacity" type="range" min="20" max="100" value="${p.opacity}"></label>
    ${btn("reset")}`;
}

export function track(open) {
  document.getElementById("vq-tracker")?.remove();
  const p = prefs();
  const list = get("public").quests.filter(q => q.state === "active" && p.pins.includes(q.id));
  if (p.hide || !list.length) return;
  const root = document.createElement("aside");
  root.id = "vq-tracker";
  root.className = "vq";
  root.style.width = p.width + "px";
  root.style.backgroundColor = `rgba(19,24,32,${p.opacity / 100})`;
  root.innerHTML = `<header class="vq-row"><strong>${t("tracker")} · ${list.length}</strong>
    ${btn("settings","gear")}${btn("expand",p.min ? "plus" : "minus")}</header>` +
    (p.min ? "" : list.map(q => `<section><div class="vq-row">
      ${btn("expand",p.collapsed.includes(q.id) ? "chevron-right" : "chevron-down",q.id)}
      <button data-action="open" data-id="${q.id}">${title(q)}</button>${btn("unpin","xmark",q.id)}</div>
      ${p.collapsed.includes(q.id) ? "" : objectives(q,p)}</section>`).join(""));
  document.body.append(root);
  const place = (x,y) => {
    root.style.left = Math.max(0, Math.min(x, innerWidth - root.offsetWidth)) + "px";
    root.style.top = Math.max(0, Math.min(y, innerHeight - root.offsetHeight)) + "px";
  };
  place(p.x ?? innerWidth - p.width - 340, p.y ?? 80);
  root.onpointerdown = e => {
    if (p.lock || !e.target.closest("header") || e.target.closest("button")) return;
    root.setPointerCapture(e.pointerId);
    const dx = e.clientX - root.offsetLeft;
    const dy = e.clientY - root.offsetTop;
    root.onpointermove = event => place(event.clientX - dx, event.clientY - dy);
    root.onlostpointercapture = () => {
      root.onpointermove = null;
      change({x: root.offsetLeft, y: root.offsetTop});
    };
  };
  root.onclick = e => {
    const b = e.target.closest("button");
    if (!b) return;
    const {action, id} = b.dataset;
    if (action === "expand") return id ? toggle("collapsed",id) : change({min: !p.min});
    if (action === "unpin") return toggle("pins",id);
    open(id || "settings");
  };
}
