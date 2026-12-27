'use strict';
/* آواز سے مدد: رہنما سوالات، بول کر لکھنا، اور سادہ احکام۔
   آواز پہچاننے کا کام براؤزر کرتا ہے؛ یہ فائل صرف سنا ہوا متن استعمال کرتی ہے۔ */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition,vd=$('#vdlg');
const MIC='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
const VERR={'not-allowed':'مائیک کی اجازت نہیں ملی۔ براؤزر میں اس صفحے کو مائیک کی اجازت دیں، یا لکھ لیں۔','service-not-allowed':'اس براؤزر نے آواز پہچاننے کی اجازت نہیں دی۔ Chrome میں کھولیں، یا لکھ لیں۔','audio-capture':'مائیک نہیں ملا۔ مائیک لگائیں، یا لکھ لیں۔',network:/Edg\//.test(navigator.userAgent)?'Edge اردو آواز نہیں سمجھ سکا۔ بولنے کے لیے یہی صفحہ Chrome میں کھولیں، یا لکھ لیں۔':'آواز پہچاننے کی سروس تک رسائی نہیں ہوئی۔ انٹرنیٹ دیکھیں، یا لکھ لیں۔','language-not-supported':'یہ براؤزر اردو آواز نہیں پہچانتا۔ Android فون پر Chrome آزمائیں، یا لکھ لیں۔','no-speech':'آواز سنائی نہیں دی۔ مائیک دبا کر دوبارہ بولیں۔'};

/* ---------- سننا ---------- */
let ear=null;
function hush(){if(ear)ear.stop()}
/* long: امام صاحب کے روکنے تک سنتے رہنا۔ ہر جملہ الگ سنا جاتا ہے تاکہ الفاظ دہرائے نہ جائیں */
function hear({lang='ur-PK',long,live,done,end}){
  if(ear)ear.kill();shutUp();
  let r,t='',off=false,quiet=0,err='',got=false;
  const me=ear={stop(){if(off)return;off=true;try{r.stop()}catch(e){fin()}},/* بٹن دبانے پر ادھورا جملہ بھی محفوظ رہے */flush(){if(t&&!me.dead){done(t);t=''}me.kill()},kill(){off=true;me.dead=true;try{r.abort()}catch(e){}fin()}};
  function fin(){if(me.over)return;me.over=true;if(ear===me)ear=null;if(end)end(err&&VERR[err]||(!got&&!me.dead&&!off?VERR['no-speech']:''),got,me.dead)}
  function start(){
    t='';r=new SR();r.lang=lang;r.interimResults=true;r.continuous=false;r.maxAlternatives=1;
    r.onresult=e=>{if(me.dead)return;t=[...e.results].map(x=>x[0].transcript).join(' ').replace(/\s+/g,' ').trim();if(live)live(t)};
    r.onerror=e=>{if(e.error!=='aborted'&&e.error!=='no-speech')err=VERR[e.error]?e.error:'network'};
    r.onend=()=>{if(me.dead)return;if(t){got=true;quiet=0;done(t)}else quiet++;if(long&&!off&&!err&&quiet<2)return start();fin()};
    try{r.start()}catch(e){err='service-not-allowed';fin()}
  }
  start();
}

/* ---------- بولنا: صرف سوال اور ہدایت، قرآن کبھی نہیں ---------- */
let sayN=0;
function shutUp(){sayN++;if(clip)clip.pause();if(window.speechSynthesis)speechSynthesis.cancel()}
const urVoice=()=>window.speechSynthesis&&speechSynthesis.getVoices().find(v=>/^ur\b|^ur_/i.test(v.lang));
if(window.speechSynthesis)speechSynthesis.getVoices();
/* سوال امام صاحب یا کسی ساتھی کی اپنی ریکارڈ کی ہوئی آواز میں؛ جہاں آلے میں اردو آواز نہ ہو */
const pdb=async(m,f)=>{const d=await new Promise((r,j)=>{const q=indexedDB.open('kk-voice',1);q.onupgradeneeded=()=>q.result.createObjectStore('v',{keyPath:'k'});q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)});return new Promise((r,j)=>{const t=d.transaction('v',m),q=f(t.objectStore('v'));t.oncomplete=()=>{d.close();r(q.result)};t.onerror=t.onabort=()=>j(t.error)})};
let OWN={},clip=null;
const loadOwn=()=>pdb('readonly',s=>s.getAll()).then(l=>{OWN=Object.fromEntries(l.map(x=>[x.k,x.b]))}).catch(()=>{});loadOwn();
function play(b){return new Promise(r=>{const u=URL.createObjectURL(b),a=clip=new Audio(u),d=()=>{URL.revokeObjectURL(u);if(clip===a)clip=null;r()};a.onended=a.onerror=a.onpause=d;a.play().catch(d)})}
async function say(t,k){
  shutUp();const n=sayN;if(S.profile.mute)return true;
  if(k&&OWN[k]){await play(OWN[k]);return n===sayN}
  const v=urVoice();if(!v)return true;
  return new Promise(r=>{const u=new SpeechSynthesisUtterance(t),d=()=>{clearTimeout(w);r(n===sayN)},w=setTimeout(d,2500+t.length*130);u.voice=v;u.lang=v.lang;u.rate=.95;u.onend=u.onerror=d;speechSynthesis.speak(u)});
}

