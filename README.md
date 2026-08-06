# OrganicReader

An Android reading app that turns documents into natural speech. Built with React Native, fully offline, no subscriptions or distractions.

<div align="center">
  <img src="screenshots/Home.jpg" width="18%" />
  <img src="screenshots/Library.jpg" width="18%" />
  <img src="screenshots/Playback.jpg" width="18%" />
  <img src="screenshots/Voices.jpg" width="18%" />
  <img src="screenshots/AppearanceSettings.jpg" width="18%" />
</div>

---

## What it does

Import a PDF, EPUB, DOCX, or TXT, then read it or listen to it. The TTS engine runs entirely on-device using [Piper](https://github.com/rhasspy/piper) neural voices.

- **On-device TTS:** 30+ natural voices across a dozen languages, zero cloud calls
- **Sentence-level highlighting:** text tracks audio in real time as it plays
- **Formats:** PDF, EPUB, DOCX, TXT, web links, photos, scans
- **Stats:** streaks, days read this week, per-document progress
- **Appearance:** Light, Dark, Sepia, and Organic themes for document view
- **Fully offline:** works without internet after initial model download

## Stack

| Layer | Tech |
|---|---|
| Framework | React Native (TypeScript) |
| TTS engine | `react-native-sherpa-onnx-offline-tts` (Piper ONNX models) |
| Audio playback | `SimpleAudio` native module (`MediaPlayer`) |
| File I/O | `react-native-fs`, `react-native-zip-archive` |
| State | React Context (Theme, Library, Reader settings, TTS) |

## Architecture notes

`loadDocumentText` turns a document of any type into one plain-text string, which the viewer, search and speech all index into. For speech, `segmentText` splits it into sentences and `SpeechQueue` synthesizes WAV clips a few sentences ahead of playback, deleting each once spoken. `ModelRegistry` downloads voices and loads them into the engine; `TTSContext` ties these together for the UI. Speed control is handled at the player layer so generation is fast regardless of playback speed.

Run `npm test`, `npm run lint` and `npx tsc --noEmit` to check a change. Before a release, start an Android emulator and run `npm run smoke:android`: it opens and plays every document type with the real voice engine. It clears the app's data on that emulator.

## Status

Active development. Core reading and TTS are fully working. There are no accounts, subscriptions or cloud services, and none are planned.
