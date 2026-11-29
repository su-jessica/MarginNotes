chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: 'margin-annotate', title: 'Comment / question on this passage', contexts: ['selection'] });
    chrome.contextMenus.create({ id: 'margin-notebook', title: 'Review your thoughts', contexts: ['action'] });
  });
});

async function activate(tab, selectionText) {
  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['core.js', 'ui.js', 'content.js'] });
    await chrome.tabs.sendMessage(tab.id, { type: 'margin-open', selectionText });
  } catch {
    await chrome.tabs.create({ url: chrome.runtime.getURL('notebook.html?help=1') });
  }
}
chrome.action.onClicked.addListener(tab => activate(tab));
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'margin-notebook') chrome.runtime.openOptionsPage();
  else activate(tab, info.selectionText);
});
chrome.runtime.onMessage.addListener((message, sender) => {
  if (sender.id === chrome.runtime.id && message.type === 'margin-notebook') chrome.runtime.openOptionsPage();
});
