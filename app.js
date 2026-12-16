import {atmosphere,seasonAt} from './seasons.js';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=(x,min=0,max=1)=>Math.max(min,Math.min(max,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const bar=$('#topbar'),menu=$('.menu');
function icon(el,id){el.querySelector('use').setAttribute('href','#'+id)}
function mobileNav(open){
  bar.classList.toggle('open',open);
  menu.setAttribute('aria-expanded',open);
  menu.setAttribute('aria-label',open?'Close navigation':'Open navigation');icon(menu,open?'x':'menu');
}
menu.onclick=()=>mobileNav(!bar.classList.contains('open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))mobileNav(false)});
document.addEventListener('focusin',e=>{if(!bar.contains(e.target))mobileNav(false)});
const links=all('nav a:not(#open-studio)'),sections=links.map(a=>$(a.hash));
let scrollRequest;
function updateBar(){
  scrollRequest=0;
  const a=sections.map(s=>s.getBoundingClientRect().top).findLastIndex(t=>t<=innerHeight*.32);
  bar.classList.toggle('scrolled',scrollY>25);
  links.forEach((el,i)=>{
    if(i===Math.max(0,a)&&$('#contact').getBoundingClientRect().top>innerHeight*.73)el.setAttribute('aria-current','page');
    else el.removeAttribute('aria-current');
  });
}
addEventListener('scroll',()=>{if(!scrollRequest)scrollRequest=requestAnimationFrame(updateBar)},{passive:true});
addEventListener('resize',updateBar);updateBar();
if(!reduce.matches && 'IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{
    if(isIntersecting){target.classList.remove('waiting');observer.unobserve(target)}
  }),{rootMargin:'0px 0px -3% 0px'});
  for(const el of all('.fade')){el.classList.add('waiting');observer.observe(el)}
}

const detail=$('#detail'),projects=all('.project');
const data=[
 ['Saudi Arabia','AECOM','Aug 2025 – Present','I manage Revit models for architectural packages, check the level of detail at each stage and prepare plans, sections, elevations and façade details. I coordinate the drawings with structural, building services, sustainability and fire safety teams.'],
 ['Sharjah, UAE','Khatib & Alami','Feb 2024 – Aug 2025','I worked on schematic, detailed and tender drawings, modelled architectural elements in Revit and prepared door, window and finish schedules. I reviewed clashes in Navisworks and coordinated changes with consultants.'],
 ['Bengaluru, India','Dawn Designs','Feb 2021 – Jan 2024','I developed design drawings and Revit perspective views for client reviews. For the construction team, I prepared working drawings, specifications and details for partitions and precast panels.']
];
let current=0;
function display(i) {
  current=i;
  const btn=projects[i], d=data[i],image=btn.querySelector('img');
  $('#region').textContent=d[0];$('#project-title').textContent=btn.querySelector('strong').textContent;
  $('#firm').textContent='Architect · '+d[1]+' · '+d[2];
  $('#role').textContent='My role at '+d[1];$('#scope').textContent=d[3];
  $('.visual img').src=image.src;$('.visual img').alt=image.alt;
  if(!detail.open)detail.showModal();
  detail.scrollTop=0;
}
projects.forEach((btn,i)=>btn.onclick=()=>display(i));
$('#next').onclick=()=>display((current+1)%data.length);
$('#close-project').onclick=()=>detail.close();
detail.onclick=e=>{if(e.target===detail)detail.close()};
detail.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight')display((current+(e.key==='ArrowLeft'?2:1))%3)};
let copyTimer;
$('#copy-email').onclick=async function(){
  const anchor=$('.email a'), status=$('.email [role=status]');
  try{
    await navigator.clipboard.writeText(anchor.textContent);
    status.textContent='Email copied';icon(this,'check');
  }catch{
    const range=document.createRange();range.selectNodeContents(anchor);
    const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);
    status.textContent='Email selected. Copy it with your device’s copy command.';
  }
  clearTimeout(copyTimer);copyTimer=setTimeout(()=>{status.textContent='';icon(this,'copy')},3000);
};

