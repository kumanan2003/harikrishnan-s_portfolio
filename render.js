import {palette,seasonAt} from './seasons.js';
import {buildHouse} from './building.js';
const spring=seasonAt(0);

// A single static triangle buffer. The vertex shader moves each storey and
// orbits the camera, so an animated frame only needs a few uniform updates.
const vs=`#version 300 es
in vec3 pos,normal,tint,summer,monsoon,autumn,winter;
uniform vec4 season;
uniform float snow;
in vec2 st;
in float material, layer;
out vec3 vTint,vN,vPos;
flat out float vMat,vLevel;
out vec2 uv;
uniform vec4 orbit;
uniform vec4 lens;
uniform float split;
void main(){
  float x=orbit.x*pos.x-orbit.y*pos.z;
  float z=orbit.y*pos.x+orbit.x*pos.z;
  float y=pos.y-4.0+(layer-2.)*split;
  float depth=z*orbit.z+y*orbit.w;
  float inv=1.-depth/lens.z;
  gl_Position=vec4(x*lens.x,(y*orbit.z-z*orbit.w)*lens.y+lens.w*inv,-depth*.029,inv);
  vTint=tint*season.x+summer*season.y+monsoon*season.z+autumn*season.w+winter*snow;
  vN=normal;vPos=pos;vMat=material;vLevel=layer;uv=st;
}`;
const fs=`#version 300 es
precision highp float;
in vec3 vTint,vN,vPos;
in vec2 uv;
flat in float vMat,vLevel;
uniform float lineView,split;
uniform vec4 orbit;
out vec4 frag;
void main(){
  vec3 p=vPos;
  vec3 n=vN;
  float diff=max(0.,dot(n,normalize(vec3(-.64,1.0,.48))));
  float amb=.71+.15*n.y-.044*n.x;
  vec3 light=vec3(.93,.99,1.04)*amb+vec3(1.0,.93,.80)*diff*.41;
  vec3 col=vTint*light;
  vec2 px = min(uv,1.-uv)/max(fwidth(uv),vec2(.00001));
  float edge=1.-smoothstep(.24,1.12,min(px.x,px.y));
  float up=max(n.y,0.);
  float air=smoothstep(.0,1.3,split);
  if(vMat==5.0){col=vTint;}else if(vMat==1.0){
    float a=(n.z*orbit.y-n.x*orbit.x);
    float f=sin(dot(p,vec3(.81,.64,.7))+a*4.)*.07;
    float h=uv.y+f;
    col = mix(vec3(.058,.14,.155), vec3(.43,.63,.65), smoothstep(-.1,1.2,h));
    col += vec3(.16,.165,.13)*smoothstep(.62,.70,h+sin(p.x*2.1)*.08);
    col *= .89+.24*abs(a);
    col += vec3(.22,.155,.09)*max(0.,sin(p.x*2.26))*(1.-uv.y);
    col*=1.-(1.-air)*.35*smoothstep(.66,1.,uv.y);
    col*=vTint/vec3(.337,.569,.596);
    col+=vec3(.22,.12,.04)*smoothstep(.36,.68,vTint.r)*(1.-uv.y);
  } else if (vMat==4.0) {
    col=vTint*.93+.06*sin(28.*p.z+sin(p.x*1.4));
  } else if(vMat!=3.0){
    float ao=(1.0-smoothstep(.0,.22,uv.y))*.16+smoothstep(.87,1.,uv.y)*.1;
    col*=1.-(1.-abs(n.y))*ao;
    if(vLevel==1. || vLevel==3.){
      float h=vLevel==1.?p.y-.75:p.y-4.476;
      float shade=smoothstep(.0,.16,h+min(1.65,5.12-p.z)-3.2);
      col*=1.-(1.-air)*shade*.26;
    }
    if(vLevel==2.||vLevel==0.){
      float limit=vLevel==2.?4.48:.75;
      float shadow=1.-smoothstep(3.,4.8,p.z);
      shadow*=1.-smoothstep(7.55,8.0,abs(p.x-.85));
      shadow*=smoothstep(-6.2,-4.0,p.z);
      col*=1.-.34*(1.-air)*shadow*up*step(p.y,limit+.01);
    }
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    col+=(grain-.5)*.026;
    col+=edge*.037;
  }
  float leaf=step(2.8,vMat)*(1.-step(3.2,vMat));
  if(vMat==5.0 && (lineView>.5 || (split>.24 && vLevel<3.))) discard;
  vec3 base=vec3(.046,.205,.30)+vec3(.02,.064,.073)*(.42+diff);
  vec3 lines=mix(base,vec3(.68,.91,.85),edge*(.84-.73*leaf));
  if (leaf>.5) lines+=.08*diff;
  frag=vec4(mix(col,lines,lineView),1.0);
}`;

