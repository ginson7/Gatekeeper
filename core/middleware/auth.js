const express = require("express");
const { TokenService } = require("../services/tokenService");

function createAuthSystem(context) {
  const tokenService = new TokenService(() => context.getConfig());
  const router = express.Router();

  router.post("/login", async (req, res, next) => {
    try {
      const { userId, role, email } = req.body || {};
      if (!userId) {
        return res.status(400).json({ error: "userId is required" });
      }

      const tokens = await tokenService.issueTokens({
        id: userId,
        role,
        email
      });
      return res.json(tokens);
    } catch (error) {
      return next(error);
    }
  });

  router.post("/refresh", async (req, res, next) => {
    try {
      const { refreshToken } = req.body || {};
      if (!refreshToken) {
        return res.status(400).json({ error: "refreshToken is required" });
      }

      const response = await tokenService.refreshAccessToken(refreshToken);
      return res.json(response);
    } catch (error) {
      return next(error);
    }
  });

  const authenticate = async (req, res, next) => {
    try {
      const config = context.getConfig();
      if (!config.auth || !config.auth.enabled) {
        return next();
      }

      const header = req.headers.authorization || "";
      const parts = header.split(" ");
      if (parts.length !== 2 || parts[0] !== "Bearer") {
        return res.status(401).json({ error: "Missing or invalid authorization header" });
      }

      const payload = tokenService.verifyAccessToken(parts[1]);
      req.user = {
        id: payload.sub,
        role: payload.role,
        email: payload.email || null
      };
      return next();
    } catch (error) {
      return res.status(401).json({ error: "Invalid or expired access token" });
    }
  };

  const authorize = (allowedRoles) => {
    const normalizedRoles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
    return (req, res, next) => {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }
      if (!normalizedRoles.includes(req.user.role)) {
        return res.status(403).json({ error: "Insufficient permissions" });
      }
      return next();
    };
  };

  return {
    router,
    authenticate,
    authorize
  };
}

module.exports = { createAuthSystem };
