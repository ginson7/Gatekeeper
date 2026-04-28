const { initConfig, DEFAULT_CONFIG_PATH } = require("./helpers");

function registerInit(program) {
  program
    .command("init")
    .description("Initialize gatekeeper config in current project")
    .option("-c, --config <path>", "Config file path", DEFAULT_CONFIG_PATH)
    .action((options) => {
      initConfig(options.config);
      console.log(`GateKeeper config created at ${options.config}`);
    });
}

module.exports = { registerInit };
