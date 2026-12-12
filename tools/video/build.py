import subprocess, json, os
# Builds Selo_demo.mp4 from 1280x720 screenshots of each guided-demo step. Set FRAMES_DIR and the frame names below before running.
from PIL import Image, ImageDraw, ImageFont
import qrcode
P='/tmp/claude-tool-results/4f2c2764-8b67-5fe4-8d59-a05cc7d2165b/mcp-remote-browser-blob-'
frames=['1797079216790-a8gd7n-92d6614a','1797079225617-uejmoe-ff826bea','1797079233768-4z8ppj-8ad2c815','1797079241070-dg0h6g-2647f7e8','1797079248888-2tqo74-888e5c7e','1797079257066-vvq0rj-875c7979','1797079338832-4hul7k-2156e479','1797079345236-6o6nbi-b279570d','1797079351690-hjgf8q-472ab27c','1797079357855-kkscp6-e8c23eb8','1797079364246-wn1kx7-7838abb3','1797079370551-dsry0o-0fe64f7b','1797079382630-4jq9co-bf52a221','1797079388055-9x9fge-d981b744']
dw=[10.81,10.7,11.03,9.71,8.17,10.48,10.15,8.445,7.895,8.72,10.645,9.875,10.645,10.37]
NAVY=(27,43,77); INK=(30,41,59); MUTED=(90,104,128); BG=(246,247,251); GOLD=(201,138,20)
serif=lambda s: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf',s)
sans=lambda s,w='Regular': ImageFont.truetype(f'/usr/share/fonts/opentype/inter/Inter-{w}.otf',s)
def center(d,y,t,f,fill):
    w=d.textlength(t,font=f); d.text(((1280-w)/2,y),t,font=f,fill=fill)
im=Image.new('RGB',(1280,720),BG); d=ImageDraw.Draw(im)
d.rectangle([0,0,1280,10],fill=GOLD)
center(d,200,'Selo',serif(96),NAVY)
center(d,330,"A guard for Goa's land records",sans(36,'Medium'),INK)
center(d,400,"Goa Buildathon '27  ·  Team Git push  ·  Chennai Institute of Technology",sans(24),MUTED)
center(d,560,'Concept prototype. Every person, firm, deed and record shown is fictional.',sans(20),MUTED)
center(d,592,'Selo is not used by the Government of Goa.',sans(20),MUTED)
im.save('title.png')
im=Image.new('RGB',(1280,720),BG); d=ImageDraw.Draw(im)
d.rectangle([0,0,1280,10],fill=GOLD)
d.text((110,170),'Selo flags, holds and explains.',font=serif(40),fill=NAVY)
d.text((110,240),'People decide title.',font=serif(40),fill=NAVY)
d.text((110,350),'Try the guided demo yourself',font=sans(28,'Medium'),fill=INK)
d.text((110,395),'selo-chi.vercel.app/?tour=1',font=sans(34,'SemiBold'),fill=NAVY)
d.text((110,470),"Team Git push  ·  Goa Buildathon '27",font=sans(22),fill=MUTED)
q=qrcode.make('https://selo-chi.vercel.app/?tour=1',box_size=10,border=2).convert('RGB').resize((280,280),Image.NEAREST)
im.paste(q,(900,170))
d.text((915,465),'Scan for the guided demo',font=sans(20),fill=MUTED)
im.save('end.png')
clips=[('title.png',4.5)]+[(P+f+'.jpg',t) for f,t in zip(frames,dw)]+[('end.png',7)]
X=0.5
args=['ffmpeg','-y']
for f,t in clips: args+=['-loop','1','-t',str(t),'-i',f]
fl=[f'[{i}:v]scale=1280:720,setsar=1,fps=30,format=yuv420p[v{i}]' for i in range(len(clips))]
prev='v0'; off=0
for i in range(1,len(clips)):
    off+=clips[i-1][1]-X
    out=f'x{i}'
    fl.append(f'[{prev}][v{i}]xfade=transition=fade:duration={X}:offset={off:.3f}[{out}]')
    prev=out
args+=['-filter_complex',';'.join(fl),'-map',f'[{prev}]','-c:v','libx264','-preset','medium','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart','Selo_demo.mp4']
subprocess.run(args,check=True,stderr=subprocess.DEVNULL)
