const startBtn = document.getElementById('start');
const stopBtn = document.getElementById('stop');
const intervalInput = document.getElementById('interval');
const statusDiv = document.getElementById('status');
 
function updateStatus(text) { statusDiv.textContent = text; }
 
async function loadState() {
  chrome.runtime.sendMessage({ cmd: 'get' }, resp => {
    if (!resp) return;
    intervalInput.value = resp.interval || 10;
    updateStatus(resp.enabled ? `Running — ${resp.interval}s` : 'Stopped');
  });
}
 
startBtn.addEventListener('click', () => {
  const interval = parseInt(intervalInput.value, 10) || 10;
  chrome.runtime.sendMessage({ cmd: 'start', interval }, resp => {
    if (resp && resp.status === 'started') updateStatus(`Running — ${resp.interval}s`);
  });
});
 
stopBtn.addEventListener('click', () => {
  chrome.runtime.sendMessage({ cmd: 'stop' }, resp => {
    if (resp && resp.status === 'stopped') updateStatus('Stopped');
  });
});
 
document.addEventListener('DOMContentLoaded', loadState);