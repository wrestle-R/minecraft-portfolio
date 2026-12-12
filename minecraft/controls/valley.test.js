import assert from "node:assert/strict";
import { test } from "node:test";
import { HOUSE } from "../data/layout.js";
import { cottages, elevation, spruceSites, waterY } from "../data/valley.js";
import { floorAt, moveWalker } from "./navigation.js";

test("the lookout stays walkable but the valley is outside the world boundary", () => {
  const eye = HOUSE.ground + HOUSE.eye;
  const start = [0, eye, 25.5];
  const atLake = moveWalker(start, 0, 30);
  assert.ok(atLake[2] > 29 && atLake[2] < 30);
  assert.equal(atLake[1], eye);
  for (const side of [-1, 1]) {
    const end = moveWalker(start, side * 20, 0);
    assert.ok(Math.abs(end[0]) > 8 && Math.abs(end[0]) < 9);
    assert.equal(end[1], eye);
  }
  for (const [x, z] of [...cottages, ...spruceSites()]) {
    assert.equal(floorAt(x, z), null);
    assert.ok(elevation(x, z) > waterY);
  }
});

test("the new snow and cliffs never rise through the walking surface", () => {
  for (let x = -9; x <= 9; x += .25) {
    for (let z = 24; z < 30; z += .25) {
      if (floorAt(x, z) === null) continue;
      assert.equal(elevation(Math.round(x), Math.floor(z)), HOUSE.ground, `ground at ${x}, ${z}`);
    }
  }
});
