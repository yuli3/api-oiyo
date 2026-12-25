import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.mjs";
import { checkPlugin } from "../scripts/build-chatgpt-plugin.mjs";
import { OPENAI_APPS_CHALLENGE } from "../src/modules/openai-challenge.mjs";

test("ChatGPT plugin package passes the local checks", () => {
  const { errors, path } = checkPlugin();
  assert.deepEqual(errors, []);
  assert.equal(path, "/mcp/korea");
});

test("openai-apps-challenge: plain token on the MCP host, 404 while unset", async () => {
  const res = await worker.fetch(new Request("https://api-oiyo.861106.workers.dev/.well-known/openai-apps-challenge"), {}, { waitUntil() {} });
  if (OPENAI_APPS_CHALLENGE) {
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type"), /^text\/plain/);
    assert.equal(await res.text(), OPENAI_APPS_CHALLENGE);
  } else {
    assert.equal(res.status, 404);
  }
});
