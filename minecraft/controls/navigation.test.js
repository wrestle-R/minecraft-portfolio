import assert from "node:assert/strict";
import { test } from "node:test";
import { HOUSE } from "../data/layout.js";
import { recordSource } from "../data/exhibitLayout.js";
import { cameraClearsObstacles, floorAt, moveWalker, placeWalker } from "./navigation.js";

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

test("the gateway leaves enough room for equipment beside both stone pillars", () => {
  for (const side of [-1, 1]) {
    const z = 2.5;
    const [x] = moveWalker([0, HOUSE.eye, z], side * 3, 0);
    assert.ok(Math.abs(x) >= 1.95 && Math.abs(x) <= 2.1 + 0.001);

    const saved = placeWalker([side * 2.65, HOUSE.eye, z]);
    assert.ok(Math.abs(saved[0]) <= 2.1 + 0.001);
    assert.equal(saved[2], z);
    for (const from of [4.5, -0.5]) {
      const to = from === 4.5 ? -0.5 : 4.5;
      const walk = moveWalker([x, (floorAt(x, from) ?? 0) + HOUSE.eye, from], 0, to - from);
      assert.ok(Math.abs(walk[2] - to) < 0.001);
    }
  }
});

test("a standing visitor can look down at the record without jumping", () => {
  const [deckX, deckY, deckZ] = recordSource;
  const [x, eye] = moveWalker([0, HOUSE.eye, deckZ], deckX, 0);
  const angle = Math.atan2(eye - deckY, deckX - x);
  assert.ok(angle > Math.PI / 12, "the record should be visible at more than a grazing angle");
  assert.ok(cameraClearsObstacles(x, eye, deckZ));
  assert.equal(cameraClearsObstacles(...recordSource), false, "the camera must not pass through the deck");
});
