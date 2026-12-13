const assert = require("node:assert/strict");
const { test } = require("node:test");

module.exports = function taskContract(project, expectedSampleStatus) {
  const cds = require("@sap/cds");
  const { GET, POST, PATCH, defaults } = cds.test(project);
  defaults.validateStatus = () => true;

  const base = "/odata/v4/tasks";
  const sampleID = "11111111-1111-4111-8111-111111111111";

  test("sample data has the expected deployment scope", async () => {
    const response = await GET(base + "/Tasks(" + sampleID + ")");
    assert.equal(response.status, expectedSampleStatus, JSON.stringify(response.data));
    if (expectedSampleStatus === 200) assert.equal(response.data.status, "open");
  });

  const cases = [
    {
      name: "the action completes an open task, persists it and rejects repetition",
      id: "22222222-2222-4222-8222-222222222222",
      initialStatus: "open",
      steps: [
        { httpStatus: 200, taskStatus: "completed", storedStatus: "completed" },
        { httpStatus: 409, errorCode: "TASK_ALREADY_COMPLETED", storedStatus: "completed" },
      ],
    },
    {
      name: "completing a missing task is rejected",
      id: "44444444-4444-4444-8444-444444444444",
      initialStatus: null,
      steps: [{ httpStatus: 404, errorCode: "TASK_NOT_FOUND", storedStatus: null }],
    },
  ];

  async function seed(ID, status) {
    await cds.run(
      cds.ql.INSERT.into("template.tasks.Tasks").entries({ ID, title: "Test task", status }),
    );
  }

  for (const { name, id, initialStatus, steps } of cases) {
    test(name, async () => {
      if (initialStatus !== null) await seed(id, initialStatus);

      for (const expected of steps) {
        const response = await POST(base + "/completeTask", { ID: id });
        assert.equal(response.status, expected.httpStatus, JSON.stringify(response.data));
        if ("taskStatus" in expected) {
          assert.equal(response.data.status, expected.taskStatus);
        } else {
          assert.equal(response.data.error.code, expected.errorCode);
        }

        const stored = await GET(base + "/Tasks(" + id + ")");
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
    await seed(id, "completed");
    const response = await PATCH(base + "/Tasks(" + id + ")", { status: "open" });
    assert.ok([403, 405].includes(response.status), JSON.stringify(response.data));
    const stored = await GET(base + "/Tasks(" + id + ")");
    assert.equal(stored.status, 200);
    assert.equal(stored.data.status, "completed");
  });
};
