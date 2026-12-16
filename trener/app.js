/* Тренажёр к тесту: тот же движок, что у Қазақ тілі-1, для нескольких предметов (SUBJECTS из math.js, phys.js). */
const ST={e:'★',m:'★★',h:'★★★'},WT={e:1,m:2,h:3},LET='ABCDE';
/* настройки теста по предметам: число вопросов (лёгких/средних/сложных) и минуты */
const CFG={ikt:{e:8,m:8,h:9,min:30},math:{e:6,m:7,h:7,min:40},phys:{e:8,m:8,h:9,min:30}};
const cfg=()=>CFG[SK]||CFG.math;
const $=id=>document.getElementById(id);
let SK='math',SUB=null,BANK=[],TOPICS={},S=null,TI=null;
const K=k=>'tr_'+SK+'_'+k;
function store(k,v){try{if(v===undefined)return JSON.parse(localStorage.getItem(k)||'null');localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}
function esc(s){return String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[c])}
/* текст + формулы-картинки [[f:номер,ширина,высота,сдвиг]] */
function fx(s){return esc(s).replace(/\[\[f:([^\]]+)\]\]/g,(_,p)=>{const [n,w,h,v]=p.split(','),k=1.2,u=`url(../ses1/f/${n}.svg)`;
  return `<span class="fimg" style="-webkit-mask-image:${u};mask-image:${u};width:${w*k}em;height:${h*k}em;vertical-align:${v*k}em"></span>`}).replace(/\[\[i:([^,\]]+),(\d+),(\d+)(,b)?\]\]/g,(_,f,w,h,b)=>`<img class="pimg${b?' big':''}" src="fiz/${f}" style="width:${w/100*(b?1.1:1.25)}em;height:auto" alt="">`).replace(/\n/g,'<br>')}

