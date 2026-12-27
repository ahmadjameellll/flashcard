# Worddeck — English to Sorani

A self-contained, responsive flashcard website and Chrome/Edge Manifest V3 extension. This folder is also the extension itself. Your existing flashcard app remains unchanged.

## تێکست و وشەکان

- لە Netflix ـی وێب، ژێرنووسی ئینگلیزی هەڵبژێرە. دەست لە وشەیەک بدە، ماناکەی بە کوردیی سۆرانی ببینە، و + Add to my words داگرە.
- لە Extension ـەکە Open my flashcards بکە تا هەموو وشەکان ببینیت و دووبارەیان بکەیتەوە.
- وەرگێڕانی خۆکار بۆ وشەکانی فەرهەنگی ناوخۆیی کار دەکات. بۆ Google Translate ـی خۆکار، API key پێویستە.

## Install the extension

1. On GitHub, open the `worddeck-netflix` branch, choose **Code → Download ZIP**, and extract it.
2. In desktop Chrome, visit `chrome://extensions` (Edge: `edge://extensions`).
3. Enable Developer mode, click Load unpacked, and select the extracted `public/worddeck` folder, which contains `manifest.json`.
4. Pin Worddeck. Open Netflix in the desktop browser, enable English subtitles, and click a subtitle word. Click **+ Add to my words** after seeing or entering its Sorani meaning.
5. Click the extension toolbar icon and choose **Open my flashcards**. Your saved vocabulary appears automatically.

The extension works with Netflix HTML-text subtitles. Netflix may change its DOM and some subtitles may be image-based. No DRM access, downloading, account login, or full subtitle collection is used. Only the clicked word or explicitly selected phrase is translated. Desktop Chromium browsers are required; the native iPhone Netflix app is not supported.

## Open the website

In this repository, run the existing Vite app with `npm install` then `npm run dev`. Open the displayed server URL followed by `/worddeck/`. On a static host, publish the contents of this folder (index.html and sibling assets).

To start a buildless local server directly from the repository root:

```bash
python -m http.server 8765 --directory public
```

Open http://localhost:8765/worddeck/.

The extension dashboard and website use the same interface. The standalone website saves words in its local browser storage. To share a single deck with the Netflix extension, open the standalone website in the same browser, click the extension icon, choose **Connect this website**, and grant permission for that exact site. The extension connects only pages marked as Worddeck. Local words are merged without duplicates when you connect. No cloud or cross-device synchronization is implemented.

## Google Translate

The included glossary handles common words offline. For words not in the glossary, the **Google Translate** link opens your selected word in Google Translate (English to Sorani, language code `ckb`). For automatic Google translations:

- Enable Google Cloud Translation Basic (v2) on your own Cloud project and obtain an API key.
- Restrict the API key to Cloud Translation API and configure a suitable quota; Google may charge for API usage.
- Open the extension dashboard, Settings → Google Translate, and enter and save your key locally.
- Test translation. The website receives only translations and a configured/not-configured status, never the key.

Official documentation: https://cloud.google.com/translate/docs/basic/setup-basic

## Data

Cards persist in extension local storage or website local storage. The deck supports search, source filters, edit/delete, English speech synthesis where supported, JSON backup/import, and due-date review scheduling. No tracking or user credentials are included. Keys are not included in backups or commits. The standalone website can import existing valid English Flashcards records on the same origin from Settings.

## Tests

```bash
node --test tests/worddeck-core.test.cjs
```

Core tests cover normalization, duplicate detection, scheduling, JSON import, offline lookup, and a mocked Google API response. The browser test requires Playwright and a local Chromium installation; use `node tests/worddeck-browser.cjs` while the Python server is running. It includes a synthetic HTML caption fixture, not a live Netflix account.
