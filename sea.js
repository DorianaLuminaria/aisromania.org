// The home page: one calm sheet of dots, like water, behind the hero and "Why this matters".
// Scrolling from one to the other raises a circle of light blue from the bottom, and the water streams from the right to the left.
{
const still=matchMedia("(prefers-reduced-motion: reduce)").matches,{hypot,max,min,sin,cos,sqrt,PI}=Math;
const el=document.querySelector("#sea"),g=el.getContext("2d"),STEP=21,TILT=.86,LOW=1.23,FAR=1150,DOT=1.45;
// the viewpoint: looking down on the open water, and close to the surface once the wave comes in
let ca=cos(TILT),sa=sin(TILT);const view=t=>{ca=cos(t);sa=sin(t)};
const clamp=v=>max(0,min(1,v)),soft=v=>{v=clamp(v);return v*v*(3-2*v)},SPREAD=.1,JIT=.3,spread=v=>{const s=-v/VB;return s<=0?0:VB*SPREAD*(s<1?s*s*s-s*s*s*s/2:s-.5)},rnd=n=>{const v=sin(n)*43758.5453;return v-Math.floor(v)};
// the top of a ball widens very fast as it breaks the surface, so the start and the end are eased twice
const ease=t=>{t=clamp(t);return soft(t)**2*(1-t)+t**3*(t*(t*6-15)+10)*t};
// Keep two spheres further apart than 1.4 x the sum of their radii, or they fight over the same dots.
// The two scenes: their spheres as [across, away, radius], measured in U from the middle of their side.
const scenes=[
 {name:"start",box:document.querySelector(".sea .hero"),balls:[[0,0,1]]},
 {name:"why",box:document.querySelector(".sea .turn"),balls:[]}].map(s=>({...s,room:s.box.querySelector(".room"),t:0,goal:0})); // "why" raises a wave instead of spheres
const sea=el.closest(".sea");sea.classList.add("live");
let w=0,h=0,q,cx,cy,k,U,wide,VB=600,dots=[],drops=[],last=0,time=20000,next=0,queued=false;
// round dots from pale (on the dark blue) to navy (on the light blue), with the shades in between
const SHADES=16,spots=Array.from({length:SHADES+1},(_,i)=>{const m=i/SHADES,colour=`rgb(${[[169,12],[184,26],[255,102]].map(([a,b])=>Math.round(a+(b-a)*m))})`;const s=document.createElement("canvas");s.width=s.height=32;const c=s.getContext("2d");c.fillStyle=colour;c.arc(16,16,15.5,0,7);c.fill();return s});
// every word knows where it is, so it can turn dark the moment the light reaches it
const spans=[];sea.querySelectorAll(".hero h1,.hero p,.turn h2,.turn p").forEach(e=>{const out=document.createDocumentFragment();e.textContent.split(/( +)/).forEach(t=>{if(!t.trim())return out.append(t);const s=document.createElement("span");s.className="word";s.textContent=t;out.append(s);spans.push({s,x:0,y:0,night:null,turn:!!e.closest(".turn")})});e.replaceChildren(out)});
// The boxes of the third section: the water's stream falls into each box, where it fills a shape.
const build=sea.querySelector(".build"),title=build.querySelector("h2"),tiles=[...build.querySelectorAll(".pic")].map((box,i)=>{const c=document.createElement("canvas");c.setAttribute("aria-hidden","true");box.append(c);return{box,c,g:c.getContext("2d"),i,t:0,p:0,drops:[],next:0,w:0,h:0}});
let lift=0,past=0,rise2=0,front2=null,plan=null,ctop=0;
const words=[...sea.querySelectorAll(".lead,.turn h2,.turn p")],heads=[...sea.querySelectorAll(".hero h1,.hero .lead,.hero .actions")],said=sea.querySelector(".turn .actions"),why2=sea.querySelector(".turn h2");;const btn=said.querySelector("a");
let rise=0,front={y:1e5,R:1,E:1},flow=0,speed=0,DRIFT=0;
// a point on the surface (x across, v away from the viewer, up out of the water) -> screen
const see=(x,v,up)=>{const e=FAR/(FAR+v*sa-up*ca);return[cx+x*e*k,cy-(v*ca+up*sa)*e*k,e]};
// long, slow swells: [length, direction, height, speed]
const swells=[[540,1.25,9,.00042],[330,.75,6,.00058],[210,1.9,3.4,.00078],[135,1.05,1.6,.001]].map(([l,d,a,s])=>[cos(d)*2*PI/l,sin(d)*2*PI/l,a,s,2*PI/l]);
const flicker=p=>{if(still)return 1;const t=(time+p.r*p.every)%p.every;return t<p.off?max(0,1-t/80,(t-p.off+110)/110):1};
// the first sphere comes and goes by itself: rise, rest, sink
const CYCLE=[1000,9000,5500,9000,3500];
const lifted=()=>{if(still)return 1;let t=(time-20000)%CYCLE.reduce((a,b)=>a+b);if((t-=CYCLE[0])<0)return 0;if(t<CYCLE[1])return ease(t/CYCLE[1]);if((t-=CYCLE[1])<CYCLE[2])return 1;if((t-=CYCLE[2])<CYCLE[3])return ease(1-t/CYCLE[3]);return 0};
// The circle of light: how far it has reached a point on the screen, 0 to 1. Words change colour at DUSK, where both colours read equally well; every dot changes gradually, at its own moment.
const DUSK=.56,SKY=[[0,"#000a40"],[.36,"#1a2d94"],[.7,"#7d92f4"],[1,"#bccaff"]];
const ink=(X,Y,r)=>spots[Math.round(SHADES*soft((lightAt(X,Y)-.24-.4*r)/.3))];
const lightAt=(x,y)=>clamp((front.R+front.E/2-hypot(x-w/2,y-front.y-front.R))/front.E);
const circle=(t,q)=>{const E=h*(wide?1.9:1.6),R=w*(.55+.75*t)+h*.1+E/2,flat=R-E/2,sag=flat-sqrt(max(0,flat*flat-w*w/4));return{E,R,y:h+E/2-(h+E+sag+8)*q*(.6+.4*q)}};
const PALE=[[0,"#bccaff"],[.5,"#d3dcfe"],[1,"#eef1fb"]];
const paint=()=>{const {R,E,y}=front2||front,a=max(0,R-E/2),b=R+E/2,c=g.createRadialGradient(w/2,y+R,a,w/2,y+R,b);
 for(const [m,colour] of front2?PALE:SKY){const at=(b-m*E-a)/(b-a);if(at>-.001)c.addColorStop(clamp(at),colour)}
 g.fillStyle=c;g.fillRect(0,0,w,h)};
// where the page is: how far the light has risen, how far the water has streamed, and which spheres are wanted
const look=dt=>{
 const top=el.getBoundingClientRect().top,[hero,why]=scenes.map(s=>s.box.getBoundingClientRect()),went=h-(hero.bottom-top),all=(h+why.top-hero.bottom)*.88,to=clamp(went/all);
 // One progress for the water and the shapes, both ways. It stays right behind the scroll.
 if(still||!dt){flow=to;speed=0}else for(let i=0;i<4;i++){const s=dt/4000;speed=max(-3,min(3,speed+((to-flow)*256-speed*32)*s));flow=clamp(flow+speed*s)}
 // The light follows the page itself. It starts only once the text of the first section has left the screen: that section stays dark blue.
 const text=max(...heads.map(e=>e.getBoundingClientRect().bottom))-top,end=text+went;
 rise=still||!dt?to:rise+(to-rise)*(1-Math.exp(-dt/60));if(text>0)rise=min(rise,to);
 front=circle(rise,clamp(rise*2));
 // the third section: the same light again, now from light blue to nearly white, once the text above has left the screen
 const gone=said.getBoundingClientRect().bottom-top,to2=clamp((h*.55-gone)/(h*1.15));
 // once the second section's text is centred, its water goes up with the page exactly like the rest of it
 past=h*.5-(why2.getBoundingClientRect().top-top+gone)/2;lift=max(0,past);
 const quick=still||!dt?1:1-Math.exp(-dt/60);rise2+=(to2-rise2)*quick;front2=rise2>.001?circle(rise2,rise2):null;
 for(const t of tiles){hold(t);due(t)}stream.plan();
 for(const s of scenes){
  const b=(wide?s.box:s.room).getBoundingClientRect(),a=b.top-top,z=b.bottom-top,off=wide?max(a,h-z,0)/h:Math.abs((a+z)/2-h/2)/h;
  s.goal=(wide?clamp((.8-off)/.35):clamp((.66-off)/.3))*(s.name==="why"?+(flow>.72):+(flow<.3));
  s.t=still?s.goal:s.t+max(-dt/(s.name==="why"?900:1100),min(dt/(s.name==="why"?800:2000),s.goal-s.t))}
 const y0=sea.getBoundingClientRect().top-top;
 for(const p of spans){const y=p.y+y0;if(y<-200||y>h+200)continue;const night=!p.turn&&lightAt(p.x,y)<DUSK;if(night!==p.night){p.night=night;p.s.classList.toggle("night",night)}}
 return words.map(e=>e.getBoundingClientRect()).filter(b=>b.width&&b.bottom>top&&b.top<top+h).map(b=>[b.left,b.right,b.top-top,b.bottom-top])};
// the spheres that are out of the water now
const SPINR=2*PI/40000; // the first sphere turns once in 40 seconds
const risen=dt=>{const out=[];
 for(const s of scenes){if(s.t<=0)continue;const n=s.balls.length;
  s.balls.forEach((b,i)=>{
   let o;
   if(s.name==="start"){o=lifted()*ease(s.t)*ease(1-flow/.6);s.spin=o<=0?0:(s.spin||0)+dt*SPINR*soft((o-.5)/.25)} // once it is halfway up it starts turning slowly, like a desk globe
   else{const wait=n>1?.45*i/(n-1):0;o=ease((s.t-wait)/(n>1?.55:1))}
   const r=b[2]*U,c=r*(-1+o*.72)+o*3*sin(time/1300+i*1.7)*min(1,b[2]*1.5),open=max(-1,min(1,-c/r)),cap=Math.acos(open),rim=r*sin(cap);
   if(rim>1){const pull=rim*1.42,wake=soft(rim/r*1.3),L=pull*.45,D=pull-rim;out.push({x:s.x+b[0]*U-DRIFT*soft(flow*1.4-.2),v:s.v+b[1]*U,r,c,open,cap,rim,pull,wake,L,D,slip:1-r*open*cap/pull+D/L,power:min(1,.45+b[2]*.55)*(s.wide?1.35:1),carry:170*min(1,.35+b[2]*.65)*(s.wide||1),turn:s.name==="start"?s.spin||0:0,d:0,ax:0,av:0})}})}
 return out};
// The wave. It rolls in from the left, steepens, curls over, breaks towards the right and drains back; then the next one comes.
// Each key moment is the outline of the wave seen from the side: [place on the calm water, forward, up], measured in wave heights from its crest.
const calm=[[3,3,0],[-3,-3,0]];
const MOMENTS=[[0,calm],
 [1700,[[3,3,0],[2,1.98,.01],[1.3,1.2,.07],[.8,.68,.22],[.4,.32,.4],[0,0,.48],[-.4,-.35,.42],[-.9,-.84,.24],[-1.5,-1.46,.09],[-2.2,-2.2,.02],[-3,-3,0]]],
 [4300,[[3,3,0],[2,1.93,-.03],[1.3,1.12,-.05],[.9,.72,.03],[.6,.46,.23],[.35,.29,.52],[.15,.17,.76],[0,.02,.88],[-.25,-.2,.87],[-.6,-.55,.68],[-1.2,-1.15,.34],[-2,-2,.08],[-3,-3,0]]],
 [5500,[[3,3,0],[2,1.9,-.04],[1.3,1,-.08],[.95,.6,-.02],[.7,.33,.16],[.5,.2,.42],[.33,.22,.7],[.2,.38,.88],[.1,.6,.86],[.02,.82,.66],[-.08,.76,.9],[-.2,.52,1.05],[-.4,.15,1.08],[-.75,-.35,.86],[-1.3,-1.1,.42],[-2,-1.95,.1],[-3,-3,0]]],
 [6200,[[3,3,0],[2,1.95,-.03],[1.3,1.08,-.05],[.95,.66,-.03],[.7,.37,.1],[.5,.22,.32],[.33,.22,.57],[.2,.42,.77],[.1,.78,.68],[.02,1.16,.1],[-.08,1.13,.42],[-.2,.86,.78],[-.4,.4,.92],[-.75,-.2,.78],[-1.3,-1.05,.4],[-2,-1.95,.1],[-3,-3,0]]],
 [6750,[[3,3,0],[2,1.98,0],[1.3,1.24,-.02],[.95,.98,.02],[.7,.86,.1],[.5,.82,.2],[.33,.86,.3],[.2,.95,.34],[.1,1.08,.27],[.02,1.24,.04],[-.08,1.17,.2],[-.2,.95,.38],[-.4,.55,.47],[-.75,-.05,.43],[-1.3,-1,.24],[-2,-1.96,.07],[-3,-3,0]]],
 [7900,[[3,3,0],[2,2.12,.01],[1.3,1.72,.05],[.95,1.52,.11],[.7,1.36,.17],[.5,1.2,.21],[.33,1.06,.23],[.2,.94,.24],[.1,.84,.24],[.02,.76,.23],[-.08,.66,.22],[-.2,.53,.21],[-.4,.3,.18],[-.75,-.2,.13],[-1.3,-1.06,.06],[-2,-2,.01],[-3,-3,0]]],
 [11000,calm]];
const HIT=6100,ROUND=16600,PEEL=1100,LAG=1.25*PEEL,CELLS=121; // PEEL: the far end of the crest breaks first and the break runs towards the viewer; when the lip lands, how long one wave takes from start to drained, in ms
// the outlines, sampled evenly, with a smooth curve through the points
const outlines=MOMENTS.map(([,pts])=>{const P=[...pts].sort((a,b)=>a[0]-b[0]),n=P.length,slope=(i,k)=>{const a=P[max(0,i-1)],b=P[min(n-1,i+1)];return(b[k]-a[k])/(b[0]-a[0])};
 return Array.from({length:CELLS},(_,c)=>{const x=-3+c*6/(CELLS-1);let i=0;while(i<n-2&&x>P[i+1][0])i++;const a=P[i],b=P[i+1],d=b[0]-a[0],t=(x-a[0])/d,t2=t*t,t3=t2*t;
  return[1,2].map(k=>(2*t3-3*t2+1)*a[k]+(t3-2*t2+t)*d*slope(i,k)+(3*t2-2*t3)*b[k]+(t3-t2)*d*slope(i+1,k)).map((v,k)=>k?v:v-x)})});
const GATHER=1.8; // how much calm water is gathered into the wave, so its outline is drawn densely
const wave={on:false,clock:3300,A:0,H:0,x:0,v:0,go:[.96,.28],wide:1,hit:0,k:1,down:false};
const crestAt=t=>{const pace=U*.0008;return t<HIT?wave.hit-pace*(HIT-t):wave.hit+pace*1300*(1-Math.exp((HIT-t)/1300))};
const swell=dt=>{const s=scenes[1];
 // once the stream starts the surf calms down to flat water (k), and when it is scrolled back it starts again from calm water
 if(stream.head>0)wave.down=true;wave.k=still?1:max(0,min(1,wave.k+(wave.down?-dt:dt)/400));if(wave.k<=0){wave.clock=0;if(!(stream.head>0))wave.down=false} /* once it starts calming it calms all the way */
 wave.A=soft(s.t)*soft((flow-.45)/.5)*soft(wave.k);wave.on=wave.A>.001;if(!wave.on)return
 wave.clock=still?5600+LAG:(wave.clock+dt)%ROUND;wave.H=U*(wide?1.62:2.3);wave.x=s.x+DRIFT*(1-soft(flow*1.4-.2));wave.v=s.v+(wide?230:300);wave.wide=U*(wide?1.9:2.1);wave.hit=U*(wide?.2:-.35)};
// where a dot of calm water is carried: "along" the way the wave travels, "side" along its crest. Fills "to" with forward, up, and how hollow and how foamy that place is.
const to={f:0,u:0,hollow:0,lip:0,foam:0,t:0,hit:0,nf:0,nu:1};
const carry=(along,side)=>{const c=side/wave.wide,uneven=sin(side/U*2.9+time/1700)*80+sin(side/U*6.3-time/1150)*30,t=max(0,wave.clock-LAG+c*PEEL+uneven*soft((wave.clock-600)/1500)*(1-soft((wave.clock-ROUND+2500)/2000))),H=wave.H*(1+.06*sin(side/U*2.1-time/2100)+.025*sin(side/U*5.2+time/1300)),tall=wave.A*Math.exp(-c*c*c*c*1.6)*(1-.12*c)*soft(t/1500),R=H*GATHER,at=c*c*U*.3+U*(.09*sin(side/U*2.4+time/1900)+.04*sin(side/U*5.7-time/1200)),x=(along-crestAt(wave.clock-LAG+c*500)+at)/R;
 to.t=t;to.hit=crestAt(HIT-c*(PEEL-500));to.nf=0;to.nu=1;to.f=to.u=to.hollow=to.lip=to.foam=0;if(x<=-3||x>=3||t>=11000)return to;
 let i=0;while(t>=MOMENTS[i+1][0])i++;const T=(t-MOMENTS[i][0])/(MOMENTS[i+1][0]-MOMENTS[i][0]),m=i===0||i===6?soft(T):T,p=(x+3)/6*(CELLS-1),k=Math.floor(p),f=p-k,A=outlines[i],B=outlines[i+1];
 const g=j=>(A[k][j]*(1-f)+A[k+1][j]*f)*(1-m)+(B[k][j]*(1-f)+B[k+1][j]*f)*m,curl=soft((t-4100)/1300)*(1-soft((t-6200)/900));
 {const d=6/(CELLS-1),df=(A[k+1][0]-A[k][0])*(1-m)+(B[k+1][0]-B[k][0])*m+d,du=(A[k+1][1]-A[k][1])*(1-m)+(B[k+1][1]-B[k][1])*m,l=hypot(df,du)||1;to.nf=-du/l;to.nu=df/l}
 to.f=(g(0)*H-x*(R-H)*(1-soft((Math.abs(x)-.9)/2.1))*soft(t/3000)*(1-soft((t-7000)/4000)))*tall;to.u=g(1)*H*tall*(.35+.65*tall);to.hollow=curl*tall*soft((x-.08)/.12)*(1-soft((x-.55)/.4));to.lip=curl*tall*Math.exp(-(((x+.03)/.16)**2));to.foam=tall*soft((t-6250)/500)*(1-soft((t-8300)/2500))*Math.exp(-(((x-.3)/1.1)**2));return to};
// what the wave hides: a small, coarse picture of how near its surface is, everywhere on the screen
const CELL=8;let near=new Float32Array(1),nw=0,nh=0;
const shade=()=>{nw=Math.ceil(w/CELL)+1;nh=Math.ceil(h/CELL)+1;if(near.length!==nw*nh)near=new Float32Array(nw*nh);near.fill(1e9);if(wave.clock<1500+LAG||wave.clock>9600+LAG)return;
 const N=56,M=22,V=[],crest=crestAt(wave.clock-LAG);
 for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){const a=crest+(2.2-4.4*i/N)*wave.H*GATHER,b=(j/M*2-1)*wave.wide*1.25;carry(a,b);const f=a+to.f,x=wave.x+f*wave.go[0]-b*wave.go[1],v=wave.v+f*wave.go[1]+b*wave.go[0],[X,Y]=see(x,v,to.u);V.push([X/CELL,Y/CELL,FAR+v*sa-to.u*ca])}
 const tri=(a,b,c)=>{const d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);if(Math.abs(d)<1e-4)return;const x0=max(0,Math.ceil(min(a[0],b[0],c[0]))),x1=min(nw-1,Math.floor(max(a[0],b[0],c[0]))),y0=max(0,Math.ceil(min(a[1],b[1],c[1]))),y1=min(nh-1,Math.floor(max(a[1],b[1],c[1])));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const p=((x-a[0])*(c[1]-a[1])-(c[0]-a[0])*(y-a[1]))/d,q=((b[0]-a[0])*(y-a[1])-(x-a[0])*(b[1]-a[1]))/d;if(p<-.01||q<-.01||p+q>1.01)continue;const z=a[2]+p*(b[2]-a[2])+q*(c[2]-a[2]),n=y*nw+x;if(z<near[n])near[n]=z}};
 for(let j=0;j<M;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+N+1;tri(V[a],V[a+1],V[b]);tri(V[a+1],V[b+1],V[b])}};
