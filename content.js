// content.js - Robust text insertion with comprehensive editor support

console.log('✓ Code Dictation content script loaded');

let currentLanguage = 'javascript';
let isActive = false;

// Symbol mappings for spoken code
const SYMBOLS = {
    'open paren': '(', 'close paren': ')', 'left paren': '(', 'right paren': ')',
    'open parenthesis': '(', 'close parenthesis': ')',
    'open brace': '{', 'close brace': '}', 'left brace': '{', 'right brace': '}',
    'open bracket': '[', 'close bracket': ']', 'left bracket': '[', 'right bracket': ']',
    'colon': ':', 'semicolon': ';', 'comma': ',', 'dot': '.', 'period': '.',
    'quote': "'", 'single quote': "'", 'double quote': '"', 'backtick': '`',
    'hash': '#', 'hashtag': '#', 'pound': '#',
    'arrow': ' => ', 'fat arrow': ' => ',
    'equals': ' = ', 'equal': ' = ', 
    'plus': ' + ', 'minus': ' - ', 'dash': ' - ',
    'asterisk': ' * ', 'star': ' * ', 'times': ' * ',
    'slash': ' / ', 'backslash': ' \\ ',
    'pipe': ' | ', 'ampersand': ' & ', 
    'and': ' && ', 'or': ' || ',
    'percent': ' % ', 'modulo': ' % ',
    'caret': ' ^ ', 'tilde': ' ~ ', 
    'bang': '!', 'exclamation': '!', 
    'question mark': '?', 'question': '?',
    'greater than': ' > ', 'less than': ' < ',
    'underscore': '_', 'space': ' '
};

// Put longer alternatives first so "fat arrow" is consumed as one phrase.
const spokenSymbols = Object.keys(SYMBOLS).sort((a, b) => b.length - a.length).join('|');
const SYMBOL_PATTERN = new RegExp(`\\b(?:${spokenSymbols})\\b`, 'gi');
const TIGHT_LEFT = new Set(['(', '[', ')', ']', ',', ';', ':', '.', '_']);
const TIGHT_RIGHT = new Set(['(', '[', '.', '_']);

// Editing commands
const COMMANDS = {
    'new line': '\n',
    'newline': '\n',
    'indent': '    ',
    'tab': '\t',
    'stop dictation': '__STOP__'
};

// Message listener
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    console.log('Content received:', request.action);
    
    if (request.action === 'started') {
        currentLanguage = request.language;
        isActive = true;
        console.log('✓ Dictation started for:', currentLanguage);
        sendResponse({ success: true, message: 'Ready' });
        
    } else if (request.action === 'stopped') {
        isActive = false;
        console.log('✓ Dictation stopped');
        sendResponse({ success: true });
        
    } else if (request.action === 'insert') {
        if (!isActive) {
            sendResponse({ success: false, message: 'Not active' });
            return true;
        }
        
        const text = request.text;
        console.log('→ Inserting text:', text);
        
        const result = processAndInsert(text);
        sendResponse(result);
    }
    
    return true;
});