const model=$('#model'),stage=$('.model-stage'),film=$('#film'),targetFrame=$('#model-canvas');
let graphics,canvas,raf=0,shown=false,spin=!reduce.matches,expanded=false,drag,anim,animStarted,cinema,frameTime=0,mode='model';
let state={angle:-.58,pitch:.32,zoom:1,split:0,blue:0};
let goal={...state};
const original={...state};
const spinBtn=$('#spin');
const request=()=>{if(!raf&&(cinema||shown||expanded)&&!document.hidden)raf=requestAnimationFrame(tick)};
let climate,seasonTime=0,resumeAt=0;
function size(){
  if(!graphics)return;
  graphics.size(!!cinema||!!drag||!!anim||spin);
  climate?.resize(expanded);
  request();
}
const home=$('#home'),timing=$('.timeline'),filmTitle=$('.film-title'),clock=$('#clock');
let sweep=0,centerAngle=state.angle;
function rotate(flag){
  spin=flag;frameTime=0;
  const label=spin?'Pause animation':'Play animation';
  spinBtn.setAttribute('aria-label',label);spinBtn.title=label;
  icon(spinBtn,spin?'pause':'play');
  if(spin){sweep=0;centerAngle=state.angle;resumeAt=0}
  size();
}
function setMode(value,reset=false) {
  mode=value;frameTime=0;
  const layers=value==='layers',blue=value==='blueprint',still=value==='render';
  home.classList.toggle('photo',still);home.classList.toggle('drawing',blue);
  model.classList.toggle('blue',blue);
  spinBtn.disabled=still;
  targetFrame.inert=still;
  $('.hint span').textContent=still?'Lake House · Concept render':'Drag to rotate';
  all('[data-mode]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.mode===value));
  if(still){anim=null;return}
  if(climate)climate.resize(expanded);
  anim={...state};animStarted=0;graphics?.size(true);
  goal={angle:reset?state.angle+Math.atan2(Math.sin(original.angle-state.angle),Math.cos(original.angle-state.angle)):state.angle,
    pitch:layers?.425:blue?.43:original.pitch,split:layers?2.12:0,blue:blue?1:0,zoom:reset?1:state.zoom};
  request();
}
function zoom(d){state.zoom=clamp(state.zoom+d,.58,2.2);goal.zoom=state.zoom;if(anim)anim.zoom=state.zoom;request()}
function orbit(dx,dy){
  state.angle+=dx;state.pitch=clamp(state.pitch+dy,.035,1.35);
  if(anim){anim.angle=goal.angle=state.angle;anim.pitch=goal.pitch=state.pitch}
  request();
}
const expandButton=$('#maximize');
let returnFocus,returnPosition=0;
function expand(flag){
  if(expanded===flag)return;
  if(flag){
    returnFocus=document.activeElement;returnPosition=window.scrollY;
    mobileNav(false);
    if(mode==='render')setMode('model',true);
  }
  expanded=flag;
  model.classList.toggle('expanded',expanded);
  home.classList.toggle('immersive',expanded);
  for(const el of all('#topbar,.skip,main>section:not(#home),#contact,.intro-copy,.hero-foot'))el.inert=flag;
  icon(expandButton,flag?'x':'full');
  const title=flag?'Close expanded viewer':'Expand 3D viewer';
  expandButton.title=title;expandButton.setAttribute('aria-label',title);
  if(!flag&&state.zoom!==1){state.zoom=1;goal.zoom=1;if(anim)anim.zoom=1}
  if(spin){sweep=0;centerAngle=state.angle;resumeAt=0}
  size();
  if(flag)expandButton.focus({preventScroll:true});
  else if(returnFocus?.getClientRects().length)returnFocus.focus({preventScroll:true});
  else menu.focus({preventScroll:true});
  if(!flag&&Math.abs(window.scrollY-returnPosition)>.5)window.scrollTo({top:returnPosition,behavior:'instant'});
}
$('#open-studio').onclick=e=>{e.preventDefault();expand(true)};
expandButton.onclick=()=>expand(!expanded);
$('#zoom-in').onclick=()=>zoom(.15);$('#zoom-out').onclick=()=>zoom(-.15);
$('#reset-view').onclick=()=>{setMode('model',true);resumeAt=performance.now()+2700};
spinBtn.onclick=()=>rotate(!spin);
all('[data-mode]').forEach(el=>el.onclick=()=>setMode(el.dataset.mode));
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(expanded)expand(false);
    if(bar.classList.contains('open')){mobileNav(false);menu.focus()}
  }
});
function attachEvents(){
  canvas.onpointerdown=e=>{
    if(drag||e.button!==0)return;
    drag={x:e.clientX,y:e.clientY,id:e.pointerId};
    canvas.setPointerCapture(e.pointerId);size();
  };
  canvas.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    orbit((drag.x-e.clientX)*.009,(e.clientY-drag.y)*.007);
    drag.x=e.clientX;drag.y=e.clientY;
  };
  function rest(){
    centerAngle=state.angle;sweep=0;resumeAt=performance.now()+1900;
  }
  canvas.onlostpointercapture=()=>{drag=null;rest();size()};
  canvas.onkeydown=e=>{
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','+','=','-','0'].includes(e.key))return;
    e.preventDefault();rest();
    if(e.key==='0')return setMode('model',true);
    if(['+','=','-'].includes(e.key))return zoom(e.key==='-'?-.15:.15);
    orbit(e.key==='ArrowLeft'?-.12:e.key==='ArrowRight'?.12:0,e.key==='ArrowUp'?.1:e.key==='ArrowDown'?-.1:0);rest();
  };
}