// Where the boxes of the third section are: side by side (one stream that divides into a branch for each) or one under another
// (phones: one stream, into the first box only).
const measure=()=>{const r=tiles.map(t=>t.box.getBoundingClientRect()),row=r.length>1&&r.every(a=>Math.abs(a.top-r[0].top)<9);plan=tiles.map((t,i)=>({i,row,first:Math.abs(r[i].top-r[0].top)<9,dy:0,arr:false,pour:false}))};
// ---- the pictures in the boxes, drawn the way the sphere is: rows of dots over a 3D shape, lit from the upper left,
// standing in a sheet of water seen through the same camera. Each shape rises through the surface of its water, from behind
// to the front: first a few dots show where its highest point breaks the surface, then more as it rises; every dot comes
// through small and faint and grows to full as it leaves the water.
const PS=28,PU=215,PCA=cos(TILT),PSA=sin(TILT),pSee=(x,v,up)=>{const e=FAR/(FAR+v*PSA-up*PCA);return[x*e,-(v*PCA+up*PSA)*e,e]};
const walk=pts=>{const L=[0];for(let i=1;i<pts.length;i++)L.push(L[i-1]+hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));const S=L[L.length-1];
 return[s=>{s=max(0,min(S,s));let i=0;while(i<L.length-2&&L[i+1]<s)i++;const f=(s-L[i])/((L[i+1]-L[i])||1),a=pts[i],b=pts[i+1];return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]},S]};
const arc=(cx,cz,r,a0,a1,n)=>Array.from({length:n+1},(_,i)=>[cx+r*cos(a0+(a1-a0)*i/n),cz+r*sin(a0+(a1-a0)*i/n)]);
const norm=v=>{const l=hypot(...v)||1;return v.map(c=>c/l)};
// rows of dots over a flat face: from corner o, along ea for la and along eb for lb, every other row shifted half a step
const grid=(out,o,ea,eb,la,lb,n,seed)=>{const na=max(1,Math.round(la/PS)),nb=max(1,Math.round(lb/PS));
 for(let jb=0;jb<=nb;jb++)for(let ia=0;ia<=na;ia++){const fa=(ia+.5*(jb&1))/na;if(fa>1)continue;const fb=jb/nb;out.push([0,1,2].map(c=>o[c]+ea[c]*la*fa+eb[c]*lb*fb).concat(n,rnd(seed+ia*13.1+jb*7.7)))}};
