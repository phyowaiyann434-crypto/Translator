const { GoogleGenAI, Type } = require('@google/genai');
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
async function run() {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents: ['Output JSON with hello and world'],
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            hello: { type: Type.STRING },
            world: { type: Type.STRING }
          }
        }
      }
    });
    console.log("Schema Response:", response.text);
  } catch (e) {
    console.error("Schema Error:", e);
  }
}
run();
