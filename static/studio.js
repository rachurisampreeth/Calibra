// The main sculpture is a sampled torus knot. Each point follows an individual
// helical strand, projected into a software light buffer for GPU-free browsers.
const TAU=2*Math.PI, {sin,cos,abs,min,max,hypot}=Math;
const art=$('#sculpture'),ctx=art.getContext('2d',{alpha:false});
const total=90000, coords=new Float32Array(total*5);
let shape=0,paused=reduceMotion.matches,angle=0,tilt=0,clock=0,drag=null,mouse=null;
let pixels,brightness,raf=0,lastTime=0,visible=true;
function randomSeed(value){
  return ()=>{value=(Math.imul(value,1664525)+1013904223)>>>0;return value/4294967296}
}
function geometry(){
  const rand=randomSeed(123);
  for(let i=0;i<total;i++){
    const u=(i%900+rand()*.65)*TAU/900;
    const v=(Math.floor(i/900)+rand()*.16)*TAU/100+u*2;
    const dust=rand()<.065;
    const spread=dust?rand()**3*.86:rand()*.015;
    const r=(shape===2?.41:.296)+spread;
    let x,y,z;
    if(shape===0){
      const t=u*2+.4,rad=.75+.285*cos(3*u)+r*cos(v);
      x=rad*cos(t);y=rad*sin(t);z=.44*sin(3*u)+r*sin(v);
    }else if(shape===1){
      x=sin(u)*1.08+r*cos(v)*sin(u);y=.53*sin(2*u)+r*cos(v)*cos(2*u);z=.53*cos(u)+r*sin(v);
    }else{
      const rad=.84+r*cos(v)+.08*sin(u*7);
      x=rad*cos(u);y=rad*sin(u);z=r*sin(v)+.28*sin(4*u);
    }
    const j=i*5;
    coords[j]=x;coords[j+1]=y;coords[j+2]=z;
    coords[j+3]=(.28+rand()**2*1.4)*(.55+.45*abs(sin(v*2+u*3)))*(dust?.68:1);
    coords[j+4]=rand();
  }
  $('#fig').textContent='0'+(shape+1)+' / 03';
}
function sizeArt(){
  if(!art.clientWidth)return;
  const ratio=min(1.75,1300/max(art.clientWidth,art.clientHeight));
  const w=Math.round(art.clientWidth*ratio),h=Math.round(art.clientHeight*ratio);
  if(pixels&&w===art.width&&h===art.height)return;
  art.width=w;art.height=h;
  pixels=ctx.createImageData(w,h);brightness=new Float32Array(w*h);
  if(paused)draw();
}
function draw(){
  if(!pixels||$('#start').hidden)return;
  const w=art.width,h=art.height,cx=w*.5,cy=h*.5;
  const s=min(w,h)*.309;
  const ry=angle+.25*sin(clock*.31),rx=tilt+.38+.22*sin(clock*.42),rz=clock*.062-.43;
  const a=cos(rx),b=sin(rx),c=cos(ry),e=sin(ry),k=cos(rz),m=sin(rz);
  const data=pixels.data,buf=brightness;buf.fill(0);
  const radius=s*.32;
  const mx=mouse?mouse.x*w:0,my=mouse?mouse.y*h:0;
  for(let j=0;j<coords.length;j+=5){
    const x=coords[j],y=coords[j+1],z=coords[j+2],seed=coords[j+4];
    const u=x*c+z*e,v=y*a-(z*c-x*e)*b,q=y*b+(z*c-x*e)*a;
    const scale=s*(1+q*.09);
    let px=cx+(u*k-v*m)*scale,py=cy+(u*m+v*k)*scale;
    const dx=px-mx,dy=py-my,dist=dx*dx+dy*dy;
    if(mouse&&dist<radius*radius){
      const push=(1-Math.sqrt(dist)/radius)**2*radius*(.6+seed*1.8);
      px+=push*cos(seed*345);py+=push*sin(seed*345);
    }
    if(px<1||py<1||px>w-2||py>h-2)continue;
    const ix=px|0,iy=py|0,at=ix+iy*w,fx=px-ix,fy=py-iy;
    const light=coords[j+3]*max(.1,.72+q*.64-(py-cy)/s*.23)*(seed>.96?2.5:1);
    buf[at]+=light*(1-fx)*(1-fy);buf[at+1]+=light*fx*(1-fy);
    buf[at+w]+=light*(1-fx)*fy;buf[at+w+1]+=light*fx*fy;
  }
  for(let i=0,p=0;i<buf.length;i++,p+=4){
    const v=buf[i],lum=452*v/(.66+v);
    data[p]=11+lum;data[p+1]=11+lum*.923;data[p+2]=11+lum*.764;data[p+3]=255;
  }
  ctx.putImageData(pixels,0,0);
}
function tick(t){
  raf=0;if(paused||!visible||document.hidden||$('#start').hidden||dialog.open)return;
  if(t-lastTime>(chat.hidden?32:110)){clock+=min(.06,(t-lastTime)/1000);draw();lastTime=t}
  runArt();
}
function runArt(){if(!raf&&!paused)raf=requestAnimationFrame(tick)}
function pauseLabel(){
  $('#stopmotion').textContent=paused?'Play':'II';
  $('#stopmotion').setAttribute('aria-label',paused?'Play motion':'Pause motion');
}
$('#stopmotion').onclick=()=>{paused=!paused;pauseLabel();runArt()};
reduceMotion.onchange=()=>{paused=reduceMotion.matches;pauseLabel();runArt()};
new ResizeObserver(sizeArt).observe(art);
new IntersectionObserver(items=>{visible=items[0].isIntersecting;if(visible)runArt()}).observe(art);
document.addEventListener('visibilitychange',runArt);
function turnShape(dir){
  shape=(shape+dir+3)%3;geometry();draw();
  motion(art,[{opacity:.1,transform:'rotate('+(-dir*12)+'deg) scale(.8)'},{opacity:1,transform:'none'}],{duration:460});
}
$('#prevshape').onclick=()=>turnShape(-1);
$('#nextshape').onclick=()=>turnShape(1);
art.onpointerdown=ev=>{drag=[ev.clientX,ev.clientY,angle,tilt];art.setPointerCapture(ev.pointerId)};
art.onpointermove=ev=>{
  const box=art.getBoundingClientRect();
  if(drag){angle=drag[2]+(ev.clientX-drag[0])*.009;tilt=drag[3]+(ev.clientY-drag[1])*.009;if(paused)draw()}
  if(!paused)mouse={x:(ev.clientX-box.left)/box.width,y:(ev.clientY-box.top)/box.height};
};
art.onpointerup=art.onpointercancel=()=>{drag=mouse=null};
art.onpointerleave=()=>mouse=null;
function showFilm(){
  modal('Calibra walkthrough','<video controls autoplay muted playsinline src="/static/walkthrough.mp4"></video>');
}
dialog.addEventListener('close',()=>{dialog.querySelector('video')?.pause();runArt()});
function showHome(){
  const closed=d.history.length,people=Object.keys(d.people).length;
  const rich=d.stats.at(-1);
  const steps=[
    ['history',closed+' tasks','Learn from actuals','Compare completed tasks with their original estimates and see why some took longer.'],
    ['memory',people+' people','Check individual patterns','Find out how estimates vary across teammates and types of work.'],
    ['plan',rich.calibrated+'%','Put the forecast to work','That was Sprint '+rich.sprint+'’s calibrated accuracy. Compare your current plan with and without memory.']
  ];
  $('#steps').innerHTML=steps.map(([link,value,title,text],i)=>'<a href="#'+link+'"><div class="between mini">0'+(i+1)+icon('up')+'</div><span class="big">'+value+'</span><h3>'+title+'</h3><p>'+text+'</p></a>').join('');
  setupPortal();sizeArt();draw();runArt();
  if(location.hash==='#how')$('#how').scrollIntoView({behavior:reduceMotion.matches?'instant':'smooth'});
  else{
    if(!reduceMotion.matches){
      const label=$('.caption .eyeline'),name='Sprint intelligence';
      const start=performance.now();
      const decode=t=>{
        const n=Math.floor((t-start)/26);
        label.lastChild.textContent=' '+name.slice(0,n)+Array.from(name.slice(n),s=>s===' '?' ':String.fromCharCode(65+Math.floor(Math.random()*26))).join('');
        if(n<name.length)requestAnimationFrame(decode)
      };
      requestAnimationFrame(decode);
    }
    for(const [i,node] of [...document.querySelectorAll('.caption>*')].entries())
      motion(node,[{transform:'translateY(16px)',opacity:0,clipPath:'inset(0 0 90% 0)'},{transform:'none',opacity:1,clipPath:'inset(-20%)'}],{duration:510,delay:65*i,fill:'backwards'});
  }
}
let prevScroll=0,settle;
addEventListener('scroll',()=>{
  if(!document.body.classList.contains('intro')||reduceMotion.matches)return;
  const speed=max(-10,min(10,(scrollY-prevScroll)*.12));prevScroll=scrollY;
  clearTimeout(settle);
  const cards=[...document.querySelectorAll('#steps a')];
  cards.forEach((el,i)=>el.style.transform='rotateX('+speed+'deg) skewY('+speed*(i-1)*.16+'deg)');
  settle=setTimeout(()=>cards.forEach(el=>{const start=el.style.transform;el.style.transform='';motion(el,[{transform:start},{transform:'none'}])}),85);
},{passive:true});
for(const el of document.querySelectorAll('[data-icon]'))el.innerHTML=icon(el.dataset.icon,18);
geometry();pauseLabel();


