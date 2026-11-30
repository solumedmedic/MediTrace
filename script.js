'use strict';
// MediTrace demonstration prototype. All medication entries are sample data, not prescriptions.
const $ = (s) => document.querySelector(s);
const today = () => new Date().toLocaleDateString('en-CA');
const dateFrom = (v) => new Date(v + 'T12:00:00');
const readable = (v,opts={weekday:'short',day:'numeric',month:'short',year:'numeric'}) => dateFrom(v).toLocaleDateString('en-GB',opts);
const escapeHtml = (v) => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key = 'meditrace_demo_v1';
function sample(){return {meds:[
{id:'m1',name:'Amlodipine',strength:'5 mg',type:'Tablet',dosage:'1 tablet',times:['13:00'],start:today(),end:'',expiry:'',opened:'',notes:'Demo only'},
{id:'m2',name:'Metformin',strength:'500 mg',type:'Tablet',dosage:'1 tablet',times:['08:00','20:00'],start:today(),end:'',expiry:'',opened:'',notes:'Demo only'},
{id:'m3',name:'Atorvastatin',strength:'20 mg',type:'Tablet',dosage:'1 tablet',times:['09:00'],start:today(),end:'',expiry:'',opened:'',notes:'Demo only'}],logs:{},settings:{notifications:true,sound:true,largeText:false,caregiver:false,cloud:false,language:'English'},premium:false};}
let state;
try{state=JSON.parse(localStorage.getItem(key)) || sample();if(!Array.isArray(state.meds)||!state.logs||!state.settings)throw Error();}catch{state=sample();}
const save=()=>localStorage.setItem(key,JSON.stringify(state));
let page='home',selected=today(),month=new Date().getMonth(),year=new Date().getFullYear(),editId=null,toastTimer;
let premiumDay = new Date().getDay(); // 0 = Sunday; independent of selected calendar date
state.premium = Boolean(state.premium);
const medById=id=>state.meds.find(m=>m.id===id);
const due=(date)=>state.meds.flatMap(m=>{if(m.start>date||(m.end&&m.end<date))return [];return m.times.map(time=>({m,time,id:`${m.id}|${date}|${time}`,status:state.logs[`${m.id}|${date}|${time}`]||'Upcoming'}));}).sort((a,b)=>a.time.localeCompare(b.time));
function status(d){if(d.status!=='Upcoming')return d.status;return selected<today()?'Missed':'Upcoming';}
function toast(msg){$('#toast').textContent=msg;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2300)}
function go(next){page=next;$('#content').scrollTop=0;document.querySelectorAll('.nav').forEach(b=>b.classList.toggle('active',b.dataset.page===next));render();}
function timeText(t){return new Date(`2000-01-01T${t}:00`).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});}
function countSummary(date){let all=due(date);return {all,done:all.filter(d=>d.status==='Taken').length, total:all.length};}
function pill(status){return `<span class="pill ${status.toLowerCase()}">${status}</span>`}
function doseList(ds,date){if(!ds.length)return `<div class="empty">No medications scheduled for this date.</div>`;return ds.map(d=>`<div class="dose"><div class="doseicon">💊</div><div><strong>${escapeHtml(d.m.name)} ${escapeHtml(d.m.strength)}</strong><span class="muted">${timeText(d.time)} · ${escapeHtml(d.m.dosage)}</span>${pill(d.status)}</div><div>${d.status==='Upcoming'&&date===today()?`<button data-action="taken" data-id="${escapeHtml(d.id)}">Taken ✓</button>`:d.status==='Taken'?`<button data-action="undo" data-id="${escapeHtml(d.id)}">Undo</button>`:date<=today()?`<button data-action="taken" data-id="${escapeHtml(d.id)}">Taken ✓</button>`:''}</div></div>`).join('')}
function home(){const {all,done,total}=countSummary(today());const upcoming=all.find(d=>d.status==='Upcoming');const pct=total?Math.round(done/total*100):0;const expiring=state.meds.filter(m=>m.expiry&&m.expiry>=today()&&Math.round((dateFrom(m.expiry)-dateFrom(today()))/86400000)<=14);
return `<div class="pad"><div class="welcome"><div class="welcome-icon">✦</div><div><h1>Good ${new Date().getHours()<12?'Morning':new Date().getHours()<18?'Afternoon':'Evening'}! 👋</h1><p class="muted">Stay on track with your medication.</p></div></div><div class="card today-card line"><div>📅 <strong>Today</strong><div class="muted">${readable(today())}</div></div><button class="linkbtn" data-page="calendar">View Calendar →</button></div><div class="card progress-card"><div class="line"><div><strong>Daily Progress</strong><div class="muted">${done} of ${total} doses marked as taken</div></div><div class="big green">${pct}%</div></div><div class="progress"><b style="width:${pct}%"></b></div></div><div class="card next-card"><h2>⏰ Next Medication</h2>${upcoming?`<strong>${escapeHtml(upcoming.m.name)} ${escapeHtml(upcoming.m.strength)}</strong><p class="muted">${timeText(upcoming.time)} · ${escapeHtml(upcoming.m.dosage)}</p><button class="primary" data-action="taken" data-id="${escapeHtml(upcoming.id)}">✓ Mark as Taken</button>`:'<p class="green">No pending doses for today.</p>'}</div><div class="card schedule-card"><div class="line"><h2>Today's Schedule</h2><button class="linkbtn" data-page="calendar">See All</button></div>${doseList(all,today())}</div>${expiring.length?`<div class="card warn"><strong>⚠ Expiring Soon</strong><p>${expiring.map(m=>escapeHtml(m.name)).join(', ')} — check expiry date and pharmacist instructions.</p></div>`:''}${state.premium?`<button class="premium premium-current" data-page="premium">👑 MediTrace Premium Active <span>Open My Smart Pillbox →</span></button>`:`<button class="premium" data-page="premium">👑 Upgrade to Premium <span>Explore additional caregiver and smart pillbox features →</span></button>`}<div class="notice">Demo application only. Medication names and doses are sample entries, not medical advice.</div></div>`;}
function calendar(){const first=new Date(year,month,1).getDay(),days=new Date(year,month+1,0).getDate();const slots=Array.from({length:first},()=>'<button disabled></button>').join('')+Array.from({length:days},(_,i)=>{let d=`${year}-${String(month+1).padStart(2,'0')}-${String(i+1).padStart(2,'0')}`;return `<button class="${selected===d?'selected':''} ${due(d).length?'has-doses':''}" data-date="${d}">${i+1}</button>`}).join('');return `<div class="pad"><div class="screen-title"><span class="title-icon">▦</span><h1>Medication Calendar</h1></div><div class="card"><div class="calhead"><button data-action="prevMonth" aria-label="Previous month">‹</button><strong>${new Date(year,month,1).toLocaleDateString('en-US',{month:'long',year:'numeric'})}</strong><button data-action="nextMonth" aria-label="Next month">›</button></div><div class="week">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(x=>`<div>${x}</div>`).join('')}</div><div class="dates">${slots}</div></div><div class="card"><h2>${readable(selected)} ${selected===today()?'(Today)':''}</h2>${doseList(due(selected),selected)}</div></div>`}
function medications(){return `<div class="pad"><div class="heading"><div class="screen-title"><span class="title-icon">💊</span><h1>My Medications</h1></div><button class="outline" data-page="add">＋ Add</button></div><input id="medSearch" class="search" placeholder="Search medication..." aria-label="Search medications"/><div id="medResults">${medResults('')}</div><button class="primary" data-page="add">＋ Add Medication</button></div>`}
function medResults(search){let meds=state.meds.filter(m=>(m.name+' '+m.strength).toLowerCase().includes(search.toLowerCase()));return meds.length?meds.map(m=>`<div class="card"><div class="line"><div><strong>💊 ${escapeHtml(m.name)} ${escapeHtml(m.strength)}</strong><div class="muted">${escapeHtml(m.type)} · ${escapeHtml(m.dosage)}</div><div class="muted">⏰ ${m.times.map(timeText).join(' · ')}</div>${m.expiry?`<div class="muted">Expiry: ${readable(m.expiry)}</div>`:''}</div><button class="outline" data-action="edit" data-id="${escapeHtml(m.id)}">Edit</button></div></div>`).join(''):'<div class="empty">No matching medications found.</div>'}
function add(){let m=editId?medById(editId):null;return `<div class="pad"><button class="back" data-page="medications">← My Medications</button><div class="screen-title"><span class="title-icon">＋</span><h1>${m?'Edit':'Add'} Medication</h1></div><form id="medForm" class="form card"><label for="name">Medication Name *</label><input id="name" name="name" required maxlength="70" placeholder="e.g. Metformin" value="${escapeHtml(m?.name||'')}"><label for="strength">Strength</label><input id="strength" name="strength" placeholder="e.g. 500 mg" value="${escapeHtml(m?.strength||'')}"><label for="type">Medication Type *</label><select id="type" name="type">${['Tablet','Capsule','Syrup','Eye Drops','Injection','Cream','Other'].map(x=>`<option ${m?.type===x?'selected':''}>${x}</option>`).join('')}</select><label for="dosage">Prescribed Dosage *</label><input id="dosage" name="dosage" required placeholder="e.g. 1 tablet" value="${escapeHtml(m?.dosage||'')}"><label for="times">Reminder Time(s) * (24-hour format, comma separated)</label><input id="times" name="times" required placeholder="08:00, 20:00" value="${escapeHtml(m?.times.join(', ')||'08:00')}"><label for="start">Start Date *</label><input type="date" name="start" id="start" required value="${m?.start||today()}"><label for="end">End Date (optional)</label><input type="date" name="end" id="end" value="${m?.end||''}"><label for="expiry">Expiry Date (optional)</label><input type="date" name="expiry" id="expiry" value="${m?.expiry||''}"><label for="opened">Date Opened (optional)</label><input type="date" name="opened" id="opened" value="${m?.opened||''}"><label for="notes">Instructions / Notes</label><input id="notes" name="notes" placeholder="Follow the prescription label" value="${escapeHtml(m?.notes||'')}"><button class="primary" type="submit">✓ Save Reminder</button>${m?`<button type="button" class="outline" style="margin-top:10px;width:100%;color:#bb3838" data-action="delete" data-id="${escapeHtml(m.id)}">Delete Medication</button>`:''}</form></div>`;}
function settings(){const s=state.settings;const opt=(field,title,desc)=>`<label class="toggleRow"><span><span class="settingtitle">${title}</span><br><span class="muted">${desc}</span></span><input type="checkbox" data-setting="${field}" ${s[field]?'checked':''}></label>`;return `<div class="pad"><div class="screen-title"><span class="title-icon">⚙</span><h1>Settings</h1></div><div class="card">${opt('notifications','🔔 Medication Notifications','On-screen reminder settings (demo)')}${opt('sound','🔊 Sound Reminder','Play alert sound when supported')}${opt('largeText','Aa Large Text Mode','Increase text size for easier reading')}${opt('caregiver','👪 Caregiver Alerts','Preview only — requires backend integration')}${opt('cloud','☁ Cloud Sync','Preview only — not connected')}</div><div class="card"><strong>🌐 Language</strong><p class="muted">English (prototype)</p></div>${state.premium?`<button class="premium premium-current" data-page="premium">👑 Premium Membership Active <span>My Smart Pillbox →</span></button>`:`<button class="premium" data-page="premium">👑 Upgrade to Premium <span>View proposed premium features →</span></button>`}<div class="card"><h2>About MediTrace</h2><div class="logos"><img src="images/meditrace.png" alt="MediTrace"><img src="images/solumed.png" alt="SoluMed"></div><p class="muted">A prototype developed by SoluMed for presentation purposes.</p></div><button class="outline" style="width:100%" data-action="reset">Reset Demo Data</button></div>`}
// Premium is a local demonstration entitlement, not a real purchase or subscription.
const premiumDays = ['SUN','MON','TUE','WED','THU','FRI','SAT'];
function dateForPremiumDay(day){
  const base = dateFrom(today());
  base.setDate(base.getDate() - base.getDay() + day);
  return `${base.getFullYear()}-${String(base.getMonth()+1).padStart(2,'0')}-${String(base.getDate()).padStart(2,'0')}`;
}
function expiryStatus(m,refDate=today()){
  if(!m.expiry)return {cls:'unknown',label:'Expiry date not recorded'};
  const remaining=Math.round((dateFrom(m.expiry)-dateFrom(refDate))/86400000);
  if(remaining<0)return {cls:'expired',label:`EXPIRED ${Math.abs(remaining)} day${Math.abs(remaining)===1?'':'s'} ago`};
  if(remaining===0)return {cls:'expired',label:'EXPIRES TODAY'};
  if(remaining<=14)return {cls:'warning',label:`Expires in ${remaining} day${remaining===1?'':'s'} · ${readable(m.expiry)}`};
  return {cls:'safe',label:`Expires ${readable(m.expiry)}`};
}
function premiumSchedule(){
  const date=dateForPremiumDay(premiumDay), ds=due(date);
  const list=ds.length?ds.map(d=>{
    const ex=expiryStatus(d.m,date);
    const doseState=state.logs[d.id]||'Upcoming';
    return `<article class="gold-dose">
      <div class="gold-dose-head"><span class="gold-pill-icon">💊</span><div class="gold-dose-name"><strong>${escapeHtml(d.m.name)} ${escapeHtml(d.m.strength)}</strong><span>${escapeHtml(d.m.type)} · ${escapeHtml(d.m.dosage)}</span></div><span class="gold-dose-time">${timeText(d.time)}</span></div>
      <div class="expiry-chip ${ex.cls}" role="status">${ex.cls==='expired'?'⛔':ex.cls==='warning'?'⚠️':ex.cls==='safe'?'✓':'ℹ️'} ${escapeHtml(ex.label)}</div>
      <div class="gold-med-actions"><span class="pill ${doseState.toLowerCase()}">${doseState==='Upcoming'&&date<today()?'Not recorded':doseState}</span>${date<=today()?`<button data-action="${doseState==='Taken'?'undo':'taken'}" data-id="${escapeHtml(d.id)}" class="gold-taken">${doseState==='Taken'?'Undo Taken':'Mark as Taken'}</button>`:''}</div>
    </article>`;
  }).join(''):'<div class="gold-empty">No scheduled medication for this day. Add or edit medication schedules under Medications.</div>';
  const warningCount=ds.filter(d=>['warning','expired'].includes(expiryStatus(d.m,date).cls)).length;
  return `<section class="card gold-schedule" aria-live="polite">
    <div class="gold-section-head"><div><span class="gold-eyebrow">SELECTED DAY</span><h2>${premiumDays[premiumDay]} · ${readable(date)}</h2></div><span class="gold-count">${ds.length} dose${ds.length===1?'':'s'}</span></div>
    ${warningCount?`<p class="gold-alert-summary">⚠ ${warningCount} scheduled dose${warningCount===1?'':'s'} with expired or near-expiry medication. Check the actual pack before use.</p>`:''}
    ${list}
    <button class="outline gold-edit" data-page="medications">＋ Manage medications & expiry dates</button>
  </section>`;
}
function premiumDashboard(){
  const buttons=premiumDays.map((d,i)=>`<button type="button" class="pillbox-hotspot ${i===premiumDay?'selected':''}" aria-label="View ${d} medication" aria-pressed="${i===premiumDay}" title="${d}: view medication" data-action="premium-day" data-day="${i}"><span class="sr-only">${d}</span></button>`).join('');
  const tabs=premiumDays.map((d,i)=>`<button type="button" class="gold-day ${i===premiumDay?'selected':''}" data-action="premium-day" data-day="${i}" aria-pressed="${i===premiumDay}">${d}</button>`).join('');
  return `<div class="pad premium-dashboard">
    <div class="gold-hero"><div class="gold-eyebrow">✨ YOUR PREMIUM MEMBERSHIP</div><h1>👑 MediTrace <em>Gold</em></h1><p>Welcome to your Smart Pillbox dashboard.</p><span class="gold-member">✓ Premium Active · Demonstration</span></div>
    <section class="card gold-device"><div class="gold-section-head"><div><span class="gold-eyebrow">MY DEVICE · CONCEPT</span><h2>MediTrace Smart Pillbox</h2></div><span class="gold-device-tag">● Demo</span></div>
      <div class="pillbox-stage"><img src="images/pillbox.png" alt="MediTrace Smart Pillbox with seven colored day compartments labeled Sunday to Saturday" draggable="false"><div class="pillbox-tap-zones" role="group" aria-label="Choose a compartment day directly on the pillbox image">${buttons}</div></div>
      <p class="gold-tap-hint">👆 Tap the day label on the pillbox to see your medication.</p>
      <div class="gold-day-tabs" role="group" aria-label="Choose medication day">${tabs}</div>
    </section>
    <div id="premiumDayContent">${premiumSchedule()}</div>
    <div class="card gold-info"><strong>🔔 Medicine expiry monitoring</strong><p>Expiry warnings are based on the date saved under each medication. Red means expired; amber means 14 days or less remain. Missing expiry dates are shown as unknown.</p><button class="outline gold-demo-btn" data-action="sample-expiry">Add sample expiry dates for demonstration</button></div>
    <p class="notice">Academic demonstration only. Premium is simulated in this browser; no payment, smart-device connection, or real medication verification is performed. Always follow the prescribed medication label and consult a pharmacist if a medicine is expired.</p>
    <button class="outline gold-free" data-action="premium-off">Return to Free Mode (Demo)</button>
  </div>`;
}
function premium(){
  if(state.premium)return premiumDashboard();
  return `<div class="pad"><button class="back" data-page="settings">← Back</button>
    <div class="card premium-detail" style="background:linear-gradient(130deg,#fff2bd,#d8fbf5)">
      <h1>👑 MediTrace Premium</h1><p>Discover proposed enhancements to help patients and caregivers stay informed.</p>
      <div class="card" style="background:#ffffff;text-align:center;padding:16px;overflow:hidden">
        <img src="images/pillbox.png" alt="MediTrace Smart Pillbox" style="display:block;width:100%;max-width:360px;height:auto;object-fit:contain;margin:0 auto" />
        <h2 style="margin:12px 0 4px">MediTrace Smart Pillbox</h2><p class="muted" style="margin:0">Concept device with scheduled reminders and connected-care features (planned).</p>
      </div>
      <div class="card" style="line-height:1.75">✓ Advanced medication reports<br>✓ Family caregiver dashboard<br>✓ Smart pillbox connectivity (planned)<br>✓ Cloud synchronization (planned)<br>✓ Custom reminder preferences</div>
      <p class="small">Premium is a concept for the assignment. No real subscription or payment is processed.</p>
      <button class="primary" data-action="premium">Explore Premium (Demo)</button>
    </div>
  </div>`;
}
function notifications(){const alerts=state.meds.filter(m=>m.expiry&&m.expiry<=new Date(Date.now()+14*86400000).toLocaleDateString('en-CA'));return `<div class="pad"><button class="back" data-page="home">← Home</button><h1>🔔 Notifications</h1><div class="card"><h2>Medication Reminders</h2><p>Scheduled doses today: ${due(today()).length}</p><p>Remaining to mark as taken: ${due(today()).filter(d=>d.status==='Upcoming').length}</p></div>${alerts.length?alerts.map(m=>`<div class="card warn">⚠ Check expiry date for ${escapeHtml(m.name)}: ${readable(m.expiry)}.</div>`).join(''):'<div class="card">No near-expiry alerts for your saved medication entries.</div>'}<p class="notice">Push notifications are not enabled in this prototype.</p></div>`;}
function render(){const views={home,calendar,medications,add,settings,premium,notifications};document.body.classList.toggle('premium-active',state.premium);$('#content').innerHTML=(views[page]||home)();document.body.style.fontSize=state.settings.largeText?'19px':'';}
function start(){ $('#splash').hidden=true;$('#app').hidden=false;go('home');}
$('#startBtn').addEventListener('click',start);
// Users may enter immediately, or the splash screen transitions automatically.
setTimeout(()=>{if(!$('#splash').hidden)start()},4500);
$('.bottom').addEventListener('click',e=>{let b=e.target.closest('[data-page]');if(b){editId=null;go(b.dataset.page)}});
$('#headerNotification').addEventListener('click',()=>go('notifications'));
$('#content').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.page){editId=null;go(b.dataset.page);return;}if(b.dataset.date){selected=b.dataset.date;render();return;}let a=b.dataset.action,id=b.dataset.id;
if(a==='taken'){state.logs[id]='Taken';save();render();toast('Medication marked as taken (self-reported).')}
if(a==='undo'){delete state.logs[id];save();render();toast('Dose status reset.')}
if(a==='prevMonth'||a==='nextMonth'){let d=new Date(year,month+(a==='prevMonth'?-1:1),1);year=d.getFullYear();month=d.getMonth();selected=`${year}-${String(month+1).padStart(2,'0')}-01`;render()}
if(a==='edit'){editId=id;go('add')}
if(a==='delete'){if(confirm('Delete this medication and associated dose history?')){state.meds=state.meds.filter(m=>m.id!==id);Object.keys(state.logs).forEach(k=>{if(k.startsWith(id+'|'))delete state.logs[k]});editId=null;save();go('medications');toast('Medication deleted.')}}
if(a==='reset'){if(confirm('Restore sample medications and clear your local demo data?')){state=sample();save();go('home');toast('Demo data restored.')}}
if(a==='premium'){state.premium=true;premiumDay=new Date().getDay();save();go('premium');toast('Premium Demo activated!');}
if(a==='premium-day'){
  premiumDay=Number(b.dataset.day);
  render();
}
if(a==='premium-off'){
  state.premium=false;save();go('home');toast('Free demo mode restored.');
}
if(a==='sample-expiry'){
  const eligible=state.meds.filter(m=>!m.expiry);
  if(!eligible.length){toast('All medications already have expiry dates.');return;}
  if(!confirm('Add DEMO expiry dates to medications with no expiry date? Existing expiry dates will not change.'))return;
  const d=new Date();d.setDate(d.getDate()+7);
  const str=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  eligible[0].expiry=str;
  save();render();toast('Sample expiry date added (7 days from today).');
}
});
$('#content').addEventListener('input',e=>{if(e.target.id==='medSearch')$('#medResults').innerHTML=medResults(e.target.value)});
$('#content').addEventListener('change',e=>{if(e.target.dataset.setting){const k=e.target.dataset.setting;state.settings[k]=e.target.checked;save();if(['caregiver','cloud'].includes(k)&&e.target.checked)toast('Demo setting only — no server is connected.');if(k==='largeText')render();}});
$('#content').addEventListener('submit',e=>{if(e.target.id!=='medForm')return;e.preventDefault();const f=new FormData(e.target);const times=[...new Set(String(f.get('times')).split(',').map(x=>x.trim()).filter(Boolean))];if(!times.length||times.some(t=>!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t))){toast('Enter times such as 08:00, 20:00');return;}if(f.get('end')&&f.get('end')<f.get('start')){toast('End date must be after start date.');return;}const obj={id:editId||'m'+Date.now(),name:String(f.get('name')).trim(),strength:String(f.get('strength')).trim(),type:String(f.get('type')),dosage:String(f.get('dosage')).trim(),times:times.sort(),start:String(f.get('start')),end:String(f.get('end')),expiry:String(f.get('expiry')),opened:String(f.get('opened')),notes:String(f.get('notes')).trim()};if(!obj.name||!obj.dosage){toast('Complete all required fields.');return;}if(editId){state.meds=state.meds.map(m=>m.id===editId?obj:m)}else{state.meds.push(obj)}editId=null;save();go('medications');toast('Medication reminder saved locally.');});
render();
