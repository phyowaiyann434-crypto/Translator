const { GoogleGenAI, Type } = require('@google/genai');
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
async function run() {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-tts-preview',
      contents: ['Hello'],
    });
    console.log("TTS Response:", response.text);
  } catch (e) {
    console.error("TTS Error:", e);
  }
}
run();