// Assistance stays in this tab. Use text nodes for user text and task names.
function chatLine(text,role=''){
  const node=document.createElement('div');node.className=role;node.textContent=text;
  $('#log').append(node);$('#log').scrollTop=$('#log').scrollHeight;
  motion(node,[{opacity:0,transform:'translateY(8px) scale(.96)'},{opacity:1,transform:'none'}]);
  return node;
}
function helpOpen(open=$('#assistant').hidden){
  $('#assistant').hidden=!open;$('#helper').setAttribute('aria-expanded',String(open));
  if(!open){$('#helper').focus({preventScroll:true});runArt();return}
  if(!$('#log').children.length)chatLine('Hi, I’m Cali. I can check your sprint, explain a forecast or help you use Calibra. What would you like to know?');
  placeChat();wave();
  motion($('#assistant'),[{opacity:0,transform:'translateY(18px) rotate(2deg) scale(.58)'},{opacity:1,transform:'scale(1.018)',offset:.78},{transform:'none'}],{duration:360});
  $('#ask input').focus({preventScroll:true});$('#log').scrollTop=$('#log').scrollHeight;
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog.open&&!$('#assistant').hidden)helpOpen(false)});
let replying=false;
async function ask(text){
  text=text.trim();if(!text||replying)return;
  document.body.classList.add('thinking');replying=true;chatLine(text,'me');$('#ask input').value='';
  const wait=chatLine('','loading');wait.innerHTML='<i></i><i></i><i></i>';
  try{
    const [answer]=await Promise.all([controlHelp(text)||request('help',{message:text}),new Promise(r=>setTimeout(r,330))]);
    wait.remove();const line=chatLine(answer.answer);
    if(!answer.route&&!answer.guide)return;
    const jump=document.createElement(answer.guide?'button':'a');
    if(answer.route)jump.href='#'+answer.route;
    jump.textContent=answer.guide?'Interaction guide':answer.route==='home'?'Go home':'View '+pages[answer.route].toLowerCase();
    jump.insertAdjacentHTML('beforeend',' '+icon('up',14));
    jump.style.cssText='display:block;text-decoration:underline;margin-top:7px;font-weight:600';
    jump.onclick=()=>{helpOpen(false);if(answer.guide)interactions()};line.append(jump);
    $('#log').scrollTop=$('#log').scrollHeight;
  }catch{wait.remove();chatLine('I couldn’t reach the planner. Check the connection and try again.')}
  finally{replying=false;document.body.classList.remove('thinking');wave()}
}
$('#ask').onsubmit=e=>{e.preventDefault();ask($('#ask input').value)};
for(const label of ['Will we fit?','What should move?','Explain memory','How do I add a task?','Show interactions']){
  const btn=document.createElement('button');btn.textContent=label;btn.onclick=()=>ask(label);$('#promptlist').append(btn);
}

refresh().catch(()=>{notify('Could not load the plan. Reload to retry.')});


let favorites=[];
try{const saved=JSON.parse(localStorage.getItem('calibra-bookmarks')||'[]');
 if(Array.isArray(saved))favorites=[...new Set(saved.filter(i=>Number.isInteger(i)&&i>0))]}catch{}
