const cache = require("../src/cache");

describe("promise-cached", function() {
	require("./wrapper")("");
	require("./wrapper")(" with passed engine", cache());
	require("./wrapper/options");

	require("./promisify");
	require("./config");

	require("./cache");
});

