# Speak_Code

A Chrome extension (Manifest V3) for dictating code. It listens through the browser's Web
Speech API, turns spoken symbol names into symbols ("open paren" becomes `(`) and inserts the
result at the cursor of the editor you are typing in. It makes no model or API calls and needs
no key.

```
"function add open paren x comma y close paren open brace"   ->  function add(x, y) {
"return x plus y semicolon"                                   ->  return x + y;
"close brace"                                                 ->  }
```

## Install

1. Clone this repo.
2. Open `chrome://extensions`, turn on **Developer mode** and click **Load unpacked**.
3. Select the repo folder.

Click in an editor, open the extension, pick a language and press **Start Dictation**.
Say "stop dictation" to finish.

## How it works

| File | Role |
|---|---|
| `popup.js` | Runs `SpeechRecognition` (continuous, interim results, `en-US`), shows the live transcript, remembers the last language in `chrome.storage` |
| `content.js` | Maps spoken words to symbols and commands, then inserts into the focused editor |
| `background.js` | Service worker that handles the stop command |

Insertion is tried in order: CodeMirror (`replaceSelection`), Monaco (`executeEdits` on the
focused editor), Ace, then any focused `<input>`, `<textarea>` or `contenteditable` element.

## Spoken words

| Say | Get | Say | Get |
|---|---|---|---|
| open / close paren | `(` `)` | open / close brace | `{` `}` |
| open / close bracket | `[` `]` | semicolon, colon, comma, dot | `;` `:` `,` `.` |
| quote, double quote, backtick | `'` `"` `` ` `` | arrow | `=>` |
| equals, plus, minus, times, slash | `=` `+` `-` `*` `/` | percent, caret, tilde | `%` `^` `~` |
| greater than, less than | `>` `<` | bang, question mark | `!` `?` |
| and, or | `&&` `\|\|` | underscore, hash | `_` `#` |
| newline, indent, tab | line break, 4 spaces, tab | stop dictation | stop |

## Tests

Run `node --test test/dictation.test.cjs` with Node.js 22 or later. The tests
send synthetic transcripts through the content-script message handler and
check symbol output and textarea selection. The browser microphone and
embedded editor integrations require separate manual testing.

## Limitations

- The language selector saves a preference. Conversion uses the same symbol dictionary for each language.
- "and" and "or" are always turned into `&&` and `||`, including inside comments and strings.
- Speech recognition runs in the browser's cloud service, so it needs a network connection
  and works best in Chrome.
- Some sites block content scripts or use editors not listed above.
