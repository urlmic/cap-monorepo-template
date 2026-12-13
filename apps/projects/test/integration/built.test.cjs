const assert = require("node:assert/strict");
const { existsSync, readdirSync, readFileSync } = require("node:fs");
const { resolve } = require("node:path");

process.env.NODE_ENV = "test";
delete process.env.CDS_TYPESCRIPT;

const generated = resolve(__dirname, "../../gen");
const project = resolve(generated, "srv");
assert.ok(existsSync(resolve(project, "srv/project-service.js")), "Build the CAP app first");
const sampleID = "11111111-1111-4111-8111-111111111111";
const generatedFiles = readdirSync(generated, { recursive: true });
const csvFiles = generatedFiles.filter((name) => name.endsWith(".csv"));
for (const file of csvFiles) {
  assert.ok(
    !readFileSync(resolve(generated, file), "utf8").includes(sampleID),
    "Production build contains sample data in " + file,
  );
}

require("./project-contract.cjs")(project, 404);
