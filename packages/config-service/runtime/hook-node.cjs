const { AsyncLocalStorage } = require("node:async_hooks");
exports.createHookScope = () => {
  const storage = new AsyncLocalStorage();
  return {
    active: () => storage.getStore()?.active === true,
    run: callback => storage.run({ active: true }, async () => {
      try { return await callback(); }
      finally { storage.getStore().active = false; }
    }),
  };
};
