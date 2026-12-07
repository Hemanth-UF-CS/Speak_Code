const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const content = fs.readFileSync(path.join(__dirname, '..', 'content.js'), 'utf8');

function loadContentScript(value = '', start = value.length, end = start) {
    let listener;
    const field = {
        tagName: 'TEXTAREA',
        value,
        selectionStart: start,
        selectionEnd: end,
        focus() {},
        dispatchEvent() {},
    };
    const context = {
        chrome: { runtime: { onMessage: { addListener(fn) { listener = fn; } } } },
        console: { log() {}, error() {}, warn() {} },
        document: { activeElement: field, readyState: 'complete' },
        Event,
    };
    vm.runInNewContext(content, context, { filename: 'content.js' });
    function send(request) {
        let response;
        listener(request, {}, (value) => { response = value; });
        return response;
    }
    send({ action: 'started', language: 'javascript' });
    return { field, send };
}

test('matches each complete spoken symbol phrase exactly once', () => {
    const cases = [
        ['x FAT ARROW x plus one', 'x => x + one '],
        ['single quote', "'"],
        ['double quote', '"'],
        ['question mark', '? '],
        ['open parenthesis', '('],
        ['open parentheses', 'open parentheses '],
    ];
    for (const [text, expected] of cases) {
        const { field, send } = loadContentScript();
        assert.equal(send({ action: 'insert', text }).success, true);
        assert.equal(field.value, expected, text);
    }
});

test('inserts a dictation at the selected range and leaves the cursor after it', () => {
    const { field, send } = loadContentScript('before XXX after', 7, 10);
    const text = 'function add open paren x comma y close paren open brace';
    const expected = 'function add(x, y) {';

    assert.equal(send({ action: 'insert', text }).success, true);
    assert.equal(field.value, 'before ' + expected + ' after');
    assert.equal(field.selectionStart, 7 + expected.length);
    assert.equal(field.selectionEnd, 7 + expected.length);
});

test('inserts a newline command without normalizing its whitespace', () => {
    const { field, send } = loadContentScript('return 42;');
    assert.equal(send({ action: 'insert', text: ' new line ' }).success, true);
    assert.equal(field.value, 'return 42;\n');
});
