import express from 'express';
import path from 'path';
import multer from 'multer';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import fs from 'fs';
import * as dotenv from 'dotenv';
import youtubedl from 'youtube-dl-exec';
import { v4 as uuidv4 } from 'uuid';
import { exec } from 'child_process';
import util from 'util';

const execPromise = util.promisify(exec);

dotenv.config();

const app = express();
const PORT = 3000;

// Setup Gemini
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' }
  }
});

const upload = multer({ dest: 'uploads/', limits: { fileSize: 2000 * 1024 * 1024 } });

app.use(express.json({ limit: "500mb" }));
app.use(express.urlencoded({ limit: "500mb", extended: true }));

// Ensure uploads dir exists
if (!fs.existsSync('uploads')) {
  fs.mkdirSync('uploads');
}

app.post('/api/translate', upload.single('video'), async (req, res) => {
  try {
    const { targetLanguage } = req.body;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ error: 'No video file provided' });
    }

    if (!targetLanguage) {
      return res.status(400).json({ error: 'No target language provided' });
    }

    console.log('Uploading file to Gemini...', file.path);

    const uploadResult = await ai.files.upload({
      file: file.path,
      config: {
        mimeType: file.mimetype,
      },
    });
    
    console.log('File uploaded:', uploadResult.name);

    // Wait slightly to ensure Gemini has processed the file
    await new Promise((resolve) => setTimeout(resolve, 5000));

    // Prompt Gemini
    const prompt = `Please watch this video and listen to the audio carefully. Accurately detect the original spoken language, transcribe the spoken words word-for-word, and then translate them to ${targetLanguage}. Return a JSON object with 'originalSrt' and 'translatedSrt' properties containing the transcripts in valid SubRip (.srt) format with accurate timestamps (e.g. 00:00:01,000 --> 00:00:04,000). If there is no speech, return empty strings. If the audio is very short, just output a single SRT block starting at 00:00:00,000.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: [
        {
          fileData: {
            fileUri: uploadResult.uri,
            mimeType: uploadResult.mimeType,
          }
        },
        prompt
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            originalSrt: {
              type: Type.STRING,
              description: 'The original spoken words in the video, in valid SRT format with timestamps.'
            },
            translatedSrt: {
              type: Type.STRING,
              description: `The translation in ${targetLanguage}, in valid SRT format with timestamps.`
            }
          },
          required: ['originalSrt', 'translatedSrt']
        }
      }
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error('No text returned from Gemini');
    }
    const resultJson = JSON.parse(resultText);

    // Clean up local file
    try {
      fs.unlinkSync(file.path);
    } catch (e) {
      console.error('Failed to delete temp file', e);
    }

    // Attempt to delete remote file
    try {
      await ai.files.delete({ name: uploadResult.name });
    } catch (e) {
      console.error('Failed to delete Gemini file', e);
    }

    res.json(resultJson);
  } catch (error: any) {
    console.error('Error during translation:', error);
    if (error.status === 429 || (error.message && error.message.includes('429')) || (error.message && error.message.includes('Quota'))) {
      res.status(429).json({ error: 'အသုံးပြုသူ အရမ်းများနေလို့ ယာယီကန့်သတ်ချက်ပြည့်သွားပါပြီ။ ၁ မိနစ်လောက်စောင့်ပြီးမှ ထပ်စမ်းကြည့်ပေးပါ။ (API Rate Limit Exceeded)' });
    } else {
      res.status(500).json({ error: error.message || 'Failed to process video' });
    }
  }
});

app.post('/api/transcribe-audio', upload.single('audio'), async (req, res) => {
  try {
    const { targetLanguage } = req.body;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ error: 'No audio file provided' });
    }

    if (!targetLanguage) {
      return res.status(400).json({ error: 'No target language provided' });
    }

    console.log('Uploading audio to Gemini...', file.path);

    
    const mimeType = file.mimetype === 'application/octet-stream' 
      ? (file.originalname.endsWith('.m4a') || file.originalname.endsWith('.mp4') ? 'audio/mp4' : 'audio/webm')
      : (file.mimetype || 'audio/webm');

    const uploadResult = await ai.files.upload({
      file: file.path,
      config: {
        mimeType: mimeType,
      },
    });
    
    console.log('Audio uploaded:', uploadResult.name);

    // Wait slightly to ensure Gemini has processed the file
    await new Promise((resolve) => setTimeout(resolve, 3000));

    // Prompt Gemini
    const prompt = `This is a direct voice recording. Listen very carefully to the spoken audio. Accurately detect the original spoken language and transcribe the speech word-for-word. Then translate the transcription into ${targetLanguage}. Return a JSON object with 'originalSrt' and 'translatedSrt' properties containing the transcripts in valid SubRip (.srt) format with accurate timestamps (e.g. 00:00:00,000 --> 00:00:05,000). If there is no speech, return empty strings. If the audio is very short, just output a single SRT block starting at 00:00:00,000.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: [
        {
          fileData: {
            fileUri: uploadResult.uri,
            mimeType: uploadResult.mimeType || 'audio/webm',
          }
        },
        prompt
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            originalSrt: {
              type: Type.STRING,
              description: 'The original spoken words in the audio, in valid SRT format with timestamps.'
            },
            translatedSrt: {
              type: Type.STRING,
              description: `The translation in ${targetLanguage}, in valid SRT format with timestamps.`
            }
          },
          required: ['originalSrt', 'translatedSrt']
        }
      }
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error('No text returned from Gemini');
    }
    const resultJson = JSON.parse(resultText);

    // Clean up local file
    try {
      fs.unlinkSync(file.path);
    } catch (e) {
      console.error('Failed to delete temp file', e);
    }

    // Attempt to delete remote file
    try {
      await ai.files.delete({ name: uploadResult.name });
    } catch (e) {
      console.error('Failed to delete Gemini file', e);
    }

    res.json(resultJson);
  } catch (error: any) {
    console.error('Error during audio transcription:', error);
    if (error.status === 429 || (error.message && error.message.includes('429')) || (error.message && error.message.includes('Quota'))) {
      res.status(429).json({ error: 'အသုံးပြုသူ အရမ်းများနေလို့ ယာယီကန့်သတ်ချက်ပြည့်သွားပါပြီ။ ၁ မိနစ်လောက်စောင့်ပြီးမှ ထပ်စမ်းကြည့်ပေးပါ။ (API Rate Limit Exceeded)' });
    } else {
      res.status(500).json({ error: error.message || 'Failed to process audio' });
    }
  }
});