// a footprint on the water pulls the sheet in towards it as the shape rises; inside it the sheet is under the shape
const SHAPES=[
 // three people, one in front and two behind: each a head and shoulders, with rows of dots round them like the sphere
 ()=>{const SX=1.12,SV=.82,B=[[-1.25*PU,1.05*PU,.82],[1.25*PU,1.05*PU,.82],[0,-.15*PU,1]],out=[];
  for(const [x0,v0,s] of B){const Rh=.42*PU*s,rn=.17*PU*s,Rs=.86*PU*s,Hs=.62*PU*s,zd=Hs*sqrt(1-(rn/Rs)**2),zc=zd+.1*PU*s+sqrt(Rh*Rh-rn*rn),a0=Math.asin(rn/Rs);
   const [at,S]=walk([...arc(0,zc,Rh,PI/2,-Math.asin(sqrt(Rh*Rh-rn*rn)/Rh),40),[rn,zd],...Array.from({length:41},(_,i)=>{const a=a0+(PI/2-a0)*i/40;return[Rs*sin(a),Hs*cos(a)]})]);
   for(let m=0;m*PS<=S+1;m++){const [r,z]=at(m*PS),[r2,z2]=at(m*PS+1);let nr=z2-z,nz=-(r2-r);if(nz<0){nr=-nr;nz=-nz}const n=max(1,Math.round(2*PI*r*sqrt((SX*SX+SV*SV)/2)/PS));
    for(let q=0;q<n;q++){const a=2*PI*(q+.5*(m&1))/n;out.push([x0+r*cos(a)*SX,v0+r*sin(a)*SV,z,...norm([cos(a)*nr/SX,sin(a)*nr/SV,nz]),rnd(m*31.7+q*7.3+x0)])}}}
  return{dots:out,feet:B.map(([x0,v0,s])=>({x:x0,v:v0,sx:SX,sv:SV,r:.86*PU*s}))}},
 // an open book: two pages rising quickly from the gutter and flattening out, on a block of paper
 ()=>{const W=1.5*PU,T=.24*PU,D=.95*PU,out=[],zt=u=>T+.34*PU*(1-Math.exp(-u*5.5))*(1-.2*u*u),half=Array.from({length:41},(_,i)=>[W*i/40,zt(i/40)]);
  const [at,S]=walk([...half.slice().reverse().map(([x,z])=>[-x,z]),...half.slice(1)]),na=Math.round(S/PS),nb=Math.round(2*D/PS);
  for(let jb=0;jb<=nb;jb++)for(let ia=0;ia<=na;ia++){const f=(ia+.5*(jb&1))/na;if(f>1)continue;const [x,z]=at(f*S),[x2,z2]=at(f*S+1);out.push([x,-D+2*D*jb/nb,z,...norm([-(z2-z),0,x2-x]),rnd(ia*7.1+jb*3.3)])}
  const nx=Math.round(2*W/PS);for(let ia=0;ia<=nx;ia++){const x=-W+2*W*ia/nx,top=zt(Math.abs(x)/W),nz=max(1,Math.round(top/PS));for(let k=0;k<nz;k++)out.push([x,-D,top*k/nz,0,-1,0,rnd(ia*5.3+k)])}
  for(const sd of[-1,1])grid(out,[sd*W,-D,0],[0,0,1],[0,1,0],T,2*D,[sd,0,0],sd*99);
  return{dots:out,feet:[{x:0,v:0,hx:W,hv:D,yaw:0}]}},
 // stairs climbing from left to right, turned a little so you see the treads and the stepped front
 ()=>{const n=5,R=.4*PU,G=.56*PU,D=.72*PU,yaw=-12*PI/180,x0=-n*G/2,F=[];
  for(let i=0;i<n;i++){const xa=x0+i*G;grid(F,[xa,-D,(i+1)*R],[1,0,0],[0,1,0],G,2*D,[0,0,1],i*100);grid(F,[xa,-D,i*R],[0,0,1],[0,1,0],R,2*D,[-1,0,0],i*100+30);grid(F,[xa,-D,0],[1,0,0],[0,0,1],G,(i+1)*R,[0,-1,0],i*100+60)}
  grid(F,[x0+n*G,-D,0],[0,0,1],[0,1,0],n*R,2*D,[1,0,0],999);const c=cos(yaw),s=sin(yaw);
  return{dots:F.map(([x,v,z,nx,nv,nz,r])=>[x*c-v*s,x*s+v*c,z,nx*c-nv*s,nx*s+nv*c,nz,r]),feet:[{x:0,v:0,hx:n*G/2,hv:D,yaw}]}}];
// how far a point of the water is from a footprint (0 inside), and the way out of it
const outOf=(f,x,v)=>{if(f.r){const dx=(x-f.x)/f.sx,dv=(v-f.v)/f.sv,d=hypot(dx,dv)||1;return[max(0,d-f.r),dx/d*f.sx,dv/d*f.sv]}
 const c=cos(f.yaw),s=sin(f.yaw),a=(x-f.x)*c+(v-f.v)*s,b=-(x-f.x)*s+(v-f.v)*c,ex=max(0,Math.abs(a)-f.hx),ev=max(0,Math.abs(b)-f.hv),d=hypot(ex,ev)||1,ua=Math.sign(a)*ex/d,ub=Math.sign(b)*ev/d;return[hypot(ex,ev),ua*c-ub*s,ua*s+ub*c]};
const place=(t,K,CY)=>{const b=t.box;t.w=b.clientWidth;t.h=b.clientHeight;t.c.width=t.w*q;t.c.height=t.h*q;t.g.setTransform(q,0,0,q,0,0);if(!t.w||!t.h)return;
 const S=t.shape||(t.shape=SHAPES[t.i]()),P=S.dots.map(d=>pSee(d[0],d[1],d[2]));
 // frame the risen shape: it fills most of the width, a little below the middle, leaving room above for the stream
 let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const [x,y] of P){x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y)}
 t.kfit=min(t.w*.56/(x1-x0),t.h*.34/(y1-y0));t.ymid=(y0+y1)/2;if(K===undefined)return;
 const k=K;t.k=k;t.cx=t.w/2-k*(x0+x1)/2;t.cy=CY;t.sp=PS*k;
 t.cell=max(4,t.sp*.75);t.nw=Math.ceil(t.w/t.cell)+2;t.nh=Math.ceil(t.h/t.cell)+2;t.near=new Float32Array(t.nw*t.nh);
 t.top=Math.max(...S.dots.map(d=>d[2]))};
// One box. The stream from above runs on into it at the same width, size, spacing and speed, and falls to the bottom of the
// empty box. Then the box fills: the same water as the first section (its long swells, its ripples, its dots that go out and
// come back) rises from the bottom, and the stream lands on it. When it is nearly full, the shape rises through the surface.
const BK=.6,BFAR=900;
const fab={cx:0,cy:0,s:1,px:0,py:0},fSee=(x,v,up)=>{const e=BFAR/(BFAR-max(-BFAR*.5,min(BFAR*.6,up))),k=BK*fab.s,gx=fab.cx+x*k,gy=fab.cy-v*k;return[fab.px+(gx-fab.px)*e,fab.py+(gy-fab.py)*e,e*BK]},
 fInv=(X,Y)=>{const k=BK*fab.s;return[(X-fab.cx)/k,(fab.cy-Y)/k]};
const FILLMS=4500,RISEMS=9000;
// The shapes as the viewer sees them, head-on: how far a point is outside the outline (negative inside), in units of the box,
// y going down the screen. The person: a head on a neck over rounded shoulders, cut straight at the bottom. The lightbulb: a round
// glass on a narrow base. The stairs: three steps rising to the right, flat at the bottom.
const sdBox=(x,y,cx,cy,hx,hy,r)=>{const qx=Math.abs(x-cx)-hx+r,qy=Math.abs(y-cy)-hy+r;return hypot(max(qx,0),max(qy,0))+min(max(qx,qy),0)-r},
 smin=(a,b,k)=>{const h=max(0,min(1,.5+.5*(b-a)/k));return b+(a-b)*h-k*h*(1-h)},
 SHAPE=[(x,y)=>smin(smin(hypot(x,y+.2)-.15,sdBox(x,y,0,-.02,.065,.06,.02),.035),max(sdBox(x,y,0,.3,.36,.3,.17),y-.45),.04),
  (x,y)=>smin(hypot(x,y+.12)-.26,sdBox(x,y,0,.25,.1,.12,.03),.07),
  (x,y)=>{let d=1e9;for(let j=0;j<3;j++)d=min(d,sdBox(x,y,-.26+j*.26,.3-.1*(j+1),.13,.1*(j+1),.012));return d}],
 SM=SHAPE.map(f=>{let m=0;for(let x=-.5;x<=.5;x+=.005)for(let y=-.5;y<=.5;y+=.005)m=max(m,-f(x,y));return m}),
 dome=u=>sqrt(max(0,1-(1-min(1,max(0,u)))**2));
// Outlines of the round shapes, from the top down, in units of their size: [r, z] with z going down from the top.
// The sphere's mapping is used on them unchanged: the water's dots within reach ride up onto the shape in order from its top.
const outline=pts=>{const L=[0],Ar=[0];for(let i=1;i<pts.length;i++){const g=hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);L.push(L[i-1]+g);Ar.push(Ar[i-1]+PI*(pts[i][0]+pts[i-1][0])*g)}return{pts,L,Ar,S:L[L.length-1]}},
 areaAt=(P,s)=>{const L=P.L;let i=0;while(i<L.length-2&&L[i+1]<s)i++;const f=(s-L[i])/((L[i+1]-L[i])||1);return P.Ar[i]+(P.Ar[i+1]-P.Ar[i])*f},
 sAtArea=(P,A)=>{const Ar=P.Ar;let i=0;while(i<Ar.length-2&&Ar[i+1]<A)i++;const f=(A-Ar[i])/((Ar[i+1]-Ar[i])||1);return P.L[i]+(P.L[i+1]-P.L[i])*max(0,min(1,f))},
 onLine=(P,s)=>{const L=P.L,n=L.length;s=max(0,min(P.S,s));let i=0;while(i<n-2&&L[i+1]<s)i++;const a=P.pts[i],b=P.pts[i+1],g=L[i+1]-L[i]||1,f=(s-L[i])/g,dr=(b[0]-a[0])/g,dz=(b[1]-a[1])/g,l=hypot(dr,dz)||1;
  return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,-dz/l,dr/l,dr/l]};
const PERSON=(()=>{const h=.42,rn=.17,Rs=1,Hs=.62,gap=.07,am=PI-Math.asin(rn/h),P=[];for(let i=0;i<=40;i++){const a=am*i/40;P.push([h*sin(a),-h+h*cos(a)])}
  const zn=P[P.length-1][1]-gap,f0=Math.asin(rn/Rs),zc=zn-Hs*cos(f0);P.push([rn,zn]);for(let i=0;i<=40;i++){const f=f0+(PI/2-f0)*i/40;P.push([Rs*sin(f),zc+Hs*cos(f)])}P.push([Rs,zc-.8]);
  return{...outline(P),top:-zc+.04}})(),
 BULB=(()=>{const P=[];for(let i=0;i<=50;i++){const a=2.25*i/50;P.push([sin(a),-1+cos(a)])}P.push([.42,-2.12],[.42,-2.5],[.46,-2.56],[.42,-2.62],[.46,-2.68],[.42,-2.74],[.3,-2.95]);
  return{...outline(P),top:2.62}})(); // as long as the sphere takes to rise
// the height of the shape at a point of its ground, and how steep it is there
const hAt=(f,x,v)=>{const gx=(x-f.X0)/f.cs,gv=(v-f.V0)/f.cs,i=Math.floor(gx),j=Math.floor(gv);if(i<0||j<0||i>=f.nx-1||j>=f.nv-1)return[0,0,0];
 const a=gx-i,b=gv-j,H=f.H,n=j*f.nx+i,h00=H[n],h10=H[n+1],h01=H[n+f.nx],h11=H[n+f.nx+1];
 return[h00*(1-a)*(1-b)+h10*a*(1-b)+h01*(1-a)*b+h11*a*b,((h10-h00)*(1-b)+(h11-h01)*b)/f.cs,((h01-h00)*(1-a)+(h11-h10)*a)/f.cs]};
