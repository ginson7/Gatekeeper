const fs = require("fs");
const path = require("path");

class ValidatorRegistry {
  constructor(context) {
    this.context = context;
    this.cache = new Map();
  }

  load(pluginName) {
    const config = this.context.getConfig();
    const pluginDirectory = config.plugins?.directory || "./plugins";
    const pluginPath = path.resolve(process.cwd(), pluginDirectory, pluginName);
    if (!fs.existsSync(pluginPath)) {
      throw new Error(`Plugin not found: ${pluginName}`);
    }

    const stat = fs.statSync(pluginPath);
    const cached = this.cache.get(pluginPath);
    if (cached && cached.modifiedAtMs === stat.mtimeMs) {
      return cached.handler;
    }

    delete require.cache[require.resolve(pluginPath)];
    const handler = require(pluginPath);
    if (typeof handler !== "function") {
      throw new Error(`Plugin "${pluginName}" must export a function`);
    }

    this.cache.set(pluginPath, {
      modifiedAtMs: stat.mtimeMs,
      handler
    });

    return handler;
  }
}

function createValidatorMiddleware(context) {
  const registry = new ValidatorRegistry(context);

  return async (req, res, next) => {
    try {
      const routeConfig = context.getRouteConfig(req.path);
      if (!routeConfig || !routeConfig.validator) {
        return next();
      }

      const validate = registry.load(routeConfig.validator);
      await Promise.resolve(validate(req));
      return next();
    } catch (error) {
      return res.status(400).json({ error: error.message || "Validation failed" });
    }
  };
}

module.exports = { createValidatorMiddleware };
