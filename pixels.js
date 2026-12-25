// canvas.pix: loose pixels float like a fabric; where a slowly turning figure presses through from behind, they gather into its shape.
// canvas.edge: a soft pixel fade between two section colours (still).
{
const still=matchMedia("(prefers-reduced-motion: reduce)").matches;
const B=[0,32,8,40,2,34,10,42,48,16,56,24,50,18,58,26,12,44,4,36,14,46,6,38,60,28,52,20,62,30,54,22,3,35,11,43,1,33,9,41,51,19,59,27,49,17,57,25,15,47,7,39,13,45,5,37,63,31,55,23,61,29,53,21].map(v=>(v+.5)/64);
const bay=(c,r)=>B[(r&7)*8+(c&7)];
const {hypot,max,min,abs,round,sin,cos,sqrt,PI}=Math;
// distance to: a limb that tapers from radius r1 to r2, an egg, a box
const limb=(x,y,z,[ax,ay,az,r1,bx,by,bz,r2])=>{const dx=bx-ax,dy=by-ay,dz=bz-az,t=max(0,min(1,((x-ax)*dx+(y-ay)*dy+(z-az)*dz)/(dx*dx+dy*dy+dz*dz)));return hypot(x-ax-dx*t,y-ay-dy*t,z-az-dz*t)-r1-(r2-r1)*t};
const egg=(x,y,z,a,b,c)=>{const k=hypot(x/a,y/b,z/c);return (k-1)*min(a,b,c)};
const box=(x,y,z,a,b,c)=>{const p=abs(x)-a,q=abs(y)-b,s=abs(z)-c;return hypot(max(p,0),max(q,0),max(s,0))+min(max(p,q,s),0)};
const blend=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k/4};
// y points down; each figure is centred on 0,0,0 and h is its height
const body=[[0,-12,0,6,0,18,-7,11.5]];
const side=[[0,-5,-2,5.5,14,-3,-2,5],[14,-3,-2,4.6,27,16,13,4.6],[11,-20,11,3.8,27,16,13,4.6],[8,21,-7,8.5,22,21,13,7.2],[22,21,13,7,23,41,13,6],[23,42,13,5,23,43,20,4.4]];
const hook=[[-19,-20,-13,-33],[-13,-33,0,-38],[0,-38,14,-33],[14,-33,19,-20],[19,-20,13,-8],[13,-8,3,1],[3,1,0,13]].map(([a,b,c,d])=>[a,b,0,7,c,d,0,7]);
const figures={
 thinker:{h:96,w:76,turn:1,f(x,y,z){const m=abs(x);let d=limb(x,y,z,body[0]);
  for(const l of side)d=blend(d,limb(m,y,z,l),2.5);
  d=min(d,egg(x,y+24,z-3,13,17,12));
  return min(d,box(x,y-31,z+8,17,3,11),limb(m,y,z,[14,33,-15,3,15,45,-16,3]))}},
 question:{h:92,w:60,f:(x,y,z)=>min(hypot(x,y-34,z)-8,...hook.map(l=>limb(x,y,z,l)))},
 stairs:{h:84,w:92,f:(x,y,z)=>min(...[0,1,2,3].map(i=>box(x+33-i*22,y-30+i*10,z,10.8,10+i*10,17)))},
 bubble:{h:84,w:92,f:(x,y,z)=>max(min(box(x,y+8,z,43,28,9)-2,limb(x,y,z,[-18,18,0,9,-26,38,0,2])),9.5-min(hypot(x+23,y+8)+3,hypot(x,y+8)+3,hypot(x-23,y+8)+3))}
};
const base=[0,10,64],flat=[17,34,112],dark=[3,9,50],lit=[132,158,255],TONES=40,warm="#d9a066";
const mixc=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),css=c=>`rgb(${c.map(round)})`;
// -1 is a slope turned away from the light, 0 is the flat wall, 1 faces the light
const tones=Array.from({length:TONES*2+1},(_,i)=>{const v=i/TONES-1;return css(v<0?mixc(flat,dark,-v):mixc(flat,lit,v))});

