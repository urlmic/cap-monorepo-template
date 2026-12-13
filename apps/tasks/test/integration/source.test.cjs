const { resolve } = require("node:path");

process.env.NODE_ENV = "test";
process.env.CDS_TYPESCRIPT = "true";

require("./task-contract.cjs")(resolve(__dirname, "../.."), 200);
