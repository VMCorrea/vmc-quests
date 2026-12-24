export const t = key => game.i18n.localize("VMCQ." + key);
export const esc = value => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
export const btn = (action, icon = "", id = "", label = action) =>
  `<button type="button" data-action="${action}" data-id="${esc(id)}" title="${t(label)}" aria-label="${t(label)}">${icon ? `<i class="fa-solid fa-${icon}"></i>` : t(label)}</button>`;
export const option = (value, label, selected) =>
  `<option value="${esc(value)}" ${selected === value ? "selected" : ""}>${esc(label)}</option>`;
export const title = q => esc(q.title || t("unknown"));
export const picture = path => path ? `<img src="${esc(path)}" alt="">` : "";
export const check = (key, value, label = key) =>
  `<label class="vq-check"><input name="${key}" type="checkbox" ${value ? "checked" : ""}>${t(label)}</label>`;

export function category(data, q) {
  const c = data.categories.find(c => c.id === q.category);
  if (!c) return "";
  const color = /^#[\da-f]{6}$/i.test(c.color) ? c.color : "#84cdbc";
  return `<small style="color:${color}">${esc(c.icon)} ${esc(c.title)}</small>`;
}

// Chat stores a snapshot. Translate only its interface labels on each client.
const label = key => `<span data-vq-label="${key}">${esc(t(key))}</span>`;

export function localizeCard(root) {
  for (const el of root.querySelectorAll(".vq-detail [data-vq-label]")) {
    el.textContent = t(el.dataset.vqLabel);
  }
}

export function objectives(q, prefs = {}) {
  return q.objectives.filter(o => !(prefs.hideDone && o.status === "complete") &&
    !(prefs.hideFail && o.status === "fail")).map(o =>
    `<div class="vq-${o.status}">${{pending:"○", complete:"✓", fail:"✕"}[o.status]}
    ${esc(o.text)} ${o.total > 1 ? `(${o.current}/${o.total})` : ""}
    ${o.optional ? `<small>· ${label("optional")}</small>` : ""} ${o.visible === false ? "🔒" : ""}</div>`).join("");
}

// Keep basic editor formatting without accepting active HTML in the log or chat.
export function rich(value) {
  const template = document.createElement("template");
  template.innerHTML = value || "";
  for (const el of template.content.querySelectorAll("*")) {
    if (!/^(P|BR|STRONG|EM|U|S|B|I|OL|UL|LI|H[1-6]|BLOCKQUOTE|HR|CODE|PRE)$/.test(el.tagName)) {
      el.replaceWith(...el.childNodes);
    } else for (const a of [...el.attributes]) el.removeAttribute(a.name);
  }
  return template.innerHTML;
}

export function details(data, q) {
  const line = (key, value) => value ? `<p><b>${label(key)}</b> · ${value}</p>` : "";
  return `<article class="vq-detail">${picture(q.image)}<h2>${q.title ? title(q) : label("unknown")}</h2>${category(data,q)}
    ${rich(q.description)}
    ${["level", "contact", "location", "tags"].map(k => line(k, esc(q[k]))).join("")}
    ${q.objectives.length ? `<h3>${label("objectives")}</h3>${objectives(q)}` : ""}
    ${q.rewards.length ? `<h3>${label("rewards")}</h3>` : ""}
    ${q.rewards.map(r => `<p>${picture(r.image)} ${r.amount} × ${esc(r.text)} ${r.visible === false ? "🔒" : ""}</p>`).join("")}
    ${line("notes", esc(q.notes))}</article>`;
}
