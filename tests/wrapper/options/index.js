const wrapper = require("../../../src/wrapper");

describe("wrapper options", function() {
	it("It works without options", function(done) {
		wrapper("options1", () => "value")().then(value => {
			if(value == "value") {
				done();
			} else {
				done(new Error("Returned wrong value"));
			}
		}).catch(() => {
			done(new Error("Function rejected"));
		});
	});

	it("It rejects calls when the cache can not be set up", function(done) {
		let calls = 0;

		const wrapped = wrapper("options2", () => {
			calls++;

			return "value";
		}, {
			cacheUrl: "invalidprotocol://"
		});

		wrapped().then(() => {
			done(new Error("Function resolved"));
		}).catch(() => {
			if(calls !== 0) {
				done(new Error("Function was called without a cache"));
				return;
			}

			done();
		});
	});
});