function show(v){['home','quiz','res','rules','study','drill','top'].forEach(x=>$('v-'+x).classList.toggle('hide',x!==v));
  document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on',t.dataset.v===v||(v==='quiz'||v==='res')&&t.dataset.v==='home'));window.scrollTo(0,0)}
document.querySelectorAll('.tab').forEach(t=>t.onclick=()=>{if(t.dataset.v==='home'&&S&&!S.done){show('quiz');return} show(t.dataset.v);if(t.dataset.v==='drill')mOpen();if(t.dataset.v==='top')topLoad()});
function renderHist(){const h=store(K('hist'))||[];$('hist').textContent=h.length?h.slice(-5).map(x=>x+'%').join(' · '):'—'}

/* ---------- предмет */
function setSubject(k){
  if(S&&!S.done){show('quiz');return}
  if(M&&!M.fin&&mView==='run'){show('drill');return}
  SK=k;store('tr_subj',k);SUB=(window.SUBJECTS||{})[k];
  document.querySelectorAll('#subj div').forEach(d=>d.classList.toggle('on',d.dataset.s===k));
  $('sName').textContent=(document.querySelector('#subj div[data-s='+k+']')||{}).textContent||'';
  document.title='Тренажёр к тесту · '+$('sName').textContent;
  if(!SUB){BANK=[];$('noBank').classList.remove('hide');$('main').classList.add('hide');$('sub').textContent='';return}
  $('noBank').classList.add('hide');$('main').classList.remove('hide');
  BANK=SUB.build();TOPICS=SUB.TOPICS;
  const c={e:0,m:0,h:0};BANK.forEach(q=>c[q.d]++);
  const g=cfg(),n=g.e+g.m+g.h,tot=g.e+2*g.m+3*g.h;
  $('sub').textContent=`Банк: ${BANK.length} ${SUB.src} — ★ ${c.e} · ★★ ${c.m} · ★★★ ${c.h}. Каждый тест — ${n} случайных: ${g.e} лёгких ★ · ${g.m} средних ★★ · ${g.h} сложных ★★★, ${g.min} минут. Оценка по баллам: ★ = 1, ★★ = 2, ★★★ = 3 (всего ${tot}), проходной 60% ≈ ${Math.ceil(tot*0.6)} б.`;
  $('rules').innerHTML=`<div class="card goal" style="margin-top:0">Короткие шпаргалки по темам банка: формулы и признаки, по которым находится правильный вариант.</div>`+
   Object.entries(TOPICS).map(([t,T])=>`<details><summary>${T.ru} <span class="goal">· ${BANK.filter(q=>q.t===t).length} вопр.</span></summary><div class="rule">${T.long}</div></details>`).join('');
  $('sTopic').innerHTML='<option value="">Все темы</option>'+Object.entries(TOPICS).map(([t,T])=>`<option value="${t}">${T.ru}</option>`).join('');
  $('dSet').innerHTML=SUB.drill.map(([v,l,f])=>`<option value="${v}">${l} (${BANK.filter(f).length})</option>`).join('');
  renderHist();renderStudy();M=null;clearInterval(MT);mShow('setup');show('home');
}
document.querySelectorAll('#subj div').forEach(d=>d.onclick=()=>setSubject(d.dataset.s));

/* ---------- тест */
function pick(){
  const stats=store(K('topic'))||{};const weak=$('weak').checked;
  const w=q=>{if(!weak)return 1;const s=stats[q.t];if(!s||s.n<2)return 1.3;return 0.6+2*(1-s.ok/s.n)};
  const take=(d,k)=>{const arr=BANK.filter(q=>q.d===d).map(q=>[q,Math.pow(Math.random(),1/w(q))]);arr.sort((a,b)=>b[1]-a[1]);
    const res=[],tc={};for(const [q] of arr){if(res.length>=k)break;if((tc[q.t]||0)>=3)continue;tc[q.t]=(tc[q.t]||0)+1;res.push(q)}
    for(const [q] of arr){if(res.length>=k)break;if(!res.includes(q))res.push(q)}return res};
  const c=cfg();return [...take('e',c.e),...take('m',c.m),...take('h',c.h)];
}
$('start').onclick=startQuiz;$('again').onclick=startQuiz;$('home2').onclick=()=>{renderHist();show('home')};
function startQuiz(){
  const qs=pick().map(q=>({...q,order:shuffle(q.o.map((_,i)=>i))}));
  S={qs,ans:Array(qs.length).fill(null),i:0,end:Date.now()+cfg().min*60000,instant:$('instant').checked,done:false};
  clearInterval(TI);TI=setInterval(tick,500);tick();show('quiz');renderQ();
}
function tick(){if(!S||S.done)return;const ms=S.end-Date.now();if(ms<=0){finish(true);return}
  const m=Math.floor(ms/60000),s=Math.floor(ms/1000)%60;$('timer').textContent=`${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;$('timer').classList.toggle('low',ms<5*60000)}
function renderQ(){
  const q=S.qs[S.i],N=S.qs.length;
  $('qnum').textContent=`${S.i+1}/${N}`;
  $('qbadge').innerHTML=`<span class="badge d-${q.d}">${ST[q.d]} · ${WT[q.d]} б.</span>`;
  $('qtag').textContent=TOPICS[q.t].ru;
  $('qtext').innerHTML=fx(q.q);
  const a=S.ans[S.i],reveal=S.instant&&a!==null;
  $('opts').innerHTML=q.order.map((oi,k)=>{let c='opt';if(a===oi)c+=' sel';if(reveal){if(oi===0)c+=' ok';else if(a===oi)c+=' no'}
    return `<button class="${c}" data-o="${oi}"><span class="l">${LET[k]})</span>${fx(q.o[oi])}</button>`}).join('');
  document.querySelectorAll('#opts .opt').forEach(b=>b.onclick=()=>{if(S.instant&&S.ans[S.i]!==null)return;S.ans[S.i]=+b.dataset.o;renderQ()});
  $('qexp').innerHTML=reveal?expHTML(q,a):'';
  $('prev').disabled=S.i===0;$('next').textContent=S.i===N-1?'Завершить ✓':'Далее →';
  $('prog').style.width=(S.ans.filter(x=>x!==null).length/N*100)+'%';
  $('nav').innerHTML=S.qs.map((x,k)=>{let c='';const v=S.ans[k];if(v!==null)c=S.instant?(v===0?'ok':'no'):'ans';if(k===S.i)c+=' cur';return `<span class="${c}" data-k="${k}">${k+1}</span>`}).join('');
  document.querySelectorAll('#nav span').forEach(s=>s.onclick=()=>{S.i=+s.dataset.k;renderQ()});
}
function expHTML(q,a){const ok=a===0,T=TOPICS[q.t];
  return `<div class="exp ${ok?'':'wrong'}"><b>${ok?'✅ Верно':'❌ Неверно'}</b> — правильно: <b>${fx(q.o[0])}</b><div style="margin-top:6px"><b>Шпаргалка (${T.ru}):</b> ${esc(T.short)}</div></div>`}
$('prev').onclick=()=>{if(S.i>0){S.i--;renderQ()}};
$('next').onclick=()=>{if(S.i<S.qs.length-1){S.i++;renderQ()}else finish(false)};
$('finish').onclick=()=>{const b=$('finish');const left=S.ans.filter(x=>x===null).length;if(left&&!b.dataset.sure){b.dataset.sure=1;b.textContent=`Без ответа: ${left}. Нажми ещё раз, чтобы завершить`;setTimeout(()=>{delete b.dataset.sure;b.textContent='Завершить тест'},4000);return}finish(false)};
function finish(timeout){
  if(S.done)return;S.done=true;clearInterval(TI);
  const N=S.qs.length,ok=S.qs.filter((q,k)=>S.ans[k]===0).length;let tot=0,got=0;S.qs.forEach((q,k)=>{tot+=WT[q.d];if(S.ans[k]===0)got+=WT[q.d]});const pct=Math.round(got/tot*100);
  const h=store(K('hist'))||[];h.push(pct);store(K('hist'),h.slice(-20));scAdd(SK,pct);
  const st=store(K('topic'))||{};S.qs.forEach((q,k)=>{const s=st[q.t]||{n:0,ok:0};s.n++;if(S.ans[k]===0)s.ok++;st[q.t]=s});store(K('topic'),st);
  $('rpct').textContent=pct+'%';$('rpct').style.color=pct>=60?'var(--e)':'var(--bad)';
  const need=Math.ceil(tot*0.6)-got;
  $('rtxt').innerHTML=`${got} из ${tot} баллов · ${ok} из ${N} вопросов верно${timeout?' · время вышло':''}<br>${pct>=60?'Цель 60% достигнута 🎯':`До цели не хватает ${need} б. (≈ ${Math.ceil(need/3)} сложных или ${need} лёгких)`}`;
  const by=f=>{const m={};S.qs.forEach((q,k)=>{const key=f(q);m[key]=m[key]||{n:0,ok:0};m[key].n++;if(S.ans[k]===0)m[key].ok++});return m};
  const bd=by(q=>q.d);$('rdiff').innerHTML=['e','m','h'].map(d=>bd[d]?`<tr><td><span class="badge d-${d}">${ST[d]} · ${WT[d]} б.</span></td><td>${bd[d].ok} / ${bd[d].n} вопр. = ${bd[d].ok*WT[d]} б.</td></tr>`:'').join('');
  const bt=by(q=>q.t);$('rtop').innerHTML=Object.entries(bt).sort((a,b)=>a[1].ok/a[1].n-b[1].ok/b[1].n).map(([t,v])=>`<tr><td style="color:${v.ok/v.n<0.6?'var(--bad)':'inherit'}">${TOPICS[t].ru}</td><td>${v.ok} / ${v.n}</td></tr>`).join('');
  const ms=S.qs.map((q,k)=>[q,S.ans[k]]).filter(([q,a])=>a!==0);
  $('rmist').innerHTML=ms.length?ms.map(([q,a])=>`<div class="mist"><div style="font-weight:600">№${q.n}. ${fx(q.q)}</div>${a!==null?`<div class="w">${fx(q.o[a])}</div>`:'<div class="goal">нет ответа</div>'}<div class="c">✓ ${fx(q.o[0])}</div><div class="goal">${esc(TOPICS[q.t].short)}</div></div>`).join(''):'<p>Ошибок нет 👏</p>';
  show('res');renderHist();
}

/* ---------- все вопросы */
function renderStudy(){const t=$('sTopic').value,d=$('sDiff').value;
  const list=BANK.filter(q=>(!t||q.t===t)&&(!d||q.d===d));
  $('slist').innerHTML=`<div class="goal">${list.length} вопросов. Правильный ответ выделен зелёным.</div>`+list.map(q=>`<div class="card"><div class="row"><span class="badge d-${q.d}">${ST[q.d]} · ${WT[q.d]} б.</span><span class="tag">${TOPICS[q.t].ru}</span><span class="goal">№${q.n} в файле</span></div><div class="qtext">${fx(q.q)}</div><div style="color:var(--e);font-weight:700">✓ ${fx(q.o[0])}</div><div class="goal" style="margin-top:4px">Неверные: ${q.o.slice(1).map(fx).join(' · ')}</div></div>`).join('');
}
$('sTopic').onchange=renderStudy;$('sDiff').onchange=renderStudy;

/* ---------- марафон: все вопросы набора подряд, секундомер; после ответа «Знаю» / «Не знаю» */
let M=null,MT=null,mView='setup';
const MK=()=>K('marathon');
const fmt=ms=>{const s=Math.floor(ms/1000),h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60,p=n=>String(n).padStart(2,'0');return (h?h+':'+p(m):p(m))+':'+p(x)};
function mDeck(){const v=$('dSet').value,f=(SUB.drill.find(x=>x[0]===v)||SUB.drill[0])[2];return BANK.filter(f)}
function mShow(v){mView=v;$('mSetup').classList.toggle('hide',v!=='setup');$('mRun').classList.toggle('hide',v!=='run');$('mRes').classList.toggle('hide',v!=='res')}
function mSetupView(){
  mShow('setup');if(!SUB)return;
  $('mCount').textContent=`В наборе ${mDeck().length} вопросов. Пройдёшь все подряд — секундомер покажет время.`;
  const h=store(MK())||[];
  $('mHist').innerHTML=h.length?h.slice(-5).reverse().map(x=>`${x.d} · знаю ${x.ok} из ${x.n} · ${fmt(x.sec)}`).join('<br>'):'—';
}
function mOpen(){if(!SUB)return;if(M&&!M.closed){if(M.fin)mShow('res');else{mShow('run');mRender()}return}mSetupView()}
function mStart(list){
  if(!list.length){alert('В наборе нет вопросов');return}
  clearInterval(MT);
  const qs=$('mShuf').checked?shuffle(list):list.slice();
  M={qs,i:0,res:[],shown:false,fin:false,t0:Date.now(),t1:0};
  MT=setInterval(mTick,500);
  show('drill');mShow('run');mRender();mTick();
}
function mTick(){if(!M||M.fin)return;$('mTimer').textContent=fmt(Date.now()-M.t0)}
function mRender(){
  const q=M.qs[M.i],N=M.qs.length;
  $('mNum').textContent=`${M.i+1}/${N}`;
  $('mTag').textContent=TOPICS[q.t].ru;
  $('mProg').style.width=(M.i/N*100)+'%';
  $('mCard').innerHTML=`<div class="row"><span class="badge d-${q.d}">${ST[q.d]} · ${WT[q.d]} б.</span><span class="goal">№${q.n}</span></div><div class="qtext">${fx(q.q)}</div>`+
    (M.shown?`<div class="exp"><b>Ответ: ${fx(q.o[0])}</b><div class="goal" style="margin-top:6px">${esc(TOPICS[q.t].short)}</div></div>`:'');
  $('mBtns').innerHTML=M.shown?'<button class="btn" id="mKnow">Знаю ✓</button><button class="btn sec" id="mNo">Не знаю ✗</button>':'<button class="btn" id="mShowA">Показать ответ</button>';
  if(M.shown){$('mKnow').onclick=()=>mAnswer(true);$('mNo').onclick=()=>mAnswer(false)}
  else $('mShowA').onclick=()=>{M.shown=true;mRender()};
}
function mAnswer(ok){M.res.push(ok);M.shown=false;M.i++;if(M.i>=M.qs.length)return mFinish();mRender()}
function mFinish(){
  if(!M||M.fin)return;
  M.fin=true;M.t1=Date.now();clearInterval(MT);
  const h=store(MK())||[];
  h.push({d:new Date().toLocaleDateString('ru-RU'),n:M.res.length,ok:M.res.filter(Boolean).length,sec:M.t1-M.t0});
  store(MK(),h.slice(-10));
  marBoard();
  mResult();mShow('res');
}
function mResult(){
  const done=M.res.length,N=M.qs.length,known=M.res.filter(Boolean).length,sec=M.t1-M.t0;
  const miss=M.qs.map((q,k)=>[q,M.res[k]]).filter(([q,r])=>r===false).map(([q])=>q);
  const avg=done?Math.round(sec/done/1000):0;
  $('mRes').innerHTML=`<div class="card" style="text-align:center"><div class="goal">Марафон окончен</div><div class="big">${fmt(sec)}</div>`+
    `<div>Знаю: ${known} из ${done}${done<N?` · пройдено ${done} из ${N}`:''}</div><div class="goal" style="margin-top:4px">В среднем ${avg} с на вопрос</div></div>`+
    `<div class="card"><b>Не знаю (${miss.length})</b><div style="margin-top:6px">${miss.length?miss.map(q=>`<div class="mist"><div class="qtext">${fx(q.q)}</div><div style="color:var(--e);font-weight:700">✓ ${fx(q.o[0])}</div></div>`).join(''):'Всё знаешь 👏'}</div></div>`+
    `<div class="row"><button class="btn" id="mAgain">Ещё марафон</button>${miss.length?'<button class="btn sec" id="mMiss">Только «не знаю»</button>':''}<button class="btn sec" id="mBack">К настройкам</button></div>`;
  $('mAgain').onclick=()=>mStart(mDeck());
  if($('mMiss'))$('mMiss').onclick=()=>mStart(miss);
  $('mBack').onclick=()=>{M.closed=true;mSetupView()};
}
$('mStart').onclick=()=>mStart(mDeck());
$('mStop').onclick=()=>{if(!M||M.fin)return;const b=$('mStop');if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Точно завершить? Нажми ещё раз';setTimeout(()=>{delete b.dataset.sure;b.textContent='Завершить марафон'},4000);return}delete b.dataset.sure;mFinish()};
$('dSet').onchange=()=>mSetupView();

/* ---------- установка как приложение: заметная кнопка; если браузер не даёт системного окна — показываем, как поставить вручную */
let DP=null;
const standalone=window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone;
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent);
const IK='tr_installed';
const hideInst=()=>{$('inst').classList.add('hide');try{localStorage.setItem(IK,'1')}catch(e){}};
let was=false;try{was=localStorage.getItem(IK)==='1'}catch(e){}
if(standalone)hideInst();           // запущено как приложение: запоминаем, что оно установлено
else if(!was)$('inst').classList.remove('hide');
// Chrome на Android умеет сказать, что приложение уже установлено
if(navigator.getInstalledRelatedApps)navigator.getInstalledRelatedApps().then(a=>{if(a&&a.length)hideInst()}).catch(()=>{});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();DP=e});
$('instBtn').onclick=async()=>{
  if(DP){DP.prompt();const r=await DP.userChoice;DP=null;if(r&&r.outcome==='accepted')hideInst();return}
  const h=$('ihelp');h.classList.remove('hide');
  h.innerHTML=isIOS?'iPhone: нажми «Поделиться» <b>⎋</b> в Safari → «На экран Домой».':'Открой меню браузера <b>⋮</b> → «Установить приложение» (или «Добавить на главный экран»).';
};
$('instHide').onclick=hideInst;
window.addEventListener('appinstalled',hideInst);
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});

/* таблица лидеров марафона: в неё идёт только полный прогон по всем вопросам предмета (набор «Все вопросы», до конца) */
function marBoard(){
  if(!M||!M.fin||M.res.length!==BANK.length||M.qs.length!==BANK.length)return;
  const sec=M.t1-M.t0;if(sec<1000)return;
  const pct=Math.round(M.res.filter(Boolean).length/M.res.length*100),x=store('tr_mar')||{},o=x[SK];
  if(!o)x[SK]={pct,ms:sec,runs:1};else{o.runs++;if(pct>o.pct||(pct===o.pct&&sec<o.ms)){o.pct=pct;o.ms=sec}}
  store('tr_mar',x);rSync();
}
/* ---------- рейтинг по предметам: место, лучший и средний балл; без регистрации, включён у всех по умолчанию */
const RAPI='https://lftfqoqnywdzasrxfqtn.supabase.co/functions/v1/mr-trainer';
const SUBN={ikt:'ИКТ',math:'Математика',phys:'Физика'};
const maxPts=s=>{const c=CFG[s];return c.e+2*c.m+3*c.h};
const pts=(s,p)=>Math.round(p*maxPts(s)/100);
function devId(){let id=store('tr_dev');if(!id||!/^[0-9a-f-]{36}$/.test(id)){id=(crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==='x'?r:(r&3|8)).toString(16)}));store('tr_dev',id)}return id}
/* итоги по предметам хранятся на устройстве: лучший %, сумма %, число тестов */
function scAdd(s,pct){const x=store('tr_sc')||{};const o=x[s]||{best:0,sum:0,n:0};o.best=Math.max(o.best,pct);o.sum+=pct;o.n++;x[s]=o;store('tr_sc',x);rSync()}
if(!store('tr_backfill2')){ // один раз зачесть старые тесты: раньше хранились только проценты последних 20
  const x=store('tr_sc')||{};
  Object.keys(CFG).forEach(s=>{const h=store('tr_'+s+'_hist')||[];if(h.length&&!x[s])x[s]={best:Math.max(...h),sum:h.reduce((a,b)=>a+b,0),n:h.length}});
  store('tr_sc',x);store('tr_backfill2',1);
}
let rStat='…',rT=null,rBusy=false,rData=store('tr_rate2'),rSub=null,rMode='test';
function rSync(extra){clearTimeout(rT);rT=setTimeout(()=>rPost(extra),extra?0:1200)}
async function rPost(extra){
  if(rBusy){rSync(extra);return}rBusy=true;
  try{const r=await fetch(RAPI,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:devId(),scores:store('tr_sc')||{},mar:store('tr_mar')||{},...(extra||{})})});
    if(!r.ok)throw new Error('сервер '+r.status);rData=await r.json();store('tr_rate2',rData);rStat='ok';rDraw()}catch(e){rStat='ошибка: '+(e&&e.message||'нет связи');rDraw(true)}finally{rBusy=false}}
function topLoad(){if(!rSub)rSub=SK;rDraw();rPost()}
document.querySelectorAll('#rSubj div').forEach(d=>d.onclick=()=>{rSub=d.dataset.s;rDraw()});
document.querySelectorAll('#rMode div').forEach(d=>d.onclick=()=>{rMode=d.dataset.m;rDraw()});
function rDraw(fail){
  const list=$('topList');if(!list||!rSub)return;
  document.querySelectorAll('#rMode div').forEach(d=>d.classList.toggle('on',d.dataset.m===rMode));
  $('rTest').classList.toggle('hide',rMode!=='test');$('rMar').style.display=rMode==='mar'?'':'none';
  if(rMode==='mar'){rDrawMar(fail);return}
  document.querySelectorAll('#rSubj div').forEach(d=>d.classList.toggle('on',d.dataset.s===rSub));
  const s=rSub,mx=maxPts(s),D=rData&&rData.subjects&&rData.subjects[s],loc=(store('tr_sc')||{})[s];
  const me=D&&D.me||(loc&&loc.n?{best:loc.best,avg:Math.round(loc.sum/loc.n),n:loc.n}:null);
  $('myPlace').textContent=D&&D.place?D.place+' из '+D.total:'—';
  $('myBest').textContent=me?me.best+'%':'—';$('myBestP').textContent='';
  $('myAvg').textContent=me?me.avg+'%':'—';$('myAvgP').textContent='';
  $('myN').textContent=me?'Тестов: '+me.n:'Пройди тест по этому предмету — и появишься в рейтинге.';
  if(rData&&document.activeElement!==$('nickIn'))$('nickIn').value=rData.nick||'';
  if(rData)$('showIn').checked=rData.show!==false;
  if(!D){$('rVer').textContent='Версия 20 · связь с рейтингом: '+rStat;list.textContent=fail?'Не получилось загрузить рейтинг. Проверь интернет.':'Загружаю…';return}
  list.innerHTML=D.top.length?'<div class="toprow hd"><span class="place"></span><span class="nm">Имя</span><span class="c">Лучший</span><span class="c">Средний</span></div>'+D.top.map(r=>`<div class="toprow${r.me?' me':''}"><span class="place">${r.n?(['🥇','🥈','🥉'][r.place-1]||r.place):'·'}</span><span class="nm">${esc(r.nick)}${r.me?' (ты)':''}</span><span class="c"><b>${r.n?r.best+'%':'—'}</b></span><span class="c">${r.n?r.avg+'%':'—'}</span></div>`).join(''):'Пока никого. Пройди тест — и ты первый.';
  $('rVer').textContent='Версия 20 · связь с рейтингом: '+rStat;
  list.insertAdjacentHTML('beforeend',`<div class="goal" style="margin-top:6px">Место — по лучшему результату, при равенстве — по среднему.</div>`+(fail?'<div class="goal">Нет связи: показан последний сохранённый рейтинг.</div>':''));
}
function rDrawMar(fail){
  const list=$('topList'),s=rSub,D=rData&&rData.marathon&&rData.marathon[s],loc=(store('tr_mar')||{})[s];
  document.querySelectorAll('#rSubj div').forEach(d=>d.classList.toggle('on',d.dataset.s===s));
  const me=D&&D.me||loc||null;
  $('mmPlace').textContent=D&&D.place?D.place+' из '+D.total:'—';
  $('mmKnow').textContent=me?me.pct+'%':'—';$('mmTime').textContent=me?fmt(me.ms):'—';
  $('mmN').textContent=me?'Полных марафонов: '+me.runs:'В таблицу попадает полный марафон по всем вопросам предмета (набор «Все вопросы», до конца).';
  $('rVer').textContent='Версия 20 · связь с рейтингом: '+rStat;
  if(!D){list.textContent=fail?'Не получилось загрузить рейтинг. Проверь интернет.':'Загружаю…';return}
  list.innerHTML=D.top.length?'<div class="toprow hd"><span class="place"></span><span class="nm">Имя</span><span class="c">Знаю</span><span class="c">Время</span></div>'+D.top.map(r=>`<div class="toprow${r.me?' me':''}"><span class="place">${['🥇','🥈','🥉'][r.place-1]||r.place}</span><span class="nm">${esc(r.nick)}${r.me?' (ты)':''}</span><span class="c"><b>${r.pct}%</b></span><span class="c">${fmt(r.ms)}</span></div>`).join('')+'<div class="goal" style="margin-top:6px">Место: больше «Знаю», при равенстве быстрее. «Знаю» ставишь сам, считай честно.</div>':'Пока никого. Пройди полный марафон — и ты первый.';
}
$('nickSave').onclick=async()=>{const b=$('nickSave'),n=$('nickIn').value.trim();await rPost({nick:n,show:$('showIn').checked});b.textContent='Сохранено ✓';setTimeout(()=>{b.textContent='Сохранить'},2000)};
$('showIn').onchange=()=>rPost({show:$('showIn').checked});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')rSync()}); // вернулся в приложение — заново отправляем итоги
rSync(); // при заходе: регистрируем устройство и отправляем итоги (по умолчанию участвуют все)

setSubject('ikt');