function accelerate(gl,faces) {
  const program=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
    const s=gl.createShader(type);
    gl.shaderSource(s,src);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program,s);gl.deleteShader(s);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const stride=25;
  const verts=faces.reduce((tot,f)=>tot+(f.pts.length===4?6:3),0);
  const data=new Float32Array(stride*verts);
  let cursor=0;
  const uvs=[[0,0],[1,0],[1,1],[0,1]];
  for(const f of faces){
    const rgb=f.colors.flat().map(v=>v/255);
    for(let i of (f.pts.length===4?[0,1,2,0,2,3]:[0,1,2])){
      data.set([...f.pts[i],...f.n,...rgb,...uvs[i],f.mat,f.layer],cursor);
      cursor+=stride;
    }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
  let offset=0;
  for(const [name,count] of Object.entries({pos:3,normal:3,tint:3,summer:3,monsoon:3,autumn:3,winter:3,st:2,material:1,layer:1})){
    const idx=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(idx);
    gl.vertexAttribPointer(idx,count,gl.FLOAT,false,stride*4,offset);
    offset+=count*4;
  }
  gl.clearColor(0,0,0,0);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);
  const [orbit,lens,line,explode]=['orbit','lens','lineView','split'].map(n=>gl.getUniformLocation(program,n));
  const weather=gl.getUniformLocation(program,'season'),snow=gl.getUniformLocation(program,'snow');
  return ({w,h,k,c,s,cp,sp,split,dist,blue,shift,season})=>{
    gl.viewport(0,0,w,h);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(orbit,c,s,cp,sp);
    gl.uniform4f(lens,2*k/w,2*k/h,dist,shift);
    gl.uniform1f(line,blue);gl.uniform1f(explode,split);
    const wts=season.weights;
    gl.uniform4f(weather,wts[0],wts[1],wts[2],wts[3]);gl.uniform1f(snow,wts[4]);
    gl.drawArrays(gl.TRIANGLES,0,verts);
  };
}

