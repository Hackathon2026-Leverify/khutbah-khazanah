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
function makePlan(start=nextFriday()){
  const days=Array.from({length:52},(_,i)=>plus(start,i*7)),slot=Array(52).fill(null);
  const anchor=(id,test)=>{const i=days.findIndex((d,k)=>!slot[k]&&test(hijri(d)));if(i>=0)slot[i]=id};
  anchor('5-3',h=>h.m===3);anchor('5-4',h=>h.m===9);anchor('5-5',h=>h.m===12&&h.d<=10);
  const rest=[];
  PHASES.forEach((p,i)=>{const ids=p.topics.map((_,j)=>i+'-'+j).filter(x=>!slot.includes(x));ids.forEach((id,j)=>rest.push([(j+.5)/ids.length+i*.001,id]))});
  rest.sort((a,b)=>a[0]-b[0]);
  return days.map((d,i)=>({date:iso(d),id:slot[i]||rest.shift()[1]}));
}
let storeOK=true;
function save(){if(window.earn)earn();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){if(storeOK)toast('محفوظ نہیں ہو سکا؛ براؤزر کی جگہ دیکھیں');storeOK=false}}
fresh();
try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&o.plan)S=o}catch(e){}
/* پرانے محفوظ کام میں نئے خانے شامل کریں */
function upgrade(){S.learn=S.learn||{};S.ex=S.ex||{};S.opt=S.opt||{len:'full',off:{}};S.earn=S.earn||{};S.q=S.q||[];S.prac=S.prac||{};S.books=S.books||{};S.mybooks=S.mybooks||[];S.ar=(S.ar||[]).map(x=>x.t1!=null?x:{id:x.id,name:x.name,src:'',t1:[x.hamd,x.salat,x.taq,x.had,x.mau].filter(Boolean).join('\n'),t2:[x.hamd,x.salat,x.loc].filter(Boolean).join('\n')});S.vers=S.vers||{}}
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
 sharh:['شرحِ حدیث','اپنی منتخب شرح سے حدیث کا مطلب لکھیں',2],
 book:['کتاب سے اقتباس','اپنی کسی بھی منتخب کتاب سے اقتباس',2],
 common:['مشترکہ بنیاد','وہ بات جس پر سب مسلمان متفق ہیں',2],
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
const ORDER=['message','hamd','hook','quran','tafsir','hadith','point','seerah','practice','action','summary','dua','arabic'];
function skeleton(id){const v=(S.topics[id].v||[]).map(verse);return ORDER.flatMap(t=>t==='quran'?v.slice(0,1):[mk(t)])}
function openSermon(id,full){
  if(!S.sermons[id]&&!S.profile.school&&!S.skip)return setup(id,full);
  cur=id;const s=S.sermons[id];
  if(full)return fillSermon(id);
  if(!s)S.sermons[id]={min:S.profile.minutes,ok:false,blocks:assemble(skeleton(id))};
  save();go('khutba');
}

/* ---------- چند سیکنڈ میں مکمل خطبہ ---------- */
/* موضوع کا نمبر؛ اپنے موضوع کے لیے امام صاحب قریب ترین موضوع چنتے ہیں */
const ALLT=PHASES.flatMap((p,i)=>p.topics.map((t,j)=>({id:i+'-'+j,t:t[0],d:t[1],v:t[2]})));
const readyIx=id=>{const k=S.topics[id].like;return ALLT.findIndex(x=>x.id===(k||(id==='sample'?'':id)))};
function nearest(t){const w=x=>new Set(norm(x).split(/[^\u0621-\u06d3]+/).filter(y=>y.length>2)),a=w(t.t+' '+(t.d||''));let bi=0,bn=-1;ALLT.forEach((x,i)=>{const R=READY[i],n=[...w(x.t)].filter(y=>a.has(y)).length*3+[...w(x.d+' '+R.m)].filter(y=>a.has(y)).length;if(n>bn){bn=n;bi=i}});return ALLT[bi].id}
/* تیار حصے۔ حدیث کا عربی متن اور ابن کثیر کا اقتباس کتاب سے ہے؛ باقی اردو ایپ کی ہے */
function readyParts(i,date){
  const R=READY[i],sh=code()==='s',P=S.opt,short=P.len==='short',hs=(sh?[R.f,R.s]:[R.s,R.f]).filter(h=>srcOn('hadith',h[0]===R.f[0]?TXTB[2][1]:h[0])).slice(0,short?1:2),ref=R.ik[0],vs=[ref,...ALLT[i].v.filter(x=>x!==ref)].slice(0,short?1:3),ag=arFrom(),ar=ag?arPick(date,ag):null,o={
    message:[{text:R.m}],hamd:[{text:HAMD}],hook:[{text:'محترم بھائیو! '+R.h}],quran:vs.map(verse),
    hadith:hs.map(h=>({book:h[0],num:h[1],grade:h===R.f?'عالم سے تصدیق کریں':'صحیح',arabic:h[2],text:h[3],own:1})),
    point:[{text:R.p}],practice:[{text:'اب سوچیں کہ اس پر عمل کیسے ہو۔ '+R.k}],action:[{text:R.c}],
    summary:[{text:`آج کی بات کا خلاصہ یہ ہے: ${R.m}\nاس ہفتے کا ہمارا کام یہ ہے: ${R.c}\nاللہ تعالیٰ ہمیں سننے سے زیادہ عمل کی توفیق دے۔`}],dua:[{text:R.d}],
    arabic:ar?[{text:arJoin(ar[0].a,ar[1].a),src:ar[0].s}]:[]};
  if(!P.own)OWNW.forEach(k=>delete o[k]);if(!ar)delete o.arabic;
  if(!short&&srcOn('tafsir',IKN))o.tafsir=[{book:IKN,author:IKA,page:vref(vs.length?verse(ref):{}),text:R.ik[1]}];
  Object.keys(P.off).forEach(k=>{if(P.off[k])delete o[k]});if(!hs.length)delete o.hadith;
  return o;
}
const HAMD='الحمد للہ رب العالمین، والصلاۃ والسلام علیٰ سیدنا محمد وعلیٰ آلہ اجمعین۔ اما بعد!',IKN='تفسیر ابن کثیر (اردو)',IKA='ابن کثیرؒ، ترجمہ محمد جوناگڑھیؒ';
const copyOf=x=>JSON.parse(JSON.stringify(x));
function keepVersion(n){const s=sermon(),l=S.vers[cur]=S.vers[cur]||[];l.unshift({n,d:Date.now(),min:s.min,blocks:copyOf(s.blocks)})}
/* صرف خالی حصے بھرے جاتے ہیں؛ امام صاحب کا لکھا ہوا متن کبھی نہیں بدلتا */
function fillSermon(id){
  const i=readyIx(id);if(i<0)return askLike(id);
  cur=id;const w=S.plan.find(x=>x.id===id),o=readyParts(i,w?w.date:thisWeek().date),isNew=!S.sermons[id];
  if(isNew)S.sermons[id]={min:S.profile.minutes,ok:false,all:true,blocks:ORDER.flatMap(t=>(o[t]||[]).map(x=>x.id?x:mk(t,x)))};
  else{const s=sermon(),had=s.blocks.some(filled);if(had)keepVersion('خالی حصے بھرنے سے پہلے');
    ORDER.forEach((t,k)=>{const l=s.blocks,x=o[t];if(!x||l.some(b=>b.type===t&&filled(b)))return;const e=l.find(b=>b.type===t);
      if(e)return Object.assign(e,{bk:'',src:'',keep:false},x[0]);
      let at=-1;l.forEach((b,n)=>{const q=ORDER.indexOf(b.type);if(q>=0&&q<k)at=n});l.splice(at+1,0,...x.map(y=>y.id?y:mk(t,y)))});
    if(!had)s.all=true;s.ok=false;s.i=0}
  sermon().ready=true;if(isNew)sermon().strict=!S.opt.own;if(isNew)sermon().sig=JSON.stringify(sermon().blocks);save();go('result');toast(isNew?'مکمل خطبہ تیار ہے؛ اب پڑھ کر دیکھ لیں':'خالی حصے بھر گئے؛ آپ کا لکھا ہوا ویسے ہی ہے');
}
const blanks=()=>Object.keys(readyIx(cur)<0?{message:1,quran:1,action:1}:readyParts(readyIx(cur),thisWeek().date)).filter(t=>!sermon().blocks.some(b=>b.type===t&&filled(b)));
function askLike(id){dlg.innerHTML=head('قریب ترین موضوع چنیں')+`<p>”${esc(S.topics[id].t)}“ آپ کا اپنا موضوع ہے۔ نیچے والا تیار خطبہ اس کے قریب لگتا ہے؛ چاہیں تو بدل لیں۔ خطبہ بننے کے بعد ہر لفظ بدلا جا سکتا ہے۔</p><label>تیار خطبہ<select id="lk">${ALLT.map(x=>`<option value="${x.id}" ${x.id===nearest(S.topics[id])?'selected':''}>${esc(x.t)}</option>`).join('')}</select></label><button class="pri" data-act="setlike" data-id="${id}">مکمل خطبہ تیار کریں</button>`;if(!dlg.open)dlg.showModal()}

