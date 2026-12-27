'use strict';
const $=(s,r=document)=>r.querySelector(s), app=$('#app'), dlg=$('#dlg');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ur=n=>String(n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
const uid=()=>Math.random().toString(36).slice(2,9);
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const day=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12)};
const plus=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};

/* ---------- dates ---------- */
const HM=['محرم','صفر','ربیع الاول','ربیع الثانی','جمادی الاول','جمادی الثانی','رجب','شعبان','رمضان','شوال','ذوالقعدہ','ذوالحجہ'];
const GM=['جنوری','فروری','مارچ','اپریل','مئی','جون','جولائی','اگست','ستمبر','اکتوبر','نومبر','دسمبر'];
const hf=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn',{day:'numeric',month:'numeric',year:'numeric'});
function hijri(d){const p={};hf.formatToParts(plus(d,S.profile.hijri)).forEach(x=>p[x.type]=parseInt(x.value));return{d:p.day,m:p.month,y:p.year}}
const gText=d=>`${ur(d.getDate())} ${GM[d.getMonth()]}`;
const hText=d=>{const h=hijri(d);return `${ur(h.d)} ${HM[h.m-1]}`};
const nextFriday=()=>{const d=new Date();d.setHours(12,0,0,0);return plus(d,(5-d.getDay()+7)%7)};

/* ---------- state ---------- */
const KEY='khutba-khazana-1';
let S=null;
function fresh(){
  S={profile:{name:'',mosque:'',city:'',school:'',format:'',minutes:15,wpm:110,hijri:-1},topics:{},plan:[],done:{},sermons:{},review:{},guide:{}};
  PHASES.forEach((p,i)=>p.topics.forEach((t,j)=>S.topics[i+'-'+j]={p:i,t:t[0],d:t[1],v:t[2]}));
  S.plan=makePlan();
}
function makePlan(){
  const start=nextFriday(),days=Array.from({length:52},(_,i)=>plus(start,i*7)),slot=Array(52).fill(null);
  const anchor=(id,test)=>{const i=days.findIndex((d,k)=>!slot[k]&&test(hijri(d)));if(i>=0)slot[i]=id};
  anchor('5-3',h=>h.m===3);anchor('5-4',h=>h.m===9);anchor('5-5',h=>h.m===12&&h.d<=10);
  const rest=[];
  PHASES.forEach((p,i)=>{const ids=p.topics.map((_,j)=>i+'-'+j).filter(x=>!slot.includes(x));ids.forEach((id,j)=>rest.push([(j+.5)/ids.length+i*.001,id]))});
  rest.sort((a,b)=>a[0]-b[0]);
  return days.map((d,i)=>({date:iso(d),id:slot[i]||rest.shift()[1]}));
}
let storeOK=true;
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){if(storeOK)toast('محفوظ نہیں ہو سکا؛ براؤزر کی جگہ دیکھیں');storeOK=false}}
fresh();
try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&o.plan)S=o}catch(e){}
/* پرانے محفوظ کام میں نئے خانے شامل کریں */
function upgrade(){S.q=S.q||[];S.prac=S.prac||{}}
upgrade();

let tab='home',cur=null,lastDeleted=null;
const today=()=>iso(new Date());
const thisWeek=()=>S.plan.find(w=>w.date>=today())||S.plan[S.plan.length-1];
/* جمعہ گزرنے کے بعد چھ دن تک اسی خطبے کا خلاصہ اور جائزہ سامنے رہے */
function afterWeek(){const from=iso(plus(new Date(),-6)),p=S.plan.filter(w=>w.date<today()&&w.date>=from).pop();return p&&S.sermons[p.id]&&!S.done[p.id]?p:thisWeek()}

/* ---------- blocks ---------- */
const T={
 message:['مرکزی پیغام','ایک جملے میں: لوگ آج کیا یاد رکھ کر گھر جائیں؟',1],
 hamd:['حمد و صلاۃ','ابتدائی حمد و صلاۃ',1],
 hook:['آغاز','محلے کی کوئی سچی مثال یا سوال جس سے بات شروع ہو',2],
 quran:['قرآنی آیت','',2],
 tafsir:['تفسیر','اپنی منتخب تفسیر سے اقتباس لکھیں',2],
 hadith:['حدیث','اردو ترجمہ',2],
 point:['وضاحت','آیت یا حدیث کی بات اپنے سادہ الفاظ میں سمجھائیں',3],
 seerah:['سیرت / صحابہ','مستند واقعہ، حوالے کے ساتھ',2],
 practice:['عملی رہنمائی','گھر، کاروبار اور محلے میں اس پر عمل کیسے ہو؟',3],
 doubt:['شبہے کا جواب','وہ سوال جو نوجوان پوچھتے ہیں، اور اس کا جواب',2],
 ikhtilaf:['اختلافی مسئلہ','مسئلہ کیا ہے؟ ہر مکتبہِ فکر کی دلیل کیا ہے؟ منبر پر کون سا جملہ کہنا مناسب ہے؟',2],
 action:['اس ہفتے کا عمل','ایک آسان کام جو ہر شخص اس ہفتے کر سکے',1],
 summary:['خلاصہ','آخری ایک دو منٹ: پوری بات چند جملوں میں، تاکہ دیر سے آنے والے بھی پیغام لے جائیں',1],
 sher:['شعر','موضوع سے جڑا ہوا شعر',0],
 dua:['دعا','محلے اور پوری امت کے لیے دعا',1],
 arabic:['عربی خطبہ','عربی خطبے کا متن یہاں الگ رکھیں',0]};
const mk=(type,x={})=>({id:uid(),type,text:'',...x});
const verse=r=>{const [s,a]=r.split(':').map(Number);return mk('quran',{s,a,b:a})};
function skeleton(id,quick){
  const v=(S.topics[id].v||[]).map(verse);
  const l=quick?['message','hamd','hook','Q','point','practice','action','summary','dua']:['message','hamd','hook','Q','tafsir','hadith','point','seerah','practice','action','summary','dua','arabic'];
  return l.flatMap(t=>t==='Q'?(quick?v:v.slice(0,1)):[mk(t)]);
}
function openSermon(id,quick){
  cur=id;
  if(!S.sermons[id])S.sermons[id]={min:quick?15:S.profile.minutes,ok:false,blocks:skeleton(id,quick)};
  save();go('khutba');
}
const sermon=()=>S.sermons[cur];
const vref=b=>`سورۃ ${QURAN[b.s-1].n}، آیت ${ur(b.a)}${b.b>b.a?'–'+ur(b.b):''}`;
const vget=b=>QURAN[b.s-1].v.slice(b.a-1,b.b);
const vAr=b=>vget(b).map((v,i)=>v[0]+(b.b>b.a?` ﴿${(b.a+i).toString().replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d])}﴾`:'')).join(' ');
const vUr=b=>vget(b).map(v=>v[1]).join(' ');
const TR='ترجمہ: ابوالاعلیٰ مودودی';
function source(b){
  if(b.type==='quran')return `${vref(b)} — ${TR}`;
  if(b.type==='hadith')return [b.book,b.num&&'حدیث '+ur(b.num),b.grade&&'درجہ: '+b.grade,b.by].filter(Boolean).join(' — ');
  if(b.type==='tafsir')return [b.book,b.author].filter(Boolean).join(' — ');
  return b.src||'';
}
const body=b=>b.type==='quran'?vAr(b)+'\n'+vUr(b):[b.arabic,b.text].filter(Boolean).join('\n');
const count=t=>(t.match(/\S+/g)||[]).length;
const words=()=>sermon().blocks.filter(b=>b.type!=='message').reduce((n,b)=>n+count(body(b)),0);
const filled=b=>!!body(b).trim();
/* ہر کمی: [پیغام, متعلقہ حصے کی شناخت] */
function problems(s=sermon()){
  const bl=s.blocks,o=[],need=(t,m)=>{if(!bl.some(b=>b.type===t&&filled(b)))o.push([m,(bl.find(b=>b.type===t)||{}).id])};
  need('message','مرکزی پیغام لکھیں');need('quran','کم از کم ایک آیت شامل کریں');need('action','اس ہفتے کا عمل لکھیں');
  bl.forEach(b=>{
    if(!filled(b))return;
    if(b.type==='hadith'&&!(b.book&&b.num&&b.grade))o.push(['حدیث کی کتاب، نمبر اور درجہ مکمل کریں',b.id]);
    if(b.type==='tafsir'&&!(b.book&&b.author))o.push(['تفسیر کی کتاب اور مصنف لکھیں',b.id]);
    if(b.type==='seerah'&&!b.src)o.push(['سیرت کے واقعے کا حوالہ لکھیں',b.id]);
    if(b.type==='ikhtilaf'&&!b.src)o.push(['اختلافی مسئلے میں دوسرے مکتبہِ فکر کی اپنی کتاب کا حوالہ لکھیں',b.id]);
  });
  if(!s.ok)o.push(['حوالے دیکھ کر اوپر والے خانے پر نشان لگائیں']);
  return o;
}