// ---- The third section's shapes: each stream fills a shape made of water, which then floats and turns slowly, rippling a little.
// Each shape is a solid given by how far a point is from its surface (negative inside), in units of its own size, y going up and
// z towards the viewer: a magnifying glass (research), a book (published research), stairs (next steps). Its surface is covered in
// evenly spaced dots, the same water dots as above; the stream fills it from the bottom up, and the water's surface shows at the top.
const V3={box:(x,y,z,cx,cy,cz,hx,hy,hz,r)=>{const a=Math.abs(x-cx)-hx+r,b=Math.abs(y-cy)-hy+r,c=Math.abs(z-cz)-hz+r;return hypot(max(a,0),max(b,0),max(c,0))+min(max(a,b,c),0)-r},
 cap:(x,y,z,ay,by,r)=>{const t=max(ay,min(by,y));return hypot(x,y-t,z)-r},
 torus:(x,y,z,cy,R,r)=>hypot(hypot(x,y-cy)-R,z)-r,
 cap2:(x,y,z,ax,ay,bx,by,r)=>{const dx=bx-ax,dy=by-ay,t=max(0,min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));return hypot(x-ax-dx*t,y-ay-dy*t,z)-r},
 ell:(x,y,z,cy,a,b,c)=>{const k0=hypot(x/a,(y-cy)/b,z/c),k1=hypot(x/(a*a),(y-cy)/(b*b),z/(c*c));return k0*(k0-1)/(k1||1e-6)}};
const BOOKA=.62,BOOKQ=(y,z)=>[y*cos(BOOKA)+z*sin(BOOKA),-y*sin(BOOKA)+z*cos(BOOKA)];
const MODELS=[
 // a magnifying glass as it is usually drawn: an open ring up on the left, the handle going down to the right
 (x,y,z)=>{const cx=0,cy=.15,d=.7071;return min(hypot(hypot(x-cx,y-cy)-.27,z)-.06,V3.cap2(x,y,z,cx+.3*d,cy-.3*d,cx+.42*d,cy-.42*d,.085),V3.cap2(x,y,z,cx+.4*d,cy-.4*d,cx+.85*d,cy-.85*d,.07))},
 // an open book, seen the way it is usually drawn: looking along its spine, the two pages curving up and out from the middle,
 // tilted back towards you like a book on a stand so you see the pages and their lines of text
 (x,y,z)=>{const [Y,Z]=BOOKQ(y,z),u=min(1,Math.abs(x)/.46),f=.23*(1-(1-u)**2),g=.23*2*(1-u)/.46,k=sqrt(1+g*g);
  return min(max((Math.abs(Y-f+.028)-.028)/k,Math.abs(x)-.46,Math.abs(Z)-.32),max((Math.abs(Y-f+.07)-.011)/k,Math.abs(x)-.49,Math.abs(Z)-.35))},
 // stairs: three steps rising to the right
 (x,y,z)=>{let d=1e9;for(let j=0;j<3;j++)d=min(d,V3.box(x,y,z,-.27+.27*j,-.36+.12*(j+1),0,.135,.12*(j+1),.22,.012));return d}];
const FILL3=3200,SPIN=17000,SIZE3=[1.3,1.25,1]; // SIZE3: the magnifying glass and the book drawn larger than the stairs
// each shape is centred in its column; where its middle is not where the stream lands (the magnifying glass), the stream moves with it
// How the water finds its way through each shape: where the stream lands it first runs down the shape as a thin trickle (path),
// then fills it from the lowest part up, one part after another (stages). The magnifying glass: the stream falls through the middle
// of the lens onto the bottom of the ring, and the water spreads out to both sides from there, round the ring and down the handle,
// then rises; the stream keeps pouring down the middle onto the water as it rises (level). The book and the stairs: it runs from
// where it lands to their lowest point, then fills them from there.
const MHANDLE=(x,y)=>(x-y+.15)*.7071>.33&&Math.abs(x+y-.15)*.7071<.12; /* the magnifying glass's handle: along its diagonal, past the ring's outer edge (.33) */
const FLOW3=[{path:[[0,-.17,.05]],near:.05,part:()=>1,stages:[[1,-.19,.49,0,0]],level:true,dry:MHANDLE,
 fy:(x,y,z)=>MHANDLE(x,y)?-.06+.2*max(0,((x-.212)-(y+.062))*.7071):y},null,null]; /* fy: the handle counts as just above the joint, a little higher the further along it, so it fills from the joint down */
// marks on a shape: the lines of text on the book's open pages show darker, the paper between them lighter
const MARK3=[null,(x,y,z)=>{const [Y,Z]=BOOKQ(y,z),u=Math.abs(x);if(u<.07||u>.4||Math.abs(Z)>.27)return 1;const f=.23*(1-(1-min(1,u/.46))**2);if(Y<f-.012)return 1;return((Z+.27)%.08)<.032?1.5:.18},null]; // how long a shape takes to fill, and to turn once round
// the dots of one shape: random points pulled onto its surface, then thinned so that no two are closer than sp
const model3=(f,sp)=>{const nrm=(x,y,z)=>{const e=.002,d=f(x,y,z);const a=f(x+e,y,z)-d,b=f(x,y+e,z)-d,c=f(x,y,z+e)-d,l=hypot(a,b,c)||1;return[a/l,b/l,c/l]};
 let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<=40;i++)for(let j=0;j<=40;j++)for(let k=0;k<=40;k++){const x=-.8+1.6*i/40,y=-.8+1.6*j/40,z=-.8+1.6*k/40;if(f(x,y,z)<0){x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y);z0=min(z0,z);z1=max(z1,z)}}
 x0-=.06;x1+=.06;y0-=.06;y1+=.06;z0-=.06;z1+=.06;
 const pts=[],cell=new Map(),key=(i,j,k)=>i*73856093^j*19349663^k*83492791;let seed=7;const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
 for(let n=0;n<24000;n++){let x=x0+(x1-x0)*rand(),y=y0+(y1-y0)*rand(),z=z0+(z1-z0)*rand();
  for(let it=0;it<5;it++){const d=f(x,y,z),[a,b,c]=nrm(x,y,z);x-=a*d;y-=b*d;z-=c*d}if(Math.abs(f(x,y,z))>.003)continue;
  const i=Math.floor(x/sp),j=Math.floor(y/sp),k=Math.floor(z/sp);let ok=true;
  for(let a=-1;a<=1&&ok;a++)for(let b=-1;b<=1&&ok;b++)for(let c=-1;c<=1&&ok;c++){const L=cell.get(key(i+a,j+b,k+c));if(L)for(const q of L)if(hypot(q[0]-x,q[1]-y,q[2]-z)<sp){ok=false;break}}
  if(!ok)continue;const p=[x,y,z,...nrm(x,y,z),rand()];pts.push(p);const K=key(i,j,k);(cell.get(K)||cell.set(K,[]).get(K)).push(p)}
 // the grid on which the water's surface shows while the shape fills, and the line straight down the middle, where the stream falls
 const flat=[];for(let i=0;x0+i*sp<=x1;i++)for(let k=0;z0+k*sp*.87<=z1;k++)flat.push([x0+(i+(k&1)*.5)*sp+(rand()-.5)*sp*.3,z0+k*sp*.87+(rand()-.5)*sp*.3,rand()]);
 const col=[];for(let i=0;i<=300;i++){const y=y0+(y1-y0)*i/300;col.push([y,f(0,y,0)<0])}
 return{f,pts,flat,col,x0,x1,y0:y0+.06,y1:y1-.06,R:max(hypot(x0,z0),hypot(x1,z1),hypot(x0,z1),hypot(x1,z0))-.06}};
const LIGHT3=(()=>{const l=hypot(-.45,.6,.66);return[-.45/l,.6/l,.66/l]})();
// Where the title's capital letters start, below the top of its box: so the shapes line up with the letters, not with the box.
const capOff=()=>{const k=title.clientWidth+"/"+innerWidth+"/"+document.fonts.status;if(capOff.k===k)return capOff.v;
 const sp=document.createElement("span");sp.style.cssText="display:inline-block;width:0;height:0;vertical-align:baseline";title.prepend(sp);
 const base=sp.getBoundingClientRect().top-title.getBoundingClientRect().top;sp.remove();const cs=getComputedStyle(title),cv=document.createElement("canvas").getContext("2d");
 cv.font=cs.fontWeight+" "+cs.fontSize+" "+cs.fontFamily;capOff.k=k;capOff.v=base-cv.measureText("W").actualBoundingBoxAscent;return capOff.v};
// All three shapes move by the same amount, set by the stairs: the highest the stairs ever get, as they float and turn, is the
// top of the title's capital letters.
// The shapes stop at a fixed height on the screen (HOLDY) and wait there while the section's title and text scroll up to them.
// The wait (and the filling) starts once the title's letters come up to 91% of the screen's height, and never before the whole
// shape, full, would sit clear below the button of the section above, with a gap between the button and the shape's top; it ends when the title's letters reach the shapes. They fill during that wait, so the filling follows the scroll. Once the title's letters reach the shapes' tops they go on up
// together, and the filling ends a little after that, a fifth of a screen further down the page.
// Before the wait the shapes come up with the page, HOLDL higher than their place in it.
const HOLDY=.74,HOLDL=.23,hold=t=>{const P=plan&&plan[t.i];t.dy=0;t.u=null;
 if(!P||!P.row||!matchMedia("(min-width:75rem)").matches){if(P)P.dy=0;t.c.style.transform="";return}
 const vh=innerHeight,N=t.box.getBoundingClientRect().top,Sn=title.getBoundingClientRect().top+capOff(),ref=tiles.find(x=>x.i%3===2&&x.top0!=null),top0=ref?ref.top0:t.h*.36,pinY=min(vh*HOLDY,vh-t.h*.75),L=max(vh*.1,min(Sn-said.getBoundingClientRect().bottom-max(40,vh*.05),vh*.91-pinY)),
  V=Sn<=pinY?Sn:Sn<=pinY+L?pinY:Sn-L;
 t.dy=V-(N+top0);t.u=pinY+L-Sn;t.L=L;P.dy=t.dy;t.c.style.transform="translateY("+t.dy.toFixed(1)+"px)"};
const anchor=(t,dt)=>{const r0=t.box.getBoundingClientRect(),ot=r0.top+(t.dy||0),k=t.an&&dt?1-Math.exp(-dt/200):1,a=t.an||(t.an=[0,0,0]); /* eased towards the shape's own axis and landing, so the route never jumps */
 a[0]+=((t.colx||0)-a[0])*k;a[1]+=((t.top0??t.h*.3)-a[1])*k;a[2]+=((t.landRel??t.h*.75)-a[2])*k;t.sx=r0.left-el.getBoundingClientRect().left+t.w/2+a[0];t.stop=ot-ctop+a[1];t.sland=ot-ctop+a[2]};
