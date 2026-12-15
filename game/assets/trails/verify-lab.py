"""Test the public playlist controls, skipping repeated GPU work during fast-forward."""
from browser import b, p, f, pw, json, Path

try:
    p.evaluate("""()=>{
     window.requestAnimationFrame=()=>0;
     const child=$('game').contentWindow;
     window.seen=[];
     const original=child.lab.attack;
     child.lab.attack=()=>{
      original();
      seen.push([+$('fighter').value,+$('attack').value,child.fx.options.enabled,child.lab.state().active])
     };
     $('roster').click()
    }""")
    p.wait_for_function('seen.length>0',timeout=90000)
    f.evaluate("""()=>{
      renderer3.render=()=>fx.update(last,camera3)
    }""")
    result=p.evaluate("""async()=>{
      let time=performance.now();
      for(let j=0;j<18000;j++){
       if(j%100===0||!api().state().ready)await new Promise(r=>setTimeout(r,30));
       advance(time+=40);
       if(seen.length>=128&&!api().state().active)break
      }
      return seen
    }""")
    expected=[[i,k,on,True] for i in range(8) for k in range(8) for on in (False,True)]
    print(len(result), result==expected, result[:4],result[-4:],flush=True)
    assert result==expected
    Path('roster/playlist.json').write_text(json.dumps(result))
finally:
    b.close()
    pw.stop()
