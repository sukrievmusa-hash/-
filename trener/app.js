/* Тренажёр к тесту: тот же движок, что у Қазақ тілі-1, для нескольких предметов (SUBJECTS из math.js, phys.js). */
const ST={e:'★',m:'★★',h:'★★★'},WT={e:1,m:2,h:3},LET='ABCDE';
/* настройки теста по предметам: число вопросов (лёгких/средних/сложных) и минуты */
const CFG={eng:{e:8,m:8,h:9,min:30},ikt:{e:8,m:8,h:9,min:30},math:{e:6,m:7,h:7,min:40},phys:{e:8,m:8,h:9,min:30}};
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

function show(v){['home','quiz','res','rules','study','mar','top','fast'].forEach(x=>$('v-'+x).classList.toggle('hide',x!==v));
  document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on',t.dataset.v===v||(v==='quiz'||v==='res')&&t.dataset.v===((S&&S.marathon)?'mar':'home')));
  if(S&&S.marathon&&!S.done){if(v==='quiz'){if(!S.since)S.since=Date.now()}else marSave()}window.scrollTo(0,0)}
document.querySelectorAll('.tab').forEach(t=>t.onclick=()=>{const v=t.dataset.v;if(S&&!S.done&&!S.marathon&&(v==='home'||v==='mar')){show('quiz');return}if(S&&!S.done&&S.marathon&&(v==='mar')){show('quiz');return} show(v);if(v==='mar')marRender();if(t.dataset.v==='top')topLoad()});
function renderHist(){const h=store(K('hist'))||[];$('hist').textContent=h.length?h.slice(-5).map(x=>x+'%').join(' · '):'—';const hb=$('histBox');if(hb)hb.style.display=h.length?'':'none'}

/* ---------- предмет */
function setSubject(k){
  if(S&&!S.done&&!S.marathon){show('quiz');return}
  if(S&&S.marathon&&!S.done){marPause();marSave();S=null;clearInterval(TI)}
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
  renderHist();renderStudy();marRender();show('home');
}
document.querySelectorAll('#subj div').forEach(d=>d.onclick=()=>{setSubject(d.dataset.s);homeTopDraw()});
/* категории: «Предметы» и «Основные предметы» (направления добавятся позже) */
window.MAIN_DIRS=window.MAIN_DIRS||[];
function renderDirs(){const D=window.MAIN_DIRS||[];$('dirs').innerHTML=D.map((d,i)=>'<div data-dir="'+d.key+'"'+(i?'':' class="on"')+'>'+d.name+'</div>').join('')}
function setCat(c){const m=c==='main';
  if(m&&S&&!S.done&&!S.marathon){show('quiz');return}
  if(m&&S&&S.marathon&&!S.done){marPause();marSave();S=null;clearInterval(TI);show('home')}
  document.querySelectorAll('#cats div').forEach(d=>d.classList.toggle('on',d.dataset.c===c));
  $('subj').style.display=m?'none':'';$('dirs').style.display=m?'flex':'none';$('okai').classList.toggle('hide',!m);
  $('main').classList.toggle('hide',m||!SUB);$('noBank').classList.toggle('hide',m||!!SUB);
  if(m){renderDirs();if(window.OKAI)OKAI.draw()}
  store('tr_cat',c)}
