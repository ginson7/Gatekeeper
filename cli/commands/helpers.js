const fs = require("fs");
const path = require("path");

const DEFAULT_CONFIG_PATH = path.resolve(process.cwd(), "config/gatekeeper.config.json");
const TEMPLATE_CONFIG_PATH = path.resolve(__dirname, "../../config/gatekeeper.config.json");

function ensureParentDirectory(targetFilePath) {
  const parent = path.dirname(targetFilePath);
  if (!fs.existsSync(parent)) {
    fs.mkdirSync(parent, { recursive: true });
  }
}

function loadConfig(configPath = DEFAULT_CONFIG_PATH) {
  if (!fs.existsSync(configPath)) {
    throw new Error(`Config not found at ${configPath}. Run "gatekeeper init" first.`);
  }
  const raw = fs.readFileSync(configPath, "utf-8");
  return JSON.parse(raw);
}

function saveConfig(config, configPath = DEFAULT_CONFIG_PATH) {
  ensureParentDirectory(configPath);
  fs.writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`, "utf-8");
}

function initConfig(configPath = DEFAULT_CONFIG_PATH) {
  ensureParentDirectory(configPath);
  if (fs.existsSync(configPath)) {
    throw new Error(`Config already exists at ${configPath}`);
  }
  const template = fs.readFileSync(TEMPLATE_CONFIG_PATH, "utf-8");
  fs.writeFileSync(configPath, template, "utf-8");
}

function setByPath(target, dottedPath, value) {
  const keys = dottedPath.split(".");
  let cursor = target;
  for (let i = 0; i < keys.length - 1; i += 1) {
    const key = keys[i];
    if (!Object.prototype.hasOwnProperty.call(cursor, key) || typeof cursor[key] !== "object") {
      cursor[key] = {};
    }
    cursor = cursor[key];
  }
  cursor[keys[keys.length - 1]] = value;
}

function parseLiteral(value) {
  if (value === "true") {
    return true;
  }
  if (value === "false") {
    return false;
  }
  if (value === "null") {
    return null;
  }
  if (!Number.isNaN(Number(value)) && value.trim() !== "") {
    return Number(value);
  }
  try {
    return JSON.parse(value);
  } catch (_error) {
    return value;
  }
}

module.exports = {
  DEFAULT_CONFIG_PATH,
  loadConfig,
  saveConfig,
  initConfig,
  setByPath,
  parseLiteral,
  ensureParentDirectory
};
