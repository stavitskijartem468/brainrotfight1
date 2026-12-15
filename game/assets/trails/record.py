"""Capture matched frames from the isolated quality lab, one game tick per pair."""
import sys
import base64
import io
import json
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
out = root / 'roster'
engine = (root.parent/'lab/engine.js').read_text()
# Reuse the opaque pass and depth buffer for a second, trail-only draw.
engine = engine.replace('render(S,C);c.drawImage(R.domElement,0,0);', '''
   const showTrail=trails.group.visible;
   trails.group.visible=false;
   render(S,C);
   trails.group.visible=showTrail;
   const source=window.sourceFrame??=document.createElement('canvas');
   if(source.width!==w||source.height!==H){source.width=w;source.height=H}
   const context=source.getContext('2d');
   context.drawImage(v,0,0);
   context.drawImage(R.domElement,0,0);
   if(showTrail){
    const previous=R.autoClear;
    R.autoClear=false;
    try{render(trails.group,C)}finally{R.autoClear=previous}
   }
   c.drawImage(R.domElement,0,0);
''')
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
def decode(s):
    return Image.open(io.BytesIO(base64.b64decode(s))).convert('RGB')

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-gl=angle','--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-webgl'])
    page=browser.new_page(viewport={'width':1100,'height':920})
    page.route('**/lab/engine.js',lambda route:route.fulfill(body=engine,content_type='application/javascript'))
    page.on('pageerror',lambda e: print(e,flush=True))
    page.goto('http://127.0.0.1:8765/trails/')
    page.wait_for_function("document.getElementById('status')?.innerText.includes('calls')",timeout=120000)
    f=page.frames[-1]
    f.evaluate("""()=>{
      window.ui=k=>parent.document.getElementById(k);
      window.capture=()=>{
       lab.tick(1/30);
       const view=ui('view'), w=view.width,h=view.height;
       sourceFrame.getContext('2d').drawImage(sparkCanvas,0,0,w,h);
       const a=sourceFrame.getContext('2d').getImageData(0,0,w,h).data;
       const b=view.getContext('2d').getImageData(0,0,w,h).data;
       let area=0;
       for(let j=0;j<a.length;j+=4)if(Math.abs(a[j+1]-b[j+1])>=4)area++;
       const jpeg=c=>c.toDataURL('image/jpeg',.965).split(',')[1];
       return [jpeg(sourceFrame),area?jpeg(view):null,area,lab.state().active,renderer3.getContext().getError()]
      }
    }""")
    for i in [7,3,2,6,5,4,0,1]:
        path=out/f'{i+1}.mp4'
        if len(sys.argv)>1:
            if str(i+1) not in sys.argv[1:]:continue
        elif path.exists() and (out/f'{i+1}.json').exists():continue
        f.evaluate("""async i=>{
          ui('fighter').value=i;ui('target').value=i===0?3:0;
          ui('layout').value='one';ui('arena').value='base';lab.reset();await lab.show('E')
        }""",i)
        video=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','760x468','-r','30','-i','-','-c:v','libx264','-threads','2','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',str(path)],stdin=subprocess.PIPE)
        results={}
        for k in range(8):
            code=str(i+1)+('s' if k>=4 else 'b')+str(k%4+1)
            name=f.evaluate("""k=>{lab.reset();ui('attack').value=k;lab.attack();return ui('attack').selectedOptions[0].text}""",k)
            frames=[]
            for n in range(150):
                before,after,area,active,err=f.evaluate('capture()')
                assert not err,err
                frames.append((before,after or before,area))
                if not active:break
            results[code]=[r[2] for r in frames]
            peak=max(range(len(frames)),key=lambda j:frames[j][2])
            print(code,name,len(frames),peak,frames[peak][2],flush=True)
            decode(frames[peak][1]).save(out/(code+'.jpg'),quality=94)
            for view in (0,1):
                for n,row in enumerate(frames):
                    img=Image.new('RGB',(760,468),'#101824')
                    img.paste(decode(row[view]),(0,40))
                    d=ImageDraw.Draw(img)
                    d.text((14,9),code+'   '+name,font=font,fill='white')
                    label='Без дымки' if not view else ('Дымка · 24%' if max(results[code]) else 'Без видимого следа')
                    d.text((746,9),label,font=font,fill='#98e6dc',anchor='ra')
                    video.stdin.write(img.tobytes()*(9 if n in [0,len(frames)-1] else 1))
        video.stdin.close()
        assert video.wait()==0
        (out/f'{i+1}.json').write_text(json.dumps(results,indent=1))
    browser.close()
