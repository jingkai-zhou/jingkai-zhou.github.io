'use strict';
const $ = id => document.getElementById(id);
const viewer = $('viewer'), video = $('movie'), still = $('still'), stage = $('stage');
const text = (id, string) => { $(id).textContent = string };
const bilingual = [...document.querySelectorAll('[data-zh]')].map(n => [n, n.textContent, n.dataset.zh]);
const attributes = [...document.querySelectorAll('[data-alt],[data-label]')].map(n =>
  n.dataset.alt ? [n,'alt',n.alt,n.dataset.alt] : [n,'aria-label',n.getAttribute('aria-label'),n.dataset.label]);
let zh = false;
try { zh = localStorage.getItem('jingkai-language') === 'zh' } catch {}
const tr = (en,cn) => zh ? cn : en;
const read = a => tr(...a);
const filters = [...$('filters').children];
const key = location.hash.slice(1);
let category = Object.hasOwn(series,key) ? key : 'selected';
let index = 0, queue = [], continuous = false, rate = 1, muted = true, phase = 0;
const phases = ['069','072','074','076'];
const dive = {id:'dive',place:['Kaikōura, New Zealand','新西兰，凯库拉'],title:['The dive','抹香鲸下潜'],
  note:['A sperm whale slips below the surface off Kaikōura.','凯库拉海岸外，抹香鲸沉入海中。'],movie:'images/dive.mp4',file:'images/fluke.webp'};
