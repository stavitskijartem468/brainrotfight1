"""Directed checks for misses, command cancellation and release during ballet attacks."""
from pathlib import Path
import json,shutil
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport=dict(width=480,height=270))
    page.goto('http://localhost:8033/')
    page.add_script_tag(url='/timing/engine.js')
    page.evaluate('timingReady')
    rows=page.evaluate("""()=>{
     const results=[];
     for(const fps of [30,60]){
      function check(k,input,release,kind){
       timing.reset({i:4,j:0,gap:.03,k,fps,input,defense:k===4?'down':'jump',probe:true},true);
       const falling=[];
       for(let f=1;f<=fps*2;f++){
        if(f===release)zone=Zone.neutral;
        timing.advance();
        if(falls[id])falling.push([f,falls[id].initial,falls[id].time]);
       }
       const log=timing.snapshot().events;
       const get=type=>log.filter(e=>e.type===type).map(e=>e.frame);
       const hits=get('Contact'),resets=get('Combo Reset'),locks=get('Input Lock'),cancels=get('Jump Cancel');
       results.push({fps,k,kind,input,release,hits,resets,locks,cancels,falling});
       return hits;
      }
      const beats=check(4,null,null,'idle');
      for(const f of beats.slice(0,2))check(4,1,f+1,'release after '+f);
      const turns=check(7,null,null,'idle');
      for(const f of turns.slice(1)){
       check(7,f-Math.round(.08*fps),null,'preparation '+f);
       check(7,f-Math.round(.16*fps),null,'air '+f);
      }
     }
     return results;
    }""")
    Path(__file__).with_name('scenarios.json').write_text(json.dumps(rows,indent=2))
    for row in rows:
        assert row['hits']==row['resets'],row
        if row['k']==4:
            assert row['locks']==row['hits'],row
            if row['release']:assert row['hits'][0]>=row['release'],row
        else:
            assert not row['locks'],row
            if row['kind'].startswith('air'):
                times=[f[2] for f in row['falling']]
                assert times and all(t<u for t,u in zip(times,times[1:])),row
            if row['input']:assert int(row['kind'].split()[-1]) in row['cancels'],row
    browser.close()
