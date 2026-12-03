import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { bundleName, shouldRefreshBuild } from "../src/lib/refresh-app";

describe("refresh on open", () => {
  it("reads the built script name", () => {
    assert.equal(
      bundleName('<script src="/vocab-notes/assets/index-abc123.js"></script>'),
      "index-abc123.js",
    );
    assert.equal(bundleName("https://henma8888.github.io/vocab-notes/assets/index-abc123.js"), "index-abc123.js");
    assert.equal(bundleName(null), null);
  });

  it("reloads only when the open page is an older build", () => {
    assert.equal(shouldRefreshBuild("index-old.js", "index-new.js"), true);
    assert.equal(shouldRefreshBuild("index-same.js", "index-same.js"), false);
    assert.equal(shouldRefreshBuild(null, "index-new.js"), false);
    assert.equal(shouldRefreshBuild("index-old.js", null), false);
  });
});