function storeFavorites(){syncHearts();try{localStorage.setItem('calibra-bookmarks',JSON.stringify(favorites))}catch{}}
function shortlist(){
  const tasks=[...d.tasks,...d.future,...d.history];
  favorites=favorites.filter(id=>tasks.some(t=>t.id===id));
  const name=id=>esc(tasks.find(t=>t.id===id).title);
  const list=favorites.map((id,i)=>'<div class="swipe"><div class="under">Remove</div><div class="pick" data-id="'+id+'"><button class="grip iconbtn" aria-label="Move up or drag '+name(id)+'">'+icon('filter')+'</button><button class="openpick" onclick="openSaved('+id+')">'+name(id)+'</button><button class="iconbtn" aria-label="Remove '+name(id)+'" onclick="unsave('+id+')">'+icon('x')+'</button></div></div>').join('');
  modal('Saved tasks','<p>'+(list?'Select a task to see its forecast or actuals. Swipe left to remove, or use the handle to reorder.':'Use a heart on the sprint plan to save a task on this device.')+'</p><div id="picks">'+list+'</div><div class="between"><button class="link" onclick="dialog.close()">Done</button>'+(list?'<button class="btn compact" id="clearSaved">Hold to clear</button>':'')+'</div>');
  if(!list)return;
  const clear=$('#clearSaved');
  let hold;
  function startHold(){
    clear.classList.add('holding');
    hold=setTimeout(()=>{if(clear.isConnected&&dialog.open){favorites=[];storeFavorites();shortlist()}},950);
  }
  function stopHold(){clearTimeout(hold);clear.classList.remove('holding')}
  clear.onpointerdown=startHold;clear.onpointercancel=clear.onpointerleave=clear.onpointerup=clear.onblur=stopHold;
  clear.onkeydown=e=>{if(['Enter',' '].includes(e.key)&&!e.repeat)startHold()};
  clear.onkeyup=stopHold;
  for(const row of document.querySelectorAll('.pick')){
    const id=Number(row.dataset.id);
    let active=null,block=false;
    row.onpointerdown=e=>{
      if(e.target.closest('.grip'))e.target.closest('.grip').setPointerCapture(e.pointerId);
      active={x:e.clientX,y:e.clientY,sort:!!e.target.closest('.grip'),last:e.clientY};block=false;
    };
    row.onpointermove=e=>{
      if(!active)return;
      const dx=e.clientX-active.x,dy=e.clientY-active.y;
      if(!block&&abs(active.sort?dy:dx)<6)return;
      block=true;row.setPointerCapture(e.pointerId);row.classList.add('lift');
      const angle=reduceMotion.matches?0:max(-6,min(6,(e.clientY-active.last)*.34));
      row.style.transform=active.sort?'translateY('+dy+'px) rotate('+angle+'deg)':'translateX('+min(0,max(-135,dx))+'px)';
      if(!active.sort)row.previousElementSibling.style.setProperty('--pull',clamp(-dx/100,0,1));
      if(active.sort){
        const index=favorites.indexOf(id),end=index+Math.round(dy/54);
        document.querySelectorAll('.pick').forEach((r,j)=>{if(r!==row)r.style.translate='0 '+(j>index&&j<=end?-54:j<index&&j>=end?54:0)+'px'});
      }
      active.last=e.clientY;
    };
    row.onpointercancel=()=>{active=null;shortlist()};
    row.onpointerup=e=>{
      if(!active)return;
      const {x,y,sort}=active;active=null;
      row.classList.remove('lift');row.style.transform='';row.previousElementSibling.style.removeProperty('--pull');
      if(!block)return;
      if(sort){
        const i=favorites.indexOf(id),dest=max(0,min(favorites.length-1,i+Math.round((e.clientY-y)/54)));
        favorites.splice(i,1);favorites.splice(dest,0,id);storeFavorites();shortlist();
      }else if(e.clientX-x< -65)unsave(id)
    };
    row.addEventListener('click',e=>{if(block){e.stopPropagation();block=false}},true);
    row.querySelector('.grip').onclick=()=>{
      const i=favorites.indexOf(id);favorites.splice(i,1);
      favorites.splice(i?i-1:favorites.length,0,id);storeFavorites();shortlist()
    };
  }
}
function unsave(id){
  const row=document.querySelector('.pick[data-id="'+id+'"]');
  favorites=favorites.filter(v=>v!==id);storeFavorites();
  const a=motion(row?.parentElement,[{opacity:1,height:'54px'},{opacity:0,height:0,transform:'scaleY(.4)'}]);
  if(a)a.onfinish=()=>{if(row.isConnected&&dialog.open)shortlist()};else shortlist()
}

