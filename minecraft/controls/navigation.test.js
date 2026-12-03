import assert from "node:assert/strict";
import { test } from "node:test";
import { HOUSE } from "../data/layout.js";
import { floorAt, moveWalker, placeWalker } from "./navigation.js";

test("walking and jumping toward either snowbank stop before the wall", () => {
  const eye = HOUSE.ground + HOUSE.eye;
  for (const z of [16.25, 18.5, 23.95]) {
    for (const side of [-1, 1]) {
      const target = moveWalker([0, eye, z], side * 7, 0, HOUSE.ground + 0.75);
      assert.ok(Math.abs(target[0]) >= 3 && Math.abs(target[0]) < 3.4);
      assert.equal(floorAt(side * 4.2, z), null);
    }
  }
});

test("the staircase and the clearing beyond the bank ends remain traversable", () => {
  const eye = HOUSE.ground + HOUSE.eye;
  const up = moveWalker([0, eye, 19], 0, -8);
  assert.ok(Math.abs(up[2] - 11) < 0.001);
  assert.ok(up[1] > eye);
  const clear = moveWalker([0, eye, 25.5], 5, 0);
  assert.ok(clear[0] > 4.9);
});

test("a saved position inside either bank returns to the same part of the path", () => {
  const eye = HOUSE.ground + HOUSE.eye;
  for (const side of [-1, 1]) {
    const [x, y, z] = placeWalker([side * 4.2, eye, 18.5]);
    assert.ok(x * side > 3 && x * side < 3.4);
    assert.equal(y, eye);
    assert.equal(z, 18.5);
  }
});

test("the stair lanterns block the avatar only at their fixtures", () => {
  for (const side of [-1, 1]) {
    const atLantern = [0, floorAt(0, 5.25) + HOUSE.eye, 5.25];
    const betweenLanterns = [0, floorAt(0, 6.5) + HOUSE.eye, 6.5];
    const beside = Math.abs(moveWalker(atLantern, side * 5, 0)[0]);
    const open = Math.abs(moveWalker(betweenLanterns, side * 5, 0)[0]);
    assert.ok(beside > 2.85 && beside < 3);
    assert.ok(open > 3.3 && open < 3.45);
    assert.ok(Math.abs(moveWalker(atLantern, side * 5, 0, atLantern[1] - HOUSE.eye, 0.7)[0]) > 3.3);
  }
});
