// The clock advances only while the 3D study is on screen. Light, planting,
// glass and airborne particles share the same eased interpolation weights.
const names=['Spring','Summer','Monsoon','Autumn','Winter'];
const HOLD=5, BLEND=3;
const unit=x=>Math.max(0,Math.min(1,x));
const smooth=x=>x*x*(3-2*x);
export function seasonAt(t){
  const interval=HOLD+BLEND;
  const from=Math.floor(t/interval)%names.length,to=(from+1)%names.length;
  const blend=smooth(unit((t%interval-HOLD)/BLEND));
  const weights=[0,0,0,0,0];
  weights[from]=1-blend;weights[to]=blend;
  return {from,to,blend,weights,active:blend<.5?from:to};
}

// Compute material colours just once, when the mesh is built. The geometry
// and its normals stay shared by all five seasons and both renderers.
export function palette({rgb,mat,n,pts,layer}){
  const [r,g,b]=rgb,up=Math.max(0,n[1]);
  if(mat===1)return [[86,145,152],[103,160,163],[48,100,124],[144,117,89],[170,139,97]];
  if(mat===4)return [[100,183,181],[67,187,191],[62,129,153],[111,166,160],[174,211,226]];
  if(mat===3&&g>r){
    const hedge=pts[0][1]<1.25, bright=r>125;
    const offset=(r-110)*.63;
    const spring=hedge?[118,159,107]:bright?[255,187,197]:[214,120,145];
    const summer=bright?[117,159,73]:[72,124,75];
    const monsoon=bright?[80,137,94]:[43,99,84];
    const autumn=bright?[238,147,50]:[187,75,29];
    const winter=[94,131,139].map((v,c)=>v+unit(up*1.7)*[141,114,111][c]);
    return [spring,summer,monsoon,autumn,winter].map(col=>col.map(v=>Math.max(0,Math.min(255,v+offset))));
  }
  const tints=[[1,1,1],[1.05,1,.91],[.74,.85,.93],[1.05,.90,.76],[.84,.93,1.04]];
  // Accumulation is limited to exposed, upward-facing surfaces.
  const exposed=layer===4 || pts[0][2]>3.5 || g>r;
  const snow=up*(mat===5 ? .22 : exposed ? .97 : .54);
  return tints.map((t,i)=>rgb.map((v,j)=>{
    const lit=v*t[j];
    return Math.min(255,i===4?lit+([225,242,255][j]-lit)*snow:lit);
  }));
}

const shades=[['#ea81a0','#ffbfd1','#cc627f','#fff0e7'],['#fff5a9','#fffeea'],[],
              ['#bd572b','#df8429','#a94726','#eca236']];