/* ---------- کتابوں کے متن: ضرورت پر لائے جاتے ہیں ---------- */
const DATA={},WAIT={};
window.LOADED=(k,v)=>{DATA[k]=v};
const load=(k,f)=>DATA[k]?Promise.resolve(DATA[k]):WAIT[k]=WAIT[k]||new Promise((ok,no)=>{const e=document.createElement('script');e.src='data/'+f;e.onload=()=>{e.remove();DATA[k]?ok(DATA[k]):no()};e.onerror=()=>{e.remove();delete WAIT[k];toast('کتاب نہیں کھل سکی؛ انٹرنیٹ دیکھ کر دوبارہ کوشش کریں');no(new Error(k))};document.head.append(e)});
/* تراجم: [نام، شیلف میں کتاب کا نام] */
const TRS={maududi:['ابوالاعلیٰ مودودی',''],mahmood:['محمود حسن دیوبندیؒ','ترجمۂ قرآن مع تفسیرِ عثمانی'],kanz:['احمد رضا خانؒ (کنز الایمان)','کنز الایمان فی ترجمۃ القرآن'],junagarhi:['محمد جوناگڑھیؒ','ترجمۂ قرآن (جوناگڑھی)'],jawadi:['سید ذیشان حیدر جوادیؒ',''],jalandhri:['فتح محمد جالندھریؒ','ترجمۂ فتح محمد جالندھری'],ahmedali:['احمد علی لاہوریؒ','']};
const trKey=()=>{if(TRS[S.profile.tr])return S.profile.tr;for(const b of chosen('quran')){const k=Object.keys(TRS).find(x=>TRS[x][1]===b.t);if(k)return k}return {d:'mahmood',b:'kanz',a:'junagarhi',s:'jawadi'}[code()]||'maududi'};
let trNow='maududi',trWant='';
async function applyTr(){
  const k=trKey();trWant=k;if(k===trNow)return;
  if(!DATA['tr-maududi'])DATA['tr-maududi']=QURAN.map(s=>s.v.map(v=>v[1]));
  let t;try{t=await load('tr-'+k,`tr/${k}.js`)}catch(e){return}
  if(trWant!==k)return;QURAN.forEach((s,i)=>s.v.forEach((v,j)=>v[1]=t[i][j]));trNow=k;IDX=null;
  if(!dlg.open&&!['INPUT','TEXTAREA'].includes((document.activeElement||{}).tagName)){const y=scrollY;render();scrollTo(0,y)}
}
const sermon=()=>S.sermons[cur];
const vref=b=>`سورۃ ${QURAN[b.s-1].n}، آیت ${ur(b.a)}${b.b>b.a?'–'+ur(b.b):''}`;
const vget=b=>QURAN[b.s-1].v.slice(b.a-1,b.b);
const vAr=b=>vget(b).map((v,i)=>v[0]+(b.b>b.a?` ﴿${(b.a+i).toString().replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d])}﴾`:'')).join(' ');
const vUr=b=>vget(b).map(v=>v[1]).join(' ');
function source(b){
  if(b.type==='quran')return `${vref(b)} — ترجمہ: ${TRS[trNow][0]}`;
  if(b.type==='hadith')return [b.book,b.num&&(/جلد|پیرا/.test(b.num)?'':'حدیث ')+ur(b.num),b.grade&&'درجہ: '+b.grade,b.by&&'ترجمہ: '+b.by,b.own&&'اردو مفہوم'].filter(Boolean).join(' — ');
  if(b.type==='tafsir')return [b.book,b.author,b.page].filter(Boolean).join(' — ');
  return [b.src,b.page].filter(Boolean).join('، ');
}
const body=b=>b.type==='quran'?vAr(b)+'\n'+vUr(b):[b.arabic,b.text].filter(Boolean).join('\n');
const count=t=>(t.match(/\S+/g)||[]).length;
const words=()=>sermon().blocks.filter(b=>b.type!=='message').reduce((n,b)=>n+count(body(b)),0);
const filled=b=>!!body(b).trim();
/* حوالہ یا حذف: نامکمل حوالے والا حصہ پرنٹ، کاپی یا پیغام میں نہیں جاتا */
const fake=b=>b.type==='hadith'&&/موضوع|من گھڑت/.test(b.grade||'');
const cited=b=>!filled(b)||(b.type==='hadith'?!!(b.book&&b.num&&b.grade)&&!fake(b):b.type==='tafsir'?!!(b.book&&b.author):['seerah','sharh','book','ikhtilaf'].includes(b.type)?!!b.src&&(!b.bk||!!b.page):true);
const ready=()=>sermon().blocks.filter(b=>filled(b)&&cited(b));
function held(){const n=sermon().blocks.filter(b=>!cited(b)).length;if(n)setTimeout(()=>toast(`${ur(n)} حصے شامل نہیں ہوئے، کیونکہ ان کا حوالہ مکمل نہیں`),60)}
/* ہر کمی: [پیغام, متعلقہ حصے کی شناخت] */
function problems(s=sermon()){
  const bl=s.blocks,o=[],need=(t,m)=>{if(!bl.some(b=>b.type===t&&filled(b)))o.push([m,(bl.find(b=>b.type===t)||{}).id])};
  need('quran','کم از کم ایک آیت شامل کریں');if(!s.strict){need('message','مرکزی پیغام لکھیں');need('action','اس ہفتے کا عمل لکھیں')}
  bl.forEach(b=>{
    if(!filled(b))return;
    if(b.type==='hadith'&&!(b.book&&b.num&&b.grade))o.push(['حدیث کی کتاب، نمبر اور درجہ مکمل کریں',b.id]);
    if(b.type==='tafsir'&&!(b.book&&b.author))o.push(['تفسیر کی کتاب اور مصنف لکھیں',b.id]);
    if(fake(b))o.push(['یہ حدیث من گھڑت درج ہے۔ اسے خطبے سے نکال دیں',b.id]);
    if(['seerah','sharh','book'].includes(b.type)&&!cited(b))o.push([`${T[b.type][0]}: کتاب کا نام اور باب یا صفحہ لکھیں`,b.id]);
    if(b.type==='ikhtilaf'&&!b.src)o.push(['اختلافی مسئلے میں دوسرے مکتبہِ فکر کی اپنی کتاب کا حوالہ لکھیں',b.id]);
  });
  if(!s.ok)o.push(['حوالے دیکھ کر اوپر والے خانے پر نشان لگائیں']);
  return o;
}

/* مشورے: خطبہ روکتے نہیں، صرف توجہ دلاتے ہیں */
function tips(){
  const bl=sermon().blocks,o=[],by=t=>bl.filter(b=>b.type===t).map(b=>b.text||'').join(' ').trim(),own=bl.filter(b=>!['quran','hadith','tafsir','arabic','sharh','book'].includes(b.type)).map(b=>b.text||'').join('\n');
  if(count(by('hamd'))>60)o.push('ابتدائی عربی خطبہ لمبا ہے۔ اسے مختصر کریں تاکہ اصل بات کو وقت ملے۔');
  if(!by('summary'))o.push('آخر میں ایک دو منٹ کا خلاصہ رکھیں۔ اس وقت مسجد میں سب سے زیادہ لوگ ہوتے ہیں۔');
  if(bl.some(b=>b.type==='hadith'&&/ضعیف/.test(b.grade||'')))o.push('ایک حدیث ضعیف درج ہے۔ منبر پر اس کا درجہ بھی بتائیں، یا صحیح حدیث لے لیں۔');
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
 ['plan','موضوع','اس جمعہ کا موضوع دیکھیں یا بدلیں',''],
 ['khutba','خطبہ','ایک ایک حصہ لکھیں؛ ہر حصے کی مثال ساتھ ہے','خطبہ لکھنا جاری رکھیں'],
 ['practice','مشق','بول کر دیکھیں، ریکارڈ کریں اور خود سنیں','مشق شروع کریں'],
 ['pulpit','منبر','جمعہ کے دن کی تیاری، اور بڑے حروف میں خطبہ','منبر کی تیاری کریں'],
 ['after','خلاصہ','لوگوں کو خلاصہ بھیجیں اور اپنا جائزہ لیں','خلاصہ بھیجیں']];
