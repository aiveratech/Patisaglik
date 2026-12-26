import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { AGENT_IDS, getAgentDefinition } from "../../src/agents/registry";
import { validateAgentTaskInput } from "../../src/agents/taskSchema";

describe("agent registry", () => {
  it("contains all 15 specialist roles", () => {
    assert.equal(AGENT_IDS.length, 15);
    for (const id of AGENT_IDS) assert.ok(getAgentDefinition(id));
  });

  it("does not resolve unknown agent identifiers", () => {
    assert.equal(getAgentDefinition("A99"), null);
  });
});

describe("agent task input validation", () => {
  const validTask = {
    agentId: "A03",
    title: "Review task authorization",
    scope: "Review the server-side authorization boundary for agent task execution.",
    acceptanceCriteria: ["Only task owners and authorized operators can access task results."],
    risk: "high",
  };

  it("accepts a well-formed task", () => {
    const result = validateAgentTaskInput(validTask);
    assert.equal(result.valid, true);
    if (result.valid) assert.equal(result.value.agentId, "A03");
  });

  it("rejects an unknown agent", () => {
    const result = validateAgentTaskInput({ ...validTask, agentId: "A99" });
    assert.equal(result.valid, false);
  });

  it("rejects missing acceptance criteria", () => {
    const result = validateAgentTaskInput({ ...validTask, acceptanceCriteria: [] });
    assert.equal(result.valid, false);
  });

  it("rejects oversized scope", () => {
    const result = validateAgentTaskInput({ ...validTask, scope: "x".repeat(5001) });
    assert.equal(result.valid, false);
  });

  it("rejects invalid risk values", () => {
    const result = validateAgentTaskInput({ ...validTask, risk: "unrestricted" });
    assert.equal(result.valid, false);
  });
});
