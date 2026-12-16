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
const links=all('nav a'),sections=links.map(a=>$(a.hash));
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
let graphics,canvas,raf=0,shown=false,spin=false,expanded=false,drag,anim,animStarted,cinema,frameTime=0,mode='model';
let state={angle:-.535,pitch:.34,zoom:1,split:0,blue:0};
let goal={...state};
const original={...state};
const spinBtn=$('#spin');
const request=()=>{if(!raf&&(cinema||shown||expanded)&&!document.hidden)raf=requestAnimationFrame(tick)};
function size(){if(graphics){graphics.size(!!cinema||!!drag||!!anim||spin);request()}}
function rotate(flag){
  spin=flag;spinBtn.setAttribute('aria-pressed',spin);spinBtn.querySelector('span').textContent=spin?'Stop rotation':'Auto-rotate';
  icon(spinBtn,spin?'x':'play');size();
}
function setMode(value,reset=false) {
  mode=value;
  const layers=value==='layers',blue=value==='blueprint';
  model.classList.toggle('blue',blue);
  all('[data-mode]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.mode===value));
  anim={...state};animStarted=0;graphics?.size(true);
  goal={angle:reset?state.angle+Math.atan2(Math.sin(original.angle-state.angle),Math.cos(original.angle-state.angle)):state.angle,
    pitch:layers?.44:blue?.53:.34,split:layers?2.12:0,blue:blue?1:0,zoom:reset?1:state.zoom};
  request();
}
function zoom(d){state.zoom=clamp(state.zoom+d,.58,2.2);goal.zoom=state.zoom;if(anim)anim.zoom=state.zoom;request()}
function orbit(dx,dy){
  state.angle+=dx;state.pitch=clamp(state.pitch+dy,.035,1.35);
  if(anim){anim.angle=goal.angle=state.angle;anim.pitch=goal.pitch=state.pitch}
  request();
}
const expandButton=$('#maximize');
function expand(flag){
  expanded=flag;
  model.classList.toggle('expanded',expanded);
  for(const el of all('#topbar, .skip, main>section:not(#model), #contact'))el.inert=flag;
  icon(expandButton,flag?'x':'full');
  const title=flag?'Close expanded viewer':'Expand 3D viewer';
  expandButton.title=title;expandButton.setAttribute('aria-label',title);
  size();expandButton.focus({preventScroll:true});
}
expandButton.onclick=()=>expand(!expanded);
$('#zoom-in').onclick=()=>zoom(.15);$('#zoom-out').onclick=()=>zoom(-.15);
$('#reset-view').onclick=()=>{rotate(false);setMode('model',true)};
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
    canvas.setPointerCapture(e.pointerId);rotate(false);
  };
  canvas.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    orbit((drag.x-e.clientX)*.009,(e.clientY-drag.y)*.007);
    drag.x=e.clientX;drag.y=e.clientY;
  };
  canvas.onlostpointercapture=()=>{drag=null;size()};
  canvas.onkeydown=e=>{
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','+','=','-','0'].includes(e.key))return;
    e.preventDefault();rotate(false);
    if(e.key==='0')return setMode('model',true);
    if(['+','=','-'].includes(e.key))return zoom(e.key==='-'?-.15:.15);
    orbit(e.key==='ArrowLeft'?-.12:e.key==='ArrowRight'?.12:0,e.key==='ArrowUp'?.1:e.key==='ArrowDown'?-.1:0);
  };
}

let entering=true;
function tick(now){
  raf=0;
  const dt=Math.min(.048,(now-frameTime)/1000);frameTime=now;
  if(cinema){
    if(!cinema.start)cinema.start=now;
    const t=clamp((now-cinema.start)/cinema.duration), a=smooth(t/.8);
    const amt=1-smooth((t-.18)/.58),m=matchMedia('(max-width: 700px)').matches;
    graphics.render({angle:-.92+.45*a+.21*t,pitch:.4-.2*a,split:2.38*amt,
      zoom:m?1.02:.717+.245*a,dist:65+8*a,shift:m?.12:.26,blue:1-smooth((t-.46)/.32)});
    $('.timeline').style.transform='scaleX('+t+')';
    $('.film-title').style.transform='translateY('+(1-smooth(t/.36))*24+'px)';
    $('.film-title').style.opacity=.08+smooth(t/.36)*.92;
    if(t>=1)stopIntro(true);else request();
    return;
  }
  if(!graphics||(!shown&&!expanded))return;
  if(anim){
    if(!animStarted)animStarted=now;
    let t=reduce.matches?1:clamp((now-animStarted)/950);
    for(const key in state)state[key]=anim[key]+(goal[key]-anim[key])*smooth(t);
    if(t===1){anim=null;graphics.size(spin||!!drag)}
  }
  if(spin&&!anim&&!drag)state.angle+=.215*dt;
  graphics.render({...state,shift:.046});
  if(anim||spin)request();
}
function stopIntro(fade=false) {
  if(!film.open)return;
  cinema=null;film.classList.add('leaving');$('#home').classList.add('arrive');
  const finish=()=>{
    clearTimeout(film.dismiss);if(!film.open)return;
    film.close();targetFrame.append(canvas);film.classList.remove('leaving');
    size();
  };
  if(fade===true)film.dismiss=setTimeout(finish,560);else finish();
}
function playIntro(auto=false) {
  if(film.open||!graphics)return;
  $('#home').classList.remove('arrive');
  $('.timeline').style.transform='scaleX(0)';
  cinema={duration:auto?3150:6900,start:0};
  $('.film-title').style.opacity=0;$('#film-canvas').append(canvas);film.showModal();size();
}
$('#replay').onclick=()=>playIntro(false);
$('#skip-intro').onclick=()=>stopIntro(false);
film.oncancel=e=>{e.preventDefault();stopIntro(false)};
film.addEventListener('wheel',e=>{if(Math.abs(e.deltaY)>14)stopIntro(false)},{passive:true});
film.addEventListener('touchmove',()=>stopIntro(false),{passive:true});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){size();request()}});
addEventListener('resize',size);
addEventListener('pageshow',size);
function start(){
  let auto=!reduce.matches&&!location.hash&&scrollY<8;
  try{auto=auto&&!sessionStorage.getItem('hk-intro');sessionStorage.setItem('hk-intro','1')}catch{}
  import('./render.js').then(({renderer})=>{
    graphics=renderer($('#scene'));canvas=graphics.canvas;attachEvents();
    if(auto&&scrollY<8&&!location.hash&&!detail.open)playIntro(true);
    else size();
    const check=new IntersectionObserver(entries=>{
      shown=entries[0].isIntersecting;
      if(shown){
        if(entering&&!reduce.matches&&!anim&&mode==='model'){
          anim={...state,angle:-1.17,split:1.46};animStarted=0;
        }
        entering=false;size();
      }
    },{threshold:0});
    check.observe(model);
    new ResizeObserver(size).observe(stage);
  }).catch(e=>{
    console.warn('Interactive study unavailable',e);
    if(film.open)film.close();
    $('#replay').hidden=true;
    model.hidden=true;$('.explore').hidden=true;$('nav a[href="#model"]').hidden=true;
  });
}
start();
