// (c) Koshik Kumar
const rateLimit = require("express-rate-limit");
const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const app = express();


// Trust the proxy to get the real client IP
app.set("trust proxy", 1);


// Enable CORS for all routes
app.use(cors());


// Rate limiter configuration
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200, // Limit each IP to 200 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "Too many requests, please try again later after 15 minutes.",
  },
});


// Apply rate limiting to all API routes
app.use("/api/", apiLimiter);


// Similar response for all categories i.e., quote and author
const load = (name) =>
  JSON.parse(
    fs.readFileSync(path.join(__dirname, "assets", `${name}Quotes.json`), "utf8"),
  );
const KEY_MAP = { Quote: "quote", Author: "author", character: "author" };
const normalize = (item) =>
  Object.fromEntries(
    Object.entries(item).map(([key, value]) => [KEY_MAP[key] ?? key, value]),
  );
const pick = (list) => list[Math.floor(Math.random() * list.length)];


// Anime route: ?anime= and ?author=
const animeQuotes = load("anime");
app.get("/api/random/anime", (req, res) => {
  const { anime, author } = req.query;
  const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
  const list = animeQuotes.filter(
    (q) =>
      (!anime || same(q.anime, anime)) &&
      (!author || same(q.character, author)),
  );
  if (!list.length) {
    return res.status(404).json({ error: "No matching quotes found." });
  }
  res.json(normalize(pick(list)));
});


// Other categories
const categories = [
  "death", "happiness", "inspiration", "love", "poetry",
  "romance", "science", "success", "time", "truth",
];
for (const name of categories) {
  const quotes = load(name);
  app.get(`/api/random/${name}`, (req, res) => res.json(normalize(pick(quotes))));
}


// Random route
const randomQuotes = load("random");
app.get("/api/random", (req, res) => res.json(normalize(pick(randomQuotes))));


// Fetch all tags
app.get("/api/category", (req, res) => {
  try {
    const tags = JSON.parse(
      fs.readFileSync(path.join(__dirname, "assets", "category.json"), "utf8"),
    );
    res.json(tags);
  } catch (error) {
    res.status(500).json({
      error: "Error fetching category list.",
    });
  }
});


// Api Route
app.get("/api", (req, res) => {
  res.type("text").send("View /docs for details.");
});


// Docs page route 
app.get("/docs", (req, res) => {
  res.sendFile(path.join(__dirname, "docs", "index.html"));
});


// Home page route
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});


module.exports = app;