// Scanline rasterizer with a per-pixel depth buffer for WebGL-disabled
// browsers. Reuse all frame and projection arrays across camera updates.
function software(canvas,faces) {
  const ctx=canvas.getContext('2d',{alpha:true});
  const items=faces.map(f=>{
    const {n,pts}=f;
    const lit=.68+.105*n[1]+Math.max(0,-.245*n[0]+.31*n[1]+.172*n[2]);
    const colors=f.colors.map((rgb,season)=>{
      if(f.mat===5||f.mat===1)return rgb;
      const roof=n[1]>.98&&f.layer===4&&pts[0][1]>8&&pts[0][1]<8.3;
      const diffuse=roof&&season!==4?1.005:lit;
      return rgb.map((v,i)=>Math.min(255,v*diffuse*(.976+i*.019)));
    });
    return {...f,colors,lit,p:new Float64Array(pts.length*3)};
  });
  let buffer,zbuffer,colors;
  const x1=new Float64Array(4),y1=new Float64Array(4),y2=new Float64Array(4);
  const dep=new Float64Array(4),dx=new Float64Array(4),dy=new Float64Array(4),dz=new Float64Array(4);
  function paint(f,w,h,blue,split,ratio,season){
    const p=f.p,len=p.length,mat=f.mat;
    let yMin=h,yMax=-1;
    if(mat===5&&(blue>.5||(split>.24&&f.layer<3)))return;
    const v0=p[0],v1=p[1],v2=p[2],ex=p[3]-v0,ey=p[4]-v1,ez=p[5]-v2;
    const fx=p[6]-v0,fy=p[7]-v1,fz=p[8]-v2;
    const det=ex*fy-ey*fx;
    if(det>=-.0001)return;
    let edges=0;
    for(let i=0;i<len;i+=3){
      let j=(i+3)%len,a=i,b=j;
      if(p[b+1]<p[a+1]){a=j;b=i}
      const height=p[b+1]-p[a+1];
      if(height<1e-6)continue;
      const m=edges++;
      x1[m]=p[a];y1[m]=p[a+1];y2[m]=p[b+1];
      dep[m]=p[a+2];
      dx[m]=(p[b]-p[a])/height;dz[m]=(p[b+2]-p[a+2])/height;
      dy[m]=Math.sqrt(1+dx[m]*dx[m])*ratio;
      if(y1[m]<yMin)yMin=y1[m];if(y2[m]>yMax)yMax=y2[m];
    }
    const start=Math.max(0,Math.ceil(yMin)),end=Math.min(h,Math.ceil(yMax));
    if(start>=end)return;
    const isLeaf=mat===3,up=f.n[1]>.95;
    const a=f.colors[season.from],t=f.colors[season.to],m=season.blend;
    const r=a[0]+m*(t[0]-a[0]),g=a[1]+m*(t[1]-a[1]),b=a[2]+m*(t[2]-a[2]),lit=f.lit;
    const wire=blue>.001&&!isLeaf;
    const riser=1/Math.max(2,yMax-yMin);
    const planeX=(ez*fy-ey*fz)/det;
    for(let y=start;y<end;y++){
      let l=-1,j=-1,xl=0,xr=0;
      for(let e=0;e<edges;e++){
        if(y>=y1[e]&&y<y2[e]){
          const x=x1[e]+(y-y1[e])*dx[e];
          if(l===-1){l=e;xl=x}
          else if(x<xl){j=l;xr=xl;l=e;xl=x;break}
          else {j=e;xr=x;break}
        }
      }
      if(j===-1)continue;
      const from=Math.max(0,Math.ceil(xl)),to=Math.min(w,Math.ceil(xr));
      if(from>=to)continue;
      const v=(y-yMin)*riser;
      let rr=r,gg=g,bb=b;
      if(mat===1){
        const reflection=.23+.63*Math.min(1,Math.max(0,(1-v)*1.75))+(v<.33?.19:0);
        rr=(25+84*reflection)*(r/86)+Math.max(0,r-100)*.64*v;
        gg=(42+127*reflection)*(g/145)+Math.max(0,r-100)*.29*v;
        bb=(44+132*reflection)*(b/152);
      }else if(!isLeaf&&mat!==5){
        let ambient=1;
        if(!up){
          ambient-=.17*Math.pow(Math.abs(v-.5)*2,3);
          if(f.layer===1||f.layer===3)ambient-=.28*(1-Math.min(1,split))*Math.max(.0,1.-1.95*v);
        }else if(mat===4)ambient=.85+.075*Math.sin(y*5.4);
        else if(f.layer===0||f.layer===2)ambient=.78+.22*v;
        else ambient=.94+.06*v;
        rr*=ambient;gg*=ambient;bb*=ambient;
      }
      const aBlue=blue*(13+7*lit),bBlue=blue*(39+28*lit),cBlue=blue*(58+34*lit);
      rr=rr*(1-blue)+aBlue;gg=gg*(1-blue)+bBlue;bb=bb*(1-blue)+cBlue;
      const flat=0xff000000 | (bb<<16) | (gg<<8) | rr;
      const le=xl+dy[l],re=xr-dy[j],border=wire&&(y-yMin<ratio*.64||yMax-y<ratio*.64);
      let z=dep[l]+(y-y1[l])*dz[l]+(from-xl)*planeX;
      let ptr=y*w+from;
      for(let x=from;x<to;x++,ptr++,z+=planeX){
        if(z<=zbuffer[ptr])continue;
        zbuffer[ptr]=z;
        if(wire&&(x<le||x>re||border)){
          const mix=blue*Math.min(1,Math.max(border?.6:0,(le-x)/dy[l],(x-re)/dy[j])*1.45);
          colors[ptr]=0xff000000|(((207-bb)*mix+bb)<<16)|(((229-gg)*mix+gg)<<8)|((163-rr)*mix+rr);
        }else colors[ptr]=flat;
      }
    }
  }
  return ({w,h,k,c,s,cp,sp,split,dist,shift,blue,season})=>{
    if(!buffer||buffer.width!==w||buffer.height!==h){
      buffer=ctx.createImageData(w,h);colors=new Uint32Array(buffer.data.buffer);
      zbuffer=new Float32Array(w*h);
    }
    colors.fill(0);zbuffer.fill(-1000);
    const ratio=Math.max(.9,Math.min(1.85,k*.04));
    for(let i=items.length-1;i>=0;i--){
      const f=items[i],n=f.n;
      if((s*n[0]+c*n[2])*cp+n[1]*sp<-.38)continue;
      for(let j=0;j<f.pts.length;j++){
        const p=f.pts[j],y=p[1]-4+(f.layer-2)*split,z=p[0]*s+p[2]*c;
        const d=z*cp+y*sp,q=1/(1-d/dist);
        f.p[j*3]=w*.5+(c*p[0]-s*p[2])*q*k;
        f.p[j*3+1]=h*(.5-shift*.5)-(y*cp-z*sp)*q*k;
        f.p[j*3+2]=d*q;
      }
      paint(f,w,h,blue,split,ratio,season);
    }
    ctx.putImageData(buffer,0,0);
  };
}

