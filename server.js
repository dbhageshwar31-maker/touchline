
const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.API_FOOTBALL_KEY;
const API_BASE = "https://v3.football.api-sports.io";

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

async function footballAPI(endpoint) {
  if (!API_KEY) {
    throw new Error("Football API key is not configured.");
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: {
      "x-apisports-key": API_KEY
    }
  });

  if (!response.ok) {
    throw new Error(`Football API returned HTTP ${response.status}`);
  }

  const data = await response.json();

  if (data.errors && Object.keys(data.errors).length) {
    throw new Error(JSON.stringify(data.errors));
  }

  return data;
}

app.get("/api/leagues", async (req, res) => {
  try {
    const data = await footballAPI("/leagues?current=true");
    res.json(data.response || []);
  } catch (error) {
    res.status(502).json({ error: error.message });
  }
});

app.get("/api/fixtures/today", async (req, res) => {
  try {
    const date = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kuala_Lumpur"
    }).format(new Date());

    const data = await footballAPI(
      `/fixtures?date=${date}&timezone=Asia/Kuala_Lumpur`
    );

    res.json(data.response || []);
  } catch (error) {
    res.status(502).json({ error: error.message });
  }
});

app.get("/api/fixtures/live", async (req, res) => {
  try {
    const data = await footballAPI("/fixtures?live=all");
    res.json(data.response || []);
  } catch (error) {
    res.status(502).json({ error: error.message });
  }
});

app.get("/api/standings/:league/:season", async (req, res) => {
  try {
    const { league, season } = req.params;

    if (!/^\d+$/.test(league) || !/^\d{4}$/.test(season)) {
      return res.status(400).json({ error: "Invalid league or season." });
    }

    const data = await footballAPI(
      `/standings?league=${league}&season=${season}`
    );

    res.json(data.response || []);
  } catch (error) {
    res.status(502).json({ error: error.message });
  }
});

app.get("/api/players/search", async (req, res) => {
  try {
    const search = String(req.query.search || "").trim();
    const season = String(req.query.season || "");

    if (search.length < 2 || !/^\d{4}$/.test(season)) {
      return res.status(400).json({
        error: "Enter a player name and valid season."
      });
    }

    const data = await footballAPI(
      `/players?search=${encodeURIComponent(search)}&season=${season}`
    );

    res.json(data.response || []);
  } catch (error) {
    res.status(502).json({ error: error.message });
  }
});

app.get("/api/players/:id/:season", async (req, res) => {
  try {
    const { id, season } = req.params;

    if (!/^\d+$/.test(id) || !/^\d{4}$/.test(season)) {
      return res.status(400).json({ error: "Invalid player or season." });
    }

    const data = await footballAPI(
      `/players?id=${id}&season=${season}`
    );

    res.json(data.response || []);
  } catch (error) {
    res.status(502).json({ error: error.message });
  }
});

app.get("/api/health", (req, res) => {
  res.json({
    status: "online",
    apiKeyConfigured: Boolean(API_KEY)
  });
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Touchline running on port ${PORT}`);
});
