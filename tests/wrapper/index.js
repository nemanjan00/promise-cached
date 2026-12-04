const wrapper = require("../../src/wrapper");
const cache = require("../../src/cache");

module.exports = (sufix, promise) => {
	describe("promisify" + sufix, function() {
		it("It should pass resolved value", function(done) {
			wrapper("test1", () => "value", {cacheEngine: promise})().then(value => {
				if(value == "value") {
					done();
				} else {
					done(new Error("Returned wrong value"));
				}
			}).catch(() => {
				done(new Error("Function rejected"));
			});
		});

		it("It should pass rejected value", function(done) {
			wrapper("test2", () => Promise.reject("value"), {cacheEngine: promise})().then(() => {
				done(new Error("Function resolved"));
			}).catch(value => {
				if(value == "value") {
					done();
				} else {
					done(new Error("Returned wrong value"));
				}
			});
		});

		it("It should cache response", function(done) {
			const slowFunction = (message) => {
				return new Promise((resolve) => {
					setTimeout(() => {
						resolve(message);
					}, 1000);
				});
			};

			const fasterFunction = wrapper("test3", slowFunction, {cacheEngine: promise});

			Promise.race([
				(() => {
					return new Promise(resolve => {
						fasterFunction("value").then(value => {
							if(value == "value") {
								fasterFunction("value").then(value => {
									if(value == "value") {
										resolve("valid");
									} else {
										done(new Error("Returned wrong value"));
									}
								}).catch(() => {
									done(new Error("Function rejected"));
								});
							} else {
								done(new Error("Returned wrong value"));
							}
						}).catch(() => {
							done(new Error("Function rejected"));
						});
					});
				})(),
				(() => {
					return new Promise((resolve) => {
						setTimeout(() => {
							resolve("invalid");
						}, 2000);
					});
				})()
			]).then(result => {
				if(result == "valid") {
					done();
					return;
				}

				done(new Error("Did not use cache"));
			});
		});
		it("It should share one call between concurrent misses", function(done) {
			let calls = 0;

			const slowFunction = (message) => {
				calls++;

				return new Promise((resolve) => {
					setTimeout(() => {
						resolve(message);
					}, 100);
				});
			};

			const fasterFunction = wrapper("test4" + sufix, slowFunction, {cacheEngine: promise});

			Promise.all([
				fasterFunction("value"),
				fasterFunction("value"),
				fasterFunction("value")
			]).then(values => {
				if(calls !== 1) {
					done(new Error(`Function was called ${calls} times`));
					return;
				}

				if(values.some(value => value != "value")) {
					done(new Error("Returned wrong value"));
					return;
				}

				done();
			}).catch(done);
		});

		it("It should call again after a shared call rejects", function(done) {
			let calls = 0;

			const failingFunction = () => {
				calls++;

				return Promise.reject("value");
			};

			const wrapped = wrapper("test5" + sufix, failingFunction, {cacheEngine: promise});

			Promise.all([
				wrapped().catch(error => error),
				wrapped().catch(error => error)
			]).then(() => {
				return wrapped().catch(error => error);
			}).then(() => {
				if(calls !== 2) {
					done(new Error(`Function was called ${calls} times`));
					return;
				}

				done();
			}).catch(done);
		});
		it("It should prefer passed engine over cacheUrl and env", function(done) {
			const previous = process.env.CACHE_URL;
			process.env.CACHE_URL = "invalidenv://";

			const wrapped = wrapper("test6" + sufix, () => "value", {
				cacheEngine: cache("memory://"),
				cacheUrl: "invalidurl://"
			});

			if(previous === undefined) {
				delete process.env.CACHE_URL;
			} else {
				process.env.CACHE_URL = previous;
			}

			wrapped().then(value => {
				if(value == "value") {
					done();
				} else {
					done(new Error("Returned wrong value"));
				}
			}).catch(() => {
				done(new Error("Passed engine was not used"));
			});
		});
	});
};