document.querySelectorAll('canvas.pix').forEach(el=>{
 const F=figures[el.dataset.shape],g=el.getContext("2d"),room=el.parentElement.querySelector(".room");
 const KEYS=120,TURN=40000,PULL=.955,DEEP=-9,SIZE=.52,T=.12,ct=cos(T),st=sin(T);
 let w,h,s,q,u,C,R,c0,r0,cx,cy,H,O,W,keys,cells,seen=false,last=0,time=0;
 // how far the figure reaches through the wall at one angle, cell by cell; worked out a few rows at a time and kept
 const rows=(k,count)=>{const K=keys[k]||(keys[k]={d:new Float32Array(C*R),r:0}),a=k/KEYS*2*PI,ca=cos(a),sa=sin(a);
  for(;count-->0&&K.r<R;K.r++)for(let c=0;c<C;c++){const X=(c+.5-C/2)*u,Y=(K.r+.5-R/2)*u;if(abs(Y)>F.h*.6||abs(X)>F.w*.62)continue;
   let Z=46,d=9,n=0;while(Z>DEEP&&n++<40){const y=Y*ct-Z*st,z=Y*st+Z*ct;d=F.f(X*ca-z*sa,y,X*sa+z*ca);if(d<.3)break;Z-=d*.92}
   if(d<.3)K.d[K.r*C+c]=max(0,Z-DEEP)}
  return K};
 const step=passes=>{
  const a=F.turn?time/TURN+.9:.075*sin(time/6000+.8)+1,p=(a%1)*KEYS,k=Math.floor(p),f=p-k;
  const A=rows(k,R).d,N=rows((k+1)%KEYS,R).d;if(!still)rows((k+2)%KEYS,Math.ceil(R/8));
  // he leans in from nothing, then breathes slightly
  const t=still?1:min(1,time/3800),push=t*t*(3-2*t)*(.93+.07*cos(time/5200));
  for(let i=0;i<O.length;i++)O[i]=(A[i]+(N[i]-A[i])*f)*push;
  // the fabric: every cell is pulled level with its neighbours unless something is pressing on it
  for(let n=0;n<passes;n++){const back=n&1;for(let j=1;j<R-1;j++){const r=back?R-1-j:j;for(let m=1;m<C-1;m++){const i=r*C+(back?C-1-m:m);
   H[i]=max(O[i],(H[i-1]+H[i+1]+H[i-C]+H[i+C])*.25*PULL);
   W[i]=max(min(1,O[i]/9),(W[i-1]+W[i+1]+W[i-C]+W[i+C])*.25*.993)}}}};
 // flicker: every pixel has its own rhythm, dims a little and now and then glows, always fading softly
 const flick=(c,r)=>{if(still)return 0;const n=sin(c*127.1+r*311.7)*43758.5453,a=n-Math.floor(n),b=(a*97.3)%1,v=sin(time/(260+b*520)+a*40)*sin(time/(1500+a*1900)+b*40);return v>0?v*v*v:v*.45};
 const soft=v=>{v=max(0,min(1,v));return v*v*(3-2*v)};
 const draw=()=>{
  g.clearRect(0,0,w,h);
  const now=still?9000:time,sway=still?.2:.26*sin(now/9000+.9),bins=Array.from({length:30},()=>[]);
  for(const p of cells)bins[p.i<0?0:min(29,Math.floor(H[p.i]*.55))].push(p);
  for(const b of bins)for(const p of b){
   const {i,c,r}=p,z=i<0?0:H[i],calm=i<0?0:soft(W[i]*1.3-.1),loose=1-calm;
   // the further from the figure, the fewer pixels there are
   const there=soft((p.keep+(1.1-p.keep)*max(calm*calm*.8,min(1,z/5))-p.a)/.1);if(there<.02)continue;
   const m=c-c0,n=r-r0,gx=i>=0&&m&&m<C-1?(H[i+1]-H[i-1])/(2*u):0,gy=i>=0&&n&&n<R-1?(H[i+C]-H[i-C])/(2*u):0,l=hypot(gx,gy,1);
   const lam=(gx*.42+gy*.6+.68)/l-.68,rise=min(1,z/34),f=flick(c,r);
   const v=max(-1,min(1,(lam*(lam>0?1.7:1.2)+rise*.75-.36+f*.34)*calm+(p.b*.42-.22+p.far*.22+f*.75)*loose));
   const roam=loose*loose*s*(1.1+3.1*p.far),x=p.x+sin(now/p.t1+p.a*40)*roam,y=p.y+cos(now/p.t2+p.b*40)*roam,e=240/(240-z),px=z/u*s;
   g.globalAlpha=there*p.dim*(1-calm*.55*(1-min(1,z/11)))*(1-loose*max(0,-f)*1.6);
   g.fillStyle=p.warm&&loose>.6?warm:tones[round((v+1)*TONES)];
   const q=s*(SIZE+loose*.2*p.b)*e*(1+rise*.12);
   g.fillRect(cx+(x-cx)*e+px*sway-q/2,cy+(y-cy)*e-px*.16-q/2,q,q)}
  g.globalAlpha=1};
 const fit=()=>{w=el.clientWidth;h=el.clientHeight;if(!w||!h)return;q=min(devicePixelRatio||1,2);el.width=w*q;el.height=h*q;g.setTransform(q,0,0,q,0,0);
  const a=el.getBoundingClientRect(),b=room.getBoundingClientRect(),size=min(b.height*.8,b.width*1.16);cx=b.left-a.left+b.width/2;cy=b.top-a.top+b.height*(el.closest(".small")?.57:w<960?.49:.52);
  s=max(4,round(size/(el.closest(".small")&&w>=960?50:66)));u=F.h/(size/s);C=Math.ceil(F.w*1.75/u);R=Math.ceil(F.h*1.4/u);c0=round(cx/s-C/2);r0=round(cy/s-R/2);cx=(c0+C/2)*s;cy=(r0+R/2)*s;
  H=new Float32Array(C*R);O=new Float32Array(C*R);W=new Float32Array(C*R);keys=[];cells=[];
  const t=el.parentElement.querySelector(".hero-body").getBoundingClientRect(),tx=t.right-a.left,ty=t.bottom-a.top;
  for(let r=0;r*s<h;r++)for(let c=0;c*s<w;c++){const x=(c+.5)*s,y=(r+.5)*s,m=c-c0,n=r-r0,i=m>=0&&n>=0&&m<C&&n<R?n*C+m:-1;
   const k=sin(c*269.5+r*183.3)*43758.5453,A=k-Math.floor(k),B2=(A*71.7)%1,far=max(0,min(1,(hypot((x-cx)/(C*s*.5),(y-cy)/(R*s*.5))-.55)/1.35));
   cells.push({c,r,x,y,i,a:A,b:B2,far,keep:.5*(1-far)**1.7+.03,dim:(x<tx+s*2&&y<ty+s*2?.45:1)*min(1,(h-y)/70),warm:(A*913.1)%1<.04&&!(x<tx+s*4&&y<ty+s*4),t1:1700+B2*2300,t2:2000+((A*37.9)%1)*2400})}
  step(still||time?160:1);draw()};
 const loop=t=>{if(!seen)return;if(t-last>=32){time+=min(t-last,100);last=t;step(8);draw()}requestAnimationFrame(loop)};
 new ResizeObserver(fit).observe(el);
 if(!still)new IntersectionObserver(e=>{const now=e[e.length-1].isIntersecting;if(now&&!seen){seen=true;last=performance.now();requestAnimationFrame(loop)}else seen=now}).observe(el)});