// Cali's face follows the pointer. Keep the hit target steady while the shell floats.
const bot=$('#helper'),chat=$('#assistant'),handle=$('#handle');
function character(id){
  return `<svg class="cali" viewBox="0 0 104 110" aria-hidden="true">
    <defs>
      <radialGradient id="${id}body" cx=".39" cy=".18" r=".86">
        <stop stop-color="white"/><stop offset=".56" stop-color="#fff4d9"/><stop offset=".81" stop-color="#e4bb84"/><stop offset="1" stop-color="#906344"/>
      </radialGradient>
      <linearGradient id="${id}glass" x2=".45" y2="1"><stop stop-color="#63594c"/><stop offset=".48" stop-color="#211c18"/><stop offset="1" stop-color="#0a0806"/></linearGradient>
    </defs>
    <g fill="url(#${id}body)" stroke="#382a1d" stroke-width="1.5">
      <path d="M32 63Q26 98 49 99Q71 101 72 64Z"/>
      <path d="M23 70Q9 76 13 90Q19 96 29 79Z"/>
      <path class="wave" d="M78 71Q89 57 96 64Q101 75 83 83Z"/>
      <path d="M49 25L43 10" stroke="#b98148" stroke-width="4"/>
      <circle class="beacon" cx="43" cy="9" r="6" fill="#fbb347"/>
      <rect x="4" y="37" width="96" height="27" rx="12"/>
      <rect x="10" y="17" width="84" height="59" rx="29"/>
      <rect x="18" y="26" width="68" height="41" rx="20" fill="url(#${id}glass)" stroke="#a57851" stroke-width="2"/>
      <path d="M27 40Q30 32 44 32" stroke="white" fill="none" opacity=".4" stroke-linecap="round"/>
      <path d="M44 83H60" stroke-width="4" stroke-linecap="round"/>
    </g>
    <g class="gaze" fill="#ffda89"><g class="blink"><rect x="33" y="39" width="9" height="16" rx="5"/><rect x="62" y="39" width="9" height="16" rx="5"/></g>
    <path d="M48 52Q52 57 56 52" fill="none" stroke="#ffdf9f" stroke-width="2.3" stroke-linecap="round"/></g>
  </svg>`
}
bot.innerHTML='<i class="shade"></i><div class="floating">'+character('launch')+'</div>';
$('#portrait').innerHTML=character('chat');
function wave(){document.querySelectorAll('.wave').forEach(arm=>motion(arm,[0,-32,15,-28,0].map(a=>({transform:'rotate('+a+'deg)'})),{duration:720,easing:'ease-in-out'}))}
bot.onpointerenter=()=>{
  const r=bot.getBoundingClientRect();
  bot.classList.toggle('pointRight',r.left<175);
  wave()
};
const clamp=(x,lo,hi)=>max(lo,min(hi,x));
function bounds(){
  const v=window.visualViewport;
  return {x:v?.offsetLeft||0,y:v?.offsetTop||0,w:v?.width||innerWidth,h:v?.height||innerHeight}
}
function place(el,x,y){
  const v=bounds();
  el.style.left=clamp(x,v.x+6,v.x+v.w-el.offsetWidth-6)+'px';
  el.style.top=clamp(y,v.y+6,v.y+v.h-el.offsetHeight-6)+'px';
}
function remember(el,point){
  try{if(point)localStorage.setItem('calibra-'+el.id,JSON.stringify(point));else localStorage.removeItem('calibra-'+el.id)}catch{}
}
function savedPoint(el){
  try{const p=JSON.parse(localStorage.getItem('calibra-'+el.id));if(Array.isArray(p)&&p.length===2&&p.every(Number.isFinite))return p}catch{}
}
function placeChat(){
  if(chat.hidden)return;
  const b=bot.getBoundingClientRect(),v=bounds();
  const [x,y]=savedPoint(chat)||[b.left<v.x+v.w/2?b.left:b.right-chat.offsetWidth,
    b.top-v.y>v.h/2?b.top-chat.offsetHeight-8:b.bottom+8];
  place(chat,x,y);
  chat.style.transformOrigin=clamp(b.left+b.width/2-chat.offsetLeft,0,chat.offsetWidth)+'px '+clamp(b.top+b.height/2-chat.offsetTop,0,chat.offsetHeight)+'px';
}
function fit(){
  const v=bounds();
  chat.style.maxHeight=min(556,v.h-16)+'px';
  chat.style.width=min(380,v.w-16)+'px';
  chat.classList.toggle('short',v.h<495);
  const pt=savedPoint(bot);
  if(pt)place(bot,...pt);
  placeChat()
}
function resetCali(){
  remember(bot,null);remember(chat,null);bot.style.left=bot.style.top='';fit();wave()
}
function moveable(el,grip){
  let start=null,suppress=false;
  function relocate(x,y){
    place(el,x,y);remember(el,[el.offsetLeft,el.offsetTop]);
    if(el===bot){remember(chat,null);placeChat()}
  }
  grip.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary||el===chat&&e.target.closest('button'))return;
    suppress=false;
    start={x:e.clientX,y:e.clientY,left:el.offsetLeft,top:el.offsetTop,prev:e.clientX};
    grip.setPointerCapture(e.pointerId)
  });
  grip.addEventListener('pointermove',e=>{
    if(!start||!grip.hasPointerCapture(e.pointerId))return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    if(!suppress&&hypot(dx,dy)<5)return;
    suppress=true;el.classList.add('moving');
    if(!reduceMotion.matches)el.style.setProperty('--lean',clamp((e.clientX-start.prev)*.65,-15,15)+'deg');
    start.prev=e.clientX;
    relocate(start.left+dx,start.top+dy);
  });
  // After a touch drag some browsers omit the next compatibility click.
  // Handle taps directly and consume a duplicate click if one is emitted.
  grip.addEventListener('pointerup',e=>{
    if(el===bot&&start&&e.isPrimary&&e.pointerType==='touch'&&!suppress){
      suppress=true;helpOpen()
    }
  });
  grip.addEventListener('lostpointercapture',()=>{
    start=null;el.classList.remove('moving');el.style.setProperty('--lean','0deg')
  });
  grip.addEventListener('click',e=>{if(suppress&&e.detail&&!(el===chat&&e.target.closest('button'))){e.preventDefault();e.stopImmediatePropagation()}suppress=false},true);
  grip.addEventListener('keydown',e=>{
    if(e.target!==grip)return;
    if(e.key==='Home')return resetCali();
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key];
    if(!delta)return;
    e.preventDefault();relocate(el.offsetLeft+delta[0]*18,el.offsetTop+delta[1]*18)
  })
}
moveable(bot,bot);moveable(chat,handle);
addEventListener('resize',fit);
window.visualViewport?.addEventListener('resize',fit);
window.visualViewport?.addEventListener('scroll',fit);
fit();
addEventListener('pointermove',e=>{
  if(reduceMotion.matches||dialog.open||e.pointerType!=='mouse')return;
  const el=chat.hidden?bot:$('#portrait'),r=el.getBoundingClientRect();
  el.querySelector('.gaze').style.translate=clamp((e.clientX-r.left-r.width/2)/55,-4,4)+'px '+clamp((e.clientY-r.top-r.height/2)/60,-3,3)+'px'
},{passive:true});

// A cutout in the cover enlarges until the live sprint summary fills the view.
const gate=$('.gate'),mask=$('.gate canvas'),brush=mask.getContext('2d');
function setupPortal(){
  $('.behind b').textContent='Sprint '+d.sprint;
  portalFrame();document.fonts.ready.then(portalFrame)
}
function portalFrame(){
  if($('#start').hidden||reduceMotion.matches)return;
  const r=$('#portal').getBoundingClientRect(),h=gate.offsetHeight,w=gate.offsetWidth;
  if(!w||r.top>innerHeight+20||r.bottom<0)return;
  const p=clamp(-r.top/(r.height-h),0,1);
  const k=min(2,window.devicePixelRatio);
  if(mask.width!==Math.round(w*k)||mask.height!==Math.round(h*k)){
    mask.width=Math.round(w*k);mask.height=Math.round(h*k);
  }
  const z=1+Math.pow(p,3.4)*85;
  brush.setTransform(k,0,0,k,0,0);brush.globalCompositeOperation='source-over';
  brush.fillStyle='#0b0b0b';brush.fillRect(0,0,w,h);
  brush.font=min(w*.225,h*.57)+'px Bold, sans-serif';
  brush.textAlign='center';brush.textBaseline='middle';
  brush.globalCompositeOperation='destination-out';
  const anchor=brush.measureText('SPRINT').width*.072;
  brush.translate(w/2-anchor,h/2);brush.scale(z,z);brush.translate(anchor,0);
  brush.fillText('SPRINT',0,0);
  mask.style.opacity=clamp((.82-p)*6,0,1);
  $('.behind').style.setProperty('--reveal',clamp((p-.68)*4,0,1));
  $('.behind').style.setProperty('--light',clamp(1-p*1.6,0,1));
}
addEventListener('scroll',portalFrame,{passive:true});addEventListener('resize',portalFrame);
reduceMotion.addEventListener('change',portalFrame);

