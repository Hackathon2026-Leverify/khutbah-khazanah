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
  S={profile:{name:'',mosque:'',city:'',school:'',format:'',minutes:15,wpm:110,hijri:-1},topics:{},plan:[],done:{},sermons:{},review:{},guide:{},lesson:null};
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

let tab='home',cur=null,lastDeleted=null;
const today=()=>iso(new Date());
const thisWeek=()=>S.plan.find(w=>w.date>=today())||S.plan[S.plan.length-1];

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
 action:['اس ہفتے کا عمل','ایک آسان کام جو ہر شخص اس ہفتے کر سکے',1],
 summary:['خلاصہ','آخری ایک دو منٹ: پوری بات چند جملوں میں، تاکہ دیر سے آنے والے بھی پیغام لے جائیں',1],
 sher:['شعر','موضوع سے جڑا ہوا شعر',0],
 dua:['دعا','محلے اور پوری امت کے لیے دعا',1],
 arabic:['عربی خطبہ','عربی خطبے کا متن یہاں الگ رکھیں',0]};
const mk=(type,x={})=>({id:uid(),type,text:'',...x});
const verse=r=>{const [s,a]=r.split(':').map(Number);return mk('quran',{s,a,b:a})};
function skeleton(id,quick){
  const v=(S.topics[id].v||[]).map(verse);
  const l=quick?['message','hamd','hook','Q','point','practice','action','summary','dua']:['message','hamd','hook','Q','point','hadith','seerah','practice','action','summary','dua','arabic'];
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
function problems(){
  const bl=sermon().blocks,o=[],has=t=>bl.some(b=>b.type===t&&body(b).trim());
  if(!has('message'))o.push('مرکزی پیغام لکھیں');
  if(!has('quran'))o.push('کم از کم ایک آیت شامل کریں');
  if(!has('action'))o.push('اس ہفتے کا عمل لکھیں');
  bl.forEach(b=>{
    if(!body(b).trim())return;
    if(b.type==='hadith'&&!(b.book&&b.num&&b.grade))o.push('حدیث کی کتاب، نمبر اور درجہ مکمل کریں');
    if(b.type==='tafsir'&&!(b.book&&b.author))o.push('تفسیر کی کتاب اور مصنف لکھیں');
    if(b.type==='seerah'&&!b.src)o.push('سیرت کے واقعے کا حوالہ لکھیں');
  });
  if(!sermon().ok)o.push('حوالوں کی تصدیق پر نشان لگائیں');
  return [...new Set(o)];
}

/* مشورے: خطبہ روکتے نہیں، صرف توجہ دلاتے ہیں */
function tips(){
  const bl=sermon().blocks,o=[],by=t=>bl.filter(b=>b.type===t).map(b=>b.text||'').join(' ').trim(),own=bl.filter(b=>!['quran','hadith','tafsir','arabic'].includes(b.type)).map(b=>b.text||'').join('\n');
  if(count(by('hamd'))>60)o.push('ابتدائی عربی خطبہ لمبا ہے۔ اسے مختصر کریں تاکہ اصل بات کو وقت ملے۔');
  if(!by('summary'))o.push('آخر میں ایک دو منٹ کا خلاصہ رکھیں۔ اس وقت مسجد میں سب سے زیادہ لوگ ہوتے ہیں۔');
  const h=by('hook').replace(/\s+/g,' ').slice(0,45);
  if(h.length>=25&&Object.entries(S.sermons).some(([k,s])=>k!==cur&&s.blocks.some(b=>b.type==='hook'&&(b.text||'').replace(/\s+/g,' ').trim().slice(0,45)===h)))o.push('یہ آغاز آپ پہلے بھی استعمال کر چکے ہیں۔ اس بار نئے انداز سے شروع کریں۔');
  if((own.match(/(^|\s)میں نے(?=\s)/g)||[]).length>=4)o.push('”میں نے“ کئی بار آیا ہے۔ اپنے بارے میں بات کم رکھیں۔');
  const en=[...new Set(own.match(/[A-Za-z]{3,}/g)||[])];if(en.length>=3)o.push('انگریزی الفاظ کی جگہ آسان اردو لکھیں: '+en.slice(0,5).map(esc).join('، '));
  const q=own.split(/[۔؟!\n]+/).map(x=>x.trim()).filter(x=>count(x)>=5),d=q.find((x,i)=>q.indexOf(x)!==i);if(d)o.push('یہ جملہ دہرایا گیا ہے: ”'+esc(d.slice(0,70))+'“');
  const L=q.filter(x=>count(x)>35).length;if(L)o.push(`${ur(L)} جملے بہت لمبے ہیں۔ چھوٹے جملے سننے میں آسان ہوتے ہیں۔`);
  return o;
}

/* ---------- views ---------- */
const TABS=[['home','اس جمعہ'],['plan','۵۲ جمعے'],['khutba','خطبہ'],['practice','مشق'],['lesson','سبق']];
function go(t){tab=t;render();scrollTo(0,0)}
function render(){
  $('#nav').innerHTML=TABS.map(([k,n])=>`<button data-act="tab" data-k="${k}" ${k===tab?'aria-current="page"':''}>${n}</button>`).join('');
  app.innerHTML=({home,plan,khutba,practice,lesson})[tab]();
  if(tab==='khutba'&&cur)stats();
  if(tab==='practice')listRec();
}
function home(){
  const w=thisWeek(),t=S.topics[w.id],d=day(w.date),n=Object.values(S.topics).filter(x=>x.p===t.p&&S.done[idOf(x)]).length;
  const alts=S.plan.filter(x=>x.date>w.date&&!S.done[x.id]&&S.topics[x.id].p!==t.p).filter((x,i,a)=>a.findIndex(y=>S.topics[y.id].p===S.topics[x.id].p)===i).slice(0,3);
  return `<section class="hero"><p class="date">جمعہ، ${gText(d)} · اندازاً ${hText(d)}</p><h1>${esc(t.t)}</h1><p>${esc(t.d)}</p>
  <p>مرحلہ ${ur(t.p+1)}: ${PHASES[t.p].t}۔ اس مرحلے کے ${ur(n)} جمعے مکمل ہوئے۔</p>
  <div class="row top"><button class="pri" data-act="open" data-id="${w.id}">${S.sermons[w.id]?'خطبہ جاری رکھیں':'خطبہ تیار کریں'}</button>
  ${S.sermons[w.id]?'':`<button data-act="quick" data-id="${w.id}">جمعہ قریب ہے: ۱۵ منٹ کا خاکہ</button>`}</div></section>
  <section><h2>کوئی اور موضوع لیں</h2><div class="grid">${alts.map(a=>`<div class="card"><b>${esc(S.topics[a.id].t)}</b><p class="mute">${PHASES[S.topics[a.id].p].t}</p><button class="sm" data-act="swap" data-date="${w.date}" data-id="${a.id}">یہ موضوع لیں</button></div>`).join('')}</div>
  <div class="row top"><button data-act="custom" data-date="${w.date}">اپنا موضوع لکھیں</button><button data-act="sample">نمونہ خطبہ دیکھیں</button></div></section>`;
}
const idOf=t=>Object.keys(S.topics).find(k=>S.topics[k]===t);
function plan(){
  const now=thisWeek().date;
  return `<section><h1>۵۲ جمعوں کا نصاب</h1><p>موضوع بدلنا، آگے پیچھے کرنا اور اپنا موضوع لکھنا آپ کے اختیار میں ہے۔</p></section>
  <p class="note">۵۲ جمعوں کی یہ تقسیم مدرسہ ڈاٹ پی کے کے عنوانات سے بنا ہوا مسودہ ہے۔ علماء کی منظوری باقی ہے۔</p>
  <section class="card">${PHASES.map((p,i)=>{const q=S.plan.filter(w=>S.topics[w.id].p===i),dn=q.filter(w=>S.done[w.id]).length;return `<div class="row"><span class="grow">${ur(i+1)}۔ ${p.t}</span><span class="mute">${ur(dn)} از ${ur(q.length)}</span></div><div class="bar"><i style="width:${q.length?dn/q.length*100:0}%"></i></div>`}).join('')}</section>
  <section class="card">${S.plan.map(w=>{const t=S.topics[w.id],d=day(w.date);return `<div class="week ${w.date===now?'now':''} ${S.done[w.id]?'done':''}"><div class="when">${gText(d)}<br>${hText(d)}</div><div class="grow"><b>${esc(t.t)}</b><p class="mute">${PHASES[t.p].t}</p></div>
  <input type="checkbox" data-ch="done" data-id="${w.id}" ${S.done[w.id]?'checked':''} aria-label="مکمل: ${esc(t.t)}"><button class="sm" data-act="change" data-date="${w.date}">بدلیں</button><button class="sm" data-act="open" data-id="${w.id}">خطبہ</button></div>`}).join('')}</section>`;
}
const F=(b,k,l,ph='')=>`<label>${l}<input data-b="${b.id}" data-f="${k}" value="${esc(b[k])}" placeholder="${ph}"></label>`;
function blockHTML(b,i,n){
  const [name,ph]=T[b.type];let c='';
  if(b.type==='quran')c=`<p class="ayah" lang="ar">${esc(vAr(b))}</p><p>${esc(vUr(b))}</p><p class="src">${esc(source(b))}</p>`;
  else{
    if(b.type==='hadith')c+=`<label>عربی متن<textarea class="ayah" lang="ar" data-b="${b.id}" data-f="arabic">${esc(b.arabic)}</textarea></label>`;
    c+=`<textarea data-b="${b.id}" data-f="text" aria-label="${name}" placeholder="${ph}">${esc(b.text)}</textarea>`;
    if(b.type==='hadith')c+=`<div class="grid">${F(b,'book','کتاب اور باب')}${F(b,'num','حدیث نمبر')}${F(b,'grade','درجہ اور کس نے دیا')}${F(b,'by','مترجم')}</div>`;
    if(b.type==='tafsir')c+=`<div class="grid">${F(b,'book','تفسیر کا نام، جلد، صفحہ')}${F(b,'author','مصنف اور مکتبۂ فکر')}</div>`;
    if(['seerah','doubt','sher'].includes(b.type))c+=F(b,'src',b.type==='sher'?'شاعر':'حوالہ');if(b.type==='summary')c+=`<div><button class="sm" data-act="nexttopic" data-id="${b.id}">اگلے جمعہ کا موضوع شامل کریں</button></div>`;
  }
  return `<article class="card block" id="b-${b.id}"><div class="row"><span class="type grow">${name}</span>
  <button class="sm" data-act="up" data-id="${b.id}" ${i?'':'disabled'} aria-label="اوپر">↑</button><button class="sm" data-act="down" data-id="${b.id}" ${i<n-1?'':'disabled'} aria-label="نیچے">↓</button><button class="sm bad" data-act="del" data-id="${b.id}">حذف</button></div>${c}</article>`;
}
function khutba(){
  if(!cur||!S.sermons[cur]||!S.topics[cur]){
    const l=Object.keys(S.sermons).filter(k=>S.topics[k]);
    return `<section><h1>میرے خطبات</h1>${l.length?'':'<p>ابھی کوئی خطبہ نہیں بنا۔</p>'}</section>${l.map(k=>`<div class="card row"><b class="grow">${esc(S.topics[k].t)}</b><button class="sm" data-act="open" data-id="${k}">کھولیں</button></div>`).join('')}<button class="pri" data-act="open" data-id="${thisWeek().id}">اس جمعہ کا خطبہ بنائیں</button>`;
  }
  const s=sermon(),t=S.topics[cur],used=new Set(s.blocks.filter(b=>b.type==='quran').map(b=>b.s+':'+b.a)),sug=(t.v||[]).filter(r=>!used.has(r));
  return `<section><button class="sm" data-act="mine">تمام خطبات</button><h1>${esc(t.t)}</h1><p class="mute">${esc(t.d)}</p>
  <div class="row"><label>مطلوبہ وقت<select data-ch="min">${[5,10,15,20,25,30,40].map(m=>`<option value="${m}" ${m===s.min?'selected':''}>${ur(m)} منٹ</option>`).join('')}</select></label></div></section>
  ${s.sample?'<p class="note">یہ نمونہ ہے۔ منبر پر استعمال سے پہلے کسی عالم سے متن، ترجمے اور حوالوں کی تصدیق کرائیں۔</p>':''}
  <details class="card"><summary>تیاری کے پانچ مراحل <span class="mute" id="stepn">${ur((s.steps||[]).filter(Boolean).length)} از ۵</span></summary>${STEPS.map((x,i)=>`<label class="check"><input type="checkbox" data-ch="step" data-k="${i}" ${(s.steps||[])[i]?'checked':''}><span><b>${x[0]}</b><br><span class="mute">${x[1]}</span></span></label>`).join('')}</details>
  <div class="stat" id="stat"></div>
  ${s.blocks.map((b,i)=>blockHTML(b,i,s.blocks.length)).join('')}
  <section class="card"><h3>حصہ شامل کریں</h3><div class="row"><button class="pri" data-act="pick">قرآن سے آیت</button>${['hadith','tafsir','point','seerah','practice','doubt','sher','summary','arabic'].map(k=>`<button class="sm" data-act="add" data-k="${k}">${T[k][0]}</button>`).join('')}</div>
  ${sug.length?`<p class="mute">مجوزہ آیات (مناسبت خود دیکھ لیں):</p><div class="row">${sug.map(r=>`<button class="sm" data-act="addv" data-r="${r}">${vref(verse(r))}</button>`).join('')}</div>`:''}</section>
  <section class="card"><h2>تیاری مکمل ہے؟</h2><label class="check"><input type="checkbox" data-ch="ok" ${s.ok?'checked':''}>میں نے ہر آیت، حدیث اور واقعے کا حوالہ خود دیکھ لیا ہے</label><div id="prob"></div><div id="tips"></div></section>
  <section class="card"><h2>استعمال کریں</h2><div class="row"><button class="pri" data-act="minbar">منبر موڈ</button><button data-act="print">پرنٹ یا PDF</button><button data-act="copy" data-k="full">پورا متن کاپی</button></div>
  <h3>لوگوں کو بھیجیں</h3><div class="row"><button data-act="share" data-k="before">جمعہ سے پہلے کا پیغام</button><button data-act="share" data-k="gist">جمعہ کے بعد کا خلاصہ</button></div></section>`;
}
function stats(){
  const s=sermon(),w=words(),m=w/S.profile.wpm,p=problems(),e=$('#stat');if(!e)return;
  const r=Math.max(1,Math.round(m)),diff=m<s.min*.8?`مزید تقریباً ${ur(Math.max(1,Math.round(s.min-m)))} منٹ کا مواد چاہیے`:m>s.min*1.15?`تقریباً ${ur(Math.max(1,Math.round(m-s.min)))} منٹ زیادہ ہے`:'وقت مناسب ہے';
  e.innerHTML=`<b>${ur(w)} الفاظ، تقریباً ${ur(r)} منٹ</b> <span class="mute">${diff}</span>`;
  $('#prob').innerHTML=p.length?`<p>یہ باقی ہے:</p><ul>${p.map(x=>`<li>${x}</li>`).join('')}</ul>`:'<p><b>خطبہ تیار ہے۔</b></p>';
  const t=tips();$('#tips').innerHTML=t.length?`<h3>بہتری کے مشورے</h3><ul>${t.map(x=>`<li>${x}</li>`).join('')}</ul>`:'';
}
function practice(){
  const w=thisWeek(),rv=S.review[w.date]||{},g=S.guide[w.date]||{};
  return `<section><h1>مشق اور ریکارڈنگ</h1><p>جمعہ سے پہلے خطبہ ریکارڈ کریں اور خود سنیں۔ ریکارڈنگ صرف اسی آلے میں رہتی ہے۔</p></section>
  <section class="card"><label>ریکارڈنگ کا نام<input id="recname" value="${esc('مشق: '+S.topics[cur&&S.topics[cur]?cur:w.id].t)}"></label><div class="timer" id="rectime">00:00</div><div class="row" style="justify-content:center"><button class="pri" data-act="rec" id="recbtn">ریکارڈنگ شروع کریں</button></div></section>
  <section><h2>میری ریکارڈنگز</h2><div id="recs"></div></section>
  <section><h1>منبر رہنما</h1><div class="grid">${GUIDE.map((s,i)=>`<div class="card"><h3>${s[0]}</h3>${i===0?s[1].map((x,j)=>`<label class="check"><input type="checkbox" data-ch="guide" data-k="${j}" ${g[j]?'checked':''}>${x}</label>`).join(''):`<ul>${s[1].map(x=>`<li>${x}</li>`).join('')}</ul>`}</div>`).join('')}</div><p class="mute">ماخذ: مدرسہ ڈاٹ پی کے، اور دعوۃ اکیڈمی، بین الاقوامی اسلامی یونیورسٹی کے تربیتِ ائمہ و خطباء کورس میں حافظ محمد ظہیر کے لیکچر۔ خلاصہ ہمارے الفاظ میں ہے۔</p></section>
  <section class="card"><h2>جمعہ کے بعد اپنا جائزہ</h2><p class="mute">یہ صرف آپ کے لیے ہے۔</p>${REVIEW.map((x,j)=>`<label class="check"><input type="checkbox" data-ch="review" data-k="${j}" ${rv[j]?'checked':''}>${x}</label>`).join('')}<label>اگلی بار کیا بہتر کروں؟<textarea data-ch="rnote">${esc(rv.note)}</textarea></label></section>`;
}

/* ---------- TPACK ---------- */
const TECH={takhti:'تختی اور کتاب',board:'وائٹ بورڈ',audio:'آڈیو',proj:'پروجیکٹر',net:'انٹرنیٹ'};
const TUSE={takhti:'اہم الفاظ اور خلاصہ تختی پر لکھیں؛ طلبہ کتاب سے ملائیں',board:'بورڈ پر نقشہ یا خاکہ بنائیں؛ طلبہ آ کر مکمل کریں',audio:'درست تلفظ یا مختصر بیان سنائیں، پھر طلبہ دہرائیں',proj:'خاکہ یا تصویر دکھائیں؛ ہر سلائیڈ پر ایک سوال پوچھیں',net:'استاد پہلے سے جانچا ہوا مستند مواد دکھائیں؛ طلبہ حوالہ نوٹ کریں'};
const PED={sawal:['سوال جواب','ہر نکتے کے بعد دو سوال پوچھیں'],takrar:['مطالعہ اور تکرار','طلبہ جوڑوں میں سبق ایک دوسرے کو سنائیں'],group:['گروہی سرگرمی','چار چار طلبہ کے گروہ ایک مثال حل کریں'],demo:['عملی مظاہرہ','استاد کر کے دکھائے، پھر طلبہ باری باری کریں']};
const PRE={fiqh:{subject:'فقہ',level:'درجہ اولیٰ',topic:'وضو کے فرائض',ped:'demo',tech:'takhti'},hifz:{subject:'حفظ',level:'حفظ کلاس',topic:'سورۃ الملک، آیات ۱ تا ۵',ped:'takrar',tech:'audio'},math:{subject:'ریاضی',level:'جماعت پنجم',topic:'کسور کا تعارف',ped:'group',tech:'board'}};
const LD={subject:'',level:'',topic:'',mins:40,size:25,tech:'takhti',ped:'sawal',assess:'زبانی سوالات',out:''};
function lesson(){
  const l=S.lesson||(S.lesson={...LD}),I=(k,n,t='text')=>`<label>${n}<input type="${t}" data-l="${k}" value="${esc(l[k])}"></label>`,O=(k,n,o)=>`<label>${n}<select data-l="${k}">${o.map(([v,x])=>`<option value="${v}" ${v===l[k]?'selected':''}>${x}</option>`).join('')}</select></label>`;
  return `<section><h1>TPACK سبق منصوبہ ساز</h1><p>مضمون، طریقۂ تدریس اور دستیاب وسائل کو ملا کر سبق کا خاکہ بنائیں۔ صرف تختی اور کتاب سے بھی مکمل سبق بنتا ہے۔</p>
  <div class="row top"><button class="pri" data-act="fromfri">اس جمعہ کے موضوع سے سبق</button><button class="sm" data-act="pre" data-k="fiqh">فقہ کی مثال</button><button class="sm" data-act="pre" data-k="hifz">حفظ کی مثال</button><button class="sm" data-act="pre" data-k="math">ریاضی کی مثال</button></div></section>
  <section class="card"><div class="grid">${I('subject','مضمون یا کتاب')}${I('level','درجہ یا جماعت')}${I('topic','موضوع')}${I('mins','وقت (منٹ)','number')}${I('size','طلبہ کی تعداد','number')}${O('tech','دستیاب وسائل',Object.entries(TECH))}${O('ped','طریقۂ تدریس',Object.entries(PED).map(([k,v])=>[k,v[0]]))}${O('assess','جائزہ',['زبانی سوالات','تحریری مشق','عملی مظاہرہ','سبق سنانا'].map(x=>[x,x]))}</div><div class="row top"><button class="pri" data-act="mklesson">سبق کا خاکہ بنائیں</button></div></section>
  ${l.out?`<section class="card"><h2>سبق کا خاکہ</h2><p class="mute">آپ اس میں تبدیلی کر سکتے ہیں۔</p><textarea id="lout" data-l="out" style="min-height:560px">${esc(l.out)}</textarea><div class="row top"><button data-act="lcopy">کاپی</button><button data-act="lprint">پرنٹ یا PDF</button></div></section>`:''}`;
}
function makeLesson(l){
  const M=Math.min(180,Math.max(10,+l.mins||40)),N=Math.max(1,+l.size||1),p=PED[l.ped],parts=[.12,.3,.28,.18].map(x=>Math.max(1,Math.round(M*x)));parts.push(Math.max(1,M-parts.reduce((a,b)=>a+b)));
  let at=0;const st=['آغاز: پچھلا سبق یاد کرائیں اور ایک سوال سے موضوع شروع کریں','تدریس: '+TUSE[l.tech],`سرگرمی (${p[0]}): ${p[1]}`,`جائزہ (${l.assess}): ہر طالب علم سے کم از کم ایک جواب یا عمل لیں`,'خلاصہ اور گھر کا کام'].map((x,i)=>{const r=`${ur(at)} تا ${ur(at+=parts[i])} منٹ — ${x}`;return r}).join('\n');
  return `سبق کا منصوبہ: ${l.topic}
مضمون: ${l.subject||'—'} | درجہ: ${l.level||'—'} | وقت: ${ur(M)} منٹ | طلبہ: ${ur(N)}

مقصد
سبق کے آخر تک طلبہ «${l.topic}» اپنے الفاظ میں بیان کر سکیں اور ایک مثال دے سکیں۔

سبق کے مراحل
${st}

TPACK کے سات حصے
CK (مضمون کا علم): «${l.topic}» کے بنیادی نکات، ${l.subject||'کتاب'} کے اصل متن سے
PK (تدریس کا علم): ${p[0]}
TK (وسائل کا علم): ${TECH[l.tech]}
PCK (مضمون + تدریس): «${l.topic}» کو ${p[0]} کے ذریعے سمجھائیں؛ عام غلطی پہلے سے نوٹ کریں
TCK (مضمون + وسائل): ${TUSE[l.tech]}
TPK (تدریس + وسائل): ${p[1]}، اور اس میں ${TECH[l.tech]} سے مدد لیں
TPACK (سب مل کر): ${TECH[l.tech]} کی مدد سے ${p[0]} کروائیں تاکہ طلبہ «${l.topic}» خود بیان یا عمل کر کے دکھائیں

کمزور طلبہ
سبق کو دو چھوٹے حصوں میں بانٹیں اور ایک تیز طالب علم ساتھ بٹھائیں۔

تیز طلبہ
ایک نئی مثال خود بنائیں اور جماعت کو سمجھائیں۔

گھر کا کام
گھر میں کسی کو «${l.topic}» سمجھائیں اور تین جملے لکھ کر لائیں۔`;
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
  l.splice(i+1,0,b);sermon().ok=false;save();dlg.close();render();$('#b-'+b.id).scrollIntoView({block:'center'});toast('شامل ہو گیا');
}

/* ---------- output ---------- */
function text(k){
  const s=sermon(),t=S.topics[cur],g=x=>(s.blocks.find(b=>b.type===x)||{}).text||'',q=s.blocks.filter(b=>b.type==='quran'),v=q[0]?`${vAr(q[0])}\n${vUr(q[0])}\n(${source(q[0])})`:'';
  const who=[S.profile.name,S.profile.mosque].filter(Boolean).join('، ');
  if(k==='before')return [`اس جمعہ کا موضوع: ${t.t}`,v,'سوچنے کی بات: '+t.d,who].filter(Boolean).join('\n\n');
  if(k==='gist')return [`خطبہ جمعہ کا خلاصہ: ${t.t}`,g('message'),v,g('summary')||g('practice'),g('action')&&'اس ہفتے کا عمل: '+g('action'),who].filter(Boolean).join('\n\n');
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
    try{await tx('readwrite',s=>s.put({id:Date.now(),name,sec,blob:new Blob(ch,{type})}));toast('ریکارڈنگ محفوظ ہو گئی')}catch(e){toast('ریکارڈنگ محفوظ نہیں ہو سکی؛ جگہ کم ہے')}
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
  dlg.innerHTML=head('ترتیبات')+`<div class="grid">${I('name','امام صاحب کا نام')}${I('mosque','مسجد')}${I('city','شہر یا محلہ')}${O('school','مکتبۂ فکر',same(['دیوبندی مکتبۂ فکر','بریلوی مکتبۂ فکر','اہلِ حدیث مکتبۂ فکر','شیعہ مکتبۂ فکر']))}${O('format','خطبے کا طریقہ',same(['اردو بیان، پھر عربی خطبہ','اردو خطبہ، عربی حمد و آیات','مکمل عربی خطبہ، اردو خلاصہ']))}${O('minutes','عام دورانیہ',[5,10,15,20,25,30,40].map(m=>[m,ur(m)+' منٹ']))}${O('wpm','بولنے کی رفتار',[[90,'آہستہ'],[110,'درمیانی'],[130,'تیز']])}${O('hijri','ہجری تاریخ کی درستگی',[[-2,'دو دن پیچھے'],[-1,'ایک دن پیچھے (پاکستان)'],[0,'سعودی کیلنڈر'],[1,'ایک دن آگے']])}</div>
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
  dlg.innerHTML=head('اپنا موضوع')+`<label>عنوان<input id="nt"></label><label>مختصر تفصیل<input id="nd"></label><label>مرحلہ<select id="np">${PHASES.map((p,i)=>`<option value="${i}" ${i===S.topics[S.plan.find(w=>w.date===date).id].p?'selected':''}>${p.t}</option>`).join('')}</select></label><p class="mute">یہ ${gText(day(date))} کے موجودہ موضوع کی جگہ لے گا۔</p><button class="pri" data-act="savecustom" data-date="${date}">محفوظ کریں</button>`;
  if(!dlg.open)dlg.showModal();
}
function swap(date,id){const a=S.plan.find(w=>w.date===date),b=S.plan.find(w=>w.id===id);if(b)b.id=a.id;a.id=id;save();dlg.close();render();toast('موضوع بدل گیا')}
let shareText='';
function share(k){
  dlg.innerHTML=head(k==='before'?'جمعہ سے پہلے کا پیغام':'جمعہ کے بعد کا خلاصہ')+`<textarea id="sh" style="min-height:300px">${esc(text(k))}</textarea><div class="row top"><button class="pri" data-act="wa">WhatsApp پر بھیجیں</button><button data-act="shcopy">کاپی</button></div><p class="mute">WhatsApp کھلے گا؛ گروپ آپ خود چنیں گے۔</p>`;dlg.showModal();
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
 sample:()=>{const id='sample';if(!S.sermons[id]){S.topics[id]={...S.topics[SAMPLE.topic],t:'نمونہ: سچ بولنے کی عادت',d:'مکمل حوالوں کے ساتھ ایک مختصر نمونہ'};S.sermons[id]={min:5,ok:false,sample:true,blocks:SAMPLE.blocks.map(b=>({...b,id:uid()}))}}openSermon(id)},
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
 pre:d=>{S.lesson={...LD,...PRE[d.k]};S.lesson.out=makeLesson(S.lesson);save();render()},
 fromfri:()=>{const t=S.topics[thisWeek().id];S.lesson={...S.lesson,subject:S.lesson.subject||'اسلامیات',topic:t.t};S.lesson.out=makeLesson(S.lesson);save();render()},
 mklesson:()=>{if(!S.lesson.topic.trim())return toast('موضوع لکھیں');S.lesson.out=makeLesson(S.lesson);save();render();$('#lout').scrollIntoView()},
 lcopy:()=>copy(S.lesson.out),lprint:()=>doPrint(`<div style="white-space:pre-wrap">${esc(S.lesson.out)}</div>`),
 backup:()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download=`khutba-backup-${today()}.json`;a.click()},
 restore:()=>{const i=document.createElement('input');i.type='file';i.accept='.json';i.onchange=async()=>{try{const o=JSON.parse(await i.files[0].text());if(!o.plan||!o.topics||!o.profile)throw 0;if(!confirm('موجودہ کام کی جگہ یہ نقل آ جائے گی۔ جاری رکھیں؟'))return;S=o;cur=null;save();dlg.close();go('home');toast('نقل واپس آ گئی')}catch(e){toast('یہ فائل درست نہیں')}};i.click()}
};
function move(id,n){const l=sermon().blocks,i=l.findIndex(b=>b.id===id);[l[i],l[i+n]]=[l[i+n],l[i]];save();render();$('#b-'+id).scrollIntoView({block:'center'})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b)A[b.dataset.act](b.dataset,b)});
document.addEventListener('input',e=>{const x=e.target,d=x.dataset;
  if(d.b){const b=sermon().blocks.find(b=>b.id===d.b);b[d.f]=x.value;if(sermon().ok&&b.type!=='message'){sermon().ok=false;const c=$('[data-ch=ok]');if(c)c.checked=false}save();stats()}
  else if(d.l){S.lesson[d.l]=x.value;save()}
  else if(d.p){S.profile[d.p]=['minutes','wpm','hijri'].includes(d.p)?+x.value:x.value;save()}
  else if(d.ch){const w=thisWeek().date;
    if(d.ch==='done'){S.done[d.id]=x.checked;save();const y=scrollY;render();scrollTo(0,y)}
    if(d.ch==='min'){sermon().min=+x.value;save();stats()}
    if(d.ch==='ok'){sermon().ok=x.checked;save();stats()}
    if(d.ch==='step'){const s=sermon();(s.steps=s.steps||[])[d.k]=x.checked;save();$('#stepn').textContent=ur(s.steps.filter(Boolean).length)+' از ۵'}
    if(d.ch==='guide'){(S.guide[w]=S.guide[w]||{})[d.k]=x.checked;save()}
    if(d.ch==='review'){(S.review[w]=S.review[w]||{})[d.k]=x.checked;save()}
    if(d.ch==='rnote'){(S.review[w]=S.review[w]||{}).note=x.value;save()}}
});
dlg.addEventListener('close',()=>{if(tab==='home'||tab==='plan')render();else if(tab==='khutba')stats()});
const lg=$('#logo'),noLogo=()=>{const s=document.createElement('span');s.className='nologo';s.textContent='لوگو';lg.replaceWith(s)};
if(lg.complete&&!lg.naturalWidth)noLogo();else lg.onerror=noLogo;
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js');
render();
