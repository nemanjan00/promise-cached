const crypto = require("crypto");

const cache = require("../cache");
const promisify = require("../promisify");

module.exports = (...args) => {
	const wrapper = {
		_name: undefined,
		_child: undefined,
		_options: undefined,

		_cacheEngine: undefined,

		_initPromise: undefined,

		// Calls in flight, by key, so concurrent misses share one call
		_pending: {},

		_init: (name, child, options) => {
			wrapper._name = name;
			wrapper._child = child;
			wrapper._options = options || {};

			// Priority: options.cacheEngine, then options.cacheUrl, then CACHE_URL from env
			let engine;

			if(wrapper._options.cacheEngine !== undefined) {
				engine = promisify(wrapper._options.cacheEngine);
			} else {
				engine = cache(wrapper._options.cacheUrl, wrapper._options);
			}

			wrapper._initPromise = engine.then(cacheEngine => {
				wrapper._cacheEngine = cacheEngine;
			});

			// Init errors reach callers through calee; this only stops an unhandled rejection
			wrapper._initPromise.catch(() => {});

			return wrapper.calee;
		},

		calee: (...args) => {
			const argsHash = wrapper._name + ":" + crypto.createHash("sha256").update(JSON.stringify(args), "utf8").digest("hex");

			if(wrapper._pending[argsHash] !== undefined) {
				return wrapper._pending[argsHash];
			}

			const pending = new Promise((resolve, reject) => {
				wrapper._initPromise.then(() => {
					wrapper._cacheEngine.get(argsHash).then((result) => {
						resolve(result);
					}).catch(() => {
						promisify(wrapper._child(...args)).then((result) => {
							wrapper._cacheEngine.store(argsHash, result);

							resolve(result);
						}).catch(reject);
					});
				}).catch(reject);
			});

			wrapper._pending[argsHash] = pending;

			const settle = () => {
				delete wrapper._pending[argsHash];
			};

			pending.then(settle, settle);

			return pending;
		}
	};

	return wrapper._init(...args);
};