/* مشورے: خطبہ روکتے نہیں، صرف توجہ دلاتے ہیں */
function tips(){
  const bl=sermon().blocks,o=[],by=t=>bl.filter(b=>b.type===t).map(b=>b.text||'').join(' ').trim(),own=bl.filter(b=>!['quran','hadith','tafsir','arabic'].includes(b.type)).map(b=>b.text||'').join('\n');
  if(count(by('hamd'))>60)o.push('ابتدائی عربی خطبہ لمبا ہے۔ اسے مختصر کریں تاکہ اصل بات کو وقت ملے۔');
  if(!by('summary'))o.push('آخر میں ایک دو منٹ کا خلاصہ رکھیں۔ اس وقت مسجد میں سب سے زیادہ لوگ ہوتے ہیں۔');
  const h=by('hook').replace(/\s+/g,' ').slice(0,45);
  if(h.length>=25&&Object.entries(S.sermons).some(([k,s])=>k!==cur&&s.blocks.some(b=>b.type==='hook'&&(b.text||'').replace(/\s+/g,' ').trim().slice(0,45)===h)))o.push('یہ آغاز آپ پہلے بھی استعمال کر چکے ہیں۔ اس بار نئے انداز سے شروع کریں۔');
  if((own.match(/(^|\s)میں نے(?=\s)/g)||[]).length>=4)o.push('”میں نے“ کئی بار آیا ہے۔ اپنے بارے میں بات کم رکھیں۔');
  const vs=bl.filter(b=>b.type==='quran').find(b=>Object.entries(S.sermons).some(([k,x])=>k!==cur&&!x.sample&&x.blocks.some(y=>y.type==='quran'&&y.s===b.s&&y.a===b.a)));if(vs&&!sermon().sample)o.push(`${vref(vs)} آپ کے ایک اور خطبے میں بھی ہے۔ دوبارہ لیں تو نئے پہلو سے بات کریں۔`);
  const en=[...new Set(own.match(/[A-Za-z]{3,}/g)||[])];if(en.length>=3)o.push('انگریزی الفاظ کی جگہ آسان اردو لکھیں: '+en.slice(0,5).map(esc).join('، '));
  const q=own.split(/[۔؟!\n]+/).map(x=>x.trim()).filter(x=>count(x)>=5),d=q.find((x,i)=>q.indexOf(x)!==i);if(d)o.push('یہ جملہ دہرایا گیا ہے: ”'+esc(d.slice(0,70))+'“');
  const L=q.filter(x=>count(x)>35).length;if(L)o.push(`${ur(L)} جملے بہت لمبے ہیں۔ چھوٹے جملے سننے میں آسان ہوتے ہیں۔`);
  return o;
}

/* ---------- views ---------- */
/* پانچ قدم: [صفحہ, نام, کیا کرنا ہے, بٹن] */
const PATH=[
 ['home','موضوع','اس جمعہ کا موضوع دیکھیں یا بدلیں',''],
 ['khutba','خطبہ','ایک ایک حصہ لکھیں؛ ہر حصے کی مثال ساتھ ہے','خطبہ لکھنا جاری رکھیں'],
 ['practice','مشق','بول کر دیکھیں، ریکارڈ کریں اور خود سنیں','مشق شروع کریں'],
 ['pulpit','منبر','جمعہ کے دن کی تیاری، اور بڑے حروف میں خطبہ','منبر کی تیاری کریں'],
 ['after','خلاصہ','لوگوں کو خلاصہ بھیجیں اور اپنا جائزہ لیں','خلاصہ بھیجیں']];