function progress(w){
  const s=S.sermons[w.id],g=S.guide[w.date]||{};
  return [!!s,!!s&&!problems(s).length,!!S.prac[w.date],GUIDE[0][1].every((_,j)=>g[j]),!!S.done[w.id]];
}
const active=()=>cur&&S.sermons[cur]&&S.topics[cur]?cur:S.sermons[thisWeek().id]?thisWeek().id:null;
const stepHead=(n,t,p)=>`${trail()}<section><h1>${t}</h1><p>${p}</p></section>`;
const nextStep=k=>{const i=PATH.findIndex(p=>p[0]===k);return `<button class="pri wide" data-act="tab" data-k="${k}">اگلا قدم: ${PATH[i][1]}</button>`};
const needSermon=()=>`<section class="card"><p>پہلے اس جمعہ کا خطبہ بنا لیں، پھر یہاں آئیں۔</p><button class="pri" data-act="nav" data-k="make">خطبہ تیار کریں</button></section>`;
const back='<div><button class="sm" data-act="tab" data-k="home">پہلے صفحے پر واپس</button></div>';
function go(t){tab=t;render();scrollTo(0,0)}
function render(){
  if(!S.setup&&!FREE.includes(tab)&&!(cur==='sample'&&['result','khutba'].includes(tab)))tab='start';document.body.classList.toggle('setup',tab==='start'||tab==='home');document.body.classList.toggle('nomic',!S.setup||tab==='home');if(tab==='result'&&!(cur&&S.sermons[cur]&&S.topics[cur]))tab='make';
  $('#nav').innerHTML=navHTML();
  app.innerHTML=({home,plan,khutba,practice,pulpit,after,lectures:learn,learn,lesson,make,result,profile,start,shelves,arabic,thanks})[tab]();
  if((tab==='khutba'||tab==='result')&&cur)stats();
  if(tab==='practice')listRec();
  applyTr();
}
const idOf=t=>Object.keys(S.topics).find(k=>S.topics[k]===t);
const F=(b,k,l,ph='')=>`<label>${l}<input data-b="${b.id}" data-f="${k}" value="${esc(b[k])}" placeholder="${ph}"></label>`;
function blockHTML(b,i,n,solo){
  const [name,ph]=T[b.type];let c='';
  if(b.type==='quran')c=`<p class="ayah" lang="ar">${esc(vAr(b))}</p><p>${esc(vUr(b))}</p><p class="src">${esc(source(b))}</p>${trNote()}`;
  else{
    c+=bookPick(b)+textPick(b);if(b.type==='hadith')c+=`<label>عربی متن<textarea class="ayah" lang="ar" data-b="${b.id}" data-f="arabic">${esc(b.arabic)}</textarea></label>`;
    c+=`<textarea ${b.type==='arabic'?'class="ayah sm-ar tall" lang="ar"':''} data-b="${b.id}" data-f="text" aria-label="${name}" placeholder="${ph}">${esc(b.text)}</textarea>`;
    if(b.type==='hadith')c+=`<div class="grid">${F(b,'book','کتاب اور باب')}${F(b,'num','حدیث نمبر')}${F(b,'grade','درجہ اور کس نے دیا')}${F(b,'by','مترجم')}</div>`;
    if(b.type==='tafsir')c+=`<div class="grid">${F(b,'book','تفسیر کا نام، جلد، صفحہ')}${F(b,'author','مصنف')}</div>`;
    if(['seerah','sharh','book','doubt','ikhtilaf','sher'].includes(b.type))c+=F(b,'src',b.type==='sher'?'شاعر':'حوالہ: کتاب اور مصنف');if(['seerah','sharh','book'].includes(b.type))c+=F(b,'page','باب، جلد یا صفحہ');if(b.type==='arabic')c+='<div><button class="sm" data-act="tab" data-k="arabic">کوئی اور عربی خطبہ چنیں</button></div>';if(b.type==='summary')c+=`<div><button class="sm" data-act="nexttopic" data-id="${b.id}">اگلے جمعہ کا موضوع شامل کریں</button></div>`;
  }
  if(solo)return `<div class="block" id="b-${b.id}">${c}</div>`;
  return `<article class="card block" id="b-${b.id}"><div class="row"><span class="type grow">${name}</span>
  <button class="sm" data-act="up" data-id="${b.id}" ${i?'':'disabled'} aria-label="اوپر">↑</button><button class="sm" data-act="down" data-id="${b.id}" ${i<n-1?'':'disabled'} aria-label="نیچے">↓</button><button class="sm bad" data-act="del" data-id="${b.id}">حذف</button></div>${c}</article>`;
}
const trNote=()=>'<div><button class="sm" data-act="trpick">ترجمہ بدلیں</button></div>';
function khutba(){
  if(!cur||!S.sermons[cur]||!S.topics[cur]){
    const l=Object.keys(S.sermons).filter(k=>S.topics[k]);
    return `<section><h1>میرے خطبات</h1>${l.length?'':'<p>ابھی کوئی خطبہ نہیں بنا۔ نیچے کا بٹن دبائیں؛ چند لمحوں میں مکمل خطبہ آ جائے گا۔</p>'}</section>${l.map(k=>`<div class="card row"><b class="grow">${esc(S.topics[k].t)}</b><button class="sm" data-act="open" data-id="${k}">کھولیں</button></div>`).join('')}<button class="pri" data-act="nav" data-k="make">اس جمعہ کا خطبہ</button>`;
  }
  const s=sermon(),t=S.topics[cur],used=new Set(s.blocks.filter(b=>b.type==='quran').map(b=>b.s+':'+b.a)),sug=(t.v||[]).filter(r=>!used.has(r));
  const time=`<div class="row"><label>خطبہ کتنے منٹ کا ہو؟<select data-ch="min">${[5,10,15,20,25,30,40].map(m=>`<option value="${m}" ${m===s.min?'selected':''}>${ur(m)} منٹ</option>`).join('')}</select></label></div>`;
  const aud=`<label>آپ کے سامنے زیادہ تر کون ہوں گے؟<select data-ch="aud">${Object.entries(AUD).map(([k,v])=>`<option value="${k}" ${k===(S.profile.aud||'mix')?'selected':''}>${v[0]}</option>`).join('')}</select></label><p class="tip" id="audtip">${AUD[S.profile.aud||'mix'][1]}</p>`;
  const sugHTML=sug.length?`<p class="mute">اس موضوع کی مجوزہ آیات (مناسبت خود دیکھ لیں):</p><div class="row">${sug.map(r=>`<button class="sm" data-act="addv" data-r="${r}">${vref(verse(r))}</button>`).join('')}</div>`:'';
  const views=`<div class="row"><button class="sm" data-act="mode">${s.all?'ایک ایک حصہ دکھائیں':'پورا خطبہ ایک ساتھ دکھائیں'}</button><button class="sm" data-act="mine">میرے خطبات</button></div>`;
  const top=`${s.sample?'':trail()}<div><button class="${s.blocks.some(filled)?'pri':'sm'}" data-act="tab" data-k="result">${s.blocks.some(filled)?'ہو گیا، پورا خطبہ دیکھیں':'پورا خطبہ دیکھیں'}</button></div><section><p class="kicker">خطبے میں تبدیلی</p><h1>${esc(t.t)}</h1>${s.all?`<p class="mute">${esc(t.d)}</p>${views}`:''}</section>
  ${s.ready?'<p class="note"><b>یہ مکمل مسودہ ہے۔</b> منبر سے پہلے ایک بار پورا پڑھیں، اپنے محلے کی ایک مثال ڈالیں، اور حوالے کتاب سے ملا لیں۔ حدیث کا عربی متن کتاب سے ہے؛ اس کا اردو مفہوم اور وضاحت ایپ کے الفاظ ہیں۔</p>':''}${!s.sample&&blanks().length?`<div class="row"><button class="pri" data-act="full" data-id="${cur}">خالی حصے خود بھر دیں</button><span class="mute">آپ کا لکھا ہوا نہیں بدلے گا۔</span></div>`:''}${s.sample?'<p class="note">یہ نمونہ ہے۔ منبر پر استعمال سے پہلے کسی عالم سے متن، ترجمے اور حوالوں کی تصدیق کرائیں۔</p>':''}${stale().length?`<p class="note">آپ نے کتابیں بدل دی ہیں۔ ${ur(stale().length)} حصوں میں پرانی کتاب کا نام ہے۔ <button class="sm" data-act="refresh">حوالے تازہ کریں</button></p>`:''}`;
  const vers=`<details class="card"><summary>محفوظ نسخے (${ur((S.vers[cur]||[]).length)})</summary><p class="mute">بڑی تبدیلی سے پہلے موجودہ خطبہ محفوظ کر لیں؛ جب چاہیں واپس آ جائیں۔</p><div class="row"><input class="grow" id="vn" aria-label="نسخے کا نام" placeholder="نسخے کا نام"><button data-act="savever">محفوظ کریں</button></div><ul class="todo">${(S.vers[cur]||[]).map((v,k)=>`<li><span class="grow">${esc(v.n)}<span class="mute" style="display:block">${gText(new Date(v.d))}</span></span><button class="sm" data-act="usever" data-i="${k}">واپس لائیں</button></li>`).join('')}</ul></details>`;
  const more=`<div class="row"><button class="pri" data-act="pick">قرآن سے آیت</button>${['hadith','sharh','tafsir','seerah','book','common','point','practice','doubt','ikhtilaf','sher','summary','arabic'].map(k=>`<button class="sm" data-act="add" data-k="${k}">${T[k][0]}</button>`).join('')}</div>`;
  const check=`<section class="card"><h2>آخری جانچ</h2><label class="check"><input type="checkbox" data-ch="ok" ${s.ok?'checked':''}>میں نے ہر آیت، حدیث اور واقعے کا حوالہ خود دیکھ لیا ہے</label><div id="prob"></div><div id="tips"></div></section>`;
  if(!s.all){
    const n=s.blocks.length,i=s.i=Math.min(s.i||0,n),b=s.blocks[i],nm=k=>k<n?T[s.blocks[k].type][0]:'آخری جانچ';
    const outline=`<details class="card"><summary>تمام حصے دیکھیں (${ur(s.blocks.filter(filled).length)} از ${ur(n)} لکھے گئے)</summary><div class="parts">${s.blocks.map((x,k)=>`<button class="sm" data-act="part" data-i="${k}" ${k===i?'aria-current="step"':''}><span>${filled(x)?'✓':'○'}</span> ${T[x.type][0]}</button>`).join('')}<button class="sm" data-act="part" data-i="${n}" ${i===n?'aria-current="step"':''}>آخری جانچ</button></div></details>`;
    const bar=`<div><div class="bar"><i style="width:${i/(n||1)*100}%"></i></div><p class="mute">${b?`حصہ ${ur(i+1)} از ${ur(n)}`:'تمام حصے ہو گئے'}</p></div>`;
    const prev=i?`<button data-act="part" data-i="${i-1}">پیچھے</button>`:'';
    if(!b)return `${top}${bar}<div class="stat" id="stat"></div>${check}<div class="row">${prev}</div>${nextStep('practice')}<details class="card"><summary>کوئی اور حصہ شامل کرنا ہے؟</summary>${more}</details>${outline}${vers}${views}`;
    const ex=!s.sample&&SAMPLE.blocks.find(x=>x.type===b.type&&x.text),h=HOW[b.type];
    return `${top}${bar}<section class="card block"><div class="row"><h2 class="grow">${T[b.type][0]}</h2><span class="tag">${OPT.includes(b.type)?'اختیاری':'ضروری'}</span></div>
    <p>${h[1]}</p><p class="mute">مناسب لمبائی: ${h[0]}${OPT.includes(b.type)?'۔ نہ لکھنا چاہیں تو خالی چھوڑ کر آگے بڑھیں۔':''}</p>
    ${blockHTML(b,i,n,true)}
    ${b.type==='quran'?`<div class="row"><button data-act="pick">کوئی اور آیت تلاش کریں</button></div>${sugHTML}`:''}
    <p class="tip"><b>مشورہ:</b> ${h[2]} ${lec(h[3])}</p>
    ${ex?`<details class="ex"><summary>مثال دیکھیں</summary>${ex.arabic?`<p class="ayah" lang="ar">${esc(ex.arabic)}</p>`:''}<p>${esc(ex.text)}</p>${source(ex)?`<p class="src">${esc(source(ex))}</p>`:''}<p class="mute">یہ مثال نمونہ خطبے ”سچ بولنے کی عادت“ سے ہے۔</p></details>`:''}
    <div class="row steps">${prev}<button class="pri grow" data-act="part" data-i="${i+1}">آگے: ${nm(i+1)}</button></div></section>
    ${i?'':`<section class="card block"><h3>پہلے دو باتیں طے کر لیں</h3>${time}<div>${aud}</div></section>`}${outline}${vers}${views}<div><button class="sm bad" data-act="del" data-id="${b.id}">یہ حصہ نکال دیں</button></div>`;
  }
  return `${top}${time}
  <div class="stat" id="stat"></div>
  ${s.blocks.map((b,i)=>blockHTML(b,i,s.blocks.length)).join('')}
  <section class="card"><h3>حصہ شامل کریں</h3>${more}${sugHTML}</section>
  ${check}${vers}${nextStep('practice')}`;
}
/* یہ حصے خالی رہیں تو بھی خطبہ مکمل ہے */
/* مشورہ کن لیکچروں سے ہے */
const lec=a=>`<button class="lec" data-act="tab" data-k="lectures">لیکچر ${a.map(ur).join('، ')}</button>`;
const OPT=['tafsir','hadith','sharh','book','common','seerah','doubt','ikhtilaf','sher','arabic'];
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
  return `${stepHead(5,'خلاصہ اور جائزہ','جمعہ کے بعد خلاصہ بھیجیں، سوالات سنیں، اور اپنا جائزہ لیں۔')}
  ${has?`<section class="card"><h2>خلاصہ بھیجیں</h2><p class="mute">${esc(S.topics[w.id].t)}۔ متن خود بن جاتا ہے؛ بھیجنے سے پہلے آپ اسے بدل سکتے ہیں۔</p><div class="row top"><button class="pri" data-act="share" data-k="gist">نمازیوں کے لیے خلاصہ</button><button data-act="share" data-k="family">گھر والوں کے لیے پیغام</button><button data-act="copy" data-k="full">پورا متن کاپی</button></div></section>`:needSermon()}
  <section class="card"><h2>لوگوں کے سوالات</h2><p class="mute">جو سوال لوگ پوچھیں، یہاں لکھ لیں۔ ان سے اگلے موضوعات نکلتے ہیں۔ کسی کا نام نہ لکھیں۔</p><div class="row"><input class="grow" id="qx" aria-label="سوال" placeholder="سوال لکھیں"><button data-act="addq">محفوظ کریں</button></div>${S.q.length?`<ul class="todo">${S.q.map((x,i)=>`<li><span class="grow">${esc(x)}</span><button class="sm bad" data-act="delq" data-i="${i}">ہٹائیں</button></li>`).join('')}</ul>`:''}</section>
  <section class="card"><h2>اپنا جائزہ</h2><p class="mute">یہ صرف آپ کے لیے ہے۔</p>${checks(REVIEW,'review',rv)}<label>اگلی بار کیا بہتر کروں؟<textarea data-ch="rnote">${esc(rv.note)}</textarea></label></section>
  ${has?S.done[w.id]?'<p class="good"><b>یہ جمعہ مکمل ہو چکا ہے۔</b></p>':`<button class="pri wide" data-act="finish" data-id="${w.id}">یہ جمعہ مکمل ہوا</button>`:''}`;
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
  if(!b.bk&&!filled(b)&&b.type!=='book')assemble([b]);if(b.type==='common'){const l=sermon().blocks,i=l.findIndex(x=>x.type==='quran');l.splice(i<0?l.length:i,0,b);sermon().ok=false;sermon().i=l.indexOf(b);save();render();scrollTo(0,0);return toast('شامل ہو گیا')}
  const l=sermon().blocks;let i=-1;
  if(b.type==='quran')l.forEach((x,k)=>{if(x.type==='quran')i=k});
  if(i<0){i=l.findIndex(x=>x.type==='action'||x.type==='dua');i=i<0?l.length-1:i-1}
  if(b.type==='arabic')i=l.length-1;
  l.splice(i+1,0,b);sermon().ok=false;sermon().i=l.indexOf(b);save();dlg.close();render();if(sermon().all)$('#b-'+b.id).scrollIntoView({block:'center'});else scrollTo(0,0);toast('شامل ہو گیا');
}

