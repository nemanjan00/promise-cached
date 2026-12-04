# Notes for Claude

Always use the `/implement-js` skill when changing code here.

- Runtime code has **no dependencies**. `redis` and `node-cache-redis` are optional peer
  dependencies, needed only for `redis://` cache urls; `src/cache/index.js` requires each engine
  on first use. Don't add anything to `dependencies` without a good reason.
- Tests are mocha (`yarn test`). nyc **requires 100 % coverage**, so new code needs tests. The
  Redis engine tests need a Redis, at `TEST_REDIS_URL` or `redis://127.0.0.1:6379`.
- `yarn lint` checks staged files only (it is the pre-commit hook, husky 4). `yarn lint-all`
  checks everything.
- CI runs on GitHub Actions (`.github/workflows/ci.yml`) and GitLab (`.gitlab-ci.yml`), with the
  same `lint` and `test` jobs (Redis service). Keep the two in step. Node from 25 on has no
  yarn, so both install it.
- Keep the README changelog up to date with each version.