function progress(w){
  const s=S.sermons[w.id],g=S.guide[w.date]||{};
  return [!!s,!!s&&!problems(s).length,!!S.prac[w.date],GUIDE[0][1].every((_,j)=>g[j]),!!S.done[w.id]];
}
const active=()=>cur&&S.sermons[cur]&&S.topics[cur]?cur:S.sermons[thisWeek().id]?thisWeek().id:null;
const stepHead=(n,t,p)=>`<section><p class="kicker">قدم ${ur(n)} از ۵</p><h1>${t}</h1><p>${p}</p></section>`;
const nextStep=k=>{const i=PATH.findIndex(p=>p[0]===k);return `<button class="pri wide" data-act="tab" data-k="${k}">اگلا قدم: ${PATH[i][1]}</button>`};
const needSermon=()=>`<section class="card"><p>پہلے اس جمعہ کا خطبہ بنا لیں، پھر یہاں آئیں۔</p><button class="pri" data-act="open" data-id="${thisWeek().id}">خطبہ شروع کریں</button></section>`;
const back='<div><button class="sm" data-act="tab" data-k="home">پہلے صفحے پر واپس</button></div>';
function go(t){tab=t;render();scrollTo(0,0)}
function render(){
  const on=PATH.some(p=>p[0]===tab)?tab:'home';
  $('#nav').innerHTML=PATH.map(([k,n],i)=>`<button data-act="tab" data-k="${k}" ${k===on?'aria-current="page"':''}><span class="num">${ur(i+1)}</span>${n}</button>`).join('');
  app.innerHTML=({home,plan,khutba,practice,pulpit,after,lectures})[tab]();
  if(tab==='khutba'&&cur)stats();
  if(tab==='practice')listRec();
}
function home(){
  const w=thisWeek(),t=S.topics[w.id],d=day(w.date),n=Object.values(S.topics).filter(x=>x.p===t.p&&S.done[idOf(x)]).length;
  const alts=S.plan.filter(x=>x.date>w.date&&!S.done[x.id]&&S.topics[x.id].p!==t.p).filter((x,i,a)=>a.findIndex(y=>S.topics[y.id].p===S.topics[x.id].p)===i).slice(0,3);
  const pr=progress(w),nx=pr.indexOf(false),aw=afterWeek(),s=S.sermons[w.id];
  const main=!s?`<button class="pri" data-act="open" data-id="${w.id}">اس موضوع پر خطبہ شروع کریں</button><button data-act="quick" data-id="${w.id}">وقت کم ہے؟ مختصر خاکہ لیں</button>`
    :nx<0?'<p><b>ماشاء اللہ، اس جمعہ کے پانچوں قدم مکمل ہیں۔</b></p>'
    :nx===1?`<button class="pri" data-act="open" data-id="${w.id}">${PATH[1][3]}</button>`
    :`<button class="pri" data-act="tab" data-k="${PATH[nx][0]}">${PATH[nx][3]}</button>`;
  return `${aw!==w?`<p class="note">پچھلے جمعہ (${esc(S.topics[aw.id].t)}) کا خلاصہ اور جائزہ باقی ہے۔ <button class="sm" data-act="tab" data-k="after">ابھی کریں</button></p>`:''}
  <section class="hero"><p class="date">اس جمعہ کا موضوع · ${gText(d)} · اندازاً ${hText(d)}</p><h1>${esc(t.t)}</h1><p>${esc(t.d)}</p>
  <div class="row top">${main}</div></section>
  <section><h2>خطبہ پانچ آسان قدموں میں</h2><p class="mute">ایک وقت میں ایک قدم۔ آپ کا کام خود محفوظ ہوتا رہتا ہے۔</p>
  <ol class="path">${PATH.map((p,i)=>`<li class="${pr[i]?'ok':i===nx?'next':''}"><button ${i===1||i===0?`data-act="open" data-id="${w.id}"`:`data-act="tab" data-k="${p[0]}"`}><span class="num">${pr[i]?'✓':ur(i+1)}</span><span class="grow"><b>${p[1]}</b><span class="mute">${i?p[2]:'یہ موضوع لیں، یا نیچے سے دوسرا چنیں'}</span></span>${pr[i]?'<span class="tag">مکمل</span>':i===nx?'<span class="tag">اب یہ کریں</span>':''}</button></li>`).join('')}</ol></section>
  <section class="card"><h3>پہلی بار استعمال کر رہے ہیں؟</h3><p>پہلے ایک مکمل نمونہ دیکھ لیں۔ اس سے اندازہ ہو جائے گا کہ خطبہ کیسے بنتا ہے۔</p><button data-act="sample">نمونہ خطبہ دیکھیں</button></section>
  <details class="card"><summary>کوئی اور موضوع چاہیے؟</summary><div class="grid">${alts.map(a=>`<div class="alt"><b>${esc(S.topics[a.id].t)}</b><p class="mute">${PHASES[S.topics[a.id].p].t}</p><button class="sm" data-act="swap" data-date="${w.date}" data-id="${a.id}">یہ موضوع لیں</button></div>`).join('')}</div>
  <div class="row top"><button data-act="custom" data-date="${w.date}">اپنا موضوع لکھیں</button></div></details>
  <section><h2>مزید</h2><div class="grid"><div class="card"><b>سال بھر کے ۵۲ موضوعات</b><p class="mute">یہ جمعہ مرحلہ ${ur(t.p+1)} میں ہے: ${PHASES[t.p].t}۔ اس کے ${ur(n)} جمعے مکمل ہوئے۔</p><button class="sm" data-act="tab" data-k="plan">فہرست دیکھیں</button></div>
  <div class="card"><b>۲۳ لیکچروں کی رہنمائی</b><p class="mute">تربیتِ ائمہ کورس کے تمام لیکچروں کے اہم نکات</p><button class="sm" data-act="tab" data-k="lectures">لیکچر دیکھیں</button></div></div></section>`;
}
const idOf=t=>Object.keys(S.topics).find(k=>S.topics[k]===t);
function plan(){
  const now=thisWeek().date;
  return `${back}<section><h1>۵۲ جمعوں کا نصاب</h1><p>موضوع بدلنا، آگے پیچھے کرنا اور اپنا موضوع لکھنا آپ کے اختیار میں ہے۔</p></section>
  <p class="note">۵۲ جمعوں کی یہ تقسیم مدرسہ ڈاٹ پی کے کے عنوانات سے بنا ہوا مسودہ ہے۔ علماء کی منظوری باقی ہے۔</p>
  <section class="card">${PHASES.map((p,i)=>{const q=S.plan.filter(w=>S.topics[w.id].p===i),dn=q.filter(w=>S.done[w.id]).length;return `<div class="row"><span class="grow">${ur(i+1)}۔ ${p.t}</span><span class="mute">${ur(dn)} از ${ur(q.length)}</span></div><div class="bar"><i style="width:${q.length?dn/q.length*100:0}%"></i></div>`}).join('')}</section>
  <section class="card">${S.plan.map(w=>{const t=S.topics[w.id],d=day(w.date);return `<div class="week ${w.date===now?'now':''} ${S.done[w.id]?'done':''}"><div class="when">${gText(d)}<br>${hText(d)}</div><div class="grow"><b>${esc(t.t)}</b><p class="mute">${PHASES[t.p].t}</p></div>
  <input type="checkbox" data-ch="done" data-id="${w.id}" ${S.done[w.id]?'checked':''} aria-label="مکمل: ${esc(t.t)}"><button class="sm" data-act="change" data-date="${w.date}">بدلیں</button><button class="sm" data-act="open" data-id="${w.id}">خطبہ</button></div>`}).join('')}</section>`;
}
const F=(b,k,l,ph='')=>`<label>${l}<input data-b="${b.id}" data-f="${k}" value="${esc(b[k])}" placeholder="${ph}"></label>`;
function blockHTML(b,i,n,solo){
  const [name,ph]=T[b.type];let c='';
  if(b.type==='quran')c=`<p class="ayah" lang="ar">${esc(vAr(b))}</p><p>${esc(vUr(b))}</p><p class="src">${esc(source(b))}</p>`;
  else{
    if(b.type==='hadith')c+=`<label>عربی متن<textarea class="ayah" lang="ar" data-b="${b.id}" data-f="arabic">${esc(b.arabic)}</textarea></label>`;
    c+=`<textarea data-b="${b.id}" data-f="text" aria-label="${name}" placeholder="${ph}">${esc(b.text)}</textarea>`;
    if(b.type==='hadith')c+=`<div class="grid">${F(b,'book','کتاب اور باب')}${F(b,'num','حدیث نمبر')}${F(b,'grade','درجہ اور کس نے دیا')}${F(b,'by','مترجم')}</div>`;
    if(b.type==='tafsir')c+=`<div class="grid">${F(b,'book','تفسیر کا نام، جلد، صفحہ')}${F(b,'author','مصنف اور مکتبہِ فکر')}</div>`;
    if(['seerah','doubt','ikhtilaf','sher'].includes(b.type))c+=F(b,'src',b.type==='sher'?'شاعر':'حوالہ');if(b.type==='summary')c+=`<div><button class="sm" data-act="nexttopic" data-id="${b.id}">اگلے جمعہ کا موضوع شامل کریں</button></div>`;
  }
  if(solo)return `<div class="block" id="b-${b.id}">${c}</div>`;
  return `<article class="card block" id="b-${b.id}"><div class="row"><span class="type grow">${name}</span>
  <button class="sm" data-act="up" data-id="${b.id}" ${i?'':'disabled'} aria-label="اوپر">↑</button><button class="sm" data-act="down" data-id="${b.id}" ${i<n-1?'':'disabled'} aria-label="نیچے">↓</button><button class="sm bad" data-act="del" data-id="${b.id}">حذف</button></div>${c}</article>`;
}
function khutba(){
  if(!cur||!S.sermons[cur]||!S.topics[cur]){
    const l=Object.keys(S.sermons).filter(k=>S.topics[k]);
    return `<section><p class="kicker">قدم ۲ از ۵</p><h1>میرے خطبات</h1>${l.length?'':'<p>ابھی کوئی خطبہ نہیں بنا۔ نیچے کا بٹن دبائیں؛ ایپ ایک ایک حصہ آپ سے لکھوائے گی۔</p>'}</section>${l.map(k=>`<div class="card row"><b class="grow">${esc(S.topics[k].t)}</b><button class="sm" data-act="open" data-id="${k}">کھولیں</button></div>`).join('')}<button class="pri" data-act="open" data-id="${thisWeek().id}">اس جمعہ کا خطبہ بنائیں</button>`;
  }
  const s=sermon(),t=S.topics[cur],used=new Set(s.blocks.filter(b=>b.type==='quran').map(b=>b.s+':'+b.a)),sug=(t.v||[]).filter(r=>!used.has(r));
  const time=`<div class="row"><label>خطبہ کتنے منٹ کا ہو؟<select data-ch="min">${[5,10,15,20,25,30,40].map(m=>`<option value="${m}" ${m===s.min?'selected':''}>${ur(m)} منٹ</option>`).join('')}</select></label></div>`;
  const aud=`<label>آپ کے سامنے زیادہ تر کون ہوں گے؟<select data-ch="aud">${Object.entries(AUD).map(([k,v])=>`<option value="${k}" ${k===(S.profile.aud||'mix')?'selected':''}>${v[0]}</option>`).join('')}</select></label><p class="tip" id="audtip">${AUD[S.profile.aud||'mix'][1]}</p>`;
  const sugHTML=sug.length?`<p class="mute">اس موضوع کی مجوزہ آیات (مناسبت خود دیکھ لیں):</p><div class="row">${sug.map(r=>`<button class="sm" data-act="addv" data-r="${r}">${vref(verse(r))}</button>`).join('')}</div>`:'';
  const views=`<div class="row"><button class="sm" data-act="mode">${s.all?'ایک ایک حصہ دکھائیں':'پورا خطبہ ایک ساتھ دکھائیں'}</button><button class="sm" data-act="mine">میرے خطبات</button></div>`;
  const top=`<section><p class="kicker">قدم ۲ از ۵: خطبہ لکھیں</p><h1>${esc(t.t)}</h1>${s.all?`<p class="mute">${esc(t.d)}</p>${views}`:''}</section>
  ${s.sample?'<p class="note">یہ نمونہ ہے۔ منبر پر استعمال سے پہلے کسی عالم سے متن، ترجمے اور حوالوں کی تصدیق کرائیں۔</p>':''}`;
  const more=`<div class="row"><button class="pri" data-act="pick">قرآن سے آیت</button>${['hadith','tafsir','point','seerah','practice','doubt','ikhtilaf','sher','summary','arabic'].map(k=>`<button class="sm" data-act="add" data-k="${k}">${T[k][0]}</button>`).join('')}</div>`;
  const check=`<section class="card"><h2>آخری جانچ</h2><label class="check"><input type="checkbox" data-ch="ok" ${s.ok?'checked':''}>میں نے ہر آیت، حدیث اور واقعے کا حوالہ خود دیکھ لیا ہے</label><div id="prob"></div><div id="tips"></div></section>`;
  if(!s.all){
    const n=s.blocks.length,i=s.i=Math.min(s.i||0,n),b=s.blocks[i],nm=k=>k<n?T[s.blocks[k].type][0]:'آخری جانچ';
    const outline=`<details class="card"><summary>تمام حصے دیکھیں (${ur(s.blocks.filter(filled).length)} از ${ur(n)} لکھے گئے)</summary><div class="parts">${s.blocks.map((x,k)=>`<button class="sm" data-act="part" data-i="${k}" ${k===i?'aria-current="step"':''}><span>${filled(x)?'✓':'○'}</span> ${T[x.type][0]}</button>`).join('')}<button class="sm" data-act="part" data-i="${n}" ${i===n?'aria-current="step"':''}>آخری جانچ</button></div></details>`;
    const bar=`<div><div class="bar"><i style="width:${i/(n||1)*100}%"></i></div><p class="mute">${b?`حصہ ${ur(i+1)} از ${ur(n)}`:'تمام حصے ہو گئے'}</p></div>`;
    const prev=i?`<button data-act="part" data-i="${i-1}">پیچھے</button>`:'';
    if(!b)return `${top}${bar}<div class="stat" id="stat"></div>${check}<div class="row">${prev}</div>${nextStep('practice')}<details class="card"><summary>کوئی اور حصہ شامل کرنا ہے؟</summary>${more}</details>${outline}${views}`;
    const ex=!s.sample&&SAMPLE.blocks.find(x=>x.type===b.type&&x.text),h=HOW[b.type];
    return `${top}${bar}<section class="card block"><div class="row"><h2 class="grow">${T[b.type][0]}</h2><span class="tag">${OPT.includes(b.type)?'اختیاری':'ضروری'}</span></div>
    <p>${h[1]}</p><p class="mute">مناسب لمبائی: ${h[0]}${OPT.includes(b.type)?'۔ نہ لکھنا چاہیں تو خالی چھوڑ کر آگے بڑھیں۔':''}</p>
    ${blockHTML(b,i,n,true)}
    ${b.type==='quran'?`<div class="row"><button data-act="pick">کوئی اور آیت تلاش کریں</button></div>${sugHTML}`:''}
    <p class="tip"><b>مشورہ:</b> ${h[2]} ${lec(h[3])}</p>
    ${ex?`<details class="ex"><summary>مثال دیکھیں</summary>${ex.arabic?`<p class="ayah" lang="ar">${esc(ex.arabic)}</p>`:''}<p>${esc(ex.text)}</p>${source(ex)?`<p class="src">${esc(source(ex))}</p>`:''}<p class="mute">یہ مثال نمونہ خطبے ”سچ بولنے کی عادت“ سے ہے۔</p></details>`:''}
    <div class="row steps">${prev}<button class="pri grow" data-act="part" data-i="${i+1}">آگے: ${nm(i+1)}</button></div></section>
    ${i?'':`<section class="card block"><h3>پہلے دو باتیں طے کر لیں</h3>${time}<div>${aud}</div></section>`}${outline}${views}<div><button class="sm bad" data-act="del" data-id="${b.id}">یہ حصہ نکال دیں</button></div>`;
  }
  return `${top}${time}
  <div class="stat" id="stat"></div>
  ${s.blocks.map((b,i)=>blockHTML(b,i,s.blocks.length)).join('')}
  <section class="card"><h3>حصہ شامل کریں</h3>${more}${sugHTML}</section>
  ${check}${nextStep('practice')}`;
}
/* یہ حصے خالی رہیں تو بھی خطبہ مکمل ہے */
/* مشورہ کن لیکچروں سے ہے */
const lec=a=>`<button class="lec" data-act="tab" data-k="lectures">لیکچر ${a.map(ur).join('، ')}</button>`;
const OPT=['tafsir','hadith','seerah','doubt','ikhtilaf','sher','arabic'];
function stats(){
  if(!sermon())return;
  const s=sermon(),w=words(),m=w/S.profile.wpm,p=problems(),e=$('#stat');if(!e)return;
  const r=Math.max(1,Math.round(m)),diff=m<s.min*.8?`مزید تقریباً ${ur(Math.max(1,Math.round(s.min-m)))} منٹ کی بات کی گنجائش ہے`:m>s.min*1.15?`تقریباً ${ur(Math.max(1,Math.round(m-s.min)))} منٹ زیادہ ہے`:'وقت مناسب ہے';
  e.innerHTML=`<b>${ur(w)} الفاظ، تقریباً ${ur(r)} منٹ</b> <span class="mute">${diff}</span>`;
  $('#prob').innerHTML=p.length?`<p>یہ باقی ہے:</p><ul class="todo">${p.map(([x,id])=>`<li><span class="grow">${x}</span>${id?`<button class="sm" data-act="fix" data-id="${id}">ٹھیک کریں</button>`:''}</li>`).join('')}</ul>`:'<p class="good"><b>ماشاء اللہ، خطبہ تیار ہے۔</b></p>';
  const t=tips();$('#tips').innerHTML=t.length?`<h3>بہتری کے مشورے</h3><ul>${t.map(x=>`<li>${x}</li>`).join('')}</ul>`:'';
}
const list=a=>`<ul>${a.map(x=>`<li>${x}</li>`).join('')}</ul>`;
const fold=(t,h)=>`<details class="card"><summary>${t}</summary>${h}</details>`;
const checks=(a,ch,v)=>a.map((x,j)=>`<label class="check"><input type="checkbox" data-ch="${ch}" data-k="${j}" ${v[j]?'checked':''}>${x}</label>`).join('');
const srcNote='<p class="mute">ماخذ: مدرسہ ڈاٹ پی کے، اور دعوۃ اکیڈمی، بین الاقوامی اسلامی یونیورسٹی کے تربیتِ ائمہ کورس کے ۲۳ لیکچر۔ خلاصہ ہمارے الفاظ میں ہے۔</p>';
function practice(){
  const w=thisWeek(),id=active();
  return `${stepHead(3,'مشق کریں','جمعہ سے پہلے خطبہ ایک بار اونچی آواز میں بول کر دیکھیں۔ ریکارڈنگ صرف اسی آلے میں رہتی ہے۔')}
  <section class="card"><ol class="how"><li><b>نکات یاد کریں۔</b> پوری تقریر رٹیں نہیں، صرف ترتیب یاد رکھیں۔${id?' <button class="sm" data-act="cue">صرف نکات دکھائیں</button>':''}</li><li><b>اکیلے بول کر دیکھیں۔</b> نیچے ریکارڈنگ کا بٹن دبائیں اور خطبہ دیں۔</li><li><b>خود سنیں۔</b> جہاں اٹکیں، وہ حصہ آسان کر لیں۔</li></ol><p class="tip"><b>مشورہ:</b> پہلے اکیلے، پھر دو چار لوگوں کے سامنے مشق کریں۔ گھبراہٹ اسی سے کم ہوتی ہے۔ ${lec([18])}</p></section>
  <section class="card"><label>ریکارڈنگ کا نام<input id="recname" value="${esc('مشق: '+S.topics[id||w.id].t)}"></label><div class="timer" id="rectime">00:00</div><div class="row" style="justify-content:center"><button class="pri" data-act="rec" id="recbtn">ریکارڈنگ شروع کریں</button></div></section>
  <section><h2>میری ریکارڈنگز</h2><div id="recs"></div></section>
  ${fold('سنتے وقت کیا دیکھیں؟',list(GUIDE[1][1]))}
  ${fold('آیات کی تلاوت درست کریں',TILAWAT.map(t=>`<h3>${t[0]}</h3>${list(t[1])}`).join('')+`<p>${lec([7,10,13,14,16])}</p>`)}
  <section class="card"><label class="check"><input type="checkbox" data-ch="prac" ${S.prac[w.date]?'checked':''}>میں نے بول کر مشق کر لی ہے</label></section>
  ${nextStep('pulpit')}`;
}
function pulpit(){
  const w=thisWeek(),g=S.guide[w.date]||{},id=active();if(id)cur=id;
  return `${stepHead(4,'منبر کی تیاری','جمعہ کی صبح یہ فہرست دیکھیں، پھر منبر پر خطبہ بڑے حروف میں کھولیں۔')}
  ${id?`<section class="card"><h2>${esc(S.topics[id].t)}</h2><p class="mute">بڑے حروف، وقت کی گھڑی، اور اسکرین بند نہیں ہوتی۔</p><div class="row top"><button class="pri" data-act="minbar">منبر پر کھولیں</button><button data-act="print">پرنٹ یا PDF</button><button data-act="share" data-k="before">لوگوں کو موضوع بتائیں</button></div></section>`:needSermon()}
  <section class="card"><h2>${GUIDE[0][0]}</h2>${checks(GUIDE[0][1],'guide',g)}</section>
  <section><h2>منبر رہنما</h2><p class="mute">جس عنوان کی ضرورت ہو، اسے کھولیں۔</p></section>${GUIDE.slice(1).map(x=>fold(x[0],list(x[1]))).join('')}${srcNote}
  ${nextStep('after')}`;
}
function after(){
  const w=afterWeek(),rv=S.review[w.date]||{},has=S.sermons[w.id];if(has)cur=w.id;
  return `${stepHead(5,'جمعہ کے بعد','خلاصہ بھیجیں، سوالات سنیں، اور اپنا جائزہ لیں۔')}
  ${has?`<section class="card"><h2>خلاصہ بھیجیں</h2><p class="mute">${esc(S.topics[w.id].t)}۔ متن خود بن جاتا ہے؛ بھیجنے سے پہلے آپ اسے بدل سکتے ہیں۔</p><div class="row top"><button class="pri" data-act="share" data-k="gist">نمازیوں کے لیے خلاصہ</button><button data-act="share" data-k="family">گھر والوں کے لیے پیغام</button><button data-act="copy" data-k="full">پورا متن کاپی</button></div></section>`:needSermon()}
  <section class="card"><h2>لوگوں کے سوالات</h2><p class="mute">جو سوال لوگ پوچھیں، یہاں لکھ لیں۔ ان سے اگلے موضوعات نکلتے ہیں۔ کسی کا نام نہ لکھیں۔</p><div class="row"><input class="grow" id="qx" aria-label="سوال" placeholder="سوال لکھیں"><button data-act="addq">محفوظ کریں</button></div>${S.q.length?`<ul class="todo">${S.q.map((x,i)=>`<li><span class="grow">${esc(x)}</span><button class="sm bad" data-act="delq" data-i="${i}">ہٹائیں</button></li>`).join('')}</ul>`:''}</section>
  <section class="card"><h2>اپنا جائزہ</h2><p class="mute">یہ صرف آپ کے لیے ہے۔</p>${checks(REVIEW,'review',rv)}<label>اگلی بار کیا بہتر کروں؟<textarea data-ch="rnote">${esc(rv.note)}</textarea></label></section>
  ${has?S.done[w.id]?'<p class="good"><b>یہ جمعہ مکمل ہو چکا ہے۔</b></p>':`<button class="pri wide" data-act="finish" data-id="${w.id}">یہ جمعہ مکمل ہوا</button>`:''}`;
}
function lectures(){
  return `${back}<section><h1>۲۳ لیکچروں کی رہنمائی</h1><p>تربیتِ ائمہ کورس کے تمام لیکچر، سیکھنے کی ترتیب میں۔ ان کے مشورے خطبے کے ہر قدم میں بھی شامل ہیں۔</p></section>
  <p class="note">یہ خلاصہ ہمارے الفاظ میں ہے۔ جن روایات، ناموں اور اعداد کی علماء سے تصدیق باقی ہے، وہ شامل نہیں کیے گئے۔</p>
  ${LECTURES.map(([t,k,l],i)=>`<details class="card" ${i?'':'open'}><summary>${t} <span class="mute">(${ur(l.length)} لیکچر)</span></summary>${l.map(([n,h,q])=>`<div class="lecture"><h3>${h}</h3><p class="mute">لیکچر ${ur(n)}</p>${list(q)}</div>`).join('')}<button class="sm" data-act="tab" data-k="${k}">${k==='plan'?'موضوعات میں استعمال کریں':'اس قدم پر جائیں: '+PATH.find(p=>p[0]===k)[1]}</button></details>`).join('')}
  <p><a href="https://www.youtube.com/playlist?list=PLZsbws3T6TIegyUIvIe43EU7iXCp-Vhx1" target="_blank" rel="noopener">اصل لیکچر یوٹیوب پر سنیں</a></p>`;
}