const current = () => queue[index] === 'dive' ? dive : works[queue[index]];
const small = w => w.movie ? 'live/'+w.id+'-sm.webp' : 'small/'+w.id+'.webp';
const label = w => read(w.title)+' · '+read(w.place);
const expand = (tag, css, value='') => {
  const n = document.createElement(tag); n.className = css; n.textContent = value; return n;
};
function thumbnail(w) {
  const img = new Image();
  img.alt = ''; img.decoding = 'async'; img.loading = 'lazy';
  img.dataset.id = w.id; img.src = small(w); return img;
}
function gallery() {
  filters.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.series===category)));
  $('liveintro').hidden=category!=='live';
  $('gallery').className='grid '+category;
  $('gallery').replaceChildren(...series[category].map((id,i)=>{
    const w=works[id], button=expand('button','tile'), frame=expand('span','frame');
    button.dataset.id=id;
    const liveName=tr('Live Photo','实况照片');
    button.setAttribute('aria-label',label(w)+(w.movie?' · '+liveName:''));
    const img=thumbnail(w);
    frame.append(img);
    if(w.movie) {
      const tag=expand('span','tag');
      tag.innerHTML='<svg width="17" height="17" aria-hidden="true"><use href="#live-icon"/></svg>LIVE';
      frame.append(tag);
    }
    const meta=expand('span','frame-label');
    meta.append(expand('span','title',read(w.title)),expand('span','place',read(w.place)));
    button.append(frame,meta);
    button.onclick=()=>openCollection(series[category],i);
    return button;
  }));
  text('allworks',category==='all'?tr('Back to selections','返回精选'):tr('View all '+series.all.length+' works','浏览全部 '+series.all.length+' 件作品'));
}
function setCategory(value,scroll) {
  category=value;
  gallery();
  const target=value==='selected'?'journal':value;
  if(location.hash!=='#'+target)history.replaceState(null,'','#'+target);
  if(scroll) {
    $('journal').scrollIntoView({block:'start'});
    filters.find(b=>b.dataset.series===value).focus({preventScroll:true});
  }
}
filters.forEach(b=>b.onclick=()=>setCategory(b.dataset.series,false));
$('allworks').onclick=()=>setCategory(category==='all'?'selected':'all',true);
document.querySelector('nav a[href="#journal"]').addEventListener('click',()=>{category='selected';gallery()});
window.addEventListener('hashchange',()=>{
  const value=location.hash.slice(1);
  if(Object.hasOwn(series,value))setCategory(value,true);
  else if(value==='journal'){category='selected';gallery()}
});
function changePhase(i) {
  phase=i;
  const w=works[phases[i]], pic=$('enlarge').querySelector('img');
  pic.src=w.file;pic.alt=label(w);
  [...$('timeline').children].forEach((button,j)=>button.setAttribute('aria-pressed',i===j));
  const elapsed=[0,28,52,56][i];
  const stamp=elapsed?tr(elapsed+' min later',elapsed+' 分钟后'):tr('First frame','起始画面');
  text('study-status',read(w.title)+'   ·   '+stamp);
}
function study() {
  $('timeline').replaceChildren(...phases.map((id,i)=>{
    const button=expand('button',''), w=works[id];
    button.append(thumbnail(w));button.setAttribute('aria-label',label(w));button.title=label(w);
    button.onclick=()=>changePhase(i);
    return button;
  }));
  changePhase(phase);
}
$('enlarge').onclick=()=>openCollection(phases,phase);
function language() {
  document.documentElement.lang=tr('en','zh-Hans');
  document.title=tr('Jingkai Zhou · Research & Field Notes','周经凯 · 研究与旅行影像');
  bilingual.forEach(([n,a,b])=>{n.textContent=tr(a,b)});
  attributes.forEach(([n,attr,a,b])=>n.setAttribute(attr,tr(a,b)));
  const switcher=$('lang').querySelector('span');
  switcher.lang=tr('zh-Hans','en');switcher.textContent=tr('中文','English');
  gallery();study();
}
$('lang').onclick=()=>{
  zh=!zh;try{localStorage.setItem('jingkai-language',tr('en','zh'))}catch{}
  language();
};
function playback() {
  const clip=current();
  const solo=clip.id==='dive';
  const inMotion=!video.hidden;
  $('playback').hidden=!clip.movie;
  $('mode').hidden=solo;
  text('mode',inMotion?tr('View still','看封面'):tr('Play live','播放实况'));
  $('rate').hidden=!inMotion;
  text('rate',rate===1?tr('Half speed','半速播放'):tr('Normal speed','恢复原速'));
  $('audio').hidden=solo||!inMotion;
  text('audio',video.muted?tr('Sound on','开启原声'):tr('Mute','静音'));
  $('auto').hidden=solo||queue!==series.live||!inMotion;
  text('auto',continuous?tr('Stop sequence','停止连播'):tr('Play in sequence','顺序连播'));
  $('auto').setAttribute('aria-pressed',continuous);
}
function setMode(motion) {
  const w=current();
  stage.classList.remove('zoomed');
  still.hidden=motion;video.hidden=!motion;
  if(motion){
    still.removeAttribute('src');
    stage.style.setProperty('--ratio',w.id==='dive'?'1.77778':'1');
    video.poster=w.file;video.src=w.movie;
    video.loop=!continuous;video.muted=muted;video.defaultPlaybackRate=rate;
    video.playbackRate=rate;
    video.setAttribute('aria-label',label(w));
    video.play().catch(()=>{});
  }else{
    continuous=false;
    video.pause();video.removeAttribute('src');video.removeAttribute('poster');video.load();
    still.src=w.file;still.alt=label(w);
  }
  playback();
}
function view() {
  const w=current(),single=queue.length===1;
  viewer.classList.toggle('solo',single);
  $('counter').hidden=single; $('strip').hidden=single;
  document.querySelector('.switchers').hidden=single;
  text('where',read(w.place)+(w.movie?'   ·   '+tr('13 Dec 2026','2026 年 12 月 13 日'):''));
  text('vtitle',read(w.title));text('vnote',read(w.note));
  text('counter',(index+1)+' / '+queue.length);
  setMode(Boolean(w.movie));
  for(const [i,button] of [...$('strip').children].entries()){
    button.setAttribute('aria-current',String(index===i));
    if(Math.abs(index-i)<7)button.querySelector('img').loading='eager';
    if(index===i)$('strip').scrollLeft=button.offsetLeft-($('strip').clientWidth-button.offsetWidth)/2;
  }
}
function openCollection(items,i,playAll=false) {
  queue=items;index=i;rate=1;continuous=playAll;
  const strip=$('strip');
  strip.replaceChildren(...(items.length===1?[]:items).map((id,j)=>{
    const b=expand('button','');b.setAttribute('aria-label',label(works[id]));
    b.append(thumbnail(works[id]));b.onclick=()=>{index=j;view()};return b;
  }));
  viewer.showModal();$('exit').focus({preventScroll:true});view();
}
function step(by) {
  if(queue.length<=1)return;
  index=(index+queue.length+by)%queue.length;view();
}
$('dive').onclick=()=>openCollection(['dive'],0);
$('sequence').onclick=()=>openCollection(series.live,0,true);
$('mode').onclick=()=>setMode(video.hidden);
$('rate').onclick=()=>{rate=rate===1 ? 0.5 : 1;video.playbackRate=rate;playback()};
$('audio').onclick=()=>{muted=!video.muted;video.muted=muted;playback()};
$('auto').onclick=()=>{continuous=!continuous;video.loop=!continuous;playback();if(video.paused)video.play().catch(()=>{})};
video.addEventListener('ended',()=>{if(continuous&&viewer.open)step(1)});
video.addEventListener('volumechange',()=>{if(viewer.open&&current()!==dive){muted=video.muted;playback()}});
video.addEventListener('error',()=>{if(viewer.open&&video.hasAttribute('src'))text('vnote',tr('The clip could not load. Reopen it to try again.','短片加载失败，请重新打开重试。'))});
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
$('exit').onclick=()=>viewer.close();
viewer.addEventListener('close',()=>{
  continuous=false;
  if(queue===phases)changePhase(index);
  video.pause();video.removeAttribute('src');video.removeAttribute('poster');video.load();
  still.removeAttribute('src');$('strip').replaceChildren();
});
viewer.addEventListener('keydown',e=>{
  if(e.target===video||e.altKey||e.ctrlKey||e.metaKey||stage.classList.contains('zoomed'))return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
});
stage.onclick=e=>{
  if(e.target===stage)viewer.close();
  if(e.target===still){
    if(stage.classList.toggle('zoomed')){
      stage.scrollLeft=(stage.scrollWidth-stage.clientWidth)/2;
      stage.scrollTop=(stage.scrollHeight-stage.clientHeight)/2;
    }
  }
};
let origin;
stage.addEventListener('touchstart',e=>{
  origin=!stage.classList.contains('zoomed')&&e.touches.length===1?e.touches[0]:null;
  if(origin&&e.target===video&&origin.clientY>video.getBoundingClientRect().bottom-55)origin=null;
},{passive:true});
stage.addEventListener('touchend',e=>{
  if(!origin)return;
  const p=e.changedTouches[0],dx=p.clientX-origin.clientX,dy=p.clientY-origin.clientY;
  if(Math.abs(dx)>48&&Math.abs(dx)>1.5*Math.abs(dy)){
    if(e.cancelable)e.preventDefault();
    step(dx<0?1:-1);
  }
  origin=null;
},{passive:false});
language();
if(Object.hasOwn(series,key))requestAnimationFrame(()=>$('journal').scrollIntoView({behavior:'instant'}));
