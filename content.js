// content.js
// This script runs on every page and listens for messages from the background script.
// It will attempt to insert the corrected code into the currently focused input field.

console.log("Code Speakeasy content script loaded.");

// Listener for messages from the background script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "insertCode") {
        const codeToInsert = request.code;
        const activeElement = document.activeElement; // Get the currently focused element

        console.log("Content script received code to insert:", codeToInsert);
        console.log("Active element:", activeElement);

        let inserted = false;

        // Check if the active element is a textarea or a text input
        if (activeElement && (activeElement.tagName === 'TEXTAREA' ||
                             (activeElement.tagName === 'INPUT' && activeElement.type === 'text') ||
                             activeElement.isContentEditable)) {
            try {
                // For textarea/input, directly set its value or insert at cursor
                if (activeElement.tagName === 'TEXTAREA' || (activeElement.tagName === 'INPUT' && activeElement.type === 'text')) {
                    const start = activeElement.selectionStart;
                    const end = activeElement.selectionEnd;
                    const value = activeElement.value;

                    // Insert the code at the cursor position
                    activeElement.value = value.substring(0, start) + codeToInsert + value.substring(end);
                    activeElement.selectionStart = activeElement.selectionEnd = start + codeToInsert.length;

                    activeElement.focus(); // Re-focus the element
                    inserted = true;
                }
                // For contenteditable elements (like many online IDEs)
                else if (activeElement.isContentEditable) {
                    const selection = window.getSelection();
                    if (selection.rangeCount > 0) {
                        const range = selection.getRangeAt(0);
                        range.deleteContents(); // Delete any selected text
                        range.insertNode(document.createTextNode(codeToInsert)); // Insert the new text
                        range.setStart(range.endContainer, range.endOffset); // Move cursor to end of inserted text
                        range.collapse(true);
                        selection.removeAllRanges();
                        selection.addRange(range);
                    } else {
                        // Fallback: simply append if no selection/range
                        activeElement.appendChild(document.createTextNode(codeToInsert));
                        // Move cursor to end
                        const newRange = document.createRange();
                        newRange.selectNodeContents(activeElement);
                        newRange.collapse(false); // Collapse to end
                        selection.removeAllRanges();
                        selection.addRange(newRange);
                    }
                    activeElement.focus(); // Re-focus the element
                    inserted = true;
                }

                if (inserted) {
                    console.log("Code inserted successfully!");
                    sendResponse({ success: true, message: "Code inserted." });
                } else {
                    console.warn("Could not insert code: No suitable input field focused or element type not supported.");
                    sendResponse({ success: false, message: "Please click on a text input field or code editor first." });
                }

            } catch (e) {
                console.error("Error inserting code:", e);
                sendResponse({ success: false, message: "Error inserting code into the page." });
            }
        } else {
            console.warn("Could not insert code: No active text input or content editable element found.");
            sendResponse({ success: false, message: "Please click on a text input field or code editor first." });
        }
        // Indicate that sendResponse will be called asynchronously
        return true;
    }
});