/* ---------- Qur'an picker ---------- */
const norm=t=>t.replace(/[\u0610-\u061a\u064b-\u065f\u06d6-\u06ed\u0640]/g,'').replace(/[ٱأإآ]/g,'ا').replace(/[يىئ]/g,'ی').replace(/ك/g,'ک').replace(/[هةۃۂ]/g,'ہ').replace(/ؤ/g,'و').replace(/\s+/g,' ').trim();
let IDX=null;
function index(){if(IDX)return IDX;IDX=[];QURAN.forEach((s,i)=>s.v.forEach((v,j)=>{const a=norm(v[0]);IDX.push([i+1,j+1,a.replace(/\u0670/g,'')+' | '+a.replace(/\u0670/g,'ا')+' | '+norm(v[1])])}));return IDX}
function pick(){
  dlg.innerHTML=`<div class="row"><h2 class="grow">آیت چنیں</h2><button class="sm" data-act="close">بند کریں</button></div>
  <label>لفظ سے تلاش (اردو ترجمہ یا عربی)<input id="qs" type="search"></label><div id="qr"></div>
  <h3>یا سورہ اور آیت نمبر سے</h3><div class="grid"><label>سورہ<select id="qsu">${QURAN.map((s,i)=>`<option value="${i+1}">${ur(i+1)}۔ ${s.n}</option>`).join('')}</select></label><label>آیت سے<input id="qa" type="number" min="1" value="1"></label><label>آیت تک<input id="qb" type="number" min="1" value="1"></label></div><div id="qp"></div><button class="pri" data-act="addr">یہ آیت شامل کریں</button>`;
  const prev=()=>{const b=range();$('#qp').innerHTML=`<p class="ayah" lang="ar">${esc(vAr(b))}</p><p>${esc(vUr(b))}</p>`};
  $('#qs').oninput=e=>{const q=norm(e.target.value);const r=q.length<2?[]:index().filter(x=>x[2].includes(q));
    $('#qr').innerHTML=q.length<2?'':(r.length?`<p class="mute">${ur(r.length)} آیات ملیں${r.length>20?'؛ پہلی ۲۰ دکھائی گئی ہیں':''}</p>`:'<p>کوئی آیت نہیں ملی۔ کوئی اور لفظ آزمائیں۔</p>')+r.slice(0,20).map(x=>{const b={s:x[0],a:x[1],b:x[1]};return `<div class="res"><p class="ayah" lang="ar">${esc(vAr(b))}</p><p>${esc(vUr(b))}</p><div class="row"><span class="src grow">${vref(b)}</span><button class="sm" data-act="addv" data-r="${x[0]}:${x[1]}">شامل کریں</button></div></div>`}).join('')};
  $('#qsu').onchange=()=>{$('#qa').value=$('#qb').value=1;prev()};$('#qa').oninput=()=>{if(+$('#qb').value<+$('#qa').value)$('#qb').value=$('#qa').value;prev()};$('#qb').oninput=prev;
  prev();dlg.showModal();
}
function range(){const s=+$('#qsu').value,n=QURAN[s-1].v.length,a=Math.min(n,Math.max(1,parseInt($('#qa').value)||1)),b=Math.min(n,a+19,Math.max(a,parseInt($('#qb').value)||a));return{s,a,b}}
function insert(b){
  const l=sermon().blocks;let i=-1;
  if(b.type==='quran')l.forEach((x,k)=>{if(x.type==='quran')i=k});
  if(i<0){i=l.findIndex(x=>x.type==='action'||x.type==='dua');i=i<0?l.length-1:i-1}
  if(b.type==='arabic')i=l.length-1;
  l.splice(i+1,0,b);sermon().ok=false;sermon().i=l.indexOf(b);save();dlg.close();render();if(sermon().all)$('#b-'+b.id).scrollIntoView({block:'center'});else scrollTo(0,0);toast('شامل ہو گیا');
}

