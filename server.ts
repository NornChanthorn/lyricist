import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { log } from "console";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

// Enable JSON parser for body
app.use(express.json());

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

    console.log("Response from iTunes API: ", response);
    
    
    const data = await response.json();
    res.json(data);
  } catch (error: any) {
    console.error("Error in iTunes search proxy:", error);
    res.status(500).json({ error: error.message || "Failed to search music" });
  }
});

// Fetch lyrics using LRCLIB instead of Gemini
app.post("/api/lyrics", async (req, res) => {
  const { title, artist, album, duration } = req.body;

  if (!title || !artist) {
    res.status(400).json({ error: "Missing required fields 'title' and 'artist'" });
    return;
  }

  try {
    const params = new URLSearchParams();

    params.set("track_name", String(title));
    params.set("artist_name", String(artist));

    if (album) {
      params.set("album_name", String(album));
    }

    const lrclibUrl = `${process.env.LRCLIB_API_URL}/api/search?${params.toString()}`;

    const response = await fetch(lrclibUrl, {
      headers: {
        "User-Agent": "lyricist-app/1.0",
      },
    });

    if (!response.ok) {
      throw new Error(`LRCLIB API responded with status ${response.status}`);
    }

    const results = await response.json();

    if (!Array.isArray(results) || results.length === 0) {
      res.status(404).json({
        error: "Lyrics not found",
        lyrics: "Lyrics not found for this song.",
        meaning: "",
        facts: [],
        groundingSources: [],
      });
      return;
    }

    const normalize = (value: string = "") =>
      value
        .toLowerCase()
        .replace(/\(.*?\)/g, "")
        .replace(/\[.*?\]/g, "")
        .replace(/feat\.|ft\./g, "")
        .replace(/[^a-z0-9\s]/g, "")
        .trim();

    const titleNorm = normalize(String(title));
    const artistNorm = normalize(String(artist));
    const albumNorm = normalize(String(album || ""));

    const durationSeconds =
      typeof duration === "number"
        ? Math.round(duration / 1000)
        : undefined;

    const bestMatch = results
      .map((item: any) => {
        let score = 0;

        if (normalize(item.trackName) === titleNorm) score += 50;
        if (normalize(item.artistName).includes(artistNorm)) score += 30;
        if (albumNorm && normalize(item.albumName) === albumNorm) score += 15;

        if (durationSeconds && item.duration) {
          const diff = Math.abs(Number(item.duration) - durationSeconds);
          if (diff <= 2) score += 25;
          else score -= Math.min(diff, 20);
        }

        if (item.syncedLyrics) score += 10;
        if (item.plainLyrics) score += 5;

        return { ...item, score };
      })
      .sort((a: any, b: any) => b.score - a.score)[0];

    const lyrics =
      bestMatch.plainLyrics ||
      bestMatch.syncedLyrics ||
      (bestMatch.instrumental ? "Instrumental (No Lyrics)" : "");

    res.json({
      lyrics: lyrics || "Lyrics not available.",
      syncedLyrics: bestMatch.syncedLyrics || null,
      plainLyrics: bestMatch.plainLyrics || null,
      meaning: "",
      facts: [],
      groundingSources: [
        {
          title: "LRCLIB",
          uri: process.env.LRCLIB_API_URL,
        },
      ],
      metadata: {
        id: bestMatch.id,
        trackName: bestMatch.trackName,
        artistName: bestMatch.artistName,
        albumName: bestMatch.albumName,
        duration: bestMatch.duration,
        instrumental: bestMatch.instrumental,
      },
    });
  } catch (error: any) {
    console.error("Error fetching lyrics via LRCLIB:", error);
    res.status(500).json({
      error: error.message || "Failed to retrieve lyrics",
    });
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
