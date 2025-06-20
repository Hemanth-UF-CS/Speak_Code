// popup.js
// This script contains all the logic for the Code Speakeasy extension popup.
// It handles speech recognition, sending data to the background script,
// and updating the UI based on the process.

const spokenCodeInput = document.getElementById('spokenCodeInput');
const processButton = document.getElementById('processButton');
const recordButton = document.getElementById('recordButton');
const loadingSpinner = document.getElementById('loadingSpinner');
const messageBox = document.getElementById('messageBox');

let recognition; // Declare global for SpeechRecognition object
let isListening = false; // Track listening state

// Initialize SpeechRecognition if available
if ('webkitSpeechRecognition' in window) {
    recognition = new webkitSpeechRecognition();
    recognition.continuous = true; // Listen continuously for dictation
    recognition.interimResults = true; // Get interim (partial) results for real-time display
    recognition.lang = 'en-US'; // Set language

    recognition.onstart = () => {
        isListening = true;
        recordButton.textContent = 'Stop Speaking';
        recordButton.classList.add('listening');
        spokenCodeInput.value = ''; // Clear previous input on start
        showMessage('Listening for your code...', 'info');
        setUIState(true, true); // Disable Process button, enable Record button
    };

    recognition.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
                finalTranscript += event.results[i][0].transcript;
            } else {
                interimTranscript += event.results[i][0].transcript;
            }
        }
        
        // Display both final and interim results
        spokenCodeInput.value = finalTranscript + interimTranscript;

        if (finalTranscript !== '') {
            // Only process code when a final segment is ready
            showMessage('Final transcription received. Processing code...', 'info');
            // We'll let the user explicitly trigger processCode via the button,
            // or if the continuous listening stops.
            // For a pure dictation, we won't auto-process here but wait for the user to finish speaking.
            // If the user wants immediate processing after each final segment, uncomment processCode();
            // processCode();
        } else {
            showMessage('Interim transcription...', 'info');
        }
    };

    recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        let errorMessage = 'Speech recognition error. ';
        if (event.error === 'not-allowed') {
            errorMessage += 'Microphone access is DENIED. Please manually enable it: \n' +
                          '1. Go to chrome://extensions (or edge://extensions) in your browser.\n' +
                          '2. Find "Code Speakeasy" and click "Details".\n' +
                          '3. In the "Site access" or "Permissions" section, ensure microphone access is set to "On click" or "On all sites".\n' +
                          '4. Reload the extension using the refresh icon on the extensions page.\n' +
                          '5. If the issue persists, check your operating system\'s privacy settings for microphone access and try restarting your browser.';
        } else if (event.error === 'no-speech') {
            errorMessage += 'No speech detected. Please try again.';
        } else if (event.error === 'audio-capture') {
            errorMessage += 'Microphone not found or busy.';
        }
        showMessage(errorMessage, 'error');
        stopRecognition(); // Ensure recognition is stopped and UI reset on error
    };

    recognition.onend = () => {
        // This fires when recognition explicitly stops (e.g., recognition.stop() is called)
        // or due to an error, or if continuous is false and a result is obtained.
        // In continuous mode, it mainly fires if recognition.stop() is called.
        if (isListening) { // If it ended unexpectedly while supposed to be listening
             showMessage('Speech recognition ended. Click "Start Speaking" to resume.', 'info');
             stopRecognition();
        }
    };

    recordButton.addEventListener('click', () => {
        if (isListening) {
            stopRecognition();
        } else {
            try {
                recognition.start();
            } catch (e) {
                console.error('Error starting recognition:', e);
                showMessage('Microphone might already be in use or not allowed. Please close other apps using the mic or check permissions.', 'error');
            }
        }
    });
} else {
    // Fallback for browsers that don't support Web Speech API
    recordButton.textContent = 'Speech Not Supported';
    recordButton.disabled = true;
    spokenCodeInput.placeholder = 'Your browser does not support speech input. Please type your code.';
    showMessage('Your browser does not support Web Speech API. Please type your code.', 'error');
}

// Helper function to stop recognition and reset UI
function stopRecognition() {
    if (isListening) {
        recognition.stop();
        isListening = false;
    }
    recordButton.textContent = 'Start Speaking';
    recordButton.classList.remove('listening');
    setUIState(false, false); // Enable Process, enable Record
}


// Function to control UI state (enable/disable buttons)
// processingAI: true if AI is processing, false otherwise
// isRecording: true if recording is active, false otherwise
function setUIState(processingAI, isRecording) {
    processButton.disabled = processingAI || isRecording;
    recordButton.disabled = processingAI; // Allow stopping recording even if AI is processing
    loadingSpinner.style.display = processingAI ? 'block' : 'none';
}

// Renamed function to be called from both direct click and speech result
async function processCode() {
    const spokenCode = spokenCodeInput.value.trim();
    if (!spokenCode) {
        showMessage("No code to process. Please speak or type.", "error");
        return;
    }

    stopRecognition(); // Stop listening before processing AI
    setUIState(true, false); // Disable buttons, show loading

    showMessage("Processing code and sending to active tab...", "info");

    try {
        // Send message to the background script to handle the AI processing
        const response = await chrome.runtime.sendMessage({
            action: "processSpokenCode",
            spokenCode: spokenCode
        });

        if (response.success) {
            showMessage("Code processed and inserted into the active tab!", "info");
            spokenCodeInput.value = ''; // Clear input after successful insertion
        } else {
            showMessage(`Error: ${response.error || 'Failed to process code.'}`, "error");
        }

    } catch (error) {
        console.error("Error communicating with background script:", error);
        showMessage(`Extension Error: ${error.message}. Check console.`, "error");
    } finally {
        setUIState(false, false); // Enable buttons
    }
}

processButton.addEventListener('click', processCode); // Attach event listener