/* ---------- output ---------- */
function text(k){
  const s=sermon(),t=S.topics[cur],g=x=>(s.blocks.find(b=>b.type===x)||{}).text||'',q=s.blocks.filter(b=>b.type==='quran'),v=q[0]?`${vAr(q[0])}\n${vUr(q[0])}\n(${source(q[0])})`:'';
  const who=[S.profile.name,S.profile.mosque].filter(Boolean).join('، ');
  if(k==='before')return [`اس جمعہ کا موضوع: ${t.t}`,v,'سوچنے کی بات: '+t.d,who].filter(Boolean).join('\n\n');
  if(k==='gist')return [`خطبہ جمعہ کا خلاصہ: ${t.t}`,g('message'),v,g('summary')||g('practice'),g('action')&&'اس ہفتے کا عمل: '+g('action'),who].filter(Boolean).join('\n\n');
  if(k==='family')return [`گھر والوں کے لیے: ${t.t}`,g('message')&&'آج کی ایک بات: '+g('message'),v,g('action')&&'اس ہفتے ہم سب مل کر: '+g('action'),'کھانے پر ایک دوسرے سے پوچھیں: ہم اس پر گھر میں کیسے عمل کریں؟'].filter(Boolean).join('\n\n');
  return [t.t,...s.blocks.filter(b=>body(b).trim()).map(b=>`【${T[b.type][0]}】\n${body(b)}${source(b)?`\n(${source(b)})`:''}`),who].filter(Boolean).join('\n\n');
}
async function copy(t){
  try{await navigator.clipboard.writeText(t)}catch(e){const a=document.createElement('textarea');a.value=t;(dlg.open?dlg:document.body).append(a);a.select();document.execCommand('copy');a.remove()}
  toast('کاپی ہو گیا');
}
const cue=t=>{let o='';for(const x of (t||'').match(/[^۔؟!\n]+[۔؟!]?/g)||[]){o+=x;if(count(o)>=6)break}return o.trim()};
const cues=()=>sermon().blocks.filter(b=>body(b).trim()).map(b=>`<section><p class="lab"><b>${T[b.type][0]}</b></p>${b.type==='quran'?`<p class="ayah" lang="ar">${esc(vAr(b))}</p>`:['hadith','summary','message','arabic','sher'].includes(b.type)?(b.arabic?`<p class="ayah" lang="ar">${esc(b.arabic)}</p>`:'')+`<p style="white-space:pre-wrap">${esc(b.text)}</p>`:`<p>${esc(cue(b.text))}</p>`}${source(b)?`<p class="lab">${esc(source(b))}</p>`:''}</section>`).join('');
const secs=()=>sermon().blocks.filter(b=>body(b).trim()).map(b=>`<section><p class="lab"><b>${T[b.type][0]}</b></p>${b.type==='quran'?`<p class="ayah" lang="ar">${esc(vAr(b))}</p><p>${esc(vUr(b))}</p>`:(b.arabic?`<p class="ayah" lang="ar">${esc(b.arabic)}</p>`:'')+`<p style="white-space:pre-wrap">${esc(b.text)}</p>`}${source(b)?`<p class="src">${esc(source(b))}</p>`:''}</section>`).join('');
function doPrint(h){$('#print').innerHTML=h;document.fonts.ready.then(()=>setTimeout(()=>print(),50))}
function minbar(){
  const m=document.createElement('div');m.id='minbar';let fs=S.fs||30,t0=Date.now(),lock=null;const goal=sermon().min*60;
  m.innerHTML=`<div class="tools"><button data-m="x">بند</button><button data-m="-" aria-label="چھوٹے حروف">−</button><button data-m="+" aria-label="بڑے حروف">+</button><button data-m="c">${S.cue?'پورا متن':'صرف نکات'}</button><div class="timer">00:00</div></div><div class="txt">${S.cue?cues():secs()}</div>`;
  const size=()=>m.style.setProperty('--fs',fs+'px');size();document.body.append(m);document.body.style.overflow='hidden';
  if(navigator.wakeLock)navigator.wakeLock.request('screen').then(l=>lock=l).catch(()=>{});
  const iv=setInterval(()=>{const s=Math.floor((Date.now()-t0)/1000),c=$('.timer',m);c.textContent=mmss(s);c.style.color=s>goal?'#ff9d86':s>goal-120?'#e6c874':'';if((s===goal-120||s===goal)&&navigator.vibrate)navigator.vibrate(300)},1000);
  const end=()=>{clearInterval(iv);if(lock)lock.release();m.remove();document.body.style.overflow='';removeEventListener('keydown',key)},key=e=>{if(e.key==='Escape')end()};
  addEventListener('keydown',key);
  m.onclick=e=>{const k=e.target.dataset.m;if(k==='x')end();if(k==='+')fs=Math.min(64,fs+4);if(k==='-')fs=Math.max(20,fs-4);if(k==='c'){S.cue=!S.cue;e.target.textContent=S.cue?'پورا متن':'صرف نکات';$('.txt',m).innerHTML=S.cue?cues():secs();$('.txt',m).scrollTop=0}if(k){size();S.fs=fs;save()}};
}
const mmss=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');

