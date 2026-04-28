const { loadConfig, saveConfig, DEFAULT_CONFIG_PATH } = require("./helpers");

function registerEnable(program) {
  program
    .command("enable <feature>")
    .description("Enable a feature (auth, rateLimit)")
    .option("-c, --config <path>", "Config file path", DEFAULT_CONFIG_PATH)
    .action((feature, options) => {
      const cfg = loadConfig(options.config);
      if (!cfg[feature]) {
        cfg[feature] = {};
      }
      cfg[feature].enabled = true;
      saveConfig(cfg, options.config);
      console.log(`Enabled "${feature}"`);
    });
}

module.exports = { registerEnable };