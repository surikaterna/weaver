// Browsers have no portable async call context. Fail closed for this root only.
export function createHookScope() {
  let pending = 0;
  return {
    active: () => pending > 0,
    async run(callback) {
      pending++;
      try { return await callback(); }
      finally { pending--; }
    },
  };
}
