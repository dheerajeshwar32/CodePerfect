import { GoogleGenerativeAI } from '@google/generative-ai';

function parseJsonResponse(rawText) {
  const trimmed = String(rawText || '').trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (fenced) {
      return JSON.parse(fenced[1]);
    }
    throw new Error('Failed to parse JSON: ' + trimmed.slice(0, 200));
  }
}

async function generateRoadmapJson(genAI, prompt) {
  const models = ['gemini-flash-lite-latest', 'gemini-2.5-flash-lite'];
  let lastError = null;

  for (const modelName of models) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: { responseMimeType: 'application/json' },
      });
      const result = await model.generateContent(prompt);
      return parseJsonResponse(result?.response?.text?.());
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError || new Error('Gemini roadmap models failed');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { skill, jobTitle, language } = req.body || {};
  if (!skill || !jobTitle || !language) {
    return res.status(400).json({ error: 'Missing required fields: skill, jobTitle, language' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Server missing Gemini API Key' });
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const prompt = `You are an expert career coach. A user wants to land a ${jobTitle} job but is missing the skill: ${skill}. Provide a highly concise, 3-step actionable roadmap to learn this skill. Output strictly in ${language} language, formatted as JSON matching this schema: { "steps": [{ "title": "string", "description": "string", "duration": "string" }] }`;

    const jsonResponse = await generateRoadmapJson(genAI, prompt);
    return res.status(200).json(jsonResponse);
  } catch (error) {
    console.error('Roadmap generation failed completely:', error);
    return res.status(500).json({
      error: 'Failed to connect to AI Coach. Details: ' + (error?.message || String(error)),
    });
  }
}
