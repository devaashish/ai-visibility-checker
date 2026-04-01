// ──────────────────────────────────────────────
// SCORING CONSTANTS
// ──────────────────────────────────────────────

const GENERIC_AI_PHRASES = [
  "in conclusion", "it is important to note", "in today's world",
  "leverage", "enhance", "utilize", "furthermore", "moreover",
  "in this comprehensive guide", "dive deep", "game-changer",
  "unlock the potential", "seamlessly", "robust", "cutting-edge",
  "holistic", "synergy", "paradigm shift", "best practices", "deep dive"
];

const KNOWN_ENTITIES = [
  "google", "microsoft", "aws", "amazon", "apple", "meta", "openai", "chatgpt",
  "github", "slack", "notion", "figma", "stripe", "shopify", "hubspot", "salesforce",
  "iso", "gdpr", "api", "rest", "graphql", "oauth", "json", "html", "css",
  "javascript", "python", "react", "vue", "angular", "node", "docker", "kubernetes",
  "machine learning", "artificial intelligence", "deep learning", "neural network",
  "blockchain", "cloud computing", "devops", "ci/cd", "microservices", "llm",
  "gpt", "gemini", "claude", "wordpress", "linux", "postgresql", "mongodb"
];

// ──────────────────────────────────────────────
// SCORING FUNCTIONS (20pts each)
// ──────────────────────────────────────────────

function scoreStructure(headings, lists, hasFAQ) {
  let score = 0;
  const h1s = headings.filter(h => h.level === "h1");
  const h2s = headings.filter(h => h.level === "h2");
  const h3s = headings.filter(h => h.level === "h3");

  if (h1s.length === 1) score += 3;
  if (h2s.length >= 4) score += 4;
  else if (h2s.length >= 2) score += 2;
  else if (h2s.length === 1) score += 1;
  if (h3s.length >= 2) score += 3;
  if (lists >= 3) score += 4;
  else if (lists >= 1) score += 2;
  if (hasFAQ) score += 6;

  return Math.min(score, 20);
}

function scoreInfoDensity(bodyText) {
  let score = 0;

  const numbers = bodyText.match(/\b\d[\d,]*(\.\d+)?(%|\+|x)?\b/g) || [];
  if (numbers.length > 15) score += 6;
  else if (numbers.length > 8) score += 4;
  else if (numbers.length > 3) score += 2;

  const percentages = bodyText.match(/\d+(\.\d+)?%/g) || [];
  if (percentages.length > 3) score += 4;
  else if (percentages.length > 0) score += 2;

  const years = bodyText.match(/\b(19|20)\d{2}\b/g) || [];
  if (years.length > 2) score += 4;
  else if (years.length > 0) score += 2;

  const wordCount = bodyText.split(/\s+/).filter(Boolean).length;
  if (wordCount > 2000) score += 6;
  else if (wordCount > 1000) score += 4;
  else if (wordCount > 500) score += 2;

  return Math.min(score, 20);
}

function scoreEntitySignals(bodyText) {
  let score = 0;
  const lower = bodyText.toLowerCase();

  const entityCount = KNOWN_ENTITIES.filter(e => lower.includes(e)).length;
  if (entityCount >= 8) score += 8;
  else if (entityCount >= 5) score += 6;
  else if (entityCount >= 3) score += 4;
  else if (entityCount >= 1) score += 2;

  const properNouns = bodyText.match(/\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)+/g) || [];
  const unique = new Set(properNouns);
  if (unique.size > 12) score += 6;
  else if (unique.size > 6) score += 4;
  else if (unique.size > 2) score += 2;

  if (/\b(RFC|ISO\s?\d+|IEEE|W3C|NIST|OWASP)\b/i.test(bodyText)) score += 6;

  return Math.min(score, 20);
}

function scoreDifferentiation(bodyText) {
  let score = 0;
  const lower = bodyText.toLowerCase();

  const genericCount = GENERIC_AI_PHRASES.filter(p => lower.includes(p)).length;
  if (genericCount === 0) score += 8;
  else if (genericCount <= 2) score += 5;
  else if (genericCount <= 4) score += 2;

  const analysisMarkers = [
    "because", "therefore", "however", "unlike", "compared to",
    "the problem", "we found", "our research", "case study", "study shows",
    "data shows", "according to", "experiment", "we tested", "our analysis"
  ];
  const analysisCount = analysisMarkers.filter(m => lower.includes(m)).length;
  if (analysisCount > 6) score += 7;
  else if (analysisCount > 3) score += 5;
  else if (analysisCount > 0) score += 2;

  if (lower.includes(" we ") || lower.includes(" our ")) score += 5;

  return Math.min(score, 20);
}

