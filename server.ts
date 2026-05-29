import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Initialize GoogleGenAI server-side with proper user agent for telemetry
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (apiKey) {
  ai = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
} else {
  console.warn("GEMINI_API_KEY is not defined in environment. AI assistance features will be unavailable.");
}

app.use(express.json());

// API: Search the Internet Archive via advancedsearch.php
app.get("/api/archive/search", async (req, res) => {
  try {
    const { q, mediatype, rows = "40", page = "1", sort = "relevance" } = req.query;
    if (!q) {
       res.status(400).json({ error: "Query parameter 'q' is required" });
       return;
    }

    // Build the query string. If mediatype is specified, append it
    let queryStr = q as string;
    let targetMediaType = mediatype;
    if (targetMediaType === "video") {
      targetMediaType = "movies";
    }
    if (targetMediaType && targetMediaType !== "all") {
      queryStr = `(${queryStr}) AND mediatype:(${targetMediaType})`;
    }

    let sortQuery = "";
    if (sort === "downloads") {
      sortQuery = "downloads desc";
    } else if (sort === "date") {
      sortQuery = "addeddate desc";
    } else if (sort === "title") {
      sortQuery = "titleByMetadata asc";
    }

    const start = (Number(page) - 1) * Number(rows);
    
    let url = `https://archive.org/advancedsearch.php?q=${encodeURIComponent(queryStr)}&fl[]=identifier&fl[]=title&fl[]=creator&fl[]=mediatype&fl[]=year&fl[]=downloads&fl[]=description&fl[]=subject&rows=${rows}&start=${start}&output=json`;
    if (sortQuery) {
      url += `&sort[]=${encodeURIComponent(sortQuery)}`;
    }
    
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Internet Archive search failed with status ${response.status}`);
    }

    const data = await response.json();
    res.json(data);
  } catch (error: any) {
    console.error("Error in /api/archive/search:", error);
    res.status(500).json({ error: error.message || "Failed to search Internet Archive" });
  }
});

// API: Get metadata and files of a specific Archive item
app.get("/api/archive/metadata/:identifier", async (req, res) => {
  try {
    const { identifier } = req.params;
    if (!identifier) {
      res.status(400).json({ error: "Identifier parameter is required" });
      return;
    }

    const url = `https://archive.org/metadata/${encodeURIComponent(identifier)}`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Internet Archive metadata fetch failed with status ${response.status}`);
    }

    const data = await response.json();
    res.json(data);
  } catch (error: any) {
    console.error("Error in /api/archive/metadata:", error);
    res.status(500).json({ error: error.message || "Failed to fetch item metadata" });
  }
});

// API: Wayback Machine availability check
app.get("/api/wayback/available", async (req, res) => {
  try {
    const { url } = req.query;
    if (!url) {
      res.status(400).json({ error: "URL parameter is required" });
      return;
    }

    const waybackUrl = `https://archive.org/wayback/available?url=${encodeURIComponent(url as string)}`;
    const response = await fetch(waybackUrl);
    if (!response.ok) {
      throw new Error(`Wayback Machine availability check failed`);
    }

    const data = await response.json();
    res.json(data);
  } catch (error: any) {
    console.error("Error in /api/wayback/available:", error);
    res.status(500).json({ error: error.message || "Wayback Machine check failed" });
  }
});

// API: Wayback Machine CDX index for drawing a comprehensive historical timeline
app.get("/api/wayback/cdx", async (req, res) => {
  try {
    const { url, limit = "200" } = req.query;
    if (!url) {
      res.status(400).json({ error: "URL parameter is required" });
      return;
    }

    // Collapse to timestamp:6 (YYYYMM format) gives monthly granularity, which is super fast and perfect for tracking years
    const cdxUrl = `https://web.archive.org/cdx/search/cdx?url=${encodeURIComponent(url as string)}&output=json&fl=timestamp,original,mimetype,statuscode,digest&collapse=timestamp:6&limit=${limit}`;
    
    const response = await fetch(cdxUrl);
    
    if (!response.ok) {
      // Sometimes CDX can be slow, block or return empty array. Return an empty array rather than failing
      res.json([]);
      return;
    }

    const data = await response.json();
    res.json(data);
  } catch (error: any) {
    console.error("Error in /api/wayback/cdx:", error);
    res.json([]); // Return empty list on failure rather than breaking the frontend
  }
});

// API: AI chatbot / Archive Explorer with Gemini 3.5 Flash
app.post("/api/recommend", async (req, res) => {
  try {
    if (!ai) {
      res.status(503).json({ error: "Gemini AI features are not configured. Please define GEMINI_API_KEY." });
      return;
    }

    const { prompt, chatHistory = [] } = req.body;
    if (!prompt) {
      res.status(400).json({ error: "Prompt is required" });
       return;
    }

    // System instruction explaining how to write search queries for the Internet Archive
    const systemInstruction = `You are a knowledgeable and enthusiastic AI Librarian for the Internet Archive Explorer.
Your goal is to guide users through the rich treasures of the Internet Archive (such as classic cinema, vintage DOS games, old-time radio, classic literature, and historical photos).

When recommending items, you should provide specific search queries that will yield excellent results on archive.org.
Format your response in Markdown. You have a special interactive capability:
Whenever you suggest a specific search query, format it strictly inside a special Markdown link using the target scheme 'execute-search' like this:
[Click to Search: Vintage Sci-Fi](execute-search:vintage science fiction movies) or [Search: Classic Chess Books](execute-search:chess collection texts). These will let the user run the search automatically with one-click!

Keep your tone engaging, historical, and preservation-focused. Provide direct, informative answers, brief history snippets, and recommend 2-4 search links.`;

    const contents = [];
    
    // Process history
    for (const h of chatHistory) {
      contents.push({
        role: h.role,
        parts: [{ text: h.text }]
      });
    }

    // Append current user prompt
    contents.push({
      role: "user",
      parts: [{ text: prompt }]
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contents,
      config: {
        systemInstruction,
        temperature: 0.7,
      }
    });

    res.json({ text: response.text || "I was unable to retrieve a response from the archive server." });
  } catch (error: any) {
    console.error("Error in /api/recommend:", error);
    res.status(500).json({ error: error.message || "Failed to generate AI recommendations" });
  }
});

// Start server along with Vite integration helper
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Internet Archive Explorer Backend] running on http://localhost:${PORT}`);
  });
}

startServer();
