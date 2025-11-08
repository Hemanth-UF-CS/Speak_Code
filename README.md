\# 🎤 Code Dictation

**Real-time voice-to-code streaming with zero UI blocking.**

Speak naturally and watch your code appear instantly at the cursor. No processing delays, no AI API needed, no popups blocking your flow.

## ✨ Core Features

- 🔄 **Real-time streaming** - Code appears as you speak (250ms latency)
- 🎯 **Cursor-aware** - Always inserts at current caret position
- 🚫 **Zero blocking** - No spinners, no "processing" delays
- 🗣️ **Spoken commands** - Edit without touching keyboard
- 📝 **Code-biased ASR** - Preserves keywords, case, and symbols
- 🔌 **Editor-agnostic** - Works with text areas, CodeMirror, Monaco, Ace

## 🚀 Quick Start

### 1. Installation

1. Download all files to a folder called `code-dictation`
2. Create three icon files (16x16, 48x48, 128x128 PNG) or use placeholder images
3. Open Chrome: `chrome://extensions/`
4. Enable "Developer mode"
5. Click "Load unpacked" → select your folder
6. Done! No API keys needed.

### 2. Usage

1. **Click** the extension icon in any code editor
2. **Select** your programming language (one-time, remembers your choice)
3. **Click** "Start Dictation"
4. **Speak** your code - it streams in real-time
5. **Click** "Stop" when done (or say "stop dictation")

### Example Session:

```
You say: "function add open paren x comma y close paren open brace"
You see: function add(x, y) {

You say: "return x plus y semicolon"
You see: return x + y;

You say: "close brace"
You see: }
```

## 🗣️ Spoken Commands

### Symbols (say exactly as shown):

| Say | Get | Say | Get |
|-----|-----|-----|-----|
| open paren | `(` | close paren | `)` |
| open brace | `{` | close brace | `}` |
| open bracket | `[` | close bracket | `]` |
| semicolon | `;` | colon | `:` |
| comma | `,` | dot | `.` |
| quote | `'` | double quote | `"` |
| backtick | `` ` `` | hash | `#` |
| arrow | `=>` | equals | `=` |
| plus | `+` | minus | `-` |
| asterisk | `*` | slash | `/` |
| pipe | `\|` | ampersand | `&` |
| bang | `!` | question mark | `?` |

### Editing Commands:

- **newline** - Insert line break
- **indent** - Insert 4 spaces
- **tab** - Insert tab character
- **space** - Insert space
- **stop dictation** - Stop and close

### Code Keywords (auto-preserved):

These are automatically recognized and formatted correctly:
- `const`, `let`, `var`, `function`, `class`, `def`, `async`, `await`
- `return`, `import`, `export`, `public`, `private`, `static`, `void`
- `ArrayList`, `HashMap`, `StringBuilder`, `PriorityQueue`, `LinkedList`

## 🎯 How It Works

### Real-time Streaming:
1. Speech API captures your voice continuously
2. Every 250ms, finalized text is sent to the editor
3. Text is inserted immediately at cursor position
4. Cursor moves to end of inserted text
5. No AI processing, no network delays

### Code Intelligence:
- Recognizes common code patterns (e.g., "array list" → `ArrayList`)
- Converts spoken symbols to actual symbols
- Preserves case for keywords
- No autocorrect to English words

### Editor Focus:
- If editor loses focus, dictation buffers text
- When refocused, buffered text is inserted
- Cursor always at insertion point

## 🛠️ Supported Editors

✅ **Native:**
- Any `<textarea>` or `<input type="text">`
- ContentEditable elements

✅ **IDE Editors:**
- CodeMirror (CodePen, JSFiddle)
- Monaco Editor (VS Code web)
- Ace Editor
- Most online code editors

✅ **Platforms Tested:**
- CodePen, JSFiddle, CodeSandbox
- VS Code (vscode.dev)
- LeetCode, HackerRank
- Replit, Glitch

## 🔧 Troubleshooting

### Microphone Not Working?

**Grant permission:**
1. Click extension icon
2. Look for microphone icon in address bar
3. Click "Allow" when prompted

**Still not working?**
- Check system mic permissions (Windows Settings → Privacy → Microphone)
- Test mic at https://www.google.com (voice search)
- Use Chrome (best support for Web Speech API)

### Code Not Inserting?

1. **Click in the editor first** - cursor must be active
2. Try a different text field to test
3. Check browser console (F12) for errors

### Speech Recognition Errors?

- **"not-allowed"**: Grant microphone permission
- **"network"**: Check internet (speech API requires connection)
- **"no-speech"**: Speak louder or check mic

## 💡 Pro Tips

### Speak Clearly:
- Moderate pace works best
- Enunciate symbols: "open paren" not "paren"
- Pause briefly between statements

### Natural Flow:
- Say: "const x equals 5 semicolon"
- Not: "const...x...equals...5...semicolon"

### Corrections:
- Just keep dictating - don't stop to fix typos
- Fix afterwards with keyboard
- Or say "stop dictation" and edit manually

### Low Confidence:
- If ASR confidence < 85%, you'll see: `/* FIXME: unclear token */`
- Edit these manually after dictation

## 🚫 What This Extension Does NOT Do

- ❌ No AI processing (instant insertion, no delays)
- ❌ No API keys required
- ❌ No code completion or suggestions
- ❌ No automatic syntax fixing
- ❌ No cloud storage
- ❌ No telemetry or tracking

## 📋 Requirements

- **Browser**: Chrome, Edge, or Brave (Web Speech API support)
- **Internet**: Required (speech recognition is cloud-based)
- **Microphone**: Any USB or built-in mic
- **No API keys**: Everything runs locally

## 🔒 Privacy

- ✅ Speech is processed by browser's built-in API (Google/Microsoft)
- ✅ No third-party services
- ✅ No data stored or transmitted by extension
- ✅ All processing happens in your browser
- ✅ Open source - audit the code yourself

## 📝 File List

**Required files:**
1. `manifest.json` - Extension config
2. `popup.html` - Language picker UI
3. `popup.js` - Speech recognition logic
4. `content.js` - Code insertion engine
5. `background.js` - Minimal service worker
6. `icon16.png`, `icon48.png`, `icon128.png` - Extension icons

## 🐛 Known Limitations

- Speech API requires internet (browser limitation)
- Some sites block extensions (security policies)
- Homophones may be misinterpreted (e.g., "for" vs "four")
- Very fast speech may lose words
- Background noise affects accuracy

## 🎓 Examples by Language

### JavaScript:
```
Say: "const data equals await fetch open paren url close paren dot then open paren res arrow res dot json open paren close paren close paren"
Get: const data = await fetch(url).then(res => res.json())
```

### Python:
```
Say: "def calculate underscore sum open paren numbers close paren colon newline indent return sum open paren numbers close paren"
Get: def calculate_sum(numbers):
    return sum(numbers)
```

### Java:
```
Say: "priority queue integer min heap equals new priority queue open paren close paren semicolon"
Get: PriorityQueue<Integer> minHeap = new PriorityQueue<>();
```

## 🤝 Contributing

Found a bug? Want to add features?

**Common improvements:**
- Add more spoken commands (undo, redo, select)
- Support more languages/frameworks
- Better symbol disambiguation
- Context-aware insertions

Feel free to modify the code!

## 📄 License

MIT License - Free to use, modify, and distribute

---

**Built for developers who code at the speed of thought** 🚀

No AI. No APIs. No waiting. Just pure voice-to-code streaming.