function scoreAnswerability(headings, bodyText, title) {
  let score = 0;

  const questionHeadings = headings.filter(h => h.text.trim().endsWith("?"));
  if (questionHeadings.length >= 3) score += 8;
  else if (questionHeadings.length >= 1) score += 5;

  const patterns = bodyText.match(/\b(how to|what is|why does|when to|which is|step \d|steps to)\b/gi) || [];
  if (patterns.length > 6) score += 6;
  else if (patterns.length > 3) score += 4;
  else if (patterns.length > 0) score += 2;

  const sentences = bodyText.split(/[.!?]/).filter(s => s.trim().length > 20);
  const extractable = sentences.filter(s => s.trim().length < 160 && /\d/.test(s));
  if (extractable.length > 10) score += 6;
  else if (extractable.length > 5) score += 4;
  else if (extractable.length > 1) score += 2;

  return Math.min(score, 20);
}

// ──────────────────────────────────────────────
// AI CONTENT RISK DETECTOR
// ──────────────────────────────────────────────

function detectAIContentRisk(bodyText) {
  const lower = bodyText.toLowerCase();
  const genericCount = GENERIC_AI_PHRASES.filter(p => lower.includes(p)).length;

  const words = lower.split(/\s+/).filter(w => w.length > 4);
  const diversity = new Set(words).size / Math.max(words.length, 1);

  const sentences = bodyText.split(/[.!?]/).filter(s => s.trim().length > 10);
  const midLengthRatio = sentences.filter(s => {
    const wc = s.split(/\s+/).length;
    return wc > 14 && wc < 26;
  }).length / Math.max(sentences.length, 1);

  let risk = "LOW";
  const reasons = [];

  if (genericCount >= 5) { risk = "HIGH"; reasons.push(`${genericCount} generic AI phrases detected`); }
  else if (genericCount >= 2) { risk = "MEDIUM"; reasons.push(`${genericCount} generic AI phrases detected`); }

  if (diversity < 0.38) {
    risk = risk === "LOW" ? "MEDIUM" : "HIGH";
    reasons.push("Low vocabulary diversity — repetitive word usage");
  }

  if (midLengthRatio > 0.65) {
    risk = risk === "LOW" ? "MEDIUM" : risk;
    reasons.push("Uniform sentence length pattern detected");
  }

  if (reasons.length === 0) reasons.push("No strong AI-generated content signals found");

  return { risk, reasons };
}

// ──────────────────────────────────────────────
// HELPER: TOPIC EXTRACTION
// ──────────────────────────────────────────────

