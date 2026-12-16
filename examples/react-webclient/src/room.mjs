import { createBoundClient } from "@weaver-conf/weaver-client/bound";
import { openAuthority } from "./authority.mjs";

function recentAudit() {
  let records = [];
  const listeners = new Set();
  return {
    append(record) {
      records = [...records.slice(-49), record];
      for (const notify of listeners) notify();
    },
    getRecords: () => records,
    subscribe(notify) { listeners.add(notify); return () => listeners.delete(notify); },
  };
}

export async function openRoom() {
  const audit = recentAudit();
  const host = await openAuthority(audit.append);
  const client = createBoundClient(host.reader, host.writer);
  const path = ["palette"];
  async function check(pending) {
    const result = await pending;
    if (!result.success) throw new Error(result.error.code);
  }
  return {
    schema: host.schema, getAudit: audit.getRecords, subscribeAudit: audit.subscribe,
    getPalette: () => client.get(path),
    subscribe: notify => client.onChange(path, notify),
    select: value => check(client.set(path, value)),
    reset: () => check(client.remove(path)), close: host.close,
  };
}
