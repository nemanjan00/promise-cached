# Notes for Claude

Always use the `/implement-js` skill when changing code here.

- Runtime code has **no dependencies**. `redis` and `node-cache-redis` are optional peer
  dependencies, needed only for `redis://` cache urls; `src/cache/index.js` requires each engine
  on first use. Don't add anything to `dependencies` without a good reason.
- Tests are mocha (`yarn test`). The Redis engine tests need a Redis, at `TEST_REDIS_URL` or
  `redis://127.0.0.1:6379`.
- The pre-commit hook (husky 4) runs `yarn lint`.
