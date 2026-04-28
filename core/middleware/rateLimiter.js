const { redisService } = require("../services/redisService");

function createRateLimiter(context) {
  return async (req, res, next) => {
    const config = context.getConfig();
    const rateConfig = config.rateLimit || {};
    try {
      if (!rateConfig.enabled) {
        return next();
      }

      const redisConfig = config.redis || {};
      const client = await redisService.getClient(redisConfig.url);
      const windowSeconds = rateConfig.windowSeconds || 60;
      const now = Date.now();
      const windowStart = now - windowSeconds * 1000;
      const userId = req.user?.id || req.ip || "anonymous";
      const userRole = req.user?.role || "free";
      const roleLimit = rateConfig.limits?.[userRole];
      const maxRequests = Number.isInteger(roleLimit) ? roleLimit : (rateConfig.fallbackLimit || 50);
      const key = `rate_limit:${userId}`;

      const tx = client.multi();
      tx.zRemRangeByScore(key, 0, windowStart);
      tx.zCard(key);
      tx.zAdd(key, [{ score: now, value: `${now}-${Math.random()}` }]);
      tx.expire(key, windowSeconds);
      const txResult = await tx.exec();
      const currentCount = Number(txResult?.[1] || 0);

      res.setHeader("X-RateLimit-Limit", maxRequests);
      res.setHeader("X-RateLimit-Remaining", Math.max(maxRequests - currentCount - 1, 0));
      res.setHeader("X-RateLimit-Window", windowSeconds);

      if (currentCount >= maxRequests) {
        return res.status(429).json({ error: "Rate limit exceeded" });
      }

      return next();
    } catch (error) {
      if (rateConfig.failOpen !== false) {
        return next();
      }
      return next(error);
    }
  };
}

module.exports = { createRateLimiter };
