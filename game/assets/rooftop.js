// Draw behind the transparent fighter canvas. All distances on the deck are world units.
function drawRooftop(ctx, w, h, floor, center, scale, pitch) {
  ctx.save();
  const noise = n => { const v = Math.sin(n * 78.233 + 13.7) * 43758.5453; return v - Math.floor(v); };
  function rect(x,y,width,height,color) {
    ctx.fillStyle=color;
    ctx.fillRect(x,y,width,height);
  }
  function gradient(top,bottom,a,b) {
    const paint=ctx.createLinearGradient(0,top,0,bottom);
    paint.addColorStop(0,a);
    paint.addColorStop(1,b);
    return paint;
  }
  const depth=scale*Math.sin(pitch);
  const lip=floor-3.6*depth;
  rect(0,0,w,h,gradient(0,h,'#677f95','#ebc49e'));
  // Each skyline has its own travel and apparent size.
  function skyline(factor,spacing,body,side,glass) {
    const unit=scale*factor;
    const base=lip+.1*scale;
    for(let i=Math.floor((center-w/(2*unit))/spacing)-1;
        i<=Math.ceil((center+w/(2*unit))/spacing);i++) {
      const left=w/2+(i*spacing-center)*unit;
      const width=(spacing-.18)*unit;
      const height=(2.6+noise(i+factor)*5.5)*unit;
      const top=base-height;
      rect(left,top,width,height,body);
      rect(left+width*.8,top,width*.2,height,side);
      rect(left+width*.15,top-.24*unit,width*.65,.24*unit,side);
      if(noise(i)>.64)rect(left+width*.59,top-1.1*unit,.035*unit,unit,side);
      ctx.fillStyle=glass;
      for(let y=top+.23*unit;y<base;y+=.48*unit)
        for(let col=0;col<4;col++)
          ctx.fillRect(left+(.08+.18*col)*width,y,.09*width,.19*unit);
    }
  }
  skyline(.19,2.4,'#a2aab0','#939da6','#b7bdbe');
  skyline(.38,2.9,'#75838d','#667681','#99a6aa');
  const screen=x=>w/2+(x-center)*scale;
  const leftWorld=center-w/(2*scale),rightWorld=center+w/(2*scale);
  // Rooftop utility housings with louvres and copper exhaust stacks.
  for(let i=Math.floor(leftWorld/6)-1;i<=Math.ceil(rightWorld/6);i++){
    const x=screen(i*6+.8), y=lip-.24*scale;
    rect(x,y-.62*scale,1.35*scale,.62*scale,'#576467');
    rect(x-.04*scale,y-.66*scale,1.43*scale,.07*scale,'#9baba9');
    for(let j=0;j<5;j++)rect(x+.1*scale,y-(.51-j*.085)*scale,.86*scale,.032*scale,'#37494f');
    rect(x+1.6*scale,y-.95*scale,.16*scale,.95*scale,'#876e60');
    rect(x+1.55*scale,y-.99*scale,.26*scale,.06*scale,'#515a59');
  }
  rect(0,lip-.25*scale,w,.26*scale,'#596267');
  rect(0,lip-.26*scale,w,.045*scale,'#b1aaa0');
  rect(0,lip,w,Math.max(0,h-lip),gradient(lip,Math.max(lip+1,h),'#89877e','#55585b'));
  // Staggered concrete panels, recessed joints and small aggregate marks.
  for(let row=0;lip+row*2*depth<h;row++){
    const y=lip+row*2*depth, stagger=row%2*1.25;
    rect(0,y,w,.012*scale,'#646764');
    rect(0,y+.012*scale,w,.009*scale,'#a19d91');
    for(let i=Math.floor((leftWorld-stagger)/2.5)-1;i<=Math.ceil((rightWorld-stagger)/2.5);i++){
      const x=screen(i*2.5+stagger);
      rect(x,y,.012*scale,2*depth,'#606562');
      for(let j=0;j<7;j++){
        const key=row*71+i*19+j;
        rect(x+noise(key)*2.5*scale,y+noise(key+1)*2*depth,.03*scale,.012*scale,'rgba(49,52,48,.20)');
      }
    }
  }
  ctx.restore();
}
