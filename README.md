<h1 align="center">YomiDesktop</h1>

<p align="center"><strong>Point at Japanese. Press a key. Understand it.</strong><br>
Anywhere on your Windows screen — videos, games, visual novels, chats, images, even your wallpaper.</p>

<p align="center">
  <img alt="Windows 10/11" src="https://img.shields.io/badge/Windows-10%20%7C%2011-0078D4">
  <img alt="Works offline" src="https://img.shields.io/badge/works-100%25%20offline-2ea44f">
  <img alt="Powered by Yomitan" src="https://img.shields.io/badge/powered%20by-Yomitan-8a2be2">
  <img alt="License GPL-3.0" src="https://img.shields.io/badge/license-GPL--3.0-blue">
</p>

<p align="center">
  <a href="https://github.com/grcjariten/yomidesktop/releases/latest/download/YomiDesktop-Windows-x64.zip"><img alt="Download for Windows" src="https://img.shields.io/badge/Download%20for%20Windows-YomiDesktop%20ZIP-2ea44f?style=for-the-badge&logo=windows&logoColor=white" height="44"></a>
</p>
<p align="center"><sub>Always the latest version · free · no account · installs itself, no administrator rights · or the small <a href="https://github.com/grcjariten/yomidesktop/releases/latest/download/YomiDesktop-Setup.exe">installer</a></sub></p>

<p align="center">
  <img src="docs/screenshots/game.jpg" alt="YomiDesktop popup over the menu of a PC game, read with OCR" width="820">
  <br><sub><em>A game menu: no text to grab, so the local OCR reads the pixels — and the game keeps running.</em></sub>
</p>

---

Yomitan is the best pop-up dictionary for learning Japanese — but it only lives in the browser.
**YomiDesktop takes it out of the browser and puts it on your whole desktop.**

Hover any Japanese word, in any program, press **Shift** (or Ctrl, Alt, any other key or a mouse side button — your choice), and the real Yomitan popup appears right there: readings, meanings, frequency, pitch accent, audio, and one-click Anki cards. No copy-paste, no switching windows, no texthooker, no per-app setup.

## One tool, every app

| Where you read Japanese | How YomiDesktop reads it |
| --- | --- |
| 🎬 **VLC** — anime, dramas, films | Reads the original subtitle text straight from VLC. Burned-in subtitles? It reads those too. |
| 🎮 **Games** (windowed / borderless fullscreen) | The popup floats over the game without stealing focus — your game won't minimize. |
| 📖 **Visual novels** | Works on the text box directly, no hooking needed. |
| 💬 **Telegram, WhatsApp, LINE** | Look up words in your messages without leaving the chat. |
| 🖼️ **Images, manga, screenshots, your wallpaper** | Local OCR reads text drawn as pixels, including manga lettering and handwriting. |
| 🌐 **Browsers, PDFs, Office, any app** | Uses the text Windows already exposes, character by character. |

If an app shows Japanese on screen, YomiDesktop can almost certainly read it.

<table>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/vlc.png" alt="YomiDesktop popup on a Japanese subtitle in VLC">
      <br><sub>🎬 <strong>VLC</strong> — subtitle files read as real text; burned-in subtitles via OCR</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/manga.png" alt="YomiDesktop popup on a manga page">
      <br><sub>📖 <strong>Manga</strong> — speech bubbles, vertical text, furigana</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/wallpaper.png" alt="YomiDesktop popup on a handwritten izakaya menu used as desktop wallpaper">
      <br><sub>🖼️ <strong>Your wallpaper</strong> — a handwritten izakaya menu, straight off the desktop</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/telegram.png" alt="YomiDesktop popup on a Telegram chat">
      <br><sub>💬 <strong>Telegram</strong> — look up words without leaving the chat</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/street-photo.png" alt="YomiDesktop popup on a shop banner in a street photo">
      <br><sub>📷 <strong>Photos</strong> — signs and banners in pictures you're browsing</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/stylized-title.png" alt="YomiDesktop popup on a hand-drawn, tilted kanji title in an image">
      <br><sub>✍️ <strong>Messy lettering</strong> — hand-drawn, tilted kanji in a picture</sub>
    </td>
  </tr>
</table>

## How it works

1. **Real text first.** YomiDesktop asks Windows for the exact character under your cursor, using three different accessibility readers. When that works, the lookup is perfect and instant.
2. **OCR when there is no text.** If the app only shows pixels (games, video, images), a local Japanese OCR reads a small area around the cursor. It combines a reader for app text with two readers trained on manga and handwriting, and uses your graphics card when available — answers arrive in about a tenth of a second.
3. **The original Yomitan popup.** Same engine, same dictionaries, same look and settings you know from the browser extension.

A small **OCR** label in the popup tells you when the text came from recognition.

## Features