/* ---------- recordings (IndexedDB) ---------- */
const db=()=>new Promise((r,j)=>{const q=indexedDB.open('kk-rec',1);q.onupgradeneeded=()=>q.result.createObjectStore('r',{keyPath:'id'});q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)});
const tx=async(m,f)=>{const d=await db();return new Promise((r,j)=>{const t=d.transaction('r',m),q=f(t.objectStore('r'));t.oncomplete=()=>r(q.result);t.onerror=t.onabort=()=>j(t.error)})};
let mr=null,recIv=null,starting=false;
async function rec(){
  if(mr){mr.stop();return}
  if(starting)return;starting=true;
  let st;try{st=await navigator.mediaDevices.getUserMedia({audio:true})}catch(e){starting=false;toast('مائیک کی اجازت نہیں ملی۔ براؤزر میں مائیک کی اجازت دیں۔');return}
  starting=false;
  const ch=[],t0=Date.now(),name=($('#recname')||{}).value||'ریکارڈنگ';mr=new MediaRecorder(st);
  mr.ondataavailable=e=>e.data.size&&ch.push(e.data);
  mr.onstop=async()=>{const type=mr.mimeType,sec=Math.round((Date.now()-t0)/1000);clearInterval(recIv);mr=null;st.getTracks().forEach(t=>t.stop());
    try{await tx('readwrite',s=>s.put({id:Date.now(),name,sec,blob:new Blob(ch,{type})}));S.prac[thisWeek().date]=true;save();toast('ریکارڈنگ محفوظ ہو گئی')}catch(e){toast('ریکارڈنگ محفوظ نہیں ہو سکی؛ جگہ کم ہے')}
    if(tab==='practice')render()};
  mr.start(1000);const show=()=>{const a=$('#rectime'),b=$('#recbtn');if(a)a.textContent=mmss(Math.floor((Date.now()-t0)/1000));if(b)b.textContent='روکیں اور محفوظ کریں'};show();recIv=setInterval(show,500);
}
let urls=[];
async function listRec(){
  const e=$('#recs');let l=[];try{l=await tx('readonly',s=>s.getAll())}catch(x){}
  if(!e.isConnected)return;urls.forEach(URL.revokeObjectURL);urls=[];
  e.innerHTML=l.length?l.reverse().map(r=>{const u=URL.createObjectURL(r.blob);urls.push(u);const x=r.blob.type.includes('mp4')?'m4a':'webm';return `<div class="card block"><b>${esc(r.name)}</b><p class="mute">${gText(new Date(r.id))}، <bdi>${mmss(r.sec)}</bdi></p><audio controls src="${u}"></audio><div class="row"><button class="sm" data-act="speed">رفتار ۱.۵</button><a href="${u}" download="khutba-${r.id}.${x}"><button class="sm" tabindex="-1">ڈاؤن لوڈ</button></a><button class="sm bad" data-act="delrec" data-id="${r.id}">حذف</button></div></div>`}).join(''):'<p class="mute">ابھی کوئی ریکارڈنگ نہیں۔</p>';
}

