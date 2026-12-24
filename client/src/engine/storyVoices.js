// A voice for every line of a story that was just built. The lines are spoken before the story
// opens, so the timeline can be laid out by how long each one really takes.

const NARRATOR = 'কথক';

export const lineKey = (name, say) => `${name}\n${say}`;

/** Every different line of a project in the order it is heard. */
export function linesOf(project) {
  const lines = new Map();
  project.actors
    .flatMap((a) => a.blocks.filter((b) => b.dialogue).map((b) => ({ name: a.name, characterId: a.characterId, text: b.dialogue, at: b.startTime })))
    .sort((a, b) => a.at - b.at)
    .forEach((l) => { if (!lines.has(lineKey(l.name, l.text))) lines.set(lineKey(l.name, l.text), l); });
  return [...lines.values()];
}

/** Who speaks with which voice: by gender, a different one for everybody while there are enough. */
export function castVoices(lines, voices, characters) {
  const people = [...new Map(lines.map((l) => [l.name, l])).values()];
  const used = new Map(); // voice id -> how many speak with it
  const cast = new Map();
  const give = (name, voice, pitch) => {
    const before = used.get(voice.id) || 0;
    used.set(voice.id, before + 1);
    // A second person with the same voice sounds a little different
    cast.set(name, { voice, pitch: Number((pitch * [1, 1.06, 0.95, 1.1][before % 4]).toFixed(2)) });
  };
  const least = (list) => [...list].sort((a, b) => (used.get(a.id) || 0) - (used.get(b.id) || 0))[0];
  const men = voices.filter((v) => v.gender === 'male');

  // The narrator first: a calm voice nobody else needs
  if (people.some((p) => p.name === NARRATOR)) give(NARRATOR, men.find((v) => /kian/i.test(v.label)) || men.at(-1) || voices[0], 1);
  for (const p of people) {
    if (cast.has(p.name)) continue;
    const who = characters.find((c) => c.id === p.characterId);
    const own = voices.filter((v) => v.gender === (who?.gender === 'female' ? 'female' : 'male'));
    const pitch = who?.group === 'kids' ? 1.15 : who?.group === 'elder' ? 0.95 : 1;
    give(p.name, least(own.length > 0 ? own : voices), pitch);
  }
  return cast;
}

const pause = (ms, signal) =>
  new Promise((resolve) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => { clearTimeout(t); resolve(); }, { once: true });
  });

/**
 * Speaks all lines with source.make(text, voice, pitch). Never throws: what could not be made is
 * missing in `clips`, and `error` tells why. `signal` stops it and keeps what is ready.
 */
export async function speakLines({ lines, source, characters, signal, onProgress, wait = pause }) {
  const clips = new Map();
  const cast = castVoices(lines, source.voices, characters);
  let next = 0;
  let error = null;
  const worker = async () => {
    while (next < lines.length && !error && !signal?.aborted) {
      const line = lines[next++];
      const { voice, pitch } = cast.get(line.name);
      for (let attempt = 1; !signal?.aborted && !error; attempt++) {
        try {
          clips.set(lineKey(line.name, line.text), await source.make(line.text, voice, pitch));
          onProgress?.(clips.size, lines.length);
          break;
        } catch (err) {
          // Only a busy service is worth waiting for
          if (!err.retryAfter || attempt >= 5) error = error || err;
          else await wait(err.retryAfter * 1000 * (err.fixedWait ? 1 : attempt), signal);
        }
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(source.atOnce || 1, lines.length) }, worker));
  return { clips, error };
}