document.querySelectorAll('#cats div').forEach(d=>d.onclick=()=>setCat(d.dataset.c));
if(store('tr_cat')==='main')setTimeout(()=>setCat('main'),0);
document.querySelectorAll('#cats div').forEach(d=>d.onclick=()=>setCat(d.dataset.c));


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
  $('finish').textContent='Завершить тест';
  const qs=pick().map(q=>({...q,order:shuffle(q.o.map((_,i)=>i))}));
  S={qs,ans:Array(qs.length).fill(null),i:0,end:Date.now()+cfg().min*60000,instant:$('instant').checked,done:false};
  clearInterval(TI);TI=setInterval(tick,500);tick();show('quiz');renderQ();
}
function tick(){if(!S||S.done)return;
  if(S.marathon){$('timer').textContent=fmtT(marElapsed());$('timer').classList.remove('low');return}
  const ms=S.end-Date.now();if(ms<=0){finish(true);return}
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
  document.querySelectorAll('#opts .opt').forEach(b=>b.onclick=()=>{if(S.instant&&S.ans[S.i]!==null)return;S.ans[S.i]=+b.dataset.o;if(S.marathon)marSave(),S.since=S.since||Date.now();renderQ()});
  $('qexp').innerHTML=reveal?expHTML(q,a):'';
  $('prev').disabled=S.i===0;$('next').textContent=S.i===N-1?'Завершить ✓':'Далее →';
  $('prog').style.width=(S.ans.filter(x=>x!==null).length/N*100)+'%';
  $('nav').innerHTML=S.marathon?'':S.qs.map((x,k)=>{let c='';const v=S.ans[k];if(v!==null)c=S.instant?(v===0?'ok':'no'):'ans';if(k===S.i)c+=' cur';return `<span class="${c}" data-k="${k}">${k+1}</span>`}).join('');
  document.querySelectorAll('#nav span').forEach(s=>s.onclick=()=>{S.i=+s.dataset.k;renderQ()});
}
function expHTML(q,a){const ok=a===0,T=TOPICS[q.t];
  return `<div class="exp ${ok?'':'wrong'}"><b>${ok?'Верно':'Неверно'}</b> — правильно: <b>${fx(q.o[0])}</b>${q.r?`<div class="tr"><span class="trl">RU</span> ${esc(q.r)}</div>`:''}${(SUB&&SUB.gloss)?SUB.gloss(q):`<div style="margin-top:6px"><b>Шпаргалка (${T.ru}):</b> ${esc(T.short)}</div>`}</div>`}
$('prev').onclick=()=>{if(S.i>0){S.i--;renderQ();if(S.marathon)marSave2()}};
$('next').onclick=()=>{if(S.i<S.qs.length-1){S.i++;renderQ();if(S.marathon)marSave2()}else finish(false)};
function marSave2(){const s=S.since;marSave();S.since=s||Date.now()}
$('finish').onclick=()=>{const b=$('finish');if(S.marathon){const left=S.ans.filter(x=>x===null).length;if(left&&!b.dataset.sure){b.dataset.sure=1;b.textContent=`Без ответа: ${left}. Нажми ещё раз — подсчитаю по отвеченным`;setTimeout(()=>{delete b.dataset.sure;b.textContent='Завершить марафон'},4000);return}delete b.dataset.sure;b.textContent='Завершить марафон';finish(false);return}const left=S.ans.filter(x=>x===null).length;if(left&&!b.dataset.sure){b.dataset.sure=1;b.textContent=`Без ответа: ${left}. Нажми ещё раз, чтобы завершить`;setTimeout(()=>{delete b.dataset.sure;b.textContent='Завершить тест'},4000);return}finish(false)};
function finish(timeout){
  if(S.done)return;
  if(S.marathon&&!S.ans.some(x=>x!==null)){marSave();show('mar');marRender();return}
  let marMs=0,marAll=0;
  if(S.marathon){marPause();marMs=S.el;marAll=S.qs.length;if(!S.ans.some(x=>x===null))marBoard(marMs);const keep=S.qs.map((q,k)=>k).filter(k=>S.ans[k]!==null);S.qs=keep.map(k=>S.qs[k]);S.ans=keep.map(k=>S.ans[k])}
  S.done=true;clearInterval(TI);
  const N=S.qs.length,ok=S.qs.filter((q,k)=>S.ans[k]===0).length;let tot=0,got=0;S.qs.forEach((q,k)=>{tot+=WT[q.d];if(S.ans[k]===0)got+=WT[q.d]});const pct=Math.round(got/tot*100);
  if(!S.marathon){const h=store(K('hist'))||[];h.push(pct);store(K('hist'),h.slice(-20));scAdd(SK,pct)}
  const st=store(K('topic'))||{};S.qs.forEach((q,k)=>{const s=st[q.t]||{n:0,ok:0};s.n++;if(S.ans[k]===0)s.ok++;st[q.t]=s});store(K('topic'),st);
  $('rpct').textContent=pct+'%';$('rpct').style.color=pct>=60?'var(--e)':'var(--bad)';
  const need=Math.ceil(tot*0.6)-got;
  $('rtxt').innerHTML=`${got} из ${tot} баллов · ${ok} из ${N} вопросов верно${timeout?' · время вышло':''}${S.marathon?`<br>Марафон: время <b>${fmtT(marMs)}</b> · отвечено ${N} из ${marAll}`:''}<br>${pct>=60?'Цель 60% достигнута':`До цели не хватает ${need} б. (≈ ${Math.ceil(need/3)} сложных или ${need} лёгких)`}`;
  const by=f=>{const m={};S.qs.forEach((q,k)=>{const key=f(q);m[key]=m[key]||{n:0,ok:0};m[key].n++;if(S.ans[k]===0)m[key].ok++});return m};
  const bd=by(q=>q.d);$('rdiff').innerHTML=['e','m','h'].map(d=>bd[d]?`<tr><td><span class="badge d-${d}">${ST[d]} · ${WT[d]} б.</span></td><td>${bd[d].ok} / ${bd[d].n} вопр. = ${bd[d].ok*WT[d]} б.</td></tr>`:'').join('');
  const bt=by(q=>q.t);$('rtop').innerHTML=Object.entries(bt).sort((a,b)=>a[1].ok/a[1].n-b[1].ok/b[1].n).map(([t,v])=>`<tr><td style="color:${v.ok/v.n<0.6?'var(--bad)':'inherit'}">${TOPICS[t].ru}</td><td>${v.ok} / ${v.n}</td></tr>`).join('');
  const ms=S.qs.map((q,k)=>[q,S.ans[k]]).filter(([q,a])=>a!==0);
  $('rmist').innerHTML=ms.length?ms.map(([q,a])=>`<div class="mist"><div style="font-weight:600">№${q.n}. ${fx(q.q)}</div>${a!==null?`<div class="w">${fx(q.o[a])}</div>`:'<div class="goal">нет ответа</div>'}<div class="c">✓ ${fx(q.o[0])}</div><div class="goal">${esc(TOPICS[q.t].short)}</div></div>`).join(''):'<p>Ошибок нет</p>';
  if(S.marathon){store(K('marlast'),{pct,ms:marMs,n:N});store(K('mar'),null)}
  show('res');renderHist();
}

