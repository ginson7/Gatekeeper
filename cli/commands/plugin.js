const fs = require("fs");
const path = require("path");
const {
  loadConfig,
  saveConfig,
  DEFAULT_CONFIG_PATH,
  ensureParentDirectory
} = require("./helpers");

function registerPlugin(program) {
  const plugin = program.command("plugin").description("Manage GateKeeper plugins");

  plugin
    .command("add <pluginPath>")
    .description("Register a custom validator plugin")
    .option("-c, --config <path>", "Config file path", DEFAULT_CONFIG_PATH)
    .action((pluginPath, options) => {
      const cfg = loadConfig(options.config);
      const absolutePluginPath = path.resolve(process.cwd(), pluginPath);
      if (!fs.existsSync(absolutePluginPath)) {
        throw new Error(`Plugin not found: ${pluginPath}`);
      }

      const pluginsDir = path.resolve(process.cwd(), cfg.plugins?.directory || "./plugins");
      ensureParentDirectory(path.join(pluginsDir, ".placeholder"));
      if (!fs.existsSync(pluginsDir)) {
        fs.mkdirSync(pluginsDir, { recursive: true });
      }

      const pluginName = path.basename(absolutePluginPath);
      const destinationPath = path.join(pluginsDir, pluginName);
      fs.copyFileSync(absolutePluginPath, destinationPath);

      if (!cfg.plugins) {
        cfg.plugins = { directory: "./plugins", registered: [] };
      }
      if (!Array.isArray(cfg.plugins.registered)) {
        cfg.plugins.registered = [];
      }
      if (!cfg.plugins.registered.includes(pluginName)) {
        cfg.plugins.registered.push(pluginName);
      }

      saveConfig(cfg, options.config);
      console.log(`Plugin "${pluginName}" registered`);
    });
}

module.exports = { registerPlugin };