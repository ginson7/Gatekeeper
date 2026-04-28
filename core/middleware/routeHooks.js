const fs = require("fs");
const path = require("path");

class HookRegistry {
  constructor(context) {
    this.context = context;
    this.cache = new Map();
  }

  getHook(hookName) {
    const config = this.context.getConfig();
    const pluginDirectory = config.plugins?.directory || "./plugins";
    const hookPath = path.resolve(process.cwd(), pluginDirectory, hookName);

    if (!fs.existsSync(hookPath)) {
      throw new Error(`Hook plugin not found: ${hookName}`);
    }

    const stat = fs.statSync(hookPath);
    const cached = this.cache.get(hookPath);
    if (cached && cached.modifiedAtMs === stat.mtimeMs) {
      return cached.handler;
    }

    delete require.cache[require.resolve(hookPath)];
    const hook = require(hookPath);
    if (typeof hook !== "function") {
      throw new Error(`Hook plugin "${hookName}" must export a function`);
    }

    this.cache.set(hookPath, {
      modifiedAtMs: stat.mtimeMs,
      handler: hook
    });
    return hook;
  }
}

function createRouteHookMiddleware(context) {
  const registry = new HookRegistry(context);

  return async (req, res, next) => {
    try {
      const routeConfig = context.getRouteConfig(req.path);
      if (!routeConfig || !routeConfig.beforeHook) {
        return next();
      }

      const hook = registry.getHook(routeConfig.beforeHook);
      await Promise.resolve(hook(req, res));
      return next();
    } catch (error) {
      return next(error);
    }
  };
}

module.exports = { createRouteHookMiddleware };