/* ---------- dialogs ---------- */
const head=t=>`<div class="row"><h2 class="grow">${t}</h2><button class="sm" data-act="close">بند کریں</button></div>`;
function settings(){
  const p=S.profile,I=(k,n)=>`<label>${n}<input data-p="${k}" value="${esc(p[k])}"></label>`,O=(k,n,o)=>`<label>${n}<select data-p="${k}">${o.map(([v,x])=>`<option value="${v}" ${String(v)===String(p[k])?'selected':''}>${x}</option>`).join('')}</select></label>`;
  const same=a=>[['','منتخب کریں'],...a.map(x=>[x,x])];
  dlg.innerHTML=head('ترتیبات')+`<div class="grid">${I('name','امام صاحب کا نام')}${I('mosque','مسجد')}${I('city','شہر یا محلہ')}${O('school','مکتبہِ فکر',same(['دیوبندی مکتبہِ فکر','بریلوی مکتبہِ فکر','اہلِ حدیث مکتبہِ فکر','شیعہ مکتبہِ فکر']))}${O('format','خطبے کا طریقہ',same(['اردو بیان، پھر عربی خطبہ','اردو خطبہ، عربی حمد و آیات','مکمل عربی خطبہ، اردو خلاصہ']))}${O('minutes','عام دورانیہ',[5,10,15,20,25,30,40].map(m=>[m,ur(m)+' منٹ']))}${O('wpm','بولنے کی رفتار',[[90,'آہستہ'],[110,'درمیانی'],[130,'تیز']])}${O('hijri','ہجری تاریخ کی درستگی',[[-2,'دو دن پیچھے'],[-1,'ایک دن پیچھے (پاکستان)'],[0,'سعودی کیلنڈر'],[1,'ایک دن آگے']])}</div>
  <h3>اپنا کام محفوظ رکھیں</h3><p class="mute">سب کچھ اسی براؤزر میں ہے۔ کبھی کبھی نقل ڈاؤن لوڈ کر لیں۔ ریکارڈنگز اس نقل میں شامل نہیں۔</p><div class="row"><button data-act="backup">نقل ڈاؤن لوڈ</button><button data-act="restore">نقل واپس لائیں</button></div>
  <h3>ماخذ</h3><p class="mute">قرآن کا عربی متن: QuranEnc.com۔ اردو ترجمہ: ابوالاعلیٰ مودودی، Tanzil.net۔ نصاب: madrassa.pk۔ یہ ایپ فتویٰ نہیں دیتی؛ آخری فیصلہ امام صاحب کا ہے۔</p>`;
  dlg.showModal();
}
function change(date){
  const w=S.plan.find(x=>x.date===date),t=S.topics[w.id];
  dlg.innerHTML=head('موضوع بدلیں')+`<label>عنوان<input id="ct" value="${esc(t.t)}"></label><label>تفصیل<input id="cd" value="${esc(t.d)}"></label><div class="row top"><button class="pri" data-act="rename" data-id="${w.id}">عنوان محفوظ کریں</button><button data-act="custom" data-date="${date}">بالکل نیا موضوع</button></div>
  <h3>یا کسی اور جمعہ کے موضوع سے بدل لیں</h3><label>موضوع<select id="cs">${S.plan.filter(x=>x.date!==date).map(x=>`<option value="${x.id}">${esc(S.topics[x.id].t)} (${gText(day(x.date))})</option>`).join('')}</select></label><div class="row top"><button data-act="swapsel" data-date="${date}">آپس میں بدلیں</button></div>`;
  if(!dlg.open)dlg.showModal();
}
function custom(date){
  dlg.innerHTML=head('اپنا موضوع')+`<label>عنوان<input id="nt" list="ideas" placeholder="لکھیں، یا فہرست سے چنیں"></label><datalist id="ideas">${IDEAS.map(x=>`<option value="${x}">`).join('')}</datalist><label>مختصر تفصیل<input id="nd"></label><label>مرحلہ<select id="np">${PHASES.map((p,i)=>`<option value="${i}" ${i===S.topics[S.plan.find(w=>w.date===date).id].p?'selected':''}>${p.t}</option>`).join('')}</select></label><p class="mute">یہ ${gText(day(date))} کے موجودہ موضوع کی جگہ لے گا۔</p><button class="pri" data-act="savecustom" data-date="${date}">محفوظ کریں</button>`;
  if(!dlg.open)dlg.showModal();
}
function swap(date,id){const a=S.plan.find(w=>w.date===date),b=S.plan.find(w=>w.id===id);if(b)b.id=a.id;a.id=id;save();dlg.close();render();toast('موضوع بدل گیا')}
let shareText='';
function share(k){
  dlg.innerHTML=head({before:'جمعہ سے پہلے کا پیغام',gist:'جمعہ کا خلاصہ',family:'گھر والوں کے لیے پیغام'}[k])+`<textarea id="sh" style="min-height:300px">${esc(text(k))}</textarea><div class="row top"><button class="pri" data-act="wa">WhatsApp پر بھیجیں</button><button data-act="shcopy">کاپی</button></div><p class="mute">WhatsApp کھلے گا؛ گروپ آپ خود چنیں گے۔</p>`;dlg.showModal();
}
let tt;function toast(m,undo){const t=$('#toast');(dlg.open?dlg:document.body).append(t);t.innerHTML=esc(m)+(undo?' <button class="sm" data-act="undo">واپس لائیں</button>':'');t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,undo?7000:2600)}
dlg.addEventListener('close',()=>document.body.append($('#toast')));

