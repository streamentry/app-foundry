/* global chrome -- browser-extension service worker. */
const url = chrome.runtime.getURL('index.html');
async function openApp() {
  const [tab] = await chrome.tabs.query({ url });
  if (!tab) {
    await chrome.tabs.create({ url });
    return;
  }
  await chrome.tabs.update(tab.id, { active: true });
  await chrome.windows.update(tab.windowId, { focused: true });
}
chrome.action.onClicked.addListener(openApp);
chrome.notifications.onClicked.addListener(openApp);
chrome.runtime.onMessage.addListener(({ time, body }, sender, reply) => {
  if (sender.url !== url) return false;
  (async () => {
    await chrome.alarms.clearAll();
    await chrome.notifications.clear('due');
    if (time > Date.now()) await chrome.alarms.create(body, { when: time });
  })().then(
    () => reply(true),
    () => reply(false),
  );
  return true;
});
chrome.alarms.onAlarm.addListener((alarm) =>
  chrome.notifications.create('due', {
    type: 'basic',
    iconUrl: 'icon.png',
    title: chrome.runtime.getManifest().name,
    message: alarm.name,
  }),
);