// Free the headline glyphs until they settle or the visitor resets them.
const headline=$('#headline');
let glyphs=[],grabbed,gravityFrame,returnTimer;
function restoreType(){
  cancelAnimationFrame(gravityFrame);clearTimeout(returnTimer);grabbed=null;
  for(const part of glyphs)part.el.remove();glyphs=[];headline.style.color=''
}
function dropType(){
  if(!glyphs.length&& !reduceMotion.matches){
    const txt=headline.firstChild,r=document.createRange(),floor=$('.splash').getBoundingClientRect().bottom+scrollY-92;
    const title=getComputedStyle(headline);
    Array.from(txt.data).forEach((letter,i)=>{
      if(letter===' ')return;
      r.setStart(txt,i);r.setEnd(txt,i+1);
      const b=r.getBoundingClientRect(),el=document.createElement('div');
      el.className='glyph';el.setAttribute('aria-hidden','true');el.textContent=letter.toUpperCase();
      el.style.cssText='font:'+title.fontSize+' / 1 Bold;letter-spacing:'+title.letterSpacing;
      document.body.append(el);
      const t={el,x:b.left,y:b.top+scrollY,w:el.offsetWidth,h:el.offsetHeight,vx:110*cos(i*4),vy:-160+90*sin(i),a:0};
      glyphs.push(t);
      el.onpointerdown=e=>{clearTimeout(returnTimer);grabbed=t;el.setPointerCapture(e.pointerId);t.dx=e.pageX-t.x;t.dy=e.pageY-t.y};
      el.onpointermove=e=>{
        if(grabbed!==t)return;
        const x=e.pageX-t.dx,y=e.pageY-t.dy;
        t.vx=clamp((x-t.x)*36,-1150,1150);t.vy=clamp((y-t.y)*36,-1150,1150);t.x=x;t.y=y
      };
      el.onlostpointercapture=()=>{grabbed=null;returnTimer=setTimeout(restoreType,4500)}
    });
    headline.style.color='transparent';
    let last=performance.now();
    function fall(now){
      const dt=min(.03,(now-last)/1000);last=now;
      for(const t of glyphs){
        if(t!==grabbed){
          t.vy+=1600*dt;t.x+=t.vx*dt;t.y+=t.vy*dt;t.a+=t.vx*dt*.003;
          if(t.y+t.h>=floor){t.y=floor-t.h;t.vy*=-.54;t.vx*=.94}
          if(t.x<0||t.x+t.w>innerWidth){t.vx*=-.65}
          for(const q of glyphs)if(t!==q&&abs(q.y-t.y)<t.h*.75){
            const dx=t.x+t.w/2-q.x-q.w/2,gap=(q.w+t.w)*.51-abs(dx);
            if(gap>0){t.x+=Math.sign(dx)*gap*.49;t.vx+=Math.sign(dx)*gap*.42}
          }
        }
        t.x=clamp(t.x,0,document.documentElement.clientWidth-t.w);t.y=clamp(t.y,0,floor-t.h);
        t.el.style.transform='translate('+t.x+'px,'+t.y+'px) rotate('+t.a+'rad)'
      }
      gravityFrame=requestAnimationFrame(fall)
    }
    fall(last);returnTimer=setTimeout(restoreType,5400)
  }else restoreType()
}
headline.onclick=dropType;
headline.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();dropType()}};
addEventListener('hashchange',restoreType);addEventListener('resize',restoreType);
reduceMotion.addEventListener('change',restoreType);