/* ---------- events ---------- */
const A={
 tab:d=>{if(d.k==='khutba'&&!cur)cur=S.sermons[thisWeek().id]?thisWeek().id:null;go(d.k)},
 open:d=>openSermon(d.id),quick:d=>openSermon(d.id,true),mine:()=>{cur=null;go('khutba')},
 swap:d=>swap(d.date,d.id),change:d=>change(d.date),custom:d=>custom(d.date),swapsel:d=>swap(d.date,$('#cs').value),
 rename:d=>{const v=$('#ct').value.trim();if(!v)return toast('عنوان لکھیں');S.topics[d.id].t=v;S.topics[d.id].d=$('#cd').value.trim();save();dlg.close();render()},
 savecustom:d=>{const v=$('#nt').value.trim();if(!v)return toast('عنوان لکھیں');const id='c-'+uid();S.topics[id]={p:+$('#np').value,t:v,d:$('#nd').value.trim(),v:[]};S.plan.find(w=>w.date===d.date).id=id;save();dlg.close();render();toast('موضوع محفوظ ہو گیا')},
 sample:()=>{const id='sample';if(!S.sermons[id]){S.topics[id]={...S.topics[SAMPLE.topic],t:'نمونہ: سچ بولنے کی عادت',d:'مکمل حوالوں کے ساتھ ایک مختصر نمونہ'};S.sermons[id]={min:5,ok:false,sample:true,all:true,blocks:SAMPLE.blocks.map(b=>({...b,id:uid()}))}}openSermon(id)},
 part:d=>{sermon().i=+d.i;save();render();scrollTo(0,0)},mode:()=>{const s=sermon();s.all=!s.all;save();render();scrollTo(0,0)},
 fix:d=>{const s=sermon();if(s.all)return $('#b-'+d.id).scrollIntoView({block:'center'});s.i=s.blocks.findIndex(b=>b.id===d.id);save();render();scrollTo(0,0)},
 cue:()=>{cur=active();S.cue=true;minbar()},
 addq:()=>{const v=$('#qx').value.trim();if(!v)return toast('سوال لکھیں');S.q.unshift(v);save();const y=scrollY;render();scrollTo(0,y);toast('سوال محفوظ ہو گیا')},
 delq:d=>{S.q.splice(+d.i,1);save();const y=scrollY;render();scrollTo(0,y)},
 finish:d=>{S.done[d.id]=true;save();go('home');toast('ماشاء اللہ، یہ جمعہ مکمل ہوا')},
 up:d=>move(d.id,-1),down:d=>move(d.id,1),
 del:d=>{const l=sermon().blocks,i=l.findIndex(b=>b.id===d.id);lastDeleted=[cur,i,l[i]];l.splice(i,1);save();const y=scrollY;render();scrollTo(0,y);toast('حصہ حذف ہو گیا',true)},
 undo:()=>{if(!lastDeleted)return;const [c,i,b]=lastDeleted;S.sermons[c].blocks.splice(i,0,b);lastDeleted=null;save();$('#toast').hidden=true;const y=scrollY;render();scrollTo(0,y)},
 pick,add:d=>insert(mk(d.k)),addv:d=>insert(verse(d.r)),addr:()=>insert(mk('quran',range())),
 nexttopic:d=>{const n=S.plan.filter(w=>w.date>thisWeek().date&&w.id!==cur)[0],b=sermon().blocks.find(b=>b.id===d.id);if(!n)return;const line=`ان شاء اللہ اگلے جمعہ کا موضوع ہوگا: ${S.topics[n.id].t}۔`;if((b.text||'').includes(line))return toast('پہلے سے شامل ہے');b.text=[(b.text||'').trim(),line].filter(Boolean).join('\n');sermon().ok=false;save();const y=scrollY;render();scrollTo(0,y)},
 close:()=>dlg.close(),settings,minbar,share:d=>share(d.k),copy:d=>copy(text(d.k)),
 print:()=>doPrint(`<h1>${esc(S.topics[cur].t)}</h1>${secs()}`),
 wa:()=>open('https://wa.me/?text='+encodeURIComponent($('#sh').value),'_blank','noopener'),shcopy:()=>copy($('#sh').value),
 rec,speed:(d,e)=>{const a=$('audio',e.closest('.card'));a.playbackRate=a.playbackRate===1?1.5:1;e.textContent=a.playbackRate===1?'رفتار ۱.۵':'عام رفتار'},
 delrec:async d=>{if(confirm('یہ ریکارڈنگ ہمیشہ کے لیے حذف کریں؟')){await tx('readwrite',s=>s.delete(+d.id));listRec()}},
 backup:()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download=`khutba-backup-${today()}.json`;a.click()},
 restore:()=>{const i=document.createElement('input');i.type='file';i.accept='.json';i.onchange=async()=>{try{const o=JSON.parse(await i.files[0].text());if(!o.plan||!o.topics||!o.profile)throw 0;if(!confirm('موجودہ کام کی جگہ یہ نقل آ جائے گی۔ جاری رکھیں؟'))return;S=o;upgrade();cur=null;save();dlg.close();go('home');toast('نقل واپس آ گئی')}catch(e){toast('یہ فائل درست نہیں')}};i.click()}
};
function move(id,n){const l=sermon().blocks,i=l.findIndex(b=>b.id===id);[l[i],l[i+n]]=[l[i+n],l[i]];save();render();$('#b-'+id).scrollIntoView({block:'center'})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b)A[b.dataset.act](b.dataset,b)});
document.addEventListener('input',e=>{const x=e.target,d=x.dataset;
  if(d.b){const b=sermon().blocks.find(b=>b.id===d.b);b[d.f]=x.value;if(sermon().ok&&b.type!=='message'){sermon().ok=false;const c=$('[data-ch=ok]');if(c)c.checked=false}save();stats()}
  else if(d.p){S.profile[d.p]=['minutes','wpm','hijri'].includes(d.p)?+x.value:x.value;save()}
  else if(d.ch){const w=thisWeek().date,aw=afterWeek().date;
    if(d.ch==='done'){S.done[d.id]=x.checked;save();const y=scrollY;render();scrollTo(0,y)}
    if(d.ch==='min'){sermon().min=+x.value;save();stats()}
    if(d.ch==='ok'){sermon().ok=x.checked;save();stats()}
    if(d.ch==='aud'){S.profile.aud=x.value;save();$('#audtip').textContent=AUD[x.value][1]}
    if(d.ch==='prac'){S.prac[w]=x.checked;save()}
    if(d.ch==='guide'){(S.guide[w]=S.guide[w]||{})[d.k]=x.checked;save()}
    if(d.ch==='review'){(S.review[aw]=S.review[aw]||{})[d.k]=x.checked;save()}
    if(d.ch==='rnote'){(S.review[aw]=S.review[aw]||{}).note=x.value;save()}}
});
dlg.addEventListener('close',()=>{if(tab==='home'||tab==='plan')render();else if(tab==='khutba')stats()});
const lg=$('#logo'),noLogo=()=>{const s=document.createElement('span');s.className='nologo';s.textContent='لوگو';lg.replaceWith(s)};
if(lg.complete&&!lg.naturalWidth)noLogo();else lg.onerror=noLogo;
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js');
render();
