'use strict';
/* قدر دانی: ہر جمعہ کے پانچ ستارے، سنگِ میل اور شکریہ نامہ۔
   ستارے کام پر ملتے ہیں، کسی سے مقابلے پر نہیں؛ سب کچھ اسی آلے میں رہتا ہے۔ */
const STARS={
 ready:['باحوالہ تیاری','خطبہ مکمل کیا اور ہر حوالہ دیکھا','result','حوالے دیکھ کر آخری جانچ پر نشان لگائیں'],
 prac:['مشق','منبر سے پہلے بول کر مشق کی','practice','ایک بار اونچی آواز میں مشق کریں'],
 pulpit:['منبر کی تیاری','جمعہ کی صبح کی پوری فہرست دیکھی','pulpit','جمعہ سے پہلے کی فہرست مکمل کریں'],
 time:['وقت کی پابندی','طے کیے ہوئے وقت میں بات مکمل کی','pulpit','جمعہ کے دن ”منبر پر کھولیں“ سے خطبہ دیں، اور وقت پر ختم کر کے ”بند“ دبائیں'],
 after:['جائزہ','جمعہ کے بعد اپنا جائزہ لیا','after','جمعہ کے بعد اپنا جائزہ لکھیں اور ”یہ جمعہ مکمل ہوا“ دبائیں']};
const SK=Object.keys(STARS);
const MILES=[[1,'پہلا قدم'],[4,'مستقل مزاج'],[12,'باقاعدہ خطیب'],[26,'ثابت قدم'],[52,'ایک سال مکمل']];
const star=(on,s=30)=>`<svg class="star ${on?'on':''}" viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true"><path d="M12 1l3.2 3.2h4.6v4.6L23 12l-3.2 3.2v4.6h-4.6L12 23l-3.2-3.2H4.2v-4.6L1 12l3.2-3.2V4.2h4.6z"/></svg>`;
const starRow=(k={},s)=>`<span class="stars" role="img" aria-label="${ur(SK.filter(x=>k[x]).length)} ستارے، ${ur(SK.length)} میں سے">${SK.map(x=>star(k[x],s)).join('')}</span>`;
const doneWeeks=()=>Object.keys(S.earn).filter(d=>S.earn[d].done).sort();
const starSum=()=>Object.values(S.earn).reduce((n,e)=>n+SK.filter(k=>e.k[k]).length,0);
function streak(){const l=doneWeeks();let n=l.length?1:0;for(let i=l.length-1;i>0&&iso(plus(day(l[i-1]),7))===l[i];i--)n++;return n}

