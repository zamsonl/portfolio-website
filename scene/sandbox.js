import { createRenderer } from './renderer.js';

const figure=document.querySelector('.sandbox');
const stage=figure.querySelector('.stage');
const canvas=stage.querySelector('canvas');
const image=stage.querySelector('img');
const hint=figure.querySelector('#stage-hint');
const story=document.querySelector('#story');
const choices=figure.querySelector('.families');
const forms={
  rat:'A red glass virus with long curved spikes',
  ransomware:'A luminous violet nucleus surrounded by branching tendrils',
  infostealer:'A translucent blue virus with trailing violet filaments',
  spyware:'A cluster of watchful eyes with ivory fangs and twisting black tendrils'
};
const families=Array.from(choices.children,(button,index)=>{
  const id=button.dataset.family;
  return {id,button,number:index+1,label:button.textContent.trim()};
});
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const initial=-.419, elevation=.212, duration=4600;
let family,render,frame,drag,didDrag=false,visible=true;
let yaw=initial,pitch=elevation,elapsed=0,last=0;
function request(){
  if (!frame && render && visible && !document.hidden && !story.open) frame=requestAnimationFrame(draw);
}
function draw(now) {
  frame=0;
  if (!render || !visible || document.hidden || story.open) return;
  const playing=elapsed<duration && !motion.matches;
  if(playing){
    const delta=last?Math.min(now-last,200):0;
    if(last && delta<32 && !drag){request();return;}
    last=now;
    elapsed=Math.min(duration,elapsed+delta);
    request();
  }
  // A short introduction eases to rest, then only user interaction redraws.
  const t=motion.matches?0:elapsed/duration;
  render(yaw,pitch,Math.PI*2*t*(1+t-t*t),family);
}
function showPoster(){
  const src='assets/'+family.id+'-case.webp';
  if(image.getAttribute('src')!==src) image.src=src;
}
function choose(next) {
  family=next;
  yaw=initial;pitch=elevation;
  last=elapsed=0;
  for(const option of families) option.button.setAttribute('aria-pressed',String(option===next));
  stage.dataset.show=next.id==='rat'?'lab':next.id;
  stage.setAttribute('aria-label','Inspect '+next.label);
  image.alt=forms[next.id]+' inside a glass case labelled '+next.label;
  if(!render) showPoster();
  request();
}
const requested=new URLSearchParams(location.search).get('family');
choose(families.find(f=>f.id===requested)||families[0]);
for(const item of families) {
  item.button.addEventListener('click',()=>choose(item));
}
choices.hidden=false;
motion.addEventListener('change',()=>{last=0;request()});
new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting;
  last=0;
  request();
}).observe(figure);
document.addEventListener('visibilitychange',()=>{last=0;request()});
story.addEventListener('close',()=>{last=0;request()});
// Pointer capture keeps the rotation responsive beyond the glass edges.
// Let touch users scroll vertically without getting trapped in the model.
stage.addEventListener('pointerdown',event=>{
  didDrag=false;
  if(!render || !event.isPrimary || event.button!==0) return;
  drag={id:event.pointerId,x:event.clientX,y:event.clientY,yaw,pitch};
  stage.setPointerCapture(event.pointerId);
});
stage.addEventListener('pointermove',event=>{
  if(drag?.id!==event.pointerId) return;
  const x=event.clientX-drag.x,y=event.clientY-drag.y;
  if(!didDrag && Math.hypot(x,y)<6) return;
  didDrag=true;
  yaw=drag.yaw+4.1*x/stage.clientWidth;
  pitch=Math.max(.06,Math.min(.318,drag.pitch+y/stage.clientHeight));
  request();
});
stage.addEventListener('lostpointercapture',()=>{drag=null});
stage.addEventListener('click',event=>{
  if(event.detail && didDrag) event.stopPropagation();
});
stage.addEventListener('keydown',event=>{
  if(!render) return;
  if(event.key==='ArrowLeft') yaw-=Math.PI/8;
  else if(event.key==='ArrowRight') yaw+=Math.PI/8;
  else if(event.key==='Home'){yaw=initial;pitch=elevation;}
  else return;
  event.preventDefault();
  request();
});

function resize() {
  const width=Math.max(1,Math.min(1520,Math.round(stage.clientWidth*Math.min(2.25, Math.max(1.65,devicePixelRatio)))));
  if(canvas.width!==width || canvas.height!==Math.round(width*3.89/4.11)){
    canvas.width=width;canvas.height=Math.round(width*3.89/4.11);
  }
  request();
}
function fallback() {
  render=null;
  canvas.hidden=true;
  stage.removeAttribute('title');
  image.hidden=false;
  stage.classList.remove('active');
  hint.textContent='Open the selected specimen’s notes.';
  showPoster();
}
function init() {
  try {
    resize();
    render=createRenderer(canvas);
    if(!render) return fallback();
    render(yaw,pitch,0,family);
    image.hidden=true;
    canvas.hidden=false;
    stage.classList.add('active');
    stage.title='Drag to rotate or click to inspect';
    hint.textContent='Drag or use the left and right keys to rotate. Home resets the view. Click or press Enter to inspect the specimen.';
    request();
  } catch(error) {
    console.warn('Using pre-rendered illustration.',error);
    fallback();
  }
}
canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();fallback()});
canvas.addEventListener('webglcontextrestored',init);
new ResizeObserver(resize).observe(stage);
init();