const fill3=(t,dt)=>{const r0=t.box.getBoundingClientRect(),o={top:r0.top+(t.dy||0),bottom:r0.bottom+(t.dy||0)};
 // where the stream falls into this shape (on the water's canvas): down the axis the shape turns about, onto its water
 t.sx=r0.left-el.getBoundingClientRect().left+t.w/2+(t.colx||0);t.stop=o.top-ctop+(t.top0??t.h*.3);t.sland=o.top-ctop+(t.landRel??t.h*.75);
 if(!t.w||o.bottom<-60||o.top>innerHeight+60){if(o.top>innerHeight+60){t.ang=0;t.fr=0;t.fs=max(0,(t.fs||0)-dt/380)} /* drains at its own pace, so the stream drawing on it never snaps */t.lands=0;return}
 const P=plan&&plan[t.i],arr=still||!!(P&&P.arr);const G=t.g;G.clearRect(0,0,t.w,t.h);
 const navy=spots[SHADES],kk=wide?1:.8;
 // the shape, sized to the box: most of its height, with room above for the stream; its dots as far apart as the water's
 if(!t.m||t.mw!==t.w||t.mh!==t.h){const f=MODELS[t.i%3],pre=model3(f,.1);const S=min(t.w*.74/(2*pre.R),t.h*.72/(pre.y1-pre.y0))*SIZE3[t.i%3];t.m=model3(f,[5.3,4.6,6.6][t.i%3]*kk/S);t.m.S=S;{let a=1e9,b=-1e9;for(const q of t.m.pts){a=min(a,q[0]);b=max(b,q[0])}t.m.xm=(a+b)/2};t.mw=t.w;t.mh=t.h;
  {const m=t.m,cb=(m.col.find(c=>c[1])||[m.y0])[0];let my=1e9;for(const q of m.pts)my=min(my,q[1]);let low=null;for(const q of m.pts)if(q[1]<my+.012&&(!low||hypot(q[0],q[2])<hypot(low[0],low[2])))low=q;
   const F=FLOW3[t.i%3]||{path:[[0,cb,0],[(low[0])*.5,(cb+low[1])/2,low[2]*.5],[low[0],low[1],low[2]]],near:.07,part:()=>0,stages:[[0,low[1]-.01,m.y1+.02]]};
   const P=F.path,L=[0];for(let k=1;k<P.length;k++)L.push(L[k-1]+hypot(P[k][0]-P[k-1][0],P[k][1]-P[k-1][1],P[k][2]-P[k-1][2]));
   m.fl=m.pts.map(([x,y,z])=>{let bd=1e9,bs=0;for(let k=1;k<P.length;k++){const a=P[k-1],b=P[k],dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l2=dx*dx+dy*dy+dz*dz||1,u=max(0,min(1,((x-a[0])*dx+(y-a[1])*dy+(z-a[2])*dz)/l2)),dd=hypot(x-a[0]-dx*u,y-a[1]-dy*u,z-a[2]-dz*u);if(dd<bd){bd=dd;bs=L[k-1]+u*(L[k]-L[k-1])}}return[F.part(x,y,z),bs,bd,F.fy?F.fy(x,y,z):y]});
   const len=L[L.length-1],wt=len?min(.2,.06+len*.12):0,spans=F.stages.map(g=>g[2]-g[1]),tot=spans.reduce((a,b)=>a+b,0);let a=wt;
   const end=P[P.length-1];m.flow={F,len,wt,colPart:F.part(0,cb,0),stages:F.stages.map((g,k)=>{const b=a+(1-wt)*spans[k]/tot,ox=g[3]??end[0],oz=g[4]??end[2];let R=.05;
    m.pts.forEach((q,n)=>{if(m.fl[n][0]===g[0]&&q[1]<g[1]+.08)R=max(R,hypot(q[0]-ox,q[2]-oz))});const o={part:g[0],y0:g[1],y1:g[2],a,b,ox,oz,R};a=b;return o})}}}
 const m=t.m,S=m.S,cx=t.w/2-m.xm*S,cy=t.h*.6+S*(m.y0+m.y1)/2,F=1100;
 // the stream reaches the bottom of the shape, then fills it; once it is full the shape lifts, floats and starts to turn
 const colTop=y=>{let r=null;for(const [cy,inside] of m.col)if(cy<=y&&inside)r=cy;return r};
 const phi0=.34,see=(x,y,z,th,bob,phi)=>{const c=cos(th),s=sin(th),X=x*c+z*s,Z=-x*s+z*c,Y=y+bob,cp=cos(phi),sp=sin(phi),y2=Y*cp-Z*sp,z2=Y*sp+Z*cp,e=F/(F-z2*S);return[cx+X*S*e,cy-y2*S*e,e,z2]};
 if(t.top0k!==m){t.colx=-m.xm*S;t.top0k=m;let mn=1e9;for(let k=0;k<36;k++)for(const ph of [phi0-.05,phi0+.05])for(const p of m.pts)mn=min(mn,see(p[0],p[1],p[2],k*PI/18,.08,ph)[1]);t.top0=mn}
 // (the highest it ever gets while it floats and turns, so it never rises above the line)
 const colBot=(m.col.find(c=>c[1])||[m.y0])[0];
 // The filling follows the scroll, and only once the stream has reached the shape: it waits until the box is all on the screen (Tb)
 // and is full a little before the section is in place, its middle a little below the middle of the screen (F1). It eases, never jumps.
 const vh=innerHeight,T0=vh*.97-t.h*.6,Tb=min(T0-90,vh-t.h-30),hr=(P&&P.row?t.box.closest(".three"):t.box.parentElement).getBoundingClientRect(),
  F1=o.top-(hr.top+hr.height/2-vh*.58),want=arr?(t.u!=null?clamp(t.u/(t.L+vh*.2)):clamp((Tb-o.top)/max(90,Tb-F1))):0,step=dt/380;
 t.want=want;{const was=t.fs||0;t.fs=still?1:was+max(-step,min(step,want-was));t.rate=dt?max(0,t.fs-was)/dt:0}
 const fillF=t.fs,full=fillF>=.999,fin=still?1:soft(fillF/.03),FL=m.flow,sT=FL.len?FL.len*clamp(fillF/FL.wt):0,
  SPR=.3,us=FL.stages.map(g=>(fillF-g.a)/(g.b-g.a)),lev=FL.stages.map((g,k)=>us[k]<0?-9:us[k]<SPR?g.y0+.03:g.y0+.03+(g.y1-g.y0-.03)*clamp((us[k]-SPR)/(1-SPR))),
  rad=FL.stages.map((g,k)=>us[k]<0?0:us[k]<SPR?g.R*soft(us[k]/SPR*.85+.15):1e9),stOf=part=>FL.stages.findIndex(g=>g.part===part),levOf=part=>{const k=stOf(part);return k<0?-9:lev[k]},
  yL=levOf(FL.colPart),live=FL.stages.findIndex(g=>fillF>=g.a&&fillF<g.b);
 t.fr=still?0:(t.fr||0)+max(-dt/1500,min(dt/2600,(full?1:0)-(t.fr||0)));const free=soft(t.fr);t.ang=(t.ang||0)+(still?0:dt*free*2*PI/SPIN);
 const th=-.55+t.ang,bob=free*(.04*sin(time/1500)+.04),phi=phi0+free*.05*sin(time/2300);
 const cT=colTop(m.y1+1),landY=FL.F.level&&!full&&cT!==null?min(cT,max(yL,colBot)):colTop(full?m.y1+1:max(yL,colBot)),[,ly]=landY===null?[0,t.h+20]:see(0,landY,0,th,bob,phi),land=min(t.h+20,ly);
 t.landRel=land;t.sx=r0.left-el.getBoundingClientRect().left+t.w/2+t.colx;t.stop=o.top-ctop+t.top0;t.sland=o.top-ctop+land;const hits=!still&&!!(P&&P.pour);t.lands=hits?1:0;
 // ripples: a little all over, and rings running out from where the stream lands
 const wav=(x,y,z,r)=>.007*sin(x*9.1+y*5.3-time*.0021+r)+.005*sin(-z*8.3+y*7.7-time*.0017+1.3),
  ring=(d,a)=>hits?a*Math.exp(-d*3.2)*sin(d*34-time*.0075)*soft(d/.03):0;
 const dot=(x,y,z,nx,ny,nz,vis,r)=>{const c=cos(th),s=sin(th),cp=cos(phi),sp=sin(phi),NX=nx*c+nz*s,NZ0=-nx*s+nz*c,NY=ny*cp-NZ0*sp,NZ=ny*sp+NZ0*cp;
  const [X,Y,e]=see(x,y,z,th,bob,phi);if(X<-6||X>t.w+6||Y<-6||Y>t.h+6)return;
  const lam=max(0,NX*LIGHT3[0]+NY*LIGHT3[1]+NZ*LIGHT3[2]),tt=300+r*520,blink=sin(time/tt+r*60)*sin(time/(tt*2.7)+r*25);
  // the side facing you shows strongest, lit from the upper left; the far side shows faintly through the water
  const a=(NZ>0?.28+.72*lam:.1+.06*lam)*vis*(1+blink*.18);if(a<.02)return;
  const sz=max(1.6,2.4*e*kk)*(1+lam*.25*(NZ>0?1:0)+blink*.1);G.globalAlpha=min(1,a);G.drawImage(navy,X-sz/2,Y-sz/2,sz,sz)};
 if(fillF>0||full)for(let n=0;n<m.pts.length;n++){const [x,y,z,nx,ny,nz,r]=m.pts[n],[part,sp,dp,fy]=m.fl[n],run=!full&&dp<FL.F.near?soft((sT-sp)/.04):0;
  const k=stOf(part),g=FL.stages[k],hd=hypot(x-g.ox,z-g.oz),vis=(full?1:max(soft((lev[k]-fy)/.06+.2)*clamp((rad[k]-hd)/.04+.5),run))*fin*(MARK3[t.i%3]?MARK3[t.i%3](x,y,z):1);if(vis<.02)continue;
  const d=wav(x,y,z,r*6)+ring(hypot(x,y-landY,z),.014);dot(x+nx*d,y+ny*d,z+nz*d,nx,ny,nz,vis,r)}
 // the water's surface inside the shape while it fills
 if(!full&&live>=0){const sg=FL.stages[live],yL=lev[live];for(const [x,z,r] of m.flat){if(m.f(x,yL,z)>=0||FL.F.part(x,yL,z)!==sg.part||FL.F.dry&&FL.F.dry(x,yL,z)||hypot(x-sg.ox,z-sg.oz)>rad[live])continue;const d=hypot(x,z),u=.006*sin(x*11-time*.0024+r*3)+ring(d,.02),g=hits?.02*Math.exp(-d*3.2)*34*cos(d*34-time*.0075):0;
  dot(x,yL+u,z,-g*x/(d||1)*.3,1,-g*z/(d||1)*.3,soft((m.f(x,yL,z)/-.02))*fin,r)}}
 G.globalAlpha=1};
