import json,numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt,fftconvolve
SR=44100; TL=json.load(open('src/timeline.json')); D=TL['dur']; N=int(D*SR); C={c['id']:c for c in TL['cues']}; rs=np.random.default_rng(4)
def filt(x,f,k='low',o=2): return sosfilt(butter(o,f,k,fs=SR,output='sos'),x,axis=0)
voice=np.zeros(N)
for c in TL['cues']:
    a,_=sf.read(f"voice/out/{c['id']}.wav"); i=int(c['a']*SR); voice[i:i+len(a)]+=a[:N-i]
voice=filt(voice,70,'high'); voice/=np.abs(voice).max()
mus=np.zeros((N,2)); fx=np.zeros((N,2))
def put(b,x,t,g=1,pan=0):
    i=int(t*SR)
    if i<0 or i>=N: return
    x=x[:N-i]; b[i:i+len(x),0]+=x*g*np.sqrt((1-pan)/2); b[i:i+len(x),1]+=x*g*np.sqrt((1+pan)/2)
hz=lambda m:440*2**((m-69)/12)
def env(n,a,r): 
    e=np.ones(n); A=int(a*SR); R=int(r*SR); e[:A]=np.sin(np.linspace(0,np.pi/2,A))**2; e[-R:]=np.cos(np.linspace(0,np.pi/2,R))**2; return e
def pad(m,d):
    n=int(d*SR); t=np.arange(n)/SR; y=0
    for det in (-.06,.05): y=y+sum(np.sin(2*np.pi*hz(m+det)*k*t+rs.random()*6)/k**1.9 for k in (1,2,3,4,5))
    return y*env(n,1.1,1.4)*(1+.12*np.sin(2*np.pi*.23*t))
def pluck(m,v=1):
    n=int(1.5*SR); t=np.arange(n)/SR; f=hz(m); return v*(np.sin(2*np.pi*f*t+1.6*np.exp(-t*7)*np.sin(2*np.pi*f*2*t))*np.exp(-t*3.6)+.25*np.sin(2*np.pi*f*3*t)*np.exp(-t*9))*np.minimum(1,t/.004)
CH=[[50,57,62,66,69],[47,54,62,66,69],[43,55,59,62,69],[45,52,59,64,69]]; B=.4; bar=8*B; k=0; t=0
while t<D:
    c=CH[k%4]
    for j,m in enumerate(c): put(mus,pad(m,bar+1.3),t-.0,.055 if j else .1,(j-2)*.3)
    pat=[1,3,4,2,3,4,2,3] if k%2 else [1,2,3,4,3,2,4,3]
    for i,p in enumerate(pat):
        if k<1: continue
        put(mus,pluck(c[p]+12,.8 if i%4==0 else .5),t+i*B,.1,np.sin(k*2+i)*.5)
    if k>=4:
        for b in (0,4):
            n=int(.35*SR); q=np.arange(n)/SR; put(mus,np.sin(2*np.pi*(48*q+22*(1-np.exp(-q*28))/28*1.6))*np.exp(-q*9),t+b*B,.26)
        for i in range(1,8,2):
            n=int(.06*SR); put(mus,filt(rs.normal(size=n),7000,'high')*np.exp(-np.arange(n)/SR*70),t+i*B,.035,.3)
    t+=bar; k+=1
ir=rs.normal(size=(int(1.8*SR),2))*np.exp(-np.arange(int(1.8*SR))/SR*3.2)[:,None]; ir=filt(ir,3800); ir/=np.sqrt((ir**2).sum(0))
rev=lambda x,w:x+w*np.stack([fftconvolve(x[:,i],ir[:,i])[:N] for i in (0,1)],1)
mus=rev(filt(mus,5200),.35)
def whoosh(d=.9):
    n=int(d*SR); u=np.linspace(0,1,n); x=rs.normal(size=n); return (filt(x,900)*(1-u)+filt(x,2600)*u*.5)*np.sin(np.pi*u)**2
def ring(d=1.0):
    n=int(d*SR); t=np.arange(n)/SR; s=np.zeros(n)
    for i,m in enumerate([76,80,83,80,76,80,83,88]):
        j=int(i*.11*SR); q=np.arange(n-j)/SR; s[j:]+=(np.sin(2*np.pi*hz(m)*q)+.3*np.sin(4*np.pi*hz(m)*q))*np.exp(-q*14)*np.minimum(1,q/.003)
    return s
def ping(f,d=.7,dec=7): t=np.arange(int(d*SR))/SR; return np.sin(2*np.pi*f*t)*np.exp(-t*dec)*np.minimum(1,t/.006)
for t in (3.2,4.45): put(fx,ring(),t,.12,.2)
for k in ('s2a','s3a','s4a','s5a','s6a','s7a','s8a','s9a','s10a','s11a','s12a'): put(fx,whoosh(),C[k]['a']-.55,.3)
for i in range(4): put(fx,ping(520-i*0,.8,5),C['s3a']['a']-.7+i,.05*(1-.18*i),-.3)
for i in range(16): put(fx,ping([1320,1760][i*7%5%2],.08,60),C['s2b']['a']+3.6+i*.11,.05,(i%5-2)*.2)
for i in range(9): put(fx,ping(hz([62,66,69][i%3]+12),.4,10),C['s5b']['a']-.05+i*.12,.045,(i%3-1)*.6)
a=C['s7b']['a']-.12; put(fx,ping(hz(81),.9,6),a+2.15,.12); put(fx,ping(hz(86),1.1,5),a+2.28,.12); put(fx,ping(hz(74),1,5),a+4.2,.1)
a=C['s8a']['a']
for i in range(3): put(fx,ping(700,.7,6),a+i*.9,.07,-.4); 
put(fx,ping(hz(86),.5,9),a+3.1,.09,.2); put(fx,ring(),a+5.7,.13,.2); 
a=C['s9b']['a']+2.6; put(fx,ping(hz(74),.5,8),a-.1,.1,-.5); put(fx,ping(hz(81),.8,6),a+.08,.12,.5)
for i,m in enumerate((74,78,81,86)): put(fx,ping(hz(m),1.6,3),C['s12b']['b']+.25+i*.13,.08,(i-1.5)*.3)
fx=rev(fx,.25)
lv=np.sqrt(filt(voice**2,3)[:N].clip(0)); duck=1-.55*np.clip(lv/.06,0,1); duck=filt(duck,3)
rms=lambda x:np.sqrt((x**2).mean()); mus*=.045/rms(mus)
mix=voice[:,None]*.8+mus*duck[:,None]+fx*.8
n=int(1.6*SR); mix[-n:]*=np.linspace(1,0,n)[:,None]**1.2; m=int(.4*SR); mix[:m]*=np.linspace(0,1,m)[:,None]
sf.write('build/mix.wav',mix/np.abs(mix).max()*.9,SR); active=lv>.03
print('voice rms',rms(voice[active]*.8),'music under voice',rms((mus*duck[:,None])[active]),'gaps',rms((mus*duck[:,None])[~active]))