/* ---------- پہلی بار کی اطلاع ---------- */
function consent(next){
  if(S.voiceOk)return next();
  vshow('بول کر لکھنے سے پہلے',`<p>آپ کی آواز کو تحریر میں بدلنے کا کام آپ کا براؤزر کرتا ہے۔ اس کے لیے آواز براؤزر کی کمپنی (مثلاً Google) کو جا سکتی ہے، اور عموماً انٹرنیٹ چاہیے۔</p><p>یہ ایپ آپ کی آواز محفوظ نہیں کرتی۔ کسی کی نجی بات نہ بولیں۔</p><div class="row"><button class="pri" data-v="agree">ٹھیک ہے، مائیک کھولیں</button><button data-v="close">ابھی نہیں</button></div>`);
  VA.agree=()=>{S.voiceOk=true;save();vclose();next()};
}
/* کھڑکی بند ہوتے ہی مائیک اور آواز بند */
function vclean(){TS++;vd.innerHTML='';if(rq)rq.r.stop();shutUp();if(ear&&!$('.mic.on'))ear.kill()}
function vclose(){if(vd.open)vd.close();vclean()}
const vshow=(t,h)=>{vd.innerHTML=`<div class="row"><h2 class="grow">${t}</h2><button class="sm" data-v="close">بند کریں</button></div>`+h;if(!vd.open)vd.showModal()};

/* ---------- ہر خانے کے ساتھ مائیک ---------- */
/* قرآن، حدیث اور خطبے کا عربی متن بول کر نہیں لکھا جاتا؛ وہ کتاب سے آتا ہے */
const canMic=e=>!e.matches('[lang=ar],[data-v-in],[data-p]')&&(e.tagName==='TEXTAREA'||['text','search'].includes(e.type));
function mics(){
  if(!SR)return;
  document.querySelectorAll('#app textarea,#app input,#dlg textarea,#dlg input').forEach(e=>{
    if(e.dataset.mic||!canMic(e))return;e.dataset.mic=1;
    const n=e.getAttribute('aria-label')||(e.closest('label')?e.closest('label').firstChild.textContent.trim():'');
    const w=document.createElement('span');w.className='microw';w.innerHTML=`<button type="button" class="sm mic" aria-label="بول کر لکھیں${n?': '+esc(n):''}">${MIC}<span>بولیں</span></button><span class="heard" role="status"></span>`;
    e.after(w);if(!e.labels.length&&n)e.setAttribute('aria-label',n);w.firstChild.onclick=ev=>{ev.preventDefault();ev.stopPropagation();dictate(e,w)};
  });
}
function dictate(e,w){
  const b=w.firstChild,h=w.lastChild;if(b.classList.contains('on'))return hush();
  if(mr)return toast('پہلے مشق کی ریکارڈنگ روکیں');
  consent(()=>{
    if(!e.isConnected)return;const one=e.tagName!=='TEXTAREA',before=e.value;let after=before;b.classList.add('on');b.lastChild.textContent='روکیں';h.textContent='سن رہا ہوں…';
    hear({lang:e.id==='fq'?'ar-SA':'ur-PK',long:!one,live:t=>h.textContent=t,
      done:t=>{if(!e.isConnected)return;e.value=one?t:[e.value.trimEnd(),t].filter(Boolean).join(' ');after=e.value;h.textContent=one?'':'سن رہا ہوں…';e.dispatchEvent(new Event('input',{bubbles:true}))},
      end:(m,got)=>{if(!w.isConnected)return;b.classList.remove('on');b.lastChild.textContent='بولیں';h.textContent=m;
        if(got&&before!==e.value){const u=document.createElement('button');u.type='button';u.className='sm';u.textContent='واپس لیں';u.onclick=x=>{x.preventDefault();x.stopPropagation();if(e.value!==after){h.textContent='آپ نے بعد میں متن بدلا ہے، اس لیے واپس نہیں لیا گیا۔';return}e.value=before;e.dispatchEvent(new Event('input',{bubbles:true}));h.textContent=''};h.append(' ',u)}}});
  });
}
let micT=0;
new MutationObserver(()=>{if(!micT)micT=setTimeout(()=>{micT=0;mics();if(ear&&!vd.open&&!$('.mic.on'))ear.kill()})}).observe(document.body,{childList:true,subtree:true});