/* ---------- все вопросы */
function renderStudy(){const t=$('sTopic').value,d=$('sDiff').value;
  const list=BANK.filter(q=>(!t||q.t===t)&&(!d||q.d===d));
  $('slist').innerHTML=`<div class="goal">${list.length} вопросов. Правильный ответ выделен зелёным.</div>`+list.map(q=>`<div class="card"><div class="row"><span class="badge d-${q.d}">${ST[q.d]} · ${WT[q.d]} б.</span><span class="tag">${TOPICS[q.t].ru}</span><span class="goal">№${q.n} в файле</span></div><div class="qtext">${fx(q.q)}</div><div style="color:var(--e);font-weight:700">✓ ${fx(q.o[0])}</div>${q.r?`<div class="tr"><span class="trl">RU</span> ${esc(q.r)}</div>`:''}<div class="goal" style="margin-top:4px">Неверные: ${q.o.slice(1).map(fx).join(' · ')}</div></div>`).join('');
}

/* ---------- быстрый режим: читаешь готовый ответ, «запомнил» / «ещё раз». Ответы за ★★★ дают 3 балла — начинаем с них */
let FQ=[],FI=null;
const fKnown=()=>new Set(store(K('fastk'))||[]);
function fMeter(){
  const kn=fKnown(),c=cfg(),tot={e:0,m:0,h:0},got={e:0,m:0,h:0};
  BANK.forEach(q=>{tot[q.d]++;if(kn.has(q.n))got[q.d]++});
  const maxp=c.e*1+c.m*2+c.h*3;
  const est=(g)=>{let s=0;for(const d of['e','m','h']){const p=tot[d]?g[d]/tot[d]:0;s+=c[d]*WT[d]*(p+(1-p)*0.2)}return s/maxp*100};
  const now=est(got);
  /* сколько ещё карточек до 60%: добавляем сначала ★★★, потом ★★, потом ★ */
  const g2={...got};let need=0;
  for(const d of['h','m','e']){while(g2[d]<tot[d]&&est(g2)<60){g2[d]++;need++}}
  const done=est(g2)>=60;
  $('fastMeter').innerHTML=`<div class="fmeter"><div class="goal">Прогноз на тесте (выученное + угадывание остального)</div><b>≈ ${Math.round(now)}%</b> <span class="goal">нужно 60%</span><div class="fbar"><i style="width:${Math.min(100,now)}%"></i><u style="left:60%"></u></div>
  <div class="goal">Выучено: ★★★ ${got.h}/${tot.h} · ★★ ${got.m}/${tot.m} · ★ ${got.e}/${tot.e}</div>
  <div style="margin-top:6px;font-weight:700">${now>=60?'Уже хватает на 60%. Дальше — запас.':done?'Осталось выучить ещё ~'+(need-0)+' карточек до 60% (сначала ★★★).':'Всего банка не хватит — надо ещё и угадывать.'}</div></div>`;
}
function fBuild(){
  const kn=fKnown();FQ=BANK.filter(q=>!kn.has(q.n)).sort((a,b)=>WT[b.d]-WT[a.d]||a.n-b.n);
}
function fShow(){
  fMeter();
  const q=FQ[0];
  if(!q){$('fastCard').innerHTML='<div class="card"><b>Все карточки выучены</b><div class="goal">Теперь пройди обычный тест, чтобы проверить себя.</div></div>';return}
  $('fastCard').innerHTML=`<div class="card"><div class="row"><span class="badge d-${q.d}">${ST[q.d]} · ${WT[q.d]} б.</span><span class="tag">${TOPICS[q.t].ru}</span><span class="goal" style="margin-left:auto">осталось ${FQ.length}</span></div>
  <div class="qtext" style="margin-top:8px">${fx(q.q)}</div>
  <div class="fans">✓ ${fx(q.o[0])}</div>${q.r?`<div class="tr"><span class="trl">RU</span> ${esc(q.r)}</div>`:''}
  <div class="fwrong">Не это: ${q.o.slice(1).map(fx).join(' · ')}</div>${(SUB&&SUB.gloss)?SUB.gloss(q):''}
  <div class="frow"><button class="btn sec" id="fAgain">↻ Ещё раз</button><button class="btn" id="fOk">✓ Запомнил</button></div></div>`;
  $('fOk').onclick=()=>{const kn=fKnown();kn.add(q.n);store(K('fastk'),[...kn]);FQ.shift();fShow()};
  $('fAgain').onclick=()=>{FQ.shift();FQ.splice(Math.min(6,FQ.length),0,q);fShow()};
}
$('fastGo').onclick=()=>{fBuild();show('fast');fShow()};
$('sTopic').onchange=renderStudy;$('sDiff').onchange=renderStudy;

