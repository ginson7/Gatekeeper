# GateKeeper

GateKeeper is a pluggable API Gateway + CLI for Node.js backends. It provides JWT auth (access + refresh), RBAC, Redis-backed distributed rate limiting, and route-level validation plugins with dynamic config reload.

## Architecture

```mermaid
flowchart LR
    A[Developer CLI] --> B[gatekeeper.config.json]
    B --> C[ConfigLoader + Watcher]
    C --> D[GateKeeper Middleware Pipeline]
    D --> E[Auth + RBAC]
    D --> F[Redis Sliding Window]
    D --> G[Plugin Validator Runtime]
    E --> H[Access Token JWT]
    E --> I[Refresh Token JWT + Redis Store]
```

## Project Layout

```text
gatekeeper/
├── core/
│   ├── middleware/
│   ├── services/
│   ├── config/
│   └── index.js
├── cli/
│   ├── commands/
│   └── index.js
├── plugins/
├── config/
├── examples/express-app/
├── tests/load/
└── docker-compose.yml
```

## Install

```bash
npm install
npm link
```

Now `gatekeeper` is available as a command.

## SDK Integration

```js
const express = require("express");
const createGateKeeper = require("gatekeeper-core");

const app = express();
const gatekeeper = createGateKeeper({ configPath: "config/gatekeeper.config.json" });

app.use(gatekeeper.initialize());
```

## Auth Flow

1. Client calls `POST /gatekeeper/login` with `{ userId, role, email }`
2. GateKeeper returns:
   - short-lived `accessToken` (default 15 min)
   - long-lived `refreshToken` (default 7 days)
3. Client uses `Authorization: Bearer <accessToken>` for API requests
4. Client calls `POST /gatekeeper/refresh` with `{ refreshToken }` to get a new access token
5. Refresh tokens are persisted in Redis (`refresh_token:<jti>`) and expire automatically

## CLI Usage

### Init

```bash
gatekeeper init
```

### Enable / Disable Features

```bash
gatekeeper enable auth
gatekeeper enable rateLimit
gatekeeper disable auth
```

### Update Config

```bash
gatekeeper config set rateLimit.limits.free 200
gatekeeper config set routes./api/orders.validator orderValidator.js
```

### Register Plugin

```bash
gatekeeper plugin add ./myValidator.js
```

### Reload Config

```bash
gatekeeper reload
```

`ConfigLoader` also watches the config file and applies changes without restart.

## Plugin System

Create a plugin file:

```js
module.exports = function(req) {
  if (!req.body.email.includes("@")) {
    throw new Error("Invalid email");
  }
};
```

Register it:

```bash
gatekeeper plugin add ./myValidator.js
```

Attach it to a route in `config/gatekeeper.config.json`:

```json
{
  "routes": {
    "/api/orders": {
      "auth": true,
      "role": ["user", "premium", "admin"],
      "validator": "myValidator.js"
    }
  }
}
```

## Dynamic Configuration

`core/config/configLoader.js` watches `gatekeeper.config.json`. On file changes:

- middleware reads fresh config on next request
- feature toggles apply instantly (`auth.enabled`, `rateLimit.enabled`)
- route auth/role/validator policies update without process restart

## Rate Limiting

- Sliding-window algorithm using Redis sorted sets
- Key format: `rate_limit:{userId}`
- `failOpen` support so APIs can stay available during transient Redis outages
- Per-role limits from config:
  - free: 100/min
  - premium: 1000/min
  - admin: 2000/min

Headers returned:

- `X-RateLimit-Limit`
- `X-RateLimit-Remaining`
- `X-RateLimit-Window`

## Run Example App

```bash
npm install
npm run start:example
```

Endpoints:

- `POST /gatekeeper/login`
- `POST /gatekeeper/refresh`
- `GET /api/public`
- `GET /api/admin`
- `GET /api/premium`
- `POST /api/orders`

## Docker Setup

```bash
docker compose up --build
```

This starts:

- Redis (`localhost:6379`)
- Example app (`localhost:3000`)

## Load Testing

```bash
npm run load:test
```

Environment variables:

- `BASE_URL` (default `http://localhost:3000`)
- `REQUESTS` (default `500`)
- `CONCURRENCY` (default `25`)

Use it to verify auth + rate limiting behavior under concurrent traffic.

## Production Notes

- Replace default JWT secrets via config or secret manager
- Use TLS termination at ingress
- Configure Redis with auth + persistence
- Add structured logging and metrics around 401/403/429 patterns
- Consider external user identity provider for `/login` credential validation