/* ---------- الفاظ سمجھنا ---------- */
const vn=t=>anorm(t).replace(/[۔،؟!.,?:؛'"“”]/g,' ').replace(/\s+/g,' ').trim();
const has=(t,...w)=>w.some(x=>(' '+t+' ').includes(' '+vn(x)+' '));
const YES=['ہاں','جی','جی ہاں','ٹھیک','ٹھیک ہے','درست','بالکل','تیار کریں','بنا دیں','بنائیں'],NO=['نہیں','نہ','مت','رہنے دیں','چھوڑیں','چھوڑ دیں','کوئی نہیں'];
function schoolOf(t){t=vn(t).replace(/ /g,'');const h=Object.entries({d:['دیوبند'],b:['بریلو','بریلی'],a:['اہلحدیث','سلفی'],s:['شیعہ','شیعا','جعفری','اثناعشری'],o:['دیگر']}).filter(([,l])=>l.some(x=>t.includes(vn(x))));return h.length===1?h[0][0]:''}
const STOP=new Set(['خطبہ','موضوع','پر','کے','کی','کا','کو','سے','میں','اور','چاہیے','چاہتا','چاہتی','ہوں','ہے','ہیں','مجھے','بارے','ایک','جمعہ','اس','بنا','دو','دیں','بنائیں','کریں','تیار','لیے','پہ','نے','یہ','وہ','کر'].map(vn));
const wordsOf=t=>vn(t).split(/[^\u0621-\u06d3]+/).filter(y=>y.length>1&&!STOP.has(y));
/* ”نوجوانوں“ اور ”نوجوان“ جیسی صورتیں بھی مل جائیں */
const like=(a,b)=>a===b||(Math.min(a.length,b.length)>3&&(a.startsWith(b)||b.startsWith(a)));
function topics(t){
  const q=wordsOf(t);if(!q.length)return [];
  return S.plan.map(w=>{const x=S.topics[w.id],a=wordsOf(x.t),d=wordsOf(x.d||'');return {id:w.id,n:q.reduce((s,y)=>s+(a.some(z=>like(y,z))?3:d.some(z=>like(y,z))?1:0),0)}}).filter(x=>x.n).sort((x,y)=>y.n-x.n).slice(0,3).map(x=>x.id);
}

/* تیار خطبوں کے پورے متن سے قریب ترین موضوع؛ کچھ نہ ملے تو خالی، تاکہ امام صاحب خود چنیں */
function nearOf(t){
  const q=wordsOf(t);let bi='',bn=1;
  ALLT.forEach((x,i)=>{const R=READY[i],a=wordsOf(x.t),b=wordsOf(x.d+' '+R.m),c=wordsOf([R.h,R.p,R.k,R.c].join(' '));const n=q.reduce((s,y)=>s+(a.some(z=>like(y,z))?4:b.some(z=>like(y,z))?2:c.some(z=>like(y,z))?1:0),0);if(n>bn&&q.filter(y=>[...a,...b,...c].some(z=>like(y,z))).length*2>=q.length){bn=n;bi=x.id}});
  return bi;
}
/* ”مجھے صبر پر خطبہ چاہیے“ سے صرف ”صبر“ */
const cleanT=t=>t.trim().replace(/^(مجھے|ہمیں|میں)\s+/,'').replace(/\s+(کے موضوع پر|کے بارے میں|پر|پہ)(\s+(ایک|کوئی))?(\s+(خطبہ|بات|بیان).*)?$/,'').replace(/\s+(چاہیے|چاہئے|چاہیئے)$/,'').trim();

/* ---------- رہنما سوالات ---------- */
let G=null;
function guide(){
  if(mr)return toast('پہلے مشق کی ریکارڈنگ روکیں');
  G={step:S.setup||code()||S.skip?'topic':'school',school:code(),topic:'',own:'',like:'',ex:'',opts:[]};ask();
}
const GQ={
  school:()=>['آپ کا مکتبہِ فکر کیا ہے؟','مثلاً بولیں: ”دیوبندی“'],
  topic:()=>['کس موضوع پر خطبہ چاہیے؟','مثلاً بولیں: ”والدین کی خدمت“ یا ”اسی جمعہ کا موضوع“'],
  match:()=>['ان میں سے کون سا موضوع لیں؟','بولیں ”پہلا“، ”دوسرا“، ”تیسرا“ یا ”میرا موضوع“، یا بٹن دبائیں'],
  ex:()=>['اپنے محلے کی کوئی مثال بتائیں۔','ایک دو جملے کافی ہیں۔ کسی کا نام نہ لیں۔ مثال نہ ہو تو ”چھوڑیں“ کہیں۔'],
  review:()=>['کیا میں خطبہ تیار کر دوں؟','نیچے دیکھ لیں کہ سب ٹھیک ہے، پھر ”ہاں“ کہیں یا بٹن دبائیں۔']
};
const GS=['school','topic','ex','review'];
const gBtn=(k,v,t,c='')=>`<button class="${c}" data-v="${k}" data-k="${esc(v)}">${t}</button>`;
function gBody(){
  const w=thisWeek(),s=G.step;
  if(s==='school')return `<div class="grid">${Object.entries(SCHOOLS).map(([k,v])=>gBtn('gschool',k,v)).join('')}</div><button class="sm" data-v="gskip">ابھی نہیں، آگے بڑھیں</button>`;
  if(s==='topic')return `${gBtn('gtopic',w.id,'اس جمعہ کا موضوع: '+esc(S.topics[w.id].t),'wide')}<label>یا موضوع لکھیں<input data-v-in id="gt" value="${esc(G.own)}"></label><button data-v="gwrite">آگے</button>`;
  if(s==='match')return `<p>آپ نے کہا: <b>”${esc(G.own)}“</b></p><div class="stack">${G.opts.map((id,i)=>gBtn('gtopic',id,`${ur(i+1)}۔ ${esc(S.topics[id].t)}`)).join('')}${gBtn('gown','',`میرا موضوع: ”${esc(G.own)}“`)}</div>`;
  if(s==='ex')return `<label>آپ کی مثال<textarea data-v-in id="gx" placeholder="مثلاً: ہمارے محلے میں کچھ بزرگ اکیلے رہتے ہیں…">${esc(G.ex)}</textarea></label><div class="row"><button class="pri" data-v="gexok">آگے</button><button data-v="gexno">مثال چھوڑیں</button></div>`;
  const t=G.topic?S.topics[G.topic].t:G.own,had=G.topic&&S.sermons[G.topic]&&S.sermons[G.topic].blocks.some(filled);
  return `<div class="sum"><div class="row line"><span class="grow"><span class="mute">جمعہ</span> ${gText(day(w.date))}</span></div><div class="row line"><span class="grow"><span class="mute">مکتبہِ فکر</span> ${G.school?SCHOOLS[G.school]:'نہیں چنا'}</span>${gBtn('gback','school','بدلیں','sm')}</div><div class="row line"><span class="grow"><span class="mute">موضوع</span> ${esc(t)}</span>${gBtn('gback','topic','بدلیں','sm')}</div><div class="row line"><span class="grow"><span class="mute">مثال</span> ${esc(G.ex)||'نہیں'}</span>${gBtn('gback','ex','بدلیں','sm')}</div></div>
  ${G.topic?'':`<label>آپ کا اپنا موضوع ہے۔ ${G.like?'یہ تیار خطبہ اس کے قریب لگتا ہے؛ چاہیں تو بدل لیں':'قریب کا تیار خطبہ نہیں ملا؛ فہرست سے خود چنیں'}<select data-v-in id="gl">${G.like?'':'<option value="">چنیں</option>'}${ALLT.map(x=>`<option value="${x.id}" ${x.id===G.like?'selected':''}>${esc(x.t)}</option>`).join('')}</select></label>`}
  ${had?'<p class="note">اس موضوع پر آپ کا خطبہ پہلے سے موجود ہے۔ صرف خالی حصے بھریں گے؛ آپ کا لکھا ہوا نہیں بدلے گا۔</p>':''}<button class="pri wide" data-v="gmake">خطبہ تیار کریں</button>`;
}
const earBar=()=>SR?`<div class="earbar"><button class="mic big" data-v="ear" aria-label="بولیں">${MIC}<span>بولیں</span></button><p class="heard" id="vh" role="status"></p></div>`:'<p class="note">یہ براؤزر آواز نہیں پہچانتا۔ آپ بٹنوں سے یا لکھ کر جواب دے سکتے ہیں۔ بولنے کے لیے Android فون یا کمپیوٹر پر Chrome آزمائیں۔</p>';
const muteBtn=()=>`<div class="row">${urVoice()||Object.keys(OWN).length?`<button class="sm" data-v="mute">${S.profile.mute?'سوال کی آواز کھولیں':'سوال کی آواز بند کریں'}</button>`:''}<button class="sm" data-v="test">مائیک اور آواز جانچیں</button></div>${urVoice()||OWN.school?'':'<p class="mute">اس براؤزر میں اردو بولنے والی آواز نہیں، اس لیے سوال صرف لکھا ہوا آئے گا۔</p>'}`;
function ask(note=''){
  if(ear)ear.kill();const [q,h]=GQ[G.step](),i=GS.indexOf(G.step==='match'?'topic':G.step);
  vshow('بول کر خطبہ بنائیں',`<p class="mute">سوال ${ur(i+1)} از ${ur(GS.length)}</p><div class="bar"><i style="width:${(i+1)/GS.length*100}%"></i></div>${note?`<p class="note" role="status">${esc(note)}</p>`:''}<p class="vq">${q}</p><p class="mute">${h}</p>${earBar()}${gBody()}${muteBtn()}`);
  vd.scrollTop=0;speakThenHear((note?note+' ':'')+q,answer,G.step==='ex',G.step);
}
/* سوال بولنے کے بعد مائیک خود کھلتا ہے، تاکہ ایپ اپنی آواز نہ سنے */
let onEar=null;
async function speakThenHear(q,f,long,k){onEar=()=>listen(f,long);const key=vd.innerHTML.length+q;vd.dataset.q=key;const ok=await say(q,k);if(ok&&vd.open&&vd.dataset.q===key&&SR&&S.voiceOk)listen(f,long)}
function listen(f,long){
  const b=$('[data-v=ear]',vd),h=$('#vh');if(!b)return;b.classList.add('on');b.lastChild.textContent='روکیں';h.textContent='سن رہا ہوں…';let all='';
  hear({long,live:t=>h.textContent=t,done:t=>{if(long)return f(t);all=t},
    end:(m,got,dead)=>{if(!b.isConnected||dead)return;b.classList.remove('on');b.lastChild.textContent='بولیں';if(m||all)h.textContent=m||all;if(all)f(all)}});
}
function answer(t){
  const n=vn(t),s=G.step;
  if(s==='school'){const k=schoolOf(t);if(k)return VA.gschool({k});if(has(n,...NO))return VA.gskip();return ask(`”${t}“ سمجھ نہیں آیا۔ مکتبہِ فکر کا نام دوبارہ بولیں۔`)}
  if((s==='topic'||s==='match')&&n.split(' ').length<3&&has(n,...NO,...YES)){G.step='topic';return ask('موضوع کا نام بولیں، یا نیچے کا بٹن دبائیں۔')}
  if(s==='topic'){if(has(n,'اسی جمعہ','اس جمعہ','یہی موضوع','اسی موضوع','یہی')&&wordsOf(t).length<3)return VA.gtopic({k:thisWeek().id});return said(t)}
  if(s==='match'){const few=n.split(' ').length<4,i=!few?-1:has(n,'پہلا','پہلے','ایک')?0:has(n,'دوسرا','دوسرے','دو')?1:has(n,'تیسرا','تیسرے','تین')?2:-1;if(G.opts[i])return VA.gtopic({k:G.opts[i]});if(has(n,'میرا','اپنا','میرا موضوع'))return VA.gown();return said(t)}
  if(s==='ex'){if(has(n,...NO)&&wordsOf(t).length<3)return VA.gexno();const x=$('#gx');x.value=[x.value.trim(),t].filter(Boolean).join(' ');G.ex=x.value;$('#vh').textContent='لکھ لیا۔ دیکھ لیں، چاہیں تو ٹھیک کریں، پھر ”آگے“ دبائیں۔';return}
  if(has(n,...NO))return ask('ٹھیک ہے، جو بدلنا ہو اس کے ساتھ ”بدلیں“ دبائیں۔');
  if(has(n,...YES))return VA.gmake();
  ask(`”${t}“ سمجھ نہیں آیا۔ ”ہاں“ کہیں یا بٹن دبائیں۔`);
}
function said(t){t=cleanT(t);if(!wordsOf(t).length)return ask('موضوع سمجھ نہیں آیا۔ دوبارہ بولیں یا لکھ لیں۔');G.own=t;G.opts=topics(t);G.step=G.opts.length?'match':'ex';if(!G.opts.length){G.topic='';G.like=nearOf(t);if(G.back){G.back=false;G.step='review'}}ask(G.opts.length?'':'یہ موضوع فہرست میں نہیں، اس لیے آپ کا اپنا موضوع لیا گیا۔')}
function gFill(){
  const w=thisWeek(),ex=($('#gx')?$('#gx').value:G.ex).trim(),lk=$('#gl')?$('#gl').value:G.like;let id=G.topic;
  if(!id&&!lk)return ask('پہلے فہرست سے قریب کا تیار خطبہ چنیں۔');
  if(G.school&&code()!==G.school){S.profile.school=SCHOOLS[G.school];if(!chosenN())S.books=defaults(G.school)}
  if(!id){id='c-'+uid();S.topics[id]={p:PHASES.findIndex((_,i)=>lk.startsWith(i+'-')),t:G.own,d:'',v:[],like:lk};S.plan.find(x=>x.date===w.date).id=id}
  else if(id!==w.id){const a=S.plan.find(x=>x.date===w.date),b=S.plan.find(x=>x.id===id);b.id=a.id;a.id=id}
  if(ex)S.ex[w.date]=ex;mkDate='';save();vclose();write(id,!touched(S.sermons[id]));
}

/* ---------- سادہ احکام ---------- */
const PARTS={message:['مرکزی پیغام','پیغام'],hamd:['حمد','حمد و صلوۃ'],hook:['آغاز','ابتدا','شروع کی بات'],quran:['آیت','آیات','قرآن'],tafsir:['تفسیر'],hadith:['حدیث'],point:['وضاحت','بنیادی نکتہ','نکتہ'],seerah:['سیرت','واقعہ'],practice:['عملی مثال','مثال','عملی پہلو'],action:['عملی کام','کام','اس ہفتے کا کام'],summary:['خلاصہ'],dua:['دعا'],arabic:['عربی خطبہ']};
const FROMBOOK=['quran','hadith','tafsir','arabic','seerah'];
const PAGES={shelves:['کتابیں','کتابوں'],practice:['مشق'],pulpit:['منبر'],after:['خلاصہ'],arabic:['عربی خطبات','عربی خطبے'],plan:['موضوع','کیلنڈر','باون موضوعات','نصاب','سال کے موضوعات'],lectures:['لیکچر','لیکچرز'],thanks:['قدر دانی','ستارے','میرے ستارے'],result:['میرا خطبہ','خطبہ دکھائیں','خطبہ کھولیں'],learn:['سیکھیں','سبق','خطابت'],profile:['پروفائل'],home:['پہلا صفحہ','ہوم','شروع']};
const inSermon=()=>['khutba','result'].includes(tab)&&cur&&S.sermons[cur]&&S.topics[cur];
function command(t){
  const n=vn(t),act=has(n,'بدلیں','بدلو','بدل دیں','تبدیل','بدلنا','لکھیں','لکھو','دوبارہ'),open=inSermon();
  if(has(n,'بند کریں','بند کرو'))return vclose();
  if(has(n,'حذف','مٹا دیں','نکال دیں'))return hub('حذف کا کام صرف بٹن سے ہوتا ہے، تاکہ غلطی سے کچھ ضائع نہ ہو۔');
  if(has(n,'ترتیبات','سیٹنگ')){vclose();return settings()}
  if(has(n,'خالی حصے','خالی')&&active()){vclose();cur=open?cur:active();return fillSermon(cur)}
  if(has(n,'خطبہ بنائیں','خطبہ بناؤ','خطبہ بنا دو','خطبہ بنا دیں','خطبہ تیار','نیا خطبہ','خطبہ بنانا'))return guide();
  if(open){
    const s=sermon(),step=has(n,'اگلا','اگلے','آگے')?1:has(n,'پچھلا','پچھلے','پیچھے')?-1:0;
    if(step){if(s.all){s.all=false;s.i=s.i||0}s.i=Math.max(0,Math.min(s.blocks.length,(s.i||0)+step));save();vclose();tab='khutba';render();return scrollTo(0,0)}
  }
  const id=open?cur:active(),part=Object.entries(PARTS).flatMap(([k,l])=>l.map(x=>[k,x])).sort((a,b)=>b[1].length-a[1].length).find(x=>has(n,x[1]));
  if(part&&id&&(act||open&&!has(n,'صفحہ'))){cur=id;const b=sermon().blocks.filter(x=>x.type===part[0]).pop();if(!b)return hub(`اس خطبے میں ”${T[part[0]][0]}“ کا حصہ نہیں ہے۔`);return act&&!FROMBOOK.includes(b.type)?rewrite(b):showPart(b,act)}
  const pg=Object.entries(PAGES).find(([,l])=>has(n,...l));if(pg){vclose();return A.tab({k:pg[0]})}
  hub(`”${t}“ سمجھ نہیں آیا۔ نیچے کی مثالوں میں سے کوئی بولیں یا دبائیں۔`);
}
function showPart(b,act){vclose();const s=sermon();tab='khutba';if(!s.all)s.i=s.blocks.indexOf(b);save();render();if(s.all)$('#b-'+b.id).scrollIntoView({block:'start'});else scrollTo(0,0);if(act)toast('یہ حصہ کتاب سے آتا ہے؛ بدلنے کے بٹن اس کے ساتھ ہیں')}
/* نیا متن پہلے دکھایا جاتا ہے؛ امام صاحب کے ”ہاں“ کے بغیر پرانا نہیں بدلتا */
let RW=null;
function rewrite(b){
  RW={id:b.id,cur};vshow(`${T[b.type][0]} بدلیں`,`${filled(b)?`<p class="mute">ابھی یہ لکھا ہے:</p><div class="old">${esc(b.text)}</div>`:''}<p class="vq">نیا متن بولیں۔</p>${earBar()}<label>نیا متن<textarea data-v-in id="rx"></textarea></label><div class="row"><button class="pri" data-v="rwput">پرانے کی جگہ لگائیں</button><button data-v="rwadd">پرانے کے ساتھ جوڑیں</button></div>`);
  speakThenHear('نیا متن بولیں۔',t=>{const x=$('#rx');x.value=[x.value.trim(),t].filter(Boolean).join(' ');$('#vh').textContent='لکھ لیا۔ پڑھ لیں، پھر نیچے کا بٹن دبائیں۔'},true);
}
function rwSave(add){
  const t=$('#rx').value.trim();if(!t)return $('#vh')?$('#vh').textContent='پہلے نیا متن بولیں یا لکھیں۔':0;cur=RW.cur;const b=sermon().blocks.find(x=>x.id===RW.id);if(!b)return vclose();
  if(filled(b))keepVersion(`آواز سے ”${T[b.type][0]}“ بدلنے سے پہلے`);b.text=add&&b.text?b.text.trimEnd()+'\n'+t:t;sermon().ok=false;save();showPart(b);toast('حصہ بدل گیا؛ پچھلا متن ”محفوظ نسخے“ میں ہے');
}
function hub(note=''){
  if(ear)ear.kill();const ex=[...(inSermon()?['اگلا حصہ','دعا بدلیں','مثال بدلیں','خالی حصے بھر دیں']:active()?['خطبہ دکھائیں','دعا بدلیں']:[]),'مشق','منبر','کتابیں','عربی خطبات'];
  vshow('بولیں، کیا کرنا ہے؟',`${note?`<p class="note" role="status">${esc(note)}</p>`:''}<button class="pri wide" data-v="guide">نیا خطبہ بول کر بنائیں</button>${earBar()}<p class="mute">یا ان میں سے کوئی بات بولیں یا دبائیں:</p><div class="parts">${ex.map(x=>`<button class="sm" data-v="cmd" data-k="${x}">${x}</button>`).join('')}</div>${muteBtn()}`);
  speakThenHear(note||'بولیں، کیا کرنا ہے؟',command,false,note?'':'hub');
}
/* ---------- مائیک اور آواز کی جانچ ---------- */
let TS=0,TR={};
const tRow=(k,t)=>`<li id="t-${k}"><span class="num">○</span><span class="grow"><b>${t}</b><span class="mute first"></span></span></li>`;
function tSet(k,ok,m){const e=$('#t-'+k);if(!e)return;TR[k]=ok;e.className=ok===null?'now':ok?'yes':'no';e.firstChild.textContent=ok===null?'…':ok?'✓':'✕';$('.first',e).textContent=m}
function micTest(){
  if(ear)ear.kill();shutUp();TS++;TR={};
  vshow('مائیک اور آواز کی جانچ',`<p>ایک بٹن سے چاروں چیزیں جانچیں۔ جہاں مسئلہ ہو گا، وہیں حل بھی لکھا آئے گا۔</p><ul class="todo tests">${tRow('b','براؤزر')}${tRow('m','مائیک')}${tRow('u','اردو سمجھنا')}${tRow('v','سوال کی آواز')}</ul><div class="bar"><i id="lvl" style="width:0"></i></div><div id="tend"></div><button class="pri wide" data-v="runtest">جانچ شروع کریں</button><button class="sm" data-v="recq">سوال اپنی آواز میں ریکارڈ کریں</button>`);
}
async function runTest(){
  if(mr)return $('#tend').innerHTML='<p class="note">پہلے مشق کی ریکارڈنگ روکیں۔</p>';
  const n=++TS,on=()=>n===TS&&vd.open&&$('#t-b');TR={};$('#tend').innerHTML='';$('[data-v=runtest]').disabled=true;
  tSet('b',!!SR&&isSecureContext,!SR?'یہ براؤزر آواز نہیں سمجھتا۔ Chrome میں کھولیں۔':!isSecureContext?'مائیک صرف محفوظ پتے (https) پر چلتا ہے۔':'یہ براؤزر آواز سمجھنے کی سہولت دیتا ہے۔');
  tSet('m',null,'مائیک کھل رہا ہے؛ اجازت مانگی جائے تو ”Allow“ دبائیں…');
  let st,mx=0;
  try{st=await navigator.mediaDevices.getUserMedia({audio:true});if(!on()){st.getTracks().forEach(t=>t.stop());return}
    const c=new (window.AudioContext||webkitAudioContext)(),a=c.createAnalyser(),d=new Float32Array(1024);await c.resume();c.createMediaStreamSource(st).connect(a);a.fftSize=1024;tSet('m',null,'اب کچھ بولیں: ”ایک، دو، تین“');
    for(let i=0;i<50&&on();i++){a.getFloatTimeDomainData(d);const l=Math.max(...d.map(Math.abs));mx=Math.max(mx,l);$('#lvl').style.width=Math.min(100,l*250)+'%';if(mx>.08&&i>15)break;await new Promise(r=>setTimeout(r,100))}
    const name=st.getAudioTracks()[0].label;st.getTracks().forEach(t=>t.stop());c.close();if(!on())return;$('#lvl').style.width=0;
    tSet('m',mx>.02,(mx>.02?'آواز آ رہی ہے۔':'مائیک کھلا مگر آواز نہیں آئی۔ دوسرا مائیک چنیں، یا آواز کی سطح بڑھائیں۔')+(name?` (${name})`:''));
  }catch(e){if(st)st.getTracks().forEach(t=>t.stop());if(!on())return;tSet('m',false,e.name==='NotAllowedError'?'اجازت نہیں ملی۔ پتے کے ساتھ والے نشان پر دبا کر مائیک کو Allow کریں۔':e.name==='NotFoundError'?'کوئی مائیک نہیں ملا۔ مائیک لگائیں۔':'مائیک نہیں کھلا۔ شاید کوئی اور ایپ اسے استعمال کر رہی ہے۔')}
  if(TR.m&&SR){
    tSet('u',null,'اب بولیں: ”السلام علیکم“');
    const [t,m]=await new Promise(r=>{let x='';hear({live:y=>{x=y;if(on())tSet('u',null,'سنا: '+y)},done:y=>x=y,end:e=>r([x,e])})});if(!on())return;
    tSet('u',!!t,t?`آپ نے کہا: ”${t}“`:m||'اردو نہیں سمجھی جا سکی۔');
  }else tSet('u',false,'پہلے اوپر کا مسئلہ حل کریں۔');
  const v=urVoice();
  if(OWN.school||v){tSet('v',null,'سنیں…');const was=S.profile.mute;S.profile.mute=false;await say('السلام علیکم۔ آپ کا مکتبہِ فکر کیا ہے؟','school');S.profile.mute=was;if(!on())return;tSet('v',true,OWN.school?'آپ کی ریکارڈ کی ہوئی آواز چلے گی۔ سنائی نہ دے تو اسپیکر دیکھیں۔':`آواز ملی: ${v.name}۔ سنائی نہ دے تو اسپیکر دیکھیں۔`)}
  else tSet('v',false,'اس براؤزر میں اردو بولنے والی آواز نہیں۔ سوال لکھے ہوئے آئیں گے، یا نیچے کے بٹن سے انہیں اپنی آواز میں ریکارڈ کر لیں۔');
  $('[data-v=runtest]').disabled=false;$('[data-v=runtest]').textContent='دوبارہ جانچیں';
  $('#tend').innerHTML=TR.m&&TR.u?`<p class="good"><b>آپ بول کر خطبہ بنا سکتے ہیں۔</b></p><button data-v="guide">ابھی بول کر خطبہ بنائیں</button>`:'<p class="note">ابھی بول کر کام نہیں ہوگا۔ سرخ نشان والی سطر کا حل آزمائیں۔ تب تک بٹن دبا کر اور لکھ کر سب کچھ ہو سکتا ہے۔</p>';
}
/* رہنما سوال اپنی آواز میں */
const RQ={school:'آپ کا مکتبہِ فکر کیا ہے؟',topic:'کس موضوع پر خطبہ چاہیے؟',match:'ان میں سے کون سا موضوع لیں؟',ex:'اپنے محلے کی کوئی مثال بتائیں۔',review:'کیا میں خطبہ تیار کر دوں؟',hub:'بولیں، کیا کرنا ہے؟'};
let rq=null;
function recQ(){TS++;if(ear)ear.kill();shutUp();vshow('سوال اپنی آواز میں',`<p>ہر سوال کے ساتھ ”ریکارڈ“ دبائیں، سوال پڑھیں، پھر ”روکیں“ دبائیں۔ ایپ آگے یہی آواز چلائے گی۔ یہ صرف اسی آلے میں رہتی ہے۔</p><p class="mute" id="rqm" role="status"></p><ul class="todo">${Object.entries(RQ).map(([k,t])=>`<li><span class="grow">${t}</span>${OWN[k]?`<button class="sm" data-v="playq" data-k="${k}">سنیں</button><button class="sm bad" data-v="delq" data-k="${k}">ہٹائیں</button>`:''}<button class="sm" data-v="oneq" data-k="${k}" id="rq-${k}">${OWN[k]?'دوبارہ':'ریکارڈ'}</button></li>`).join('')}</ul><button data-v="test">واپس جانچ پر</button>`)}
async function oneQ(k){
  if(rq){const same=rq.k===k;rq.r.stop();if(same)return;return}
  if(mr)return $('#rqm').textContent='پہلے مشق کی ریکارڈنگ روکیں۔';
  let st;try{st=await navigator.mediaDevices.getUserMedia({audio:true})}catch(e){if($('#rqm'))$('#rqm').textContent=VERR['not-allowed'];return}
  if(!$('#rq-'+k))return st.getTracks().forEach(t=>t.stop());
  const c=[],r=new MediaRecorder(st);rq={k,r};r.ondataavailable=e=>c.push(e.data);
  r.onstop=async()=>{clearTimeout(rq.t);rq=null;st.getTracks().forEach(t=>t.stop());const b=new Blob(c,{type:r.mimeType});if(!vd.open)return;try{await pdb('readwrite',s=>s.put({k,b}));OWN[k]=b;recQ()}catch(e){if($('#rqm'))$('#rqm').textContent='محفوظ نہیں ہو سکا۔'}};
  r.start();rq.t=setTimeout(()=>r.state!=='inactive'&&r.stop(),12000);const b=$('#rq-'+k);b.classList.add('mic','on');b.textContent='روکیں';
}
const VA={
  test:()=>{if(rq)rq.r.stop();micTest()},runtest:()=>S.voiceOk?runTest():consent(()=>{micTest();runTest()}),recq:recQ,oneq:d=>oneQ(d.k),playq:d=>{shutUp();play(OWN[d.k])},delq:async d=>{await pdb('readwrite',s=>s.delete(d.k));delete OWN[d.k];recQ()},
  close:()=>vclose(),guide,ear:()=>{if(ear)return hush();shutUp();if(mr){$('#vh').textContent='پہلے مشق کی ریکارڈنگ روکیں۔';return}onEar&&onEar()},
  mute:()=>{S.profile.mute=!S.profile.mute;save();shutUp();$('[data-v=mute]',vd).textContent=S.profile.mute?'سوال کی آواز کھولیں':'سوال کی آواز بند کریں'},
  cmd:d=>command(d.k),gschool:d=>{G.school=d.k;gNext('topic')},gskip:()=>{S.skip=true;save();gNext('topic')},
  gtopic:d=>{G.topic=d.k;gNext('ex')},gown:()=>{G.topic='';G.like=nearOf(G.own);gNext('ex')},
  gwrite:()=>{const t=$('#gt').value.trim();if(!t)return ask('پہلے موضوع لکھیں یا بولیں۔');said(t)},
  gexok:()=>{G.ex=$('#gx').value.trim();G.step='review';ask()},gexno:()=>{G.ex='';G.step='review';ask()},
  gback:d=>{G.back=true;G.step=d.k;ask()},gmake:gFill,rwput:()=>rwSave(),rwadd:()=>rwSave(true)
};
/* ”بدلیں“ سے آئے ہوں تو سیدھا آخری سوال پر واپس */
function gNext(s){const b=G.back;G.back=false;G.step=b?'review':s;ask()}
A.voice=()=>{if(mr)return toast('پہلے مشق کی ریکارڈنگ روکیں');SR?consent(()=>hub()):hub()};
A.voicetest=()=>{if(dlg.open)dlg.close();micTest()};
A.voiceguide=()=>SR?consent(guide):guide();
vd.addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;const v=b.dataset.v;if(ear&&v!=='ear'&&v!=='mute')ear.flush();if(b.isConnected)VA[v](b.dataset)});
vd.addEventListener('close',()=>{if(!vd.open)vclean()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(ear)ear.kill();shutUp()}});
mics();