// how far the page still has to scroll before a box starts to fill (fill3 starts at t.u=0 where hold() applies, otherwise at Tb)
const due=t=>{const vh=innerHeight,o=t.box.getBoundingClientRect().top+(t.dy||0),T0=vh*.97-t.h*.6,Tb=min(T0-90,vh-t.h-30);t.due=t.u!=null?-t.u:o-Tb};
// ---- The stream. The second section's water itself becomes the stream: as the page scrolls on, the whole sheet slides down,
// exactly as it is, gathers into a funnel, runs down a wide trunk that divides into one branch for each picture, and falls into
// its shape. Nothing is added, thinned or faded: every dot keeps its size, its brightness and its neighbours. Each dot has two
// fixed coordinates: its depth d in the sheet (rows keep their spacing all the way along) and its place c across the sheet (the
// share of the sheet's visible water to its left, so each branch gets as much as the others). How far the sheet has slid depends
// only on the scroll (until the shapes start to fill) and on how full the shapes are: the lowest visible row reaches the shapes as
// they start to fill, the highest as they are full. Scrolling back reverses it all.
// WB, WE: half the width of a branch where it leaves the trunk and where it falls into its shape.
const WB=44,WE=30,WT=7,TIP=2.5,SW=60,SIDE=4; /* WT: half the width of a branch's tip, where it touches its shape; TIP: how much faster the water runs there, so it pours in thinly */ /* SIDE: how far (px) a dot in the stream may sit to one side of its place */ /* SW: how gently each row starts to slide */
const own=(P,li,n)=>P[5]?[P[0],P[1]+(P[3]-P[1])*li/n,P[2]+(P[4]-P[2])*li/n,P[1]+(P[3]-P[1])*(li+1)/n,P[2]+(P[4]-P[2])*(li+1)/n,0]:P; // a trunk sample seen from one lane: its third of the band
const stream={on:false,fed:[],head:0,hs:60,lanes:[],split:0,Lref:900,mat:null,live:false,bx:0,by:0,pi:1,rc:null,stamp:0,
 // what is wanted this frame, from the scroll alone; the shapes then know whether the water has reached them, and whether it still pours
 plan(){const S=this;S.fed=plan&&plan.length?plan.filter(p=>p.first).map(p=>p.i):[]; /* every picture in the first row gets its own branch */
  if(!plan)return;if(still){S.on=false;for(const p of plan){p.arr=true;p.pour=false}return}
  const vh=innerHeight,P0=60,Parr=past+min(...S.fed.map(i=>tiles[i].due)); /* the water reaches the shapes just as they start to fill */
  S.hs=max(60,Parr-P0);S.head=clamp((past-P0)/S.hs);S.on=past>P0||S.fed.some(i=>(tiles[i].fs||0)>0);
  for(const p of plan){const t=tiles[p.i];if(S.fed.includes(p.i)){p.arr=S.head>=1;p.pour=p.arr&&(t.fs||0)<1}else{p.arr=t.box.getBoundingClientRect().top-ctop<h*.75;p.pour=false}}},
 // the route, from where the button and the shapes are now. A piece of it is two edges that leave a cross-section (a0,b0) heading
 // d0 and reach another (a1,b1) heading d1; s is measured along the middle between them
 route(){const S=this,B=btn.getBoundingClientRect(),bl=B.left,bb=B.bottom-ctop,T=S.fed.map(i=>tiles[i]),row=T.length>1;
  const cub=(p0,d0,k0,p3,d3,k3,t)=>{const u=1-t,p1=[p0[0]+d0[0]*k0,p0[1]+d0[1]*k0],p2=[p3[0]-d3[0]*k3,p3[1]-d3[1]*k3];return[0,1].map(j=>u*u*u*p0[j]+3*u*u*t*p1[j]+3*u*t*t*p2[j]+t*t*t*p3[j])};
  const piece=(out,a0,b0,d0,k0,a1,b1,d1,k1,trunk)=>{for(let n=out.length?1:0;n<=40;n++){const t=n/40,a=cub(a0,d0,k0,a1,d1,k1,t),b=cub(b0,d0,k0,b1,d1,k1,t);out.push([0,a[0],a[1],b[0],b[1],trunk])}},
   fall=(out,t)=>{const y0=out[out.length-1][2],y1=t.sland;for(let n=1;n<=24&&y1>y0+2;n++){const y=y0+(y1-y0)*n/24;out.push([0,t.sx-WE,y,t.sx+WE,y,0])}},
   // narrows a branch from where it is WB wide (its share of the trunk at the split) to WT at its tip: same middle, same dots across it, eased (C1) along it
   taper=(L,i0)=>{let i=i0;while(i<L.length-1&&hypot(L[i][3]-L[i][1],L[i][4]-L[i][2])/2>WB+1e-6)i++;const s0=L[i][0],sL=L.L;
    for(let n=i+1;n<L.length;n++){const P=L[n],cx=(P[1]+P[3])/2,cy=(P[2]+P[4])/2,dx=P[3]-P[1],dy=P[4]-P[2],l=hypot(dx,dy)||1,hw=l/2,g=soft((P[0]-s0)/max(1,sL-s0)),v=hw+(WT-hw)*g;
     P[1]=cx-dx/l*v;P[2]=cy-dy/l*v;P[3]=cx+dx/l*v;P[4]=cy+dy/l*v}},
   measureS=(out,from,li=0,n3=1)=>{let s=out[from][0];for(let n=from+1;n<out.length;n++){const p=own(out[n-1],li,n3),c=out[n];s+=hypot((c[1]+c[3]-p[1]-p[3])/2,(c[2]+c[4]-p[2]-p[4])/2);out[n][0]=s}return s}; /* a branch goes on from its own third of the trunk's end */
  const DOWN=[0,1];let ym=h*.82-lift;S.lanes=[];
  if(row){const tight=bl-200<w*.03+120,top=min(...T.map(t=>t.stop)),Sx=tight?T[0].sx-50:min(T[0].sx-50,bl-150),x0=Sx-w*.2,x1=Sx+w*.2;ym=max(ym,bb+40); /* the mouth right above the split: the trunk only narrows on its way down, and the sheet gathers above it */S.x0=x0;S.x1=x1;S.ym0=ym+lift;const Sy=min(top-80,max(bb+.38*(top-bb),ym+150));
   const dx=0,dy=1,d=DOWN /* the trunk divides straight across, so it only narrows and never folds over itself */,Ws=T.length*WB,SL=[Sx-dy*Ws,Sy+dx*Ws],SR=[Sx+dy*Ws,Sy-dx*Ws];
   const trunk=[];piece(trunk,[x0,ym],[x1,ym],DOWN,.5*(Sy-ym),SL,SR,d,.4*hypot(Sx-(x0+x1)/2,Sy-ym),1);trunk[0][0]=0;S.split=measureS(trunk,0);
   T.forEach((t,i)=>{const f=k=>[SL[0]+(SR[0]-SL[0])*k/T.length,SL[1]+(SR[1]-SL[1])*k/T.length],a0=f(i),b0=f(i+1),e=t.stop-20,m=[(a0[0]+b0[0])/2,(a0[1]+b0[1])/2],L=trunk.map(r=>r.slice());
    piece(L,a0,b0,d,.45*max(30,e-m[1]),[t.sx-WE,e],[t.sx+WE,e],DOWN,.45*max(30,e-m[1]),0); /* bends no deeper than the room it has, so it never dips and turns back */fall(L,t);L.L=measureS(L,trunk.length-1,i,T.length);taper(L,trunk.length-1);S.lanes.push(L)})}
  else{const t=T[0],x0=w*.12,x1=w*.88,e=t.stop-20;ym=max(ym,bb+40);S.x0=x0;S.x1=x1;S.ym0=ym+lift;const L=[];piece(L,[x0,ym],[x1,ym],DOWN,.45*(e-ym),[t.sx-WE,e],[t.sx+WE,e],DOWN,.45*(e-ym),0);fall(L,t);S.split=0;L[0][0]=0;L.L=measureS(L,0);taper(L,0);S.lanes.push(L)}
  S.Lref=S.lanes.reduce((a,L)=>a+L.L,0)/S.lanes.length},
 // Once a frame, before the shapes: the route, how far the sheet has slid by the scroll, and whether the water has reached them
 frame(text){const S=this;S.live=false;if(!S.on||still||!S.fed.length)return;S.route();
  const key=[w,h,S.lanes.length].join();if(key!==S.mat)S.build(key);S.stamp++;
  const vh=innerHeight,t=tiles[S.fed[0]],o=t.box.getBoundingClientRect().top+(t.dy||0),Tb=min(vh*.97-t.h*.6-90,vh-t.h-30),P=plan[t.i],hr=(P&&P.row?t.box.closest(".three"):t.box.parentElement).getBoundingClientRect();
  S.ym=S.ym0-lift;S.g=S.ym-(h-lift);S.A=S.Lref+S.g+S.dmin+SW/2;S.U=h*.8;
  S.F=S.lanes.length>1?min(250,S.split*.8):250;
  // H: eases in, and reaches the shapes at the speed the filling then carries on at
  const span=t.u!=null?t.L+vh*.2:max(90,Tb-o+hr.top+hr.height/2-vh*.58);S.dq(span);const kk=max(0,min(3,S.B/span*S.hs/max(60,S.A))),x=S.head;
  S.H=(3-kk)*x*x+(kk-2)*x*x*x;const c=title.getBoundingClientRect();S.ttl=[c.left,c.right,c.top-ctop,c.bottom-ctop];
  for(const p of plan)if(S.fed.includes(p.i)){p.arr=S.head>=1;p.pour=p.arr&&(tiles[p.i].fs||0)<1}
  S.live=true},
 // which rows join (up to d1) and how long the last of them waits (Qs, in the units of Q). The horizon band (the far 40% of the
 // visible rows) never joins; the last row that does starts only once it has left the top of the screen (lift Ls), before the
 // water has reached the shapes (Q = A H) or while they fill (Q = A + f B). It is snapped to a real row, so it is the last water
 dq(span){const S=this;if(S.d1k!==S.mat){S.d1k=S.mat;const Parr=S.hs+60,cap=.6;let d1=max(S.dmin+.6*(S.dmax-S.dmin),h+40-Parr-cap*span);
   let lo=-1e9,hi=1e9;for(const p of dots)if(p.mat){if(p.dd<=d1+1e-6&&p.dd>lo)lo=p.dd;if(p.dd>=d1-1e-6&&p.dd<hi)hi=p.dd}
   S.d1=lo>S.dmin&&(h+40-lo-Parr)/span<=cap?lo:hi<1e9?hi:min(S.dmax,d1); /* a real row; the one above if the one below would start too late */
   const Ls=h+40-S.d1;if(Ls<=Parr){const x=clamp((Ls-60)/S.hs);S.qf=-1;S.qh=x}else{S.qf=min(cap,(Ls-Parr)/span);S.qh=1}}
  // before arrival Qs = A H(x), and H's end slope kk itself depends on Qs (through B): solved together (H = h0 - kk c)
  const r=S.d1-S.dmin;if(S.qf<0){const x=S.qh,h0=x*x*(3-2*x),c=x*x*(1-x),q=S.hs/span/max(60,S.A);let Qs=(S.A*h0-c*(r+4)*q*S.A)/(1+c*q*S.A);
   const kk=(Qs+r+4)*q;if(kk<0||kk>3){const k2=max(0,min(3,kk));Qs=S.A*(h0-k2*c)}S.Qs=Qs}else S.Qs=(S.A+S.qf*(r+4))/(1-S.qf);
  S.B=S.Qs+r+4} /* 4 px past the end, so the last row is surely inside its shape when the shapes are full */,
 // after the shapes have filled for this frame: how far the sheet has slid (D), from the scroll and the shapes' fill now. Each
 // lane's own length after the split is reached by a smooth stretch, the same speed as the trunk at the split
 sync(){const S=this;if(!S.live)return null;const fs=S.fed.reduce((a,i)=>a+min(tiles[i].fs||0,tiles[i].want??1),0)/S.fed.length, /* never ahead of the scroll: on the way back the sheet follows the scroll while the shapes drain */sp=S.split,Lr=S.Lref;
  S.Q=S.H*(S.A+fs*S.B);
  S.now=S.lanes.map(L=>{const bl=min(150,max(1,(Lr-sp)/2)),kk=max(.2,1+(L.L-Lr)/max(1,Lr-sp-bl/2));
   const Lb=max(1,L.L-sp),q=(TIP-1)/7; /* g: 0 to 1 over the branch, speed 1 where it leaves the trunk and TIP at the tip, never below about .7 */
   return{L,sm:tau=>{if(tau<=sp)return tau;const x=tau-sp,u=x/bl,r=tau+(kk-1)*(u<1?bl*(u*u*u-u*u*u*u/2):x-bl/2),v=clamp((r-sp)/Lb),v2=v*v,v7=v2*v2*v2*v;
    return r>=sp+Lb?r:sp+Lb*(v+q*v7-q*v2*(3-2*v))}}});return S.now},
 // the sheet's coordinates, for this layout: d, depth above its resting bottom edge; c, the share of the sheet's visible water to
 // its left (a smoothed running total, from far enough to the left that no dot left out can ever be seen, even thrown by a wave)
 build(key){const S=this,n=S.lanes.length,A=-90-2*U-100,Z=w+90,NB=96;S.mat=key;S.d1k=null;const hb=new Float64Array(NB);let dmin=1e9,dmax=-1e9,j0=1e9,j1=-1e9;
  for(const p of dots){p.mat=p.xr>=A&&p.xr<=Z;if(!p.mat)continue; /* beyond A and Z a dot is never drawn, here or in the plain sea */p.dd=h-p.yr;j0=min(j0,p.gj);j1=max(j1,p.gj);const v=clamp(((1-p.es[1])**1.7-p.rank)/.03);
   if(v>0&&p.xr>-60&&p.xr<w+60&&p.yr>-60&&p.yr<h+30){dmin=min(dmin,p.dd);dmax=max(dmax,p.dd)}hb[min(NB-1,Math.floor((p.xr-A)/(Z-A)*NB))]+=v+.02}
  for(let r=0;r<3;r++){const o=hb.slice();for(let k=0;k<NB;k++)hb[k]=(o[max(0,k-1)]+2*o[k]+o[min(NB-1,k+1)])/4}
  const C=[0];for(let k=0;k<NB;k++)C.push(C[k]+hb[k]);S.dmin=dmin<1e9?dmin:0;S.dmax=dmax>-1e9?dmax:h;S.j0=j0;S.rc=new Float64Array((j1-j0+1)*n*9);S.tmp=new Float64Array(9);
  // each row's depth and the depth of the row just ahead of it (the head row gets one as far ahead as the row behind it is behind)
  const rd=new Float64Array(j1-j0+1).fill(NaN);for(const p of dots)if(p.mat)rd[p.gj-j0]=p.dd;const ds=[...new Set(rd.filter(v=>v===v))].sort((a,b)=>a-b);
  S.ra=rd.map(d=>{if(d!==d)return d;const k=ds.indexOf(d);return k>0?ds[k-1]:d-((ds[1]??d+STEP)-d)});
  // a smooth running total (monotone cubic through the bin totals), so the sheet narrows without a kink anywhere
  const M=C.map((_,k)=>k===0?C[1]-C[0]:k===NB?C[NB]-C[NB-1]:2/(1/(C[k]-C[k-1])+1/(C[k+1]-C[k])));
  for(const p of dots)if(p.mat){const f=max(0,min(NB-1e-6,(p.xr-A)/(Z-A)*NB)),k=Math.floor(f),t=f-k,t2=t*t,t3=t2*t,c=(C[k]*(2*t3-3*t2+1)+M[k]*(t3-2*t2+t)+C[k+1]*(3*t2-2*t3)+M[k+1]*(t3-t2))/C[NB],li=min(n-1,Math.floor(c*n));p.c=c;p.li=li;p.ul=max(-1,min(1,2*(c*n-li)-1))}},
 // the sheet at slide s, for lane li: weight (R[o+1]), sea movement kept (R[o+2]), the two ends of the line across it, in the trunk or not, place along
 geo(s,li,mr,R,o){const S=this,W0=soft((s+S.U)/(S.U+S.F));R[o+1]=mr*W0; /* a row is drawn in only once it has started to slide */
  if(s<0){R[o+2]=1-mr*.75*W0;R[o+3]=S.x0;R[o+4]=S.ym+s;R[o+5]=S.x1;R[o+6]=S.ym+s;R[o+7]=1;R[o+8]=-1}
  else{const M=S.now[li],L=M.L,sr=M.sm(s),sp=S.split,n3=S.lanes.length;let a=0,b=L.length-1;while(b-a>1){const c=(a+b)>>1;L[c][0]<=sr?a=c:b=c}
   const inT=n3>1&&sr<sp,P=inT?L[a]:own(L[a],li,n3),Q=L[b],u0=clamp((sr-P[0])/((Q[0]-P[0])||1));R[o+2]=1-mr*(.75*W0+.25*soft((sr-L.L+80)/80));
   R[o+3]=P[1]+(Q[1]-P[1])*u0;R[o+4]=P[2]+(Q[2]-P[2])*u0;R[o+5]=P[3]+(Q[3]-P[3])*u0;R[o+6]=P[4]+(Q[4]-P[4])*u0;R[o+7]=inT||n3<2?1:0;R[o+8]=sr}},
 // how far along the sheet a row of the lattice has slid (s), from its depth
 slide(d){const S=this,u=max(0,(d-S.dmin)/max(1,S.d1-S.dmin)),x=S.Q-S.Qs*u*Math.sqrt(u);return (x<=0?0:x<SW?x*x/(2*SW):x-SW/2)-d-S.g},
 // where one dot of the sheet is now (bx,by), and how much of the sea's own movement it keeps (pi); false once in its shape.
 // Everything but the place across is the same for a whole row of the lattice, so it is worked out once a row and lane.
 // Once in the stream the rows break up: each dot sits its own fixed share (ja) of the way towards the row ahead, and a little
 // to one side (js), so the water runs as an even scatter, not lines. k brings this in as the row nears the trunk: 0 in the sea
 carry(p){const S=this,u=max(0,(p.dd-S.dmin)/max(1,S.d1-S.dmin)),x=S.Q-S.Qs*u*Math.sqrt(u),Dr=x<=0?0:x<SW?x*x/(2*SW):x-SW/2,s=Dr-p.dd-S.g;if(s>=S.Lref)return false;const mr=soft(Dr/120);
  let R=S.rc,o=((p.gj-S.j0)*S.lanes.length+p.li)*9;if(R[o]!==S.stamp){R[o]=S.stamp;S.geo(s,p.li,mr,R,o)}
  const k=mr*soft((s+S.U)/S.U);S.k=k;S.s2=s;
  const ja=p.dd>=S.d1&&p.ja<1/7?0:p.ja; /* the lowest share of the last row stays on its line, so the last water lands exactly when it did */
  if(k*ja>1e-4){const s2=s+k*ja*max(0,S.slide(S.ra[p.gj-S.j0])-s);if(s2>=S.Lref)return false;S.s2=s2;R=S.tmp;o=0;S.geo(s2,p.li,mr,R,o)}
  S.sr=R[o+8];S.inT=R[o+7];
  const wt=R[o+1],uu=R[o+7]?2*p.c-1:p.ul,cy=S.ym+S.s2;S.pi=R[o+2];
  S.bx=p.xr+(R[o+3]+(R[o+5]-R[o+3])*(uu+1)/2-p.xr)*wt+k*p.js*SIDE*min(1,hypot(R[o+5]-R[o+3],R[o+6]-R[o+4])/(2*WB));S.by=cy+(R[o+4]+(R[o+6]-R[o+4])*(uu+1)/2-cy)*wt;return true}};
