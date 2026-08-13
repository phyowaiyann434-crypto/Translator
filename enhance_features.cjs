const fs = require('fs');

// 1. Update App.tsx for better audio constraints
let appContent = fs.readFileSync('src/App.tsx', 'utf-8');
appContent = appContent.replace(
  /audio: \{\s*echoCancellation: true,\s*noiseSuppression: true,\s*autoGainControl: true,?\s*\}/,
  `audio: {
          echoCancellation: { ideal: true },
          noiseSuppression: { ideal: true },
          autoGainControl: { ideal: true },
          channelCount: 1, // Mono channel is better for voice clarity
          sampleRate: 48000 // High quality sample rate
        }`
);
fs.writeFileSync('src/App.tsx', appContent);
console.log('App.tsx patched for audio noise suppression.');

// 2. Update server.ts for document auto-adjustment prompt
let serverContent = fs.readFileSync('server.ts', 'utf-8');
serverContent = serverContent.replace(
  /Extract all text from this document image\./,
  "Extract all text from this document image. Act as an intelligent document scanner: even if the photo is taken at an angle, has shadows, or background clutter, please carefully analyze it and extract the text accurately."
);
fs.writeFileSync('server.ts', serverContent);
console.log('server.ts patched for document AI logic.');
