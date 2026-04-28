const { createClient } = require("redis");

class RedisService {
  constructor() {
    this.client = null;
    this.redisUrl = null;
    this.lastErrorMessage = null;
  }

  async connect(redisUrl) {
    if (this.client && this.client.isOpen && this.redisUrl === redisUrl) {
      return this.client;
    }

    if (this.client && this.client.isOpen) {
      await this.client.quit();
    }

    this.redisUrl = redisUrl;
    this.client = createClient({
      url: redisUrl,
      socket: {
        connectTimeout: 2000,
        reconnectStrategy: (retries) => {
          if (retries >= 3) {
            return new Error("Redis reconnect retries exhausted");
          }
          return Math.min(100 * retries, 1000);
        }
      }
    });
    this.client.on("error", (error) => {
      const message = error.message || "Unknown redis error";
      if (this.lastErrorMessage !== message) {
        console.error("[GateKeeper][Redis] Client error:", message);
        this.lastErrorMessage = message;
      }
    });

    await this.client.connect();
    return this.client;
  }

  async getClient(redisUrl) {
    if (!this.client || !this.client.isOpen || this.redisUrl !== redisUrl) {
      await this.connect(redisUrl);
    }
    return this.client;
  }

  async close() {
    if (this.client && this.client.isOpen) {
      await this.client.quit();
    }
    this.client = null;
    this.redisUrl = null;
  }
}

const redisService = new RedisService();
module.exports = { redisService };
