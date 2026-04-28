const express = require("express");
const path = require("path");
const { ConfigLoader } = require("./config/configLoader");
const { createAuthSystem } = require("./middleware/auth");
const { createRateLimiter } = require("./middleware/rateLimiter");
const { createValidatorMiddleware } = require("./middleware/validator");
const { createRouteHookMiddleware } = require("./middleware/routeHooks");

class GateKeeperCore {
  constructor(options = {}) {
    this.configPath = options.configPath
      ? path.resolve(options.configPath)
      : path.resolve(process.cwd(), "config/gatekeeper.config.json");
    this.configLoader = new ConfigLoader(this.configPath);
    this.loaded = false;
  }

  ensureLoaded() {
    if (this.loaded) {
      return;
    }
    this.configLoader.load();
    this.configLoader.watch();
    this.loaded = true;
  }

  getConfig() {
    this.ensureLoaded();
    return this.configLoader.getConfig();
  }

  getRouteConfig(pathname) {
    const routes = this.getConfig().routes || {};
    const matchingKeys = Object.keys(routes).filter((routePath) => pathname.startsWith(routePath));
    if (matchingKeys.length === 0) {
      return null;
    }

    const selected = matchingKeys.sort((a, b) => b.length - a.length)[0];
    return routes[selected];
  }

  reloadConfig() {
    return this.configLoader.reload();
  }

  initialize() {
    const router = express.Router();
    const context = {
      getConfig: () => this.getConfig(),
      getRouteConfig: (pathname) => this.getRouteConfig(pathname)
    };

    const authSystem = createAuthSystem(context);
    const rateLimiter = createRateLimiter(context);
    const validator = createValidatorMiddleware(context);
    const routeHooks = createRouteHookMiddleware(context);

    router.use(express.json());
    router.use((req, _res, next) => {
      req.gatekeeper = {
        config: this.getConfig(),
        reload: () => this.reloadConfig()
      };
      next();
    });

    router.use((req, res, next) => {
      const config = this.getConfig();
      const routeConfig = this.getRouteConfig(req.path);

      if (config.auth?.enabled && routeConfig?.auth) {
        return authSystem.authenticate(req, res, (authErr) => {
          if (authErr) {
            return next(authErr);
          }

          if (routeConfig.role) {
            return authSystem.authorize(routeConfig.role)(req, res, next);
          }
          return next();
        });
      }

      return next();
    });

    router.use(rateLimiter);
    router.use(routeHooks);
    router.use(validator);

    const authBasePath = this.getConfig().server?.authBasePath || "/gatekeeper";
    router.use(authBasePath, authSystem.router);

    router.use((error, _req, res, _next) => {
      console.error("[GateKeeper] Middleware error:", error);
      return res.status(500).json({
        error: "Internal GateKeeper error",
        message: process.env.NODE_ENV === "production" ? undefined : error.message
      });
    });

    return router;
  }
}

function createGateKeeper(options = {}) {
  return new GateKeeperCore(options);
}

const defaultInstance = createGateKeeper();
module.exports = defaultInstance;
module.exports.createGateKeeper = createGateKeeper;
module.exports.GateKeeperCore = GateKeeperCore;
