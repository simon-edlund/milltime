import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { FakeMilltime, loadFixture, rowsOf, serveFixture } from "../support/fake-milltime.ts";
import { listProjects } from "../../src/endpoints/projects.ts";

describe("listProjects", () => {
  it("normalizes missing project number and customer to empty strings", async () => {
    const fixture = loadFixture("project-favorite");
    const [project] = rowsOf(fixture);
    project.projectnr = null;
    project.customernames = null;
    const server = new FakeMilltime([serveFixture(fixture)]);

    const [result] = await listProjects(server.createClient());

    assert.equal(result.number, "");
    assert.equal(result.customer, "");
  });

  it("maps favorites to projects with typed activities", async () => {
    const server = new FakeMilltime([serveFixture(loadFixture("project-favorite"))]);

    const projects = await listProjects(server.createClient());
    const activities = projects.flatMap((p) => p.activities);

    assert.ok(projects.length > 0);
    assert.ok(activities.some((a) => a.timeType === "NORMALTIME"), "untyped work activities default to NORMALTIME");
    assert.ok(activities.some((a) => a.timeType === "TRAVELTIME1"));
    assert.ok(activities.some((a) => a.absenceType === "VACATION"));
    for (const project of projects) {
      assert.ok(project.activities.every((a) => a.project.id === project.id));
    }
  });
});
