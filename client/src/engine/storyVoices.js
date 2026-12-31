// A voice for every line of a story that was just built. The lines are spoken before the story
// opens, so the timeline can be laid out by how long each one really takes.

import { stretchAt } from './timelineEdit.js';

const NARRATOR = 'কথক';

const silent = (b) => Boolean((b.dialogue || '').trim()) && !b.voiceClip;

/** How many lines of a project have no voice yet. */
export const silentLines = (project) => (project?.actors || []).reduce((n, a) => n + (a.blocks || []).filter(silent).length, 0);

export const lineKey = (name, say) => `${name}\n${say}`;

/** Every different line without a voice, in the order it is heard. */
export function linesOf(project) {
  const lines = new Map();
  project.actors
    .flatMap((a) => (a.blocks || []).filter(silent).map((b) => ({ name: a.name, characterId: a.characterId, text: b.dialogue, at: b.startTime })))
    .sort((a, b) => a.at - b.at)
    .forEach((l) => { if (!lines.has(lineKey(l.name, l.text))) lines.set(lineKey(l.name, l.text), l); });
  return [...lines.values()];
}

// "মা (ফোনে)" is মা, only not seen: she keeps her voice
const self = (name) => name.replace(/ \((ফোনে|আড়াল থেকে)\)$/, '');

/** The made voices people already have in a story: name -> { voiceId, pitch }. */
export function knownVoices(project) {
  const known = new Map();
  (project?.actors || []).forEach((a) =>
    (a.blocks || []).forEach(({ voiceClip: c }) => {
      const voiceId = c?.mode === 'browser-tts' ? c.voiceURI : c?.mode === 'ai-voice' ? c.voiceId : null;
      if (!voiceId || known.has(self(a.name))) return;
      const played = c.mode === 'ai-voice' ? Number(c.pitchRate) || 1 : 1;
      known.set(self(a.name), { voiceId, pitch: played !== 1 ? played : Number(c.ttsPitch) || 1 });
    })
  );
  return known;
}

/** Who speaks with which voice: by gender, a different one for everybody while there are enough. */
export function castVoices(lines, voices, characters, known = new Map()) {
  const people = [...new Map(lines.map((l) => [self(l.name), { ...l, name: self(l.name) }])).values()];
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

  // Whoever has a voice in this story keeps it
  for (const [name, { voiceId, pitch }] of known) {
    const voice = voices.find((v) => v.id === voiceId);
    if (!voice) continue;
    used.set(voice.id, (used.get(voice.id) || 0) + 1);
    cast.set(name, { voice, pitch });
  }
  // The narrator first: a calm voice nobody else needs
  if (!cast.has(NARRATOR) && people.some((p) => p.name === NARRATOR)) give(NARRATOR, men.find((v) => /kian/i.test(v.label)) || men.at(-1) || voices[0], 1);
  for (const p of people) {
    if (cast.has(p.name)) continue;
    const who = characters.find((c) => c.id === p.characterId);
    const own = voices.filter((v) => v.gender === (who?.gender === 'female' ? 'female' : 'male'));
    const pitch = who?.group === 'kids' ? 1.15 : who?.group === 'elder' ? 0.95 : 1;
    give(p.name, least(own.length > 0 ? own : voices), pitch);
  }
  lines.forEach((l) => cast.set(l.name, cast.get(self(l.name))));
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
 * `everyone` are all lines of the story when only some are spoken, `known` the voices already in it.
 */
export async function speakLines({ lines, everyone = lines, known, source, characters, signal, onProgress, wait = pause }) {
  const clips = new Map();
  const cast = castVoices(everyone, source.voices, characters, known);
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

/** Puts finished voices on the silent lines of a project and makes room where one takes longer. */
export function addVoices(project, clips) {
  const spots = project.actors
    .flatMap((a) => (a.blocks || []).filter(silent).map((b) => ({ actor: a.instanceId, id: b.id, at: b.startTime, clip: clips.get(lineKey(a.name, b.dialogue)) })))
    .filter((s) => s.clip)
    .sort((x, y) => x.at - y.at);
  const spoken = new Map(spots.map((s) => [`${s.actor}:${s.id}`, s.clip]));
  let next = {
    ...project,
    actors: project.actors.map((a) => ({
      ...a,
      blocks: (a.blocks || []).map((b) => {
        const voiceClip = spoken.get(`${a.instanceId}:${b.id}`);
        return voiceClip ? { ...b, voiceClip, action: b.action === 'idle' ? 'talk' : b.action } : b;
      }),
    })),
  };
  for (const { actor, id, clip } of spots) {
    const block = next.actors.find((a) => a.instanceId === actor).blocks.find((b) => b.id === id);
    const needed = clip.duration / (clip.mode === 'browser-tts' ? 1 : Number(clip.pitchRate) || 1) + 0.3;
    if (needed > block.duration) next = stretchAt(next, block.startTime + block.duration - 0.05, needed - block.duration);
  }
  return next;
}
