import test from "node:test";
import assert from "node:assert/strict";
import { TOOLS_SPEC } from "../src/modules/tools-spec.mjs";

// 2026-12-12: a parameter without a description is the commonest cause of wrong arguments on an agent's
// first call (Glimind readiness check 2026-12-02 found 10 across 6 tools). Every named property, at any
// depth, needs one. Array item schemas are covered by the array's own description.
test("every tool parameter, nested ones included, has a description", () => {
  const missing = [];
  const walk = (tool, path, schema) => {
    for (const [key, property] of Object.entries(schema.properties || {})) {
      const here = path ? `${path}.${key}` : key;
      if (!property.description) missing.push(`${tool}: ${here}`);
      walk(tool, here, property);
    }
    if (schema.items) walk(tool, `${path}[]`, schema.items);
  };
  for (const { function: tool } of TOOLS_SPEC.tools) walk(tool.name, "", tool.parameters);
  assert.deepEqual(missing, []);
});
