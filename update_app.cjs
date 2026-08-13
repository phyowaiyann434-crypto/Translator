const fs = require('fs');

let content = fs.readFileSync('src/App.tsx', 'utf-8');

// 1. Add Camera import
content = content.replace(/import \{([^}]+)\} from 'lucide-react';/, (match, p1) => {
  return `import {${p1}, Camera} from 'lucide-react';`;
});

// 2. Add photo state variables
content = content.replace(
  "const [inputType, setInputType] = useState<'file' | 'link' | 'voice'>('file');",
  "const [inputType, setInputType] = useState<'file' | 'link' | 'voice' | 'photo'>('file');\n  const [imageFile, setImageFile] = useState<File | null>(null);\n  const [imageUrl, setImageUrl] = useState<string | null>(null);\n  const imageInputRef = useRef<HTMLInputElement>(null);"
);

// 3. Rename downloadSrt to downloadText
content = content.replace(
  "const downloadSrt = (srtString: string, filename: string) => {",
  "const downloadText = (srtString: string, filename: string) => {"
);
content = content.replace(/downloadSrt\(/g, "downloadText(");

// 4. Update download extensions dynamically
content = content.replace(
  /'original\.srt'/g,
  "inputType === 'photo' ? 'original.txt' : 'original.srt'"
);
content = content.replace(
  /'translated\.srt'/g,
  "inputType === 'photo' ? 'translated.txt' : 'translated.srt'"
);

// 5. Add image handlers
const imageHandlers = `
  const handleImageFile = (file: File) => {
    setImageFile(file);
    setOriginalTranscript('');
    setTranslatedTranscript('');
    setAudioUrl(null);
    setMediaTime(-1);
    const url = URL.createObjectURL(file);
    setImageUrl(url);
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleImageFile(file);
  };
`;
content = content.replace("const handleFile = (file: File) => {", imageHandlers + "\n  const handleFile = (file: File) => {");

// 6. Add 'photo' to source buttons and reset logic
content = content.replace(
  "(['file', 'link', 'voice'] as const).map(type => (",
  "(['file', 'link', 'voice', 'photo'] as const).map(type => ("
);
content = content.replace(
  "setVideoUrl(null); setVideoFile(null); setSrtFileContent(null); }}",
  "setVideoUrl(null); setVideoFile(null); setSrtFileContent(null); setImageUrl(null); setImageFile(null); }}"
);

// 7. Add Photo UI 
const photoUI = `
                  {inputType === 'photo' && (
                    <motion.div 
                      key="photo"
                      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                      className="w-full"
                    >
                      {!imageFile ? (
                        <div 
                          className="border-2 border-dashed border-white/10 bg-white/[0.01] hover:bg-white/[0.03] hover:border-white/20 transition-all rounded-[1.5rem] p-10 text-center cursor-pointer flex flex-col items-center gap-5 group"
                          onClick={() => imageInputRef.current?.click()}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={(e) => { e.preventDefault(); const file = e.dataTransfer.files?.[0]; if (file) handleImageFile(file); }}
                        >
                          <div className="w-16 h-16 bg-[#0f111a] border border-white/5 shadow-xl rounded-full flex items-center justify-center text-orange-400 group-hover:scale-110 group-hover:shadow-orange-500/20 transition-all duration-300">
                            <Camera className="w-7 h-7" />
                          </div>
                          <div>
                            <p className="font-semibold text-white/90 text-sm">Upload Photo Document</p>
                            <p className="text-xs text-slate-500 mt-1.5">Take a photo or upload JPG, PNG, WEBP</p>
                          </div>
                        </div>
                      ) : (
                        <div className="relative rounded-[1.5rem] overflow-hidden bg-black/50 group ring-1 ring-white/10 shadow-2xl flex flex-col items-center justify-center h-full min-h-[200px] p-2">
                          <img src={imageUrl!} alt="Document" className="w-full h-auto max-h-[350px] object-contain rounded-xl" />
                          <button 
                            onClick={() => { setImageFile(null); setImageUrl(null); }}
                            className="absolute top-4 right-4 bg-black/60 backdrop-blur-md border border-white/10 text-white text-xs font-semibold px-4 py-2 rounded-full opacity-0 group-hover:opacity-100 transition-all hover:bg-black/80 shadow-lg z-10"
                          >
                            Change
                          </button>
                        </div>
                      )}
                    </motion.div>
                  )}
`;
content = content.replace(
  '<input type="file" ref={fileInputRef}',
  photoUI + '\n              <input type="file" ref={imageInputRef} onChange={handleImageSelect} accept="image/*" capture="environment" className="hidden" />\n              <input type="file" ref={fileInputRef}'
);

// 8. Validation in translateVideo
content = content.replace(
  "if (inputType === 'voice' && !recordedAudioBlob) return;",
  "if (inputType === 'voice' && !recordedAudioBlob) return;\n    if (inputType === 'photo' && !imageFile) return;"
);

// 9. Fetch API call for photo
const fetchPhoto = `
      } else if (inputType === 'photo' && imageFile) {
        const formData = new FormData();
        formData.append('image', imageFile);
        formData.append('targetLanguage', LANGUAGES.find(l => l.code === targetLanguage)?.name || 'English');

        res = await fetch('/api/translate-image', {
          method: 'POST',
          body: formData,
        });
`;
content = content.replace("} else if (inputType === 'file' && videoFile) {", fetchPhoto + "      } else if (inputType === 'file' && videoFile) {");

// 10. Fix state assignment
content = content.replace(
  "setOriginalTranscript(data.originalSrt || 'No speech detected.');",
  "setOriginalTranscript(data.originalSrt || data.originalText || 'No text detected.');"
);
content = content.replace(
  "setTranslatedTranscript(data.translatedSrt || 'No speech detected.');",
  "setTranslatedTranscript(data.translatedSrt || data.translatedText || 'No text detected.');"
);

// Also disable translate button when translating or missing file
content = content.replace(
  "disabled={(inputType === 'file' ? !videoFile : inputType === 'link' ? !videoUrlInput : !recordedAudioBlob) || isTranslating}",
  "disabled={(inputType === 'file' ? !videoFile : inputType === 'link' ? !videoUrlInput : inputType === 'photo' ? !imageFile : !recordedAudioBlob) || isTranslating}"
);

fs.writeFileSync('src/App.tsx', content);
console.log('App.tsx patched');
