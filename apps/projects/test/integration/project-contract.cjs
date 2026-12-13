const assert = require("node:assert/strict");
const { test } = require("node:test");

module.exports = function projectContract(project, expectedSampleStatus) {
  const cds = require("@sap/cds");
  const { GET, POST, PATCH, defaults } = cds.test(project);
  defaults.validateStatus = () => true;

  const base = "/odata/v4/projects";
  const sampleID = "11111111-1111-4111-8111-111111111111";

  test("sample data has the expected deployment scope", async () => {
    const response = await GET(base + "/Projects(" + sampleID + ")");
    assert.equal(response.status, expectedSampleStatus, JSON.stringify(response.data));
    if (expectedSampleStatus === 200) assert.equal(response.data.status, "open");
  });

  const cases = [
    {
      name: "the action archives an open project, persists it and rejects repetition",
      id: "22222222-2222-4222-8222-222222222222",
      initialStatus: "open",
      steps: [
        { httpStatus: 200, projectStatus: "archived", storedStatus: "archived" },
        { httpStatus: 409, errorCode: "PROJECT_ALREADY_ARCHIVED", storedStatus: "archived" },
      ],
    },
    {
      name: "archiving a missing project is rejected",
      id: "44444444-4444-4444-8444-444444444444",
      initialStatus: null,
      steps: [{ httpStatus: 404, errorCode: "PROJECT_NOT_FOUND", storedStatus: null }],
    },
  ];

  async function seed(ID, status) {
    const row = { ID, title: "Test project", status };
    await cds.run(cds.ql.INSERT.into("template.projects.Projects").entries(row));
  }

  for (const { name, id, initialStatus, steps } of cases) {
    test(name, async () => {
      if (initialStatus !== null) await seed(id, initialStatus);

      for (const expected of steps) {
        const response = await POST(base + "/archiveProject", { ID: id });
        assert.equal(response.status, expected.httpStatus, JSON.stringify(response.data));
        if ("projectStatus" in expected) {
          assert.equal(response.data.status, expected.projectStatus);
        } else {
          assert.equal(response.data.error.code, expected.errorCode);
        }

        const stored = await GET(base + "/Projects(" + id + ")");
        if (expected.storedStatus === null) {
          assert.equal(stored.status, 404, JSON.stringify(stored.data));
        } else {
          assert.equal(stored.status, 200, JSON.stringify(stored.data));
          assert.equal(stored.data.status, expected.storedStatus);
        }
      }
    });
  }

  test("generic writes cannot bypass the command", async () => {
    const id = "33333333-3333-4333-8333-333333333333";
    await seed(id, "archived");
    const response = await PATCH(base + "/Projects(" + id + ")", { status: "open" });
    assert.ok([403, 405].includes(response.status), JSON.stringify(response.data));
    const stored = await GET(base + "/Projects(" + id + ")");
    assert.equal(stored.status, 200);
    assert.equal(stored.data.status, "archived");
  });
};
