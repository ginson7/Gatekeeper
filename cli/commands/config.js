const { loadConfig, saveConfig, setByPath, parseLiteral, DEFAULT_CONFIG_PATH } = require("./helpers");

function registerConfig(program) {
  const config = program.command("config").description("Read or update GateKeeper config");

  config
    .command("set <path> <value>")
    .description("Set a config value using dot notation, e.g. rateLimit.limits.free 200")
    .option("-c, --config <path>", "Config file path", DEFAULT_CONFIG_PATH)
    .action((dottedPath, value, options) => {
      const cfg = loadConfig(options.config);
      setByPath(cfg, dottedPath, parseLiteral(value));
      saveConfig(cfg, options.config);
      console.log(`Updated ${dottedPath} in ${options.config}`);
    });
}

module.exports = { registerConfig };