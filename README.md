# promise-cached [![See on Github](https://github.com/themes/tactile/images/octocat-icon.png)](https://github.com/nemanjan00/promise-cached#promise-cached-)

[![CI](https://github.com/nemanjan00/promise-cached/actions/workflows/ci.yml/badge.svg)](https://github.com/nemanjan00/promise-cached/actions/workflows/ci.yml)

Transparent cache for functions that return promises, for Node.js. Wrap a function once, and calls
with the same arguments are answered from a memory or Redis cache.

## Table of contents

<!-- vim-markdown-toc GFM -->

* [Features](#features)
* [Constraints](#constraints)
* [Installation](#installation)
	* [Yarn](#yarn)
	* [NPM](#npm)
	* [Redis cache](#redis-cache)
* [Usage](#usage)
	* [Basic usage](#basic-usage)
	* [Options](#options)
	* [Choosing the cache](#choosing-the-cache)
	* [Concurrent calls](#concurrent-calls)
	* [Speeding up existing functions](#speeding-up-existing-functions)
	* [Custom cache engines](#custom-cache-engines)
* [Contribution guide](#contribution-guide)
	* [Editorconfig](#editorconfig)
	* [Running tests](#running-tests)
	* [Running linter](#running-linter)
	* [CI](#ci)
	* [Version numbering](#version-numbering)
* [Changelog](#changelog)
* [Authors](#authors)

<!-- vim-markdown-toc -->

## Features

* One line to cache any function that returns a promise (or a plain value).
* Results are cached per wrapped function and per arguments.
* Concurrent calls with the same arguments share one call to the wrapped function.
* Rejections are never cached.
* Memory cache with no dependencies, or Redis when it is installed.

## Constraints

* Arguments must be JSON serializable: the cache key is a hash of `JSON.stringify(args)`.
* With the Redis cache, results must be JSON serializable too.
* The memory cache returns the cached object itself, not a copy. A caller that modifies a cached
  result modifies it for every later caller.

## Installation

This package is distributed through [npm](https://www.npmjs.com/) and can be installed with any
Node package manager.

### Yarn

```bash
yarn add promise-cached
```

### NPM

```bash
npm install promise-cached --save
```

### Redis cache

The memory cache has no dependencies. To cache in Redis, install the Redis packages as well. They
are optional peer dependencies, needed only for `redis://` urls:

```bash
yarn add promise-cached redis node-cache-redis
```

Without them, a wrapper set up with a `redis://` url rejects its calls with `MODULE_NOT_FOUND`.

## Usage

### Basic usage

```javascript
const wrapper = require("promise-cached");

// This is a very slow function that returns the same response, every time, for the same params
const sleepAndReturn = (message) => {
	return new Promise((resolve) => {
		setTimeout(() => {
			resolve(message);
		}, 1000);
	});
};

const options = {
	ttl: 10 * 1000 // Cache lasts for 10 seconds
};

// This function acts just like the one above, except it is very fast after the first time
const cachedFunction = wrapper("sleepAndReturn", sleepAndReturn, options);

cachedFunction("💪").then(() => {
	console.log("This took 1s");

	cachedFunction("💪").then(() => {
		console.log("This was instant!");
	});
});
```

`wrapper(name, fn, options)` returns the cached function. `name` keeps the keys of different
functions apart, so give each wrapped function its own.

### Options

| Option | Meaning |
|---|---|
| `ttl` | How long a result stays cached, in milliseconds. Without it, results never expire |
| `cacheUrl` | Cache to use, `memory://` or `redis://host:port` |
| `cacheEngine` | A cache engine object, or a promise of one (see [Custom cache engines](#custom-cache-engines)) |

Expiry timers of the memory cache do not keep the process alive.

### Choosing the cache

The cache is chosen in this order:

1. `cacheEngine` option
2. `cacheUrl` option
3. `CACHE_URL` environment variable
4. `memory://`

So options always win over the environment.

### Concurrent calls

Calls with the same arguments that arrive while the first one is still running share its
promise, so the wrapped function runs once instead of once per caller. When it rejects, every
waiting caller gets the rejection, and the next call runs the function again.

### Speeding up existing functions

You can, for example, use this library to cache HTTP responses:

```javascript
const wrapper = require("promise-cached");

const options = {
	ttl: 10 * 1000 // Cache lasts for 10 seconds
};

const axios = require("axios");

const originalGet = axios.get;

axios.get = wrapper("axios.get", originalGet, options);
```

### Custom cache engines

A cache engine is an object with three functions, each returning a promise:

| Function | Does |
|---|---|
| `store(key, value)` | Stores `value` under `key` |
| `get(key)` | Resolves with the value, **rejects when `key` is not set** |
| `clear(key)` | Removes `key` |

```javascript
const cache = require("promise-cached/src/cache");

// Share one Redis connection between wrappers
const engine = cache("redis://127.0.0.1:6379", { ttl: 60 * 1000 });

const cachedA = wrapper("a", a, { cacheEngine: engine });
const cachedB = wrapper("b", b, { cacheEngine: engine });
```

## Contribution guide

### Editorconfig

To keep code style the same across the project, we rely on the
[editorconfig](https://editorconfig.org/) standard. You can probably find a plugin for your editor
(if it is not included by default) on the [official website](https://editorconfig.org/).

### Running tests

Tests run with [mocha](https://mochajs.org/), and [nyc](https://github.com/istanbuljs/nyc)
**requires 100 % coverage** of statements, branches, functions and lines, so `yarn test` fails
below that.

The Redis engine tests need a Redis. They use `redis://127.0.0.1:6379`, or `TEST_REDIS_URL`:

```bash
yarn test

# Redis somewhere else
TEST_REDIS_URL=redis://127.0.0.1:16379 yarn test

# A throwaway Redis for the tests
docker run --rm -d --name promise-cached-redis -p 127.0.0.1:16379:6379 redis:7-alpine
TEST_REDIS_URL=redis://127.0.0.1:16379 yarn test
docker stop promise-cached-redis

# or for npm
npm test
```

### Running linter

```bash
# Staged files only, as the pre-commit hook does
yarn lint

# Everything
yarn lint-all
```

The pre-commit hook ([husky](https://github.com/typicode/husky)) runs `yarn lint`.

### CI

The same two jobs run on GitHub Actions (`.github/workflows/ci.yml`, on every push and pull
request) and on GitLab (`.gitlab-ci.yml`):

* `lint`: `yarn lint-all`
* `test`: `yarn test` against a Redis service. It fails below 100 % coverage. GitLab also shows
  the coverage figure.

### Version numbering

We use the [semver](https://semver.org/) version numbering standard.

## Changelog

### 0.0.5

* No runtime dependencies. `redis` and `node-cache-redis` are optional peer dependencies, loaded
  only for `redis://` urls. `eslint`, `husky` and `implement-js` moved to dev dependencies.
* Concurrent calls with the same arguments share one call to the wrapped function.
* The `cacheEngine` option is used. Before, it was overwritten by `cacheUrl`/`CACHE_URL`.
* Memory cache expiry timers no longer keep the process alive.

## Authors

* [nemanjan00](https://github.com/nemanjan00)
