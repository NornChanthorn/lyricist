
## 🎨 Design Philosophy
Highlighting the integration of the Editorial Aesthetic (monochromatic styling, elegant typography pairings, and layout spacing).

## ✨ Core Features
- **CORS-Free Directory Search:** Proxying the iTunes API.
- **Google-Verified Lyrics:** Utilizing the `gemini-3.5-flash` model with Google Search Grounding to guarantee complete, accurate song transcripts.
- **Cognitive Track Insights & Trivia:** AI thematic analysis.
- **Line-by-Line Translating:** Multi-lingual translation preserving musical cadence.
- **Embedded Audio Player:** Custom timeline seeking, interactive frequency animations, and sound controllers.
- **Song Notebook:** Persistent offline local-storage database to save curated lyrics.

## 🏗️ Technical Architecture
Full-stack framework detailing client-side (React 19 + Tailwind CSS v4) and server-side (Express proxy API and secure AI controllers) configuration.

## ⚙️ Environment Management
Setting up `GEMINI_API_KEY` with automatic demo/mock fallbacks.

## 📖 Usage Guide
Step-by-step commands for setting up, linting, building, and serving the production package.

## 🛠️ Verification & Build Status
- **Linter Status:** Checked and verified green (0 errors).
- **Compilation Status:** Run production compilation successfully (`npm run build`). All client-side files and server-side entry bundles are compiled flawlessly for high-performance execution.

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/970264e6-959d-4d1d-a3e7-7e35939ca403

## Run Locally

**Prerequisites:**  Node.js

## Note
Upcoming: We use ITUNES API for searching music and LRCLIB API for lyrics. for full audio playing we use Spotify API as well as LRCLIB API for lyrics sync.


1. Install dependencies:
   `npm install`
2. Set the `LRCLIB_API_URL` in [.env.local](.env.local) to your LRCLIB API URL
3. Set the `ITUNES_API_URL` in [.env.local](.env.local) to your ITUNES API URL
4. Run the app:
   `npm run dev`
