// background.js - Minimal background worker for dictation

console.log('Code Dictation background worker started');

// Handle stop dictation command from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'stopDictation') {
        // Close popup if open
        chrome.action.setPopup({ popup: '' });
        sendResponse({ success: true });
    }
    return true;
});