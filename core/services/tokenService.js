const jwt = require("jsonwebtoken");
const { v4: uuidv4 } = require("uuid");
const { redisService } = require("./redisService");

class TokenService {
  constructor(configProvider) {
    this.getConfig = configProvider;
  }

  async issueTokens(user) {
    const config = this.getConfig();
    const authConfig = config.auth || {};
    const redisConfig = config.redis || {};
    const client = await redisService.getClient(redisConfig.url);

    const tokenPayload = {
      sub: user.id,
      role: user.role || authConfig.defaultRole || "user",
      email: user.email || null
    };

    const accessToken = jwt.sign(tokenPayload, authConfig.jwtSecret, {
      expiresIn: authConfig.accessTokenTtlSeconds || 900
    });

    const refreshId = uuidv4();
    const refreshToken = jwt.sign({ ...tokenPayload, jti: refreshId }, authConfig.refreshSecret, {
      expiresIn: authConfig.refreshTokenTtlSeconds || 604800
    });

    const refreshKey = `refresh_token:${refreshId}`;
    await client.set(refreshKey, JSON.stringify(tokenPayload), {
      EX: authConfig.refreshTokenTtlSeconds || 604800
    });

    return { accessToken, refreshToken };
  }

  async refreshAccessToken(refreshToken) {
    const config = this.getConfig();
    const authConfig = config.auth || {};
    const redisConfig = config.redis || {};
    const client = await redisService.getClient(redisConfig.url);

    const decoded = jwt.verify(refreshToken, authConfig.refreshSecret);
    const refreshKey = `refresh_token:${decoded.jti}`;
    const exists = await client.get(refreshKey);
    if (!exists) {
      throw new Error("Refresh token is invalid or expired");
    }

    const accessToken = jwt.sign(
      { sub: decoded.sub, role: decoded.role, email: decoded.email || null },
      authConfig.jwtSecret,
      { expiresIn: authConfig.accessTokenTtlSeconds || 900 }
    );

    return { accessToken };
  }

  verifyAccessToken(token) {
    const config = this.getConfig();
    const authConfig = config.auth || {};
    return jwt.verify(token, authConfig.jwtSecret);
  }
}

module.exports = { TokenService };