const draw=dt=>{
 ctop=el.getBoundingClientRect().top;const text=look(dt),top=ctop,low=soft(flow);view(TILT+(LOW-TILT)*low);const balls=risen(dt);paint();swell(dt);if(wave.on)shade();for(const t of tiles)anchor(t,dt);stream.frame(text);for(const t of tiles)fill3(t,dt);const FL=stream.sync();
 for(const p of dots){
  // the stream: each lane sets off in its own time, bends a little towards the viewer, and settles on the other side
  const u=soft(flow*1.4-p.lane*.4),X0=p.x-DRIFT*u+p.jx*low,V0=p.v+(p.jv-p.sp)*low-85*sin(PI*u)*(.4+p.lane*.6),[sx,sy]=see(X0,V0,0);let mov=false,bxr=0,byr=0,pk=1;
  // in the stream: moved from where the sea has it by how far its place in the sheet has been carried, keeping (pk) part of its own movement
  if(FL&&p.mat&&p.dd<=stream.d1){if(!stream.carry(p))continue;bxr=stream.bx-p.xr;byr=stream.by-p.yr+lift;pk=stream.pi;mov=bxr*bxr+byr*byr>1e-6||pk<1}
  const ox=mov?bxr+(pk-1)*(sx-p.xr):0,oy=mov?byr+(pk-1)*(sy-p.yr):0;
  if(sx+ox<-90-U*2*wave.A||sx+ox>w+90||(mov?sy+oy-lift<-90||sy+oy-lift>h+90:sy>h+90)){p.s=-1;continue}
  // e: 0 where the surface is whole, 1 where it has come apart. It travels with the dots, so the sheet stays one piece
  const e=p.es[0]+(p.es[1]-p.es[0])*u;
  let want=clamp(((1-e)**1.7-p.rank)/.03);const tx=sx+ox,ty=sy-lift+oy;
  if(want)for(const t of text)if(tx>t[0]-16&&tx<t[1]-(wide?45:0)+p.r*(wide?110:20)&&ty>t[2]-14+p.r2*10&&ty<t[3]+2+p.r2*14){want=0;break}
  p.s=still||p.s<0?want:p.s+max(-dt/200,min(dt/200,want-p.s));if(p.s<.01)continue;
  const lit=flicker(p)*soft(p.s);if(lit<.02)continue;
  // free: the waves die out before they reach a risen sphere, so nothing ripples on it
  let free=1,on=null;
  for(const b of balls){b.d=hypot(X0-b.x,V0-b.v)||1;free*=1-b.wake*(1-soft((b.d-b.pull*1.02)/(b.r*.5)))}
  let x=X0,v=V0,up=0,slope=0;
  for(const [kx,kv,a0,s,n] of swells){const a=a0*free,f=X0*kx+V0*kv-time*s*2,si=sin(f),co=cos(f);up+=a*co;x-=a*.75*si*kx/n;v-=a*.75*si*kv/n;slope+=a*n*si}
  for(const d of drops){const r=hypot(X0-d.x,V0-d.v),t=(time-d.t)/1000,f=r-t*105,near=Math.exp(-f*f/9000)*Math.exp(-t*.42)*min(1,t*1.5)*d.a*free;if(near>.05){up+=near*cos(f*.062);slope+=near*.05*sin(f*.062)}}
  const stray=e*e*STEP*3;
  x+=p.dx*stray+sin(time/p.t+p.r*40)*(1.5+e*16);v+=p.dy*stray+cos(time/(p.t*1.2)+p.r*70)*(1.5+e*16);
  for(const b of balls){b.ax=x-b.x;b.av=v-b.v;b.d=hypot(b.ax,b.av)||1;if(b.d<b.pull)on=b}
  let light=0,dry=0,shown=1;
  let splash=0,mark=0,away=1;
  if(wave.on){
   const ax=x-wave.x,av=v-wave.v,G=wave.go,along=ax*G[0]+av*G[1],side=-ax*G[1]+av*G[0],c=side/wave.wide;
   if(c>-1.6&&c<1.6){
    carry(along,side);let f=to.f,b=0;const {foam,t}=to,rise=to.u,busy=min(1,rise/(wave.H*.25));mark=to.hollow*.6+to.lip*.8-.2*wave.A*min(1,to.u/wave.H)*(1-to.hollow);
    // foam: the broken water tumbles
    if(foam>.01){const a=time/(380+p.r3*260)+p.r*6.3;f+=foam*U*.3*sin(a);b+=foam*U*.2*cos(a*.8+p.r2*6);up+=foam*U*.1*(1+cos(a))*p.r2}
    // the break throws the dots around the lip forward, high and low, and the thin sheet of water then drains back
    // after the break the thrown water keeps drifting to the right and fades; it is back in place, unseen, before the next wave
    const late=t-HIT-220-(1-p.r)*320,place=(along-to.hit-wave.H*GATHER*.15)/(wave.H*GATHER*.4),strong=wave.A*Math.exp(-place*place-c*c*c*c*1.6),thrown=min(1,strong*60)*soft(wave.k);
    if(late>0){const reach=U*(wide?(.5+4*p.r):(.3+1.9*p.r))*strong,back=1-soft((late-1550)/150),out=(1-Math.exp(-late/1100))*back,fly=late/(700+1300*p.r2);
     f+=reach*out*(.35+.4*p.r2)+strong*U*min(late,1550)/5000*back;b-=(.2+.5*p.r3)*reach*out;if(fly<1)up+=U*(.03+.16*p.r2*p.r2)*strong*4*fly*(1-fly);splash=strong*out*soft(reach/U);mark+=splash*.3;
     // gone from sight, the water is back in its place and fills in again from the left
     away=1-thrown*(late<1700?soft((late-500)/1100):1-soft((late-1750-soft((place+2)/4)*900)/800))}
    // the surface is alive: small waves run up the face and over the crest, and the water itself is drawn upwards in pulses
    if(busy>.01){const s1=along*.05+side*.017+time*.0052+p.lane,s2=along*.031-side*.034+time*.0037,s3=side*.052+along*.012-time*.0029,n=busy*(1-.6*foam)*U*(.022*sin(s1)+.026*sin(s2)+.018*sin(s3)),pull=busy*U*.05*sin(s2+1.3);
     f+=n*to.nf+pull*to.nu;up+=n*to.nu-pull*to.nf;mark+=busy*(1-foam)*(.2*cos(s1)+.16*cos(s2)+.08*cos(s3));}
    up=up*(1-.45*busy)+rise;x+=f*G[0]-b*G[1];v+=f*G[1]+b*G[0]}}
  // drawn in towards each sphere, matching its edge, with rings running outwards.
  // A sphere takes over from its neighbours only as fast as it rises, so no dot is passed on with a jolt.
  let mx=0,mv=0,mu=0,ms=0;
  for(const b of balls){const f=b.d-b.pull;if(b===on||f>b.carry*4)continue;
   let only=1;for(const o of balls)if(o!==b)only*=1-o.wake*(1-soft((o.d/o.pull-1)/.7));if(only<.001)continue;
   const m=b.d-(b.D+b.slip*f)*Math.exp(-f/b.L),q2=m-b.rim,ring=b.wake*b.power*Math.exp(-q2/b.carry)*soft(q2/60)*only;
   mx+=b.ax/b.d*(m-b.d)*only;mv+=b.av/b.d*(m-b.d)*only;
   mu+=ring*(7*cos(q2*.055-time*.0026)+5*Math.exp(-q2/30))-b.rim*b.cap/b.pull*f*Math.exp(-f/(b.pull*.07))*only;ms+=ring*.3*sin(q2*.055-time*.0026)}
  if(on){ // this dot rides on a sphere
   const b=on,a=b.cap*b.d/b.pull,wet=(b.d/b.pull)**6,th=b.turn||0,ux=b.ax/b.d,uv=b.av/b.d,nx=(ux*cos(th)-uv*sin(th))*sin(a),nv=(ux*sin(th)+uv*cos(th))*sin(a),nu=cos(a) /* turned by th about its upright axis: the whole sphere turns as one, like a globe */;
   x=b.x+nx*b.r;v=b.v+nv*b.r;up=up*(1-(1-wet)*b.wake)+b.c+b.r*nu;dry=(1-wet)*b.wake;
   const px=x,py=v*ca+up*sa,pz=v*sa-up*ca+FAR,face=-(nx*px+(nv*ca+nu*sa)*py+(nv*sa-nu*ca)*pz)/hypot(px,py,pz);
   shown=soft(face/.08);light=max(0,-.5*nx+.3*-nv+.81*nu)}
  x+=mx;v+=mv;up+=mu;slope+=ms;
  // hidden behind a sphere?
  for(const b of balls)if(b!==on){const px=x,py=v*ca+up*sa,pz=v*sa-up*ca+FAR,l=hypot(px,py,pz),by=b.v*ca+b.c*sa,bz=b.v*sa-b.c*ca+FAR,along=(b.x*px+by*py+bz*pz)/l,far=sqrt(max(0,b.x*b.x+by*by+bz*bz-along*along));
   if(far<b.r&&l>along-sqrt(b.r*b.r-far*far))shown*=soft((far-b.r*.98)/(b.r*.02))}
  if(shown<.02)continue;
  let [X,Y0,z]=see(x,v,up),Y=Y0-lift;if(!mov&&(X<-9||X>w+9||Y<-9||Y>h+9))continue; /* the water goes up with its section: drawn lift higher */
  if(shown<.02)continue;
  if(wave.on){const n=near[Math.round(Y0/CELL)*nw+Math.round(X/CELL)];if(n<1e8){shown*=1-soft((FAR+v*sa-up*ca-n-34)/26)*soft(wave.k);if(shown<.02)continue}
   if(splash*wave.k>.02)for(const t of text)if(X>t[0]-8&&X<t[1]+8&&Y>t[2]-4&&Y<t[3]+4){shown*=1-.4*min(1,splash*3);break}}
  // in the stream the sea's own movement shrinks with the stream, and never more than a few pixels, so the narrow branches stay whole
  if(mov){const ex=X-p.xr,ey=Y0-p.yr,q=pk/(1+(1-pk)*hypot(ex,ey)/24);X+=bxr+(q-1)*ex;Y+=byr+(q-1)*ey;if(X<-9||X>w+9||Y<-9||Y>h+9)continue}
  if(FL){const z=stream.ttl,f=max(z[0]-X,X-z[1],z[2]-Y,Y-z[3]);if(f<10){shown*=soft(f/10);if(shown<.02)continue}} /* the stream passes the title without crossing it */
  const blink=sin(time/p.t2+p.r*60)*sin(time/(p.t2*2.7)+p.r*25);
  const alpha=((.5+slope*1.5+(wave.on?0:up*.008)+mark+blink*.24)*(1-dry)+(.2+light**2*.95+blink*.14)*dry)*lit*shown*away;
  if(alpha<.015)continue;const d=max(1.7,DOT*2*z*k)*(1+blink*.14+(wave.on?0:max(0,up)*.012*(1-dry))+max(0,mark)*.6+light*.22*dry);
  g.globalAlpha=min(1,alpha);g.drawImage(ink(X,Y,p.r3),X-d/2,Y-d/2,d,d)}
 g.globalAlpha=1};