/* ---------- марафон: все вопросы предмета подряд, секундомер; прогресс сохраняется, можно прерваться */
const fmtT=ms=>{const s=Math.floor(ms/1000),h=Math.floor(s/3600),m=Math.floor(s%3600/60),c=s%60;return(h?h+':'+String(m).padStart(2,'0'):m)+':'+String(c).padStart(2,'0')};
const marElapsed=()=>S.el+(S.since?Date.now()-S.since:0);
function marPause(){if(S&&S.marathon&&!S.done&&S.since){S.el+=Date.now()-S.since;S.since=null}}
function marSave(){if(!S||!S.marathon||S.done)return;marPause();store(K('mar'),{ids:S.qs.map(q=>q.n),ans:S.ans,i:S.i,el:S.el})}
function marRender(){
  if(!SUB)return;const sv=store(K('mar')),done=sv?sv.ans.filter(x=>x!==null).length:0,last=store(K('marlast'));
  $('marTitle').textContent='Марафон: все '+BANK.length+' вопросов подряд';
  $('marInfo').textContent='Вопросы идут в случайном порядке, наверху секундомер. Можно прерваться в любой момент: прогресс сохранится, а время на паузе, пока ты не вернёшься.';
  $('marSaved').classList.toggle('hide',!sv);$('marSaved').innerHTML=sv?`Сохранён марафон: отвечено <b>${done}</b> из ${sv.ids.length} · время <b>${fmtT(sv.el)}</b>`:'';
  $('marGo').textContent=sv?'Продолжить':'Начать марафон';$('marNew').classList.toggle('hide',!sv);
  $('marLast').textContent=last?`Прошлый марафон: ${last.pct}% за ${fmtT(last.ms)} (отвечено ${last.n})`:'';
}
function marStart(fresh){
  let sv=fresh?null:store(K('mar'));let qs,ans,i=0,el=0;
  if(sv){const by=Object.fromEntries(BANK.map(q=>[q.n,q]));qs=sv.ids.map(n=>by[n]).filter(Boolean);if(qs.length===sv.ids.length&&qs.length){ans=sv.ans;i=Math.min(sv.i,qs.length-1);el=sv.el}else sv=null}
  if(!sv){qs=shuffle(BANK);ans=Array(qs.length).fill(null)}
  qs=qs.map(q=>({...q,order:shuffle(q.o.map((_,k)=>k))}));
  $('finish').textContent='Завершить марафон';
  S={qs,ans,i,el,since:Date.now(),marathon:true,instant:$('instant').checked,done:false};
  clearInterval(TI);TI=setInterval(tick,500);tick();show('quiz');renderQ();marSave();S.since=Date.now();
}
$('marGo').onclick=()=>marStart(false);
$('marNew').onclick=()=>{const b=$('marNew');if(!b.dataset.s){b.dataset.s=1;b.textContent='Точно? Прогресс пропадёт';setTimeout(()=>{delete b.dataset.s;b.textContent='Начать заново'},3500);return}delete b.dataset.s;b.textContent='Начать заново';store(K('mar'),null);marStart(true)};
document.addEventListener('visibilitychange',()=>{if(S&&S.marathon&&!S.done){if(document.visibilityState==='hidden'){marSave()}else if(!$('v-quiz').classList.contains('hide')&&!S.since)S.since=Date.now()}});
window.addEventListener('pagehide',marSave);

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
if('serviceWorker' in navigator&&location.protocol.startsWith('http')){
  /* всегда свежая версия: проверка обновления при каждом открытии, старые кэши удаляет sw.js, страница один раз перезагружается сама */
  if(window.caches)caches.keys().then(k=>k.forEach(x=>{if(x.indexOf('trener')===0&&x!=='trener-v72')caches.delete(x)})).catch(()=>{});
  let had=!!navigator.serviceWorker.controller,rl=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!rl){rl=true;location.reload()}had=true});
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{r.update();document.addEventListener('visibilitychange',()=>{if(!document.hidden)r.update()})}).catch(()=>{});
}