export function renderer(canvas){
  const faces=buildHouse();
  for(const face of faces)face.colors=palette(face);
  let draw,gl,gpu=false;
  function setup() {
    try{
      gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power',preserveDrawingBuffer:false});
      if(gl){draw=accelerate(gl,faces);gpu=true;}
    }catch(error){
      console.warn('Using software projection',error);
      if(gl){const alt=canvas.cloneNode();canvas.replaceWith(alt);canvas=alt;}
    }
    if(!draw)draw=software(canvas,faces);
    canvas.dataset.renderer=gpu?'gpu':'canvas';
  }
  setup();
  canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
  canvas.addEventListener('webglcontextrestored',()=>{setup();window.dispatchEvent(new Event('resize'));});
  let w,h,dpr=1;
  function size(fast=false){
    const rect=canvas.getBoundingClientRect(),area=rect.width*rect.height;
    dpr=Math.min(Math.max(!gpu&&!fast?1.65:1,window.devicePixelRatio||1),fast?1.15:2,Math.sqrt((fast?(gpu?1250000:820000):2250000)/Math.max(area,1)));
    w=Math.max(1,Math.round(rect.width*dpr));h=Math.max(1,Math.round(rect.height*dpr));
    if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h;}
  }
  function render({angle,pitch,zoom,split,blue,shift=0,dist=57,season=spring}){
    if(!w)size();
    const k=Math.min(w/31.5,h/(25.6+split*2.55))*zoom;
    draw({w,h,k,c:Math.cos(angle),s:Math.sin(angle),cp:Math.cos(pitch),sp:Math.sin(pitch),split,blue,dist,shift,season});
  }
  return {canvas,size,render};
}
