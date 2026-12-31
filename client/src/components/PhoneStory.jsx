import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CornerDownRight,
  Image as ImageIcon,
  Mic,
  MoreHorizontal,
  PersonStanding,
  Play,
  Plus,
  Scissors,
  SendHorizontal,
  Sliders,
  Trash2,
  UserPlus,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from 'lucide-react';
import { ACTION_EMOJI, ACTION_NAMES } from '../labels';
import { MOVABLE_ACTIONS } from '../engine/characterRenderer';
import { emptyTail, isInScene, isVoiceOnly, storyOf } from '../engine/storyLines';
import CharacterAvatarCanvas from './CharacterAvatarCanvas';
import ScenePreviewCanvas from './ScenePreviewCanvas';

const bn = (n) => Number(n).toLocaleString('bn-BD');
const secs = (n) => `${bn(Math.round(n * 10) / 10)} সে.`;
const TIMES = [['day', '☀️ দিন'], ['sunset', '🌇 বিকেল'], ['night', '🌙 রাত']];
const PLACES = [['বাঁয়ে', 170], ['মাঝে', 480], ['ডানে', 790], ['পর্দার বাইরে', 1090]];

/** The actions as a row to swipe through. */
const ActionRow = memo(function ActionRow({ actions, value, onPick, label }) {
  const row = useRef(null);
  useEffect(() => {
    const on = row.current?.querySelector('.on');
    if (on) row.current.scrollLeft = on.offsetLeft - 60;
  }, []);
  return (
    <div className="ps-actions" ref={row} role="group" aria-label={label}>
      {actions.map((id) => (
        <button key={id} type="button" className={value === id ? 'on' : ''} aria-pressed={value === id} onPointerDown={(e) => e.preventDefault()} onClick={() => onPick(id)}>
          <span aria-hidden="true">{ACTION_EMOJI[id] || '🎭'}</span>
          {ACTION_NAMES[id] || id}
        </button>
      ))}
    </div>
  );
});

const Face = ({ actor, characterMap, size = 38 }) =>
  isVoiceOnly(actor) ? (
    <span className="ps-face-voice" style={{ width: size, height: size }} aria-hidden="true">🎙️</span>
  ) : (
    <CharacterAvatarCanvas character={characterMap[actor.characterId] || actor.customCharMeta} customColors={actor.colors} width={size} height={size} />
  );

/** What is shown while the microphone listens. */
const Recording = ({ level, onDone, onCancel }) => (
  <div className="ps-recording" role="status">
    <button type="button" className="ps-round" aria-label="রেকর্ড বাদ দিন" onClick={onCancel}><X size={20} /></button>
    <span className="rec-dot" />
    <span className="ps-rec-text">বলুন, শুনছি...</span>
    <span className="ps-level"><i style={{ width: `${Math.round(level * 100)}%` }} /></span>
    <button type="button" className="ps-rec-done" onClick={onDone}><Check size={20} /> শেষ</button>
  </div>
);

