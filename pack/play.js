let R, game, run='', frameId, ball, lastColor=-1, lockHeld=false, secretWord='', waitUntil=0
qrcode.stringToBytes=qrcode.stringToBytesFuncs['UTF-8']
let secretVersion=0
async function prepare(){
 stopVoice()
 const version=++secretVersion
 const plan=current()
 if(plan.id!==4){secretWord='';return launch()}
 secretWord=drawingStartWord(plan)
 if(!plan.secret&&window.polls?.enabled()){
  screen('secret','<section class="box intro"><h2>Готовим задание…</h2><p>Передайте телефон тому, кто диктует.</p></section>')
  const sent=await window.polls.sendDrawing(secretWord)
  if(version!==secretVersion||view!=='secret'||current()!==plan)return
  return showDrawing(sent?'phone':'offline')
 }
 showDrawing(plan.secret?'hold':'qr')
}
function showDrawing(mode){
 drawingMode=mode
 if(mode==='hold'||mode==='qr')window.polls?.clearDrawing?.()
 const heading='<section class="box intro drawingBrief"><div class="over">Только для напарника художника</div><h2>Секретное задание</h2>'
 const readyRow=drawingRules(current())+`<div class="row">${mainButton('startDraw','Я запомнил')}</div>`
 // A sleeping phone must never turn a private card into a public QR automatically.
 if(mode==='phone'||mode==='offline'){
  const sent=mode==='phone'
  const name=practice?'Гости':esc(displayName(team(nextTurn().id)))
  screen('secret',`${heading}
   <div class="phonePrompt">${art(4,'big')}<b>${sent?'На телефоне':'Пульт не отвечает'} · ${name}</b></div>
   <p>${sent?'Нажмите на телефоне «Показать задание». Спрячьте слово от художника.':'Разблокируйте телефон, откройте пульт и повторите отправку. Задание останется тем же.'}</p>
   ${btn('retryDrawing','Отправить ещё раз',sent?'small':'cyan')}
   <p class="soft">Без пульта? Выберите запасной способ. QR-код со словом сможет прочитать любой зритель.</p>
   <div class="row">${btn('drawCode','QR-код со словом','small')}${btn('drawHold','Показ по удержанию','small')}</div>
   ${sent?readyRow:''}</section>`)
  if(sent&&window.teddy?.active())say('drawPhone')
  return
 }
 let code=''
 if(mode==='qr'){
  code=drawingQR()+'<p>Напарник, считай код камерой. В нём само слово. Остальные не сканируют.</p>'
 }
 screen('secret',`${heading}${code}
 <p class="soft">Без телефона? Все, кроме напарника, закрывают глаза. Удерживайте пробел или кнопку ниже.</p>
 <button id="reveal">Удерживать для показа</button>
 ${readyRow}</section>`)
 drawingRevealButton()
 if(mode==='qr'&&window.teddy?.active())say('drawQR')
}
function reveal(on){if($('reveal'))$('reveal').textContent=on?secretWord:'Удерживать для показа'}
const boxKeys='1234QWERASDFZXCV'
function launch(){
 const g=current(), q=nextTurn()
 game={...q,hits:0,misses:0,fouls:0,value:0,bonus:-1}
 R={g,id:g.id,left:g.time*1000,stamps:[null,null],cards:0,box:-1,drawing:false,undo:[],wordHistory:[]}
 const fields=[
 `<div id="ball"></div>${AIM}`,
 '<canvas id="lake" width="1600" height="720"></canvas>',
 '<div id="card"></div><b id="wordNotice" aria-live="polite"></b>',
 `<div class="giftMap">
 <div class="giftColumns">${[1,2,3,4].map(n=>`<b id="giftCol${n}">${n}</b>`).join('')}</div>
 <div class="giftRows">${[1,2,3,4].map(n=>`<b id="giftRow${n}">${n}</b>`).join('')}</div>
 <div class="packages">${[...boxKeys].map((k,i)=>`<div id="box${i}">${art(3)}<kbd>${k}</kbd></div>`).join('')}</div>
 </div><aside class="giftCue"><div class="over">Подсказка</div><div id="giftClue"></div></aside>`,
 '<canvas id="paper" width="1600" height="720"></canvas><aside id="drawPanel" hidden></aside><b id="drawNotice" aria-live="polite"></b>',
 '<div id="midnight"></div>'
 ]
 const actions=[
 'ЛКМ · поймать шар'+(g.cost?'　 ·　 Промах −'+g.cost+' с':''),
 hints[1]+(g.cost?'　 ·　 Сугроб −'+g.cost+' с':''),
 `<div class="wordControls"><span><kbd>ЛКМ</kbd> Верно +1</span><span><kbd>ПКМ</kbd> Пропуск −${g.skip} с</span><span><kbd>Пробел</kbd> Судья · запрет${g.fine?' −'+g.fine+' с':''}</span></div>`,
 'Ряды считаем сверху, столбцы — слева'+(g.cost?'　 ·　 Ошибка −'+g.cost+' с':''),
 g.id===4?drawingFooter(g):'',
 'Игрок с мышкой · ЛКМ　　 Второй игрок · Пробел'
 ]
 screen('playing',`<div id="hud"><div>${badge(team(q.id))}${esc(displayName(team(q.id)))}</div><strong id="timer"></strong><div><span id="points"></span>${[2,5].includes(g.id)?'<small>Tab / Esc · пауза</small>':(g.id===0?'<small>Tab · пауза</small>':'')+btn('pause',svg('pause'),'circle','title="Tab / Esc · пауза"')}</div></div>
 <div id="barTime"></div><section id="arena" class="game${g.id}">${fields[g.id]}</section><footer>${actions[g.id]}</footer><div id="counter"></div>`)
 settings.silent=g.id===5;audio.mix()
 if(g.id===0){ball=$('ball');R.x=.5;R.y=.5;placeBall()}
 if(g.id===1){
  R.sled=createSled($('lake'),g.level,T.seed+q.num,n=>{
   if(run!=='active'||performance.now()>=R.end)return
   if(n){game.hits++;R.lastSuccess=performance.now()}
   else {game.misses++;R.end-=1000*(g.cost||0);stageEffect('miss')}
   audio.fx(n?'hit':'miss');points(!!n);liveComment(n?'gift':'drift')
  },g.cost)
  R.sled.frame(0)
 }
 if(g.id===2)nextCard()
 if(g.id===3)nextBox()
 if(g.id===4){R.cards=1;initPaper()}
 decorate(g.id);points();countdown()
}
function countdown(){
 closeModal()
 run='count'
 R.start=performance.now()+3000
 R.last=-1
 if(R.id===0){
  try{$('arena').requestPointerLock?.()?.catch(()=>{})}catch{}
 }
 $('counter').hidden=false
 if(R.id===5)($('clockNumber')||$('midnight')).textContent=''
 // Do not remove the pointer-lock target from layout.
 $('arena').style.opacity=0
 updateClock(R.left)
 tick()
}
function tick(){
 const now=performance.now()
 if(run==='count'){
  if(now<R.start){
   const s=Math.ceil((R.start-now)/1000)
   if(s!==R.last){$('counter').innerHTML=art(R.id,'countArt')+'<b>'+s+'</b><small>'+titles[R.id]+'</small>';stageEffect('count');audio.fx('tick');R.last=s}
   frameId=requestAnimationFrame(tick);return
  }
  run='active'
  $('counter').hidden=true
  $('arena').style.opacity=1
  R.end=now+R.left;R.prev=now;R.last=-1
  R.began=now;R.commentAt=now+1250;R.used??=[];R.chain=0;R.missChain=0;R.lastSuccess=0
  if(R.id!==5)audio.fx('begin')
 }
 if(run!=='active')return
 const left=R.end-now
 if(left<=(R.id===5?-5000:0))return endGame()
 if(R.sled){
  R.sled.frame(Math.min((now-R.prev)/1000,.09))
  if(R.end<=now)return endGame()
 }
 R.prev=now
 updateClock(R.end-now)
 R.graphics?.render(now,left)
 if(now-(R.checked||0)>550){R.checked=now;liveComment('idle')}
 frameId=requestAnimationFrame(tick)
}
function updateClock(left){
 const g=R.g,sec=Math.ceil(left/1000)
 if(R.id===5){
 $('timer').textContent='Ровно в полночь'
 const el=$('clockNumber')||$('midnight')
 const number=run==='count'?'':sec>g.time-5?String(sec):'✦'
 if(el.textContent!==number)el.textContent=number
 return
 }
 $('barTime').style.transform=`scaleX(${Math.max(0,left/(g.time*1000))})`
 if(sec!==R.last||run==='count'){
 $('timer').textContent=`${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')}`
 $('timer').classList.toggle('pink',sec<=5)
 if(run==='active'&&sec<=5)audio.fx('tick')
 if(run==='active')R.last=sec
 }
}
function value(){
 if(R.id===5)return sum(R.stamps.map(s=>s===null?(R.g.time+5)*1000:Math.abs(s)))
 return game.hits
}
function points(scored=true){
 if(scored&&run==='active'&&game.hits)stageEffect('score')
 $('points').textContent=R.id===5?'':`Очки　${value()}`
}
function canPlay(){
 if(run!=='active')return false
 if(performance.now()>=R.end+(R.id===5?5000:0)){endGame();return false}
 return true
}
function pause(){
 if(!['count','active'].includes(run))return
 if(run==='active'){
 if(!canPlay())return
 R.left=R.end-performance.now()
 }
 run='paused'
 stopVoice()
 cancelAnimationFrame(frameId)
 unlock()
 R.drawing=false
 for(const key of ['KeyA','KeyD','KeyR','KeyF'])R.sled?.key(key,false)
 const restart=R.id===5
 window.roundFocus?.paused()
 openModal(`<h2>Пауза</h2><p>${restart?'Чтобы не сбить отсчёт, финальная попытка начнётся заново.':titles[R.id]}</p>${mainButton('continue',restart?'Начать заново':'Продолжить')}
 <div class="row">${btn('music','Музыка')}${btn('sound','Звуки')}</div>
 ${btn('abandon','Отменить попытку','ghost')}`)
 modal.querySelector('.close').hidden=true
 modal.oncancel=e=>e.preventDefault()
 window.roundFocus?.dialog()
}
function unlock(){if(document.pointerLockElement)document.exitPointerLock()}
function leavePause(){
 modal.oncancel=e=>{e.preventDefault();closeModal()}
 closeModal()
}
function endGame(){
 if(run!=='active')return
 run='ended';cancelAnimationFrame(frameId);unlock()
 const r=game
 if(R.id===5)r.stamps=R.stamps.map(s=>s??(R.g.time+5)*1000)
 if(R.id===4){
  ++secretVersion;window.polls?.clearDrawing();clearTimeout(R.drawMessage)
  // The last answer becomes public in review. A full replay needs a new one.
  r.answer=secretWord
  drawingTurns.delete(R.g)
 }
 r.value=value()
 T.review=r;save();audio.fx('end');review(true)
}
function review(fresh=false){
 const r=T.review,g=current(),id=g.id
 const edit=(k,label)=>`<div class="adjust"><span>${label}</span>${btn('less:'+k,'−','mini')}<b>${r[k]}</b>${btn('more:'+k,'＋','mini')}</div>`
 const final=id===5

 screen('review',`<div class="box intro">
 <div class="over">${titles[id]}　·　${r.num} / ${g.turns}</div>
 <h2>${esc(displayName(team(r.id)))}</h2>
 ${id===4?`<p>Последнее задание — <b class="gold">${esc(r.answer)}</b></p>`:''}
 <div class="result">${scoreText(r.value,id)}</div>
 <div class="soft">${final?'Сумма отклонений':id===4?'По 1 за рисунок · Пропусков '+r.misses+' · −'+r.misses*drawingCost(g)+' с':'Очки за попытку'}</div>
 ${final?`<div class="row">${r.stamps.map((s,i)=>`<div class="keys">${['ЛКМ','Пробел'][i]} · ${s===(g.time+5)*1000?'пропуск':(s>0?'+':'')+(s/1000).toFixed(3)+' с'}</div>`).join('')}</div>`:
 `<div class="judges">${edit('hits',id===4?'Угадали':id===2?'Ответы':'Попадания')}</div>
 ${[0,1,2,3].includes(id)?`<div class="soft">${['Промахов','Сугробов','Пропусков','Ошибок'][id]} — ${r.misses}${id===2?' · Нарушений — '+r.fouls:''} · Штраф −${id===2?r.misses*g.skip+r.fouls*g.fine:r.misses*(g.cost||0)} с</div>`:''}`}

 <div class="row">${btn('retry','Переиграть')}${mainButton('accept','Засчитать')}</div>
 </div>`)

 if(fresh){
 waitUntil=performance.now()+650
 root.inert=true;setTimeout(()=>root.inert=false,650)
 react(r,g)
 }
}
function adjust(k,delta){
 const r=T.review,g=current()
 if(k!=='hits'||g.id===5)return
 r[k]=clamp(r[k]+delta,0,999)
 if(!r.hits)r.bonus=-1
 r.value=r.hits
 save();review()
}
function accept(){
 if(performance.now()<waitUntil||!T.review)return
 if(window.polls?.finishAttempt())return
 T.rounds.push(T.review);T.review=null;save();ready()
}
function stamp(i){
 if(!canPlay()||R.stamps[i]!==null)return
 R.stamps[i]=Math.round(performance.now()-R.end)
 if(R.stamps.every(s=>s!==null))endGame()
}
function effect(text,positive=true){
 const el=document.createElement('strong')
 el.className='fx '+(positive?'mint':'pink')
 el.textContent=text
 if(R.id===0){el.style.left=clamp(R.x*100,7,93)+'%';el.style.top=clamp(R.y*100,15,94)+'%'}
 $('arena').append(el);setTimeout(()=>el.remove(),650)
}
function mistake(){
 stageEffect('miss')
 game.misses++;audio.fx('miss')
 const cost=R.g.cost||0
 R.end-=cost*1000
 if(R.end<=performance.now())return endGame()
 R.missChain++;R.chain=0
 liveComment(R.id===3?'wrong':Math.hypot((R.x-R.tx)*$('arena').clientWidth,(R.y-R.ty)*$('arena').clientHeight)<R.radius*1.35?'near':'miss')
 updateClock(R.end-performance.now())
 effect(cost?'−'+cost+' с':'×',false)
}
function moveAim(){
 const a=$('arena'),w=a.clientWidth,h=a.clientHeight
 R.radius=Math.min(w,h)*[.128,.089,.056][R.g.level]
 ball.style.width=R.radius*2+'px'
 R.x=clamp(R.x,0,1);R.y=clamp(R.y,0,1)
 $('aim').style.left=100*R.x+'%';$('aim').style.top=100*R.y+'%'
 R.hit=Math.hypot((R.x-R.tx)*w,(R.y-R.ty)*h)<=R.radius
 $('aim').classList.toggle('hit',R.hit)
}
function placeBall(){
 for(let i=0;i<80;i++){
 R.tx=.1+Math.random()*.8;R.ty=.19+Math.random()*.66
 if(Math.hypot(R.tx-R.x,R.ty-R.y)>.33)break
 }
 ball.style.left=R.tx*100+'%';ball.style.top=R.ty*100+'%'
 if(R.graphics)lastColor=(lastColor+1+Math.floor(Math.random()*4))%5
 else drawBall()
 moveAim()
 R.graphics?.render(performance.now(),R.end-performance.now())
 window.presenter?.avoid()
}
function nextCard(){

 const [answer,...bans]=deal('words')
 R.cards++
 stageEffect('card')
 $('card').innerHTML=`<small>Карточка ${R.cards} · Угадано ${game.hits} · Нарушений ${game.fouls}</small><h2>${esc(answer)}</h2>${R.g.ban?'<p>Не произносить</p><div class="row">'+bans.slice(0,R.g.ban).map(b=>`<span>${esc(b)}</span>`).join('')+'</div>':''}`
}
function wordAction(action){
 if(!canPlay())return
 const now=performance.now()
 if(now<(R.cardLock||0))return
 R.cardLock=now+230
 game[action]++
 if(action!=='hits'){
  R.end-=(action==='misses'?R.g.skip:R.g.fine)*1000
  stageEffect('miss')
 }
 audio.fx(action==='hits'?'hit':action==='fouls'?'miss':'tap')
 if(!canPlay())return
 updateClock(R.end-performance.now())
 points(action==='hits');nextCard()
 const note=$('wordNotice')
 note.textContent=action==='hits'?'Верно · +1':action==='misses'?'Пропуск · −'+R.g.skip+' с':'Нарушение'+(R.g.fine?' · −'+R.g.fine+' с':'')
 note.className=action==='hits'?'mint':'pink'
 clearTimeout(R.noticeTimer)
 R.noticeTimer=setTimeout(()=>{note.textContent=''},1200)
}
function nextBox(){
 const n=boxKeys.length,index=R.box<0?Math.floor(Math.random()*n):(R.box+1+Math.floor(Math.random()*(n-1)))%n
 const row=Math.floor(index/4)+1,col=index%4+1
 $('box'+R.box)?.classList.remove('lit')
 R.box=index;$('box'+index).classList.add('lit')
 for(let i=1;i<=4;i++){
  $('giftRow'+i).classList.toggle('selected',i===row)
  $('giftCol'+i).classList.toggle('selected',i===col)
 }
 $('giftClue').innerHTML=`<div>${row}-й ряд<small>сверху</small></div><div>${col}-й столбец<small>слева</small></div>`
}
function pressBox(i){
 if(!canPlay())return
 if(R.box!==i)return mistake()
 game.hits++;points();nextBox();audio.fx('hit');effect('+1')
 R.lastSuccess=performance.now();liveComment('box')
}
function initPaper(){
 const paper=$('paper'),pen=paper.getContext('2d')
 pen.lineCap='round';pen.lineJoin='round';pen.strokeStyle='#142869';pen.lineWidth=9
 const snapshot=()=>{
  R.undo.push(pen.getImageData(0,0,paper.width,paper.height))
  if(R.undo.length>10)R.undo.shift()
 }
 R.freshPaper=()=>{
  if(!canPlay()||!R.drawn)return
  snapshot()
  R.drawing=false;R.drawn=false
  pen.beginPath()
  pen.clearRect(0,0,paper.width,paper.height)
 }
 const pos=e=>{
  const r=paper.getBoundingClientRect()
  return [(e.clientX-r.left-paper.clientLeft)*paper.width/paper.clientWidth,
   (e.clientY-r.top-paper.clientTop)*paper.height/paper.clientHeight]
 }
 paper.onpointerdown=e=>{
 if(e.button||!canPlay())return
 paper.setPointerCapture(e.pointerId)
 R.drawing=true;R.drawn=true
 snapshot()
 const [x,y]=pos(e);pen.beginPath();pen.moveTo(x,y);pen.lineTo(x+.1,y);pen.stroke()
 }
 paper.onpointermove=e=>{if(R.drawing&&run==='active'&&(e.buttons&1)){pen.lineTo(...pos(e));pen.stroke()}}
 // mousedown also fires when the artist presses the right button mid-stroke.
 paper.onmousedown=e=>{
  if(e.button!==2)return
  e.preventDefault()
  if(!canPlay()||!R.undo.length)return
  R.drawing=false
  pen.beginPath()
  pen.putImageData(R.undo.pop(),0,0)
  R.drawn=true
  liveComment('erase')
 }
 paper.onlostpointercapture=()=>R.drawing=false
}
function guessed(){
 drawAction(false)
}
Object.assign(commands,{
 play:prepare,retryDrawing:prepare,drawCode:()=>showDrawing('qr'),drawHold:()=>showDrawing('hold'),startDraw:launch,accept,pause,
 continue:()=>{leavePause();if(R.id===5)launch();else countdown()},
 abandon:()=>{leavePause();if(R.id===4)window.polls?.clearDrawing();run='';ready()},
 less:k=>adjust(k,-1),more:k=>adjust(k,1),
 retry:()=>confirmAction('Повторить попытку?','Этот результат заменит новая попытка.',()=>{T.review=null;save();ready()},'Повторить'),
 correct:()=>wordAction('hits'),pass:()=>wordAction('misses'),foul:()=>wordAction('fouls'),
 freshPaper:()=>R?.freshPaper?.(),guess:guessed
})
document.addEventListener('pointerlockchange',()=>{
 const was=lockHeld;lockHeld=!!document.pointerLockElement
 if(lockHeld&&!['count','active'].includes(run))unlock()
 if(was&&!lockHeld&&R?.id===0)pause()
})
window.addEventListener('resize',()=>{if(view==='playing'&&R.id===0)moveAim()})
document.addEventListener('mousemove',e=>{
 if(run!=='active'||view!=='playing')return
 const a=$('arena').getBoundingClientRect()
 if(R.id===1)return R.sled.move(clamp((e.clientY-a.y)/a.height,0,1))
 if(R.id!==0)return
 R.x=document.pointerLockElement?R.x+e.movementX/a.width:(e.clientX-a.x)/a.width
 R.y=document.pointerLockElement?R.y+e.movementY/a.height:(e.clientY-a.y)/a.height
 moveAim()
})
document.addEventListener('mousedown',e=>{
 if(view!=='playing'||run!=='active'||e.target.closest('button')||!canPlay())return
 if(R.id===2&&(e.button===0||e.button===2)){
  e.preventDefault()
  return wordAction(e.button===0?'hits':'misses')
 }
 if(e.button)return
 if(R.id===5)stamp(0)
 if(R.id===0){
 e.preventDefault()
 if(!document.pointerLockElement){const a=$('arena').getBoundingClientRect();R.x=(e.clientX-a.x)/a.width;R.y=(e.clientY-a.y)/a.height;moveAim()}
 if(!R.hit)return mistake()
 game.hits++;audio.fx('hit');effect('+1');points();placeBall()
 R.lastSuccess=performance.now();R.chain++;liveComment('shot');R.missChain=0
 }
})
document.addEventListener('contextmenu',e=>{if(view==='playing')e.preventDefault()})
window.addEventListener('blur',()=>{pause();reveal(false)})
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();reveal(false);stopVoice()}})
document.addEventListener('keyup',e=>{
 if(captureKey)$(e.code)?.classList.remove('lit')
 if(e.code==='Space')reveal(false)
 R?.sled?.key(e.code,false)
})
document.addEventListener('keydown',e=>{
 const code=e.code
 if(captureKey&&$(code)){e.preventDefault();$(code).classList.add('lit');return}
 if(modal.open)return
 if(view==='secret'&&code==='Space'){e.preventDefault();if(!e.repeat&&!document.hidden)reveal(true);return}
 if(view!=='playing')return
 if(['Space','Escape'].includes(code))e.preventDefault()
 if(e.repeat)return
 if(code==='Escape')return pause()
 // A direction held through the last countdown beat should work at the start.
 if(R.id===1&&run==='count'&&['KeyA','KeyD','KeyR','KeyF'].includes(code))return R.sled.key(code,true)
 if(!canPlay())return
 if(R.id===1)R.sled.key(code,true)
 if(R.id===2&&code==='Space')commands.foul()
 if(R.id===3&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&/^(Key[A-Z]|Digit[0-9])$/.test(code))pressBox(boxKeys.indexOf(code.at(-1)))
 if(R.id===4&&code==='Space')guessed()
 if(R.id===4&&code==='KeyF'&&!e.ctrlKey&&!e.altKey&&!e.metaKey)drawAction(true)
 if(R.id===5&&code==='Space')stamp(1)
})
