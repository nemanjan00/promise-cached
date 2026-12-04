const url = require("url");

const config = require("../config");

// Engines are required on first use, so redis packages are only needed for redis:// urls
const engines = {
	memory: () => require("./memory-cache"),
	redis: () => require("./redis-cache")
};

module.exports = (connectionUrl, options) => {
	const settingsUrl = connectionUrl || config.get("CACHE_URL");

	const settings = url.parse(settingsUrl);

	settings.protocol = settings.protocol.split(":").join("");

	if(engines[settings.protocol] == undefined) {
		return Promise.reject("Specified cache protocol is not recognised: " + settingsUrl);
	}

	let engine;

	try {
		engine = engines[settings.protocol]();
	} catch(error) {
		return Promise.reject(error);
	}

	return engine(settingsUrl, options);
};

