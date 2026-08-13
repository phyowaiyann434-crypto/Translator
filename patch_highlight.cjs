const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

const oldRender = `      {combinedCues.map((cue, index) => {
        const isActive = index === activeCueIndex;
        return (
          <div 
            key={index}
            id={\`cue-bilingual-\${index}\`}
            className={\`transition-all duration-300 rounded-2xl p-5 border \${isActive ? 'bg-white/10 border-white/20 shadow-lg scale-[1.02]' : 'bg-white/[0.02] border-transparent hover:bg-white/5'}\`}
          >
            <div className={\`text-[16px] leading-relaxed whitespace-pre-wrap mb-2 \${isActive ? 'text-white font-bold' : 'text-white/90 font-medium'}\`}>
              {cue.origText}
            </div>
            {cue.transText && (
              <div className={\`text-[15px] leading-relaxed whitespace-pre-wrap \${isActive ? 'text-orange-400 font-bold' : 'text-slate-400'}\`}>
                {cue.transText}
              </div>
            )}
          </div>
        );
      })}`;

const newRender = `      {combinedCues.map((cue, index) => {
        const isActive = index === activeCueIndex;
        return (
          <div 
            key={index}
            id={\`cue-bilingual-\${index}\`}
            className={\`transition-all duration-300 rounded-2xl p-4 border \${isActive ? 'bg-white/[0.04] border-white/10 shadow-sm' : 'bg-transparent border-transparent hover:bg-white/[0.02]'}\`}
          >
            <div className="text-[14px] leading-relaxed whitespace-pre-wrap mb-2 text-slate-400/80 font-medium">
              {cue.origText}
            </div>
            {cue.transText && (
              <div className={\`transition-all duration-300 text-[16px] leading-relaxed whitespace-pre-wrap inline-block rounded-lg \${isActive ? 'text-orange-400 font-bold bg-orange-500/10 px-3 py-1.5 -ml-3' : 'text-slate-300'}\`}>
                {cue.transText}
              </div>
            )}
          </div>
        );
      })}`;

if (content.includes(oldRender)) {
    content = content.replace(oldRender, newRender);
    fs.writeFileSync('src/App.tsx', content);
    console.log("Successfully updated highlight logic!");
} else {
    console.log("Failed to find old code block.");
}