app.post('/api/translate-srt', async (req, res) => {
  try {
    const { srtText, targetLanguage } = req.body;
    if (!srtText || !targetLanguage) {
      return res.status(400).json({ error: 'SRT text and target language are required' });
    }

    const prompt = `Translate the following SRT file to ${targetLanguage}. Maintain the exact SRT formatting, timestamps, and sequence numbers. ONLY output the valid translated SRT text, without any additional explanations.\n\n${srtText}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
    });

    const resultText = response.text || '';
    
    // Some cleanup in case it wraps it in markdown code blocks
    let cleanSrt = resultText;
    if (cleanSrt.startsWith('```')) {
      cleanSrt = cleanSrt.replace(/^```(srt|text)?\n/, '').replace(/\n```$/, '');
    }

    res.json({ originalSrt: srtText, translatedSrt: cleanSrt });
  } catch (error) {
    console.error('Error translating SRT:', error);
    if (error.status === 429 || (error.message && error.message.includes('429')) || (error.message && error.message.includes('Quota'))) {
      res.status(429).json({ error: 'အသုံးပြုသူ အရမ်းများနေလို့ ယာယီကန့်သတ်ချက်ပြည့်သွားပါပြီ။ ၁ မိနစ်လောက်စောင့်ပြီးမှ ထပ်စမ်းကြည့်ပေးပါ။ (API Rate Limit Exceeded)' });
    } else {
      res.status(500).json({ error: error.message || 'Failed to translate SRT' });
    }
  }
});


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

    const prompt = `Extract all text from this document image. Act as an intelligent document scanner: even if the photo is taken at an angle, has shadows, or background clutter, please carefully analyze it and extract the text accurately. Translate the extracted text into ${targetLanguage}. Return a JSON object with exactly two properties: 'originalText' (the extracted text in its original language) and 'translatedText' (the translation). Do not include markdown formatting.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: [
        { fileData: { fileUri: uploadResult.uri, mimeType: uploadResult.mimeType } },
        prompt
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            originalText: { type: Type.STRING },
            translatedText: { type: Type.STRING }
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
    if (error.status === 429 || (error.message && error.message.includes('429')) || (error.message && error.message.includes('Quota'))) {
      res.status(429).json({ error: 'အသုံးပြုသူ အရမ်းများနေလို့ ယာယီကန့်သတ်ချက်ပြည့်သွားပါပြီ။ ၁ မိနစ်လောက်စောင့်ပြီးမှ ထပ်စမ်းကြည့်ပေးပါ။ (API Rate Limit Exceeded)' });
    } else {
      res.status(500).json({ error: error.message || 'Failed to process image' });
    }
  }
});

app.post('/api/translate-url', async (req, res) => {
  try {
    const { url, targetLanguage } = req.body;
    if (!url || !targetLanguage) {
      return res.status(400).json({ error: 'URL and target language are required' });
    }
    
    console.log('Downloading video from URL...', url);
    const filename = `uploads/${uuidv4()}.mp4`;

    let downloaded = false;
    if (url.includes('tiktok.com')) {
      try {
        console.log('Detected TikTok URL, using TikWM API...');
        const tikRes = await fetch(`https://www.tikwm.com/api/?url=${url}`);
        const tikData = await tikRes.json();
        if (tikData?.data?.play) {
           const downloadUrl = tikData.data.play;
           await execPromise(`curl -sL "${downloadUrl}" -o "${filename}"`);
           downloaded = true;
        } else {
           throw new Error('TikWM API did not return a valid play URL');
        }
      } catch (tikErr) {
        console.warn('TikWM API failed, falling back to yt-dlp...', tikErr);
      }
    }
    
    if (!downloaded) {
      await execPromise(`yt-dlp -o "${filename}" -f "best" --no-warnings "${url}"`);
    }

    console.log('Video downloaded to', filename);

    // Now upload to Gemini
    const uploadResult = await ai.files.upload({
      file: filename,
      config: {
        mimeType: 'video/mp4',
      },
    });

    console.log('File uploaded:', uploadResult.name);

    await new Promise((resolve) => setTimeout(resolve, 5000));

    // Prompt Gemini
    const prompt = `Please watch this video and listen to the audio carefully. Accurately detect the original spoken language, transcribe the spoken words word-for-word, and then translate them to ${targetLanguage}. Return a JSON object with 'originalSrt' and 'translatedSrt' properties containing the transcripts in valid SubRip (.srt) format with accurate timestamps (e.g. 00:00:01,000 --> 00:00:04,000). If there is no speech, return empty strings. If the audio is very short, just output a single SRT block starting at 00:00:00,000.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: [
        {
          fileData: {
            fileUri: uploadResult.uri,
            mimeType: uploadResult.mimeType,
          }
        },
        prompt
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            originalSrt: {
              type: Type.STRING,
              description: 'The original spoken words in the video, in valid SRT format with timestamps.'
            },
            translatedSrt: {
              type: Type.STRING,
              description: `The translation in ${targetLanguage}, in valid SRT format with timestamps.`
            }
          },
          required: ['originalSrt', 'translatedSrt']
        }
      }
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error('No text returned from Gemini');
    }
    const resultJson = JSON.parse(resultText);

    // Clean up local file
    try {
      fs.unlinkSync(filename);
    } catch (e) {
      console.error('Failed to delete temp file', e);
    }

    // Attempt to delete remote file
    try {
      await ai.files.delete({ name: uploadResult.name });
    } catch (e) {
      console.error('Failed to delete Gemini file', e);
    }

    res.json(resultJson);

  } catch (error: any) {
    console.error('Error during URL translation:', error);
    if (error.status === 429 || (error.message && error.message.includes('429')) || (error.message && error.message.includes('Quota'))) {
      res.status(429).json({ error: 'အသုံးပြုသူ အရမ်းများနေလို့ ယာယီကန့်သတ်ချက်ပြည့်သွားပါပြီ။ ၁ မိနစ်လောက်စောင့်ပြီးမှ ထပ်စမ်းကြည့်ပေးပါ။ (API Rate Limit Exceeded)' });
    } else {
      res.status(500).json({ error: error.message || 'Failed to process video URL' });
    }
  }
});

app.post('/api/tts', async (req, res) => {
  try {
    const { text, language, pitch, voiceName } = req.body;
    
    if (!text) {
      return res.status(400).json({ error: 'No text provided' });
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-3.1-flash-tts-preview',
      input: text,
      response_modalities: ['audio'],
      generation_config: {
        speech_config: [{
          language: language || "en-us",
          voice: voiceName || "Aoede" // 'Puck', 'Charon', 'Kore', 'Fenrir', 'Aoede'
        }]
      }
    });

    let base64Audio;
    for (const step of interaction.steps) {
      if (step.type === 'model_output') {
        const audioContent = step.content?.find(c => c.type === 'audio');
        if (audioContent && audioContent.data) {
          base64Audio = audioContent.data;
        }
      }
    }
    
    if (!base64Audio) {
      throw new Error('Failed to generate audio');
    }

    const tmpIn = `uploads/in_${uuidv4()}.pcm`;
    const tmpOut = `uploads/out_${uuidv4()}.wav`;
    
    fs.writeFileSync(tmpIn, Buffer.from(base64Audio, 'base64'));
    
    try {
      let filter = "";
      if (pitch && pitch !== 'normal') {
        const pitchRatio = pitch === 'lower' ? 0.8 : 1.25;
        filter = `-filter:a "rubberband=pitch=${pitchRatio}"`;
      }
      
      await execPromise(`ffmpeg -y -f s16le -ar 24000 -ac 1 -i ${tmpIn} ${filter} ${tmpOut}`);
      base64Audio = fs.readFileSync(tmpOut).toString('base64');
    } catch (err) {
      console.error('Error processing audio format:', err);
      throw new Error('Failed to process audio format');
    } finally {
      try { fs.unlinkSync(tmpIn); } catch (e) {}
      try { fs.unlinkSync(tmpOut); } catch (e) {}
    }

    res.json({ audioData: base64Audio });
  } catch (error: any) {
    console.error('Error during TTS:', error);
    if (error.status === 429 || (error.message && error.message.includes('429')) || (error.message && error.message.includes('Quota'))) {
      res.status(429).json({ error: 'အသုံးပြုသူ အရမ်းများနေလို့ ယာယီကန့်သတ်ချက်ပြည့်သွားပါပြီ။ ၁ မိနစ်လောက်စောင့်ပြီးမှ ထပ်စမ်းကြည့်ပေးပါ။ (API Rate Limit Exceeded)' });
    } else {
      res.status(500).json({ error: error.message || 'Failed to generate audio' });
    }
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
