// background service worker
const DEFAULT_INTERVAL = 10; // seconds
 
// helper to get stored settings
async function getSettings() {
  return new Promise(resolve => {
chrome.storage.local.get({ interval: DEFAULT_INTERVAL, enabled: false }, items => {
      resolve(items);
    });
  });
}
 
async function setAlarmForInterval(intervalSec) {
  chrome.alarms.clear('rotate');
  chrome.alarms.create('rotate', { periodInMinutes: Math.max(1, intervalSec / 60) || 1/60 });
  // periodInMinutes must be >= 1/60 for sub-minute; uses floats. Some throttling may apply.
}
 
async function stopAlarm() {
  chrome.alarms.clear('rotate');
}
 
// rotate tabs in current window
async function rotateTabs() {
  try {
const win = await new Promise(res => chrome.windows.getCurrent({ populate: true }, res));
    if (!win || !win.tabs) return;
const tabs = win.tabs.filter(t => !t.discarded && !t.url.startsWith('chrome://') && !t.url.startsWith('chrome-extension://') && t.id);
    if (!tabs.length) return;
 
    const activeIndex = tabs.findIndex(t => t.active);
    const nextIndex = (activeIndex + 1) % tabs.length;
    const nextTab = tabs[nextIndex];
 
if (nextTab && nextTab.id) {
chrome.tabs.update(nextTab.id, { active: true });
      // also focus the window (useful if multiple windows exist)
chrome.windows.update(win.id, { focused: true });
    }
  } catch (e) {
    console.error('rotateTabs error', e);
  }
}
 
// alarm listener
chrome.alarms.onAlarm.addListener(async alarm => {
if (alarm.name !== 'rotate') return;
  const { enabled } = await getSettings();
  if (!enabled) return;
  rotateTabs();
});
 
// messages from popup
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.cmd === 'start') {
    const sec = Number(msg.interval) || DEFAULT_INTERVAL;
chrome.storage.local.set({ interval: sec, enabled: true }, () => {
      setAlarmForInterval(sec);
      sendResponse({ status: 'started', interval: sec });
    });
    return true; // indicate async response
  }
  if (msg.cmd === 'stop') {
chrome.storage.local.set({ enabled: false }, () => {
      stopAlarm();
      sendResponse({ status: 'stopped' });
    });
    return true;
  }
  if (msg.cmd === 'get') {
    getSettings().then(settings => sendResponse(settings));
    return true;
  }
});