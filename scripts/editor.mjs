import {fields} from "./model.mjs";
import {btn, check, esc, option, t} from "./view.mjs";

const input = (key, value = "", type = "text", extra = "") =>
  `<input name="${key}" type="${type}" value="${esc(value)}" ${extra}>`;
const image = value => `<span class="vq-row">${input("image", value)}${btn("browse", "folder-open")}</span>`;
const number = (key, value, min) =>
  `<label>${t(key)}${input(key, value, "number", `required min="${min}"`)}</label>`;

function row(kind, item = {}) {
  const objective = kind === "objectives";
  return `<fieldset data-row="${kind}">
    <div class="vq-row">${input("text", item.text, "text", "required")}
    ${btn("up", "arrow-up")}${btn("down", "arrow-down")}${btn("remove", "xmark")}</div>
    <div class="vq-row">${objective ? `
      <select name="status" aria-label="${t("status")}">${["pending", "complete", "fail"].map(k =>
        option(k, t(k), item.status)).join("")}</select>
      ${number("current", item.current ?? 0, 0)}${number("total", item.total ?? 1, 1)}
      ${check("optional", item.optional)}` :
      `${number("amount", item.amount ?? 1, 1)}<label>${t("image")}${image(item.image)}</label>`}
    ${check("visible", item.visible ?? true)}</div></fieldset>`;
}

export function editor(kind, data, item) {
  const text = key => input(key, item[key], "text", key === "title" ? "required" : "");
  const base = `<label>${t("title")}${text("title")}</label>`;
  if (kind === "categories") return base +
    `<label>${t("icon")}${text("icon")}</label><label>${t("color")}${input("color", item.color || "#67d5b4", "color")}</label>`;
  if (kind === "boards") return base +
    `<label>${t("icon")}${text("icon")}</label>` +
    `<label>${t("image")}${image(item.image)}</label><label>${t("description")}
    <textarea name="description">${esc(item.description)}</textarea></label>${check("visible", item.visible)}`;
  const controls = {
    image: image(item.image),
    category: `<select name="category">${option("", "—")}${data.categories.map(c =>
      option(c.id, c.title, item.category)).join("")}</select>`,
    description: `<prose-mirror name="description" value="${esc(item.description)}"></prose-mirror>`
  };
  return fields.map(k => `<div class="vq-field"><div>${t(k)}${controls[k] ?? text(k)}</div>
    ${check("show-" + k, item.visible?.[k] ?? true, "visible")}</div>`).join("") +
    ["objectives", "rewards"].map(k => `<section><h3>${t(k)} ${btn("add","plus",k)}</h3>
    <div data-rows="${k}">${item[k].map(o => row(k,o)).join("")}</div></section>`).join("") +
    `<label>${t("notes")}<textarea name="notes">${esc(item.notes)}</textarea></label>`;
}

export function editAction(action, button, id) {
  const current = button.closest("fieldset");
  if (action === "remove") current.remove();
  if (action === "up") current.previousElementSibling?.before(current);
  if (action === "down") current.nextElementSibling?.after(current);
  if (action === "add") button.closest("section").lastElementChild.insertAdjacentHTML("beforeend", row(id));
  if (action === "browse") {
    const target = button.previousElementSibling;
    new foundry.applications.apps.FilePicker({
      type: "image", current: target.value, callback: path => { target.value = path; }
    }).browse();
  }
}

export function collect(root, kind, item) {
  const field = (key, scope = root) => scope.querySelector(`[name="${key}"]`);
  const value = key => field(key).value.trim();
  const readRows = key => [...root.querySelectorAll(`[data-row="${key}"]`)].map(group => {
    const record = {};
    for (const el of group.querySelectorAll("input,select")) {
      record[el.name] = el.type === "checkbox" ? el.checked :
        el.type === "number" ? el.valueAsNumber : el.value.trim();
    }
    return record;
  });
  for (const el of root.querySelectorAll("input,select")) {
    if (el.required && el.type === "text") el.value = el.value.trim();
    if (el.name === "current") el.max = field("total", el.closest("fieldset")).value;
    if (!el.reportValidity()) return;
  }
  if (kind === "categories") return {...item, title: value("title"), icon: value("icon"), color: value("color")};
  if (kind === "boards") return {...item, title: value("title"), icon: value("icon"), image: value("image"),
    description: value("description"), visible: field("visible").checked};
  const q = {...item, visible: {}, notes: value("notes"), objectives: readRows("objectives"), rewards: readRows("rewards")};
  for (const key of fields) {
    q[key] = value(key);
    q.visible[key] = field("show-" + key).checked;
  }
  return q;
}
