// Counts at most one visit per service every 30 minutes, only on sites the user granted.
importScripts("providers.js");

chrome.tabs.onUpdated.addListener((_tabId, change, tab) => {
  if (change.status !== "complete" || !tab.url) return;
  const host = new URL(tab.url).hostname.replace(/^www\./, "");
  const provider = providers.find((p) => p.domains.some((d) => host === d || host.endsWith("." + d)));
  if (provider) queue = queue.then(() => record(provider.name)).catch(() => {});
});

let queue = Promise.resolve();

async function record(name) {
  // tab.url is also visible after a click on the icon, so check the opt-in explicitly.
  const origins = chrome.runtime.getManifest().optional_host_permissions;
  if (!(await chrome.permissions.contains({ origins }))) return;
  const { usage = {}, lastSeen = {} } = await chrome.storage.local.get(["usage", "lastSeen"]);
  const now = Date.now();
  if (now - (lastSeen[name] ?? 0) < 30 * 60 * 1000) return;
  const date = new Date(now - new Date().getTimezoneOffset() * 60000);
  const limit = new Date(date.getTime() - 40 * 86400000).toISOString().slice(0, 10);
  const key = date.toISOString().slice(0, 10) + "|" + name;
  const kept = Object.fromEntries(Object.entries(usage).filter(([k]) => k.slice(0, 10) >= limit));
  kept[key] = (kept[key] ?? 0) + 1;
  await chrome.storage.local.set({ usage: kept, lastSeen: { ...lastSeen, [name]: now } });
}
