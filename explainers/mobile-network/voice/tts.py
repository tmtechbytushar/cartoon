import sherpa_onnx as s,json,sys,soundfile as sf,numpy as np
m='voice/model/'
c=s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(supertonic=s.OfflineTtsSupertonicModelConfig(m+'duration_predictor.onnx',m+'text_encoder.onnx',m+'vector_estimator.onnx',m+'vocoder.onnx',m+'tts.json',m+'unicode_indexer.bin',m+'voice.bin'),num_threads=4))
t=s.OfflineTts(c); print(t.num_speakers,t.sample_rate)
S=json.load(open('voice/script.json'))
def gen(text,sid,speed=1.0,steps=16):
    g=s.GenerationConfig(); g.sid=sid; g.num_steps=steps; g.speed=speed; g.extra={'lang':'en'}
    a=t.generate(text,g); return np.array(a.samples),a.sample_rate
def f0(x,sr):
    fs=[]
    n=int(.04*sr)
    for i in range(0,len(x)-n,n):
        w=x[i:i+n]
        if np.sqrt((w**2).mean())<.03: continue
        ac=np.correlate(w,w,'full')[n-1:]; lo,hi=int(sr/350),int(sr/70)
        k=lo+ac[lo:hi].argmax()
        if ac[k]>.5*ac[0]: fs.append(sr/k)
    return np.median(fs) if fs else 0, np.std(np.log2(fs))*12 if fs else 0
if sys.argv[1]=='try':
    for sid in range(t.num_speakers):
        a,sr=gen(S[3][1],sid); sf.write(f'voice/out/try{sid}.wav',a,sr); print(sid,round(len(a)/sr,2),f0(a,sr),flush=True)
else:
    sid=int(sys.argv[2]); sp=float(sys.argv[3])
    for k,x,g in S:
        a,sr=gen(x,sid,sp,24); sf.write(f'voice/out/{k}.wav',a,sr); print(k,round(len(a)/sr,2),len(x.split()),flush=True)
