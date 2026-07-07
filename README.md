# AI Meeting Translator

Real-time, cross-platform AI meeting translator that captures audio from **Zoom**, **Google Meet**, and **Microsoft Teams** and translates speech into your chosen language — all running **locally on your machine** with open-source models. No paid APIs, no data sent to third parties.

![Architecture](https://img.shields.io/badge/Architecture-WebSocket%20%7C%20STT%20%7C%20Translation%20%7C%20TTS-blue)
![License](https://img.shields.io/badge/License-MIT-green)

---

## ✨ Features

- **Real-time translation** — Captures meeting audio and shows translated subtitles as people speak
- **100% local & offline** — All processing (speech-to-text, translation, text-to-speech) runs on your machine
- **No paid APIs** — Uses open-source models: faster-whisper, Meta NLLB-200, Piper TTS
- **Multi-platform** — Works with Google Meet, Zoom Web, and Microsoft Teams
- **Floating subtitle overlay** — Translations appear directly on top of your meeting
- **Customizable** — Adjust font size, opacity, language, and auto-activate settings

---

## 🏗 Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Chrome Extension                       │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐ │
│  │  Popup   │  │ Service  │  │  Content  │  │ Offscreen│ │
│  │   UI     │  │  Worker  │  │  Script   │  │ Document │ │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘ │
│       │              │              │              │      │
│       │              │   Storage    │              │      │
│       │              │  (Settings)  │              │      │
│       │              └──────┬───────┘              │      │
│       └─────────────────────┼──────────────────────┘      │
│                             │ chrome.runtime messages     │
│                             │                             │
│                  chrome.tabCapture API                    │
└─────────────────────────────┼────────────────────────────┘
                              │ WebSocket (binary audio)
                              ▼
┌─────────────────────────────────────────────────────────┐
│                   Python Backend (Local)                 │
│  ┌─────────────────────────────────────────────┐       │
│  │          FastAPI + WebSocket Server          │       │
│  │                                             │       │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  │       │
│  │  │  STT     │  │ Trans-   │  │  TTS     │  │       │
│  │  │ (faster- │─▶│ lation   │─▶│ (Piper)  │  │       │
│  │  │ whisper) │  │ (NLLB)   │  │          │  │       │
│  │  └──────────┘  └──────────┘  └──────────┘  │       │
│  └─────────────────────────────────────────────┘      │
└─────────────────────────────────────────────────────────┘
```

### Data Flow

1. **User clicks "Start"** in the popup → background service worker gets a tab stream ID via `chrome.tabCapture.getMediaStreamId()`
2. **Offscreen document** reconstructs the `MediaStream`, starts a `MediaRecorder`, and streams Opus-encoded chunks over a **WebSocket** to the backend
3. **Backend pipeline** (all open-source): `STT (faster-whisper)` → `Translation (NLLB-200)` → `TTS (Piper)`
4. **Translations stream back** via WebSocket, forwarded by the service worker to the content script
5. **Content script** renders translations in a floating subtitle overlay on the meeting page

---

## 📋 Prerequisites

- **Node.js** 18+ and **npm** (or pnpm/yarn)
- **Python** 3.11+
- **Google Chrome** (for loading the extension)
- **FFmpeg** (for audio processing — [download here](https://ffmpeg.org/download.html))
- **4GB+ RAM** recommended (AI models are memory-intensive)
- **~5GB free disk space** for model downloads (one-time)

---

## 🚀 Quick Start

### Option 1: Run Backend with Python (Recommended)

#### Step 1: Set up the Backend

```bash
# Navigate to the backend folder
cd backend

# Create a Python virtual environment
python -m venv .venv

# Activate it
# On Windows:
.venv\Scripts\activate
# On macOS/Linux:
source .venv/bin/activate

# Install dependencies (this downloads PyTorch, transformers, etc.)
pip install -r requirements.txt
```

> **⏳ Note:** The first `pip install` will download PyTorch (~2GB) and other packages. This may take 10-30 minutes depending on your internet.

#### Step 2: Configure Environment (Optional)

```bash
# Copy the example config
cp .env.example .env
# Edit .env to adjust model sizes, language, etc. (defaults work fine)
```

#### Step 3: Start the Backend Server

```bash
# Make sure the virtual environment is activated
.venv\Scripts\activate  # Windows
# OR
source .venv/bin/activate  # macOS/Linux

# Start the server
python -m app.main
```

You should see:
```
INFO:     Started server process [xxxx]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     Uvicorn running on http://0.0.0.0:8000
```

### Option 2: Run Backend with Docker

```bash
cd backend
docker-compose up --build
```

This is simpler but requires [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed.

### Step 4: Build & Load the Chrome Extension

```bash
# In a new terminal, go to the extension folder
cd extension

# Install npm dependencies
npm install

# Build the extension
npm run build
```

**Load in Chrome:**
1. Open Chrome and go to `chrome://extensions`
2. Enable **"Developer mode"** (toggle in top-right corner)
3. Click **"Load unpacked"**
4. Select the folder: `extension/dist`
5. The extension icon should appear in your toolbar

---

## 🎯 How to Use in Real-Time

### Step-by-Step Usage

1. **Start the backend server** (keep it running in a terminal window)
   ```
   cd backend && .venv\Scripts\activate && python -m app.main
   ```

2. **Join a meeting** in Chrome:
   - **Zoom**: Go to `zoom.us` and join a meeting
   - **Google Meet**: Go to `meet.google.com` and join
   - **Teams**: Go to `teams.microsoft.com` and join

3. **Open the extension** — Click the extension icon in the Chrome toolbar

4. **Select your language** — Choose the language you want to translate **to** (e.g., Spanish, French, Hindi)

5. **Click "Start Translation"** — The button turns green and shows "Translating..."

6. **Watch the subtitles** — As people speak in the meeting, translated subtitles will appear in the bottom-right corner of the screen

7. **Click "Stop Translation"** to end

### What to Expect

| Aspect | Expectation |
|--------|-------------|
| **Delay** | ~2-6 seconds behind the speaker (sentence-by-sentence) |
| **Accuracy** | Good for clear speech; may struggle with heavy accents or background noise |
| **First run** | Models download on first use (~5GB) — subsequent runs are instant |
| **CPU usage** | High during translation — Whisper + NLLB are intensive |
| **Overlay** | Floating subtitles in bottom-right corner |

---

## ⚙️ Configuration

### Backend Settings (`.env` file)

| Variable | Default | Description |
|----------|---------|-------------|
| `WHISPER_MODEL_SIZE` | `base` | Model size: `tiny`, `base`, `small`, `medium`, `large-v3` |
| `WHISPER_DEVICE` | `cpu` | `cpu` or `cuda` (for NVIDIA GPU) |
| `TARGET_LANG` | `spa_Latn` | Target language code (e.g., `fra_Latn` for French, `hin_Deva` for Hindi) |
| `TTS_ENGINE` | `piper` | `piper` or `none` to disable |

### Extension Settings (Popup)

| Setting | Description |
|---------|-------------|
| **From Language** | Source language (leave empty for auto-detect) |
| **Translate To** | Target language for translation |
| **WebSocket URL** | Backend URL (default: `ws://localhost:8000/ws`) |
| **Overlay Opacity** | Subtitle transparency |
| **Font Size** | Subtitle text size |
| **Auto-Activate On** | Which platforms to auto-detect |

---

## 🗺 Supported Languages

| Language | Extension Code | NLLB Code |
|----------|---------------|-----------|
| English | `en` | `eng_Latn` |
| Spanish | `es` | `spa_Latn` |
| French | `fr` | `fra_Latn` |
| German | `de` | `deu_Latn` |
| Portuguese | `pt` | `por_Latn` |
| Japanese | `ja` | `jpn_Jpan` |
| Korean | `ko` | `kor_Hang` |
| Chinese (Simplified) | `zh` | `zho_Hans` |
| Arabic | `ar` | `arb_Arab` |
| Hindi | `hi` | `hin_Deva` |
| Russian | `ru` | `rus_Cyrl` |
| Italian | `it` | `ita_Latn` |
| **Telugu** | **`te`** | **`tel_Telu`** |

---

## 🛠 Project Structure

```
ai-meeting-translator/
├── extension/                    # Chrome Extension (Manifest V3)
│   ├── src/
│   │   ├── background/           # Service Worker (orchestrator)
│   │   ├── content/              # Injected content script (overlay)
│   │   ├── offscreen/            # Audio capture offscreen document
│   │   ├── popup/                # Extension popup UI (React)
│   │   ├── options/              # Settings page (React)
│   │   ├── overlay/              # Subtitle overlay (React)
│   │   ├── utils/                # Shared helpers (storage, messaging)
│   │   └── types/                # TypeScript type definitions
│   ├── public/                   # Icons and static assets
│   ├── manifest.json
│   ├── vite.config.ts
│   └── package.json
├── backend/                      # Python Backend
│   ├── app/
│   │   ├── api/                  # WebSocket route handlers
│   │   ├── core/                 # Configuration
│   │   ├── services/             # STT, Translation, TTS
│   │   └── models/               # Data schemas
│   ├── tests/                    # Pytest test suite
│   ├── requirements.txt
│   ├── Dockerfile
│   └── docker-compose.yml
└── README.md
```

---

## 🔧 Troubleshooting

| Problem | Solution |
|---------|----------|
| **Extension won't load** | Make sure you built with `npm run build` and selected the `dist` folder |
| **Backend won't start** | Ensure you activated the virtual environment and installed all deps |
| **No translations appear** | Check the backend terminal for errors. Verify WebSocket URL in settings |
| **High CPU usage** | Use a smaller model: set `WHISPER_MODEL_SIZE=tiny` in `.env` |
| **Audio not captured** | Chrome may require microphone permissions. Check Site Settings |
| **Can't hear TTS** | TTS is disabled by default. Enable in Settings -> Enable Text-to-Speech |
| **Model download fails** | You need a stable internet connection for first run (~5GB download) |
| **Meeting platform not detected** | Only works on `meet.google.com`, `zoom.us`, and `teams.microsoft.com` |

---

## 📦 Tech Stack

| Component | Technology | License |
|-----------|-----------|---------|
| **Extension** | TypeScript, React 19, Vite 6 | MIT |
| **Backend** | Python, FastAPI, Uvicorn | MIT |
| **STT** | faster-whisper (CTranslate2) | MIT |
| **Translation** | NLLB-200 (Meta) | CC BY-NC 4.0 |
| **TTS** | Piper TTS | MIT |
| **Audio Streaming** | WebSockets (binary frames) | — |

---

## 🤝 Contributing

Pull requests are welcome! For major changes, please open an issue first to discuss what you'd like to change.

---

## 📄 License

[MIT](LICENSE)

---

_AI Meeting Translator — Real-time, private, and open-source meeting translation._
