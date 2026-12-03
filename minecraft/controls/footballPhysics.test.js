import assert from "node:assert/strict";
import { test } from "node:test";
import { Vector3 } from "three";
import { footballRadius, stepFootball } from "./footballPhysics.js";

test("a small nudge carries the football down the stairs onto the lower landing", () => {
  const position = new Vector3(0, footballRadius, 4.1);
  const velocity = new Vector3(0, 0, 0.08);
  for (let frame = 0; frame < 900; frame++) {
    stepFootball(position, velocity, 1 / 60);
    assert.ok(position.y >= -6 + footballRadius - 0.001);
  }

  assert.ok(position.z > 16);
  assert.equal(position.y, -6 + footballRadius);
  assert.equal(velocity.lengthSq(), 0);
});

test("a dropped football falls, bounces, then comes to rest on flat ground", () => {
  const position = new Vector3(0, 0.95, 2);
  const velocity = new Vector3();
  let bounced = false;
  for (let frame = 0; frame < 180; frame++) {
    stepFootball(position, velocity, 1 / 60);
    bounced ||= velocity.y > 0;
    assert.ok(position.y >= footballRadius);
  }

  assert.ok(bounced);
  assert.equal(position.y, footballRadius);
  assert.equal(stepFootball(position, velocity, 1 / 60), false);
});

test("the football rebounds when kicked toward the display stand", () => {
  const position = new Vector3(3.2, footballRadius, -10.37);
  const velocity = new Vector3(5.15, 1.8, 0);
  for (let frame = 0; frame < 60; frame++) {
    stepFootball(position, velocity, 1 / 120);
    assert.ok(position.x < 3.92);
  }

  assert.ok(velocity.x < 0);
});
