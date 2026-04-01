const express = require("express");
const cors = require("cors");
const axios = require("axios");
const cheerio = require("cheerio");
const { analyzeContent } = require("./analyzer");

const app = express();
app.use(cors());
app.use(express.json());

app.post("/api/analyze", async (req, res) => {
  const { url } = req.body;

  if (!url || typeof url !== "string") {
    return res.status(400).json({ error: "A valid URL is required." });
  }

  let targetUrl = url.trim();
  if (!/^https?:\/\//i.test(targetUrl)) {
    targetUrl = "https://" + targetUrl;
  }

  try {
    new URL(targetUrl);
  } catch {
    return res.status(400).json({ error: "Invalid URL format." });
  }

  try {
    const response = await axios.get(targetUrl, {
      timeout: 12000,
      maxRedirects: 5,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; AIcitationBot/1.0; +https://devasingh.in)"
      }
    });

    const $ = cheerio.load(response.data);

    const title = $("title").text().trim() || targetUrl;
    const metaDesc = $("meta[name='description']").attr("content") || "";

    const headings = [];
    $("h1, h2, h3, h4, h5, h6").each((_, el) => {
      headings.push({
        level: el.tagName.toLowerCase(),
        text: $(el).text().trim()
      });
    });

    const lists = $("ul, ol").length;

    const bodyLower = $("body").text().toLowerCase();
    const hasFAQ =
      bodyLower.includes("faq") ||
      bodyLower.includes("frequently asked") ||
      $("[class*='faq'], [id*='faq']").length > 0 ||
      headings.some(h => /faq|frequently asked/i.test(h.text));

    // Strip noise before extracting body text
    $("script, style, nav, footer, header, aside, .cookie, .popup, .ad").remove();
    const bodyText = $("body").text().replace(/\s+/g, " ").trim();

    const result = analyzeContent({
      url: targetUrl,
      title,
      metaDesc,
      headings,
      bodyText,
      lists,
      hasFAQ
    });

    res.json(result);
  } catch (err) {
    if (err.code === "ECONNABORTED" || err.code === "ETIMEDOUT") {
      return res.status(408).json({ error: "Request timed out. The page took too long to respond." });
    }
    if (err.response) {
      return res.status(400).json({
        error: `Page returned HTTP ${err.response.status}. It may be private or blocked.`
      });
    }
    if (err.code === "ENOTFOUND") {
      return res.status(400).json({ error: "Domain not found. Check the URL." });
    }
    res.status(500).json({ error: "Failed to fetch the page: " + err.message });
  }
});

// Health check
app.get("/api/health", (_, res) => res.json({ status: "ok" }));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`AI Citation Predictor backend running on http://localhost:${PORT}`);
});