function shapes(){
const petal=new Path2D('M0 0 Q-1.3 -.9 -.33 -1.57 L-.07 -1.39 Q.57 -1.94 .67 -1.05 Q.82 -.36 0 0Z');
const leaf=new Path2D('M0 0 Q-1.05 -.61 -.61 -1.19 L-.29 -1.03 L-.08 -1.96 Q.96 -1.15 .55 -.52 L.37 -.65 Q.39 -.23 0 0Z');
return {petal,leaf};
}
const turn=Math.PI*2;
export function atmosphere(stage){
  const {petal,leaf}=shapes();
  const sky=document.querySelector('.tones'),lake=document.querySelector('.lake');
  const panes=Array.from(sky.children),badge=stage.querySelector('.season');
  const title=badge.querySelector('span'),icon=badge.querySelector('use');
  const surface=stage.querySelector('.weather'),ctx=surface.getContext('2d');
  let w=1,h=1,scale=1,area=1,current=-1,painted=-1;
  let seed=6301;
  const rnd=()=>((seed=seed*16807%2147483647)-1)/2147483646;
  const points=Array.from({length:440},()=>({x:rnd(),y:rnd(),z:rnd(),phase:rnd()*turn,speed:rnd()}));
  function resize(expanded){
    const parent=expanded?stage:lake;
    if(parent!==sky.parentNode)parent.append(sky);
    const rect=surface.getBoundingClientRect();
    w=Math.max(1,rect.width);h=Math.max(1,rect.height);
    area=Math.min(1.3,Math.max(.34,w*h/1160000));
    scale=Math.min(1.5,devicePixelRatio||1,Math.sqrt(1800000/(w*h)));
    const width=Math.round(w*scale),height=Math.round(h*scale);
    if(surface.width!==width||surface.height!==height){
      surface.width=width;surface.height=height;
    }
    painted=-1;
  }
  function particles(t,kind,opacity,expanded){
    const rain=kind===2,sun=kind===1,snow=kind===4;
    const count=Math.floor([56,42,320,44,180][kind]*area);
    const mobile=w<900&&h>w*.75, wind=Math.sin(t*.68)*.11;
    ctx.setTransform(scale,0,0,scale,0,0);
    for(let i=0;i<count;i++){
      const {x,y,z,phase,speed}=points[i];
      const q=.45+z*.92;
      const fall=rain?580+speed*395:sun?-12-speed*5:snow?39+speed*25:46+speed*26;
      const v=(y+(t*q*fall)/(h+52)+3e4)%1;
      const yy=v*(h+52)-26;
      const drift=rain?-t*fall*q*.19:t*q*(sun?15:snow?24:36)+Math.sin(t*(.9+speed*.7)+phase)*26+wind*58;
      const xx=((x+(drift/(w+86))+3e4)%1)*(w+86)-43;
      const clearText=expanded||mobile?1:.18+.82*smooth(unit((xx/w-.24)/.28));
      const alpha=opacity*clearText*(.37+z*.57)*unit(v*9)*unit((1-v)*9);
      if(rain){
        const length=q*14;
        ctx.strokeStyle=i%3?'#ffffff':'#56829b';ctx.lineWidth=.5+q*.5;ctx.globalAlpha=alpha*.75;
        ctx.beginPath();ctx.moveTo(xx,yy);ctx.lineTo(xx-length*.19,yy+length);ctx.stroke();
        if(i<44*area&&!expanded){
          const r=(t*1.17+phase)%1;
          ctx.globalAlpha=(1-r)*.56*opacity;ctx.lineWidth=1;ctx.strokeStyle='#edfaff';
          ctx.beginPath();ctx.ellipse(x*w,h*(.735+y*.24),r*17,r*3.4,0,0,turn);ctx.stroke();
        }
      }else if(snow||sun){
        const pulse=sun?.52+.45*Math.sin(phase+t*2):.93;
        ctx.globalAlpha=alpha*pulse;
        ctx.fillStyle=snow?'#fff':shades[1][i%2];
        ctx.beginPath();ctx.arc(xx,yy,q*(sun?2.6:2.25),0,turn);ctx.fill();
        if(z>.72){
          ctx.globalAlpha=alpha*pulse*.18;
          ctx.beginPath();ctx.arc(xx,yy,q*(sun?7:3.3),0,turn);ctx.fill();
        }
      }else{
        const angle=phase+t*(.62+speed)+Math.sin(t*1.8+phase)*.62;
        const d=scale*q*(kind===0?5.45:6.55)*(mobile?.78:1);
        const tilt=.25+.75*Math.abs(Math.sin(t*(2+speed)+phase));
        const a=Math.cos(angle)*d,b=Math.sin(angle)*d;
        ctx.setTransform(a*tilt,b*tilt,-b,a,xx*scale,yy*scale);
        ctx.fillStyle=shades[kind][i%4];ctx.globalAlpha=alpha;ctx.fill(kind===0?petal:leaf);
      }
    }
  }
  function draw(t,season,expanded){
    // Keep the fine airborne effects at 30 Hz even on high-refresh displays.
    if(painted>=0&&t>=painted&&t-painted<.032)return;
    painted=t;
    const {active,weights}=season;
    if(current!==active){
      title.textContent=names[active];
      icon.setAttribute('href','#season-'+active);current=active;
    }
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,surface.width,surface.height);
    for(let i=0;i<names.length;i++){
      const opacity=String(Math.round(weights[i]*100)/100);
      if(panes[i].style.opacity!==opacity)panes[i].style.opacity=opacity;
      if(weights[i]>.002)particles(t,i,weights[i],expanded);
    }
  }
  return {draw,resize};
}