/** The open line: words, who, action, voice, place. */
function LineEditor({ line, first, last, project, characterMap, actions, voicing, recording, micLevel, does }) {
  const { actor, block, key } = line;
  const [text, setText] = useState(block.dialogue || '');
  const latest = useRef({});
  latest.current = { text, saved: block.dialogue || '', key, does };
  const touched = useRef(false);
  const written = useRef(block.dialogue || '');

  // Written down while typing pauses, and at the latest when the line is closed
  const keep = (final) => {
    const now = latest.current;
    if (now.text.trim() !== now.saved.trim()) {
      touched.current = true;
      written.current = now.text;
      now.does.rewrite(now.key, now.text);
    }
    if (final && touched.current) {
      touched.current = false;
      now.does.speakIfSilent(now.key);
    }
  };
  // Undone or changed elsewhere: show that, or it would be written over again
  useEffect(() => {
    if ((block.dialogue || '') === written.current) return;
    written.current = block.dialogue || '';
    setText(written.current);
  }, [block.dialogue]);
  useEffect(() => {
    if (text.trim() === (block.dialogue || '').trim()) return undefined;
    const t = setTimeout(() => keep(false), 700);
    return () => clearTimeout(t);
  }, [text]);
  useEffect(() => () => keep(true), []);

  const others = (project.actors || []).filter((a) => a.instanceId !== actor.instanceId);
  const offstage = isVoiceOnly(actor);
  const walks = MOVABLE_ACTIONS.has(block.action);
  const hasText = text.trim().length > 0;

  return (
    <div className="ps-edit">
      <textarea
        className="ps-words"
        rows={2}
        value={text}
        placeholder={block.voiceClip ? 'যা বলেছেন লিখে দিন, পর্দায় লেখা উঠবে' : `${actor.name} কী বলবে? (খালি থাকলে শুধু কাজ করবে)`}
        aria-label="সংলাপ"
        onChange={(e) => setText(e.target.value)}
        onBlur={() => keep(true)}
      />
      {recording ? (
        <Recording level={micLevel} onDone={does.recordDone} onCancel={does.recordCancel} />
      ) : (
        <div className="ps-voice-row">
          <button type="button" onClick={() => does.playLine(key)}><Play size={18} /> চালিয়ে দেখি</button>
          <button type="button" onClick={() => (keep(false), does.record({ key }))}><Mic size={18} /> {block.voiceClip ? 'আবার বলি' : 'নিজে বলি'}</button>
          <button type="button" disabled={!hasText || voicing} onClick={() => (keep(false), does.speak(key))}>
            {voicing ? <span className="spinner spinner-sm" /> : <Wand2 size={18} />} {voicing ? 'হচ্ছে...' : 'কণ্ঠ বানাও'}
          </button>
        </div>
      )}
      {!offstage && (
        <>
          <span className="ps-label">কী করবে</span>
          <ActionRow actions={actions} value={block.action} label="কী করবে" onPick={(id) => does.act(key, id)} />
        </>
      )}
      {walks && !offstage && (
        <>
          <span className="ps-label">কোথায় যাবে</span>
          <div className="ps-chips">
            {PLACES.map(([name, x]) => (
              <button key={x} type="button" className={(x > 960 ? block.toX > 960 || block.toX < 0 : Math.abs((block.toX ?? 0) - x) < 60) ? 'on' : ''} onClick={() => does.send(key, x > 960 && block.fromX < 480 ? -130 : x)}>
                {name}
              </button>
            ))}
          </div>
        </>
      )}
      {others.length > 0 && (
        <>
          <span className="ps-label">অন্য কেউ বলবে?</span>
          <div className="ps-chips swipe">
            {others.map((a) => (
              <button key={a.instanceId} type="button" onClick={() => (keep(false), does.give(key, a.instanceId))}>
                <Face actor={a} characterMap={characterMap} size={26} /> {a.name}
              </button>
            ))}
          </div>
        </>
      )}
      <div className="ps-tools">
        <button type="button" disabled={first} onClick={() => does.move(key, -1)}><ArrowUp size={20} /> আগে</button>
        <button type="button" disabled={last} onClick={() => does.move(key, 1)}><ArrowDown size={20} /> পরে</button>
        <button type="button" onClick={() => does.addAfter(key)}><CornerDownRight size={20} /> নিচে যোগ</button>
        <button type="button" onClick={() => does.more(key)}><Sliders size={20} /> আরও</button>
        <button type="button" className="danger" onClick={() => does.remove(key)}><Trash2 size={20} /> মুছুন</button>
      </div>
    </div>
  );
}

/**
 * The phone's way to make a cartoon: the story from top to bottom like a chat, and one row below
 * it to say who says what next. The timeline shows the same story for fine work.
 */