/* ---------- کتابی شیلفیں ---------- */
const LIB={};
SHELVES.forEach(s=>LIB[s.k]=s.b.trim().split('\n').map(r=>{const [g,m,t,a,l,x]=r.split('|');return{g,m:+m,t,a,l,x:x==='؟'?'ایڈیشن کی تصدیق باقی':x}}));
const code=()=>Object.keys(SCHOOLS).find(k=>SCHOOLS[k]===S.profile.school)||'';
const books=k=>[...LIB[k],...S.mybooks.filter(x=>x.k===k).map(x=>({...x,g:'me',m:1}))];
const chosen=k=>(S.books[k]||[]).map(t=>books(k).find(b=>b.t===t)).filter(Boolean);
const chosenN=()=>SHELVES.reduce((n,s)=>n+chosen(s.k).length,0);
/* کون سا گروہ کس مکتبہِ فکر کے لیے اپنا ہے */
const own=(g,c)=>g===c||(g==='h'&&'db'.includes(c))||(g==='n'&&'dba'.includes(c));
function defaults(c){const o={};SHELVES.forEach(({k})=>{const l=LIB[k].filter(b=>b.m);let r=l.filter(b=>b.g===c);if(!r.length)r=l.filter(b=>own(b.g,c));if(!r.length)r=l.filter(b=>b.g==='m');o[k]=r.slice(0,k==='hadith'?2:1).map(b=>b.t)});if(c==='o'){SHELVES.forEach(({k})=>o[k]=[]);return o}(c==='s'?[TXTB[2]]:[TXTB[0],TXTB[1],TXTB[3],TXTB[c==='a'?5:4]]).forEach(([k,t])=>{if(!o[k].includes(t))o[k].push(t)});return o}
/* کون سا حصہ کن شیلفوں سے کتاب لیتا ہے */
const FROM={tafsir:['tafsir'],hadith:['hadith'],sharh:['sharh'],seerah:['seerah','sahaba','history'],book:SHELVES.map(s=>s.k).filter(k=>k!=='quran')};
function setBook(b,k,t){const x=books(k).find(y=>y.t===t);if(!x)return;b.own=0;b.keep=false;b.bk=k+'|'+t;b.page='';if(b.type==='tafsir'||b.type==='hadith'){b.book=t;b.author=x.a;if(b.type==='hadith'){b.num=b.grade=b.by=''}}else b.src=[t,x.a].filter(Boolean).join('، ')}
const inShelf=b=>{const [k,t]=(b.bk||'').split('|');return !b.bk||b.keep||(S.books[k]||[]).includes(t)};
const firstBook=type=>{for(const k of FROM[type]||[]){const c=chosen(k);if(c[0])return[k,c[0].t]}};
/* منتخب کتابوں سے خطبے کا ڈھانچہ: کتاب کا نام خود لگتا ہے، متن امام صاحب اپنی کتاب سے لکھتے ہیں */
function assemble(bl){bl.forEach(b=>{if(b.type==='hamd'&&!b.text)b.text=HAMD;const f=!b.bk&&!b.book&&!b.src&&!filled(b)&&b.type!=='book'&&firstBook(b.type);if(f)setBook(b,...f)});return bl}
const stale=()=>sermon().blocks.filter(b=>!inShelf(b));
function bookPick(b){
  const fs=FROM[b.type];if(!fs)return'';
  const o=fs.map(k=>[k,chosen(k)]).filter(x=>x[1].length),v=sermon().blocks.find(x=>x.type==='quran');
  if(!o.length)return '<div><button class="sm" data-act="tab" data-k="shelves">پہلے اپنی کتابیں چنیں</button></div>';
  return `<label>اپنی کتابوں میں سے<select data-bk="${b.id}"><option value="">کتاب چنیں</option>${o.map(([k,l])=>`<optgroup label="${SHELVES.find(s=>s.k===k).t}">${l.map(x=>`<option value="${esc(k+'|'+x.t)}" ${b.bk===k+'|'+x.t?'selected':''}>${esc(x.t)}</option>`).join('')}</optgroup>`).join('')}${b.bk&&!inShelf(b)?`<option value="${esc(b.bk)}" selected>${esc(b.bk.split('|')[1])} (اب منتخب نہیں)</option>`:''}</select></label>
  ${b.bk&&!filled(b)?`<p class="mute">${b.type==='tafsir'&&v?`کتاب میں ${vref(v)} کی تفسیر کھولیں، اور مناسب اقتباس یہاں لکھیں۔`:'اپنی کتاب کھول کر مناسب اقتباس یہاں لکھیں۔'}</p>`:''}`;
}
const openSh=new Set();let shQ='';
const row=(k,b)=>{const l=S.books[k]||[],i=l.indexOf(b.t);return `<div class="bookrow"><label class="check"><input type="checkbox" data-ch="book" data-s="${k}" data-t="${esc(b.t)}" ${i>=0?'checked':''}><span><b>${esc(b.t)}</b><span class="mute">${esc([b.a,b.l].filter(Boolean).join('، '))}</span>${b.x?`<span class="mute warn">${esc(b.x)}</span>`:''}${hasText(k,b)?'<span class="tag in">متن ایپ میں ہے</span>':''}</span></label>${hasText(k,b)==='me'||b.g!=='me'?'':`<button class="sm" data-act="addtext" data-t="${esc(b.t)}">متن ڈالیں</button>`}${b.g==='me'?`<button class="sm bad" data-act="delbook" data-s="${k}" data-t="${esc(b.t)}">ہٹائیں</button>`:i===0&&l.length>1?'<span class="tag">پہلی پسند</span>':i>0?`<button class="sm" data-act="firstbook" data-s="${k}" data-t="${esc(b.t)}">پہلی پسند بنائیں</button>`:b.m?'':'<span class="tag">مزید</span>'}</div>`};
function shelfHTML(s){
  const c=code(),all=books(s.k),grp=g=>all.filter(b=>b.g===g),sec=g=>grp(g).length?`<h3>${GROUPS[g]}</h3>${grp(g).map(b=>row(s.k,b)).join('')}`:'',gs=['d','b','a','s','h','n','m'];
  const mineG=c?gs.filter(g=>own(g,c)):gs.filter(g=>g!=='m'),rest=c?gs.filter(g=>!own(g,c)&&g!=='m'):[],key=s.k+'-x',n=chosen(s.k).length;
  return `<details class="card shelf" data-sh="${s.k}" ${openSh.has(s.k)?'open':''}><summary><span class="num">${ur(s.n)}</span><span class="grow">${s.t}</span><span class="tag">${n?ur(n)+' منتخب':'خالی'}</span></summary><p class="mute">${s.w}</p>${sec('me')}${mineG.map(sec).join('')}${sec('m')}
  ${rest.some(g=>grp(g).length)?`<details data-sh="${key}" ${openSh.has(key)?'open':''}><summary>دوسرے مکاتبہِ فکر کی کتابیں، حوالے کے لیے</summary>${rest.map(sec).join('')}</details>`:''}
  <button class="sm" data-act="addbook" data-s="${s.k}">اپنی کتاب شامل کریں</button></details>`;
}
function shelfList(){
  const q=norm(shQ);if(q.length<2)return SHELVES.map(shelfHTML).join('');
  const r=SHELVES.map(s=>[s,books(s.k).filter(b=>norm(b.t+' '+b.a).includes(q))]).filter(x=>x[1].length);
  return r.length?r.map(([s,l])=>`<section class="card"><h3>${s.t}</h3>${l.map(b=>`${row(s.k,b)}<p class="mute grp">${GROUPS[b.g]}</p>`).join('')}</section>`).join(''):'<p>یہ کتاب فہرست میں نہیں ملی۔ متعلقہ شیلف کھول کر اپنی کتاب شامل کر سکتے ہیں۔</p>';
}
function shelves(){
  const c=code(),w=thisWeek(),n=chosenN();
  return `<section><h1>میری کتابیں</h1><p>یہاں سے اپنی معتبر کتابیں چنیں۔ خطبہ انہی کتابوں کے حوالوں سے بنے گا۔ انتخاب کسی بھی وقت بدلا جا سکتا ہے۔</p></section>
  <section class="card"><h2>آپ کا مکتبہِ فکر</h2><div class="row" role="group" aria-label="مکتبہِ فکر">${Object.entries(SCHOOLS).map(([k,v])=>`<button data-act="school" data-k="${k}" aria-pressed="${k===c}">${v}</button>`).join('')}</div>
  <p class="mute">${n?`آپ نے ${ur(n)} کتابیں چنی ہیں۔`:'مکتبہِ فکر چنیں؛ ہر شیلف سے ایک بنیادی کتاب خود چن لی جائے گی، پھر آپ بدل سکتے ہیں۔'}</p>
  ${c?`<div class="row"><button class="pri" data-act="tab" data-k="make">ان کتابوں سے خطبہ تیار کریں</button><button class="sm" data-act="resetbooks">بنیادی کتابیں دوبارہ لگائیں</button></div>`:''}</section>
  <p class="note">جن کتابوں پر ”متن ایپ میں ہے“ لکھا ہے، ان کا پورا متن یہیں سے پڑھ کر خطبے میں ڈالا جا سکتا ہے۔ باقی کتابوں کا اقتباس اپنی کتاب سے لکھیں، یا کتاب کی Word یا متن فائل خود شامل کر لیں۔</p>
  <section class="card"><h2>کتابوں کا متن</h2><div class="row"><button data-act="find">کتابوں میں تلاش کریں</button><button data-act="trpick">قرآن کا ترجمہ: ${TRS[trKey()][0]}</button><button data-act="addtext">اپنی کتاب کی فائل ڈالیں</button></div></section>
  <label>کتاب یا مصنف تلاش کریں<input id="shq" type="search" value="${esc(shQ)}"></label><div id="shl" class="stack">${shelfList()}</div>`;
}
function setup(id,full){
  dlg.innerHTML=head('آپ کس مکتبہِ فکر سے ہیں؟')+`<p>اس سے آپ کی بنیادی کتابیں خود چن لی جائیں گی۔ آپ بعد میں ہر چیز بدل سکتے ہیں۔</p><div class="grid">${Object.entries(SCHOOLS).map(([k,v])=>`<button data-act="school" data-k="${k}" data-id="${id}" data-q="${full?1:''}">${v}</button>`).join('')}</div><div class="row top"><button class="sm" data-act="skipsetup" data-id="${id}" data-q="${full?1:''}">ابھی نہیں، ایسے ہی آگے بڑھیں</button></div>`;
  dlg.showModal();
}
function addBook(k){dlg.innerHTML=head('اپنی کتاب شامل کریں')+`<p class="mute">شیلف: ${SHELVES.find(s=>s.k===k).t}۔ اردو یا عربی کی مستند کتاب لکھیں۔</p><label>کتاب کا نام<input id="bt"></label><label>مصنف<input id="ba"></label><label>زبان<select id="bl"><option>اردو</option><option>عربی</option></select></label><div class="row top"><button class="pri" data-act="savebook" data-s="${k}">شامل کریں</button></div>`;dlg.showModal()}

