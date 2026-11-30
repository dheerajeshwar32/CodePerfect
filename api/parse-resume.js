import { GoogleGenerativeAI } from '@google/generative-ai';

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '4mb',
    },
  },
};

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

async function generateResumeJson(genAI, prompt) {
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

  throw lastError || new Error('Gemini resume parser models failed');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { resumeText } = req.body || {};
  if (!resumeText) {
    return res.status(400).json({ error: 'No resume text provided' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Server missing Gemini API Key' });
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const prompt = `You are an expert ATS (Applicant Tracking System) parser. Extract the user's top technical skills, soft skills, years of experience, and a brief 2-sentence professional summary from the following resume text. Output strictly in JSON format matching this schema: 
    { 
      "skills": ["string"], 
      "experienceYears": number,
      "summary": "string" 
    }
    
    Resume Text:
    """
    ${String(resumeText).substring(0, 5000)}
    """`;

    const jsonResponse = await generateResumeJson(genAI, prompt);
    return res.status(200).json(jsonResponse);
  } catch (error) {
    console.error('Resume parsing failed:', error);
    return res.status(500).json({
      error: 'Failed to connect to AI Parser. Details: ' + (error?.message || String(error)),
    });
  }
}