// Shortlist and archive navigation are independent of scheduling decisions.
function heart(t){
  return '<button class="heart" aria-label="Save '+esc(t.title)+'" data-task="'+t.id+'" aria-pressed="'+favorites.includes(t.id)+'" onclick="bookmark(this)"><i></i></button>'
}
function bookmark(el){
  const id=+el.dataset.task;
  favorites=favorites.includes(id)?favorites.filter(v=>v!==id):favorites.concat(id);
  storeFavorites();
  motion(el.firstChild,[{scale:'.88'},{scale:'1.3',rotate:'-12deg'},{scale:'1'}],{duration:500})
}
function syncHearts(){
  for(const h of document.querySelectorAll('.heart'))h.setAttribute('aria-pressed',favorites.includes(+h.dataset.task));
  if($('#saved'))$('#saved').textContent='Saved '+favorites.length
}
function openSaved(id){
  const t=d.history.find(t=>t.id===id);
  if(!t)return details(id);
  modal(esc(t.title),'<p>Sprint '+t.sprint+' · '+esc(t.owner)+' · '+t.kind+'</p>'+
    box(days(t.est)+' → '+days(t.actual),esc(t.reason||'Completed without a delay note.'))+
    button('See Sprint '+t.sprint,'past('+t.sprint+')'))
}
function archiveView(){
  return `<section class="archive">
    <div class="viewport" tabindex="0" role="group" aria-label="Past tasks. Drag, scroll or use arrow keys to browse."></div>
    <div class="summary">
      <div class="row modes"><button aria-pressed="true">Tunnel</button><button aria-pressed="false">Spiral</button></div>
      <div class="readout"></div>
      <div class="row browse"><button aria-label="Previous task">${icon('arrow')}</button><button aria-label="Next task">${icon('arrow')}</button><small>Drag or use the arrows</small></div>
    </div>
  </section>`
}
function buildArchive(){
  const el=$('.viewport'),all=[...d.history].reverse(),count=all.length;
  const at=n=>all[((n%count)+count)%count];
  let spiral=false,focus=0,shift=0;
  const tiles=Array.from({length:40},(_,j)=>{
    const b=document.createElement('button');b.className='tile';b.tabIndex=-1;
    b.onclick=()=>{focus=+b.dataset.pos;paint()};el.append(b);return b
  });
  function paint(){
    const w=el.clientWidth,h=el.clientHeight,k=min(w/595,h/330),head=at(focus);
    const pos=focus+shift;
    tiles.forEach((tile,i)=>{
      // Reuse the same physical cards as they advance through the helix or rings.
      const gap=((i-focus)%40+40)%40;
      const n=spiral?focus+(gap>20?gap-40:gap):focus+gap;
      const t=at(n);
      if(tile.dataset.pos!==String(n)){
        tile.dataset.pos=n;
        tile.innerHTML='<small>'+icon(t.kind,14)+' &nbsp;S'+t.sprint+' · '+t.kind+'</small><b>'+esc(t.title)+'</b><span>'+t.est+' → '+t.actual+' d</span>';
        tile.style.background=['#f2d197','#f9eee0','#f3a77d','#d6c2a5','#ede6da'][d.types.indexOf(t.kind)%5];
      }
      const a=spiral?(n-pos)*.85:n*TAU/8+Math.floor(n/8)*.27-pos*.26;
      const z=spiral?cos(a):((40-gap+shift)/40)**2;
      const radius=spiral?197*k:(31+213*z)*k;
      const x=sin(a)*radius,y=spiral?((n-pos)*16+cos(a)*21)*k:cos(a)*radius*.7;
      const scale=k*(spiral?.7+.34*z:.21+.75*z);
      tile.style.transform='translate(-50%,-50%) translate('+x+'px,'+y+'px) rotate('+(spiral?-sin(a)*.16:-a)+'rad) scale('+scale+')';
      tile.style.zIndex=String(Math.round((1+z)*100));tile.style.opacity=spiral?clamp(.72+z*.28,.25,1):.38+.62*z;
      tile.classList.toggle('selected',n===focus);
      tile.setAttribute('aria-pressed',String(n===focus))
    });
    if($('.readout').dataset.id===String(head.id))return;
    $('.readout').dataset.id=head.id;
    $('.readout').innerHTML=`<div class="mini">Sprint ${head.sprint} &nbsp; / &nbsp; ${head.kind}</div><h2>${esc(head.title)}</h2><p>${esc(head.owner)} · ${head.est} estimated → ${days(head.actual)}</p><p>${esc(head.reason||'No delay recorded')}</p><div class="row"><button class="link" onclick="openSaved(${head.id})">View actuals ${icon('up',15)}</button>${heart(head)}</div>`;
    motion($('.readout'),[{opacity:.25,translate:'0 8px'},{}])
  }
  function select(step){focus+=step;shift=0;paint()}
  let dragState=null,block=false;
  el.addEventListener('click',e=>{if(block){block=false;e.stopImmediatePropagation()}},true);
  el.onpointerdown=e=>{if(e.button!==0)return;block=false;dragState=[e.clientX,e.clientY,focus];el.focus({preventScroll:true})};
  el.onpointermove=e=>{
    if(!dragState)return;
    const [x,y,f]=dragState,delta=(x-e.clientX+(y-e.clientY)*.65);
    if(!block&&abs(delta)<6)return;
    el.setPointerCapture(e.pointerId);block=true;
    const pos=f+delta/47;focus=Math.round(pos);shift=pos-focus;paint()
  };
  el.onpointerup=el.onpointercancel=()=>{dragState=null;select(0)};
  el.onpointerleave=e=>{if(!el.hasPointerCapture(e.pointerId))dragState=null};
  let wheel=0,travel=0;
  el.onwheel=e=>{
    if(e.ctrlKey)return;
    if(!el.matches(':focus-within'))return;
    if(travel>=12){travel=0;el.blur();return}
    e.preventDefault();wheel+=e.deltaY||e.deltaX;
    if(abs(wheel)>42){select(Math.sign(wheel));wheel=0;travel++}
  };
  el.onkeydown=e=>{
    if(e.key==='Escape')el.blur();
    if(e.key==='Enter'&&e.target===el)openSaved(at(focus).id);
    if(e.key.startsWith('Arrow')){e.preventDefault();select(['ArrowUp','ArrowLeft'].includes(e.key)?-1:1)}
  };
  document.querySelectorAll('.browse button').forEach((b,i)=>b.onclick=()=>select(i?1:-1));
  document.querySelectorAll('.modes button').forEach((b,i)=>b.onclick=()=>{
    spiral=!!i;document.querySelectorAll('.modes button').forEach(a=>a.setAttribute('aria-pressed',a===b));paint()
  });
  paint();return paint
}
function scoreView(){
  return `<section id="scores" class="between">
    <div><div class="mini">Accuracy by sprint</div><div class="row" id="deck" tabindex="0" aria-label="Swipe or use arrow keys to change sprint"></div>
    <div class="row browse"><button aria-label="Earlier sprint">${icon('arrow')}</button><button aria-label="Later sprint">${icon('arrow')}</button><span id="compare"></span></div></div>
    <div class="lane" tabindex="0" aria-label="Sprint timeline. Scroll or use arrow keys"></div></section>`
}
function buildScores(){
  const data=d.stats,deck=$('#deck'),lane=$('.lane');
  const palette=['#f0ddba','#dfae8b','#ece5db','#f6cf89'];
  let index=data.length-1;
  const road=data.map((s,i)=>{
    const b=document.createElement('button');b.innerHTML='Sprint '+s.sprint+' <b>'+s.actual+' days</b>';lane.append(b);
    b.onclick=()=>select(i);return b
  });
  function select(n){
    const old=index;
    index=clamp(n,0,data.length-1);const s=data[index];
    $('#scores').style.background=palette[index%4];
    document.body.style.setProperty('--tint',palette[index%4]);
    deck.innerHTML=[index-1,index,index+1].map(i=>data[i]?'<button class="score" onclick="'+(i===index?'past('+s.sprint+')':'')+'"><span>SPRINT '+data[i].sprint+'</span><strong>'+data[i].calibrated+'%</strong></button>':'<div></div>').join('');
    [...deck.children].forEach((b,j)=>{
      if(j!==1)b.onclick=()=>select(index+j-1);
      else if(old!==index)motion(b,[{transform:'perspective(600px) rotateY('+(old<index?100:-100)+'deg)'},{transform:'none'}],{duration:580})
    });
    if(n!==index)motion(deck,[{translate:'0'},{translate:(n<0?24:-24)+'px'},{translate:'0'}]);
    $('#compare').textContent='Original accuracy '+s.raw+'%';
    $('#scores .browse button:first-child').onclick=()=>select(index-1);
    $('#scores .browse button:nth-child(2)').onclick=()=>select(index+1);
    road.forEach((b,i)=>{
      const offset=(index-i+road.length)%road.length;
      b.style.transform='translateY(calc('+(-offset*57)+'px + var(--rise,0px))) rotateX(var(--pitch,42deg))';
      b.style.opacity=offset>5?'0':'1';b.style.visibility=offset>5?'hidden':'visible';
      b.classList.toggle('active',offset===0);
    });
  }
  for(const el of [deck,lane])el.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();select(index+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1))}};
  let a=null,stop=false;
  for(const el of [deck,lane]){
    el.onpointerdown=e=>{a=[e.clientX,e.clientY];stop=false};
    el.onpointermove=e=>{
      if(!a)return;
      const dx=el===deck?e.clientX-a[0]:a[1]-e.clientY;
      if(abs(dx)>6){stop=true;el.setPointerCapture(e.pointerId);deck.style.translate=clamp(dx*.4,-85,85)+'px'}
    };
    el.onpointerup=e=>{if(!a)return;const dx=el===deck?e.clientX-a[0]:a[1]-e.clientY;a=null;deck.style.translate='';if(abs(dx)>26)select(index-Math.sign(dx))};
    el.onpointercancel=()=>{a=null;deck.style.translate=''};
    el.addEventListener('click',e=>{if(stop){stop=false;e.stopImmediatePropagation()}},true)
  }
  let last=0;
  lane.onwheel=e=>{
    if(e.ctrlKey||!e.deltaY)return;
    const i=index-Math.sign(e.deltaY);
    if(i<0||i>=data.length)return;
    e.preventDefault();if(performance.now()-last>290){select(i);last=performance.now()}
  };
  select(index);bendHistory()
}

