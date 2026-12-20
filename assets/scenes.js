// Decorative artwork only. Navigation, tab selection and dialogs stay in portfolio.js.
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const dial = $('.dial'), hero = $('.hero'), work = $('#work'), rack = $('.soc-model');
  const badge = $('.pass'), contact = $('#contact'), trace = $('.waveform'), globe = $('.world');
  const tau = Math.PI * 2, rad = Math.PI / 180;
  const clamp = t => Math.max(0, Math.min(t, 1));
  function smooth(t) { t = clamp(t); return t*t*(3 - 2*t); }
  function variable(el, key, value, unit = '') {
    const next = Number(value.toFixed(4)) + unit;
    if (el.style.getPropertyValue(key) !== next) el.style.setProperty(key, next);
  }
  const svg = (tag, attrs, parent) => {
    const child = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, val] of Object.entries(attrs)) child.setAttribute(key, val);
    parent.append(child);
    return child;
  };
  const xy = (a, r) => [+(Math.cos(a)*r).toFixed(2), +(Math.sin(a)*r).toFixed(2)];

  // Engraved scales on separate rings surrounding the specimen.
  const face = svg('svg', {viewBox:'-330 -330 660 660', fill:'none', stroke:'currentColor'}, dial);
  const outer = svg('g',{class:'bezel'},face), inner = svg('g',{class:'caliper'},face);
  const dust = svg('g',{class:'dust', stroke:'none', fill:'currentColor'},face);
  let ticks = '', sparks = '';
  for(let i=0;i<180;i++) {
    const a = tau*i/180;
    ticks += 'M'+xy(a,300)+'L'+xy(a,i%15===0 ? 314 : i%3===0 ? 307 : 303);
    if(i%30===0) sparks += 'M'+xy(a,314)+'L'+xy(a,320);
  }
  svg('path',{d:ticks,opacity:.7},outer);
  svg('path',{d:sparks,'stroke-width':2.4},outer);
  svg('circle',{r:296,opacity:.42},outer);
  svg('circle',{r:321,opacity:.24,'stroke-dasharray':'167 54 62 170'},outer);
  svg('circle',{r:284,opacity:.5,'stroke-dasharray':'56 6 4 6 4 220'},inner);
  svg('circle',{r:296,opacity:.88,'stroke-dasharray':'22 446','stroke-width':2.4},inner);
  for(let i=0;i<145;i++) {
    const [cx,cy]=xy(i*2.4,260+(Math.sin(673*i)+1)*61);
    svg('circle',{cx,cy,r:i%7===0 ? 1.6 : .8,opacity:i%3===0 ? .67 : .26},dust);
  }

  // Keep the pointer marker on the short arc as it passes through zero.
  const needle=svg('g',{class:'needle'},face);
  svg('path',{d:'M285 -80 A296 296 0 0 1 285 80','stroke-width':1.5},needle);
  svg('path',{d:'M296 0h24 M308 -5v10','stroke-width':2,stroke:'#fff'},needle);
  svg('circle',{cx:296,cy:0,r:4,fill:'#fff'},needle);
  let bearing=-36;
  hero.addEventListener('pointermove',event=>{
    if(reduced.matches || event.pointerType!=='mouse' || event.buttons) return;
    const box=dial.getBoundingClientRect();
    const angle=Math.atan2(event.clientY-box.top-box.height/2,event.clientX-box.left-box.width/2)/rad;
    bearing+=(angle-bearing%360+540)%360-180;
    variable(needle,'--bearing',bearing,'deg');
  },{passive:true});

  // Mirrored etched traces are a backdrop, separate from the moving rack layers.
  const board = svg('svg',{viewBox:'-600 -330 1200 660',class:'circuit','aria-hidden':true,
    fill:'none',stroke:'#59d6ff','stroke-width':1.25},rack);
  for(const side of [1,-1]) {
    const group = svg('g',{transform:'scale('+side+' 1)'},board);
    for(let i=-7;i<=7;i++) {
      const y=i*15, bend=248+Math.abs(i)*13, tip=bend+Math.abs(i)*19;
      const path='M122 '+y+' H'+bend+' L'+tip+' '+i*34+' H'+(575-Math.abs(i)*4);
      svg('path',{d:path,opacity:.27},group);
      svg('circle',{cx:tip,cy:i*34,r:3.6,fill:'#0c2536',opacity:.62},group);
      svg('path',{d:path,pathLength:1,class:'lit',opacity:.9,'stroke-width':2.1},group);
    }
  }
  const hot = [...board.querySelectorAll('.lit')];
  // The same object follows its project into the reading view.
  const reader = $('#story'), token = $('.story-object');
  const cases = {
    lab:'lab-object',samples:'lab-object',aiqou:'research-object',installer:'research-object',
    ezforge:'ezforge-object',models:'models-object',dashboards:'dashboards-object',
    palmgold:'monitoring',ransomware:'ransomware-mini',infostealer:'infostealer-mini',
    spyware:'spyware-mini','sample-0':'ransomware-mini','sample-1':'rat-mini','sample-2':'spyware-mini'
  };
  function readingProgress() {
    if(!reader.open) return;
    const length=reader.scrollHeight-reader.clientHeight;
    variable(reader,'--read',length>1 ? clamp(reader.scrollTop/length) : 0);
  }
  new MutationObserver(() => {
    const asset=cases[reader.dataset.current];
    token.hidden=!asset;
    if(asset) token.src='assets/'+asset+'.webp';
    readingProgress();
  }).observe(reader,{attributes:true,attributeFilter:['data-current','open']});
  reader.addEventListener('scroll',readingProgress,{passive:true});
  new ResizeObserver(readingProgress).observe(reader.querySelector('.content'));
  function surface(canvas, max) {
    const ctx=canvas.getContext('2d');
    if (!ctx) return;
    const width=canvas.clientWidth,height=canvas.clientHeight;
    if (!width || !height) return;
    const ratio=Math.min(devicePixelRatio || 1, 2, max / width);
    if(canvas.width!==Math.round(width*ratio) || canvas.height!==Math.round(height*ratio)) {
      canvas.width=Math.round(width*ratio);
      canvas.height=Math.round(height*ratio);
    }
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.clearRect(0,0,width,height);
    return {ctx,width,height};
  }

  const colours = ['255,72,92','93,227,255','255,174,91','82,249,192','98,171,255'];
  let current = 0;
  function waveform(progress, drift) {
    const frame = surface(trace, 1400);
    if(!frame) return;
    const {ctx,width:w,height:h}=frame;
    const phase = progress * 7 + drift;
    const ink=colours[current];
    const grad=ctx.createLinearGradient(0,0,w,0);
    grad.addColorStop(0,'#508aff');
    grad.addColorStop(.4,'rgb('+ink+')');
    grad.addColorStop(.72,'#caeaff');
    grad.addColorStop(1,'rgb('+ink+')');
    ctx.strokeStyle=grad;
    ctx.lineWidth=.85;
    for(let row=0;row<32;row++) {
      const r=row/31;
      ctx.globalAlpha=row%8===0 ? .8 : .17+.18*r;
      ctx.beginPath();
      for(let n=0;n<=144;n++){
        const x=n/144, arc=x*9+phase-3.6*r;
        const a=.065+.34*Math.exp(-((x-.68)**2)*13);
        const y=.5+a*(.74*Math.sin(arc)+.24*Math.cos(arc*2+phase+3*r))+.028*Math.sin(r*7+phase);
        ctx.lineTo(x*w,y*h);
      }
      ctx.stroke();
    }
    ctx.globalAlpha=1;
  }

  // A one-degree land mask sampled from the portfolio's world-atlas dashboard.
  const mask=atob('AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA3x8AAP7///////////////////////////////////////////////////8/AAAA/P///////////////////////////////////////////////////x8AAAAA+P//////////////4f///////////////////////////////////wAAAAAA/v////////////8HAAD4////////////////////////////////HwAAAAAAAP7//////////wf8wD8AwP//////////////////////////////DwAAAAAcgP//////////fwAAAP4BwP//////////////////////////////HwAAAACH////////////PwAAAPgA/////////////////////////////////wcAAADA/////////////wEAAAAA8P///////////////////////////////wAAAAAAAPz//////////z8AAAAAAP///////////////////////////////wAAAAAAAPz///////////8HAAAAAAD+/////////////////////////////wAAAAAAAADwv/MXgP////8fAAAAAADw/////////////////////////////wMAAAAAAAAAYAYA4ON/OPh/AAAAAADw/////////////////////////////x8AAAAAAAAAAAAAAAAAAAB+AAAAAACA/////////////////////////////38AAAAAAAAAAAAAAAAAAP5+AAAAAAAA5v////////////D//////////////38AAAAAAAAAAAAAAAAAAHA/AAAAAAAAAAA8//P//////+D/////////////HwAAAAAAAAAAAAAAAAAAADAfAAAAAAAAAAAAAADw8////wP+////////////AwAAAAAAAAAAAAAAAAAAAAAHAAAAAAAAAAAAAAAAgP///wH4//////////8DAAAAAAAAAAAAAAAAAAAAAAAHAAAAAAAAAAAAAAAAAPD/AADA/////////z8AAAAAAAAAAAAAAAAAAAAAAAAOAAAAAAAAAAAAAAAAAIAfAAAAAAAeeADADwAAAAAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPADAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAH6AAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAH4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP8AAAAAAAAAAAAAAAAAAAAAAAIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP8BAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP4DAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP4BAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAAAAAAAAAAAAAAAAAAAP4BAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHgAAAAAAAAAAAAAAAAAAPwHAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHAAAAAAAAAAAAAAAAAAAPgHAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAAMABAAAAAAAAAAAAAAAAAPwfAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAAAIADAAAAAAAAAAAAAAAAAPwHAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAAAAALAAAAAAAAAAAAAAAAAPw/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYAAAAAAAAAAAAAAAAAPg/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcAAAAAAAAAAAAAAAAAPj/AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGgAAAA4AAAAAAAAAAAAAAAAAPz/BwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP8DAAAIAAAAAAAAAAAAAAAAAPj/BwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP8DAAAEAAAAAAAAAAAAAAAAAPj/BwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwP8DAAACAAAAAAAAAAAAAAAAAPD/OwAAAAAAAAAAgAEAAAAAAAAAAAAAAAcA6P8HAAAAAAAAAAAAAAAAAAAAAPD/fwAAAAAAAAAAwH8AAAAAAAAAAAAAgP8A2P8HAAAAAAAAAAAAAAAAAAAAAOD//wAAAAAAAAAAwP8BAAAAAAAAAAAAAP8D/P8PAAAAAAAAAAAAAAAAAAAAAPD//wEAAAAAAAAAwP8DAAAAAAAAAAAAAP////8fAAAAAAAAAAAAAAAAAAAAAPD//wMAAAAAAAAA4P8HAAAAAAAAAAAAgP////8fAAAAAAAAAAAAAAAAAAAAAOD//wMAAAAAAAAA4P8HAAAAAAAAAAAAgP////8fAAAAAAAAAAAAAAAAAAAAAOD//wcAAAAAAAAA8P8PAAAAAAAAAAAAgP////8/AAAAAAAAAAAAAAAAAAAAAOD//wcAAAAAAAAA+P8fAAAAAAAAAAAAwP////8fAAAAAAAAAAAAAAAAAAAAAOD//wcAAAAAAAAA+P8fAAAAAAAAAAAA4P////8fAAAAAAAAAAAAAAAAAAAAAOD//w8AAAAAAAAA+P8fAAIAAAAAAAAAwP////8fAAAAAAAAAAAAAAAAAAAAAOD//x8AAAAAAAAA+P9/AAcAAAAAAAAA4P////8PAAAAAAAAAAAAAAAAAAAAAMD//38AAAAAAAAA/P9/AA8AAAAAAAAAwP////8HAAAAAAAAAAAAAAAAAAAAAMD///8DAAAAAAAA/P//gA8AAAAAAAAAwP////8DAAAAAAAAAAAAAAAAAAAAAMD///8HAAAAAAAA/P9/gA8AAAAAAAAAgP////8BAAIAAAAAAAAAAAAAAAAAAMD///8PAAAAAAAA/v9/AB8AAAAAAAAAAPz///8BAAEAAAAAAAAAAAAAAAAAAMD///8PAAAAAAAA/v9/AB8AAAAAAAAAAOD//38AAAAAAAAAAAAAAAAAAAAAAMD///8PAAAAAAAA////AB8AAAAAAAAAAMD//z8AAAAAAAAAAAAAAAAAAAAAAOD///8fAAAAAAAA////Ax8AAAAAAAAAAMD//z4AAABA//////////////////////////////////////////////////////////9/AAAAAAAAAAAAAAAAAP7///8fAAAAAAAA////DzgAAAAAAAAAAAD/DxwAAAAAAAAAAAAAAAAAAAAAAP////8fAAAAAAAA////HzAAAAAAAAAAAADsDxwAAAAAAAAAAAAAAAAAAAAAAP////8fAAAAAAAA/v//HyAAAAAAAAAAAADADwwAAAAAAAAAAAAAAAAAAAAAgP////8/AAAAAAAA/v//HyAAAAAAAAAAAACAHwQAAAAAAAAAAAAAAAAAAAAAgP////9/AAAAAAAA/P//DwAAAAAAAAAAAAAAAQQAAAAAAAAAAAAAAAAAAAAAwP//////AAAAAAAA/v//DwAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAA4P//////AAAAAAAA/v//DwAAAAAAAAAAAAgBAIABMAAAAAAAAAAAAAAAAAAA4P//////AQAAAAAA/v//BwAAAAAAAAAAQFYEAMcAAAAAAAAAAAAAAAAAAAAA8P//////AQAAAAAA/v//BwAAAAAAAACAHwAAwH8ABAAAAAAAAAAAAAAAAAAA+P//////AQAAAAAA////BwAAAAAAAADAAQAAxP+AAAAAAAAAAAAAAAAAAAAA+P//////AQAAAAAA////BwAAAAAAAAAwAEAAxD8NAAAAAAAAAAAAAAAAAAAA+P////8/AAAAAACA////BwAAAAAAAAA4AEAA8B8AAAAAAAAAAAAAAAAAAAAA8P////8fAAAAAACA////DwAAAAAAAAA8wChE/gcAAAAAAAAAAAAAAAAAAAAA+P///38BAAAAAADA////HwAAAAAAAAA+/DkA8gAAAAAAAAAAAAAAAAAAAAAA+P///38AAAAAAADg////PwAAAAAAAAAO/DmAAwAAAAAAAAAAAAAAAAAAAAAA8P///wcAAAAAAADg////PwAAAAAAAAAP/gMAAQAAAAAAAAAAAAAAAAAAAAAA8P///wMAAAAAAADg////fwAAAAAAAIAH/vMQAAAAAAAAAAAAAAAAAAAAAAAA4P///wMAAAAAAADg/////wEAAAAAAIAL/gMQAAAAAAAAAAAAAAAAAAAAAAAA4P///wEAAAAAAADA/////wMAAAAAAMAM+AMAAAAAAAAAAAAAAAAAAAAAAAAAgP///wEAAAAAAADA/////wcAAAAAAGAG4AEAAAAAAAAAAAAAAAAAAAAAAAAAgP///wAAAAAAEAD8/////w8AAAAAADAGwAcAAAAAAAAAAAAAAAAAAAAAAAAAwP//fwAAAAAA/A/+/////x8AAAAAAAAHAAcAAAAAAAAAAAAAAAAAAAAAAAAAgP//AwAAAAAA/v///////x8AAAAwAAADAAMBAAAAAAAAAAAAAAAAAAAAAAAAyP//AQAAAACA/////////z8AAAAwAIAAAEAHAAAAAAAAAAAAAAAAAAAAAAAAz///AAAAAACA/////////z8AAAASAMAAAIACAAAAAAAAAAAAAAAAAAAAAAAAE+9/AAAAAADA/////////38AAAAXAEAgAAQCAAAAAAAAAAAAAAAAAAAAAADAAe9zAAAAAADg/////////34AAAAPAEBwAAgAAAAAAAAAAAAAAAAAAAAAAADAAAgAAAAAAADw////////f2AAAAAPAID4AUACAAAAAAAAAAAAAAAAAAAAAADgAQAAAAAAAAD4////////fwAAAIAPAMD8AQABAAAAAAAAAAAAAAAAAAAAAAD8AAAAAAAAAAD4////////vwcAAIAPAMD/AcAAAAAAAAAAAAAAAAAAAAAAAAD/AQAAAAAAAAD4////////nx8AAMAPAMD/ATAAAAAAAAAAAAAAAAAAAAAAAID/AAAAAAAAAAD4////////j/8AAMAPAMD/ATAAAAAAAAAAAAAAAAAAAAAAAP4PAAAAAAAAAAD4////////h/8BAOA/APz/ADAAAAAAAAAAAAAAAAAAAAAAgP8PAAAAAAAAAADw////////x/8HAOB/APx/ADAAAAAAAAAAAAAAAAAAAAAA8J8PAPwCAAAAAADw////////4/8fAOD/APw/AgAAAAAAAAAAAAAAAQAAAAAA+A8eADgAAAAAAADw////////4f8/AOD/Afw/BgAAAAAAAAAAAAAAAAAAAAAA/AccgAEAAAAAAADw////////8f9/AOD/B/5/AAAAAAAAAAAAAAAAAAAAAAAA+AcAYAAAAAAAAAD4////////+f9/APz/B///BgAAAAAAAAAAAAAAAAAAAAAA/AMAHQAAAAAAAADw////////+P//APz/f///fxAAAAAAAAAAAAAAAAAAAAAA/gMAAAAAAAAAAADw////////+P9/AP///////xEAAAAAAAAAAAAAAAAAAAAQ/wMAAAAAAAAAAADg//////9//n8cgP///////ycAAAAAAAAAAAAAAAAAAACQ/wcACAAAAAAAAADg//////9//r+A/////////wcAAAAAAAAAAAAAAAAAAACI/wcALAAAAAAAAADA//////8//z/g/////////w8AAAAAAAAAAAAAAAAAAADu/wcADgAAAAAAAACA//////8f/x/+/////////x8AAAAAAAAAAAAAAAAAAAD0/w8ABgAAAAAAAAAA/v////+//4///////////z8AAAAAAAAAAAAAAAAAAADy/x8GBgAAAAAAAAAA/P/////v/8///////////z8AAAAAAAAAAAAAAAAAAAD5////BwAAAAAAAAAA/P//f////////////////x8AAAAAAAAAAAAAAAAAAID9////BwAAAAAAAAAA/P//D3+E/////////////z9AAAAAAAAAAAAAAAAAAID/////DwAAAAAAAAAA+P//BwaA/////////////x/AAAAAAAAAAAAAAAAAAMD/////HwAAAAAAAAAA8P9/AACA/////////////x/AAwAAAAAAAAAAAAAAAPD/////fwAAAAAAAAAA4P8/AAAA/////////////w+EGwAAAAAAAAAAAAAAAPj//////wAAAAAAAAAAQPx/AAAA/////////////w8Y/gEAAAAAAAAAAAAAAPz//////wAAAAAAAAAAQOB/AAQ2/////////////x8c8AEAAAAAAAAAAAAAAP7//////wAAAAAAAAAA+AcABob//z/8/////////zccwAEAAAAAAAAAAAAAAP7//////wEAAAAAAAAA+A8AAI7//x/8/////////wMOAAEAAAAAAAAAAAAAAP///////wMAAAAAAAAA+A8wEMf//x/+/////////0cOAAMAAAAAAAAAAAAAAP///////wMAAAAAAAAA+B8wuE/+/z/+/////////98fAAMAAAAAAAAAAAAAAP///////x8AAAAAAAAA+D8Aj//w4R/8//////////8/AAAAAAAAAAAAAAAAAP///////x8AAAAAAAAA+H+Aw/8AwA/+//////////9/AA8AAAAAAAAAAAAAAP///////z8AAAAAAAAAcPzH8/8A8I//////////////Bx4AAAAAAAAAAAAAAP////////8MAAAAAAAAAPj/+P8B/Mf/////////////DwQAAAAAAAAAAAAAAP////////9/AAAAAAAAAPj//f9j/g/+////////////HwAAAAAAAAAAAAAAAP////////+XAAAAAAAAAPz///93/D/+////////////PwwAAAAAAAAAAAAAAP3///////8HUAAAAAAAAP7/////////////////////fwQAAAAAAAAAAAAAAP7//////38HfgAAAAAAgP///////////////////////wQAAAAAAAAAAAAAYP////////8xLAAAAAAAAPz//////////////////////wwAAAAAAAAAAAAA0P//////////CAAAAAAAgOH//////////////////////w0AAAAAAAAAAAAA8P//////7///FwAAAAAAAB///////////////////////wUAAgAAAAAAAAAA8P//////4///DwAAAAAAGD///////////////////////wUAAwAAAAAAAACA+P//////4///DwAAAAAAOA74/////////////////////wUADwAAAIAAAAAA/v//////8///BwAAAAAAOAcgcP//////////////////HwAAHwAAAAAGAAAA//////8/wP//AAAAAAAAwAOwA/7/////////////////DwCAPwAAAAAwAAAA//////8PgP8/AAAAAAAAwAFwD/7/////////////////PwAAfwAAAADADgDA/////38AgP8/AAAAAAAAwANAH/T//////////////////wAAfgAAAACAAwD8/////38AwP8eAAAAAAAAgAGcH/D//////////////////wEAOAAAAAD8MwD//////x8AwH8MAAAAAAAAAAD+P2D///////////////////95cAAAAID///z//////z8AwD8AAMABAAAAAAD+P/z///////////////////9/wH8AAMD//////////z8AwA8AAPgBAAAAAAD+H/7/////////////////////Of8BAID///////////8AQ8ABAPwBAAAAAAD8P/7///////////////////////9fAAP4///////////BBPAHAP4HAAAAAADg//z///////////////////////9/QID4///////////Pw/0DAP8HAMAfAACA//F//v////////////////////8/Af////////////////////////////////+DDwAAAAAAAAAAAAAAAAAAAAAAIP7///////////////////////////////9j4AAAABAAAAAAAAAAAAAAAAAA8P////////////////////////////////8D4AwAAGAAAAAAAAAAAAAAAAAA/v////////////////////////////////8A/P8cgEEAAAAAAAAAAAAAAAAAAAD+///h/4//H+/Bg/8BwP7//w8AAAAAwP8fAAAAj9///////////////88/AAD4HwAAAAD8H/D4/38A4P///xMAAAAAAPAHAAAAgN//////////////DwAA/j8AAAAAAO//B3f8/wsA4P///z8AAAAAAAAAAAAPAG////////8f2f8HAAAAAAAAAAAAgN9/xzf8RwAA4P///z8AAAAAAAAAAAAPAB7g//////8fgB8AAAAAAAAAAAAAAP8Ahvc5OwAA8P///38AAAAAAAAAAAAcAADg////34cHAAcAAAAAAAAAAAAAAAAMAAD8AgAA+P////8AAAAAAAAAAABwAAAA/P//AwAAAAAAAAAAAAAAAAAAAIC/g7PfBwAA/v////8AAAAAAAAAAADgBwAAwP//PwAA4B8AAAAAAAAAAAAAADzAgPP5H8D//////38AAAAAAAAAAAAA4AEAAAD+DwAAAAAAAAAAAAAAAAAAAOAQACDwP4D///////8BAAAAPAQAAAAAAAAAAAAYAAAAAAAAAAAAAAAAAAAAAAA4+I73//n///////8AAAAAfwAAAAAAAAAAAAAfAAAAAAAAAAAAAAAAAAAAAAAAAOD//wP8//////8BAACAfx4AAAAAAAAAAP4AAAAAAAAAAAAAAAAAAAAAAAAAAPAH/j/+//////8PAAAAgB0AAHgAAAAAAD8AAAAAAAAAAAAAAAAAAAAAAAAAAAD+///D/////5//AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADA/v8/AOD//z8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADg/wEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA');
  const land=[];
  function point(lon,lat) {
    return [Math.sin(lon*rad)*Math.cos(lat*rad),Math.sin(lat*rad),Math.cos(lon*rad)*Math.cos(lat*rad)];
  }
  for(let y=0;y<180;y++) {
    const lat=y-89.5, step=1.08/Math.cos(lat*rad);
    for(let x=.5;x<360;x+=step) {
      const i=360*y+Math.floor(x);
      if(mask.charCodeAt(i>>3)&(1<<(i&7))) land.push(point(x-180,lat));
    }
  }
  const origin=point(101.69,3.14);
  const links=[[139,36],[121,31],[78,22],[151,-34],[55,25],[37,-1],[11,50],[106,-6],[127,38],[18,-34]];
  const routes=links.map(([lng,lat],i)=>{
    const dest=point(lng,lat);
    return Array.from({length:61},(_,k)=>{
      const u=k/60, vec=dest.map((v,n)=>origin[n]*(1-u)+v*u);
      const radius=(1+(.08+.027*(i%5))*Math.sin(u*Math.PI))/Math.hypot(...vec);
      return vec.map(c=>radius*c);
    });
  });
  function drawPlanet(progress, drift) {
    const frame=surface(globe,1400);
    if (!frame) return;
    const {ctx,width:w,height:h}=frame;
    const radius=w*.374, rotation=(28+progress*76)*rad+.008*drift, pitch=.19;
    const c=Math.cos(rotation),s=Math.sin(rotation),cp=Math.cos(pitch),sp=Math.sin(pitch);
    ctx.translate(w*.55,h*(.57-.07*progress));
    ctx.rotate(-.16);
    function project([x,y,z]) {
      const d=x*s+z*c;
      return [(x*c-z*s)*radius,(d*sp-y*cp)*radius,d*cp+y*sp];
    }
    function circle(x,y,r,fill) {
      ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fillStyle=fill;ctx.fill();
    }
    function flare(x,y,r,ink) {
      const g=ctx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,ink);g.addColorStop(1,'#049fff00');
      circle(x,y,r,g);
    }
    const rim=ctx.createRadialGradient(0,0,0,0,0,radius*1.28);
    for(const [a,b] of [[0,'#081830'],[.53,'#0a2550'],[.73,'#094080'],[.779,'#2478bf'],[.783,'#33c6ff7d'],[.8,'#267fff47'],[1,'#1042ba00']])rim.addColorStop(a,b);
    circle(0,0,radius*1.28,rim);
    ctx.strokeStyle='#93d7ff32';ctx.lineWidth=.72;
    for(let i=-5;i<=5;i++) {
      ctx.beginPath();
      for(let n=0;n<=80;n++) {
        const [x,y]=project(point(rotation/rad-90+n*2.25,i*15));
        ctx.lineTo(x,y);
      }
      ctx.stroke();
    }
    const dots=Math.max(.95,radius*.009);
    ctx.fillStyle='#87daff';
    // Keep the hot path allocation-free while the globe turns.
    for(let j=0;j<land.length;j++) {
      const p=land[j], depth=p[0]*s+p[2]*c, front=depth*cp+p[1]*sp;
      if(front<=0) continue;
      ctx.globalAlpha=.22+front*.56+(j%7)*.027;
      ctx.fillRect((p[0]*c-p[2]*s)*radius,(depth*sp-p[1]*cp)*radius,dots,dots);
    }
    ctx.globalAlpha=1;
    const [kx,ky]=project(origin);
    routes.forEach((path,i)=>{
      ctx.lineWidth=i%3===0?1.55:.9;
      ctx.strokeStyle=i%3===0?'#83e8ffb0':'#a0dbff83';
      const count=Math.floor(60*smooth((progress-.02*i)*1.6));
      ctx.beginPath();
      let last;
      for(let n=0;n<=count;n++) {
        const [x,y,z]=project(path[n]);
        if(z<0 && x*x+y*y<radius*radius) break;
        ctx.lineTo(x,y);last=[x,y];
      }
      ctx.stroke();
      if(!last || count<1)return;
      circle(...last,Math.max(2,radius*.008),'#c7efff');
      const [x,y,z]=project(path[Math.floor(((i*.273+drift*.64+progress)%1)*count)]);
      if(z>0) {flare(x,y,10,'#56f6ff');circle(x,y,1.6,'#fff');}
    });
    flare(kx,ky,radius*.15,'#51ebff');
    circle(kx,ky,4.6,'#fff');
    ctx.lineWidth=1.25;ctx.strokeStyle='#88f6ff';
    ctx.beginPath();ctx.arc(kx,ky,10+5*Math.sin(drift*4),0,tau);ctx.stroke();
    ctx.rotate(.16);
  }


  const nav=$('.nav'), profile=$('.profile');
  const stage=$('.stage');
  // Let a heading finish rising even if scrolling stops halfway through.
  const titleObserver=new IntersectionObserver(entries=>{
    for(const entry of entries) {
      if(entry.isIntersecting) entry.target.classList.add('arrived');
      else if(entry.boundingClientRect.top>=innerHeight) entry.target.classList.remove('arrived');
    }
  });
  document.querySelectorAll('main .section h2').forEach(title=>titleObserver.observe(title));
  const mix=(a,b,t)=>a+(b-a)*t;

  // Track the centre of each illustration in viewport coordinates. One engraved
  // dial travels between them, independently of the document's scroll speed.
  function orbit(tops, still, rackBox) {
    const h=innerHeight, w=innerWidth;
    const focus=stage.getBoundingClientRect();
    const compact=w<=960;
    const first=[focus.left+focus.width/2,focus.top+focus.height/2-tops[0],
      stage.offsetWidth*(compact?1.16:1.41), compact ? .38 : .56];
    const stops=[
      first,
      [w*.93,h*.17,Math.max(h,w*.8),.18],
      [rackBox.left+rackBox.width*.5,h*.48,rackBox.width*1.38,.24],
      [w*(compact ? .5 : .77),h*.46,Math.min(h,w)*.91,.23],
      [w*.87,h*.38,Math.min(w*1.3,h*1.29),.2]
    ];
    const section=stops.findLastIndex((_,i)=>tops[i]<=1);
    const index=Math.max(0,Math.min(section,stops.length-2));
    const progress=smooth(-tops[index]/Math.max(1,tops[index+1]-tops[index]));
    const arc=Math.sin(progress*Math.PI);
    const [x,y,size,opacity]=stops[index].map((start,i)=>mix(start,stops[index+1][i],progress));
    const drift=still?0:arc;
    variable(dial,'--x',still?first[0]:x+drift*w*.09,'px');
    variable(dial,'--y',still?focus.top+focus.height/2:y+drift*h*.11,'px');
    variable(dial,'--diameter',(still?first[2]:size*(1+drift*.43))/1000);
    variable(dial,'--strength',still?first[3]:opacity);
    variable(dial,'--spin',still?0:(index+progress)*134,'deg');
    variable(dial,'--cool',still?0:smooth(-tops[0]/h)*100,'%');
  }

  const inView = element => {
    const rect=element.getBoundingClientRect();
    return rect.top<innerHeight && rect.bottom>0;
  };
  // Each burst has an end, so a resting page never needs a continuous render loop.
  let raf=0, start=0, phase=0, waveActive=false, planetActive=false;
  let wavePosition=0, worldPosition=0;
  function paintFrames() {
    if(waveActive) waveform(wavePosition,phase);
    if(planetActive) drawPlanet(worldPosition,phase);
  }
  function advance(now) {
    raf=0;
    if(reduced.matches || document.hidden || $('dialog[open]') || !(waveActive || planetActive))return;
    const t=clamp((now-start)/3800);
    phase=2.6*(1-(1-t)**2);
    paintFrames();
    if(t<1)raf=requestAnimationFrame(advance);
  }
  function animate() {
    if(reduced.matches) return;
    start=performance.now();
    if(!raf)raf=requestAnimationFrame(advance);
  }
  const tabs=[...document.querySelectorAll('.project-list button')];
  window.paintScenes = (tops, bottom) => {
    const height=innerHeight, still=reduced.matches;
    const room=document.documentElement.scrollHeight-height;
    const next=tabs.findIndex(tab=>tab.getAttribute('aria-selected')==='true');
    const switched=next!==current;
    if(next>=0) current=next;
    const headingVisible=inView(trace), planetVisible=tops[4]<height;
    const entering=(!waveActive && headingVisible)||(!planetActive && planetVisible);
    waveActive=headingVisible;planetActive=planetVisible;
    const rackTop=rack.getBoundingClientRect();
    const profileTop=profile.getBoundingClientRect();
    const badgeMid=badge.offsetTop+badge.offsetHeight*.44+profileTop.top;
    const preview=$('.project:not([hidden])');
    const workVisible=preview && preview.getBoundingClientRect().top<height*.93 && tops[2]>height*.18;
    orbit(tops,still,rackTop);
    work.classList.toggle('in-view',workVisible);
    variable(nav,'--progress',clamp(scrollY/Math.max(1,room)));
    const out=still ? 0 : clamp(-tops[0]/height);
    variable(hero,'--depart',smooth(out*2.6));
    variable(hero,'--lift',smooth(out*1.6)*-10,'%');
    variable(hero,'--magnification',1+smooth(out*1.65)*.16);
    wavePosition=still?1:clamp((height-tops[1])/height);
    worldPosition=still || bottom ? 1 : smooth((height-tops[4])/Math.min(height,Math.max(1,room-scrollY-tops[4])));
    if(still)phase=0;
    if(switched||entering)animate();
    if(!raf)paintFrames();

    const position=still ? 1 : clamp((height-rackTop.top)/(.26*height+.35*rackTop.height));
    variable(rack,'--base',1-smooth(position*1.7));
    variable(rack,'--core',1-smooth(position*1.4));
    variable(rack,'--lid',1-smooth((position-.15)*1.41));
    variable(rack,'--plug',1-smooth((position-.62)*3.04));
    if(rackTop.top<height && rackTop.bottom>0) {
      const travel=still ? .5 : (height-rackTop.top)/height;
      hot.forEach((line,i)=>line.setAttribute('stroke-dashoffset',(travel*2.4+i*.18).toFixed(3)));
    }
    const fall=still?1:clamp((height-badgeMid+.25*badge.offsetHeight)/(.57*height));
    variable(badge,'--drop',(innerWidth<=760 ? -4 : -39)*(1-smooth(fall)),'%');
    const swing = innerWidth>760 && innerWidth<1100 ? -9 : 21;
    variable(badge,'--swing',still ? 0 : Math.cos(fall*9)*(1-fall)**1.5*swing,'deg');
    variable(badge,'--shine',still ? 0 : clamp((badgeMid/height-.52)*2.3)*100,'%');
  };
  badge.addEventListener('pointermove', event=>{
    if(reduced.matches || event.pointerType!=='mouse')return;
    const box=badge.getBoundingClientRect();
    variable(badge,'--shine',100*(1-clamp((event.clientX-box.left)/box.width)),'%');
  });
  badge.addEventListener('pointerleave',()=>variable(badge,'--shine',0,'%'));
  $('.work-heading').addEventListener('pointerenter',animate);
  contact.addEventListener('pointerenter',animate);
})();