function processAndInsert(rawText) {
    // Check for commands
    const lower = rawText.toLowerCase().trim();
    
    if (Object.hasOwn(COMMANDS, lower)) {
        if (lower === 'stop dictation') {
            return { success: true, message: 'Stop command' };
        }
        return insertText(COMMANDS[lower]);
    }
    
    // Replace phrases in one pass and adjust only spacing next to a
    // recognized symbol, leaving unrelated transcript text alone.
    const normalized = rawText.replace(/\s+/g, ' ').trim();
    let processed = '';
    let lastEnd = 0;
    let previousSymbol;
    for (const match of normalized.matchAll(SYMBOL_PATTERN)) {
        const symbol = SYMBOLS[match[0].toLowerCase()];
        let words = normalized.slice(lastEnd, match.index);
        if (TIGHT_RIGHT.has(previousSymbol)) words = words.trimStart();
        if (TIGHT_LEFT.has(symbol)) words = words.trimEnd();
        processed += words + symbol;
        previousSymbol = symbol;
        lastEnd = match.index + match[0].length;
    }
    const tail = normalized.slice(lastEnd);
    processed += TIGHT_RIGHT.has(previousSymbol) ? tail.trimStart() : tail;
    processed = processed.replace(/\s+/g, ' ').trim();

    // Add space at end if not punctuation
    if (processed && !processed.match(/[;,.:(){}\[\]'"]/)) {
        processed += ' ';
    }
    
    console.log('Processed:', processed);
    return insertText(processed);
}

function insertText(text) {
    const activeElement = document.activeElement;
    
    if (!activeElement) {
        console.warn('⚠️ No active element');
        return { success: false, message: 'No element focused. Click in editor first.' };
    }
    
    console.log('Active element:', activeElement.tagName, activeElement.type, activeElement.className);
    
    // Try different insertion methods
    let result;
    
    // 1. Standard inputs/textareas
    if (activeElement.tagName === 'TEXTAREA' || 
        (activeElement.tagName === 'INPUT' && ['text', 'search'].includes(activeElement.type))) {
        result = insertIntoInput(activeElement, text);
    }
    // 2. ContentEditable
    else if (activeElement.isContentEditable) {
        result = insertIntoContentEditable(activeElement, text);
    }
    // 3. Try editor-specific methods
    else {
        result = insertIntoEditor(text);
    }
    
    if (!result || !result.success) {
        // Last resort: try to find ANY editable element
        result = findAndInsert(text);
    }
    
    return result || { success: false, message: 'Could not find editable element' };
}

function insertIntoInput(element, text) {
    try {
        const start = element.selectionStart || 0;
        const end = element.selectionEnd || 0;
        const value = element.value || '';
        
        // Insert at cursor
        const newValue = value.substring(0, start) + text + value.substring(end);
        element.value = newValue;
        
        // Move cursor to end of inserted text
        const newPos = start + text.length;
        element.selectionStart = newPos;
        element.selectionEnd = newPos;
        
        // Trigger events
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
        
        element.focus();
        
        console.log('✓ Inserted into input');
        return { success: true, message: 'Inserted' };
    } catch (e) {
        console.error('Input insertion error:', e);
        return { success: false, message: e.message };
    }
}

function insertIntoContentEditable(element, text) {
    try {
        const selection = window.getSelection();
        let range;
        
        if (selection.rangeCount > 0) {
            range = selection.getRangeAt(0);
            range.deleteContents();
        } else {
            range = document.createRange();
            range.selectNodeContents(element);
            range.collapse(false);
        }
        
        const textNode = document.createTextNode(text);
        range.insertNode(textNode);
        
        // Move cursor after inserted text
        range.setStartAfter(textNode);
        range.collapse(true);
        selection.removeAllRanges();
        selection.addRange(range);
        
        element.focus();
        
        // Trigger events
        element.dispatchEvent(new Event('input', { bubbles: true }));
        
        console.log('✓ Inserted into contentEditable');
        return { success: true, message: 'Inserted' };
    } catch (e) {
        console.error('ContentEditable insertion error:', e);
        return { success: false, message: e.message };
    }
}

function insertIntoEditor(text) {
    // CodeMirror
    try {
        const cmElement = document.querySelector('.CodeMirror');
        if (cmElement && cmElement.CodeMirror) {
            const cm = cmElement.CodeMirror;
            cm.replaceSelection(text);
            cm.focus();
            console.log('✓ Inserted into CodeMirror');
            return { success: true, message: 'CodeMirror' };
        }
    } catch (e) {
        console.error('CodeMirror error:', e);
    }
    
    // Monaco Editor
    try {
        if (window.monaco && window.monaco.editor) {
            const editors = window.monaco.editor.getEditors();
            if (editors.length > 0) {
                const editor = editors[0];
                const position = editor.getPosition();
                editor.executeEdits('dictation', [{
                    range: new monaco.Range(
                        position.lineNumber, position.column,
                        position.lineNumber, position.column
                    ),
                    text: text
                }]);
                editor.focus();
                console.log('✓ Inserted into Monaco');
                return { success: true, message: 'Monaco' };
            }
        }
    } catch (e) {
        console.error('Monaco error:', e);
    }
    
    // Ace Editor
    try {
        if (window.ace) {
            const aceElements = document.querySelectorAll('.ace_editor');
            for (const aceElement of aceElements) {
                if (aceElement.style.display !== 'none') {
                    const editor = ace.edit(aceElement);
                    editor.insert(text);
                    editor.focus();
                    console.log('✓ Inserted into Ace');
                    return { success: true, message: 'Ace' };
                }
            }
        }
    } catch (e) {
        console.error('Ace error:', e);
    }
    
    return null;
}

function findAndInsert(text) {
    // Try to find any focused editable element
    const editables = [
        ...document.querySelectorAll('textarea:not([disabled]):not([readonly])'),
        ...document.querySelectorAll('input[type="text"]:not([disabled]):not([readonly])'),
        ...document.querySelectorAll('[contenteditable="true"]')
    ];
    
    for (const el of editables) {
        if (el === document.activeElement || el.contains(document.activeElement)) {
            console.log('Found editable element:', el.tagName);
            
            if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
                return insertIntoInput(el, text);
            } else if (el.isContentEditable) {
                return insertIntoContentEditable(el, text);
            }
        }
    }
    
    // Still nothing? Try first visible textarea
    for (const el of editables) {
        if (el.offsetParent !== null) {
            console.log('Using first visible editable:', el.tagName);
            el.focus();
            
            if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
                return insertIntoInput(el, text);
            } else if (el.isContentEditable) {
                return insertIntoContentEditable(el, text);
            }
        }
    }
    
    console.error('❌ No editable element found');
    return null;
}

// Log when document ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        console.log('✓ Document ready');
    });
} else {
    console.log('✓ Document already loaded');
}