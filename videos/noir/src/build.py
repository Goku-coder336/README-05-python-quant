"""Builds the two HyperFrames projects (../last-biscuit, ../two-percent) from the shared noir kit."""
import json,os,re,shutil,subprocess,html
W=json.load(open("words.json"))
EP={
 "last-biscuit":dict(js="biscuit.js",title="The Last Biscuit",dur=31.5,music="music1",
  vo=dict(b1=.5,b2=3.1,b3=6.15,b4=8.6,b5=10.25,b6=11.9,b7=13.5,b8=14.8,b9=17.75,b10=19.4,b11=22.5,b12=26.75,b13=29.7),
  fx=[("rain",0,2.9,.35),("thunder",1.98,2.6,.4),("sting",5.45,.9,.0),("slam",6.28,.45,.6),("slam",6.73,.45,.6),("slam",7.18,.8,.6),("smash",16.98,1.4,.6),("meow",18.45,.75,.45),("sting",25.35,1.35,.36),("crunch",28.3,1.5,.7),("slam",29.62,.8,.9)]),
 "two-percent":dict(js="battery.js",title="Two Percent",dur=31.5,music="music2",
  vo=dict(p1=.75,p2=3.9,p3=6.6,p4=8.95,p5=11.75,p6=13.4,p7=15.4,p8=17.45,p9=19.75,p10=21.9,p11=24.0,p12=26.2,p13=27.95),
  fx=[("beep",.05,1,.3),("rain",0,3.6,.25),("rain",6.4,2,.35),("thunder",7.98,2.4,.35),("drawer",8.45,1.8,.5),("clunk",14.95,.6,2.6),("clunk",17.05,.6,2.6),("click",19.3,.6,2.2),("sting",25.6,2.2,.36),("down",28.95,1.6,.3),("rain",27.6,3.9,.35),("slam",29.97,.8,.9)]),
}
for name,e in EP.items():
    P="../"+name; A=P+"/assets"; shutil.rmtree(A,ignore_errors=True); os.makedirs(A)
    for x in ("fonts/bangers-latin-400-normal.woff2","fonts/comic-neue-latin-700-normal.woff2","gsap.min.js"): shutil.copy(x,A)
    for x in {e["music"],*e["vo"],*(q[0] for q in e["fx"])}: shutil.copy(f"audio/{x}.mp3",A)
    for x in e["vo"]:  # bring every spoken line to the same speech level
        r=subprocess.run(["ffmpeg","-hide_banner","-i",f"audio/{x}.mp3","-af","silenceremove=stop_periods=-1:stop_duration=0.1:stop_threshold=-40dB,volumedetect","-f","null","-"],capture_output=True,text=True).stderr
        gain=-18-float(re.search(r"mean_volume: ([-\d.]+)",r)[1])
        subprocess.run(["ffmpeg","-y","-v","error","-i",f"audio/{x}.mp3","-af",f"volume={gain:.1f}dB,alimiter=limit=0.8:level=false","-b:a","160k",f"{A}/{x}.mp3"],check=True)
    caps=[];js=[];aud=[];ks=list(e["vo"]);nid=0
    for i,k in enumerate(ks):
        t0=e["vo"][k];ws=W[k]["words"];end=t0+ws[-1][2]+.55
        if i+1<len(ks): end=min(end,e["vo"][ks[i+1]]-.06)
        sp=[]
        for j,(w,a,b) in enumerate(ws):
            nid+=1;sp.append(f'<span id="w{nid}">{html.escape(w)}</span>')
            js.append([f"#w{nid}",round(max(0,t0+a-.03),2),round(t0+(ws[j+1][1] if j+1<len(ws) else b+.12),2)])
        st=round(t0-.08,2)
        caps.append(f'    <div id="cap-{k}" class="clip cap {"nar" if W[k]["who"]=="N" else "say"}" data-start="{st}" data-duration="{round(end-st,2)}" data-track-index="2"><p>{" ".join(sp)}</p></div>')
        aud.append(f'    <audio id="vo-{k}" src="assets/{k}.mp3" data-start="{t0}" data-track-index="10" data-volume="1"></audio>')
    lanes=[]
    for i,(x,s,du,v) in enumerate(q for q in e["fx"] if q[3]>0):
        L=next((l for l in range(len(lanes)) if lanes[l]<=s),None)
        if L is None: lanes.append(0);L=len(lanes)-1
        lanes[L]=s+du
        aud.append(f'    <audio id="fx{i}-{x}" src="assets/{x}.mp3" data-start="{s}" data-duration="{du}" data-track-index="{12+L}" data-volume="{v}" data-fade-out="0.15"></audio>')
    aud.append(f'    <audio id="music" src="assets/{e["music"]}.mp3" data-start="0" data-duration="{e["dur"]}" data-track-index="11" data-volume="0.17" data-fade-out="1"></audio>')
    NL="\n"
    open(P+"/art.js","w").write("(function () {\n"+open("noir.js").read()+f'const CUE = {json.dumps(e["vo"])}, DUR = {e["dur"]};\n'+open(e["js"]).read()+"})();\n")
    open(P+"/index.html","w").write(f'''<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<title>{e["title"]}</title>
<script src="assets/gsap.min.js"></script>
<script src="art.js"></script>
<style>
  @font-face {{ font-family: "Bangers"; font-weight: 400; src: url("assets/bangers-latin-400-normal.woff2") format("woff2"); }}
  @font-face {{ font-family: "Comic Neue"; font-weight: 700; src: url("assets/comic-neue-latin-700-normal.woff2") format("woff2"); }}
  * {{ margin: 0; box-sizing: border-box; }}
  #root {{ position: relative; width: 1080px; height: 1920px; overflow: hidden; background: #07070D; }}
  #art {{ position: absolute; inset: 0; width: 1080px; height: 1920px; }}
  .cap {{ position: absolute; left: 124px; top: 280px; width: 760px; height: 260px; text-align: center; font: 700 70px/1.12 "Comic Neue"; }}
  .cap p {{ position: absolute; left: 50%; bottom: 14px; translate: -50% 0; width: max-content; max-width: 756px; padding: 16px 34px 18px; text-wrap: balance; color: #07070D; border: 8px solid #07070D; }}
  .nar p {{ background: #FFC64D; box-shadow: 12px 12px 0 #07070D; }}
  .say p {{ background: #FFFFFF; border-radius: 48px; }}
  .cap span {{ display: inline-block; opacity: 0; }}
</style>
</head>
<body>
  <div id="root" data-composition-id="main" data-start="0" data-duration="{e["dur"]}" data-width="1080" data-height="1920">
    <svg id="art" viewBox="0 0 1080 1920" data-layout-ignore></svg>
{NL.join(caps)}
{NL.join(aud)}
    <span style="font-family: Bangers; position: absolute; opacity: 0" data-layout-ignore aria-hidden="true">.</span>
  </div>
  <script>
    const WORDS = {json.dumps(js)};
    const tl = gsap.timeline({{ paused: true }}), svg = document.getElementById("art");
    // A setter-driven tween: the art redraws whenever the timeline is sought.
    const film = {{ _t: 0, get t() {{ return this._t; }}, set t(v) {{ this._t = v; window.drawArt(svg, v); }} }};
    film.t = 0;
    tl.fromTo(film, {{ t: 0 }}, {{ t: {e["dur"]}, duration: {e["dur"]}, ease: "none" }}, 0);
    for (const [id, a, b] of WORDS) {{
      tl.fromTo(id, {{ opacity: 0, scale: 1.35, color: "#B3121A" }}, {{ opacity: 1, scale: 1, duration: 0.1, ease: "power2.out" }}, a);
      tl.to(id, {{ color: "#07070D", duration: 0.08 }}, b);
    }}
    window.__timelines = window.__timelines || {{}};
    window.__timelines["main"] = tl;
  </script>
</body>
</html>
''')
