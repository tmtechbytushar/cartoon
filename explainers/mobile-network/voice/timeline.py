import json,soundfile as sf
S=json.load(open('voice/script.json')); t=0.7; o=[]
for k,x,g in S:
    d=sf.info(f'voice/out/{k}.wav').duration; o.append(dict(id=k,text=x,a=round(t,3),b=round(t+d,3))); t+=d+g
json.dump(dict(cues=o,dur=round(t,2)),open('src/timeline.json','w'),indent=0); print(t); [print(c['id'],c['a'],c['b']) for c in o]