// Timed camera moves. The transition back to the live hero is part of the
// fifteen seconds, including the final 700 ms dissolve.
const INTRO_MS=15000;
const camera=[
  // seconds, azimuth, elevation, floor gap, zoom, blueprint blend, focal distance
  [0,   -1.08,.65,2.05,.66,1,78],
  [2.7, -.68, .40,2.34,.73,1,68],
  [5.2, -.17, .25,2.12,.76,1,63],
  [8.1,  .47, .32, .18,.86,.28,64],
  [9.4,  .54, .28,   0,.98,0,66],
  [11.8, .06, .13,   0,1.10,0,53],
  [14.3,-.53, .29,   0,.97,0,62],
  [15,  -.58, .32,   0,.96,0,64]
];
function shot(sec){
  let i=0;
  while(i<camera.length-2&&camera[i+1][0]<sec)i++;
  const a=camera[i],b=camera[i+1],u=clamp((sec-a[0])/(b[0]-a[0]));
  const v=u*.68+smooth(u)*.32;
  const mix=key=>a[key]+(b[key]-a[key])*v;
  const portrait=innerWidth<innerHeight*.92;
  return {angle:mix(1),pitch:mix(2),split:mix(3),zoom:portrait?Math.min(1.04,mix(4)*1.34):mix(4),
          blue:mix(5),dist:mix(6),shift:portrait?.13:.252};
}
function frame(now){
  const elapsed=clamp((now-cinema.start)/INTRO_MS),sec=elapsed*15;
  if(elapsed>=1){stopIntro();return}
  graphics.render(shot(sec));
  timing.style.transform='scaleX('+elapsed+')';
  const inTitle=smooth(sec/1.25);
  filmTitle.style.transform='translateY('+(1-inTitle)*15+'px)';
  filmTitle.style.opacity=.35+.65*inTitle;
  const txt='00:'+String(Math.floor(sec)).padStart(2,'0');
  if(clock.textContent!==txt)clock.textContent=txt;
  film.style.opacity=1-smooth((sec-14.3)/.7);
  request();
}
function tick(now){
  raf=0;
  // Limit passive rendering on high-refresh screens. Orbit and camera
  // transitions still follow the display refresh during direct interaction.
  if(!cinema&&spin&&!anim&&!drag&&now-frameTime<(graphics.canvas.dataset.renderer==='gpu'?15.5:31.5)){
    request();return;
  }
  const dt=frameTime?Math.max(0,(now-frameTime)/1000):0;
  frameTime=now;
  if(cinema){frame(now);return}
  if(!graphics||(!shown&&!expanded)||mode==='render')return;
  if(anim){
    if(!animStarted)animStarted=now;
    let t=reduce.matches?1:clamp((now-animStarted)/960);
    for(const key in state)state[key]=anim[key]+(goal[key]-anim[key])*smooth(t);
    if(t===1){anim=null;graphics.size(spin||!!drag);sweep=0;centerAngle=state.angle}
  }
  if(spin&&mode!=='blueprint')seasonTime+=dt;
  if(spin&&!anim&&!drag&&now>=resumeAt){
    if(expanded)state.angle+=.19*dt;
    else{
      sweep+=dt*.27;
      state.angle=centerAngle+.53*Math.sin(sweep);
    }
  }
  const adjust=expanded?1:1.045;
  const season=seasonAt(seasonTime);
  if(mode!=='blueprint')climate?.draw(seasonTime,season,expanded);
  graphics.render({...state,zoom:state.zoom*adjust,shift:expanded?.058:.07,season});
  if(anim||spin)request();
}
function stopIntro(){
  if(!film.open)return;
  clearTimeout(film.dismiss);
  cinema=null;film.close();targetFrame.append(canvas);
  film.style.opacity='';home.classList.add('arrive');
  frameTime=0;size();
  if(mode!=='render')graphics.render({...state,zoom:state.zoom*1.045,shift:.07,season:seasonAt(seasonTime)});
}
function playIntro(){
  if(film.open||!graphics||expanded)return;
  home.classList.remove('arrive');
  timing.style.transform='scaleX(0)';
  clock.textContent='00:00';
  filmTitle.style.opacity=.35;
  $('#film-canvas').append(canvas);film.showModal();
  cinema={start:performance.now()};
  film.dismiss=setTimeout(stopIntro,INTRO_MS);
  size();graphics.render(shot(0));
}
$('#replay').onclick=playIntro;
$('#skip-intro').onclick=stopIntro;
film.oncancel=e=>{e.preventDefault();stopIntro()};
film.addEventListener('wheel',e=>{if(Math.abs(e.deltaY)>14)stopIntro()},{passive:true});
film.addEventListener('touchmove',stopIntro,{passive:true});
document.addEventListener('visibilitychange',()=>{
  frameTime=0;
  if(document.hidden){cancelAnimationFrame(raf);raf=0}
  else size();
});
reduce.addEventListener('change',()=>{if(reduce.matches){stopIntro();rotate(false)}});
addEventListener('resize',size);
addEventListener('pageshow',size);
function start(){
  let auto=!reduce.matches&&!location.hash&&scrollY<8;
  try{auto=auto&&!sessionStorage.getItem('hk-intro-seasons')}catch{}
  import('./render.js').then(({renderer})=>{
    graphics=renderer($('#scene'));canvas=graphics.canvas;attachEvents();
    try{climate=atmosphere(stage)}catch(error){
      console.warn('Using seasonal materials only',error);
      $('.season').hidden=true;
    }
    rotate(spin);
    document.documentElement.classList.remove('opening');
    if(location.hash==='#model')expand(true);
    else if(auto&&scrollY<8&&!location.hash&&!detail.open){
      try{sessionStorage.setItem('hk-intro-seasons','1')}catch{}
      playIntro();
    }
    const check=new IntersectionObserver(entries=>{
      shown=entries[0].isIntersecting;
      if(shown){frameTime=0;size()}
    });
    check.observe(home);
    new ResizeObserver(size).observe(targetFrame);
  }).catch(e=>{
    console.warn('Interactive study unavailable',e);
    if(film.open)film.close();
    home.classList.add('photo');
    for(const el of [$('#replay'),model,$('.hint'),$('#open-studio')])el.hidden=true;
  }).finally(()=>document.documentElement.classList.remove('opening'));
}
start();