function PhoneStory({
  project, sceneMap, characterMap, actions, speakerId, openKey: wantedKey, target, voicingKeys, recordFor, micLevel, disabled, lastKey, focusAt, does,
}) {
  const [text, setText] = useState('');
  const [acting, setActing] = useState(false);
  const [action, setAction] = useState(null);
  const [toolsOf, setToolsOf] = useState(null); // the scene whose buttons are open
  const listRef = useRef(null);
  const inputRef = useRef(null);

  const story = useMemo(() => storyOf(project), [project]);
  const tail = useMemo(() => emptyTail(project), [project]);
  const actors = project.actors || [];
  const speaker = actors.find((a) => a.instanceId === speakerId) || actors[0];
  const flat = story.flatMap((s) => s.lines);
  // The open line may be gone after an undo
  const openKey = flat.some((l) => l.key === wantedKey) ? wantedKey : null;
  const people = actors.filter((a) => !isVoiceOnly(a));
  const aimed = target?.sceneId ? story.findIndex((s) => s.scene.id === target.sceneId) : flat.findIndex((l) => l.key === target?.afterKey);
  const targetName = target && aimed >= 0 && (target.sceneId ? `দৃশ্য ${bn(aimed + 1)}-এর শেষে` : `"${(flat[aimed].block.dialogue || ACTION_NAMES[flat[aimed].block.action] || '').slice(0, 18)}" এর নিচে`);

  // What was added or opened last is on the screen
  const shown = openKey || lastKey;
  useEffect(() => {
    if (!shown) return undefined;
    const t = setTimeout(() => {
      const el = listRef.current?.querySelector(`[data-key="${CSS.escape(shown)}"]`);
      el?.scrollIntoView({ block: openKey ? 'start' : 'nearest', behavior: 'smooth' });
    }, 60);
    return () => clearTimeout(t);
  }, [shown, openKey]);

  useEffect(() => {
    if (toolsOf) listRef.current?.querySelector('.ps-scene-tools')?.parentElement.querySelector('.ps-scene').scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [toolsOf]);

  // The row grows with the words, up to four lines
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(112, el.scrollHeight)}px`;
  }, [text]);
  useEffect(() => {
    // Not when the panel is only opened again later
    if (Date.now() - focusAt < 1500) inputRef.current?.focus();
  }, [focusAt]);

  const send = () => {
    if (!text.trim() || !speaker) return;
    if (does.add({ actorId: speaker.instanceId, text: text.trim(), action: action || 'talk' })) {
      setText('');
      setAction(null);
      setActing(false);
    }
  };
  const pickAction = (id) => {
    if (text.trim()) setAction((a) => (a === id ? null : id));
    else if (does.add({ actorId: speaker.instanceId, action: id })) setActing(false);
  };

  return (
    // Nothing may change while the video is being made
    <section className="phone-story" aria-label="গল্প" inert={disabled ? '' : undefined}>
      <div className="ps-list" ref={listRef}>
        {flat.length === 0 && (
          <ol className="ps-start">
            <li className={actors.length ? 'done' : 'now'}><b>{actors.length ? <Check size={16} /> : '১'}</b> চরিত্র আনুন</li>
            <li className={actors.length ? 'now' : ''}><b>২</b> কী বলবে নিচে লিখুন, বা মাইকে বলুন</li>
            <li><b>৩</b> উপরের "ভিডিও বানান" চাপুন</li>
          </ol>
        )}
        {story.map(({ scene, lines }, si) => {
          const meta = sceneMap[scene.sceneId];
          const time = scene.timeOfDay || project.timeOfDay || 'day';
          const open = toolsOf === scene.id;
          const lastScene = si === story.length - 1;
          return (
            <div key={scene.id} className="ps-part">
              <div className="ps-scene">
                <button type="button" className="ps-scene-pic" aria-label={`দৃশ্য ${bn(si + 1)} পর্দায় দেখুন`} onClick={() => does.showScene(scene)}>
                  <ScenePreviewCanvas scene={meta} timeOfDay={time} sceneSettings={scene.sceneSettings || project.sceneSettings} width={96} height={54} />
                </button>
                <span className="ps-scene-name">
                  <b>{bn(si + 1)}. {meta?.name || 'দৃশ্য'}</b>
                  <small>{TIMES.find(([id]) => id === time)?.[1]} • {secs(scene.duration)}</small>
                </span>
                <button type="button" className="ps-btn" disabled={disabled} onClick={() => does.changeScene(scene)}><ImageIcon size={17} /> বদলান</button>
                <button type="button" className={`ps-btn icon ${open ? 'on' : ''}`} aria-expanded={open} aria-label="দৃশ্যের আরও কাজ" onClick={() => (does.showScene(scene), setToolsOf(open ? null : scene.id))}>
                  <MoreHorizontal size={20} />
                </button>
              </div>
              {open && (
                <div className="ps-scene-tools">
                  <div className="ps-chips">
                    {TIMES.map(([id, name]) => (
                      <button key={id} type="button" className={time === id ? 'on' : ''} onClick={() => does.setTime(scene, id)}>{name}</button>
                    ))}
                  </div>
                  <div className="ps-chips">
                    <button type="button" onClick={() => does.dressScene(scene)}><Sliders size={17} /> বৃষ্টি, গাড়ি, ক্যামেরা</button>
                    <button type="button" onClick={() => does.newScene(scene)}><Plus size={17} /> এর পরে নতুন দৃশ্য</button>
                    {story.length > 1 && <button type="button" className="danger" onClick={() => (setToolsOf(null), does.dropScene(scene, lines.length))}><Trash2 size={17} /> দৃশ্য মুছুন</button>}
                  </div>
                </div>
              )}
              {story.length > 1 && people.length > 0 && (
                <div className="ps-present">
                  <span>কে আছে:</span>
                  {people.map((a) => {
                    const here = isInScene(project, a, scene);
                    return (
                      <button key={a.instanceId} type="button" className={here ? 'on' : ''} aria-pressed={here} aria-label={`${a.name} এই দৃশ্যে ${here ? 'আছে' : 'নেই'}`} onClick={() => does.setPresent(scene, a, !here)}>
                        <Face actor={a} characterMap={characterMap} size={30} />
                        <small>{a.name}</small>
                      </button>
                    );
                  })}
                </div>
              )}
              <ul className="ps-lines">
                {lines.map((line) => {
                  const { actor, block, key } = line;
                  const isOpen = key === openKey;
                  const voicing = voicingKeys.has(key);
                  const words = (block.dialogue || '').trim();
                  const at = flat.indexOf(line);
                  return (
                    <li key={key} data-key={key} className={isOpen ? 'open' : ''}>
                      <button type="button" className="ps-line" aria-expanded={isOpen} onClick={() => does.open(isOpen ? null : key)}>
                        <Face actor={actor} characterMap={characterMap} />
                        <span className="ps-line-text">
                          <small><b>{actor.name}</b> {words && !isVoiceOnly(actor) && block.action !== 'talk' && block.action !== 'hide' && `${ACTION_EMOJI[block.action] || ''} ${ACTION_NAMES[block.action] || ''}`} <i>{secs(block.duration)}</i></small>
                          {isOpen ? null : words ? <span className="ps-said">{words}</span> : <span className="ps-did">{block.voiceClip ? '🎤 রেকর্ড করা গলা' : `${ACTION_EMOJI[block.action] || ''} ${ACTION_NAMES[block.action] || block.action}`}</span>}
                        </span>
                        {voicing ? <span className="spinner spinner-sm" role="status" aria-label="কণ্ঠ তৈরি হচ্ছে" />
                          : block.voiceClip ? <Volume2 size={18} className="ps-has-voice" aria-label="কণ্ঠ আছে" />
                          : words ? <VolumeX size={18} className="ps-no-voice" aria-label="কণ্ঠ নেই" /> : null}
                      </button>
                      {isOpen && (
                        <LineEditor
                          line={line} first={at === 0 && si === 0} last={at === flat.length - 1 && lastScene}
                          project={project} characterMap={characterMap} actions={actions} voicing={voicing}
                          recording={recordFor?.key === key} micLevel={micLevel} does={does}
                        />
                      )}
                    </li>
                  );
                })}
              </ul>
              {!lastScene && people.length > 0 && (
                <button type="button" className={`ps-here ${target?.sceneId === scene.id ? 'on' : ''}`} onClick={() => does.aim(target?.sceneId === scene.id ? null : { sceneId: scene.id })}>
                  <Plus size={16} /> এই দৃশ্যে আরও কথা
                </button>
              )}
            </div>
          );
        })}
        {(flat.length > 0 || story.length > 1) && (
          <div className="ps-end">
            <button type="button" className="ps-new-scene" disabled={disabled} onClick={() => does.newScene(null)}><ImageIcon size={18} /> নতুন দৃশ্য যোগ করুন</button>
            {tail >= 3 && (
              <button type="button" className="ps-cut" onClick={does.cutTail}><Scissors size={17} /> শেষে {bn(Math.round(tail))} সেকেন্ড খালি। কেটে দিন</button>
            )}
          </div>
        )}
      </div>

      {!openKey && (
        <div className="ps-composer">
          {targetName && (
            <div className="ps-target">
              <CornerDownRight size={15} /> {targetName} যোগ হবে
              <button type="button" aria-label="শেষে যোগ করুন" onClick={() => does.aim(null)}><X size={16} /></button>
            </div>
          )}
          <div className="ps-who" role="radiogroup" aria-label="কে বলবে">
            {actors.map((a) => (
              <button key={a.instanceId} type="button" role="radio" aria-checked={a === speaker} className={a === speaker ? 'on' : ''} onPointerDown={(e) => e.preventDefault()} onClick={() => does.speaker(a)}>
                <Face actor={a} characterMap={characterMap} size={34} />
                <span>{a.name}</span>
              </button>
            ))}
            <button type="button" className={`ps-add-who ${actors.length === 0 ? 'big' : ''}`} disabled={disabled} onClick={does.newCharacter}>
              <UserPlus size={20} /> <span>{actors.length === 0 ? 'প্রথম চরিত্র আনুন' : 'চরিত্র'}</span>
            </button>
          </div>
          {speaker && recordFor?.compose && <Recording level={micLevel} onDone={does.recordDone} onCancel={does.recordCancel} />}
          {speaker && !recordFor?.compose && (
            <>
              {acting && !isVoiceOnly(speaker) && (
                <>
                  <span className="ps-label">{text.trim() ? 'বলার সময় কী করবে?' : `কথা ছাড়া শুধু কাজ: চাপলেই ${speaker.name} করবে`}</span>
                  <ActionRow actions={actions} value={action} onPick={pickAction} label="কাজ বাছুন" />
                </>
              )}
              <div className="ps-say">
                {!isVoiceOnly(speaker) && (
                  <button type="button" className={`ps-round ${acting ? 'on' : ''}`} aria-expanded={acting} aria-label="কাজ বাছুন: হাঁটা, হাসি, নাচ" onPointerDown={(e) => e.preventDefault()} onClick={() => setActing((v) => !v)}>
                    {action ? <span className="ps-emoji">{ACTION_EMOJI[action]}</span> : <PersonStanding size={22} />}
                  </button>
                )}
                <textarea
                  ref={inputRef}
                  rows={1}
                  value={text}
                  maxLength={600}
                  disabled={disabled}
                  placeholder={`${speaker.name} কী বলবে?`}
                  aria-label={`${speaker.name} কী বলবে`}
                  enterKeyHint="send"
                  onChange={(e) => setText(e.target.value.replace(/\n/g, ' '))}
                  onKeyDown={(e) => {
                    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
                    e.preventDefault();
                    send();
                  }}
                />
                {text.trim() ? (
                  <button type="button" className="ps-round send" aria-label="গল্পে যোগ করুন" onPointerDown={(e) => e.preventDefault()} onClick={send}><SendHorizontal size={22} /></button>
                ) : (
                  <button type="button" className="ps-round mic" aria-label="নিজের গলায় বলুন" disabled={disabled} onClick={() => does.record({ compose: true, actorId: speaker.instanceId })}><Mic size={22} /></button>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}

export default memo(PhoneStory);
