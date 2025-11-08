// popup.js - Enhanced speech recognition with real-time streaming

const langPicker = document.getElementById('langPicker');
const languageSelect = document.getElementById('languageSelect');
const startBtn = document.getElementById('startBtn');
const status = document.getElementById('status');
const statusText = document.getElementById('statusText');
const stopBtn = document.getElementById('stopBtn');
const transcript = document.getElementById('transcript');
const errorDiv = document.getElementById('error');
const debugDiv = document.getElementById('debug');

let recognition = null;
let isListening = false;
let currentLanguage = 'javascript';
let restartAttempts = 0;
let lastTranscript = '';

// Load last used language
chrome.storage.local.get(['lastLanguage'], (result) => {
    if (result.lastLanguage) {
        languageSelect.value = result.lastLanguage;
    }
});

// Start dictation
startBtn.addEventListener('click', async () => {
    currentLanguage = languageSelect.value;
    chrome.storage.local.set({ lastLanguage: currentLanguage });
    
    // Verify active element in tab first
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tabs[0]) {
        showError('No active tab found. Please open a code editor.');
        return;
    }
    
    langPicker.classList.add('hidden');
    status.classList.add('active');
    
    log('Starting dictation...');
    startRecognition();
});

// Stop dictation
stopBtn.addEventListener('click', () => {
    stopRecognition();
    setTimeout(() => window.close(), 500);
});

function startRecognition() {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        showError('Speech recognition not supported. Please use Chrome browser.');
        return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SpeechRecognition();
    
    // Optimal settings for continuous dictation
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
        isListening = true;
        restartAttempts = 0;
        log('🎤 Microphone active');
        statusText.textContent = 'Listening - speak now!';
        
        // Notify content script
        sendToContent({ action: 'started', language: currentLanguage });
    };

    recognition.onresult = (event) => {
        let interimText = '';
        let finalText = '';
        
        for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcriptText = event.results[i][0].transcript;
            
            if (event.results[i].isFinal) {
                finalText += transcriptText;
                log('✓ Final: ' + transcriptText);
            } else {
                interimText += transcriptText;
            }
        }
        
        // Update display
        if (interimText) {
            transcript.textContent = interimText;
            transcript.classList.remove('empty');
        }
        
        // Send final text to content script for insertion
        if (finalText && finalText !== lastTranscript) {
            lastTranscript = finalText;
            transcript.textContent = finalText;
            
            log('→ Inserting: ' + finalText);
            
            sendToContent({
                action: 'insert',
                text: finalText,
                language: currentLanguage
            });
            
            // Clear after short delay
            setTimeout(() => {
                transcript.textContent = 'Listening...';
                transcript.classList.add('empty');
            }, 1000);
        }
    };

    recognition.onerror = (event) => {
        log('❌ Error: ' + event.error);
        
        if (event.error === 'no-speech') {
            // Don't stop, just continue listening
            log('No speech detected, continuing...');
            return;
        }
        
        if (event.error === 'aborted') {
            return;
        }
        
        if (event.error === 'not-allowed') {
            showError('🔒 Microphone permission denied!\n\n1. Click the 🔒 icon in the address bar\n2. Allow microphone access\n3. Reload the extension and try again');
            stopRecognition();
            return;
        }
        
        if (event.error === 'network') {
            showError('🌐 Network error. Check your internet connection.');
            return;
        }
        
        // Other errors - try to restart
        if (isListening && restartAttempts < 3) {
            restartAttempts++;
            log('↻ Restarting... (attempt ' + restartAttempts + ')');
            setTimeout(() => {
                if (isListening) {
                    try {
                        recognition.start();
                    } catch (e) {
                        log('Failed to restart: ' + e.message);
                    }
                }
            }, 500);
        }
    };

    recognition.onend = () => {
        log('Recognition ended');
        
        // Auto-restart if still active
        if (isListening && restartAttempts < 5) {
            restartAttempts++;
            log('↻ Auto-restarting...');
            setTimeout(() => {
                if (isListening) {
                    try {
                        recognition.start();
                    } catch (e) {
                        log('Failed to auto-restart: ' + e.message);
                        showError('Recognition stopped unexpectedly. Click Start to resume.');
                        stopRecognition();
                    }
                }
            }, 100);
        }
    };

    try {
        recognition.start();
        log('Recognition start requested');
    } catch (e) {
        log('❌ Start failed: ' + e.message);
        showError('Failed to start: ' + e.message + '\n\nMake sure microphone is not in use by another app.');
    }
}

function stopRecognition() {
    log('Stopping...');
    isListening = false;
    
    if (recognition) {
        try {
            recognition.stop();
        } catch (e) {
            log('Stop error: ' + e.message);
        }
        recognition = null;
    }
    
    sendToContent({ action: 'stopped' });
}

function sendToContent(message) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]) {
            chrome.tabs.sendMessage(tabs[0].id, message, (response) => {
                if (chrome.runtime.lastError) {
                    log('⚠️ Content script error: ' + chrome.runtime.lastError.message);
                } else if (response) {
                    log('✓ Response: ' + JSON.stringify(response));
                }
            });
        } else {
            log('❌ No active tab');
        }
    });
}

function showError(message) {
    errorDiv.textContent = message;
    errorDiv.classList.add('active');
    langPicker.classList.remove('hidden');
    status.classList.remove('active');
}

function log(message) {
    const time = new Date().toLocaleTimeString();
    const logLine = `[${time}] ${message}`;
    console.log(logLine);
    
    // Update debug display
    const debugText = debugDiv.textContent;
    const lines = debugText.split('\n').filter(l => l.trim());
    lines.push(logLine);
    if (lines.length > 5) lines.shift();
    debugDiv.textContent = lines.join('\n');
}