/* ---------- مکمل عربی خطبات: پہلا اور دوسرا ---------- */
let arId=null,arG=null,arSel=null;
const ARG={h:['حنفی (دیوبندی، بریلوی)','عبد الحی لکھنویؒ'],a:['اہلِ حدیث','محمد بن عبد الوہابؒ'],s:['شیعہ','الکافی سے']};
const arGroup=()=>arG||({a:'a',s:'s'}[code()]||'h');
const SIT='※ تھوڑی دیر بیٹھیں، پھر دوسرا خطبہ پڑھیں۔';
const arJoin=(a,b)=>[a,SIT,b].join('\n\n');
/* پہلے خطبے کے ساتھ کون سا دوسرا خطبہ آئے گا */
function arSecond(x){const l=ARKH.filter(y=>y.g===x.g&&y.p===2);if(x.g==='s')return l.find(y=>y.w===x.w);if('FA'.includes(x.m)&&typeof x.m==='string')return l.find(y=>y.m==='E');return x.g==='a'?l.find(y=>y.m!=='E'):l.find(y=>Array.isArray(y.m)&&y.m.includes(x.m))}
/* تاریخ کے مطابق خطبہ: ہجری مہینہ اور اس کا کون سا جمعہ */
function arPick(date,g=arGroup()){
  const d=day(date),h=hijri(d),w=Math.ceil(h.d/7),l=ARKH.filter(x=>x.g===g&&x.p===1),n=Math.floor(d/6048e5);let x;
  const last=h.m===9&&hijri(plus(d,7)).m!==9;
  if(g==='h')x=l.find(y=>y.m===h.m&&y.w===(last?5:w))||l.find(y=>y.m===h.m);
  else if(g==='a')x=l.find(y=>y.m===h.m&&(y.w===(last?5:w)||(h.m===11&&w>2)));
  if(!x){const f=l.filter(y=>y.m===0);x=f[n%f.length]}
  return [x,arSecond(x)];
}
const arBody=t=>t.split('\n').filter(x=>x.trim()).map(p=>p.startsWith('※')?`<p class="arnote">${esc(p.slice(1).trim())}</p>`:`<p class="ayah sm-ar" lang="ar">${esc(p)}</p>`).join('');
const arMin=t=>ur(Math.max(1,Math.round(count(t)/100)));
const arShow=(n,a,b)=>`<section><p class="lab"><b>پہلا خطبہ</b></p>${arBody(a)}</section><section><p class="arnote">${SIT.slice(1)}</p></section><section><p class="lab"><b>دوسرا خطبہ</b></p>${arBody(b)}</section>`;
function arabic(){
  const mine=S.ar.find(a=>a.id===arId);if(mine)return arEdit(mine);
  const g=arGroup(),w=thisWeek(),sel=arSel&&ARKH.find(x=>x.id===arSel),[a,b]=sel?[sel,arSecond(sel)]:arPick(w.date,g);
  if(sel)return `<div><button class="sm" data-act="arback">تمام عربی خطبات</button></div>${arCard(a,b,'')}`;
  const l=ARKH.filter(x=>x.g===g&&x.p===1),grp={};l.forEach(x=>{const k=typeof x.m==='string'?'عیدین':x.m?HM[x.m-1]:g==='s'?'جمعہ کے خطبات':'عام جمعوں کے خطبات';(grp[k]=grp[k]||[]).push(x)});
  return `${back}<section><h1>مکمل عربی خطبات</h1><p>پہلا اور دوسرا خطبہ، شروع سے آخر تک۔ اس جمعہ کا خطبہ خود سامنے ہے؛ نیچے سے کوئی اور بھی چن سکتے ہیں۔</p></section>
  <div class="row" role="group" aria-label="مجموعہ">${Object.entries(ARG).map(([k,v])=>`<button data-act="arg" data-k="${k}" aria-pressed="${k===g}">${v[0]}</button>`).join('')}</div>
  ${S.ar.length?`<section class="card"><h2>میرے بدلے ہوئے خطبات</h2><ul class="todo">${S.ar.map(x=>`<li><span class="grow"><b>${esc(x.name)}</b></span><button class="sm" data-act="aropen" data-id="${x.id}">کھولیں</button><button class="sm bad" data-act="ardel" data-id="${x.id}">حذف</button></li>`).join('')}</ul></section>`:''}
  ${arCard(a,b,`اس جمعہ کے لیے · اندازاً ${hText(day(w.date))}`)}
  <section><h2>کوئی اور خطبہ</h2></section>${Object.entries(grp).map(([k,v])=>`<details class="card"><summary>${k} <span class="mute">(${ur(v.length)})</span></summary>${v.map(x=>`<div class="row line"><span class="grow"><b>${arTitle(x)}</b><span class="mute first" lang="ar">${esc(arFirst(x))}</span></span><button class="sm" data-act="arsel" data-id="${x.id}">پڑھیں</button></div>`).join('')}</details>`).join('')}`;
}
const arTitle=x=>ur(x.t),arFirst=x=>(x.a.split('\n').find(p=>!/^(بسم الله|الله أكبر)/.test(p))||'').split(/\s+/).slice(0,9).join(' ')+' …';
const arCard=(a,b,k)=>`<section class="card arfull">${k?`<p class="kicker">${k}</p>`:''}<h2>${arTitle(a)}</h2><p class="src">${esc(ur(a.s))}</p><p class="mute">پہلا خطبہ تقریباً ${arMin(a.a)} منٹ، دوسرا تقریباً ${arMin(b.a)} منٹ</p>
  <div class="row"><button class="pri" data-act="arput" data-id="${a.id}">اس جمعہ کے خطبے میں ڈالیں</button><button data-act="arread" data-id="${a.id}">منبر پر کھولیں</button><button data-act="aredit" data-id="${a.id}">بدلیں</button><button class="sm" data-act="arcopy" data-id="${a.id}">کاپی</button><button class="sm" data-act="arprint" data-id="${a.id}">پرنٹ</button></div>
  <p class="note">متن پرانی مطبوعہ کتاب سے ہے۔ اس میں اعراب صرف آیات پر ہیں، اور نقل کی غلطی ممکن ہے؛ منبر سے پہلے کسی عالم کو دکھا لیں۔${a.g==='a'?' دشمنوں کے خلاف ایک پرانا دعائیہ جملہ نکال دیا گیا ہے۔':''}</p>${arShow('',a.a,b.a)}</section>`;
const arEdit=x=>`<div><button class="sm" data-act="arback">تمام عربی خطبات</button></div><section><h1>${esc(x.name)}</h1>${x.src?`<p class="src">${esc(ur(x.src))}، ترمیم کے ساتھ</p>`:''}</section>
  <section class="card block"><label>نام<input data-ar="name" value="${esc(x.name)}"></label><label>پہلا خطبہ<textarea class="ayah sm-ar tall" lang="ar" data-ar="t1">${esc(x.t1)}</textarea></label><label>دوسرا خطبہ<textarea class="ayah sm-ar tall" lang="ar" data-ar="t2">${esc(x.t2)}</textarea></label><p class="mute">تبدیلیاں خود محفوظ ہو رہی ہیں۔ جو سطر ※ سے شروع ہو وہ ہدایت ہے، پڑھنے کا متن نہیں۔</p>
  <div class="row"><button class="pri" data-act="arput">اس جمعہ کے خطبے میں ڈالیں</button><button data-act="arread">منبر پر کھولیں</button><button class="sm" data-act="arcopy">کاپی</button><button class="sm" data-act="arprint">پرنٹ</button></div></section>`;
/* بٹن کس خطبے کے لیے ہے: [نام, پہلا, دوسرا, ماخذ] */
const arOf=d=>{if(d.id){const x=ARKH.find(y=>y.id===d.id);return [arTitle(x),x.a,arSecond(x).a,x.s]}const x=arX();return [x.name,x.t1,x.t2,x.src]};

