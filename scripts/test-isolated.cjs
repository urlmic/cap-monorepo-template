const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const {
  cpSync, existsSync, lstatSync, mkdtempSync, readFileSync, readdirSync,
  realpathSync, rmSync, writeFileSync,
} = require("node:fs");
const { tmpdir } = require("node:os");
const { isAbsolute, join, relative, resolve, sep } = require("node:path");

const app = process.cwd();
const root = resolve(__dirname, "..");
const lock = JSON.parse(readFileSync(join(root, "package-lock.json"), "utf8"));
const contractName = "@cap-template/contracts";
const appName = JSON.parse(readFileSync(join(app, "package.json"), "utf8")).name;
const contract = { "@cap-template/tasks": "task", "@cap-template/projects": "project" }[appName];
assert.ok(contract, "Run this command in an application workspace");
const generated = join(app, "gen", "srv");
assert.ok(existsSync(generated), "Build the app before the isolated test");

function inside(parent, child) {
  const path = relative(parent, child);
  return path !== "" && !isAbsolute(path) && path !== ".." && !path.startsWith(".." + sep);
}

function checkTree(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const stat = lstatSync(path);
    assert.ok(!stat.isSymbolicLink(), "Unexpected symlink: " + path);
    assert.notEqual(name, "node_modules", "Unexpected copied dependencies");
    if (stat.isDirectory()) checkTree(path);
    if (name.endsWith(".csv")) {
      assert.ok(!readFileSync(path, "utf8").includes("11111111-1111-4111-8111-111111111111"),
        "Test seed escaped into production: " + path);
    }
  }
}

const temp = realpathSync(mkdtempSync(join(tmpdir(), "cap-isolated-")));
const project = join(temp, "app");
const env = { ...process.env };
for (const key of Object.keys(env)) {
  if (/^(npm_config_(local_prefix|workspace|workspaces|prefix)|npm_package_|npm_lifecycle_)/i.test(key)) delete env[key];
}
delete env.NODE_PATH;
delete env.CDS_TYPESCRIPT;
delete env.NODE_ENV;
const npm = process.env.npm_execpath;
assert.ok(npm, "Invoke through npm run test:isolated");
function run(command, args) {
  execFileSync(command, args, { cwd: project, env, stdio: "inherit" });
}

try {
  assert.ok(!inside(root, temp), "Isolation directory must be outside the repository");
  checkTree(generated);
  cpSync(generated, project, { recursive: true });
  const manifestPath = join(project, "package.json");
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const reference = manifest.dependencies?.[contractName];
  assert.ok(typeof reference === "string" && reference.startsWith("file:"),
    "Expected CAP to pack the workspace dependency as a file tarball");
  const tarball = resolve(project, reference.slice(5));
  assert.ok(inside(project, tarball) && tarball.endsWith(".tgz") && existsSync(tarball),
    "Packed dependency must be contained in the deployment artifact");

  // Test installation of the unmodified deployment manifest first.
  run(process.execPath, [npm, "install", "--omit=dev", "--no-audit", "--no-fund"]);
  run(process.execPath, ["-e", `
    const assert = require("node:assert/strict");
    const { realpathSync } = require("node:fs");
    const { sep } = require("node:path");
    const path = realpathSync(require.resolve("@cap-template/contracts"));
    assert.ok(path.startsWith(process.cwd() + sep + "node_modules" + sep), path);
    const { hasNonEmptyId } = require("@cap-template/contracts");
    assert.equal(hasNonEmptyId("example"), true);
    assert.equal(hasNonEmptyId(""), false);
  `]);

  // SQLite and the HTTP harness are test-only, injected into the disposable copy.
  for (const name of ["@cap-js/sqlite", "@cap-js/cds-test", "chai", "chai-as-promised"]) {
    const version = lock.packages["node_modules/" + name]?.version;
    assert.ok(version, "Missing locked test dependency: " + name);
    manifest.dependencies[name] = version;
  }
  delete manifest.devDependencies;
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
  run(process.execPath, [npm, "install", "--omit=dev", "--no-audit", "--no-fund"]);
  cpSync(join(app, "test", "integration", contract + "-contract.cjs"), join(project, "contract.cjs"));
  writeFileSync(join(project, "isolated.test.cjs"),
    'process.env.NODE_ENV = "test";\nrequire("./contract.cjs")(__dirname, 404);\n');
  run(process.execPath, ["--test", "isolated.test.cjs"]);
} finally {
  rmSync(temp, { recursive: true, force: true });
}
