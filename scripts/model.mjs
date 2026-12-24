export const fields = ["title", "image", "description", "category", "level", "contact", "location", "tags"];
export const states = ["active", "done", "failed"];
export const empty = () => ({quests: [], boards: [], categories: []});

export function project(data) {
  const boards = data.boards.filter(b => b.visible).map(({id, title, icon, image, description}) =>
    ({id, title, icon, image, description}));
  const quests = data.quests.filter(q => states.includes(q.state) ||
    (q.state === "board" && boards.some(b => b.id === q.board))).map(q => {
    const out = {id: q.id, state: q.state};
    if (q.state === "board") out.board = q.board;
    for (const key of fields) if (q.visible[key]) out[key] = q[key];
    out.objectives = q.objectives.filter(o => o.visible).map(({text, status, optional, current, total}) =>
      ({text, status, optional, current, total}));
    out.rewards = q.rewards.filter(r => r.visible).map(({text, amount, image}) => ({text, amount, image}));
    return out;
  });
  const categories = data.categories.filter(c => quests.some(q => q.category === c.id))
    .map(({id, title, icon, color}) => ({id, title, icon, color}));
  return {boards, quests, categories};
}

export function move(data, q, target) {
  if (target === "restore") {
    if (q.state !== "trash") throw Error("invalid");
    target = q.previous;
    delete q.previous;
  }
  if (target === "trash") {
    if (q.state === "trash") throw Error("invalid");
    q.previous = q.state;
  } else if (target === "board") {
    if (!data.boards.some(b => b.id === q.board)) target = "archive";
  } else if (data.boards.some(b => b.id === target)) {
    q.board = target;
    target = "board";
  } else if (![...states, "archive"].includes(target)) throw Error("invalid");
  q.state = target;
}

export function removeBoard(data, id) {
  data.boards = data.boards.filter(b => b.id !== id);
  for (const q of data.quests) {
    if (q.board !== id) continue;
    delete q.board;
    if (q.state === "board") q.state = "archive";
  }
}

export function section(q) {
  return q.state === "board" ? q.board : q.state;
}