/* ---------- کتابوں میں تلاش ---------- */
const LIBTXT={bukhari:['صحیح البخاری','hadith/bukhari.js','صحیح'],muslim:['صحیح مسلم','hadith/muslim.js','صحیح'],kafi:['الکافی (اصول، فروع، روضہ)','hadith/kafi.js','عالم سے تصدیق کریں']};
let MYTXT=[];/* امام صاحب کی اپنی فائلوں کے نام */
const hasText=(k,b)=>b.g==='me'?MYTXT.includes(b.t)&&'me':k==='hadith'?Object.values(LIBTXT).some(x=>x[0]===b.t):k==='quran'?Object.values(TRS).some(x=>x[1]&&x[1]===b.t):TXTB.some(x=>x[0]===k&&x[1]===b.t);
const textPick=b=>b.type==='tafsir'?`<div><button class="sm" data-act="iktaf" data-id="${b.id}">تفسیر ابن کثیر سے اقتباس چنیں</button></div>`:b.type==='hadith'?`<div><button class="sm" data-act="find" data-id="${b.id}">حدیث کی کتابوں میں تلاش کریں</button></div>`:b.type==='book'?`<div><button class="sm" data-act="find" data-id="${b.id}" data-own="1">اپنی ڈالی ہوئی کتابوں میں تلاش کریں</button></div>`:'';
const anorm=t=>norm(t).replace(/[\u0670\u200c-\u200f]/g,'');
let fRows=[],fBook='',fTo=null,fHits=[];
function find(d){
  fTo=d.id||null;const s=code()==='s',ks=[...(d.own?[]:s?['kafi','bukhari','muslim']:['bukhari','muslim','kafi']),...MYTXT.map(t=>'me:'+t)];
  dlg.innerHTML=head('کتابوں میں تلاش')+(ks.length?`<label>کتاب<select id="fb">${ks.map(k=>`<option value="${esc(k)}">${esc(k.startsWith('me:')?k.slice(3):LIBTXT[k][0])}</option>`).join('')}</select></label><label>عربی لفظ یا حدیث نمبر لکھیں<input id="fq" type="search" placeholder="مثلاً الصدق یا 6094"></label><p class="mute" id="fs"></p><div id="fr"></div>`:'<p>ابھی آپ نے اپنی کوئی کتاب نہیں ڈالی۔</p><button data-act="addtext">اپنی کتاب کی فائل ڈالیں</button>');
  if(!dlg.open)dlg.showModal();if(!ks.length)return;
  $('#fb').onchange=openBook;$('#fq').oninput=()=>{clearTimeout(find.t);find.t=setTimeout(findNow,250)};openBook();
}
async function openBook(){
  const k=$('#fb').value;fBook=k;fRows=[];$('#fr').innerHTML='';$('#fs').textContent='کتاب کھل رہی ہے…';
  let r;try{r=k.startsWith('me:')?(await myText(k.slice(3))).map((t,i)=>['پیراگراف '+(i+1),t]):await load('h-'+k,LIBTXT[k][1])}catch(e){if($('#fs'))$('#fs').textContent='کتاب نہیں کھل سکی۔';return}
  if(fBook!==k||!$('#fs'))return;fRows=r.map(x=>x[2]?x:(x[2]=anorm(x[1]),x));findNow();
}
function findNow(){
  if(!$('#fq'))return;const raw=$('#fq').value.trim().replace(/[۰-۹]/g,x=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(x)),q=anorm(raw),num=/^[\d:]+$/.test(raw);
  fHits=q.length<2&&!num?[]:fRows.filter(x=>num?x[0]===raw:x[2].includes(q));const n=fHits.length;fHits=fHits.slice(0,20);
  $('#fs').textContent=!fRows.length?'':q.length<2&&!num?`${ur(fRows.length)} ${fBook.startsWith('me:')?'پیراگراف':'روایات'} موجود ہیں۔`:n?`${ur(n)} ملیں${n>20?'؛ پہلی ۲۰ دکھائی گئی ہیں':''}`:'کچھ نہیں ملا۔ کوئی اور لفظ آزمائیں۔';
  $('#fr').innerHTML=fHits.map((x,i)=>`<div class="res"><p class="ayah sm-ar">${esc(x[1].slice(0,900))}${x[1].length>900?' …':''}</p><div class="row"><span class="src grow">${esc(refOf(x[0]))}</span><button class="sm" data-act="findput" data-i="${i}">خطبے میں ڈالیں</button></div></div>`).join('');
}
const refOf=r=>/^\d+:\d+$/.test(r)?`جلد ${ur(r.split(':')[0])}، صفحہ ${ur(r.split(':')[1])}`:/^\d+$/.test(r)?'حدیث '+ur(r):ur(r);
/* تفسیر ابن کثیر: خطبے کی آیت کے مطابق */
async function iktaf(id,r){
  const vs=sermon().blocks.filter(b=>b.type==='quran'),v=r?verse(r):vs[0];if(!v)return toast('پہلے خطبے میں ایک آیت شامل کریں');
  dlg.innerHTML=head('تفسیر ابن کثیر')+`<div class="row">${vs.map(x=>`<button class="sm" data-act="iktaf" data-id="${id}" data-r="${x.s}:${x.a}" aria-pressed="${x.s===v.s&&x.a===v.a}">${vref(x)}</button>`).join('')}</div><p class="mute">جو حصہ مناسب ہو، اس کے ساتھ والا بٹن دبائیں۔ ایک سے زیادہ حصے بھی لے سکتے ہیں۔</p><div id="ikr"><p>تفسیر کھل رہی ہے…</p></div>`;if(!dlg.open)dlg.showModal();
  let d;try{d=await load('ik-'+v.s,`ik/${v.s}.js`)}catch(e){return}
  if(!$('#ikr'))return;const p=d.p[d.i[v.a-1]];ikP=[];
  let c='';for(const x of (p||'').match(/[^۔؟]+[۔؟]*/g)||[]){c+=x;if(c.length>330){ikP.push(c.trim());c=''}}if(c.trim())ikP.push(c.trim());ikV=v;
  $('#ikr').innerHTML=ikP.map((x,i)=>`<div class="res"><p>${esc(x)}</p><button class="sm" data-act="ikput" data-id="${id}" data-i="${i}">یہ حصہ لیں</button></div>`).join('')||'<p>اس آیت کی الگ تفسیر اس نسخے میں نہیں ملی۔ دوسری آیت چنیں۔</p>';
}
let ikP=[],ikV=null;
/* ترجمہ چننا */
function trpick(){dlg.innerHTML=head('قرآن کا اردو ترجمہ')+`<p>جو ترجمہ چنیں گے، ہر آیت کے ساتھ وہی آئے گا۔</p><div class="grid">${Object.entries(TRS).map(([k,v])=>`<button data-act="settr" data-k="${k}" aria-pressed="${k===trKey()}">${v[0]}</button>`).join('')}</div>`;if(!dlg.open)dlg.showModal()}
/* اپنی کتاب کی فائل: Word یا سادہ متن، صرف اسی آلے میں */
const bdb=()=>new Promise((r,j)=>{const q=indexedDB.open('kk-books',1);q.onupgradeneeded=()=>q.result.createObjectStore('b',{keyPath:'t'});q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)});
const btx=async(m,f)=>{const d=await bdb();return new Promise((r,j)=>{const t=d.transaction('b',m),q=f(t.objectStore('b'));t.oncomplete=()=>r(q.result);t.onerror=t.onabort=()=>j(t.error)})};
const myText=async t=>((await btx('readonly',s=>s.get(t)))||{p:[]}).p;
const loadMine=()=>btx('readonly',s=>s.getAllKeys()).then(k=>{MYTXT=k;if(k.length&&tab==='shelves')render()}).catch(()=>{});
async function docxText(buf){
  const v=new DataView(buf),u=new Uint8Array(buf);let e=u.length-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw 0;
  let p=v.getUint32(e+16,true);const n=v.getUint16(e+10,true);
  for(let i=0;i<n;i++){const m=v.getUint16(p+10,true),cs=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),o=v.getUint32(p+42,true),name=new TextDecoder().decode(u.subarray(p+46,p+46+nl));
    if(name==='word/document.xml'){const st=o+30+v.getUint16(o+26,true)+v.getUint16(o+28,true),raw=new Blob([u.subarray(st,st+cs)]),x=m?await new Response(raw.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text():await raw.text(),doc=new DOMParser().parseFromString(x,'application/xml');return [...doc.getElementsByTagName('w:p')].map(q=>[...q.getElementsByTagName('w:t')].map(t=>t.textContent).join('')).join('\n')}
    p+=46+nl+xl+cl}
  throw 0;
}
function addText(d){
  const own=S.mybooks.map(b=>b.t);
  dlg.innerHTML=head('اپنی کتاب کی فائل ڈالیں')+`<p>کتاب کی Word فائل (docx) یا سادہ متن (txt) چنیں۔ متن صرف اسی آلے میں رہتا ہے، اور تلاش کر کے خطبے میں ڈالا جا سکتا ہے۔</p><label>کتاب کا نام<input id="xt" value="${esc(d.t||'')}" list="xl"></label><datalist id="xl">${own.map(t=>`<option value="${esc(t)}">`).join('')}</datalist><label>مصنف<input id="xa" value="${esc((S.mybooks.find(b=>b.t===d.t)||{}).a||'')}"></label><label>شیلف<select id="xs">${SHELVES.filter(x=>x.k!=='quran').map(x=>`<option value="${x.k}" ${(S.mybooks.find(b=>b.t===d.t)||{}).k===x.k?'selected':''}>${x.t}</option>`).join('')}</select></label><label>فائل<input id="xf" type="file" accept=".docx,.txt"></label><button class="pri" data-act="savetext">کتاب شامل کریں</button><p class="mute">PDF یا تصویر والی کتاب پہلے Word میں بدلنی ہوگی۔</p>`;if(!dlg.open)dlg.showModal();
}
async function saveText(){
  const t=$('#xt').value.replace(/\|/g,' ').trim(),a=$('#xa').value.trim(),k=$('#xs').value,f=$('#xf').files[0];if(!t||!a||!f)return toast('نام، مصنف اور فائل تینوں دیں');
  let x;try{x=/\.docx$/i.test(f.name)?await docxText(await f.arrayBuffer()):await f.text()}catch(e){return toast('یہ فائل نہیں پڑھی جا سکی؛ docx یا txt فائل دیں')}
  const p=x.split(/\n+/).map(y=>y.trim()).filter(y=>y.length>1);if(!p.length)return toast('فائل میں متن نہیں ملا');
  try{await btx('readwrite',s=>s.put({t,p}))}catch(e){return toast('کتاب محفوظ نہیں ہو سکی؛ جگہ کم ہے')}
  if(!S.mybooks.some(b=>b.t===t)){S.mybooks.push({k,t,a,l:'اردو'});(S.books[k]=S.books[k]||[]).push(t)}if(!MYTXT.includes(t))MYTXT.push(t);
  save();dlg.close();const y=scrollY;render();scrollTo(0,y);toast(`کتاب شامل ہو گئی: ${ur(p.length)} پیراگراف`);
}

