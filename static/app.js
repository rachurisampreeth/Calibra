const $ = s => document.querySelector(s);
const dialog = $('#dialog');
let d, memory = true, next = false, filter = '', timer;
const paths = {
  sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
  moon:'M21 14A9.4 9.4 0 0 1 10 3a9.25 9.25 0 1 0 11 11Z',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
  plan:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  memory:'M12 4C10 0 5 2 5 6 1 7 1 12 4 14 2 18 6 22 9 21Q12 21 12 18V4C14 0 19 2 19 6 23 7 23 12 20 14 22 18 18 22 15 21Q12 21 12 18M5 6Q5 9 8 9M19 6Q19 9 16 9M4 14Q8 13 8 17M20 14Q16 13 16 17',
  history:'M3 4v6h6M3 10a9 9 0 1 1 2 8M12 7v5l4 2',
  down:'m6 9 6 6 6-6',right:'m9 6 6 6-6 6',arrow:'M4 12h16m-6-6 6 6-6 6',up:'M5 18 18 5M6 5h12v12',
  plus:'M12 5v14M5 12h14',x:'m6 6 12 12M18 6 6 18',
  edit:'m15 5 4 4M4 20l4-1L21 6l-4-4L4 15z',info:'M12 11v5m0-9v.4M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
  risk:'M10.3 4a2 2 0 0 1 3.4 0l8 14a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3zM12 9v4m0 4v.1',
  check:'m5 12 5 5L20 6',filter:'M3 7h6m4 0h8M3 17h11m4 0h3M9 4v6h4V4zM14 14h4v6h-4z',
  Frontend:'M3 4h18v16H3zM3 9h18M9 9v11',
  Backend:'m8 7-5 5 5 5m8-10 5 5-5 5M14 4l-4 16',
  Integration:'M9 15l6-6M7 12l-2 2a4 4 0 0 0 5.7 5.7L13 17M17 12l2-2A4 4 0 0 0 13.3 4.3L11 7',
  QA:'M12 2 3 6v5q0 7 9 11 9-4 9-11V6zM8 12l3 3 5-6',
  DevOps:'M7 19a5 5 0 0 1-1-10 7 7 0 0 1 13 2 4 4 0 0 1-1 8z',
  High:'M5 19v-5m6 5V9m6 10V4',Medium:'M5 19v-5m6 5V9',Low:'M5 19v-5',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6',
  settings:'M3 6h18M3 12h18M3 18h18'
};
function icon(name,size=17){
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${['High','Low','Medium'].includes(name)?3.5:1.8}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`
}
const esc = v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const num = n=>Number(n.toFixed(2));
const days = n=>num(n)+' '+(num(n)===1?'day':'days');
const button = (text,action,style='')=>`<button class="btn ${style}" onclick="${action}">${text}</button>`;
const options = (values,selected)=>values.map(v=>`<option ${v===selected?'selected':''}>${esc(v)}</option>`).join('');
const box = (title,body)=>`<div class="note"><h3>${title}</h3><p>${body}</p></div>`;
const pair = (name,sub,val)=>`<div class="item between"><div><b>${name}</b><small>${sub}</small></div><strong style="flex:none">${val}</strong></div>`;
function modal(title,html){

  const origin=dialog.open?null:document.activeElement?.getBoundingClientRect();
  dialog.innerHTML=`<div class="stack"><div class="between"><h2 id="dialogTitle">${title}</h2><button aria-label="Close" class="iconbtn" onclick="dialog.close()">${icon('x',20)}</button></div>${html}<div role="alert" class="error"></div></div>`;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
  if(origin)revealDialog(origin);else motion($('#dialog>.stack'),[{opacity:.3},{opacity:1}]);
}
dialog.addEventListener('click',e=>{if(e.target===dialog){
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
}});
function notify(text,success=false){
  const pile=$('#toast'),entry=document.createElement('button');
  entry.className='notice';entry.textContent=text;
  if(success)entry.insertAdjacentHTML('afterbegin','<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10" pathLength="1"/><path d="m7 12 4 4 6-8" pathLength="1"/></svg>');
  pile.prepend(entry);pile.hidden=false;
  while(pile.childElementCount>4)pile.lastChild.remove();
  entry.onclick=()=>{pile.classList.toggle('unfold');schedule()};
  function schedule(){
    clearTimeout(timer);timer=setTimeout(()=>{pile.hidden=true;pile.replaceChildren();pile.classList.remove('unfold')},4800)
  }
  pile.onmouseenter=()=>clearTimeout(timer);pile.onmouseleave=schedule;schedule();
  motion(entry,[{opacity:0,translate:'0 12px',scale:'.92'},{scale:'1.04'},{}],{duration:410});
}
async function request(path,data){
  const r=await fetch('/api/'+path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(path==='help'?{...data,memory}:{...data,memory,revision:d.revision})}:{cache:'no-store'});
  const result=await r.json();
  if(!r.ok)throw Error(Array.isArray(result.detail)?'Check your entries and try again.':result.detail);
  return result;
}
async function refresh(){
  const result=await request('plan?memory='+memory);
  if(result.memory===memory){
    const previous=d,focusSwitch=document.activeElement?.matches('.switch');
    d=result;render();animateForecast(previous);
    if(focusSwitch)$('.switch')?.focus({preventScroll:true});
  }
}
async function change(action,data={},msg='Plan updated'){
  try{
    const wasOver=d.load>d.capacity;
    const moved=action==="move"?d.tasks.filter(t=>d.moves.includes(t.id)):[];
    await request('change/'+action,data);
    if(['finish','reset','add','move'].includes(action)){next=false;filter=''}
    if(action==='reset')memory=true;
    dialog.close();await refresh();
    moved.forEach(t=>notify(t.title+' · '+days(t.load),true));notify(msg,true);
    if(wasOver&&d.load<=d.capacity&&['move','defer'].includes(action))celebrate();
  }catch(e){if(dialog.open)$('.error').textContent=e.message;else notify(e.message)}
}
async function toggle(){
  memory=!memory;
  try{await refresh()}catch(e){memory=d.memory;notify(e.message)}
}
const pages={plan:'Sprint plan',memory:'Memory',history:'History'};
function render(){
  const home=!Object.hasOwn(pages,location.hash.slice(1));
  document.body.classList.toggle('intro',home);
  $('#start').hidden=!home;
  $('#workbar').hidden=$('#main').hidden=home;
  if(home){$('#main').replaceChildren();showHome();return}
  const oldTab=$('nav a.active')?.getBoundingClientRect();
  const oldPage=$('nav a.active')?.hash.slice(1);
  const view=Object.keys(pages).find(k=>location.hash==='#'+k)||'plan';
  $('nav').innerHTML=Object.entries(pages).map(([k,v])=>`<a href="#${k}" class="${k===view?'active':''}">${icon(k)}${v}</a>`).join('');
  $('#menu').innerHTML='Demo options '+icon('down',15);
  // Start each route with a fresh focus scope after a modal closes.
  if(oldPage!==view){
    const main=$('#main');
    main.replaceWith(main.cloneNode(false));
  }
  const page=view==='plan'?planner():view==='memory'?memories():historyPage();
  $('#main').innerHTML=page+`<div class="between footer"><small>${icon('memory',15)} &nbsp;Local memory · SQLite &nbsp; / &nbsp; Demo workspace</small><a class="link" href="/source.zip" download>${icon('download',15)} &nbsp;Download source</a></div>`;
  revealPage(oldTab,oldPage,view);bindPlanner();wireViews(view,oldPage);
}
window.addEventListener('hashchange',()=>{dialog.close();if(d)render();if(location.hash!=='#how')scrollTo(0,0)});
function gauge(percent){
  const angle=i=>(-180+180*i/160)*Math.PI/180;
  const xy=(i,r)=>[122+r*Math.cos(angle(i)),121+r*Math.sin(angle(i))].join(',');
  const limit=Math.min(160,percent);
  let bars='';
  for(let i=0;i<64;i++){
    const v=i*2.5+1.25;
    const color=v>limit?'var(--track)':v<100?'var(--gauge)':v<120?'#e2ab45':'#ea7156';
    bars+=`<path d="M${xy(v,88)} L${xy(v,108)}" stroke="${color}" stroke-width="3.3" stroke-linecap="round"/>`
  }
  return `<svg class="gauge" viewBox="0 0 244 150" role="img" aria-label="${percent}% of capacity used">${bars}
    <path d="M${xy(100,83)} L${xy(100,114)}" stroke="#2e2c28" stroke-width="2" stroke-linecap="round"/>
    <circle cx="${xy(limit,98).split(',')[0]}" cy="${xy(limit,98).split(',')[1]}" r="6.3" fill="#282622" stroke="#fff" stroke-width="3"/>
    <g text-anchor="middle"><text x="122" y="104" font-size="${percent>999?29:41}" fill="#161513" font-weight="680" letter-spacing="-2">${percent}%</text><text x="122" y="127" font-size="13" fill="#706e6a">Capacity used</text></g>
    <g font-size="10" fill="#7d7b77"><text x="12" y="140">0</text><text x="210" y="140">160%</text></g></svg>`
}
function capacity(){
  const diff=num(d.load-d.capacity),over=diff>0;
  const pct=Math.round(d.load/d.capacity*100);
  const moves=d.moves.length;
  const completed=d.tasks.some(t=>t.actual);
  const summary=over?`You need <b>${days(diff)}</b> more than the team has available.`:
    diff===0?'This sprint uses all available capacity.':`You have <b>${days(-diff)}</b> of capacity left.`;
  const text=over?(pct>100?pct-100+'% over capacity':'Over capacity'):'Within capacity';
  return `<section class="card panel capacity"><div class="between"><h2>Sprint capacity</h2><button class="link inspect" onclick="inspectForecast()">See layers ${icon("up",14)}</button>${button(icon('edit',14)+' Edit capacity','editCapacity()','subtle')}</div>
    <div class="dialrow">${gauge(pct)}<div>
    <div class="status ${over?'red':'green'}">${icon(over?'risk':'check',21)}${text}</div>
    <p>${summary} ${memory?'': 'Using original estimates.'}</p>
    ${moves?button('Review '+moves+' suggested move'+(moves>1?'s':'')+' '+icon('arrow',15),'review()','dark'):button('View breakdown '+icon('arrow',15),'breakdown()','dark')}</div></div>
    <div class="metrics">${[['Team capacity',d.capacity],['Original plan',d.raw],[completed?'Updated forecast':memory?'Calibrated plan':'Memory off',d.load]].map(([name,v],i)=>`<div><div class="metric">${name}</div><b class="${i===2&&over?'red':''}">${v} <span>days</span></b></div>`).join('')}</div></section>`
}
function chart(){
  const stats=d.stats.slice(-6),last=stats.at(-1);
  const gain=num(last.calibrated-stats[0].calibrated);
  const x=i=>44+i*337/(stats.length-1);
  const min=Math.min(40,Math.floor(Math.min(...stats.flatMap(s=>[s.raw,s.calibrated]))/20)*20);
  const y=n=>13+104*(100-n)/(100-min);
  const path=k=>stats.map((s,i)=>(i?'L':'M')+x(i)+' '+y(s[k])).join(' ');
  const labels=Array.from({length:1+(100-min)/20},(_,i)=>100-i*20);
  return `<section class="card panel trend"><div class="between"><h2>Estimation accuracy</h2><button class="iconbtn" aria-label="How accuracy works" onclick="explainAccuracy()">${icon('info')}</button></div>
    <div class="row charthead"><span class="big">${last.calibrated}%</span><span class="pill green">${gain>=0?icon('up',13):'−'} ${Math.abs(gain)} pts</span><small>since Sprint ${stats[0].sprint}</small></div>
    <div class="graph"><svg viewBox="0 0 406 149" preserveAspectRatio="none" role="img" aria-label="Past sprint accuracy ${stats.map(t=>t.calibrated+'%').join(', ')}">
    <defs><linearGradient id="area" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#716f6b" stop-opacity=".17"/><stop offset="1" stop-color="#716f6b" stop-opacity=".005"/></linearGradient></defs>
    ${labels.map(n=>`<text x="0" y="${y(n)+4}" fill="#7e7c78" font-size="11">${n}%</text><path stroke="#e9e7e3" stroke-dasharray="4 3" d="M44 ${y(n)}H383"/>`).join('')}
    <path d="${path('calibrated')}L381 117H44Z" fill="url(#area)"/>
    <path d="${path('raw')}" stroke="#a2a09c" stroke-width="2" stroke-dasharray="5 5" fill="none"/>
    <path d="${path('calibrated')}" stroke="#a65a21" stroke-width="2.7" stroke-linejoin="round" fill="none"/>
    ${stats.map((s,i)=>`<g><title>Sprint ${s.sprint} · Calibrated ${s.calibrated}% · Original ${s.raw}%</title><circle cx="${x(i)}" cy="${y(s.raw)}" r="3.5" fill="#a7a5a1" stroke="white"/><circle cx="${x(i)}" cy="${y(s.calibrated)}" r="4.3" stroke="#a65a21" stroke-width="2.5" fill="white"/><text x="${x(i)}" y="140" font-size="11" text-anchor="middle" fill="#6f6d69">Sprint ${s.sprint}</text></g>`).join('')}
    </svg></div><div class="legend"><span>Calibrated</span><span>Original estimate</span></div></section>`
}
function avatar(owner){
  return `<span class="avatar a${Object.keys(d.people).indexOf(owner)}">${owner.split(' ').map(a=>a[0]).join('')}</span>`
}
function taskIcon(t){return `<span class="kind k${d.types.indexOf(t.kind)}">${icon(t.kind,18)}</span>`}
function taskRow(t){
  return `<div class="taskline"><button class="grid task" onclick="details(${t.id})">
    <div class="row">${taskIcon(t)}<div><strong>${esc(t.title)}</strong><small>${t.kind}</small></div></div>
    <div class="person">${avatar(t.owner)}${t.owner.split(' ')[0]}</div>
    <div>${days(t.est)}</div>
    <div class="forecast">${next?'—':days(t.load)}${t.actual?'<span class="pill">Closed</span>':t.factor&&t.factor!==1?`<span class="pill green">${num(t.factor)}×</span>`:''}</div>
    <span class="priority ${t.priority}">${icon(t.priority,16)}${t.priority}</span>
    <span class="muted">${icon('right',16)}</span></button>${heart(t)}</div>`
}
function planner(){
  const list=(next?d.future:d.tasks).filter(t=>!filter||filter===t.owner);
  return `<div class="between hero"><div><div class="title"><h1>Sprint ${d.sprint}</h1><span class="tag"><i class="dot"></i> Planning</span></div>
    <p>Product engineering &nbsp;·&nbsp; 5 members &nbsp;·&nbsp; ${d.tasks.length} tasks</p></div>
    <div class="actions"><button class="team" onclick="breakdown()" aria-label="View team workload" title="View team workload">${Object.keys(d.people).map((name,i)=>'<span style="--i:'+i+'">'+avatar(name)+'</span>').join('')}</button><button class="switch ${memory?'on':''}" role="switch" aria-checked="${memory}" onclick="toggle()">${icon('memory',19)} Memory ${memory?'on':'off'}<i></i></button>
    ${button(icon('plus',18)+' Add task','addTask()','primary')}</div></div>
    <div class="cards">${capacity()}${chart()}</div>
    <section class="card"><div class="between section"><div class="filters">
    ${['Sprint tasks','Next sprint'].map((label,i)=>`<button class="tab ${next===!!i?'selected':''}" onclick="next=${!!i};filter='';render()">${label} <span>${i?d.future.length:d.tasks.length}</span></button>`).join('')}</div>
    <div class="row tasktools"><button class="btn compact" onclick="shortlist()" id="saved">Saved ${favorites.length}</button><div class="row searchbox"><input hidden type="search" placeholder="Search tasks" id="query" aria-label="Search tasks" oninput="matchTasks()" onkeydown="if(event.key==='Escape')searchTasks()"><button id="search" class="iconbtn" aria-label="Toggle task search" onclick="searchTasks()">${icon('search',18)}</button></div>${button(icon('filter',15)+' '+(filter||'Filter'),'filterTasks()','compact')}</div></div>
    <div class="grid columns"><span>Task</span><span>Assignee</span><span>Estimate</span><span>${next?'Forecast':memory?'Calibrated':'Forecast'}</span><span>Priority</span><span></span></div>
    ${list.map(taskRow).join('')||'<p class="empty">'+(filter?'No tasks for this person.':next?'Tasks moved out of this sprint will appear here.':'Add a task to start planning.')+'</p>'}
    <p hidden class="empty" id="noMatches">No matching tasks. Try a different name or task type.</p><div class="between foot"><small>${next?'Select a task to restore it.':'Select a task to see evidence or log actual time.'}</small>${next?'':button('Finish sprint','finish()','compact')}</div></section>`
}
function explainAccuracy(){
  modal('Estimation accuracy',`<p>For each past sprint, Calibra predicts task effort using only earlier sprints. Sprint 1 has no prior history, so both forecasts start together.</p>
  ${box('How to read the chart','Accuracy is 100% minus the sum of absolute task errors divided by total actual effort, expressed as a percentage and floored at zero. The memory switch changes the current plan only.')}
  <div>${d.stats.map(s=>pair('Sprint '+s.sprint,'Original '+s.raw+'%',s.calibrated+'% calibrated')).join('')}</div>`)
}
function breakdown(){
  modal('Team workload',`<p>Forecast for Sprint ${d.sprint} in person-days. Completed tasks use logged time.</p><div>${Object.keys(d.people).map(o=>{
    const tasks=d.tasks.filter(t=>t.owner===o);
    return pair(o,tasks.length+' tasks',days(tasks.reduce((v,t)=>v+t.load,0)))
  }).join('')}</div>${pair('Total','Capacity of '+days(d.capacity),days(d.load))}`)
}
function review(){
  const tasks=d.tasks.filter(t=>d.moves.includes(t.id));
  const freed=num(tasks.reduce((v,t)=>v+t.load,0)),after=num(d.load-freed);
  modal('Review suggested moves',`<p>Move these tasks to Sprint ${d.sprint+1}. Calibra considers low-priority work first and keeps completed tasks in place.</p>
    <div>${tasks.map(t=>pair(esc(t.title),t.owner+' · '+t.priority+' priority',days(t.load))).join('')}</div>
    ${box(days(d.load)+' &rarr; '+days(after),after>d.capacity?'Completed work still exceeds capacity by '+days(after-d.capacity)+'.':days(d.capacity-after)+' of capacity left. You can restore tasks from Next sprint.')}
    ${button('Move '+tasks.length+' to Sprint '+(d.sprint+1),"change('move',{},'Tasks moved to the next sprint')",'primary')}`)
}
function form(title,body,label,action,id){
  modal(title,`<form class="stack">${body}<button type="submit" class="btn primary">${label}</button></form>`);
  $('dialog form').onsubmit=e=>{
    e.preventDefault();
    const data=Object.fromEntries(new FormData(e.target));
    if(data.days)data.days=Number(data.days);
    if(id)data.id=id;
    change(action,data,action==='close'?'Actual saved to local memory':action==='add'?'Task added':'Capacity updated')
  };
}
const inputDays=(label,initial='')=>`<label>${label}<input name="days" type="number" min=".01" max="10000" step=".01" required placeholder="2" value="${initial}"></label>`;
function editCapacity(){
  form('Edit capacity',`<p>Enter the combined time the team can devote to this sprint, after meetings and leave.</p>${inputDays('Available person-days',d.capacity)}`,'Save capacity','capacity')
}
function addTask(){
  form('Add task',`<label>Task name<input name="title" maxlength="85" placeholder="e.g. Saved cards panel" required></label>
    <div class="split"><label>Assignee<select name="owner">${options(Object.keys(d.people))}</select></label><label>Task type<select name="kind">${options(d.types)}</select></label></div>
    <div class="split">${inputDays('Estimate in days')}<label>Priority<select name="priority">${options(['Low','Medium','High'],'Medium')}</select></label></div>
    <div class="note" id="live"></div>`,'Add to Sprint '+d.sprint,'add');
  const f=$('dialog form');
  f.oninput=()=>{
    const p=d.profiles.find(p=>p.owner===f.owner.value&&p.kind===f.kind.value);
    $('#live').textContent=!memory?'Memory off. The original estimate will be used.':!p?'No matching tasks yet. Using your estimate.':
      `${p.count} past tasks · ${num(p.factor)}× your estimate`+(f.days.valueAsNumber>0?' = '+days(p.factor*f.days.valueAsNumber):'')
  };
  f.oninput();f.elements.title.focus()
}
function logTime(id){
  const t=d.tasks.find(t=>t.id===id);
  form('Log actual time',`<p>${esc(t.title)} · Estimated at ${days(t.est)}</p>${inputDays('Actual days')}<label>Reason for delay or notes<textarea rows="3" maxlength="200" name="reason" placeholder="e.g. Payment sandbox outage"></textarea></label><small>A reason is required if the task ran late. Closing a task saves it to local memory. New ratios apply from the next sprint.</small>`,'Close task','close',id)
}
function details(id){
  const t=[...d.tasks,...d.future].find(t=>t.id===id);
  const profile=d.profiles.find(p=>p.kind===t.kind&&p.owner===t.owner);
  const evidence=d.history.filter(h=>h.owner===t.owner&&h.kind===t.kind);
  const info=`<div class="row">${avatar(t.owner)} ${t.owner} · ${t.kind} · ${t.priority} priority</div>`;
  if(t.sprint>d.sprint)return modal(esc(t.title),info+box('Next sprint','Original estimate of '+days(t.est)+'. Calibra will recalculate the forecast at the start of the sprint.')+button('Restore to Sprint '+d.sprint,`change('restore',{id:${id}},'Task restored')`,'primary'));
  const blocker=profile?.reasons[0];
  const lesson=memory&&blocker&&blocker[1]>1?box('Recurring delay · '+blocker[1]+' tasks',esc(blocker[0])+'. '+(t.kind==='Integration'?'Verify sandbox access before committing to a delivery date.':t.kind==='Frontend'?'Confirm design sign-off and mobile layouts before starting.':t.kind==='QA'?'Prepare test fixtures and device access before the sprint.':'Assign someone to resolve this before the sprint.')):'';
  const fact=memory&&profile?`${t.owner.split(' ')[0]}’s ${profile.count} past ${t.kind.toLowerCase()} tasks took ${days(evidence.reduce((n,h)=>n+h.actual,0))} against ${days(evidence.reduce((n,h)=>n+h.est,0))} planned. `:memory?'No matching history yet. Using the original estimate.':'Memory is off. Using the original estimate.';
  modal(esc(t.title),info+
    (t.actual?box('Completed in '+days(t.actual),esc(t.reason)):'')+
    box(days(t.est)+(t.factor?' × '+num(t.factor)+(num(t.est*num(t.factor))===t.adjusted?' = ':' ≈ ')+days(t.adjusted):' estimated'),fact)+
    lesson+(memory&&profile?`<div><h3>Matching tasks</h3><div class="list">${evidence.slice().reverse().map(h=>pair(esc(h.title),'Sprint '+h.sprint+' · '+esc(h.reason),h.est+' &rarr; '+h.actual+' d')).join('')}</div></div>`:'')+
    (memory&&d.services.hindsight?button('Recall from Hindsight',`agent('recall',${id},this)`):'')+
    (memory&&d.services.groq?button('Explain with Groq',`agent('explain',${id},this)`):'')+
    '<div id="result" hidden></div>'+
    (t.actual?'':`<div class="split">${button('Move to next sprint',`change('defer',{id:${id}},'Moved to next sprint')`)}${button('Log actual time',`logTime(${id})`,'primary')}</div>`))
}
function finish(){
  const left=d.tasks.filter(t=>!t.actual);
  if(left.length||!d.tasks.length)return modal('Finish Sprint '+d.sprint,`<p>Close all tasks before finishing. You can move unfinished work to the next sprint. At least one closed task is needed.</p><div class="list">${left.map(t=>`<button class="item between" onclick="details(${t.id})">${esc(t.title)} ${icon('right')}</button>`).join('')}</div>`);
  modal('Finish Sprint '+d.sprint,box('Update local memory','Add '+d.tasks.length+' completed tasks to the historical ratios. The next sprint starts with '+d.future.length+' tasks. This closes the sprint permanently.')+button('Start Sprint '+(d.sprint+1),"change('finish',{},'Sprint closed. Forecasts updated.')",'primary'))
}
function filterTasks(){
  modal('Filter by assignee',`<div>${['',...Object.keys(d.people)].map(o=>`<button class="item between" onclick="filter='${o}';dialog.close();render()">${o||'All members'}${filter===o?icon('check'):''}</button>`).join('')}</div>`)
}
function settings(){
  modal('Demo options',box('Local demo · SQLite','Your changes persist on this server. Reset restores the 40 sample records and the original Sprint 5 plan.')+
    button('How to present the demo','guide()')+button('Interaction guide','interactions()')+button('Saved tasks','shortlist()')+
    button('Design references · 5 posts','references()')+
    '<a class="btn" href="/static/walkthrough.mp4" download="Calibra.mp4">Download walkthrough (MP4) '+icon('download')+'</a>'+
    '<a class="btn" href="/source.zip" download>Download source ZIP '+icon('download')+'</a>'+
    button('Reset demo data','confirmReset()','red'))
}
function confirmReset(){
  modal('Reset demo data?',`<p>All local changes will be replaced by the original sample tasks. Any cloud records will remain in your bank.</p>${button('Reset local workspace',"change('reset',{},'Original demo restored')",'primary')}`)
}
function guide(){
  modal('A one-minute demo',box('1 · Show the original plan','On a fresh demo, switch memory off. The team thinks 24 days of work fits into 25 days.')+
    box('2 · Turn memory on','The same plan now needs 34.5 days. Open Checkout redesign. Four past frontend tasks took Ravi twice as long as expected.')+
    box('3 · Make a decision','Review the two suggested moves. Moving them to the next sprint frees 10.5 days. Open History to compare the original and calibrated estimates.')+
    box('4 · Show the learning loop','Add a 2-day frontend task for Ravi, then switch it to backend in the form. The prediction changes from 4 days to 2.'))
}
function memories(){
  const closed=d.tasks.filter(t=>t.actual);
  const total=d.history.length+closed.length;
  return `<div class="hero"><h1>Memory</h1><p>${total} completed tasks · ${d.profiles.length} estimation patterns · Local SQLite</p></div>${archiveView()}
  <div class="cards"><section class="card panel"><h2>Team patterns</h2><p class="small">Actual effort divided by estimates from finished sprints.</p>
  ${d.profiles.map(p=>pair(avatar(p.owner)+' &nbsp; '+p.owner+' · '+p.kind,p.count+' tasks · '+esc(p.reasons[0]?.[0]||'No delays'),num(p.factor)+'×')).join('')}</section>
  <div class="stack" style="align-content:start"><section class="card panel"><h2>Recurring delays</h2><p class="small">Reasons logged on late tasks, including this sprint.</p>
  ${d.lessons.map(([reason,count])=>pair(esc(reason),'',count+' tasks')).join('')}</section>
  <section class="card panel stack"><h2>Hindsight Cloud</h2>
  ${d.cloud.lesson?box('Team reflection · '+d.cloud.count+' tasks',esc(d.cloud.lesson)):''}
  ${d.services.hindsight?`<p>Sync sends closed tasks, names, reasons and profiles to the configured bank and requests a team reflection. Recall is available inside each sprint task.</p>${memory?button('Sync and reflect', "agent('sync',null,this)",'primary'):'<p>Turn memory on to sync.</p>'}`:'<p>Not connected. Local history powers the demo. The README in the source ZIP explains how to enable cloud recall and reflections.</p>'}</section></div></div>
  ${closed.length?'<div class="card panel"><h2>Logged this sprint</h2>'+closed.map(t=>pair(esc(t.title),esc(t.reason),days(t.actual))).join('')+'</div>':''}`
}
function historyPage(){
  return `<div class="hero"><h1>Sprint history</h1><p>${d.stats.filter(s=>s.actual>s.capacity).length} of ${d.stats.length} completed sprints exceeded capacity. Select a sprint to see actuals.</p></div>
  <div class="cards"><section class="card panel"><h2>Completed sprints</h2>
  ${d.stats.slice().reverse().map(s=>`<button class="item between" onclick="past(${s.sprint})"><div><b>Sprint ${s.sprint}</b><small>${s.actual} days used · ${s.capacity} available</small></div><span class="row"><b class="${s.actual>s.capacity?'red':'green'}">${s.actual>s.capacity?'Over capacity':'Within capacity'}</b> ${icon('right')}</span></button>`).join('')}</section>${chart()}</div>
  ${scoreView()}
  ${box('How Calibra learns','When a sprint closes, its actuals become evidence for future plans. A new teammate or task type starts with the original estimate. Closing work during a sprint replaces the forecast with logged time for that task.')}`
}
function past(s){
  modal('Sprint '+s,`<p>Original estimate &rarr; actual effort, in days.</p><div>${d.history.filter(t=>t.sprint===s).map(t=>pair(esc(t.title),t.owner+' · '+esc(t.reason),t.est+' &rarr; '+t.actual+' d')).join('')}</div>`)
}
async function agent(action,id,el){
  el.disabled=true;const orig=el.textContent;el.textContent='Working…';
  const target=$('#result');
  try{
    const result=await request('agent/'+action,{id});
    if(action==='sync'){await refresh();notify('Hindsight reflection saved')}
    else{
      target.hidden=false;
      target.innerHTML=box(action==='recall'?'Hindsight recall':'Groq explanation',esc(result.explanation||result.facts?.join(' ')||'No matching memories yet.'));
    }
  }catch(e){if(dialog.open)$('.error').textContent=e.message;else notify(e.message)}
  finally{el.disabled=false;el.textContent=orig}
}


// Motion is decorative. No network operation or state change waits for a transition.
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
function motion(node,frames,options){
  if(!node||reduceMotion.matches||!node.animate)return;
  return node.animate(frames,{duration:260,easing:'cubic-bezier(.22,.72,.2,1)',...options});
}
function themeButton(){
  const dark=document.documentElement.classList.contains('night');
  const control=$('#theme');
  const previous=control.querySelector('svg');
  control.innerHTML=icon(dark?'sun':'moon',18);
  if(previous&&!reduceMotion.matches){
    motion(control.firstChild,[{opacity:0,filter:'blur(5px)',rotate:'-60deg'},{}],{duration:450});
    previous.style.position='absolute';control.append(previous);
    motion(previous,[{},{opacity:0,filter:'blur(5px)',rotate:'60deg'}],{duration:310}).onfinish=()=>previous.remove()
  }
  control.setAttribute('aria-label',dark?'Switch to light mode':'Switch to dark mode');
  control.title=control.getAttribute('aria-label');
}
function toggleTheme(){
  const root=document.documentElement;
  const r=$('#theme').getBoundingClientRect();
  const x=r.left+r.width/2,y=r.top+r.height/2;
  const radius=Math.hypot(Math.max(innerWidth-x,x),Math.max(innerHeight-y,y));
  const apply=()=>{
    root.classList.toggle('night');
    themeButton();
    try{localStorage.setItem('calibra-theme',root.classList.contains('night')?'dark':'light')}catch{}
  };
  if(!document.startViewTransition||reduceMotion.matches)return apply();
  const transition=document.startViewTransition(apply);
  transition.ready.then(()=>{
    root.animate({clipPath:[0,radius].map(n=>'circle('+n+'px at '+x+'px '+y+'px)')},
      {duration:460,easing:'cubic-bezier(.25,.7,.3,1)',pseudoElement:'::view-transition-new(root)'});
  }).catch(()=>{});
}
themeButton();

function revealDialog(origin){
  if(!origin||origin.width===0)return;
  const frame=dialog.getBoundingClientRect();
  const dx=(origin.left+origin.width/2-frame.left-frame.width/2);
  const dy=(origin.top+origin.height/2-frame.top-frame.height/2);
  motion(dialog,[{opacity:0,transform:'translate('+dx+'px,'+dy+'px) scale('+Math.min(1,origin.width/frame.width)+','+Math.min(1,origin.height/frame.height)+')'},{opacity:1,transform:'none'}],{duration:295});
}
function revealPage(oldTab,oldPage,view){
  if(oldPage===view)return;
  const active=$('nav a.active');
  if(oldTab){
    const area=active.getBoundingClientRect();
    const offset=oldTab.left-area.left;
    motion(active,[{transform:'translateX('+offset+'px) scaleX('+(oldTab.width/area.width)+')'},
      {transform:'translateX('+(offset*.44)+'px) scaleX('+(1+Math.abs(offset)*.007)+')',offset:.43},{transform:'none'}],
      {pseudoElement:'::after',duration:330});
  }
  motion($('#main'),[{opacity:.2,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:200});
  motion($('.graph svg'),[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 -4% 0 0)'}],{duration:640});
}
function animateForecast(previous){
  if(!previous||!$('.gauge')||reduceMotion.matches)return;
  const was=Math.round(previous.load/previous.capacity*100);
  const now=Math.round(d.load/d.capacity*100);
  if(previous.memory!==d.memory){
    motion($('.switch i'),[
      {transform:'translateX('+(d.memory?0:15)+'px)'},
      {transform:'translateX('+(d.memory?9:6)+'px) scale(1.33,.88)',offset:.45},
      {transform:'translateX('+(d.memory?15:0)+'px) scale(.95,1.04)',offset:.82},{transform:'translateX('+(d.memory?15:0)+'px)'}
    ],{pseudoElement:'::after',duration:340});
    motion($('.switch i'),[{background:previous.memory?'#181714':'#a5a39f'},{}]);
  }
  if(now===was&&d.load===previous.load)return;
  const angle=(Math.min(160,was)-Math.min(160,now))*180/160;
  motion($('.gauge circle'),[{transform:'rotate('+angle+'deg)'},{transform:'rotate(0deg)'}],{duration:425});
  const ticks=[...document.querySelectorAll('.gauge path')].slice(0,64);
  ticks.forEach((tick,i)=>{
    const v=i*2.5+1.25;
    if((v<=was)===(v<=now))return;
    const stroke=v>was?'var(--track)':v<100?'var(--gauge)':v<120?'#e2ab45':'#ea7156';
    motion(tick,[{stroke},{}],{duration:145,delay:220*Math.abs((v-was)/(now-was)),fill:'backwards'});
  });
  const amount=$('.gauge text');
  rollDigits(amount,was,now);
  motion($('.status'),[{opacity:.25,filter:'blur(3px)'},{opacity:1,filter:'blur(0px)'}]);
  motion($('.metrics>div:last-child b'),[{opacity:.1,transform:'translateY(6px)'},{opacity:1,transform:'none'}]);
}
function celebrate(){
  const anchor=$('.status.green svg');
  if(!anchor||reduceMotion.matches)return;
  const rect=anchor.getBoundingClientRect();
  if(rect.bottom<0||rect.top>innerHeight)return;
  for(let i=0;i<22;i++){
    const p=document.createElement('i');
    p.className='spark';p.setAttribute('aria-hidden','true');
    p.style.left=(rect.left+rect.width/2)+'px';p.style.top=(rect.top+rect.height/2)+'px';
    p.style.background=['#8e8c88','#edae43','#5a5854','#b5b3af'][i%4];
    document.body.append(p);
    const r=34+(i%6)*8,a=i*2.4;
    const dx=Math.cos(a)*r,dy=Math.sin(a)*r-22;
    const anim=motion(p,[{transform:'scale(.3)',opacity:0},{opacity:1,offset:.15},
      {transform:'translate('+dx+'px,'+dy+'px) rotate(140deg)',opacity:.95,offset:.6},
      {transform:'translate('+1.14*dx+'px,'+(dy+25)+'px) rotate(225deg) scale(.3)',opacity:0}],
      {duration:630+(i%3)*80,easing:'ease-out'});
    if(anim)anim.onfinish=()=>p.remove();else p.remove();
  }
}
function bindPlanner(){
  const gauge=$('.gauge');
  if(!gauge)return;
  const cluster=[...gauge.querySelectorAll('path')].slice(0,64);
  gauge.onpointermove=e=>{
    if(e.pointerType!=='mouse'||reduceMotion.matches)return;
    const at=new DOMPoint(e.clientX,e.clientY).matrixTransform(gauge.getScreenCTM().inverse());
    cluster.forEach((el,i)=>{
      const a=Math.PI*((i+.5)/64-1);
      const dx=122+98*Math.cos(a)-at.x,dy=121+98*Math.sin(a)-at.y;
      const r=Math.hypot(dx,dy),m=Math.max(0,1-r/24)*7/Math.max(1,r);
      el.style.translate=m?dx*m+'px '+dy*m+'px':'';
    });
  };
  gauge.onpointerleave=()=>cluster.forEach(el=>el.style.translate='');
}
function searchTasks(){
  const input=$('#query');
  if(input.hidden){
    input.hidden=false;input.focus();
    motion(input,[{width:'0px',opacity:0},{width:input.offsetWidth+'px',opacity:1}],{duration:360});
    return
  }
  input.value='';matchTasks();input.hidden=true;$('#search').focus();
}
function matchTasks(){
  const q=$('#query').value.trim().toLowerCase();
  const rows=[...document.querySelectorAll('.task')];
  rows.forEach(row=>row.parentElement.hidden=row.hidden=!row.textContent.toLowerCase().includes(q));
  $('#noMatches').hidden=!rows.length||rows.some(row=>!row.hidden);
}
const reels=[
 ['EKmCb-doS','Controls and transitions','David Feldman · Switch, navigation and search'],
 ['GimD1Gfq3','Interface motion','David Feldman · Theme wipe and avatar fan'],
 ['GGDdhmQn8','UI and UX tips','David Feldman · Focus, feedback and reveals'],
 ['P6_s77fC5','Interactive website effects','Ryan Naghibzadeh · Interactive sprint views'],
 ['H5028U_-G','Thumbnail font pack','Shahed · Display lettering inspiration']
];
function references(){
  const links=reels.map(([id,title,detail])=>
    '<a class="item between" target="_blank" rel="noopener noreferrer" href="https://www.instagram.com/share/'+id+'"><div><b>'+title+'</b><small>'+detail+'</small></div>'+icon('up')+'</a>').join('');
  modal('Design references','<p>Five Instagram posts that inspired Calibra’s interactions. Each opens in a new tab.</p><div>'+links+'</div>'+button('Back to demo options','settings()'));
}


