#!/usr/bin/env node
const { Command } = require("commander");
const { registerInit } = require("./commands/init");
const { registerConfig } = require("./commands/config");
const { registerEnable } = require("./commands/enable");
const { registerDisable } = require("./commands/disable");
const { registerPlugin } = require("./commands/plugin");
const { registerReload } = require("./commands/reload");

const program = new Command();
program.name("gatekeeper").description("GateKeeper CLI for auth, rate limiting, and validator plugins");

registerInit(program);
registerConfig(program);
registerEnable(program);
registerDisable(program);
registerPlugin(program);
registerReload(program);

program.parseAsync(process.argv).catch((error) => {
  console.error(`[GateKeeper CLI] ${error.message}`);
  process.exitCode = 1;
});