- **Your key, your choice:** cursor + **Shift**, **Ctrl**, **Alt**, any other key (like F2) or a **mouse side button** (or both, with **Mouse 4 + 5**). Click the key shown in the panel to change it. Press it again, press **Esc**, click elsewhere or move away to close. You can move into the popup to use its buttons. Prefer it to stay? Turn on **Keep the popup open until I click elsewhere** in the panel.
- **Frame it by hand:** when the pointer can't catch a word (decorated titles, tilted lettering), hold **Ctrl+Shift** and move the mouse to draw an orange frame around it. Let go and the OCR reads everything inside.
- **Guided setup:** a short wizard picks your key, installs the recommended dictionaries and connects Anki step by step. You can run it again any time.
- **Your Yomitan dictionaries:** import any Yomitan-format dictionary (JMdict/Jitendex, frequency lists, pitch accent…) and keep their order and settings.
- **Anki in one click:** works with AnkiConnect, with the same card setup as Yomitan, plus the word's frequency and its source (video title or window name) in the notes.
- **VLC integration:** open videos in VLC as usual and look up words directly in the subtitle text (SRT, ASS/SSA). YomiDesktop connects itself to VLC, 32 or 64 bit, no admin rights needed. Image subtitles (PGS, VobSub) and burned-in ones go through OCR.
- **Private and offline:** everything runs on your PC. Screen areas are processed in memory and never saved or sent anywhere. No account, no cloud, no clipboard tricks.
- **Lives in the tray:** starts with Windows if you want, and stays out of your way until you press your key. Turn it off with the switch in the panel or **Turn off** in the tray menu: the tray icon turns black and white.

## Download and install

1. **[Download the ZIP](https://github.com/grcjariten/yomidesktop/releases/latest/download/YomiDesktop-Windows-x64.zip)** (about 500 MB). It holds the whole program.
2. Right-click it → **Extract All**.
3. Open **YomiDesktop.exe** inside the extracted folder. The app isn't signed yet, so Windows may say *"Windows protected your PC"*: click **More info → Run anyway**.
4. The **guided setup** opens by itself:
   - **Install** — press **Install and continue**: YomiDesktop copies itself to your user folder, adds the Start menu (and desktop) shortcut and an entry in Windows Apps, then restarts from there. No administrator rights, nothing downloaded. Afterwards you can delete the ZIP and the extracted folder. (Untick it to just run it from that folder.)
   - **Key** — choose Shift, Ctrl or Alt (any other key or a mouse side button later, from the panel).
   - **Dictionaries** — the recommended set is already ticked: just press **Next**. They're downloaded from their official sources.
   - **Anki** — three short steps to connect it (install Anki, add AnkiConnect, check). Or skip.
5. Point at Japanese text anywhere and press your key.

**Update:** do the same with the new ZIP and press **Install and continue**: it replaces the old version and keeps your dictionaries and settings.

**Uninstall:** from **Windows Settings → Apps**, from **Start → Uninstall YomiDesktop**, or with `Uninstall.exe` in the program folder.

> **Antivirus blocking it?** It's a false alarm: the app is new and not signed yet, so some antivirus programs (Avast, AVG…) are wary of it. If it's blocked, add the YomiDesktop folder as an exception in your antivirus.

<details><summary>Prefer a small installer?</summary>

**[YomiDesktop-Setup.exe](https://github.com/grcjariten/yomidesktop/releases/latest/download/YomiDesktop-Setup.exe)** is a tiny installer that downloads the ZIP for you and installs it. Some antivirus programs dislike installers that download, so the ZIP above is the safer choice.

</details>

<details><summary>Recommended dictionaries</summary>

| Dictionary | What it adds |
| --- | --- |
| [Jitendex](https://jitendex.org) | Japanese → English definitions, examples and forms |
| [JMnedict](https://www.edrdg.org/enamdict/enamdict_doc.html) | Names of people and places |
| [KANJIDIC](https://www.edrdg.org/wiki/index.php/KANJIDIC_Project) | Kanji meanings, readings and stroke counts |
| BCCWJ, JPDB | How common a word is in writing and in media |
| [Jiten](https://jiten.moe) (general, YouTube, Drama) | How common a word is in real content |

You can untick any of them, or import any other Yomitan dictionary later from **YomiDesktop options**.
</details>

> The interface is in English, with Italian available: pick it from **Language** in the panel or in the guided setup. The popup and dictionaries work in whatever language your dictionaries use.

## Honest limits

- OCR can still miss very small, blurry or heavily stylized characters. Framing the text by hand (**Ctrl+Shift**) often helps.
- Windows that block screen capture (some DRM video players, protected apps) can't be read.
- Exclusive fullscreen games may hide the popup: use borderless or windowed fullscreen.
- **Game pointer:** when a game takes the mouse (camera control, locked or hidden cursor), hold the key and YomiDesktop lends you an orange pointer of your own; release it and the mouse goes back to the game. **Strong** (default) briefly takes the focus, like Alt+Tab, so the camera stays still in every game (a few games pause meanwhile); **Light** never takes the focus, but 3D games that read the mouse directly may still turn the camera. Set it under **Games** in the panel, together with hold / press-to-toggle / off.
- The VLC module targets VLC 3.0.x (32 and 64 bit). Restart VLC once after the first start of YomiDesktop.

## Build from source

The code is in [`source/`](source). See [`source/BUILD.md`](source/BUILD.md) for building the native readers, the VLC module, the OCR runtime, the installer and for running the tests. Italian user notes are in [LEGGIMI.md](LEGGIMI.md), test results in [VERIFICA.md](VERIFICA.md).

## Credits and license

YomiDesktop is built on [Yomitan](https://github.com/yomidevs/yomitan), the successor of [Yomichan](https://github.com/FooSoft/yomichan) — huge thanks to their authors and contributors. It also uses [Electron](https://github.com/electron/electron), [VLC](https://github.com/videolan/vlc), RapidOCR, ONNX Runtime and PaddleOCR models. Some OCR model weights are **non-commercial only** (CC BY-NC-SA 4.0). Full details in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

YomiDesktop is an unofficial project, released under [GPL-3.0-or-later](LICENSE).