/* таблица лидеров марафона: в неё идёт только полный прогон по всем вопросам предмета (все вопросы, ответив на каждый) */
function marBoard(ms){
  if(!S||!S.marathon||S.qs.length!==BANK.length)return; // только полный марафон по всем вопросам предмета
  if(ms<1000)return;
  const ok=S.ans.filter(x=>x===0).length,pct=Math.round(ok/S.qs.length*100),g=(S.qs.length-ok)*5<S.qs.length,x=store('tr_mar')||{},o=x[SK]; // g: неправильных меньше 20% — золотой ник
  if(!o)x[SK]={pct,ms,runs:1,g};else{o.runs++;if(g)o.g=true;if(pct>o.pct||(pct===o.pct&&ms<o.ms)){o.pct=pct;o.ms=ms}}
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
let rPend={};
function rSync(extra){if(extra)Object.assign(rPend,extra);clearTimeout(rT);rT=setTimeout(()=>rPost(),extra?0:1200)}
async function rPost(extra){
  if(extra)Object.assign(rPend,extra);
  if(rBusy){rSync();return}rBusy=true;const ex=rPend;rPend={};
  try{const r=await fetch(RAPI,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:devId(),scores:store('tr_sc')||{},mar:store('tr_mar')||{},...ex})});
    if(!r.ok)throw new Error('сервер '+r.status);rData=await r.json();store('tr_rate2',rData);rStat='ok';rDraw()}catch(e){rStat='ошибка: '+(e&&e.message||'нет связи');rPend=Object.assign({},ex,rPend);rDraw(true)}finally{rBusy=false}}
