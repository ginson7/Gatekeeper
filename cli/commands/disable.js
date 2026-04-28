const { loadConfig, saveConfig, DEFAULT_CONFIG_PATH } = require("./helpers");

function registerDisable(program) {
  program
    .command("disable <feature>")
    .description("Disable a feature (auth, rateLimit)")
    .option("-c, --config <path>", "Config file path", DEFAULT_CONFIG_PATH)
    .action((feature, options) => {
      const cfg = loadConfig(options.config);
      if (!cfg[feature]) {
        cfg[feature] = {};
      }
      cfg[feature].enabled = false;
      saveConfig(cfg, options.config);
      console.log(`Disabled "${feature}"`);
    });
}

module.exports = { registerDisable };