// Split the capacity dial into individual, comparable layers.
function inspectForecast(){
  const layers=[['Estimated',d.raw],['Forecast',d.load],['Capacity',d.capacity],['Completed',num(d.tasks.reduce((s,t)=>s+(t.actual||0),0))]];
  const peak=max(...layers.map(v=>v[1]));
  const colors=['#fff9ed','#fbd18d','#e8885e','#b49c80'];
  const rings=layers.map(([name,v],i)=>`<div style="--i:${i};--ring:${colors[i]}"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="none" stroke="#72675c" stroke-width="10"/><circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" stroke-width="10" pathLength="1" stroke-dasharray="${v/peak} 1" transform="rotate(-90 50 50)"/></svg><b>${v} d</b></div>`).join('');
  modal('Forecast layers','<div id="rings">'+rings+'</div><label>Separate layers<input id="separate" type="range" value="100" min="0" max="100"></label><div>'+layers.map(([name,v],i)=>pair('<i class="swatch" style="background:'+colors[i]+'"></i> '+name,'',days(v))).join('')+'</div><p>Each arc uses the largest total as its scale. The forecast includes actual time for closed tasks.</p>');
  const el=$('#rings'),range=$('#separate');
  const set=v=>{range.value=clamp(v,0,100);el.style.setProperty('--space',range.value/100)};
  range.oninput=()=>set(+range.value);
  function slide(e){const r=el.getBoundingClientRect();set((e.clientX-r.left)*100/r.width)}
  el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);slide(e)};
  el.onpointermove=e=>{if(el.hasPointerCapture(e.pointerId))slide(e)};
  requestAnimationFrame(()=>requestAnimationFrame(()=>set(100)))
}
function rollDigits(amount,was,now){
  const digits=String(now),before=String(was).padStart(digits.length,'0'),width=digits.length>3?17:23;
  const parent=amount.parentElement;
  const wrap=document.createElementNS(amount.namespaceURI,'g');
  wrap.setAttribute('aria-hidden','true');parent.append(wrap);amount.style.visibility='hidden';
  const direction=now>was?1:-1;
  let last;
  for(let i=0;i<=digits.length;i++){
    const from=Number(before[i+before.length-digits.length]),to=Number(digits[i]);
    const count=i===digits.length?0:((to-from)*direction+10)%10;
    const x=122+(i-digits.length/2)*width;
    const box=document.createElementNS(amount.namespaceURI,'svg');
    box.setAttribute('x',x-19);box.setAttribute('y',68);box.setAttribute('width',38);box.setAttribute('height',41);
    box.style.overflow='hidden';wrap.append(box);
    const list=document.createElementNS(amount.namespaceURI,'g');box.append(list);
    for(let j=0;j<=count;j++){
      const cell=amount.cloneNode(false);cell.style.visibility='visible';cell.style.fill='var(--ink)';
      cell.setAttribute('x',19);cell.setAttribute('y',36+j*42*direction);
      cell.textContent=i===digits.length?'%':(from+direction*j+10)%10;list.append(cell)
    }
    last=motion(list,[{translate:'0 0'},{translate:'0 '+(-count*42*direction)+'px'}],{duration:415+i*55,fill:'forwards'})
  }
  const done=()=>{wrap.remove();amount.style.visibility=''};
  if(last)last.onfinish=done;else done()
}
function lens(){
  const graph=$('.graph');
  if(!graph)return;
  const overlay=document.createElement('div');overlay.className='blueprint';
  const clone=graph.querySelector('svg').cloneNode(true);
  clone.removeAttribute('role');clone.querySelector('defs').remove();
  clone.querySelector('[fill^="url"]').remove();overlay.setAttribute('aria-hidden','true');
  const label=document.createElement('b');overlay.append(clone,label);graph.append(overlay);
  function reveal(e){
    const r=graph.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
    overlay.style.setProperty('--lens',x+'px '+y+'px');
    const pts=d.stats.slice(-6),idx=clamp(Math.round((x/r.width*406-44)*(pts.length-1)/337),0,pts.length-1);
    const s=pts[idx];label.textContent='S'+s.sprint+' · '+s.raw+' → '+s.calibrated+'%';
    label.style.left=clamp(x-61,0,r.width-120)+'px';label.style.top=clamp(y>r.height/2?y-44:y+12,0,r.height-24)+'px'
  }
  graph.onpointermove=graph.onpointerdown=reveal;
}
let reflow;
addEventListener('resize',()=>{if($('.viewport'))reflow?.()});
function wireViews(view,oldPage){
  reflow=null;
  listScroll=scrollY;
  if(view==='memory')reflow=buildArchive();
  if(view==='history')buildScores();
  lens();
  if(view!==oldPage)document.querySelectorAll('main .cards>.card,main .archive,main #scores').forEach((el,i)=>{
    motion(el,[{clipPath:'inset(0 100% 0 0 round 16px)'},{clipPath:'inset(0 0% 0 0 round 16px)'}],{duration:380,delay:i*42,fill:'backwards'});
    if(reduceMotion.matches)return;
    const shimmer=document.createElement('div');shimmer.className='handoff';
    el.after(shimmer);
    Object.assign(shimmer.style,{left:el.offsetLeft+'px',top:el.offsetTop+'px',width:el.offsetWidth+'px',height:el.offsetHeight+'px'});
    motion(shimmer,[{clipPath:'inset(0 0 0 0)'},{clipPath:'inset(0 0 0 100%)'}],{duration:380,delay:i*42,fill:'both'}).onfinish=()=>shimmer.remove()
  });
  const add=$('.actions .primary');if(add)magnet(add)
}
function magnet(btn){
  const label=document.createElement('span');label.className='magnet';
  label.append(...btn.childNodes);btn.append(label);
  btn.onpointermove=e=>{
    if(e.pointerType!=='mouse'||reduceMotion.matches)return;
    const r=btn.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2),y=(e.clientY-r.top-r.height/2);
    btn.style.translate=x*.08+'px '+y*.1+'px';label.style.translate=x*.095+'px '+y*.11+'px'
  };
  btn.onpointerleave=()=>btn.style.translate=label.style.translate=''
}
document.querySelectorAll('.go,.launch').forEach(magnet);
document.addEventListener('click',async e=>{
  const link=e.target.closest('a[download]');
  if(!link||link.protocol==='blob:'||e.ctrlKey||e.metaKey)return;
  e.preventDefault();if(link.ariaBusy==='true')return;
  link.ariaBusy='true';
  try{
    const res=await fetch(link.href);if(!res.ok)throw Error();
    const size=+res.headers.get('Content-Length'),reader=res.body.getReader(),pieces=[];
    let received=0;
    while(true){
      const {done,value}=await reader.read();if(done)break;
      received+=value.length;pieces.push(value);
      link.style.setProperty('--done',(size?100*received/size:50)+'%')
    }
    const blob=URL.createObjectURL(new Blob(pieces,{type:res.headers.get('content-type')||'application/octet-stream'}));
    const a=document.createElement('a');a.href=blob;a.download=link.download||'Calibra.zip';a.click();
    setTimeout(()=>URL.revokeObjectURL(blob),30000);
    link.style.setProperty('--done','100%')
  }catch{location.assign(link.href)}
  finally{setTimeout(()=>{link.ariaBusy='false';link.style.removeProperty('--done')},540)}
})