function topLoad(){if(!rSub)rSub=SK;rDraw();rPost()}
document.querySelectorAll('#rSubj div').forEach(d=>d.onclick=()=>{rSub=d.dataset.s;rDraw()});
document.querySelectorAll('#rMode div').forEach(d=>d.onclick=()=>{rMode=d.dataset.m;rDraw()});
const DON=[['',''],['Янтарь','✦'],['Сапфир','✦'],['Аметист','✧'],['Рубин','❖'],['Бриллиант','♛'],['Легенда','♚']];
const lenCls=r=>r.nick.length>20?' vlong':r.nick.length>12?' long':'';
const stCls=st=>st==='gold'?'gold':st==='emerald'?'emerald':/^d[1-6]$/.test(st||'')?'don'+st[1]:'';
const nmCls=r=>lenCls(r)+(r.st!==undefined?(stCls(r.st)?' '+stCls(r.st):''):(r.e?' emerald':r.d?' don'+r.d:r.g?' gold':''));
const nmMark=r=>{const st=r.st!==undefined?r.st:(r.e?'emerald':r.d?'d'+r.d:'');return st==='emerald'?' ◆':/^d[1-6]$/.test(st)?' '+DON[+st[1]][1]:''}
function donDraw(){
  const nw=(rData&&rData.news)||[];
  $('donNews').innerHTML=nw.map(n=>`<b class="nm don${n.d}">${esc(n.nick)}</b> поддержал(а) проект и стал(а) «${DON[n.d][0]}» ${DON[n.d][1]}`).join('<br>');
  $('donNews').style.display=nw.length?'':'none';
  const pend=rData&&rData.pending;$('admCard').style.display=pend?'':'none';
  if(pend)$('admList').innerHTML=pend.length?pend.map(p=>`<div class="dtier"><span class="nm">${esc(p.nick)} · ${p.code}</span><span>${p.amount} ₸ <button class="btn small" data-ok="${p.device}" data-a="${p.amount}">✓</button> <button class="btn small" data-no="${p.device}">✕</button></span></div>`).join(''):'<div class="goal">Заявок нет</div>';
}
$('admList').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.ok)rPost({admin:{device:b.dataset.ok,add:+b.dataset.a}});else if(b.dataset.no)rPost({admin:{device:b.dataset.no,reject:true}})};
$('admAdd').onclick=()=>{const c=$('admCode').value.trim(),a=+$('admAmt').value;if(c&&a>0){rPost({admin:{code:c,add:a}});$('admCode').value='';$('admAmt').value=''}};
let donSel=0;
document.querySelectorAll('#donTiers .pick').forEach(d=>d.onclick=()=>{donSel=+d.dataset.a;document.querySelectorAll('#donTiers .pick').forEach(x=>x.classList.toggle('sel',x===d));$('donSteps').style.display='';$('donSum').textContent=donSel.toLocaleString('ru-RU')+' ₸';$('donSend').textContent='Я перевёл '+donSel.toLocaleString('ru-RU')+' ₸'});
$('donCopy').onclick=()=>{try{navigator.clipboard.writeText('87075269442');$('donCopy').textContent='Скопировано ✓'}catch(e){$('donCopy').textContent='87075269442'}};
$('donSend').onclick=async()=>{if(!donSel)return;await rPost({donate:{amount:donSel}});$('donMe').textContent='Спасибо! Заявка отправлена. Цвет включится, когда я увижу перевод.';$('donSend').textContent='Отправлено ✓'};
const STN={gold:'Жёлтый',emerald:'Изумруд',d1:'Янтарь',d2:'Сапфир',d3:'Аметист',d4:'Рубин',d5:'Бриллиант',d6:'Легенда'};
function styleDraw(){
  const o=(rData&&rData.owned)||[],row=$('styleRow');row.style.display=o.length?'':'none';
  $('goldNote').textContent=o.length?'Твои цвета — нажми, чтобы выбрать:':'Жёлтый ник: пройди полный марафон, где неправильных меньше 20%.';
  if(!o.length)return;const cur=(rData&&rData.style)||'auto';
  const html=['auto',...o,'none'].map(k=>`<span class="schip${k===cur?' on':''}" data-st="${k}"><span class="${stCls(k)}">${k==='auto'?'Авто':k==='none'?'Без цвета':STN[k]}</span></span>`).join('');
  if(row.dataset.h!==html){row.dataset.h=html;row.innerHTML=html}
}
$('styleRow').onclick=e=>{const c=e.target.closest('.schip');if(!c)return;const k=c.dataset.st;
  /* сразу показываем выбор (не ждём сервер), потом отправляем */
  if(rData){rData.style=k;rData.st=k==='none'?'':k==='auto'?((rData.owned||[])[0]||''):k;store('tr_rate2',rData);rDraw()}
  rPost({style:k})};
