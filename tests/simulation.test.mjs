import test from "node:test";
import assert from "node:assert/strict";
import { createLife, getPlayerProjection, resolveAction } from "../src/simulation.js";

test("new lives with the same seed are reproducible", () => {
  const first = createLife({ difficulty: "Standard", seed: "repeatable" });
  const second = createLife({ difficulty: "Standard", seed: "repeatable" });

  assert.equal(first.lifeId, second.lifeId);
  assert.equal(first.locationName, second.locationName);
  assert.deepEqual(first.metrics, second.metrics);
});

test("consequential actions advance time and append committed events", () => {
  const life = createLife({ difficulty: "Standard", seed: "time-check" });
  const beforeEvents = life.eventLog.length;
  const after = resolveAction(life, "orient");

  assert.notEqual(after.hour, life.hour);
  assert.equal(after.eventLog.length, beforeEvents + 1);
  assert.equal(after.eventLog[0].type, "PLAYER_ACTION_COMMITTED");
});

test("player projection excludes hidden spawn resource values", () => {
  const life = createLife({ difficulty: "Standard", seed: "projection-check" });
  const projection = getPlayerProjection(life);

  assert.equal("water" in projection.facts, false);
  assert.equal("food" in projection.facts, false);
  assert.ok(projection.availableActions.length > 0);
});

test("death is permanent for the current life", () => {
  let life = createLife({ difficulty: "Brutal", seed: "bad-end" });
  life.metrics.hydration = 1;
  life = resolveAction(life, "travel");
  const eventsAfterDeath = life.eventLog.length;
  const after = resolveAction(life, "forage");

  assert.equal(after.alive, false);
  assert.equal(after.eventLog.length, eventsAfterDeath);
  assert.match(after.lastResolution.title, /ended/i);
});
