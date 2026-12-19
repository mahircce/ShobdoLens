<div align="center">

<img src="icons/128.png" width="96" alt="ShobdoLens logo">

# ShobdoLens
### English → Bangla dictionary & translator for your browser

Double-click any English word on a web page or PDF and instantly get its Bangla meaning, pronunciation, definitions and examples.

![Version](https://img.shields.io/badge/version-1.0.0-2563eb)
![Manifest](https://img.shields.io/badge/Manifest-V3-4f46e5)
![License](https://img.shields.io/badge/license-MIT-16a34a)
![Browsers](https://img.shields.io/badge/Chrome%20%7C%20Edge%20%7C%20Brave-supported-lightgrey)

[Get it on Edge](https://microsoftedge.microsoft.com/addons/detail/bbcemlemokkjlikihialfbjealjlobal) · [Download ZIP](../../releases/latest) · [Privacy policy](PRIVACY.md) · [Report an issue](../../issues)

</div>

---

## Features

| Feature | Details |
|---|---|
| **Full dictionary card** | Bangla meaning (by part of speech), English definitions, example sentences, synonyms |
| **Pronunciation** | IPA, audio playback, and an approximate respelling in both Bangla and English letters |
| **Phrase translation** | Select several words and click the "অ" button for a Bangla translation |
| **Whole-page translation** | Translate every text on a web page to Bangla in one click, and switch back just as easily |
| **Built-in PDF reader** | Double-click translation inside PDFs, plus a side-by-side Bangla translation for each page |
| **Saved words** | Star words to save them and export the list as CSV |
| **Draggable** | Move the popup card and the "অ" button anywhere on screen |
| **Dark / light** | Follows your browser theme automatically |
| **Controls** | Trigger on double-click, on select, or on Alt+select; turn it off on chosen sites |

The extension interface is in Bangla; the dictionary content is shown in both languages.

## Screenshots

**Word card**: Bangla meaning, pronunciation, definition, synonyms

![Word card](docs/word-card.jpg)

**Phrase translation**: select text and get a Bangla translation

![Phrase translation](docs/phrase.jpg)

**Whole-page translation**: one click, and switch back to the original any time

![Whole-page translation](docs/page-translation.jpg)

## Installation

**Microsoft Edge:** install from the [Edge Add-ons store](https://microsoftedge.microsoft.com/addons/detail/bbcemlemokkjlikihialfbjealjlobal) with one click.

**Chrome, Brave (and Edge, manually):** install from the ZIP (about two minutes):

1. Download the latest `ShobdoLens-vX.X.X.zip` from [Releases](../../releases/latest) and unzip it.
2. Open your browser's extensions page:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
   - Brave: `brave://extensions`
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and select the unzipped folder (the one that contains `manifest.json`).
5. Pin **ShobdoLens** from the puzzle-piece menu in the toolbar.

> Do not delete the folder afterwards; the extension runs from it.

**Updating:** replace the files in your folder with the new ones and click the reload icon on the extension's card. Your saved words and settings are kept.

## Usage

**Single word:** double-click any English word to open the card.

**Phrase or sentence:** select the text, then click the "অ" button.

**Whole page:** click the toolbar icon and choose **Translate this page**, or right-click the page and choose **ShobdoLens: translate whole page**. Use the progress bar's button to stop, and **Show original** to restore the text.

**PDFs:**
- Turn on *Open PDF links in the ShobdoLens reader* in the settings to open PDF links in the bundled reader.
- In the reader, use the **Bangla translation** button in the top bar to show a translation beside each page.
- To open a PDF from your computer (`file://`), enable **Allow access to file URLs** under `chrome://extensions` → ShobdoLens → Details. You can also drag a file into the reader.
- Chrome's own PDF viewer does not run extension scripts. There, select a word and right-click → **ShobdoLens: "…" meaning**.

## Privacy

No tracking, no analytics, no server of our own. Text you look up is sent only to:

- [dictionaryapi.dev](https://dictionaryapi.dev): definitions and pronunciation
- Google Translate (unofficial endpoint): Bangla translation, with MyMemory as a fallback

Settings and saved words stay in your browser. See [PRIVACY.md](PRIVACY.md) for details.

## Known limitations

- Translation needs an internet connection and relies on an unofficial Google Translate endpoint that may be rate-limited or change without notice.
- The Bangla pronunciation is generated from IPA by simple rules, so it is approximate. Use the 🔊 button for the correct sound.
- Scanned (image-only) PDFs have no selectable text, so they cannot be translated.
- Whole-page translation handles up to 3,000 text pieces per page.
- Machine translation can contain mistakes; double-check anything important.

## For developers

```
manifest.json   MV3 configuration
background.js   network requests, cache, context menus (service worker)
core.js         word card, selection handling, pronunciation conversion
page.js         whole-page translation
viewer.*        built-in PDF reader (pdf.js)
popup.*  options.*
lib/            pdf.js (Apache-2.0)
```

There is no build step. Edit the files and reload the extension on `chrome://extensions`.

## Contributing

Found a bug or have an idea? Open an [issue](../../issues). Pull requests are welcome.

## License

[MIT](LICENSE) © [T H Mahir](https://thmahir.space)  
Third party: [pdf.js](https://github.com/mozilla/pdf.js) (Apache-2.0)
