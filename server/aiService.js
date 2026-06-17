/**
 * aiService.js — AI integrācijas loģika.
 * Šis modulis nodrošina AI funkcionalitāti, izmantojot Google Generative Language API.
 * Tas ļauj ģenerēt tekstu un saturu, pamatojoties uz lietotāja ievadi vai daļējiem teksta fragmentiem.
 */

const GOOGLE_GENERATE_CONTENT_API = "https://generativelanguage.googleapis.com/v1beta/models";

function isAiEnabled() {
  return String(process.env.AI_ENABLED || "false").toLowerCase() === "true";
}

function getAiConfig() {
  return {
    enabled: isAiEnabled(),
    provider: process.env.AI_PROVIDER || "google",
    model: process.env.AI_MODEL || "gemini-flash-latest",
    hasGoogleApiKey: Boolean(process.env.GOOGLE_AI_API_KEY)
  };
}

function assertGoogleConfig() {
  const config = getAiConfig();
  if (!config.enabled) throw new Error("AI is disabled. Set AI_ENABLED=true.");
  if (config.provider !== "google") throw new Error(`Unsupported AI_PROVIDER '${config.provider}'.`);
  if (!config.hasGoogleApiKey) throw new Error("GOOGLE_AI_API_KEY is not configured.");
  return config;
}

function extractGeminiText(data) {
  return (data?.candidates || [])
    .flatMap(candidate => candidate?.content?.parts || [])
    .map(part => part.text)
    .filter(Boolean)
    .join("\n")
    .trim();
}

async function generateWithGoogleContent(parts) {
  const config = assertGoogleConfig();
  const response = await fetch(`${GOOGLE_GENERATE_CONTENT_API}/${encodeURIComponent(config.model)}:generateContent`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-goog-api-key": process.env.GOOGLE_AI_API_KEY
    },
    body: JSON.stringify({
      contents: [
        {
          parts
        }
      ]
    })
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data?.error?.message || response.statusText || "Google AI request failed.";
    throw new Error(message);
  }

  return {
    provider: "google",
    model: config.model,
    text: extractGeminiText(data),
    raw: data
  };
}

async function generateWithGoogle(prompt) {
  return generateWithGoogleContent([{ text: String(prompt || "") }]);
}

async function generateAiText(prompt) {
  const config = getAiConfig();
  if (config.provider === "google") return generateWithGoogle(prompt);
  throw new Error(`Unsupported AI_PROVIDER '${config.provider}'.`);
}

async function generateAiContent(parts) {
  const config = getAiConfig();
  if (config.provider === "google") return generateWithGoogleContent(parts);
  throw new Error(`Unsupported AI_PROVIDER '${config.provider}'.`);
}

module.exports = {
  getAiConfig,
  generateAiText,
  generateAiContent
};
