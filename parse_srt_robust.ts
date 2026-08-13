export function parseSrt(srtString: string) {
  if (!srtString || srtString === 'No speech detected.') return [];
  const blocks = srtString.trim().split(/\n\s*\n/);
  return blocks.map(block => {
    const lines = block.split('\n').map(l => l.trim());
    // Find the time line (contains '-->')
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