function interactions(){
  const links=[
    ['home','Drop the headline','Tap PLAN WITH and toss a letter. Drag the particle knot, then scroll through SPRINT.'],
    ['plan','Inspect the forecast','Open See layers to pull the dial apart. Move over the accuracy chart to compare forecasts.'],
    ['plan','Organize tasks','Save tasks with the hearts. In Saved, drag the handles to reorder, swipe left to remove or hold to clear.'],
    ['memory','Browse past tasks','Drag the tunnel, switch to Spiral and select a task for its actual time.'],
    ['history','Compare sprints','Swipe the score cards or scroll over the timeline. The center card opens a sprint.']
  ];
  modal('Interaction guide','<p>Drag Cali or the chat header to move it. Use Home while either is focused to reset both positions.</p><div>'+links.map(([route,title,sub])=>'<a class="item between" href="#'+route+'" onclick="dialog.close()"><div><b>'+title+'</b><small>'+sub+'</small></div>'+icon('up')+'</a>').join('')+'</div>')
}

// Resolve questions about the controls locally. Forecasts still come from /api/help.
function controlHelp(text){
  const q=text.toLowerCase();
  if(/\b(spiral|tunnel|helix|gallery|archive)\b/.test(q))
    return {route:'memory',answer:'Switch between Tunnel and Spiral above the team patterns. Drag sideways or use the arrows to browse completed tasks. Select a card and open View actuals to see what happened.'};
  if(/\b(hearts?|saved|bookmarks?|shortlist|reorder|favorites?)\b/.test(q))
    return {route:'plan',answer:'Tap the heart on a task, then open Saved above the task list. Drag a handle to reorder, swipe left to remove a bookmark, or hold to clear your list. Your sprint stays unchanged.'};
  if(/\b(letters?|headline|gravity|particles?|sculpture|knot|portal)\b/.test(q))
    return {route:'home',answer:'Tap PLAN WITH to let the letters fall, then toss one. Drag the glowing knot or use its arrows to change the shape. Scroll past it to travel through SPRINT. The effects respect reduced motion.'};
  if(/\b(layers?|rings?|exploded)\b/.test(q))
    return {route:'plan',answer:'Use See layers at the top of Sprint capacity. Drag horizontally across the rings to separate the original estimate, forecast, capacity and logged work.'};
  if(/\b(chatbot|bot|cali|chat|assistant)\b/.test(q)&&/\b(drag|position|reset|move|dock)\b/.test(q))
    return {answer:'Drag me by my helmet or move this panel by its header. I’ll remember both positions on this device. Use the reset arrow in the header to put us back in the corner.'};
  if(/\b(animations?|gestures?|interactions?|effects?)\b/.test(q))
    return {answer:'Try the headline on the home page, the forecast rings in your plan and the spiral in Memory. Open the interaction guide for all the controls.',guide:true};
  if(/\b(swipe|timeline|carousel|roadmap)\b/.test(q))
    return {route:'history',answer:'Swipe across the sprint scores, scroll over the timeline or use the arrow buttons. The center score opens the sprint’s task history.'};
  return null
}

// A single active timeline follows the user's scroll, even during rapid route changes.
let roadTick=0,cardSettle;
function bendHistory(){
  roadTick=0;
  const road=$('.lane');
  if(!road)return;
  const top=road.getBoundingClientRect().top;
  const progress=clamp((innerHeight-top)/max(1,road.offsetHeight),0,1);
  road.style.setProperty('--pitch',(reduceMotion.matches?36:62-progress*28)+'deg');
  road.style.setProperty('--rise',(reduceMotion.matches?0:(1-progress)*40)+'px')
}
addEventListener('scroll',()=>{
  if($('.lane')&&!roadTick)roadTick=requestAnimationFrame(bendHistory);
  if(reduceMotion.matches||!$('.taskline'))return;
  const speed=clamp((scrollY-listScroll)*.09,-8,8);
  listScroll=scrollY;
  clearTimeout(cardSettle);
  const rows=[...document.querySelectorAll('.taskline')].filter(n=>{
    const r=n.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight
  });
  for(const [i,n] of rows.entries()){
    const stretch=speed*(1-i/Math.max(1,rows.length)*.7);
    n.style.setProperty('--flex',stretch+'px');
    n.style.setProperty('--bend',stretch*.07+'deg')
  }
  cardSettle=setTimeout(()=>{
    for(const el of document.querySelectorAll('.taskline[style]')){
      el.style.removeProperty('--flex');el.style.removeProperty('--bend')
    }
  },95)
},{passive:true});
let listScroll=0;
addEventListener('resize',bendHistory);
reduceMotion.addEventListener('change',bendHistory);
