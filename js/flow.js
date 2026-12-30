'use strict';
/* سادہ راستہ: پہلے پروفائل، پھر دو بڑے انتخاب، پھر ایک صفحے سے مکمل خطبہ */
const IC={home:'<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/>',make:'<path d="M4 20h16M6 16l10-10 3 3-10 10H6z"/>',learn:'<path d="M2 9l10-5 10 5-10 5zM6 11.5v5c3 3 9 3 12 0v-5M22 9v6"/>',profile:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7"/>'};
IC.books='<path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14"/>';
const icon=(k,s=26)=>`<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${IC[k]}</svg>`;
const NAV=[['home','شروع',['home']],['make','خطبہ',['plan','make','result','khutba','practice','pulpit','after','arabic']],['learn','سیکھیں',['learn','lesson','lectures']],['shelves','کتابیں',['shelves'],'books'],['profile','پروفائل',['profile','thanks','start']]];
const navHTML=()=>NAV.map(([k,t,l,ic])=>`<button data-act="nav" data-k="${k}" ${l.includes(tab)?'aria-current="page"':''}>${icon(ic||k,24)}${t}</button>`).join('');

/* ---------- پہلی بار: نام، مکتبہِ فکر، کتابیں ---------- */
let wz=0,wzBack='';
/* یہ صفحے پروفائل کے بغیر بھی کھلتے ہیں */
const FREE=['home','learn','lectures','lesson','practice','start'];
const WT=['آپ کا تعارف','مکتبہِ فکر','آپ کی کتابیں'];
function start(){
  const edit=S.setup&&wzBack,I=(k,n,ph)=>`<label>${n}<input data-p="${k}" value="${esc(S.profile[k])}" placeholder="${ph}"></label>`;
  const top=edit?`<div><button class="sm" data-act="wzend">واپس</button></div><section><h1>${WT[wz]}</h1></section>`
    :`<section class="hello">${wz?'':S.setup?'<h1>اپنا پروفائل دیکھ لیں</h1><p>آپ کے پچھلے جواب محفوظ ہیں۔ جو چاہیں بدلیں، پھر ۵۲ جمعوں کا کیلنڈر کھلے گا۔</p><button class="sm" data-act="wzdone">سب ٹھیک ہے، سیدھا کیلنڈر پر جائیں</button>':'<h1>پہلے اپنا پروفائل بنائیں</h1><p>تین چھوٹے قدم، پھر ۵۲ جمعوں کا کیلنڈر کھلے گا۔</p>'}<ol class="dots" aria-label="قدم ${ur(wz+1)} از ۳">${WT.map((t,i)=>`<li class="${i<wz?'ok':i===wz?'on':''}"><span class="num">${i<wz?'✓':ur(i+1)}</span>${t}</li>`).join('')}</ol></section>`;
  let c='';
  if(wz===0)c=`<section class="card block">${I('name','آپ کا نام','مثلاً: مولانا عبد اللہ')}${I('mosque','مسجد کا نام','مثلاً: جامع مسجد نور')}${I('city','شہر یا محلہ','')}<p class="mute">یہ نام صرف آپ کے پرنٹ اور شکریہ نامے پر آئے گا، اور اسی آلے میں رہے گا۔ چاہیں تو خالی چھوڑ دیں۔</p></section>`;
  if(wz===1)c=`<section class="stack">${Object.entries(SCHOOLS).map(([k,v])=>`<button class="pick" data-act="wschool" data-k="${k}" aria-pressed="${k===code()}">${v}</button>`).join('')}${code()==='o'?`<label>اپنا مکتبہِ فکر لکھیں (اختیاری)<input data-p="other" value="${esc(S.profile.other)}"></label>`:''}<p class="mute">اگلے صفحے پر اسی کے مطابق کتابیں پہلے سے چنی ہوں گی؛ آپ بدل سکتے ہیں۔ ”دیگر“ میں سب کتابیں آپ خود چنیں گے۔</p></section>`;
  if(wz===2)c=booksStep();
  const next=edit?'<button class="pri wide" data-act="wzend">ٹھیک ہے</button>':wz===1?`<div class="row"><button data-act="wz" data-i="0">پیچھے</button>${code()?'<button class="pri grow" data-act="wz" data-i="2">آگے</button>':''}</div>`:`<div class="row stick">${wz?'<button data-act="wz" data-i="1">پیچھے</button>':'<button data-act="nav" data-k="home">واپس</button>'}<button class="pri grow" data-act="${wz===2?'wzdone':'wz'}" data-i="1">${wz===2?'مکمل ہوا، آگے چلیں':'آگے'}</button></div>`;
  return top+c+next;
}
/* جن کتابوں کا متن ایپ میں ہے؛ خطبے کا مواد انہی سے آتا ہے */
const TXTB=[['hadith','صحیح البخاری','عربی متن، نمبر کے ساتھ'],['hadith','صحیح مسلم','عربی متن، نمبر کے ساتھ'],['hadith','الکافی (اصول، فروع، روضہ)','عربی متن، جلد اور صفحے کے ساتھ؛ جمعہ کے عربی خطبے بھی'],['tafsir',IKN,'اردو متن، ہر آیت کے ساتھ'],['khutbat','اللطائف المستحسنة بجمع خطب شهور السنة','مکمل عربی خطبات: پہلا اور دوسرا'],['khutbat','الخطب المنبرية','مکمل عربی خطبات: پہلا اور دوسرا']];
const myTexts=()=>S.mybooks.filter(b=>MYTXT.includes(b.t));
function booksStep(){
  const o=Object.entries(TRS).map(([k,v])=>[k,v[0]]);
  const ln=(k,t,n)=>`<label class="check line"><input type="checkbox" data-ch="book" data-s="${k}" data-t="${esc(t)}" ${(S.books[k]||[]).includes(t)?'checked':''}><span><b>${esc(t)}</b><span class="mute first">${esc(n)}</span></span></label>`;
  return `<section class="card block"><h2>خطبے کا مواد کن کتابوں سے آئے؟</h2><p class="note"><b>خطبہ صرف ان کتابوں سے بنے گا جن پر آپ یہاں نشان لگائیں گے۔</b> جس پر نشان نہیں، اس سے کچھ نہیں آئے گا۔</p>
  <label>قرآن کا اردو ترجمہ<select data-p="tr">${o.map(([v,x])=>`<option value="${v}" ${v===trKey()?'selected':''}>${x}</option>`).join('')}</select></label>
  <div>${TXTB.map(x=>ln(...x)).join('')}${myTexts().map(b=>ln(b.k,b.t,`${b.a} · آپ کی اپنی فائل`)).join('')}</div>
  <div><button data-act="addtext">اپنی کتاب کی فائل ڈالیں (Word)</button></div></section>
  <details class="card" data-sh="more" ${openSh.has('more')?'open':''}><summary>اپنی باقی کتابیں چنیں (${ur(chosenN())} منتخب)</summary><p class="mute">ان کتابوں کا متن ایپ میں نہیں، اس لیے ان سے مواد خود نہیں آتا۔ چننے پر ان کا نام اقتباس لکھتے وقت سامنے آئے گا۔</p><div class="stack">${SHELVES.map(shelfHTML).join('')}</div></details>`;
}
function profile(){
  const p=S.profile,L=(t,v,i)=>`<div class="row line"><span class="grow"><span class="mute first">${t}</span><b>${esc(v)}</b></span><button class="sm" data-act="wzedit" data-i="${i}">بدلیں</button></div>`;
  return `<section><h1>میرا پروفائل</h1></section><section class="card">${L('نام اور مسجد',[p.name,p.mosque,p.city].filter(Boolean).join('، ')||'ابھی نہیں لکھا',0)}${L('مکتبہِ فکر',code()==='o'?['دیگر',p.other].filter(Boolean).join(': '):p.school||'ابھی نہیں چنا',1)}${L('کتابیں اور ترجمہ',`${ur(chosenN())} کتابیں · ترجمہ: ${TRS[trKey()][0]}`,2)}</section>
  ${starStrip()}<div class="grid"><button data-act="tab" data-k="shelves">تمام کتابی شیلفیں</button><button data-act="voicetest">مائیک اور آواز جانچیں</button><button data-act="settings">ترتیبات اور نقل محفوظ کرنا</button></div>`;
}

/* ---------- پہلا صفحہ: صرف دو انتخاب ---------- */
function home(){
  const n=lessons().filter(l=>S.learn[l[0]]).length;cur=null;mkDate='';
  return `<section class="hello"><h1>السلام علیکم${S.profile.name?'، '+esc(S.profile.name):''}</h1><p>آج کیا کرنا ہے؟</p></section>
  <div class="choices">${[['a','learn','آئیں خطابت سیکھیں','جو منبر پر بہتر بولنا چاہتے ہیں','۲۳ لیکچر، منبر کے آداب، تلاوت اور مشق','سیکھنا شروع کریں',''],['b','make','خطبہ تیار کریں','جنہیں اس جمعہ کا خطبہ چاہیے','پہلے پروفائل اور کتابیں، پھر ۵۲ جمعوں کا کیلنڈر، پھر مکمل خطبہ','تیاری شروع کریں',' data-w="1"']].map(([c,k,t,w,d,g,x])=>`<button class="choice ${c}" data-act="nav" data-k="${k}"${x}><span class="ch"><span class="tile">${icon(k,32)}</span><b>${t}</b></span><span class="who">${w}</span><span class="mute">${d}</span>${k==='learn'&&n?`<span class="tag">${ur(n)} سبق مکمل</span>`:''}<span class="go">${g}</span></button>`).join('')}</div>`;
}

/* ---------- خطابت سیکھیں ---------- */
/* پورا راستہ: لیکچر، آداب، خطبے کی بناوٹ، تلاوت، اپنی اصلاح۔ ہر سبق [شناخت، عنوان، نکات، مرحلہ] */
const COURSE=[
 ['آدابِ خطابت','لہجہ، نظر، وقت، اختلاف اور وہ باتیں جن سے بچنا ہے',GUIDE.map((g,i)=>['g'+i,g[0],g[1]])],
 ['خطبہ کیسے بنتا ہے','خطبے کا ہر حصہ کیا کام کرتا ہے',[ORDER.slice(0,5),ORDER.slice(5)].map((l,i)=>['s'+i,i?'خطبے کا دوسرا نصف':'خطبے کا پہلا نصف',l.map(k=>`<b>${T[k][0]}:</b> ${T[k][1]}`)])],
 ['تلاوت کی درستی','آیات صحیح مخارج کے ساتھ پڑھنا',TILAWAT.map((t,i)=>['t'+i,t[0],t[1]])],
 ['اپنا جائزہ','خطبے کے بعد خود سے پوچھیں',[['r0','ہر جمعہ کے بعد یہ سوال',REVIEW]]]];
const LT='۲۳ لیکچروں کی رہنمائی';
const lessons=()=>[...LECTURES.flatMap(([,,l])=>l.map(x=>[x[0],x[1],x[2],LT])),...COURSE.flatMap(([g,,l])=>l.map(x=>[...x,g]))];
let lesN=0;
function learn(){
  const l=lessons(),n=l.filter(x=>S.learn[x[0]]).length,nx=l.findIndex(x=>!S.learn[x[0]]);let i=0;
  const rows=q=>q.map(x=>{const k=i++;return `<button class="les" data-act="lesson" data-i="${k}"><span class="num">${S.learn[x[0]]?'✓':ur(k+1)}</span><span class="grow">${x[1]}</span></button>`}).join(''),ct=q=>`${ur(q.filter(x=>S.learn[x[0]]).length)} از ${ur(q.length)}`;
  const st=(k,t,d,c,h)=>`<details class="card stp" data-sh="L${k}" ${openSh.has('L'+k)?'open':''}><summary><span class="num">${ur(k)}</span> ${t}${c?` <span class="mute">(${c})</span>`:''}</summary><p class="mute">${d}</p><div class="stack">${h}</div></details>`,all=LECTURES.flatMap(x=>x[2]);
  return `<section><h1>آئیں خطابت سیکھیں</h1><p>شروع سے آخر تک، ایک ایک چھوٹا سبق۔ ترتیب سے چلیں یا جو چاہیں کھولیں۔</p></section>
  <section class="card"><b>${ur(n)} از ${ur(l.length)} سبق مکمل</b><div class="bar"><i style="width:${n/l.length*100}%"></i></div><button class="pri wide top" data-act="lesson" data-i="${nx<0?0:nx}">${nx<0?'سب سبق مکمل! دوبارہ دیکھیں':n?'اگلا سبق: '+l[nx][1]:'پہلا سبق شروع کریں'}</button></section>
  ${st(1,LT,'تربیتِ ائمہ کورس کے تمام لیکچروں کے اہم نکات',ct(all),LECTURES.map(([t,,q])=>`<h3>${t}</h3>${rows(q)}`).join(''))}
  ${COURSE.map(([t,d,q],k)=>st(k+2,t,d,ct(q),rows(q))).join('')}
  ${st(6,'خود مشق کریں','بول کر ریکارڈ کریں، سنیں، اور ایک مکمل نمونہ دیکھیں۔','','<button data-act="tab" data-k="practice">بول کر مشق کریں</button><button data-act="sample">نمونہ خطبہ دیکھیں</button><p><a href="https://www.youtube.com/playlist?list=PLZsbws3T6TIegyUIvIe43EU7iXCp-Vhx1" target="_blank" rel="noopener">اصل لیکچر یوٹیوب پر سنیں</a></p>')}
  <button class="wide" data-act="nav" data-k="make" data-w="1">سیکھ لیا؟ اب خطبہ تیار کریں</button>
  <p class="note">سبق ہمارے الفاظ میں خلاصہ ہیں۔ جن روایات، ناموں اور اعداد کی علماء سے تصدیق باقی ہے، وہ شامل نہیں کیے گئے۔</p>`;
}
function lesson(){
  const l=lessons(),[n,t,q,g]=l[lesN];
  return `<div><button class="sm" data-act="tab" data-k="learn">تمام سبق</button></div><section><p class="kicker">سبق ${ur(lesN+1)} از ${ur(l.length)} · ${g}</p><h1>${t}</h1></section><section class="card big">${list(q)}${typeof n==='number'||/^\d/.test(n)?`<p class="mute">کورس کا لیکچر ${ur(n)}</p>`:''}</section>
  <div class="row">${lesN?`<button data-act="lesson" data-i="${lesN-1}">پیچھے</button>`:''}<button class="pri grow" data-act="learned">${lesN<l.length-1?'سمجھ گیا، اگلا سبق':'سمجھ گیا، مکمل'}</button></div>`;
}

/* ---------- خطبہ تیار کریں: سب کچھ ایک صفحے پر ---------- */
let mkDate='';
const mkWeek=()=>S.plan.find(w=>w.date===mkDate)||thisWeek();
const OPTS={tafsir:'تفسیر',hadith:'حدیث: عربی متن اور اردو مفہوم',arabic:'عربی خطبہ: پہلا اور دوسرا',practice:'عملی رہنمائی',dua:'دعا'};
/* ایپ کے اپنے لکھے ہوئے حصے: صرف تب آتے ہیں جب امام صاحب خود اجازت دیں */
const OWNW=['message','hook','point','practice','action','summary','dua'];
/* متن صرف اس کتاب سے جس پر امام صاحب نے نشان لگایا؛ کوئی متبادل نہیں */
const srcOn=(k,t)=>(S.books[k]||[]).includes(t);
const srcList=()=>[...TXTB.filter(x=>srcOn(x[0],x[1])).map(x=>x[1]),...myTexts().filter(b=>srcOn(b.k,b.t)).map(b=>b.t)];
const arOK=g=>g==='s'?srcOn(...TXTB[2]):srcOn(...TXTB[g==='a'?5:4]);
const arFrom=()=>[arGroup(),'h','a','s'].find(arOK);

/* ---------- ۵۲ جمعوں کا کیلنڈر: صرف مشورہ ---------- */
function plan(){
  const now=thisWeek(),aw=afterWeek(),d0=day(now.date),mon=w=>{const d=day(w.date);return gText(d).replace(/^\S+\s/,'')+' '+ur(d.getFullYear())},mk0=mon(now);
  const has=w=>S.sermons[w.id]&&S.sermons[w.id].blocks.some(filled),next=S.plan.filter(w=>w.date>=now.date),old=S.plan.filter(w=>w.date<now.date),ms=[...new Set(next.map(mon))];
  const row=(w,past)=>{const t=S.topics[w.id],d=day(w.date);return `<div class="week ${w===now?'now':''} ${S.done[w.id]?'done':''}"><div class="when">${gText(d)}<br> ${hText(d)}</div><div class="grow"><b>${esc(t.t)}</b><p class="mute">${PHASES[t.p].t}${has(w)?' · <b>خطبہ محفوظ ہے</b>':''}</p></div><div class="row"><button class="sm ${w===now?'pri':''}" data-act="open" data-id="${w.id}">${has(w)?'خطبہ کھولیں':'یہ خطبہ بنائیں'}</button>${past?`<label class="check"><input type="checkbox" data-ch="done" data-id="${w.id}" ${S.done[w.id]?'checked':''}>ہو گیا</label>`:`<button class="sm" data-act="change" data-date="${w.date}">بدلیں</button><button class="sm ic" data-act="mv" data-date="${w.date}" data-i="-1" aria-label="ایک ہفتہ پہلے" ${w===now?'disabled':''}>▲</button><button class="sm ic" data-act="mv" data-date="${w.date}" data-i="1" aria-label="ایک ہفتہ بعد" ${w===S.plan[51]?'disabled':''}>▼</button>`}</div></div>`};
  return `${trail()}<section><h1>۵۲ جمعوں کا کیلنڈر</h1><p>یہ ترتیب صرف ایک مشورہ ہے۔ اسی پر چلیں، یا جو موضوع چاہیں بدل لیں۔</p></section>
  ${aw!==now?`<p class="note">پچھلے جمعہ (${esc(S.topics[aw.id].t)}) کا خلاصہ اور جائزہ باقی ہے۔ <button class="sm" data-act="tab" data-k="after">ابھی کریں</button></p>`:''}
  <section class="card block"><p class="kicker">اس جمعہ · ${gText(d0)} · اندازاً ${hText(d0)}</p><p class="topic">${esc(S.topics[now.id].t)}</p>${S.topics[now.id].d?`<p class="mute">${esc(S.topics[now.id].d)}</p>`:''}<button class="pri wide" data-act="open" data-id="${now.id}">${has(now)?'محفوظ خطبہ کھولیں':'اسی موضوع پر خطبہ بنائیں'}</button>${otherTopics(now)}</section>
  <section><h2>پورا سال</h2></section>${ms.map(m=>{const q=next.filter(w=>mon(w)===m);return `<details class="card" data-sh="M${m}" ${openSh.has('M'+m)?'open':''}><summary>${m} <span class="mute">(${ur(q.length)} جمعے)</span></summary>${q.map(w=>row(w)).join('')}</details>`}).join('')}
  ${old.length?`<details class="card" data-sh="Mold" ${openSh.has('Mold')?'open':''}><summary>گزرے ہوئے جمعے (${ur(old.length)})</summary>${old.map(w=>row(w,1)).join('')}</details>`:''}
  <div class="row"><button class="sm" data-act="resetplan">تجویز کردہ ترتیب واپس لائیں</button></div>
  <p class="note">۵۲ جمعوں کی یہ تقسیم مدرسہ ڈاٹ پی کے کے عنوانات سے بنا ہوا مسودہ ہے۔</p>
  ${more(now)}${starStrip()}`;
}
let oldPlan=null;
function resetPlan(){
  oldPlan=copyOf(S.plan);const now=thisWeek().date,past=S.plan.filter(w=>w.date<now).map(w=>w.id),o=makePlan(day(S.plan[0].date)),rest=o.map(w=>w.id).filter(x=>!past.includes(x)),fut=S.plan.filter(w=>w.date>=now);
  fut.forEach(w=>{const x=(o.find(y=>y.date===w.date)||{}).id,i=rest.indexOf(x);w.id=i<0?'':rest.splice(i,1)[0]});fut.forEach(w=>{if(!w.id)w.id=rest.shift()});
  save();render();toast('تجویز کردہ ترتیب لگ گئی',true,'undoplan');
}

/* ---------- خطبہ بنائیں ---------- */
function make(){
  const w=mkWeek(),t=S.topics[w.id],d=day(w.date),o=S.opt,src=srcList(),sh=o.len==='short',off={tafsir:!srcOn('tafsir',IKN),hadith:!TXTB.some(x=>x[0]==='hadith'&&srcOn(x[0],x[1])),arabic:!arFrom()},H=(n,x)=>`<h2><span class="num">${ur(n)}</span> ${x}</h2>`,P=(act,k,on,a,b)=>`<button class="pick" data-act="${act}" data-k="${k}" aria-pressed="${on}"><b>${a}</b><span>${b}</span></button>`;
  return `${trail()}<section><p class="kicker">جمعہ ${gText(d)} · اندازاً ${hText(d)}</p><h1>خطبہ تیار کریں</h1><p>سب کچھ پہلے سے چنا ہوا ہے۔ جو چاہیں بدلیں، ورنہ سیدھا سبز بٹن دبا دیں۔</p></section>
  <section class="card block">${H(1,'موضوع')}<p class="topic">${esc(t.t)}</p>${t.d?`<p class="mute">${esc(t.d)}</p>`:''}${otherTopics(w)}</section>
  <section class="card block">${H(2,'مواد کہاں سے آئے؟')}<div class="grid two">${P('optown','',!o.own,'صرف میری چنی ہوئی کتابوں سے','ایپ اپنی طرف سے کوئی وضاحت یا بات شامل نہیں کرے گی')}${P('optown','1',!!o.own,'ساتھ ایپ کی آسان وضاحت بھی','آغاز، وضاحت، عمل، خلاصہ اور دعا ایپ کے الفاظ میں')}</div>
  <p><b>آپ کی چنی ہوئی کتابیں:</b></p><div class="parts"><span class="tag">قرآن مجید، ترجمہ: ${TRS[trKey()][0]}</span>${src.map(x=>`<span class="tag">${esc(x)}</span>`).join('')}</div>${src.length?'':'<p class="note">آپ نے ایسی کوئی کتاب نہیں چنی جس کا متن ایپ میں ہو، اس لیے خطبے میں صرف آیات آئیں گی۔</p>'}<div><button class="sm" data-act="wzedit" data-i="2">کتابیں بدلیں</button></div></section>
  <section class="card block">${H(3,'لمبائی')}<div class="grid two">${P('optlen','short',sh,'مختصر','ایک آیت، ایک حدیث، تفسیر کے بغیر')}${P('optlen','full',!sh,'مکمل','ہر آیت، اس کی تفسیر اور حدیث کے ساتھ')}</div></section>
  <section class="card block">${H(4,'کیا کیا شامل ہو؟')}<div>${Object.entries(OPTS).filter(([k])=>o.own||!OWNW.includes(k)).map(([k,v])=>{const no=off[k]||k==='tafsir'&&sh;return `<label class="check"><input type="checkbox" data-ch="opt" data-k="${k}" ${o.off[k]||no?'':'checked'} ${no?'disabled':''}>${v}${off[k]?' <span class="mute">(اس کی کتاب نہیں چنی)</span>':''}</label>`}).join('')}</div></section>
  <section class="card block">${H(5,'اپنے محلے کی مثال (اختیاری)')}<textarea data-ch="mex" aria-label="اپنے محلے کی مثال" placeholder="ایک دو جملے لکھیں یا بولیں۔ کسی کا نام نہ لیں۔">${esc(S.ex[w.date])}</textarea></section>
  <button class="pri wide done stick" data-act="done">خطبہ بنائیں</button><button class="wide" data-act="voiceguide">یا بول کر اس جمعہ کا خطبہ بنائیں</button>
  ${fold('مزید سہولتیں',`<div class="grid"><button data-act="self">خود ایک ایک حصہ لکھوں گا</button><button data-act="tab" data-k="arabic">تمام عربی خطبات</button><button data-act="mine">میرے پچھلے خطبات</button><button data-act="find">کتابوں میں تلاش</button><button data-act="sample">نمونہ خطبہ</button></div>`)}`;
}
const sigOf=s=>JSON.stringify(s.blocks);
const touched=s=>s&&s.blocks.some(filled)&&s.sig!==sigOf(s);
function done(){
  const id=mkWeek().id;if(readyIx(id)<0)return askLike(id);
  if(!touched(S.sermons[id]))return write(id,true);
  dlg.innerHTML=head('آپ کا خطبہ پہلے سے موجود ہے')+`<p>اس میں آپ کی اپنی تبدیلیاں بھی ہیں۔ کیا کریں؟</p><div class="stack"><button class="pri" data-act="write" data-k="">میرا لکھا رہنے دیں، صرف خالی حصے بھریں</button><button data-act="write" data-k="1">نیا خطبہ لکھیں (پرانا ”محفوظ نسخے“ میں رہے گا)</button></div>`;if(!dlg.open)dlg.showModal();
}
async function write(id,anew){
  const q=await ownQuotes(id),tf=await moreTafsir(id),ex=(S.ex[mkWeek().date]||'').trim();cur=id;
  if(anew&&S.sermons[id]){if(touched(S.sermons[id]))keepVersion('نیا خطبہ لکھنے سے پہلے');delete S.sermons[id]}
  fillSermon(id);const s=sermon(),l=s.blocks,add=(b,t)=>{if(l.some(x=>(x.text||'').includes(b.text)))return;const i=l.findIndex(x=>x.type===t);l.splice(i<0?l.length:i,0,b)};
  if(anew)s.strict=!S.opt.own;tf.forEach(b=>{const i=l.map(x=>x.type).lastIndexOf('tafsir');if(i>=0&&!l.some(x=>x.type==='tafsir'&&x.page===b.page))l.splice(i+1,0,b)});q.forEach(b=>add(b,l.some(x=>x.type==='point')?'point':'arabic'));if(ex)add(mk('practice',{text:EXT+ex}),l.some(x=>x.type==='action')?'action':'arabic');
  const m=words()/S.profile.wpm;s.min=[5,10,15,20,25,30,40].find(x=>x>=Math.round(m))||40;s.ok=false;if(anew)s.sig=sigOf(s);save();go('result');toast('ماشاء اللہ، خطبہ تیار ہے');
}
const EXT='ہمارے اپنے محلے کی ایک مثال لیجیے۔ ';
/* باقی آیات کی تفسیر: ابن کثیر چنی ہو تو موضوع کے قریب ترین حصہ، لفظ بہ لفظ */
async function moreTafsir(id){
  const P=S.opt,o=[];if(P.len==='short'||P.off.tafsir||!srcOn('tafsir',IKN))return o;
  const i=readyIx(id),R=READY[i],ws=new Set(wordsOf([ALLT[i].t,ALLT[i].d,R.m,R.p].join(' ')));
  for(const r of ALLT[i].v.filter(x=>x!==R.ik[0]).slice(0,2)){
    const v=verse(r);let d;try{d=await load('ik-'+v.s,`ik/${v.s}.js`)}catch(e){continue}
    const vw=new Set([...ws,...wordsOf(vUr(v))]);let c='',best='',bn=2;
    for(const x of (d.p[d.i[v.a-1]]||'').match(/[^۔؟]+[۔؟]*/g)||[]){c+=x;if(c.length<330)continue;const n=[...new Set(wordsOf(c))].filter(y=>vw.has(y)).length;if(n>bn&&c.length<900){bn=n;best=c.trim()}c=''}
    if(best)o.push(mk('tafsir',{book:IKN,author:IKA,page:vref(v),text:best,auto:1}));
  }
  return o;
}
/* امام صاحب کی اپنی فائلوں سے موضوع کے قریب ترین پیراگراف، لفظ بہ لفظ */
async function ownQuotes(id){
  const t=S.topics[id],R=READY[readyIx(id)],a=wordsOf(t.t),c=wordsOf((t.d||'')+' '+R.m),o=[];
  for(const b of myTexts().filter(b=>srcOn(b.k,b.t)).slice(0,3)){
    let p;try{p=await myText(b.t)}catch(e){continue}
    let best=-1,bn=0;p.forEach((x,i)=>{if(x.length<40||x.length>900)return;const w=new Set(wordsOf(x)),hit=l=>[...new Set(l)].filter(y=>w.has(y)||[...w].some(z=>like(y,z))).length,h=hit(a),n=h*3+hit(c);if(h&&n>=4&&n>bn){bn=n;best=i}});
    if(best>=0)o.push(mk('book',{text:p[best],src:[b.t,b.a].filter(Boolean).join('، '),page:'پیراگراف '+ur(best+1),auto:1}));
  }
  return o;
}

/* ---------- تیار خطبہ: پڑھیں، کاپی کریں، محفوظ کریں ---------- */
const refs=()=>[...new Set(ready().map(source).filter(Boolean))];
const who=()=>[S.profile.name,S.profile.mosque,S.profile.city].filter(Boolean).join('، ');
const weekOf=id=>S.plan.find(w=>w.id===id);
const partHTML=b=>b.type==='quran'?`<p class="ayah" lang="ar">${esc(vAr(b))}</p><p>${esc(vUr(b))}</p>`:b.type==='arabic'?arBody(b.text):(b.arabic?`<p class="ayah" lang="ar">${esc(b.arabic)}</p>`:'')+`<p class="pre">${esc(b.text)}</p>`;
function docHTML(edit){
  const w=weekOf(cur),r=refs();
  return `<header class="dh"><p class="ayah" lang="ar">${esc(QURAN[0].v[0][0])}</p><h1>${esc(S.topics[cur].t)}</h1><p class="mute">${esc([w&&'جمعہ '+gText(day(w.date)),who()].filter(Boolean).join(' · '))}</p></header>
  ${ready().map(b=>`<section class="pt ${b.type==='message'?'msg':''}"><div class="row"><h2 class="grow">${T[b.type][0]}</h2>${edit?`<button class="sm" data-act="edit" data-id="${b.id}" aria-label="${T[b.type][0]} بدلیں">بدلیں</button>`:''}</div>${partHTML(b)}${source(b)?`<p class="src">${esc(ur(source(b)))}</p>`:''}</section>`).join('')}
  ${r.length?`<section class="pt"><h2>حوالہ جات</h2><ol class="refs">${r.map(x=>`<li>${esc(ur(x))}</li>`).join('')}</ol></section>`:''}`;
}
/* پانچ قدم: موضوع، خطبہ، مشق، منبر، خلاصہ؛ خطبے کے ہر صفحے کے اوپر اور پہلے صفحے پر */
function trail(){
  const c=weekOf(cur),p=progress(thisWeek()),q=c?progress(c):p,on={khutba:'result',make:'result'}[tab]||tab;if(!S.setup)return '';
  const L=[['plan',q[0]],['result',q[1]],['practice',p[2]],['pulpit',p[3]],['after',p[4]]];
  return `<div class="trail" role="group" aria-label="خطبے کے پانچ قدم">${L.map(([k,ok],i)=>`<button data-act="tab" data-k="${k}" ${k===on?'aria-current="step"':''}><span class="num">${ok?'✓':ur(i+1)}</span>${PATH[i][1]}</button>`).join('')}</div>`;
}
/* اس جمعہ کے لیے دوسرے مرحلوں کے تین موضوع، یا اپنا */
function otherTopics(w){
  const t=S.topics[w.id],alts=S.plan.filter(x=>x.date>w.date&&!S.done[x.id]&&S.topics[x.id].p!==t.p).filter((x,i,a)=>a.findIndex(y=>S.topics[y.id].p===S.topics[x.id].p)===i).slice(0,3);
  return `<details class="sub"><summary>کوئی اور موضوع چاہیے؟</summary>${alts.map(a=>`<div class="alt row"><span class="grow"><b>${esc(S.topics[a.id].t)}</b><span class="mute first">${PHASES[S.topics[a.id].p].t}</span></span><button class="sm" data-act="swap" data-date="${w.date}" data-id="${a.id}">یہ موضوع لیں</button></div>`).join('')}<div class="row top"><button data-act="custom" data-date="${w.date}">اپنا موضوع لکھیں</button><button data-act="change" data-date="${w.date}">تمام موضوعات میں سے چنیں</button></div></details>`;
}
function more(w){
  const t=S.topics[w.id],n=Object.keys(S.topics).filter(k=>S.topics[k].p===t.p&&S.done[k]).length,b=chosenN();
  return `<section><h2>مزید</h2><div class="grid more">${[
    ['میری کتابیں',b?`${ur(b)} کتابیں منتخب ہیں۔ خطبے کے حوالے انہی سے لگتے ہیں۔`:'ابھی کوئی کتاب نہیں چنی۔','shelves','کتابیں دیکھیں'],
    ['مکمل عربی خطبات','پہلا اور دوسرا خطبہ، شروع سے آخر تک؛ ہر جمعہ، رمضان اور عیدین کے لیے','arabic','عربی خطبات دیکھیں'],
    ['سال بھر کے ۵۲ موضوعات',`یہ جمعہ مرحلہ ${ur(t.p+1)} میں ہے: ${PHASES[t.p].t}۔ اس کے ${ur(n)} جمعے مکمل ہوئے۔`,'plan','فہرست دیکھیں'],
    ['۲۳ لیکچروں کی رہنمائی','تربیتِ ائمہ کورس کے تمام لیکچروں کے اہم نکات','learn','لیکچر دیکھیں']
  ].map(([a,c,k,x])=>`<div class="card"><b>${a}</b><p class="mute">${c}</p><button class="sm" data-act="tab" data-k="${k}">${x}</button></div>`).join('')}</div></section>`;
}
function result(){
  const s=sermon(),m=Math.max(1,Math.round(words()/S.profile.wpm)),auto=s.blocks.some(b=>b.auto),miss=s.blocks.filter(b=>!cited(b)).length;
  return `${s.sample?'<div><button class="sm" data-act="tab" data-k="learn">واپس</button></div>':trail()}<section><p class="kicker">تقریباً ${ur(m)} منٹ</p><h1>${s.sample?'نمونہ خطبہ':'آپ کا خطبہ تیار ہے'}</h1></section>
  <div class="tools2"><button class="pri" data-act="copy" data-k="full">کاپی کریں</button><button class="pri" data-act="pdf">PDF محفوظ کریں</button><button data-act="word">Word فائل</button><button data-act="minbar">منبر پر کھولیں</button></div>
  <p class="mute">PDF کے لیے کھلنے والی کھڑکی میں ”Save as PDF“ چنیں۔ کوئی حصہ بدلنا ہو تو اس کے ساتھ ”بدلیں“ دبائیں۔</p>
  <article class="card paper">${docHTML(true)}</article>
  ${miss?`<p class="note">${ur(miss)} حصے شامل نہیں، کیونکہ ان کا حوالہ مکمل نہیں۔</p>`:''}
  ${!s.sample&&!S.opt.off.hadith&&!s.blocks.some(b=>b.type==='hadith')?`<p class="note">حدیث شامل نہیں ہوئی، کیونکہ اس موضوع کی تیار حدیث آپ کی چنی ہوئی کتابوں میں نہیں۔ <button class="sm" data-act="wzedit" data-i="2">کتابیں بدلیں</button> <button class="sm" data-act="find">خود حدیث تلاش کریں</button></p>`:''}
  ${s.sample||!OWNW.some(k=>!s.blocks.some(b=>b.type===k))?'':`<section class="card block"><h2>اپنی بات شامل کریں (اختیاری)</h2><p class="mute">خطبے میں کتابوں کا مواد ہے۔ جو حصہ اپنے الفاظ میں کہنا چاہیں، اسے کھولیں؛ لکھیں یا بولیں۔</p><div class="parts">${OWNW.filter(k=>!s.blocks.some(b=>b.type===k)).map(k=>`<button class="sm" data-act="addown" data-k="${k}">+ ${T[k][0]}</button>`).join('')}</div></section>`}
  <section class="card block"><h2>منبر سے پہلے</h2><p>یہ مسودہ ہے۔ ${s.sample?'':'آیت، حدیث کا عربی متن، تفسیر اور عربی خطبہ صرف آپ کی چنی ہوئی کتابوں سے ہے۔ '}حدیث کا اردو مفہوم اور ابتدائی حمد${s.strict?'':'، اور وضاحت والے حصے'} ایپ کے الفاظ ہیں۔ پورا پڑھیں اور حوالے ملا لیں۔${auto?' کچھ اقتباس ایپ نے لفظوں کی مناسبت سے چنے ہیں؛ دیکھ لیں کہ موضوع پر ہیں۔':''}</p>
  <label class="check"><input type="checkbox" data-ch="ok" ${s.ok?'checked':''}>میں نے ہر آیت، حدیث اور واقعے کا حوالہ خود دیکھ لیا ہے</label><div id="stat" hidden></div><div id="prob"></div>${fold('بہتری کے مشورے','<div id="tips"></div>')}
  <div class="row"><button class="sm" data-act="editall">پورا خطبہ بدلیں</button><button class="sm" data-act="again">دوبارہ بنائیں</button></div></section>
  ${s.sample?'':nextStep('practice')}`;
}
function pdf(){
  if(!ready().length)return toast('ابھی خطبہ خالی ہے');held();
  const t=document.title;document.title=S.topics[cur].t.replace(/[\\/:*?"<>|]/g,' ');addEventListener('afterprint',()=>{document.title=t},{once:true});
  doPrint(`<div class="paper">${docHTML()}</div>`);
}
function word(){
  if(!ready().length)return toast('ابھی خطبہ خالی ہے');held();
  const h=`<html xmlns:w="urn:schemas-microsoft-com:office:word" dir="rtl" lang="ur"><head><meta charset="utf-8"><style>body{direction:rtl;font:14pt "Jameel Noori Nastaleeq","Urdu Typesetting","Times New Roman";line-height:2}.ayah{font:20pt "Traditional Arabic","Times New Roman";text-align:center}.dh{text-align:center}.src,.mute,.arnote{color:#846016;font-size:11pt}h2{color:#0b3d2e;font-size:15pt}</style></head><body dir="rtl">${docHTML()}</body></html>`;
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff',h],{type:'application/msword'}));a.download=S.topics[cur].t.replace(/[\\/:*?"<>|]/g,' ')+'.doc';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);toast('Word فائل محفوظ ہو گئی');
}

/* ---------- بٹن ---------- */
const A_tab=A.tab,A_mine=A.mine;
Object.assign(A,{
  nav:d=>{mkDate='';if(d.k==='make'){wzBack='';if(!S.setup||d.w){wz=0;return go('start')}else{const w=thisWeek();cur=S.sermons[w.id]?w.id:null}return go('plan')}go(d.k)},
  tab:d=>{if(d.k==='result'){if(!cur||!S.sermons[cur])cur=active();if(!cur){go('make');return S.setup&&toast('پہلے سبز بٹن دبا کر خطبہ بنائیں')}}if(d.k==='make'&&tab!=='make'){const w=weekOf(cur);mkDate=w?w.date:''}if(dlg.open)dlg.close();A_tab(d)},
  wz:d=>{wz=+d.i;go('start')},wzedit:d=>{wz=+d.i;wzBack=tab;go('start')},wzend:()=>go(wzBack||'profile'),wzdone:()=>{if(!code()){wz=1;go('start');return toast('اپنا مکتبہِ فکر چنیں')}if(!srcList().length){wz=2;go('start');return toast('کم از کم ایک کتاب پر نشان لگائیں')}S.profile.tr=trKey();S.setup=true;save();go('plan')},
  mv:d=>{const i=S.plan.findIndex(w=>w.date===d.date),j=i+ +d.i,p=S.plan;if(!p[j]||p[j].date<thisWeek().date)return;[p[i].id,p[j].id]=[p[j].id,p[i].id];save();render()},resetplan:resetPlan,undoplan:()=>{if(oldPlan)S.plan=oldPlan;save();render()},
  optown:d=>{S.opt.own=!!d.k;save();const y=scrollY;render();scrollTo(0,y)},
  addown:d=>{const s=sermon(),k=ORDER.indexOf(d.k),b=mk(d.k);let at=-1;s.blocks.forEach((x,n)=>{const q=ORDER.indexOf(x.type);if(q>=0&&q<k)at=n});s.blocks.splice(at+1,0,b);save();A.edit({id:b.id})},
  sample:()=>{if(!S.sermons.sample){S.topics.sample={...S.topics[SAMPLE.topic],t:'نمونہ: سچ بولنے کی عادت',d:'مکمل حوالوں کے ساتھ ایک مختصر نمونہ'};S.sermons.sample={min:5,ok:false,sample:true,all:true,blocks:SAMPLE.blocks.map(b=>({...b,id:uid()}))};save()}cur='sample';go('result')},
  wschool:d=>{const old=code(),tk=trKey(),tr0=S.profile.tr;S.profile.tr='';if(trKey()!==tk)S.profile.tr=tr0;const same=!chosenN()||JSON.stringify(S.books)===JSON.stringify(defaults(old));S.profile.school=SCHOOLS[d.k];S.books=same?defaults(d.k):S.books;if(!same)TXTB.forEach(([k,t])=>{const l=S.books[k]=S.books[k]||[];if((defaults(d.k)[k]||[]).includes(t)&&!l.includes(t))l.push(t)});save();if(S.setup&&wzBack){go('start');return toast(same?'بنیادی کتابیں بھی بدل گئیں':'آپ کی چنی ہوئی کتابیں ویسے ہی ہیں')}if(d.k!=='o')wz=2;go('start')},
  lesson:d=>{lesN=+d.i;go('lesson')},learned:()=>{const l=lessons();S.learn[l[lesN][0]]=true;save();if(lesN<l.length-1){lesN++;go('lesson')}else go('learn')},
  optlen:d=>{S.opt.len=d.k;save();const y=scrollY;render();scrollTo(0,y)},done,write:d=>{dlg.close();write(mkWeek().id,!!d.k)},
  open:d=>{const w=weekOf(d.id);if(S.sermons[d.id]){cur=d.id;return go(S.sermons[d.id].blocks.some(filled)?'result':'khutba')}mkDate=w?w.date:'';go('make')},
  self:()=>openSermon(mkWeek().id),again:()=>{const w=weekOf(cur);mkDate=w?w.date:'';go('make')},
  edit:d=>{const s=sermon();s.all=false;s.i=s.blocks.findIndex(b=>b.id===d.id);save();go('khutba')},editall:()=>{sermon().all=true;save();go('khutba')},
  fix:d=>{const s=sermon();s.all=false;s.i=s.blocks.findIndex(b=>b.id===d.id);save();go('khutba')},
  setlike:d=>{S.topics[d.id].like=$('#lk').value;save();dlg.close();if(tab==='make')done();else fillSermon(d.id)},pdf,word,print:pdf
});
/* پرانے محفوظ کام میں متن والی بنیادی کتابیں ایک بار شامل کریں */
function joinBooks(){const n=chosenN(),df=defaults(code()),add=l=>l.forEach(([k,t])=>{if((df[k]||[]).includes(t)&&!(S.books[k]||[]).includes(t))(S.books[k]=S.books[k]||[]).push(t)});if(n&&!S.setup&&!S.joined)add(TXTB);else if(n&&!S.joinAr)add(TXTB.slice(4));S.joined=S.joinAr=true}
joinBooks();openSh.add('M'+gText(day(thisWeek().date)).replace(/^\S+\s/,'')+' '+ur(day(thisWeek().date).getFullYear()));
save();render();
