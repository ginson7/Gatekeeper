const fs = require("fs");
const path = require("path");
const EventEmitter = require("events");

class ConfigLoader extends EventEmitter {
  constructor(configPath) {
    super();
    this.configPath = configPath || path.resolve(process.cwd(), "config/gatekeeper.config.json");
    this.currentConfig = null;
    this.watcher = null;
  }

  load() {
    const raw = fs.readFileSync(this.configPath, "utf-8");
    this.currentConfig = JSON.parse(raw);
    return this.currentConfig;
  }

  getConfig() {
    if (!this.currentConfig) {
      this.load();
    }
    return this.currentConfig;
  }

  reload() {
    const previous = this.currentConfig;
    const next = this.load();
    this.emit("reloaded", { previous, next });
    return next;
  }

  watch() {
    if (this.watcher) {
      return;
    }

    this.watcher = fs.watch(this.configPath, { persistent: false }, () => {
      try {
        this.reload();
      } catch (error) {
        this.emit("error", error);
      }
    });
  }

  close() {
    if (this.watcher) {
      this.watcher.close();
      this.watcher = null;
    }
  }
}

module.exports = { ConfigLoader };