function extractTopic(title, headings) {
  const cleaned = title
    .replace(/[|:\-–—]/g, " ")
    .replace(/\b(the|a|an|and|or|for|in|on|of|to|with|how|what|why|best)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  const words = cleaned.split(" ").filter(w => w.length > 3).slice(0, 6);
  return words.join(" ") || headings[0]?.text || "this topic";
}

// ──────────────────────────────────────────────
// WHY NOT CITED
// ──────────────────────────────────────────────

function generateWhyNotCited(scores, bodyText, headings, hasFAQ) {
  if (Object.values(scores).reduce((a, b) => a + b, 0) >= 80) return [];

  const reasons = [];
  const lower = bodyText.toLowerCase();

  if (scores.structure < 12) {
    if (!hasFAQ)
      reasons.push("No FAQ or Q&A blocks — LLMs prioritize structured question-answer formats for direct extraction");
    if (headings.filter(h => h.level === "h2").length < 3)
      reasons.push("Shallow heading hierarchy — content isn't chunked in a way LLMs can scan and extract");
  }

  if (scores.entitySignals < 10)
    reasons.push("Low entity density — no tool names, frameworks, or standards that LLMs use as topical trust anchors");

  if (scores.informationDensity < 10)
    reasons.push("No statistical or factual anchors — LLMs prioritize pages with verifiable numbers over general claims");

  if (scores.differentiation < 10) {
    const gc = GENERIC_AI_PHRASES.filter(p => lower.includes(p)).length;
    if (gc >= 3)
      reasons.push(`Content reads as templated or AI-generated (${gc} filler phrases found) — LLMs deprioritize near-duplicate phrasing`);
    else
      reasons.push("No unique POV or proprietary data — LLMs avoid citing content that mirrors what they already know");
  }

  if (scores.answerability < 10)
    reasons.push("Content is exploratory, not answer-oriented — LLMs extract pages that directly resolve a query, not just discuss it");

  return reasons.slice(0, 5);
}

// ──────────────────────────────────────────────
// TOP FIXES
// ──────────────────────────────────────────────

function generateTopFixes(scores, hasFAQ) {
  const fixes = [];

  if (!hasFAQ || scores.structure < 14) {
    fixes.push({
      action: "Add an FAQ section with 5–7 specific questions your audience searches for",
      impact: "+20%",
      reason: "LLMs extract FAQ blocks directly into answers — the single highest-ROI structural change for citation probability"
    });
  }

  if (scores.informationDensity < 14) {
    fixes.push({
      action: "Add 3–5 specific statistics or benchmark numbers with cited sources",
      impact: "+18%",
      reason: "Verifiable data points are the strongest trust signal — cited pages almost always contain quantifiable, sourced claims"
    });
  }

  if (scores.entitySignals < 14) {
    fixes.push({
      action: "Reference 4–6 specific tools, standards, or industry frameworks relevant to your topic",
      impact: "+15%",
      reason: "Named entities anchor content to LLM knowledge graphs — they signal topical authority and query relevance"
    });
  }

  if (scores.answerability < 14) {
    fixes.push({
      action: "Rewrite 2–3 key sections in 'Question → Answer' format with short, extractable responses",
      impact: "+16%",
      reason: "Direct answer formatting matches how LLMs retrieve content for conversational queries — structure matters as much as content"
    });
  }

  if (scores.differentiation < 14) {
    fixes.push({
      action: "Add one original finding: a case study, test result, or contrarian observation not found elsewhere",
      impact: "+14%",
      reason: "LLMs avoid citing near-duplicate content — unique data or perspective is what separates a cited source from an ignored one"
    });
  }

  if (fixes.length < 5) {
    fixes.push({
      action: "Add a 'Key Takeaways' box at the top with 3–5 bullet-point summary",
      impact: "+10%",
      reason: "Summary blocks are high-weight extraction targets — LLMs use them as standalone answer fragments"
    });
  }

  return fixes.slice(0, 5);
}

// ──────────────────────────────────────────────
// AI ANSWER SIMULATION
// ──────────────────────────────────────────────

function generateAnswerSimulation(title, headings, url, totalScore) {
  const topic = extractTopic(title, headings);
  let domain;
  try {
    domain = new URL(url).hostname.replace("www.", "");
  } catch {
    domain = url;
  }

  const isIncluded = totalScore >= 60;

  const bullets = isIncluded
    ? [
        `${domain} outlines a structured approach to ${topic}, emphasizing measurable outcomes and entity-based content architecture`,
        `For ${topic}, practitioners recommend combining FAQ-driven structure with verified statistics — a pattern found in high-citation sources`,
        `High-authority sources on ${topic} consistently include named tool comparisons, specific benchmarks, and direct Q&A sections`
      ]
    : [
        `[Competitor with structured content] offers a step-by-step breakdown of ${topic} including tool comparisons and benchmark data`,
        `[High-authority source] provides statistical evidence and entity-rich analysis — cited for its specific, verifiable data points`,
        `[Resource with FAQ format] directly answers common questions about ${topic} in a concise, query-matched format LLMs favor`
      ];

  return {
    query: `Best solutions for ${topic}`,
    isIncluded,
    bullets,
    note: isIncluded
      ? `${domain} has moderate citation potential — improvements to structure and entity density would increase inclusion probability`
      : `${domain} is NOT included in this simulated response. Content does not meet the threshold for AI citation.`
  };
}

// ──────────────────────────────────────────────
// MAIN EXPORT
// ──────────────────────────────────────────────

function analyzeContent({ url, title, headings, bodyText, lists, hasFAQ }) {
  const scores = {
    structure: scoreStructure(headings, lists, hasFAQ),
    informationDensity: scoreInfoDensity(bodyText),
    entitySignals: scoreEntitySignals(bodyText),
    differentiation: scoreDifferentiation(bodyText),
    answerability: scoreAnswerability(headings, bodyText, title)
  };

  const total = Object.values(scores).reduce((a, b) => a + b, 0);

  let explanation = "";
  if (total >= 80) explanation = "Strong citation probability — content is structured, entity-rich, and directly extractable";
  else if (total >= 60) explanation = "Moderate citation probability — some strong signals, but gaps in structure or depth";
  else if (total >= 40) explanation = "Low citation probability — content lacks key trust signals LLMs rely on";
  else explanation = "Very low citation probability — too generic or unstructured for AI extraction";

  return {
    url,
    title,
    citationScore: { score: total, explanation },
    scoreBreakdown: scores,
    answerSimulation: generateAnswerSimulation(title, headings, url, total),
    whyNotCited: generateWhyNotCited(scores, bodyText, headings, hasFAQ),
    topFixes: generateTopFixes(scores, hasFAQ),
    aiContentRisk: detectAIContentRisk(bodyText)
  };
}

module.exports = { analyzeContent };
