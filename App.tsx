/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { UploadCloud, Languages, Play, Loader2, Volume2, Video, Link as LinkIcon, Download, Mic, Square, Check, X, FileText , Camera} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface SrtCue {
  id: string;
  time: string;
  text: string;
}

function parseSrt(srtString: string): SrtCue[] {
  if (!srtString || srtString === 'No speech detected.') return [];
  const blocks = srtString.trim().split(/\n\s*\n/);
  return blocks.map(block => {
    const lines = block.split('\n').map(l => l.trim());
    const timeIndex = lines.findIndex(l => l.includes('-->'));
    if (timeIndex === -1) {
       return { id: '', time: '', text: block };
    }
    const id = timeIndex > 0 ? lines[0] : '';
    const time = lines[timeIndex];
    const text = lines.slice(timeIndex + 1).join('\n');
    return { id, time, text };
  }).filter(cue => cue.time && cue.text);
}


function timeToSeconds(timeString: string) {
  if (!timeString) return 0;
  const cleanStr = timeString.trim().replace(',', '.');
  const [time, ms] = cleanStr.split('.');
  const parts = time.split(':');
  let seconds = 0;
  if (parts.length === 3) {
    seconds = parseInt(parts[0] || '0', 10) * 3600 + parseInt(parts[1] || '0', 10) * 60 + parseInt(parts[2] || '0', 10);
  } else if (parts.length === 2) {
    seconds = parseInt(parts[0] || '0', 10) * 60 + parseInt(parts[1] || '0', 10);
  }
  return seconds + (ms ? parseInt(ms.padEnd(3, '0').slice(0,3), 10) / 1000 : 0);
}