/* рейтинг на главной: топ-5 по текущему предмету */
function homeTopDraw(){
  const box=$('homeTop');if(!box)return;
  const D=rData&&rData.subjects&&rData.subjects[SK];
  if(!D||!D.top||!D.top.length){box.style.display='none';return}
  box.style.display='';
  const rows=D.top.filter(r=>r.n>0).slice(0,5);
  const mine=D.top.find(r=>r.me);
  $('homeTopMe').textContent=D.place?'Твоё место: '+D.place+' из '+D.total:'';
  let html=rows.map(r=>`<div class="toprow${r.me?' me':''}"><span class="place">${r.place}</span><span class="nm${nmCls(r)}">${esc(r.nick)}${nmMark(r)}${r.me?' (ты)':''}</span><span class="c"><b>${r.best}%</b></span></div>`).join('');
  if(mine&&mine.n>0&&!rows.some(r=>r.me))html+=`<div class="toprow me"><span class="place">${mine.place}</span><span class="nm${nmCls(mine)}">${esc(mine.nick)}${nmMark(mine)} (ты)</span><span class="c"><b>${mine.best}%</b></span></div>`;
  $('homeTopList').innerHTML=html||'<span class="goal">Пока никого. Пройди тест — и ты первый.</span>';
}
$('homeTopGo').onclick=()=>{rSub=SK;show('top');topLoad()};
function rDraw(fail){
  homeTopDraw();donDraw();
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
  const ni=$('nickIn');ni.classList.remove('gold','emerald','don1','don2','don3','don4','don5','don6');if(rData&&rData.st&&stCls(rData.st))ni.classList.add(stCls(rData.st));
  styleDraw();
  $('donMe').textContent=rData&&rData.donor?'Твой статус: '+DON[rData.donor][0]+' '+DON[rData.donor][1]:'';
  if(!D){$('rVer').textContent='Версия 72 · связь с рейтингом: '+rStat;list.textContent=fail?'Не получилось загрузить рейтинг. Проверь интернет.':'Загружаю…';return}
  list.innerHTML=D.top.length?'<div class="toprow hd"><span class="place"></span><span class="nm">Имя</span><span class="c">Лучший</span><span class="c">Средний</span></div>'+rVis(D.top,'s'+s).map(r=>`<div class="toprow${r.me?' me':''}"><span class="place">${r.n?(r.place):'·'}</span><span class="nm${nmCls(r)}">${esc(r.nick)}${nmMark(r)}${r.me?' (ты)':''}</span><span class="c"><b>${r.n?r.best+'%':'—'}</b></span><span class="c cw">${r.n?r.avg+'%<small> ·'+r.n+'</small>':'—'}</span></div>`).join(''):'Пока никого. Пройди тест — и ты первый.';
  $('rVer').textContent='Версия 72 · связь с рейтингом: '+rStat;
  list.insertAdjacentHTML('beforeend',rMore(D.top,'s'+s)+`<div class="goal" style="margin-top:6px">Место — по лучшему результату, при равенстве — по среднему. Цифра после среднего — сколько тестов пройдено.</div>`+(fail?'<div class="goal">Нет связи: показан последний сохранённый рейтинг.</div>':''));
}
const rLim={};
function rVis(top,key){const l=rLim[key]||30;return top.filter((r,i)=>i<l||r.me)}
function rMore(top,key){const l=rLim[key]||30,left=top.length-l;return left>0?`<button class="btn sec" data-more="${key}" style="width:100%;margin-top:8px">Далее (ещё ${Math.min(30,left)})</button>`:''}
function rDrawMar(fail){
  const list=$('topList'),s=rSub,D=rData&&rData.marathon&&rData.marathon[s],loc=(store('tr_mar')||{})[s];
  document.querySelectorAll('#rSubj div').forEach(d=>d.classList.toggle('on',d.dataset.s===s));
  const me=D&&D.me||loc||null;
  $('mmPlace').textContent=D&&D.place?D.place+' из '+D.total:'—';
  $('mmKnow').textContent=me?me.pct+'%':'—';$('mmTime').textContent=me?fmtT(me.ms):'—';
  $('mmN').textContent=me?'Полных марафонов: '+me.runs:'В таблицу попадает полный марафон по всем вопросам предмета (все вопросы, ответив на каждый).';
  $('rVer').textContent='Версия 72 · связь с рейтингом: '+rStat;
  if(!D){list.textContent=fail?'Не получилось загрузить рейтинг. Проверь интернет.':'Загружаю…';return}
  list.innerHTML=D.top.length?'<div class="toprow hd"><span class="place"></span><span class="nm">Имя</span><span class="c">Верно</span><span class="c">Время</span></div>'+rVis(D.top,'m'+s).map(r=>`<div class="toprow${r.me?' me':''}"><span class="place">${r.place}</span><span class="nm${nmCls(r)}">${esc(r.nick)}${nmMark(r)}${r.me?' (ты)':''}</span><span class="c"><b>${r.pct}%</b></span><span class="c cw">${fmtT(r.ms)}<small> ·${r.runs}</small></span></div>`).join('')+'<div class="goal" style="margin-top:6px">Место: больше верных ответов, при равенстве быстрее. Цифра после времени — сколько марафонов пройдено.</div>'+rMore(D.top,'m'+s):'Пока никого. Пройди полный марафон — и ты первый.';
}
$('nickSave').onclick=async()=>{const b=$('nickSave'),n=$('nickIn').value.trim(),w=$('nickWarn');w.textContent='';await rPost({nick:n,show:$('showIn').checked});const er=rData&&rData.nickError;const bad=rData&&n&&rData.nick!==n;if(er){w.textContent=er==='chars'?'Нельзя: смайлики и символы. Только буквы, цифры, пробел и . _ - ( )':'Нельзя: непристойное имя. Выбери другое.';b.textContent='Не принято'}else b.textContent=bad?'Ник занят':'Сохранено ✓';if(er||bad)$('nickIn').value=rData.nick;setTimeout(()=>{b.textContent='Сохранить'},2000);if(er)setTimeout(()=>{w.textContent=''},6000)};
$('nickIn').addEventListener('input',e=>{const v=e.target.value,c=v.replace(/[^\p{L}\p{N} ._()\-']/gu,'');if(c!==v){e.target.value=c;const w=$('nickWarn');w.textContent='Смайлики и символы в нике запрещены';clearTimeout(window._nw);window._nw=setTimeout(()=>{w.textContent=''},3000)}});
$('showIn').onchange=()=>rPost({show:$('showIn').checked});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')rSync()}); // вернулся в приложение — заново отправляем итоги
rSync(); // при заходе: регистрируем устройство и отправляем итоги (по умолчанию участвуют все)

/* объявление для всех: цветные ники (показывается один раз, пока не закроют) */
(function(){const a=$('ann');if(!a||store('tr_ann1'))return;a.classList.remove('hide');
  $('annX').onclick=()=>{a.classList.add('hide');store('tr_ann1',1)};
  $('annGo').onclick=()=>{a.classList.add('hide');store('tr_ann1',1);show('top');topLoad();setTimeout(()=>{const c=$('donTiers');c&&c.scrollIntoView({behavior:'smooth',block:'start'})},300)}})();
setSubject('eng');homeTopDraw();rPost();

;(function(){const b=document.getElementById('themeBtn'),m=document.getElementById('themeMeta');
function ap(t){document.documentElement.dataset.theme=t;b.textContent='◐';if(m)m.content=t==='dark'?'#15130f':'#1f6f5c'}
ap(document.documentElement.dataset.theme||'light');
b.onclick=()=>{const t=document.documentElement.dataset.theme==='dark'?'light':'dark';try{localStorage.setItem('tr_theme',t)}catch(e){}ap(t)};})();

;document.addEventListener('click',e=>{const b=e.target.closest('[data-more]');if(!b)return;const k=b.dataset.more;rLim[k]=(rLim[k]||30)+30;rDraw()});