/* ---------- output ---------- */
function text(k){
  if(k==='full')held();const s=sermon(),t=S.topics[cur],g=x=>(s.blocks.find(b=>b.type===x)||{}).text||'',q=s.blocks.filter(b=>b.type==='quran'),v=q[0]?`${vAr(q[0])}\n${vUr(q[0])}\n(${source(q[0])})`:'';
  const who=[S.profile.name,S.profile.mosque].filter(Boolean).join('، ');
  if(k==='before')return [`اس جمعہ کا موضوع: ${t.t}`,v,'سوچنے کی بات: '+t.d,who].filter(Boolean).join('\n\n');
  if(k==='gist')return [`خطبہ جمعہ کا خلاصہ: ${t.t}`,g('message'),v,g('summary')||g('practice'),g('action')&&'اس ہفتے کا عمل: '+g('action'),who].filter(Boolean).join('\n\n');
  if(k==='family')return [`گھر والوں کے لیے: ${t.t}`,g('message')&&'آج کی ایک بات: '+g('message'),v,g('action')&&'اس ہفتے ہم سب مل کر: '+g('action'),'کھانے پر ایک دوسرے سے پوچھیں: ہم اس پر گھر میں کیسے عمل کریں؟'].filter(Boolean).join('\n\n');
  return [t.t,...ready().map(b=>`【${T[b.type][0]}】\n${body(b)}${source(b)?`\n(${source(b)})`:''}`),refs().length&&'حوالہ جات\n'+refs().map((x,i)=>`${ur(i+1)}۔ ${ur(x)}`).join('\n'),who].filter(Boolean).join('\n\n');
}
async function copy(t){
  try{await navigator.clipboard.writeText(t)}catch(e){const a=document.createElement('textarea');a.value=t;(dlg.open?dlg:document.body).append(a);a.select();document.execCommand('copy');a.remove()}
  toast('کاپی ہو گیا');
}
const cue=t=>{let o='';for(const x of (t||'').match(/[^۔؟!\n]+[۔؟!]?/g)||[]){o+=x;if(count(o)>=6)break}return o.trim()};
const cues=()=>sermon().blocks.filter(b=>body(b).trim()).map(b=>`<section><p class="lab"><b>${T[b.type][0]}</b></p>${b.type==='quran'?`<p class="ayah" lang="ar">${esc(vAr(b))}</p>`:b.type==='arabic'?arBody(b.text):['hadith','summary','message','arabic','sher'].includes(b.type)?(b.arabic?`<p class="ayah" lang="ar">${esc(b.arabic)}</p>`:'')+`<p style="white-space:pre-wrap">${esc(b.text)}</p>`:`<p>${esc(cue(b.text))}</p>`}${source(b)?`<p class="lab">${esc(source(b))}</p>`:''}${flag(b)}</section>`).join('');
const flag=b=>cited(b)?'':'<p class="lab miss">حوالہ مکمل نہیں؛ اسے بیان نہ کریں</p>';
const secs=l=>(l||sermon().blocks.filter(filled)).map(b=>`<section><p class="lab"><b>${T[b.type][0]}</b></p>${b.type==='quran'?`<p class="ayah" lang="ar">${esc(vAr(b))}</p><p>${esc(vUr(b))}</p>`:b.type==='arabic'?arBody(b.text):(b.arabic?`<p class="ayah" lang="ar">${esc(b.arabic)}</p>`:'')+`<p style="white-space:pre-wrap">${esc(b.text)}</p>`}${source(b)?`<p class="src">${esc(source(b))}</p>`:''}${flag(b)}</section>`).join('');
function doPrint(h){$('#print').innerHTML=h;document.fonts.ready.then(()=>setTimeout(()=>print(),50))}
function minbar(own){
  own=typeof own==='string'?own:'';
  const m=document.createElement('div');m.id='minbar';let fs=S.fs||30,t0=Date.now(),lock=null;const goal=(own?15:sermon().min)*60;
  m.innerHTML=`<div class="tools"><button data-m="x">بند</button><button data-m="-" aria-label="چھوٹے حروف">−</button><button data-m="+" aria-label="بڑے حروف">+</button>${own?'':`<button data-m="c">${S.cue?'پورا متن':'صرف نکات'}</button>`}<div class="timer">00:00</div></div><div class="txt">${own||(S.cue?cues():secs())}</div>`;
  const size=()=>m.style.setProperty('--fs',fs+'px');size();document.body.append(m);document.body.style.overflow='hidden';
  if(navigator.wakeLock)navigator.wakeLock.request('screen').then(l=>lock=l).catch(()=>{});
  const iv=setInterval(()=>{const s=Math.floor((Date.now()-t0)/1000),c=$('.timer',m);c.textContent=mmss(s);c.style.color=s>goal?'#ff9d86':s>goal-120?'#e6c874':'';if((s===goal-120||s===goal)&&navigator.vibrate)navigator.vibrate(300)},1000);
  const end=()=>{clearInterval(iv);if(!own)spoke((Date.now()-t0)/1000,goal);if(lock)lock.release();m.remove();document.body.style.overflow='';removeEventListener('keydown',key)},key=e=>{if(e.key==='Escape')end()};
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
  dlg.innerHTML=head('ترتیبات')+`<div class="grid">${I('name','امام صاحب کا نام')}${I('mosque','مسجد')}${I('city','شہر یا محلہ')}${O('school','مکتبہِ فکر',same(Object.values(SCHOOLS)))}${O('tr','قرآن کا ترجمہ',[['','میرے مکتبہِ فکر کے مطابق'],...Object.entries(TRS).map(([k,v])=>[k,v[0]])])}${O('format','خطبے کا طریقہ',same(['اردو بیان، پھر عربی خطبہ','اردو خطبہ، عربی حمد و آیات','مکمل عربی خطبہ، اردو خلاصہ']))}${O('minutes','عام دورانیہ',[5,10,15,20,25,30,40].map(m=>[m,ur(m)+' منٹ']))}${O('wpm','بولنے کی رفتار',[[90,'آہستہ'],[110,'درمیانی'],[130,'تیز']])}${O('hijri','ہجری تاریخ کی درستگی',[[-2,'دو دن پیچھے'],[-1,'ایک دن پیچھے (پاکستان)'],[0,'سعودی کیلنڈر'],[1,'ایک دن آگے']])}</div>
  <h3>بول کر لکھنا</h3><button data-act="voicetest">مائیک اور آواز جانچیں</button>
  <h3>اپنا کام محفوظ رکھیں</h3><p class="mute">سب کچھ اسی براؤزر میں ہے۔ کبھی کبھی نقل ڈاؤن لوڈ کر لیں۔ ریکارڈنگز اس نقل میں شامل نہیں۔</p><div class="row"><button data-act="backup">نقل ڈاؤن لوڈ</button><button data-act="restore">نقل واپس لائیں</button></div>
  <h3>ماخذ</h3><p class="mute">قرآن کا عربی متن: QuranEnc.com۔ اردو تراجم: Tanzil.net اور fawazahmed0/quran-api۔ احادیث کا عربی متن: fawazahmed0/hadith-api۔ الکافی اور عربی خطبات: OpenITI (المکتبۃ الشاملہ وغیرہ کی نقول)۔ تفسیر ابن کثیر: spa5k/tafsir_api۔ نصاب: madrassa.pk۔ یہ ایپ فتویٰ نہیں دیتی؛ آخری فیصلہ امام صاحب کا ہے۔ ہر چیز کسی بھی وقت بدلی جا سکتی ہے۔</p>`;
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
let tt;function toast(m,undo,act='undo'){const t=$('#toast');(dlg.open?dlg:document.body).append(t);t.innerHTML=esc(m)+(undo?` <button class="sm" data-act="${act}">واپس لائیں</button>`:'');t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,undo?7000:2600)}
dlg.addEventListener('close',()=>document.body.append($('#toast')));

