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

	require("./storage")("Memory", cache("memory://", { ttl: 1000 }), true);
	require("./storage")("Redis", cache(REDIS_URL, { ttl: 1000 }), true);

	require("./storage")("Memory without ttl", cache("memory://"));
	require("./storage")("Redis without ttl", cache(REDIS_URL));
});
