const { GoogleGenAI } = require('@google/genai');
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
async function run() {
  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-3.1-flash-tts-preview',
      input: 'Hello',
      response_modalities: ['audio'],
      generation_config: {
        speech_config: [{
          language: "en-us",
          voice: "Aoede"
        }]
      }
    });
    console.log("Success");
  } catch(e) {
    console.error("Error:", e);
  }
}
run();