document.querySelectorAll("canvas.edge").forEach(el=>new ResizeObserver(()=>{
 const w=el.clientWidth,h=el.clientHeight,g=el.getContext("2d"),s=8,R=round(h/s),C=Math.ceil(w/s),N=22,ease=v=>v*v*(3-2*v),cs=getComputedStyle(el);el.width=w;el.height=h;
 const rgb=v=>v.match(/[\d.]+/g).slice(0,3).map(Number),from=rgb(cs.color),to=rgb(cs.backgroundColor),part=f=>from.map((v,j)=>v+(to[j]-v)*f),stops=el.classList.contains("fall")?[from,part(1/3),part(2/3),to]:[from,[70,92,190],[166,182,243],to];
 const mix=p=>{const k=min(2.999,p*3),i=Math.floor(k),f=k-i;return`rgb(${stops[i].map((v,j)=>round(v+(stops[i+1][j]-v)*f))})`},tone=Array.from({length:N},(_,i)=>mix(i/(N-1)));
 for(let r=0;r<R;r++)for(let c=0;c<C;c++){g.fillStyle=tone[max(0,min(N-1,Math.floor(ease((r+.5)/R)*(N-1)+bay(c,r))))];g.fillRect(c*s,r*s,s,s)}}).observe(el));

const b=document.querySelector(".menu"),n=document.querySelector("#nav");
b.addEventListener("click",()=>{const o=n.classList.toggle("open");b.setAttribute("aria-expanded",o)});
n.addEventListener("click",e=>{if(e.target.closest("a")){n.classList.remove("open");b.setAttribute("aria-expanded",false)}});
}
