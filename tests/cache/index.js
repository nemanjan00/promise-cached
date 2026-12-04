const cache = require("../../src/cache");

const REDIS_URL = process.env.TEST_REDIS_URL || "redis://127.0.0.1:6379";

describe("cache", function() {
	it("It fails, when wront protocol for cache is configured", function(done) {
		cache("justsomebullchitprotocol://").then(() => {
			done(new Error("Accepted invalid protocol"));
		}).catch(() => {
			done();
		});
	});

	it("It uses environment variable if no url specified", function(done) {
		cache(undefined).then(() => {
			done();
		}).catch(() => {
			done(new Error("Did not use default URL"));
		});
	});

	it("Memory ttl timers do not keep the process alive", function(done) {
		cache("memory://", { ttl: 60 * 1000 }).then(implementation => {
			return implementation.store("unref", "value").then(() => {
				if(implementation._ttlTimeouts.unref.hasRef()) {
					done(new Error("Timer keeps the process alive"));
					return;
				}

				done();
			});
		}).catch(done);
	});

	it("Memory ttl works where timers have no unref", function(done) {
		cache("memory://", { ttl: 60 * 1000 }).then(implementation => {
			const originalSetTimeout = global.setTimeout;

			// Browsers return a number from setTimeout
			global.setTimeout = () => 1;

			let stored;

			try {
				stored = implementation.store("browser", "value");
			} finally {
				global.setTimeout = originalSetTimeout;
			}

			return stored.then(() => {
				return implementation.get("browser");
			}).then(value => {
				if(value == "value") {
					done();
				} else {
					done(new Error("Wrong value returned"));
				}
			});
		}).catch(done);
	});

	it("It rejects redis urls when redis packages are not installed", function(done) {
		const Module = require("module");

		const redisCachePath = require.resolve("../../src/cache/redis-cache");
		const cachedRedisCache = require.cache[redisCachePath];
		const originalLoad = Module._load;

		delete require.cache[redisCachePath];

		Module._load = function(request) {
			if(request == "node-cache-redis") {
				const error = new Error("Cannot find module 'node-cache-redis'");
				error.code = "MODULE_NOT_FOUND";
				throw error;
			}

			return originalLoad.apply(this, arguments);
		};

		const restore = () => {
			Module._load = originalLoad;

			if(cachedRedisCache !== undefined) {
				require.cache[redisCachePath] = cachedRedisCache;
			}
		};

		cache(REDIS_URL).then(() => {
			restore();
			done(new Error("Accepted redis url without redis packages"));
		}).catch(error => {
			restore();

			if(error.code == "MODULE_NOT_FOUND") {
				done();
			} else {
				done(error);
			}
		});
	});

	require("./storage")("Memory", cache("memory://", { ttl: 1000 }), true);
	require("./storage")("Redis", cache(REDIS_URL, { ttl: 1000 }), true);

	require("./storage")("Memory without ttl", cache("memory://"));
	require("./storage")("Redis without ttl", cache(REDIS_URL));
});