const fit=()=>{
 w=el.clientWidth;h=el.clientHeight;if(!w||!h)return;q=min(devicePixelRatio||1,2);el.width=w*q;el.height=h*q;g.setTransform(q,0,0,q,0,0);
 wide=w>=960;k=wide?1:.62;cx=wide?w*.6:w/2;cy=h*(wide?.5:.52);U=wide?min(215,w*.145,h*.27):min(165,w*.44);VB=max(1,(h-cy)*FAR/(cos(LOW)*FAR*k+(h-cy)*sin(LOW)));
 for(const s of scenes){s.x=wide?(s.name==="start"?w*.135:-w*.36):0;s.v=s.name==="start"?(wide?70:10):(wide?-50:-40)} /* the first sphere sits further back, so higher on the screen */ DRIFT=wide?w*.495:w*.9;
 const o=sea.getBoundingClientRect();for(const p of spans){const b=p.s.getBoundingClientRect();p.x=(b.left+b.right)/2;p.y=(b.top+b.bottom)/2-o.top}
 dots=[];
 for(let j=-42;j<92;j++)for(let i=-120;i<190;i++){const x=(i+(j&1)*.5)*STEP,v=j*STEP,sp=spread(v),[X,Y]=(view(TILT),see(x,v,0)),[far,Y2]=(view(LOW),see(x-DRIFT,v-sp,0));if(far>w+60||X<-60-U*2||(Y>h+90||Y<-60)&&(Y2>h+90||Y2<-60))continue;
  const r=rnd(i*127.1+j*311.7),r2=rnd(i*269.5+j*183.3),r3=rnd(i*61.7+j*97.9);
  const mask=(a,b,y)=>min(1,1-(1-a)*(1-b)*(1-.95*(1-soft((y+.1)/.44)))*(1-soft((y-.74)/.32)));
  const es=scenes.map((s,n)=>{const XX=n?far:X,xx=n?x-DRIFT:x,X2=n?1-XX/w:XX/w,e=wide?mask(1-soft((X2+.02)/.66),.6*soft((X2-.84)/.24),(n?Y2:Y)/h):mask(.3*(1-soft(XX/w/.3)),.3*soft((XX/w-.7)/.24),(n?Y2:Y)/h);
   let calm=1;for(const b of s.balls)calm=min(calm,soft((hypot(xx-s.x-b[0]*U,v-s.v-b[1]*U)-b[2]*U*1.15)/(max(.5,b[2])*U*.75)));if(n)calm=soft((hypot((xx-s.x)*.9,v-s.v)-U*1.9)/(U*.9));return e*calm});
  dots.push({x,v,sp,jx:(rnd(i*13.7+j*29.1)*2-1)*JIT*STEP,jv:(rnd(i*71.3+j*7.9)*2-1)*JIT*STEP,es,xr:far,yr:Y2,gi:i,gj:j, /* jx, jv: the fixed offsets that break up the grid, which the low camera lines up into columns */ja:(((i*3+j*5)%7+7)%7+.15+.7*rnd(i*91.7+j*53.3))/7,js:rnd(i*37.9+j*171.3)*2-1, /* ja: every run of 7 dots along a row covers all 7 parts of the gap ahead (7, not 8, so it never lines up with the 8x8 dither) */lane:.5+.5*sin(v/230+.6),r3:rnd(i*17.3+j*41.9),rank:B[(j&7)*8+(i&7)]*.8+r3*.2,s:-1,r,r2,dx:r*2-1,dy:r2*2-1,t:1900+r2*2600,t2:300+r*520,every:9000+r2*9000,off:240+r3*300})}
 // One sheet of water runs behind all three boxes: each box shows its own part of it, the next part along, so a ripple that
 // starts in one box carries on into the others. OFF: how far along the sheet each box looks, one box width and the gap apart.
 for(const t of tiles)place(t);const ok=tiles.filter(t=>t.w&&t.kfit);if(ok.length){const K=min(...ok.map(t=>t.kfit)),t0=ok[0],CY=t0.h*.58-K*t0.ymid; const rects=ok.map(t=>t.box.getBoundingClientRect()),row=rects.every(r=>Math.abs(r.top-rects[0].top)<9),L=min(...rects.map(r=>r.left)),FW=max(...rects.map(r=>r.right))-L;
  tiles.forEach(t=>place(t,K,CY));
  // the water sheet: side by side, one view across the whole row; stacked, each box its own window, looking at the next part along.
  // Seen from the first section's height, so the box's top edge is about half as near as its bottom.
  const T=min(...rects.map(r=>r.top)),W=row?FW:t0.w;fab.s=wide?1:.62;fab.cx=W/2;fab.cy=0;
  ok.forEach((t,i)=>{const r=rects[i];t.row=row;t.ox=row?r.left-L:0;t.oy=row?r.top-T:0;t.off=row?0:i*Math.round(t.w*1.6/STEP)*STEP})}
 stream.mat=null;measure();
 draw(0)};
const B=[0,32,8,40,2,34,10,42,48,16,56,24,50,18,58,26,12,44,4,36,14,46,6,38,60,28,52,20,62,30,54,22,3,35,11,43,1,33,9,41,51,19,59,27,49,17,57,25,15,47,7,39,13,45,5,37,63,31,55,23,61,29,53,21].map(v=>(v+.5)/64);
let seen=false,cost=6; // cost: how long one picture takes to draw, in ms; slow devices draw half as often
const loop=t=>{if(!seen)return;if(t-last>=(cost>10?32:14)){const dt=min(t-last,100),began=performance.now();time+=dt;last=t;
  if(time>next){const p=dots[Math.floor(Math.random()*dots.length)];if(p&&p.s>.5){const l=soft(flow);drops.push({x:p.x+(p.jx-DRIFT)*l,v:p.v+(p.jv-p.sp)*l,t:time,a:9+Math.random()*5})}drops=drops.filter(d=>time-d.t<9000);next=time+3200+Math.random()*3200}
  draw(dt);cost+=(performance.now()-began-cost)*.05}requestAnimationFrame(loop)};
new ResizeObserver(fit).observe(el);document.fonts.ready.then(fit);setTimeout(()=>sea.classList.add("ready"),300); // no colour fade while the page is opening

if(still){const again=()=>{if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;draw(0)})}};addEventListener("scroll",again,{passive:true})}
else new IntersectionObserver(e=>{const now=e[e.length-1].isIntersecting;if(now&&!seen){seen=true;last=performance.now();requestAnimationFrame(loop)}else seen=now}).observe(el);
}