/* ہر محفوظ ہونے پر دیکھنا کہ کون سا کام ہو چکا۔ جمعہ مکمل ہونے کے بعد ستارہ واپس نہیں لیا جاتا */
function earn(){
  if(S.profile.nostars)return;
  const from=iso(plus(new Date(),-6)),to=thisWeek().date,now=today();let fresh='';
  S.plan.filter(w=>w.date>=from&&w.date<=to).forEach(w=>{
    const s=S.sermons[w.id],g=S.guide[w.date]||{},r=S.review[w.date]||{};let e=S.earn[w.date];
    if(e&&e.id!==w.id&&!e.done)e=null;
    if(!s||s.sample){if(!e)delete S.earn[w.date];return}
    e=S.earn[w.date]=e||{id:w.id,k:{},seen:{}};e.t=S.topics[w.id].t;
    const done=!!S.done[w.id]&&w.date<=now,x={ready:!problems(s).length,prac:!!S.prac[w.date],pulpit:GUIDE[0][1].every((_,j)=>g[j]),after:done&&(REVIEW.some((_,j)=>r[j])||!!(r.note||'').trim())};
    Object.keys(x).forEach(k=>{e.k[k]=x[k]||!!(e.done&&e.k[k]);if(e.k[k]&&!e.seen[k]){e.seen[k]=1;fresh=k}});
    e.done=done;
  });
  if(fresh)thank(fresh);
}
const thank=k=>setTimeout(()=>{if(!dlg.open&&!$('#minbar'))toast(`ماشاء اللہ! ”${STARS[k][0]}“ کا ستارہ مل گیا`)},700);
/* منبر کی گھڑی: صرف جمعہ کے دن، اسی جمعہ کا خطبہ، اور کم از کم تین منٹ */
function spoke(sec,goal){
  const w=thisWeek();if(S.profile.nostars||w.date!==today()||cur!==w.id||sec<180)return;
  save();const e=S.earn[w.date];if(!e)return;e.sec=Math.round(sec);
  if(sec<=goal+60&&!e.k.time){e.k.time=true;e.seen.time=1;save();thank('time')}else save();
}
function finishWeek(d){
  const w=S.plan.find(x=>x.id===d.id),was=doneWeeks().length;S.done[d.id]=true;save();go('home');
  const e=S.earn[w.date];if(S.profile.nostars||!e||!e.done)return toast('ماشاء اللہ، یہ جمعہ مکمل ہوا');
  const n=doneWeeks().length,m=n>was&&MILES.find(x=>x[0]===n);
  dlg.innerHTML=head('جزاک اللہ خیراً')+`<div class="thanks"><p class="vq">${S.profile.name?esc(S.profile.name)+'، ':''}آپ کی محنت کا شکریہ</p>${starRow(e.k,44)}<p>”${esc(e.t)}“</p>${m?`<p class="medal"><b>نیا سنگِ میل: ${m[1]}</b><br>${ur(n)} ${n===1?'جمعہ مکمل ہوا':'جمعے مکمل ہوئے'}</p>`:`<p class="mute">اب تک ${ur(n)} جمعے مکمل ہوئے۔</p>`}</div>
  <ul class="todo">${SK.filter(k=>e.k[k]).map(k=>`<li>${star(1,22)}<span class="grow">${STARS[k][1]}${k==='time'&&e.sec?`<span class="mute"> (${ur(Math.round(e.sec/60))} منٹ)</span>`:''}</span></li>`).join('')}</ul>
  ${SK.some(k=>!e.k[k])?`<p class="tip"><b>اگلے جمعہ:</b> ${STARS[SK.find(k=>!e.k[k])][3]}۔</p>`:'<p class="good"><b>پانچوں ستارے! آپ نے ہر قدم پورا کیا۔</b></p>'}
  <div class="row"><button class="pri" data-act="cert" data-k="${w.date}">شکریہ نامہ پرنٹ کریں</button><button data-act="tab" data-k="thanks">میری قدر دانی</button></div>`;
  if(!dlg.open)dlg.showModal();
}
/* شکریہ نامہ: علمی سند نہیں */
function cert(date){
  const e=S.earn[date],all=!date,n=doneWeeks().length,who=[S.profile.name,S.profile.mosque,S.profile.city].filter(Boolean);
  if(!S.profile.name){if(dlg.open)dlg.close();settings();return toast('پہلے اپنا نام لکھ دیں، تاکہ شکریہ نامے پر آئے')}
  const m=MILES.filter(x=>x[0]<=n).pop();
  doPrint(`<div class="cert"><img src="logo.png" alt=""><h1>شکریہ نامہ</h1><p class="who">${esc(who[0])}</p>${who.length>1?`<p>${esc(who.slice(1).join('، '))}</p>`:''}
  <p>${all?`نے ${n===1?'ایک جمعے کا خطبہ مکمل کیا':ur(n)+' جمعوں کے خطبات مکمل کیے'}، اور ${ur(starSum())} ستارے پائے۔${m?` سنگِ میل: ${m[1]}۔`:''}`:`نے ${gText(day(date))} ${ur(date.slice(0,4))} کو ”${esc(e.t)}“ کے موضوع پر خطبہ مکمل کیا۔`}</p>
  ${all?'':starRow(e.k,34)+`<p>${SK.filter(k=>e.k[k]).map(k=>STARS[k][0]).join(' · ')}</p>`}<p><b>جزاک اللہ خیراً</b></p><p class="small">یہ خطبہ خزانہ ایپ کی طرف سے قدر دانی ہے، جو امام صاحب کے اپنے اندراج پر مبنی ہے۔ یہ علمی سند یا اجازت نامہ نہیں۔</p></div>`);
}
/* پہلے صفحے کی پٹی */
function starStrip(){if(S.profile.nostars)return '';const w=thisWeek(),e=S.earn[w.date];return `<button class="strip" data-act="tab" data-k="thanks"><span class="grow"><b>اس جمعہ کے ستارے</b></span>${starRow(e&&e.k)}</button>`}
function thanks(){
  const w=thisWeek(),e=S.earn[w.date]||{k:{}},l=doneWeeks(),n=l.length,nx=MILES.find(x=>x[0]>n);
  if(S.profile.nostars)return `${back}<section><h1>میری قدر دانی</h1><p>ستارے ابھی بند ہیں۔</p></section><div><button class="pri" data-act="stars">ستارے کھولیں</button></div>`;
  return `${back}<section><h1>میری قدر دانی</h1><p>آپ کی محنت کا اعتراف۔ ہر جمعہ پانچ ستارے ہیں: ہر اچھے کام پر ایک۔</p></section>
  <section class="card"><h2>اس جمعہ</h2><p class="mute">${gText(day(w.date))} · ${esc(S.topics[w.id].t)}</p><ul class="todo">${SK.map(k=>`<li>${star(e.k[k])}<span class="grow"><b>${STARS[k][0]}</b><span class="mute first">${e.k[k]?STARS[k][1]:STARS[k][3]}</span></span>${e.k[k]?'<span class="tag">مل گیا</span>':`<button class="sm" data-act="tab" data-k="${STARS[k][2]}">کریں</button>`}</li>`).join('')}</ul></section>
  <section class="card"><h2>اب تک</h2><div class="nums"><p><b>${ur(n)}</b>مکمل جمعے</p><p><b>${ur(starSum())}</b>ستارے</p><p><b>${ur(streak())}</b>مسلسل جمعے</p></div>
  <div class="miles">${MILES.map(([k,t])=>`<div class="${n>=k?'got':''}">${star(n>=k,38)}<b>${t}</b><span class="mute">${ur(k)} ${k===1?'جمعہ':'جمعے'}</span></div>`).join('')}</div>${nx?`<p class="mute">اگلا سنگِ میل: ${nx[1]}، ${ur(nx[0]-n)} ${nx[0]-n===1?'جمعہ':'جمعے'} باقی۔</p>`:''}
  ${n?'<button data-act="cert" data-k="">اب تک کا شکریہ نامہ پرنٹ کریں</button>':''}</section>
  ${n?`<section class="card"><h2>مکمل جمعے</h2>${l.slice().reverse().map(d=>`<div class="row line"><span class="grow"><b>${esc(S.earn[d].t)}</b><span class="mute first">${gText(day(d))}</span></span>${starRow(S.earn[d].k,20)}<button class="sm" data-act="cert" data-k="${d}">شکریہ نامہ</button></div>`).join('')}</section>`:''}
  <p class="note">یہ ستارے صرف تیاری میں مدد اور حوصلے کے لیے ہیں، ثواب یا علم کا پیمانہ نہیں۔ یہ آپ کے اپنے اندراج پر ملتے ہیں اور کسی اور کو نظر نہیں آتے۔</p><div><button class="sm" data-act="stars">ستارے بند کریں</button></div>`;
}
Object.assign(A,{finish:finishWeek,cert:d=>cert(d.k),stars:()=>{S.profile.nostars=!S.profile.nostars;save();render();scrollTo(0,0)}});
{const t=A.tab;A.tab=d=>{if(d.k==='thanks'&&dlg.open)dlg.close();t(d)}}