function BilingualSrtViewer({ originalSrt, translatedSrt, currentTime = -1 }: { originalSrt: string, translatedSrt?: string, currentTime?: number }) {
  const origCues = React.useMemo(() => parseSrt(originalSrt), [originalSrt]);
  const transCues = React.useMemo(() => translatedSrt ? parseSrt(translatedSrt) : [], [translatedSrt]);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeCueIndex, setActiveCueIndex] = useState<number>(-1);

  useEffect(() => {
    if (currentTime < 0 || origCues.length === 0) return;
    
    let foundIndex = -1;
    for (let i = 0; i < origCues.length; i++) {
      const cue = origCues[i];
      const parts = cue.time.split(/\s*-->\s*/);
      const start = timeToSeconds(parts[0]);
      
      let nextStart = Infinity;
      if (i + 1 < origCues.length) {
         nextStart = timeToSeconds(origCues[i + 1].time.split(/\s*-->\s*/)[0]);
      }
      
      if (currentTime >= start && currentTime < nextStart) {
        foundIndex = i;
        break;
      }
    }
    
    if (foundIndex !== -1 && foundIndex !== activeCueIndex) {
      setActiveCueIndex(foundIndex);
      // Wait for React to apply the active class, then scroll
      setTimeout(() => {
        const activeElement = document.getElementById(`cue-bilingual-${foundIndex}`);
        if (activeElement && containerRef.current) {
          activeElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 50);
    } else if (foundIndex === -1 && activeCueIndex !== -1) {
       setActiveCueIndex(-1);
    }
  }, [currentTime, origCues, activeCueIndex]);

  if (origCues.length === 0) {
    return (
      <div className="max-h-[500px] overflow-y-auto pr-3 custom-scrollbar flex flex-col gap-6">
        <div>
          <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Original</h4>
          <pre className="font-sans text-[15px] leading-relaxed whitespace-pre-wrap text-white/90 font-medium">{originalSrt}</pre>
        </div>
        {translatedSrt && (
          <div>
            <h4 className="text-[10px] font-bold text-orange-400 uppercase tracking-widest mb-2">Translation</h4>
            <pre className="font-sans text-[15px] leading-relaxed whitespace-pre-wrap text-orange-400 font-medium">{translatedSrt}</pre>
          </div>
        )}
      </div>
    );
  }

  const combinedCues = origCues.map((origCue, idx) => ({
    time: origCue.time,
    origText: origCue.text,
    transText: transCues[idx] ? transCues[idx].text : null
  }));

  return (
    <div ref={containerRef} className="max-h-[500px] overflow-y-auto pr-3 custom-scrollbar flex flex-col gap-3 relative pb-10">
      {/* <div className="text-white text-xs">Debug: mediaTime {currentTime.toFixed(2)}, active {activeCueIndex}, cues: {combinedCues.length}</div> */}
      {combinedCues.map((cue, index) => {
        const isActive = index === activeCueIndex;
        return (
          <div 
            key={index}
            id={`cue-bilingual-${index}`}
            className={`transition-all duration-300 rounded-2xl p-4 border ${isActive ? 'bg-white/[0.04] border-white/10 shadow-sm' : 'bg-transparent border-transparent hover:bg-white/[0.02]'}`}
          >
            <div className="text-[14px] leading-relaxed whitespace-pre-wrap mb-2 text-slate-400/80 font-medium">
              {cue.origText}
            </div>
            {cue.transText && (
              <div className={`transition-all duration-300 text-[16px] leading-relaxed whitespace-pre-wrap inline-block rounded-lg ${isActive ? 'text-orange-400 font-bold bg-orange-500/10 px-3 py-1.5 -ml-3' : 'text-slate-300'}`}>
                {cue.transText}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

const LANGUAGES = [
  { code: 'en', name: 'English' }, { code: 'es', name: 'Spanish' }, { code: 'fr', name: 'French' },
  { code: 'de', name: 'German' }, { code: 'it', name: 'Italian' }, { code: 'pt', name: 'Portuguese' },
  { code: 'zh', name: 'Chinese' }, { code: 'ja', name: 'Japanese' }, { code: 'ko', name: 'Korean' },
  { code: 'ar', name: 'Arabic' }, { code: 'ru', name: 'Russian' }, { code: 'hi', name: 'Hindi' },
  { code: 'my', name: 'Burmese (မြန်မာ)' }, { code: 'th', name: 'Thai' }, { code: 'vi', name: 'Vietnamese' }
];

export default function App() {
  const [mediaTime, setMediaTime] = useState(-1);
  const [inputType, setInputType] = useState<'file' | 'link' | 'voice' | 'photo'>('file');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [videoUrlInput, setVideoUrlInput] = useState('');
  
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [recordedAudioBlob, setRecordedAudioBlob] = useState<Blob | null>(null);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const downloadText = (srtString: string, filename: string) => {
    const blob = new Blob([srtString], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadAudio = () => {
    if (!audioUrl) return;
    const a = document.createElement('a');
    a.href = audioUrl;
    a.download = `voiceover_${targetLanguage}.wav`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [srtFileContent, setSrtFileContent] = useState<string | null>(null);
  
  const [targetLanguage, setTargetLanguage] = useState<string>('en');
  const [pitch, setPitch] = useState<string>('normal');
  const [voiceName, setVoiceName] = useState<string>('Aoede');
  
  const [isTranslating, setIsTranslating] = useState(false);
  const [originalTranscript, setOriginalTranscript] = useState('');
  const [translatedTranscript, setTranslatedTranscript] = useState('');
  
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [volume, setVolume] = useState(1);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume, audioUrl]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, []);

  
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

  const handleFile = (file: File) => {
    setVideoFile(file);
    setOriginalTranscript('');
    setTranslatedTranscript('');
    setAudioUrl(null);
    setMediaTime(-1);

    if (file.name.endsWith('.srt') || file.type === 'application/x-subrip' || file.type === 'text/plain') {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        setSrtFileContent(text);
        setOriginalTranscript(text);
      };
      reader.readAsText(file);
      setVideoUrl(null);
    } else {
      setSrtFileContent(null);
      const url = URL.createObjectURL(file);
      setVideoUrl(url);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: { ideal: true },
          noiseSuppression: { ideal: true },
          autoGainControl: { ideal: true },
          channelCount: 1, // Mono channel is better for voice clarity
          sampleRate: 48000 // High quality sample rate
        } 
      });
      
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];
      
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const analyser = audioCtx.createAnalyser();
      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);
      analyser.fftSize = 256;
      
      audioContextRef.current = audioCtx;
      analyserRef.current = analyser;
      
      const drawWaveform = () => {
        // ALWAYS schedule the next frame first so it keeps looping even if canvas is momentarily null
        animationFrameRef.current = requestAnimationFrame(drawWaveform);
        
        if (!analyserRef.current || !canvasRef.current) return;
        const canvas = canvasRef.current;
        const canvasCtx = canvas.getContext('2d');
        if (!canvasCtx) return;

        const bufferLength = analyserRef.current.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        analyserRef.current.getByteFrequencyData(dataArray);

        canvasCtx.clearRect(0, 0, canvas.width, canvas.height);

        // Draw center line
        canvasCtx.beginPath();
        canvasCtx.moveTo(0, canvas.height / 2);
        canvasCtx.lineTo(canvas.width, canvas.height / 2);
        canvasCtx.strokeStyle = 'rgba(255,255,255,0.1)';
        canvasCtx.lineWidth = 1;
        canvasCtx.stroke();

        const barWidth = (canvas.width / bufferLength) * 2;
        let x = 0;

        for (let i = 0; i < bufferLength; i++) {
          const rawHeight = dataArray[i];
          const normalized = rawHeight / 255;
          const barHeight = normalized * (canvas.height * 0.8);

          // Color gradient matching the Siri-style waveform
          const gradient = canvasCtx.createLinearGradient(0, 0, canvas.width, 0);
          gradient.addColorStop(0, 'rgba(59, 130, 246, 0.8)');   // Blue
          gradient.addColorStop(0.33, 'rgba(16, 185, 129, 0.8)'); // Emerald
          gradient.addColorStop(0.66, 'rgba(245, 158, 11, 0.8)'); // Amber
          gradient.addColorStop(1, 'rgba(239, 68, 68, 0.8)');     // Red

          canvasCtx.fillStyle = gradient;
          
          // Draw symmetric bars from center
          const y = (canvas.height / 2) - (barHeight / 2);
          
          // Smooth rounded bars
          canvasCtx.beginPath();
          canvasCtx.roundRect(x, y, barWidth - 1, barHeight, 2);
          canvasCtx.fill();

          x += barWidth;
        }
      };
      
      drawWaveform();

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setRecordedAudioBlob(audioBlob);
        const url = URL.createObjectURL(audioBlob);
        setRecordedAudioUrl(url);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      
      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);

      setOriginalTranscript('');
      setTranslatedTranscript('');
      setAudioUrl(null);
    setMediaTime(-1);
    } catch (err) {
      console.error('Error:', err);
      alert('Could not access microphone.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      
      if (timerRef.current) clearInterval(timerRef.current);
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      if (audioContextRef.current) audioContextRef.current.close().catch(console.error);
    }
  };

  const translateVideo = async () => {
    if (inputType === 'file' && !videoFile) return;
    if (inputType === 'link' && !videoUrlInput) return;
    if (inputType === 'voice' && !recordedAudioBlob) return;
    if (inputType === 'photo' && !imageFile) return;

    setIsTranslating(true);
    if (!srtFileContent) {
      setOriginalTranscript('');
    }
    setTranslatedTranscript('');
    setAudioUrl(null);
    setMediaTime(-1);

    try {
      let res;
      if (inputType === 'voice' && recordedAudioBlob) {
        const formData = new FormData();
        formData.append('audio', recordedAudioBlob, 'recording.webm');
        formData.append('targetLanguage', LANGUAGES.find(l => l.code === targetLanguage)?.name || 'English');

        res = await fetch('/api/transcribe-audio', {
          method: 'POST',
          body: formData,
        });
      
      } else if (inputType === 'photo' && imageFile) {
        const formData = new FormData();
        formData.append('image', imageFile);
        formData.append('targetLanguage', LANGUAGES.find(l => l.code === targetLanguage)?.name || 'English');

        res = await fetch('/api/translate-image', {
          method: 'POST',
          body: formData,
        });
      } else if (inputType === 'file' && videoFile) {
        if (srtFileContent) {
          // Direct SRT translation
          res = await fetch('/api/translate-srt', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              srtText: srtFileContent,
              targetLanguage: LANGUAGES.find(l => l.code === targetLanguage)?.name || 'English'
            }),
          });
        } else {
          // Video/Audio upload
          const formData = new FormData();
          formData.append('video', videoFile);
          formData.append('targetLanguage', LANGUAGES.find(l => l.code === targetLanguage)?.name || 'English');

          res = await fetch('/api/translate', {
            method: 'POST',
            body: formData,
          });
        }
      } else {
        res = await fetch('/api/translate-url', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            url: videoUrlInput,
            targetLanguage: LANGUAGES.find(l => l.code === targetLanguage)?.name || 'English'
          }),
        });
      }

      if (!res.ok) throw new Error('Translation failed');
      const data = await res.json();
      setOriginalTranscript(data.originalSrt || data.originalText || 'No text detected.');
      setTranslatedTranscript(data.translatedSrt || data.translatedText || 'No text detected.');
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsTranslating(false);
    }
  };

  const generateAudio = async () => {
    if (!translatedTranscript || translatedTranscript === 'No speech detected.') return;

    setIsGeneratingAudio(true);
    setAudioUrl(null);
    setMediaTime(-1);

    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: parseSrt(translatedTranscript).map(c => c.text).join(' ') || translatedTranscript,
          language: targetLanguage,
          pitch,
          voiceName,
        }),
      });

      if (!res.ok) throw new Error('Failed to generate audio');
      
      const data = await res.json();
      const audioData = `data:audio/wav;base64,${data.audioData}`;
      setAudioUrl(audioData);
      
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = audioData;
        audioRef.current.load();
        audioRef.current.play();
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsGeneratingAudio(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f111a] text-slate-200 font-sans p-4 md:p-8 relative overflow-hidden">
      {/* Immersive Glowing Background Elements */}
      <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-indigo-500/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-5%] w-[50%] h-[50%] bg-orange-500/10 rounded-full blur-[120px] pointer-events-none" />
      
      <div className="max-w-6xl mx-auto relative z-10 space-y-8">
        
        <header className="flex flex-col items-center justify-center space-y-4 pt-6 pb-4">
          <div className="w-14 h-14 bg-white/[0.03] border border-white/[0.05] shadow-[0_8px_30px_rgb(0,0,0,0.12)] backdrop-blur-xl rounded-full flex items-center justify-center mb-2">
            <Languages className="w-6 h-6 text-orange-400" />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-white/90">
            Voice Translator
          </h1>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
          
          {/* Left Column: Input & Controls */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Input Selection Card */}
            <div className="bg-[#181a28]/60 backdrop-blur-2xl rounded-[2rem] border border-white/[0.04] p-6 shadow-2xl relative overflow-hidden">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
                <h2 className="text-[11px] font-bold text-slate-400/80 uppercase tracking-widest flex items-center gap-2">
                  <Video className="w-3.5 h-3.5 text-orange-400/80" />
                  Source
                </h2>
                <div 
                  className="flex bg-[#0f111a]/80 rounded-full p-1 border border-white/[0.02] overflow-x-auto w-full sm:w-auto [&::-webkit-scrollbar]:hidden" 
                  style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                >
                  {(['file', 'link', 'voice', 'photo'] as const).map(type => (
                    <button
                      key={type}
                      onClick={() => { setInputType(type); setVideoUrl(null); setVideoFile(null); setSrtFileContent(null); setImageUrl(null); setImageFile(null); }}
                      className={`px-3 py-2 sm:px-5 text-xs font-semibold rounded-full transition-all duration-300 flex-1 sm:flex-none whitespace-nowrap text-center ${
                        inputType === type 
                        ? 'bg-gradient-to-r from-orange-400 to-amber-500 text-white shadow-[0_4px_20px_rgba(251,146,60,0.4)]' 
                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
              
              {/* Input Area */}
              <div className="min-h-[280px] flex flex-col justify-center">
                <AnimatePresence mode="wait">
                  {inputType === 'file' && (
                    <motion.div 
                      key="file"
                      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                      className="w-full"
                    >
                      {!videoFile ? (
                        <div 
                          className="border-2 border-dashed border-white/10 bg-white/[0.01] hover:bg-white/[0.03] hover:border-white/20 transition-all rounded-[1.5rem] p-10 text-center cursor-pointer flex flex-col items-center gap-5 group"
                          onClick={() => fileInputRef.current?.click()}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={handleDrop}
                        >
                          <div className="w-16 h-16 bg-[#0f111a] border border-white/5 shadow-xl rounded-full flex items-center justify-center text-orange-400 group-hover:scale-110 group-hover:shadow-orange-500/20 transition-all duration-300">
                            <UploadCloud className="w-7 h-7" />
                          </div>
                          <div>
                            <p className="font-semibold text-white/90 text-sm">Upload Media or SRT</p>
                            <p className="text-xs text-slate-500 mt-1.5">MP4, WebM, MOV, or .SRT</p>
                          </div>
                        </div>
                      ) : (
                        <div className="relative rounded-[1.5rem] overflow-hidden bg-black/50 group ring-1 ring-white/10 shadow-2xl flex flex-col items-center justify-center h-full min-h-[200px]">
                          {srtFileContent ? (
                            <div className="flex flex-col items-center p-8 gap-4">
                              <div className="w-16 h-16 bg-blue-500/10 border border-blue-500/20 rounded-full flex items-center justify-center text-blue-400">
                                <FileText className="w-8 h-8" />
                              </div>
                              <div className="text-center">
                                <p className="text-white/90 font-medium">SRT File Uploaded</p>
                                <p className="text-slate-500 text-xs mt-1">{videoFile.name}</p>
                              </div>
                            </div>
                          ) : (
                            <video src={videoUrl!} controls className="w-full aspect-video object-contain" onTimeUpdate={(e) => setMediaTime(e.currentTarget.currentTime)} />
                          )}
                          <button 
                            onClick={() => { setVideoFile(null); setVideoUrl(null); setSrtFileContent(null); }}
                            className="absolute top-4 right-4 bg-black/60 backdrop-blur-md border border-white/10 text-white text-xs font-semibold px-4 py-2 rounded-full opacity-0 group-hover:opacity-100 transition-all hover:bg-black/80 shadow-lg"
                          >
                            Change
                          </button>
                        </div>
                      )}
                    </motion.div>
                  )}

                  {inputType === 'link' && (
                    <motion.div 
                      key="link"
                      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                      className="w-full space-y-6"
                    >
                      <div className="flex flex-col gap-4 text-center py-8 border border-white/[0.03] bg-white/[0.01] rounded-[1.5rem] px-6">
                        <div className="mx-auto w-14 h-14 bg-[#0f111a] border border-white/5 shadow-xl rounded-full flex items-center justify-center text-orange-400 mb-2">
                          <LinkIcon className="w-6 h-6" />
                        </div>
                        <p className="font-medium text-white/90 text-sm">Paste Video Link</p>
                        <input
                          type="url"
                          placeholder="https://tiktok.com/@user/video/..."
                          value={videoUrlInput}
                          onChange={(e) => setVideoUrlInput(e.target.value)}
                          className="w-full bg-[#0f111a]/80 border border-white/5 shadow-inner rounded-2xl px-5 py-4 text-white text-sm focus:outline-none focus:ring-1 focus:ring-orange-500/50 transition-all text-center placeholder:text-slate-600/80"
                        />
                      </div>
                    </motion.div>
                  )}

                  {inputType === 'voice' && (
                    <motion.div 
                      key="voice"
                      initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                      className="w-full"
                    >
                      <div className="flex flex-col items-center justify-center py-10 bg-gradient-to-b from-[#131524] to-[#0a0b14] rounded-[2rem] border border-white/[0.02] min-h-[300px] relative overflow-hidden shadow-[inset_0_0_60px_rgba(0,0,0,0.5)]">
                        
                        {!isRecording && !recordedAudioBlob && (
                          <div className="flex flex-col items-center z-10">
                            <button 
                              onClick={startRecording}
                              className="w-20 h-20 bg-gradient-to-br from-[#ff4757] to-[#ff6b81] rounded-full flex items-center justify-center text-white shadow-[0_10px_30px_rgba(255,71,87,0.4)] hover:shadow-[0_15px_40px_rgba(255,71,87,0.6)] hover:scale-105 active:scale-95 transition-all duration-300"
                            >
                              <Mic className="w-8 h-8" />
                            </button>
                            <p className="mt-6 text-sm font-medium text-white/80">Tap to Record</p>
                          </div>
                        )}

                        {isRecording && (
                          <div className="flex flex-col items-center justify-between w-full h-full z-10 py-4 absolute inset-0">
                            <div className="w-full flex justify-between px-8 pt-2 text-slate-400">
                              <button onClick={stopRecording} className="p-2 hover:bg-white/5 rounded-full transition-colors"><X className="w-5 h-5"/></button>
                              <button onClick={stopRecording} className="p-2 hover:bg-white/5 rounded-full transition-colors"><Check className="w-5 h-5"/></button>
                            </div>
                            
                            <div className="text-[3rem] font-extralight tracking-wider text-white drop-shadow-lg mb-8">
                              {formatTime(recordingTime)}
                            </div>

                            <div className="w-full px-8 relative h-24 flex items-center justify-center mb-8">
                               <canvas ref={canvasRef} width={400} height={100} className="w-full max-w-[320px] h-full filter drop-shadow-[0_0_12px_rgba(255,255,255,0.15)]" />
                            </div>

                            <button 
                              onClick={stopRecording}
                              className="w-16 h-16 bg-[#ff4757] rounded-full flex items-center justify-center text-white shadow-[0_0_30px_rgba(255,71,87,0.6)] hover:scale-105 active:scale-95 transition-all mb-4"
                            >
                              <Square className="w-6 h-6 fill-white" />
                            </button>
                          </div>
                        )}

                        {!isRecording && recordedAudioBlob && (
                          <div className="w-full flex flex-col items-center px-8 z-10">
                            <div className="text-3xl font-light text-white mb-6">{formatTime(recordingTime)}</div>
                            <div className="w-full bg-[#0f111a]/80 border border-white/5 shadow-inner p-3 rounded-2xl mb-8">
                              <audio src={recordedAudioUrl || undefined} controls className="w-full h-10" onTimeUpdate={(e) => setMediaTime(e.currentTarget.currentTime)} />
                            </div>
                            <button 
                              onClick={() => { setRecordedAudioBlob(null); setRecordedAudioUrl(null); }}
                              className="text-xs font-semibold text-slate-400 hover:text-white px-6 py-2 rounded-full border border-white/10 hover:bg-white/5 transition-all"
                            >
                              Retake Recording
                            </button>
                          </div>
                        )}

                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              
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

              <input type="file" ref={imageInputRef} onChange={handleImageSelect} accept="image/*" capture="environment" className="hidden" />
              <input type="file" ref={fileInputRef} onChange={handleFileSelect} accept="video/*, audio/*, .srt" className="hidden" />
            </div>

            {/* Translation Settings Card */}
            <div className="bg-[#181a28]/60 backdrop-blur-2xl rounded-[2rem] border border-white/[0.04] p-6 shadow-2xl">
              <h2 className="text-[11px] font-bold text-slate-400/80 uppercase tracking-widest mb-6 flex items-center gap-2">
                <Languages className="w-3.5 h-3.5 text-orange-400/80" />
                Settings
              </h2>
              
              <div className="space-y-5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 pl-1">Target Language</label>
                  <select
                    value={targetLanguage}
                    onChange={(e) => setTargetLanguage(e.target.value)}
                    className="w-full bg-[#0f111a]/80 border border-white/5 rounded-2xl px-5 py-3.5 text-white/90 text-sm focus:outline-none focus:ring-1 focus:ring-orange-500/50 transition-all font-medium appearance-none"
                    style={{ backgroundImage: `url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3e%3cpolyline points='6 9 12 15 18 9'%3e%3c/polyline%3e%3c/svg%3e")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 1.2rem center', backgroundSize: '1.1em' }}
                  >
                    {LANGUAGES.map((lang) => <option key={lang.code} value={lang.code} className="bg-[#181a28]">{lang.name}</option>)}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 pl-1">Voice</label>
                    <select
                      value={voiceName}
                      onChange={(e) => setVoiceName(e.target.value)}
                      className="w-full bg-[#0f111a]/80 border border-white/5 rounded-2xl px-5 py-3.5 text-white/90 text-sm focus:outline-none focus:ring-1 focus:ring-orange-500/50 transition-all font-medium appearance-none"
                      style={{ backgroundImage: `url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3e%3cpolyline points='6 9 12 15 18 9'%3e%3c/polyline%3e%3c/svg%3e")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 1rem center', backgroundSize: '1em' }}
                    >
                      <option value="Aoede" className="bg-[#181a28]">Aoede</option>
                      <option value="Kore" className="bg-[#181a28]">Kore</option>
                      <option value="Puck" className="bg-[#181a28]">Puck</option>
                      <option value="Charon" className="bg-[#181a28]">Charon</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 pl-1">Pitch</label>
                    <select
                      value={pitch}
                      onChange={(e) => setPitch(e.target.value)}
                      className="w-full bg-[#0f111a]/80 border border-white/5 rounded-2xl px-5 py-3.5 text-white/90 text-sm focus:outline-none focus:ring-1 focus:ring-orange-500/50 transition-all font-medium appearance-none"
                      style={{ backgroundImage: `url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3e%3cpolyline points='6 9 12 15 18 9'%3e%3c/polyline%3e%3c/svg%3e")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 1rem center', backgroundSize: '1em' }}
                    >
                      <option value="lower" className="bg-[#181a28]">Lower</option>
                      <option value="normal" className="bg-[#181a28]">Normal</option>
                      <option value="higher" className="bg-[#181a28]">Higher</option>
                    </select>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    onClick={translateVideo}
                    disabled={(inputType === 'file' ? !videoFile : inputType === 'link' ? !videoUrlInput : inputType === 'photo' ? !imageFile : !recordedAudioBlob) || isTranslating}
                    className="w-full bg-gradient-to-r from-orange-400 to-amber-500 hover:from-orange-300 hover:to-amber-400 text-white rounded-full px-6 py-4 font-bold text-sm transition-all shadow-[0_8px_25px_-5px_rgba(251,146,60,0.6)] disabled:opacity-50 disabled:shadow-none flex items-center justify-center gap-2 active:scale-[0.98]"
                  >
                    {isTranslating ? (
                      <><Loader2 className="w-5 h-5 animate-spin" /> Processing...</>
                    ) : (
                      <>Translate Content</>
                    )}
                  </button>
                </div>
              </div>
            </div>
            
          </div>

          {/* Right Column: Results */}
          <div className="lg:col-span-7 space-y-6 flex flex-col">
            <div className="bg-[#181a28]/60 backdrop-blur-2xl rounded-[2rem] border border-white/[0.04] p-6 lg:p-8 shadow-2xl flex-1 flex flex-col">
              
              <h2 className="text-[11px] font-bold text-slate-400/80 uppercase tracking-widest mb-6 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-orange-400 shadow-[0_0_8px_rgba(251,146,60,0.8)]" />
                Output Transcript
              </h2>

              {!originalTranscript && !isTranslating ? (
                <div className="flex-1 flex flex-col items-center justify-center text-slate-500 gap-4 opacity-60">
                  <div className="w-16 h-16 bg-[#0f111a] border border-white/5 rounded-full flex items-center justify-center shadow-inner">
                    <Languages className="w-7 h-7" />
                  </div>
                  <p className="text-sm font-medium tracking-wide">Awaiting input...</p>
                </div>
              ) : (
                <div className="flex-1 space-y-8 flex flex-col h-full">
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4 flex-1 flex flex-col">
                    <div className="flex items-center justify-between px-1">
                      <h3 className="text-[11px] font-bold text-slate-400/80 uppercase tracking-widest flex items-center gap-2">
                        <Languages className="w-3.5 h-3.5 text-orange-400/80" />
                        Bilingual Transcript
                      </h3>
                      <div className="flex items-center gap-2">
                        {originalTranscript && originalTranscript !== 'No speech detected.' && !isTranslating && (
                          <button onClick={() => downloadText(originalTranscript, inputType === 'photo' ? 'original.txt' : 'original.srt')} className="text-slate-400 hover:text-white bg-white/5 border border-white/5 rounded-full px-3 py-1.5 text-xs transition-all flex items-center gap-1.5" title="Download Original">
                            <Download className="w-3 h-3" /> Orig
                          </button>
                        )}
                        {translatedTranscript && (
                          <button onClick={() => downloadText(translatedTranscript, inputType === 'photo' ? 'translated.txt' : 'translated.srt')} className="text-slate-400 hover:text-white bg-white/5 border border-white/5 rounded-full px-3 py-1.5 text-xs transition-all flex items-center gap-1.5" title="Download Translation">
                            <Download className="w-3 h-3" /> Trans
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="bg-[#0f111a]/40 rounded-[2rem] p-4 sm:p-6 border border-white/[0.02] shadow-inner flex-1 min-h-[300px]">
                      {isTranslating && !srtFileContent ? (
                        <div className="flex flex-col items-center justify-center h-full gap-4 text-slate-500">
                          <div className="flex items-center gap-2">
                            <div className="w-2.5 h-2.5 bg-orange-500/50 rounded-full animate-pulse" style={{ animationDelay: '0ms' }} />
                            <div className="w-2.5 h-2.5 bg-orange-500/50 rounded-full animate-pulse" style={{ animationDelay: '150ms' }} />
                            <div className="w-2.5 h-2.5 bg-orange-500/50 rounded-full animate-pulse" style={{ animationDelay: '300ms' }} />
                          </div>
                          <span className="text-sm font-medium animate-pulse">Processing media & translating...</span>
                        </div>
                      ) : (
                        <BilingualSrtViewer originalSrt={originalTranscript} translatedSrt={translatedTranscript} currentTime={mediaTime} />
                      )}
                    </div>
                  </motion.div>

                  {/* Voiceover Controls */}
                  {translatedTranscript && !isTranslating && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="pt-2">
                      <div className="bg-gradient-to-br from-white/[0.03] to-white/[0.01] border border-white/[0.05] shadow-lg rounded-[1.5rem] p-4 flex flex-col sm:flex-row items-center gap-4 justify-between backdrop-blur-md">
                        <button
                          onClick={generateAudio}
                          disabled={isGeneratingAudio}
                          className="w-full sm:w-auto bg-gradient-to-r from-orange-400 to-amber-500 hover:from-orange-500 hover:to-amber-600 text-white shadow-[0_4px_20px_rgba(251,146,60,0.3)] rounded-full px-6 py-3 text-sm font-bold transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:shadow-none active:scale-[0.98]"
                        >
                          {isGeneratingAudio ? (
                            <><Loader2 className="w-4 h-4 animate-spin" /> Generating...</>
                          ) : (
                            <><Play className="w-4 h-4 fill-white" /> Generate Voiceover</>
                          )}
                        </button>
                        {audioUrl && (
                          <div className="flex-1 flex flex-wrap items-center justify-end gap-3 w-full">
                            <audio ref={audioRef} src={audioUrl} controls className="h-9 w-full sm:w-64 opacity-90" onTimeUpdate={(e) => setMediaTime(e.currentTarget.currentTime)} />
                            <div className="flex items-center gap-2 bg-[#181a28] border border-white/5 shadow-inner px-3 py-2 rounded-full">
                              <Volume2 className="w-3.5 h-3.5 text-orange-400" />
                            </div>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </div>
              )}
            </div>
          </div>
          
        </div>
      </div>
    </div>
  );
}
