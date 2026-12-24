import test from "node:test";
import assert from "node:assert/strict";
import {move, project, removeBoard, section} from "../scripts/model.mjs";

function fixture() {
  const q = {
    id:"quest", state:"archive", title:"secret", notes:"secret", category:"secret",
    location:"Town", visible:{location:true},
    objectives:[{text:"secret"}, {text:"Find",visible:true,current:1,total:2,status:"pending"}],
    rewards:[{text:"secret"}, {text:"Gold",amount:1,visible:true}]
  };
  const data = {quests:[q], boards:[{id:"town",title:"Town",visible:true},{id:"secret",visible:false}],
    categories:[{id:"secret",title:"secret"}]};
  return {data,q};
}

test("only public boards and allowed fields reach players", () => {
  const {data,q} = fixture();
  for (const target of ["archive","secret","active","done","failed","town","trash"]) {
    move(data,q,target);
    const view = project(data);
    assert.doesNotMatch(JSON.stringify(view), /secret/);
    assert.equal(view.quests.length, +!["archive","secret","trash"].includes(target));
    if (view.quests.length) {
      const [item] = view.quests;
      assert.equal(item.location,"Town");
      assert.equal(item.objectives.length,1);
      assert.equal(item.rewards.length,1);
      assert.equal(item.board,target === "town" ? "town" : undefined);
    }
  }
});

test("activation and manual completion preserve board and progress", () => {
  const {data,q} = fixture();
  move(data,q,"town");
  move(data,q,"active");
  assert.equal(section(q),"active");
  q.objectives[1].status = "complete";
  assert.equal(section(q),"active");
  move(data,q,"done");
  move(data,q,"trash");
  move(data,q,"restore");
  assert.equal(q.state,"done");
  move(data,q,"board");
  assert.equal(section(q),"town");
  assert.equal(q.objectives[1].status,"complete");
});

test("removing a board preserves its quests including trashed entries", () => {
  for (const state of ["board","active","trash"]) {
    const {data,q} = fixture();
    move(data,q,"town");
    move(data,q,state);
    removeBoard(data,"town");
    if (state === "trash") move(data,q,"restore");
    assert.equal(q.state,state === "active" ? "active" : "archive");
    assert.equal(q.board,undefined);
  }
});

test("invalid state transitions fail", () => {
  const {data,q} = fixture();
  assert.throws(() => move(data,q,"restore"));
  assert.throws(() => move(data,q,"unknown"));
});
