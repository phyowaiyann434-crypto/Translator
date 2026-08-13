const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

const startIndex = content.indexOf('{!originalTranscript && !isTranslating ? (');
const endIndex = content.indexOf('</motion.div>', content.indexOf('{(translatedTranscript || isTranslating) && (')) + 13;

const newOutput = `{!originalTranscript && !isTranslating ? (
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
              )}`;

const originalBlock = content.substring(startIndex, endIndex);

// Just to be sure, let's verify if original block has SrtViewer
if (originalBlock.includes('SrtViewer')) {
    content = content.slice(0, startIndex) + newOutput + content.slice(endIndex);
    fs.writeFileSync('src/App.tsx', content);
    console.log("Successfully replaced block.");
} else {
    console.log("Error: Target block not found or already replaced.");
}
