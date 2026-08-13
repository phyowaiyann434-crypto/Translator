const fs = require('fs');
let content = fs.readFileSync('server.ts', 'utf-8');

const imageEndpoint = `
app.post('/api/translate-image', upload.single('image'), async (req, res) => {
  try {
    const { targetLanguage } = req.body;
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: 'No image uploaded' });
    }

    const uploadResult = await ai.files.upload({
      file: file.path,
      config: { mimeType: file.mimetype },
    });

    await new Promise((resolve) => setTimeout(resolve, 2000));

    const prompt = \`Extract all text from this document image. Translate the extracted text into \${targetLanguage}. Return a JSON object with exactly two properties: 'originalText' (the extracted text in its original language) and 'translatedText' (the translation). Do not include markdown formatting.\`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: [
        { fileData: { fileUri: uploadResult.uri, mimeType: uploadResult.mimeType } },
        prompt
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: { type: 'OBJECT' },
          properties: {
            originalText: { type: { type: 'STRING' } },
            translatedText: { type: { type: 'STRING' } }
          },
          required: ['originalText', 'translatedText']
        }
      }
    });

    const resultText = response.text;
    if (!resultText) throw new Error('No text returned from Gemini');
    const resultJson = JSON.parse(resultText);

    try { fs.unlinkSync(file.path); } catch (e) {}
    try { await ai.files.delete({ name: uploadResult.name }); } catch (e) {}

    res.json(resultJson);
  } catch (error) {
    console.error('Error during image translation:', error);
    res.status(500).json({ error: error.message || 'Failed to process image' });
  }
});
`;

if (!content.includes('/api/translate-image')) {
  // We'll replace the Type object since it is imported as Type from '@google/genai'
  const finalEndpoint = imageEndpoint.replace(/type: \{ type: 'OBJECT' \}/g, "type: Type.OBJECT").replace(/type: \{ type: 'STRING' \}/g, "type: Type.STRING");
  content = content.replace("app.post('/api/translate-url'", finalEndpoint + "\napp.post('/api/translate-url'");
  fs.writeFileSync('server.ts', content);
  console.log('server.ts patched');
}
