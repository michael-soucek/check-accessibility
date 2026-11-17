// The background service worker: no page of its own, it just reacts to events.
//
// Clicking our toolbar icon (or pressing Alt+Shift+A) does two things:
//   1. Chrome grants "activeTab": permission to read THAT tab, until it
//      navigates away. This is the only way the extension gets page access.
//   2. We open the side panel and leave a note asking it to check the tab.
// The side panel does the actual checking (see sidepanel/scan.ts).

import { REQUEST_KEY, type ScanRequest } from "../lib/messages";

export default defineBackground(() => {
  chrome.action.onClicked.addListener((tab) => {
    if (tab.id === undefined) return;
    // open() must be called straight away, while Chrome still counts this as
    // the person's click; awaiting anything first would make it fail.
    void chrome.sidePanel.open({ tabId: tab.id, windowId: tab.windowId });
    const request: ScanRequest = { tabId: tab.id, windowId: tab.windowId, at: Date.now() };
    void chrome.storage.session.set({ [REQUEST_KEY]: request });
  });

  // Results for a tab go stale when it navigates or reloads; drop them when it closes.
  chrome.tabs.onRemoved.addListener((tabId) => void chrome.storage.session.remove(`result:${tabId}`));
});
