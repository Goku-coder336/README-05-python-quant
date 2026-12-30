"""Write the word-by-word captions into index.html from words.json (Whisper timings).
Words that open a phrase are snapped to the measured speech onset, because Whisper drifts after long pauses."""
import json,re
w=json.load(open("words.json"))
onset={0:.30,4:3.52,7:5.91,10:6.84,13:9.42,22:13.25,26:21.17,30:23.00}
for i,s in onset.items(): w[i][1]=s
groups=[(0,4,2.95,96),(4,7,5.6,96),(7,13,8.45,96),(13,17,10.3,96),(17,22,12.7,96),(22,26,15.9,96),(26,30,22.9,96),(30,33,25,104)]
html=[];js=[]
for g,(a,b,end,size) in enumerate(groups):
    st=0 if g==0 else round(w[a][1]-.05,2)
    spans=" ".join(f'<span id="w{i}">{w[i][0]}</span>' for i in range(a,b))
    html.append(f'      <div id="cap{g}" class="clip cap" data-start="{st}" data-duration="{round(end-st,2)}" data-track-index="2" style="font-size:{size}px"><p>{spans}</p></div>')
    js+= [[f"#w{i}",round(w[i][1]-.03,2), round((w[i+1][1] if i+1<b else w[i][2]+.25),2)] for i in range(a,b)]
s=open("index.html").read()
s=re.sub(r"(<!--CAPS-->).*?(<!--/CAPS-->)",lambda m:m[1]+"\n"+"\n".join(html)+"\n      "+m[2],s,flags=re.S)
s=re.sub(r"(/\*WORDS\*/).*?(/\*END\*/)",lambda m:m[1]+json.dumps(js)+m[2],s,flags=re.S)
open("index.html","w").write(s)
