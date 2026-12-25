// canvas.dots: a dot picture in the empty left column of "About us" and "Questions people ask".
// Two sketches to choose between, picked with the address: ?dots=gather or ?dots=ripple (without it nothing shows).
//  gather: loose dots drift, and as the section comes up the screen they gather into a shape (the map of Romania, a question mark).
//  ripple: a quiet grid of dots that swells slowly and ripples out from under the cursor.
{
const mode=new URLSearchParams(location.search).get("dots");
if(mode==="gather"||mode==="ripple"){
document.documentElement.classList.add("dots-on");
const still=matchMedia("(prefers-reduced-motion: reduce)").matches;
const {hypot,max,min,sin,cos,sqrt,exp,PI,random}=Math,clamp=(v,a=0,b=1)=>max(a,min(b,v)),ease=t=>t*t*(3-2*t);
const NAVY="0,10,64";
// Romania's border, longitude and latitude, clockwise from the western tip
const RO=[[20.26,46.11],[20.7,46.17],[21.2,46.4],[21.6,46.95],[22.0,47.4],[22.4,47.75],[22.9,47.95],[23.5,48.0],[24.0,47.95],[24.6,47.95],[25.2,47.88],[26.0,47.98],[26.62,48.26],[27.3,47.65],[27.8,47.3],[28.2,46.9],[28.1,46.5],[28.2,46.0],[28.1,45.6],[28.2,45.47],[28.7,45.25],[29.4,45.42],[29.7,45.2],[29.6,44.8],[28.95,44.65],[28.8,44.3],[28.58,43.74],[28.0,43.75],[27.6,44.0],[27.26,44.12],[26.6,44.05],[25.97,43.88],[25.35,43.63],[24.8,43.7],[24.0,43.75],[23.3,43.82],[22.93,43.99],[22.6,44.2],[22.7,44.5],[22.45,44.65],[22.0,44.6],[21.4,44.78],[21.55,44.92],[21.4,45.2],[20.8,45.5],[20.5,45.88]];
// draws a shape into a w×h picture, filling about 82% of it
const SHAPES={
 romania(g,w,h){const k=cos(46*PI/180),xs=RO.map(p=>p[0]*k),ys=RO.map(p=>-p[1]),x0=min(...xs),x1=max(...xs),y0=min(...ys),y1=max(...ys),s=min(w*.86/(x1-x0),h*.82/(y1-y0)),ox=(w-(x1-x0)*s)/2,oy=(h-(y1-y0)*s)/2;
  g.beginPath();RO.forEach((p,i)=>{const x=ox+(p[0]*k-x0)*s,y=oy+(-p[1]-y0)*s;i?g.lineTo(x,y):g.moveTo(x,y)});g.closePath();g.fill()},
 question(g,w,h){const s=min(w,h)*.95;g.font=`800 ${s}px "Public Sans"`;g.textAlign="center";g.textBaseline="alphabetic";const m=g.measureText("?"),hh=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;g.fillText("?",w/2,(h-hh)/2+m.actualBoundingBoxAscent)}};
// even places inside a shape, about n of them, on rows shifted half a step
const places=(shape,w,h,n)=>{const c=document.createElement("canvas");c.width=w;c.height=h;const g=c.getContext("2d");g.fillStyle="#000";SHAPES[shape](g,w,h);const d=g.getImageData(0,0,w,h).data,at=(x,y)=>d[((y|0)*w+(x|0))*4+3]>128;
 let fill=0;for(let y=0;y<h;y+=3)for(let x=0;x<w;x+=3)if(at(x,y))fill++;const s=3*sqrt(fill/n),out=[];
 for(let r=0,y=s/2;y<h;r++,y+=s*.866)for(let x=(r&1?s/2:0)+s/4;x<w;x+=s)if(at(x,y))out.push([x,y]);
 for(let i=out.length-1;i>0;i--){const j=random()*(i+1)|0;[out[i],out[j]]=[out[j],out[i]]}return out};

document.querySelectorAll("canvas.dots").forEach(el=>{
 const g=el.getContext("2d"),sec=el.closest("section");let w=0,h=0,q=1,seen=false,last=0,dots=[],ripples=[],ptr=null,lastDrop=0,auto=2000;
 const fit=()=>{const b=el.getBoundingClientRect();if(!b.width)return;w=b.width;h=b.height;q=min(devicePixelRatio||1,2);el.width=w*q;el.height=h*q;g.setTransform(q,0,0,q,0,0);make()};
 const make=()=>{
  if(mode==="gather"){const N=Math.round(clamp(w*h/260,350,1100)),P=places(el.dataset.shape,Math.round(w),Math.round(h),N);
   dots=Array.from({length:N},(_,i)=>{const t=P.length?P[i%P.length]:[w/2,h/2],dup=i>=P.length;return{tx:t[0]+(dup?(random()-.5)*3:0),ty:t[1]+(dup?(random()-.5)*3:0),sx:random()*w,sy:random()*h,a:random()*PI*2,f:.4+random()*.8,d:random(),r:1.4+random()*.9}})}
  else{const S=16;dots=[];for(let y=S/2;y<h;y+=S)for(let x=S/2;x<w;x+=S)dots.push({x,y})}};
 const drop=(x,y,big)=>{ripples.push({x,y,t:0,a:big?1:.45});if(ripples.length>14)ripples.shift()};
 sec.addEventListener("pointermove",e=>{const b=el.getBoundingClientRect();ptr=[e.clientX-b.left,e.clientY-b.top];const now=performance.now();if(mode==="ripple"&&now-lastDrop>90){lastDrop=now;drop(ptr[0],ptr[1],false)}});
 sec.addEventListener("pointerdown",e=>{if(mode!=="ripple")return;const b=el.getBoundingClientRect();drop(e.clientX-b.left,e.clientY-b.top,true)});
 sec.addEventListener("pointerleave",()=>ptr=null);
 const draw=(time,dt)=>{g.clearRect(0,0,w,h);
  if(mode==="gather"){
   // how far the gathering has gone: none while the section is low on the screen, all of it once its picture is well up
   const b=el.getBoundingClientRect(),vh=innerHeight,p=still?1:clamp((vh*.95-b.top)/(vh*.55));
   for(const o of dots){const k=ease(clamp((p-o.d*.35)/.65)),dx=sin(time*.00025*o.f+o.a)*w*.06,dy=cos(time*.0002*o.f+o.a*1.3)*h*.06,sh=sin(time*.002*o.f+o.a)*.6,
    x=(o.sx+dx)*(1-k)+(o.tx+sh)*k,y=(o.sy+dy)*(1-k)+(o.ty+cos(time*.0017*o.f+o.a)*.6)*k,al=.18+.72*k;
    g.fillStyle=`rgba(${NAVY},${al.toFixed(3)})`;g.beginPath();g.arc(x,y,o.r*(.8+.35*k),0,PI*2);g.fill()}}
  else{
   if(!ptr&&!still&&(auto-=dt)<0){auto=2600+random()*2400;drop(w*(.2+.6*random()),h*(.2+.6*random()),false)}
   for(const r of ripples)r.t+=dt;ripples=ripples.filter(r=>r.t<3200);
   for(const o of dots){let px=0,py=0,lift=0;
    for(const r of ripples){const dx=o.x-r.x,dy=o.y-r.y,d=hypot(dx,dy)||1,R=r.t*.16,band=exp(-(((d-R)/22)**2))*r.a*(1-r.t/3200);px+=dx/d*band*7;py+=dy/d*band*7;lift+=band}
    const swell=.5+.5*sin(o.x*.018+o.y*.011-time*.0011)*sin(o.y*.014-time*.0007),s=1.1+swell*.9+lift*2.2,edge=ease(clamp(min(o.x,w-o.x,o.y,h-o.y)/(min(w,h)*.22))),al=clamp(.14+swell*.16+lift*.7)*edge;if(al<.01)continue; // the field fades out towards its edges, so it never reads as a box
   
    g.fillStyle=`rgba(${NAVY},${al.toFixed(3)})`;g.beginPath();g.arc(o.x+px,o.y+py,s,0,PI*2);g.fill()}}};
 const loop=now=>{const dt=last?min(64,now-last):16;last=now;if(seen&&w)draw(now,dt);requestAnimationFrame(loop)};
 new IntersectionObserver(es=>{seen=es[0].isIntersecting},{rootMargin:"120px"}).observe(el);
 new ResizeObserver(fit).observe(el);
 (document.fonts?document.fonts.load('800 100px "Public Sans"'):Promise.resolve()).then(()=>{fit();requestAnimationFrame(loop)});
})}
}
// canvas.shore: the top edge of the closing section is a moving wave, and over it lies the same dotted water as in the first
// section: round dots on a surface seen in perspective (smaller further away), the same size, the same long swells and ripple
// rings, each dot blinking the same way. Only the spheres are left out. The dots are thickest along the wave and thin out both
// ways: up into the bottom of the section above, and down through the whole closing section, fewest under its text and only a few flickering at its bottom. Their colours make a gradient across
// the edge: on the white above, medium blue at the wave turning light blue further up; on the medium blue below, light blue turning white further down.
document.querySelectorAll("canvas.shore").forEach(el=>{
 const still=matchMedia("(prefers-reduced-motion: reduce)").matches,{sin,cos,max,min,floor,round,hypot,exp,sqrt,PI}=Math,clamp=(v,a=0,b=1)=>max(a,min(b,v)),soft=v=>{v=clamp(v);return v*v*(3-2*v)};
 const g=el.getContext("2d"),MID="#1a2d94",WHITE=[255,255,255],SKY=[188,202,255],MIDC=[26,45,148],NAVY=[0,10,64];
 const rnd=n=>{const s=sin(n)*43758.5453;return s-floor(s)},mix=(a,b,t)=>a.map((v,i)=>round(v+(b[i]-v)*t));
 // the first section's water: grid step, camera tilt and distance, dot size, swells, blinking
 const ABOVE=0,STEP=21,TILT=.86,FAR=1150,DOT=1.45,ca=cos(TILT),sa=sin(TILT);
 const swells=[[540,1.25,9,.00042],[330,.75,6,.00058],[210,1.9,3.4,.00078],[135,1.05,1.6,.001]].map(([l,d,a,s])=>[cos(d)*2*PI/l,sin(d)*2*PI/l,a,s,2*PI/l]);
 const B=[0,32,8,40,2,34,10,42,48,16,56,24,50,18,58,26,12,44,4,36,14,46,6,38,60,28,52,20,62,30,54,22,3,35,11,43,1,33,9,41,51,19,59,27,49,17,57,25,15,47,7,39,13,45,5,37,63,31,55,23,61,29,53,21].map(v=>v/64);
 // the colour at a signed distance from the wave (negative above it, positive below)
 const TONES=Array.from({length:81},(_,i)=>{const d=i/40-1;const c=d<0?mix(MIDC,SKY,soft(-d/.8)):mix(SKY,WHITE,soft(d/.7));return `rgb(${c})`}); // above the wave (on white): medium blue turning light blue further up; below it (on medium blue): light blue turning white further down
 let w=0,h=0,h0=0,q=1,k=1,cx=0,cy=0,holes=[],seen=false,time=20000,last=0,dots=[],drops=[],next=0,rings=[],trail=[],pt=null,moved=0,armed=false,lastMove=0,lastPt=0;
 const see=(x,v,up)=>{const e=FAR/(FAR+v*sa-up*ca);return[cx+x*e*k,cy-(v*ca+up*sa)*e*k,e]};
 const sec=el.nextElementSibling;
 // the cursor on this water: as it moves it leaves a soft trail behind it, where the dots are nudged aside and lit a little and
 // settle back within about a second. Only when it slows down or stops, after moving a fair way, does one ripple ring start
 // there; a click starts a bigger one. Rings nudge the dots outwards as they pass (never making them bigger) and linger about 5 s.
 const local=e=>{const b=el.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;return x<0||x>w||y<0||y>h?null:[x,y]};
 const ring=(x,y,big)=>{rings.push({x,y,t:0,a:big?1:.6});if(rings.length>8)rings.shift()};
 addEventListener("pointermove",e=>{if(!seen||still)return;const p=local(e),now=performance.now();if(!p){pt=null;armed=false;return}
  if(pt){const d=hypot(p[0]-pt[0],p[1]-pt[1]),dt=max(1,now-lastMove),v=d/dt;moved+=d;if(moved>70)armed=true;
   if(armed&&v<.05&&now-lastMove<200){ring(p[0],p[1],false);armed=false;moved=0}} /* it has slowed right down: one ripple */
  if(now-lastPt>24){trail.push({x:p[0],y:p[1],t:0});if(trail.length>48)trail.shift();lastPt=now}
  pt=p;lastMove=now},{passive:true});
 addEventListener("pointerdown",e=>{const p=seen&&!still&&local(e);if(p){ring(p[0],p[1],true);armed=false;moved=0}},{passive:true});
 // the canvas reaches down to the bottom of the closing section, so its dots fill the whole background; the section itself stays where it was
 const fit=()=>{el.style.height="";el.style.marginBottom="";h0=el.clientHeight;
  if(sec){const H=sec.offsetHeight,M=parseFloat(getComputedStyle(el).marginBottom)||0;el.style.height=(h0+M+H)+"px";el.style.marginBottom=(-H)+"px"}
  w=el.clientWidth;h=el.clientHeight;q=min(devicePixelRatio||1,2);el.width=w*q;el.height=h*q;g.setTransform(q,0,0,q,0,0);
  // where the text and button sit, so fewer dots go under them
  const top=el.getBoundingClientRect().top;holes=sec?[...sec.querySelectorAll("h2,p,.actions")].map(n=>{const r=n.getBoundingClientRect();return[r.left-28,r.top-top-28,r.right+28,r.bottom-top+28]}):[];
  k=w>=960?1:.62;cx=w/2;cy=h0*.2;dots=[]; // the camera sees this band the way the first section sees the near half of its water, so the dots are as big and as far apart
  let e0=0,gy=0;for(let j=-80;j<80;j++){const v=j*STEP,[,Y,e]=see(0,v,0);if(e<=0||Y>h+40)continue;if(Y>h0){const [,Y2]=see(0,v+STEP,0);if(Y2<=h0){e0=e;gy=Y-Y2}continue}if(Y<-40)break;const n=Math.ceil((w/2+40)/(e*k*STEP))+1;
   for(let i=-n;i<=n;i++){const x=(i+(j&1)*.5)*STEP,r=rnd(i*127.1+j*311.7),r2=rnd(i*269.5+j*183.3),r3=rnd(i*61.7+j*97.9);
    dots.push({x,v,r,r2,rank:B[(j&7)*8+((i+400)&7)]*.8+r3*.2,t:1900+r2*2600,t2:300+r*520,every:9000+r2*9000,off:240+r3*300})}}
  // further down the closing section the dots keep the size and spacing they have at the bottom of the band, instead of growing
  // and spreading apart as they come closer
  if(e0&&gy>2){const gx=STEP*e0*k;let j=0;for(let Y=h0+gy*.5;Y<h+20;Y+=gy,j++)for(let i=-1;i*gx<w+gx;i++){const r=rnd(i*127.1+j*911.7),r2=rnd(i*269.5+j*483.3),r3=rnd(i*61.7+j*397.9);
   dots.push({flat:1,X:(i+(j&1)*.5)*gx,Y,z:e0,r,r2,rank:B[(j&7)*8+((i+400)&7)]*.8+r3*.2,t:1900+r2*2600,t2:300+r*520,every:9000+r2*9000,off:240+r3*300})}}};
 const flicker=p=>{if(still)return 1;const t=(time+p.r*p.every)%p.every;return t<p.off?max(0,1-t/80,(t-p.off+110)/110):1};
 // the edge of the closing section: a few slow swells of different lengths, travelling both ways
 const edge=(x,t,A)=>A*(.55*sin(x*.0062-t*.00055)+.3*sin(x*.0141+t*.00042+1.3)+.15*sin(x*.031-t*.0011+2.1));
 const draw=()=>{const t=time,base=h0*.4,A=min(h0*.06,34),upH=base-8,downH=h-base;
  g.clearRect(0,0,w,h);
  g.fillStyle=MID;g.beginPath();g.moveTo(0,h);for(let x=0;x<=w+8;x+=8)g.lineTo(x,base-edge(x,t,A));g.lineTo(w,h);g.closePath();g.fill();
  for(const p of dots){
   let X,Y,z,up=0,slope=0;
   if(p.flat){X=p.X+sin(t/p.t+p.r*40)*1.5;Y=p.Y+cos(t/(p.t*1.2)+p.r*70)*1.5+3*sin(p.X*.006-t*.0008);z=p.z;slope=.12*cos(p.X*.006+p.Y*.004-t*.0008)}else{
   let x=p.x,v=p.v;
   for(const [kx,kv,a,s,n] of swells){const f=p.x*kx+p.v*kv-t*s*2,si=sin(f),co=cos(f);up+=a*co;x-=a*.75*si*kx/n;v-=a*.75*si*kv/n;slope+=a*n*si}
   for(const d of drops){const r=hypot(p.x-d.x,p.v-d.v),tt=(t-d.t)/1000,f=r-tt*105,near=exp(-f*f/9000)*exp(-tt*.42)*min(1,tt*1.5)*d.a;if(near>.05){up+=near*cos(f*.062);slope+=near*.05*sin(f*.062)}}
   x+=sin(t/p.t+p.r*40)*1.5;v+=cos(t/(p.t*1.2)+p.r*70)*1.5;
   [X,Y,z]=see(x,v,up)}
   let lift=0;for(const r of rings){const dx=X-r.x,dy=Y-r.y,d=hypot(dx,dy)||1,band=exp(-(((d-r.t*.12)/16)**2))*r.a*(1-r.t/5500)**1.2;if(band>.01){X+=dx/d*band*6;Y+=dy/d*band*6;lift+=band}}
   for(const m of trail){const dx=X-m.x,dy=Y-m.y,d2=dx*dx+dy*dy;if(d2>10000)continue;const d=sqrt(d2)||1,f=exp(-d2/1530)*(1-m.t/1100)**2*.5;X+=dx/d*f*7;Y+=dy/d*f*7;lift+=f}
   if(X<-9||X>w+9||Y<-9||Y>h+9)continue;
   // how many dots there are: thickest at the wave, thinning out above and below
   const dy=Y-(base-edge(X,t,A));if(ABOVE===0&&dy<0)continue; /* ABOVE=0: no dots on the white above the wave (her trial, 25 Dec); set ABOVE=1 to bring them back */
   const dd=dy<0?dy/upH:dy/downH,near=holes.reduce((m,b)=>max(m,1-soft(hypot(max(b[0]-X,0,X-b[2]),max(b[1]-Y,0,Y-b[3]))/140)),0),dense=dy<0?1.05*(1-soft(-dd*1.05))**1.2:(.04+.06*(1-clamp(dd))+.92*(1-soft(clamp(dd)*.92)))*(1-.55*near)*(1-soft((dd-.85)/.12)); // below the wave: thinning smoothly all the way down, and gradually more towards the text (over 140px), reaching further down, and none in the last strip above the section's bottom edge
   if(dense<=p.rank)continue;const lit=flicker(p)*soft((dense-p.rank)/.04);if(lit<.02)continue;
   const blink=sin(t/p.t2+p.r*60)*sin(t/(p.t2*2.7)+p.r*25),alpha=(.5+slope*1.5+up*.008+blink*.24+lift*.4)*lit;if(alpha<.015)continue;
   const sz=max(1.7,DOT*2*z*k)*(1+blink*.14+max(0,up)*.012);
   g.globalAlpha=min(1,alpha);g.fillStyle=TONES[round((clamp(dd,-1,1)+1)*40)];g.beginPath();g.arc(X,Y,sz/2,0,2*PI);g.fill()}
  g.globalAlpha=1};
 const loop=now=>{const dt=last?min(100,now-last):16;last=now;if(seen&&w){for(const r of rings)r.t+=dt;rings=rings.filter(r=>r.t<5500);for(const p of trail)p.t+=dt;trail=trail.filter(p=>p.t<1100);
   if(armed&&pt&&now-lastMove>160){ring(pt[0],pt[1],false);armed=false;moved=0} /* the cursor has stopped: one ripple */if(!still){time+=dt;
    // now and then a ripple ring starts somewhere on the water, as in the first section
    if(time>next){const p=dots[floor(Math.random()*dots.length)];if(p)drops.push({x:p.x,v:p.v,t:time,a:9+Math.random()*5});drops=drops.filter(d=>time-d.t<9000);next=time+3200+Math.random()*3200}}
   draw()}requestAnimationFrame(loop)};
 new IntersectionObserver(es=>{seen=es[0].isIntersecting},{rootMargin:"80px"}).observe(el);
 const ro=new ResizeObserver(fit);ro.observe(el);if(sec)ro.observe(sec);fit();requestAnimationFrame(loop);
});
