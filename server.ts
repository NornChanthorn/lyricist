import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

// Enable JSON parser for body
app.use(express.json());

// Initialize Gemini SDK lazily
let aiClient: GoogleGenAI | null = null;
function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("WARNING: GEMINI_API_KEY is not defined. AI lyric retrieval will fallback to search.");
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey || "MOCK_KEY",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// iTunes API proxy route to prevent CORS issues and clean up data
app.get("/api/search", async (req, res) => {
  const { q } = req.query;
  if (!q) {
    res.status(400).json({ error: "Missing query parameter 'q'" });
    return;
  }

  try {
    const iTunesUrl = `${process.env.ITUNES_API_URL}/search?term=${encodeURIComponent(String(q))}&media=music&limit=30`;
    const response = await fetch(iTunesUrl);
    
    if (!response.ok) {
      throw new Error(`iTunes API responded with status ${response.status}`);
    }
    
    const data = await response.json();
    res.json(data);
  } catch (error: any) {
    console.error("Error in iTunes search proxy:", error);
    res.status(500).json({ error: error.message || "Failed to search music" });
  }
});

// Fetch lyrics and information using Gemini API with Search Grounding
app.post("/api/lyrics", async (req, res) => {
  const { title, artist, album } = req.body;
  if (!title || !artist) {
    res.status(400).json({ error: "Missing required fields 'title' and 'artist'" });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    // If no key is configured, return mock lyrics for a graceful demo experience
    res.json({
      lyrics: `[Verse 1]\nThis is a mock lyric for "${title}" by ${artist}.\nTo view real lyrics, please set your GEMINI_API_KEY in the Secrets panel.\n\n[Chorus]\nOh, beautiful melodies are here,\nConnect your Gemini API key to make them clear.\nSing it loud, sing it proud,\nWe'll get the real lyrics, floating like a cloud.`,
      meaning: "This is a placeholder description explaining that the Gemini API Key is missing in your environment. Once you configure your key, Gemini will use real-time search grounding to fetch the accurate, full-length lyrics, song facts, meaning, and trivia about this track.",
      facts: [
        "iTunes search works without any credentials.",
        "To fetch real lyrics, the app uses Gemini with search grounding.",
        "Configure your API key in Settings > Secrets."
      ],
      groundingSources: []
    });
    return;
  }

  try {
    const ai = getAiClient();
    const prompt = `Find the complete, accurate lyrics for the song "${title}" by "${artist}"${album ? ` from the album "${album}"` : ""}.
Return a detailed, structured response in JSON format.
Ensure you use Google Search Grounding to double-check that the lyrics are correct, complete, and exactly matches the artist's original recording.

Provide the response in the following JSON schema:
{
  "lyrics": "The full lyrics with formatting, line breaks, and section headers like [Verse 1], [Chorus], etc. If the song is instrumental, return \"Instrumental (No Lyrics)\".",
  "meaning": "An insightful paragraph explaining the meaning, theme, and inspiration behind the song and its lyrics.",
  "facts": ["3-5 interesting trivia facts or release information about this song, its recording history, charts, or accolades."]
}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        tools: [{ googleSearch: {} }],
        systemInstruction: "You are a professional musicologist and lyrics specialist. Your goal is to retrieve the absolute most complete, accurate, and original lyrics for a requested song. Use search to verify and do not truncate the lyrics.",
      },
    });

    const text = response.text || "{}";
    let result;
    try {
      result = JSON.parse(text);
    } catch (parseErr) {
      console.error("Failed to parse JSON response from Gemini:", text);
      // Fallback in case formatting fails
      result = {
        lyrics: text,
        meaning: "Lyrics retrieved successfully, but structured info format fell back.",
        facts: []
      };
    }

    // Extract grounding sources if available to attribute properly
    const sources: any[] = [];
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (chunks) {
      for (const chunk of chunks) {
        if (chunk.web?.uri) {
          sources.push({
            title: chunk.web.title || "Web Source",
            uri: chunk.web.uri
          });
        }
      }
    }

    res.json({
      ...result,
      groundingSources: sources
    });
  } catch (error: any) {
    console.error("Error fetching lyrics via Gemini:", error);
    res.status(500).json({ error: error.message || "Failed to retrieve lyrics" });
  }
});

// Translate lyrics route
app.post("/api/translate", async (req, res) => {
  const { lyrics, language } = req.body;
  if (!lyrics || !language) {
    res.status(400).json({ error: "Missing 'lyrics' or 'language'" });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.json({
      translation: `[Translation to ${language} placeholder]\nTo translate lyrics into ${language}, please add your GEMINI_API_KEY in the Secrets panel.`
    });
    return;
  }

  try {
    const ai = getAiClient();
    const prompt = `You are an expert translator. Translate the following song lyrics line-by-line into ${language}.
Keep the emotional depth, poetic cadence, and structural line breaks of the original lyrics. 
If there are bracketed section headers like [Verse 1] or [Chorus], translate or preserve them logically.

Here are the lyrics:
${lyrics}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: `You are a high-quality poetic and musical translator fluent in ${language}. Translate lyrics accurately, maintaining lyrical rhythm and emotion.`,
      }
    });

    res.json({ translation: response.text || "Failed to translate lyrics." });
  } catch (error: any) {
    console.error("Error translating lyrics:", error);
    res.status(500).json({ error: error.message || "Failed to translate lyrics" });
  }
});

// Boot the server and serve Vite / static assets
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
  }

  // Handle SPA routing fallback for production static serving
  if (process.env.NODE_ENV === "production") {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
