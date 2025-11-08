// options.js - Settings page logic

const apiKeyInput = document.getElementById('apiKey');
const saveButton = document.getElementById('saveButton');
const testButton = document.getElementById('testButton');
const successMessage = document.getElementById('successMessage');

document.addEventListener('DOMContentLoaded', () => {
    chrome.storage.local.get(['geminiApiKey'], (result) => {
        if (result.geminiApiKey) {
            apiKeyInput.value = result.geminiApiKey;
        }
    });
});

saveButton.addEventListener('click', () => {
    const apiKey = apiKeyInput.value.trim();
    
    if (!apiKey) {
        alert('Please enter an API key');
        return;
    }
    
    if (!apiKey.startsWith('AIza')) {
        alert('Invalid API key format. Gemini API keys should start with "AIza"');
        return;
    }
    
    chrome.storage.local.set({ geminiApiKey: apiKey }, () => {
        showSuccessMessage('Settings saved successfully!');
    });
});

testButton.addEventListener('click', async () => {
    const apiKey = apiKeyInput.value.trim();
    
    if (!apiKey) {
        alert('Please enter an API key first');
        return;
    }
    
    testButton.textContent = '🔄 Testing...';
    testButton.disabled = true;
    
    try {
        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${apiKey}`;
        
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{
                    parts: [{ text: 'Say "Hello, API test successful!"' }]
                }]
            })
        });
        
        if (response.ok) {
            const result = await response.json();
            if (result.candidates?.[0]?.content?.parts?.[0]?.text) {
                showSuccessMessage('✅ API key is valid and working!');
            } else {
                alert('❌ API returned unexpected response. Key may be invalid.');
            }
        } else {
            const error = await response.json();
            alert(`❌ API test failed: ${error.error?.message || 'Invalid API key'}`);
        }
    } catch (error) {
        alert(`❌ Test failed: ${error.message}. Check your internet connection.`);
    } finally {
        testButton.textContent = '🧪 Test API Key';
        testButton.disabled = false;
    }
});

function showSuccessMessage(message) {
    successMessage.textContent = message;
    successMessage.style.display = 'block';
    
    setTimeout(() => {
        successMessage.style.display = 'none';
    }, 3000);
}