/* ---------- events ---------- */
const A={
 full:d=>openSermon(d.id,true),setlike:d=>{S.topics[d.id].like=$('#lk').value;dlg.close();fillSermon(d.id)},
 find,findput:d=>findPut(+d.i),iktaf:d=>iktaf(d.id,d.r),ikput:d=>ikPut(d),trpick,settr:d=>{S.profile.tr=d.k;save();dlg.close();render();toast('ترجمہ بدل گیا')},addtext:addText,savetext:saveText,
 school:d=>{const old=S.profile.school,had=chosenN();S.profile.school=SCHOOLS[d.k];if(!had)S.books=defaults(d.k);save();if(dlg.open)dlg.close();if(d.id)return openSermon(d.id,!!d.q);render();toast(had&&old!==S.profile.school?'مکتبہِ فکر بدل گیا؛ آپ کی چنی ہوئی کتابیں وہی ہیں':'بنیادی کتابیں چن لی گئیں')},
 skipsetup:d=>{S.skip=true;dlg.close();openSermon(d.id,!!d.q)},
 resetbooks:()=>{lastBooks=S.books;S.books=defaults(code());save();const y=scrollY;render();scrollTo(0,y);toast('بنیادی کتابیں لگ گئیں',true,'undobooks')},
 undobooks:()=>{if(!lastBooks)return;S.books=lastBooks;lastBooks=null;save();$('#toast').hidden=true;const y=scrollY;render();scrollTo(0,y)},
 firstbook:d=>{const l=S.books[d.s];l.splice(l.indexOf(d.t),1);l.unshift(d.t);save();shelfDraw()},
 addbook:d=>addBook(d.s),
 savebook:d=>{const t=$('#bt').value.replace(/\|/g,' ').trim(),a=$('#ba').value.trim();if(!t||!a)return toast('کتاب اور مصنف دونوں لکھیں');if(books(d.s).some(b=>b.t===t))return toast('یہ کتاب پہلے سے موجود ہے');S.mybooks.push({k:d.s,t,a,l:$('#bl').value});(S.books[d.s]=S.books[d.s]||[]).push(t);openSh.add(d.s);save();dlg.close();const y=scrollY;render();scrollTo(0,y);toast('کتاب شامل ہو گئی')},
 delbook:d=>{if(MYTXT.includes(d.t)){btx('readwrite',s=>s.delete(d.t));MYTXT=MYTXT.filter(t=>t!==d.t)}S.mybooks=S.mybooks.filter(b=>!(b.k===d.s&&b.t===d.t));S.books[d.s]=(S.books[d.s]||[]).filter(t=>t!==d.t);save();shelfDraw()},
 refresh:()=>{let kept=0;stale().forEach(b=>{if(filled(b))return kept++;const f=firstBook(b.type);if(f)setBook(b,...f);else{b.bk='';b.book=b.author=b.src=''}});if(kept)stale().forEach(b=>b.keep=true);save();render();toast(kept?`آپ کا لکھا ہوا متن اور اس کا حوالہ ویسے ہی رہا (${ur(kept)} حصے)`:'حوالے تازہ ہو گئے')},
 savever:()=>{const l=S.vers[cur]=S.vers[cur]||[];l.unshift({n:$('#vn').value.trim()||'نسخہ '+ur(l.length+1),d:Date.now(),min:sermon().min,blocks:JSON.parse(JSON.stringify(sermon().blocks))});save();const y=scrollY;render();scrollTo(0,y);toast('نسخہ محفوظ ہو گیا')},
 usever:d=>{const l=S.vers[cur],v=l[+d.i],s=sermon(),c=x=>JSON.parse(JSON.stringify(x));l.unshift({n:'بدلنے سے پہلے',d:Date.now(),min:s.min,blocks:c(s.blocks)});s.blocks=c(v.blocks);s.min=v.min;s.ok=false;s.i=0;save();render();scrollTo(0,0);toast('نسخہ واپس آ گیا؛ پچھلی حالت بھی محفوظ ہے')},
 arg:d=>{arG=d.k;const y=scrollY;render();scrollTo(0,y)},arsel:d=>{arSel=d.id;render();scrollTo(0,0)},aropen:d=>{arId=d.id;render();scrollTo(0,0)},arback:()=>{arId=arSel=null;render();scrollTo(0,0)},
 aredit:d=>{const [n,a,b,src]=arOf(d),x={id:uid(),name:n,src,t1:a,t2:b};S.ar.unshift(x);arId=x.id;save();render();scrollTo(0,0)},
 ardel:d=>{if(confirm('یہ عربی خطبہ حذف کریں؟')){S.ar=S.ar.filter(a=>a.id!==d.id);save();render()}},
 arcopy:d=>{const [n,a,b,s]=arOf(d);copy(`${n}\n\nپہلا خطبہ\n${arJoin(a,'دوسرا خطبہ\n'+b)}\n\n(${ur(s||'')})`)},arread:d=>{const [n,a,b]=arOf(d);minbar(arShow(n,a,b))},arprint:d=>{const [n,a,b,s]=arOf(d);doPrint(`<h1>${esc(n)}</h1><p>${esc(ur(s||''))}</p>${arShow(n,a,b)}`)},
 arput:d=>{const [,a,b,src]=arOf(d),w=thisWeek();if(!cur||!S.sermons[cur]||S.sermons[cur].sample){if(!S.sermons[w.id]){openSermon(w.id);if(!S.sermons[w.id])return}cur=w.id}const l=sermon().blocks;let x=l.find(y=>y.type==='arabic');if(x&&filled(x))keepVersion('عربی خطبہ بدلنے سے پہلے');if(!x){x=mk('arabic');l.push(x)}x.text=arJoin(a,b);x.src=src||'';sermon().ok=false;sermon().i=l.indexOf(x);save();go('khutba');if(sermon().all)$('#b-'+x.id).scrollIntoView();toast('دونوں عربی خطبے شامل ہو گئے')},
 tab:d=>{if(d.k==='arabic')arId=arSel=null;if(d.k==='khutba'&&!cur)cur=S.sermons[thisWeek().id]?thisWeek().id:null;go(d.k)},
 open:d=>openSermon(d.id),mine:()=>{cur=null;go('khutba')},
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
 print:()=>held()||doPrint(`<h1>${esc(S.topics[cur].t)}</h1>${secs(ready())}`),
 wa:()=>open('https://wa.me/?text='+encodeURIComponent($('#sh').value),'_blank','noopener'),shcopy:()=>copy($('#sh').value),
 rec,speed:(d,e)=>{const a=$('audio',e.closest('.card'));a.playbackRate=a.playbackRate===1?1.5:1;e.textContent=a.playbackRate===1?'رفتار ۱.۵':'عام رفتار'},
 delrec:async d=>{if(confirm('یہ ریکارڈنگ ہمیشہ کے لیے حذف کریں؟')){await tx('readwrite',s=>s.delete(+d.id));listRec()}},
 backup:()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download=`khutba-backup-${today()}.json`;a.click()},
 restore:()=>{const i=document.createElement('input');i.type='file';i.accept='.json';i.onchange=async()=>{try{const o=JSON.parse(await i.files[0].text());if(!o.plan||!o.topics||!o.profile)throw 0;if(!confirm('موجودہ کام کی جگہ یہ نقل آ جائے گی۔ جاری رکھیں؟'))return;S=o;upgrade();joinBooks();cur=null;save();dlg.close();go('home');toast('نقل واپس آ گئی')}catch(e){toast('یہ فائل درست نہیں')}};i.click()}
};
let lastBooks=null;
function findPut(i){
  const x=fHits[i],me=fBook.startsWith('me:'),t=me?fBook.slice(3):LIBTXT[fBook][0];if(!cur||!S.sermons[cur]){dlg.close();return toast('پہلے اس جمعہ کا خطبہ بنا لیں')}
  let b=fTo&&sermon().blocks.find(y=>y.id===fTo),isNew=!b;if(isNew)b=mk(me?'book':'hadith');
  if(!isNew&&filled(b))keepVersion('اقتباس بدلنے سے پہلے');
  if(me)Object.assign(b,{bk:'',text:x[1],src:[t,(S.mybooks.find(y=>y.t===t)||{}).a].filter(Boolean).join('، '),page:ur(x[0])});
  else Object.assign(b,{bk:'',own:0,by:'',arabic:x[1],text:'',book:t,num:/:/.test(x[0])?refOf(x[0]):x[0],grade:LIBTXT[fBook][2]});
  if(isNew){if(tab!=='khutba')tab='khutba';insert(b)}else{sermon().ok=false;save();dlg.close();const y=scrollY;render();scrollTo(0,y)}
  toast(me?'اقتباس شامل ہو گیا':'حدیث شامل ہو گئی؛ اردو ترجمہ خود لکھ دیں');
}
function ikPut(d){const b=sermon().blocks.find(x=>x.id===d.id),t=ikP[+d.i];if((b.text||'').includes(t))return toast('یہ حصہ پہلے سے شامل ہے');Object.assign(b,{bk:'',keep:false,book:IKN,author:IKA,page:vref(ikV),text:b.book===IKN||!b.text?[b.text,t].filter(Boolean).join('\n'):(keepVersion('تفسیر بدلنے سے پہلے'),t)});sermon().ok=false;save();toast('تفسیر کا حصہ شامل ہو گیا')}
const arX=()=>S.ar.find(a=>a.id===arId);
function shelfDraw(){const y=scrollY;render();scrollTo(0,y)}
function move(id,n){const l=sermon().blocks,i=l.findIndex(b=>b.id===id);[l[i],l[i+n]]=[l[i+n],l[i]];save();render();$('#b-'+id).scrollIntoView({block:'center'})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b)A[b.dataset.act](b.dataset,b)});
document.addEventListener('input',e=>{const x=e.target,d=x.dataset;
  if(d.bk){const b=sermon().blocks.find(b=>b.id===d.bk),[k,t]=x.value.split('|');if(x.value)setBook(b,k,t);else b.bk='';sermon().ok=false;save();const y=scrollY;render();scrollTo(0,y)}
  else if(d.ar){const a=arX();a[d.ar]=x.value;save()}
  else if(x.id==='shq'){shQ=x.value;$('#shl').innerHTML=shelfList()}
  else if(d.b){const b=sermon().blocks.find(b=>b.id===d.b);if(!b)return;b[d.f]=x.value;if(sermon().ok&&b.type!=='message'){sermon().ok=false;const c=$('[data-ch=ok]');if(c)c.checked=false}save();stats()}
  else if(d.p){if(d.p==='school'&&x.value&&!chosenN())S.books=defaults(Object.keys(SCHOOLS).find(k=>SCHOOLS[k]===x.value));S.profile[d.p]=['minutes','wpm','hijri'].includes(d.p)?+x.value:x.value;save();if(d.p==='tr'||d.p==='school')applyTr()}
  else if(d.ch){const w=thisWeek().date,aw=afterWeek().date;
    if(d.ch==='done'){S.done[d.id]=x.checked;save();const y=scrollY;render();scrollTo(0,y)}
    if(d.ch==='min'){sermon().min=+x.value;save();stats()}
    if(d.ch==='ok'){sermon().ok=x.checked;save();stats()}
    if(d.ch==='opt'){if(x.checked)delete S.opt.off[d.k];else S.opt.off[d.k]=1;save()}
    if(d.ch==='mex'){S.ex[mkWeek().date]=x.value;save()}
    if(d.ch==='aud'){S.profile.aud=x.value;save();$('#audtip').textContent=AUD[x.value][1]}
    if(d.ch==='book'){const l=S.books[d.s]=S.books[d.s]||[];if(x.checked)l.push(d.t);else l.splice(l.indexOf(d.t),1);save();shelfDraw()}
    if(d.ch==='prac'){S.prac[w]=x.checked;save()}
    if(d.ch==='guide'){(S.guide[w]=S.guide[w]||{})[d.k]=x.checked;save()}
    if(d.ch==='review'){(S.review[aw]=S.review[aw]||{})[d.k]=x.checked;save()}
    if(d.ch==='rnote'){(S.review[aw]=S.review[aw]||{}).note=x.value;save()}}
});
document.addEventListener('toggle',e=>{const k=e.target.dataset&&e.target.dataset.sh;if(k)openSh[e.target.open?'add':'delete'](k)},true);
dlg.addEventListener('close',()=>{if(dlg.open)return;if(['home','plan','make','start','profile'].includes(tab)||tab==='khutba'&&cur&&$('.block'))render();else if(tab==='khutba')stats()});
const lg=$('#logo'),noLogo=()=>{const s=document.createElement('span');s.className='nologo';s.textContent='لوگو';lg.replaceWith(s)};
if(lg.complete&&!lg.naturalWidth)noLogo();else lg.onerror=noLogo;
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js');
loadMine();
