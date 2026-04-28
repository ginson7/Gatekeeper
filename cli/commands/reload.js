const { loadConfig, saveConfig, DEFAULT_CONFIG_PATH } = require("./helpers");

function registerReload(program) {
  program
    .command("reload")
    .description("Trigger a config reload by bumping metadata timestamp")
    .option("-c, --config <path>", "Config file path", DEFAULT_CONFIG_PATH)
    .action((options) => {
      const cfg = loadConfig(options.config);
      cfg.meta = {
        ...(cfg.meta || {}),
        lastReloadAt: new Date().toISOString()
      };
      saveConfig(cfg, options.config);
      console.log("GateKeeper config reload signal written");
    });
}

module.exports = { registerReload };
