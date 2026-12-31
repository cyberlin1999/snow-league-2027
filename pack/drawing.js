// One clock per turn. A card can change only after a judged success or a paid pass.
// Keep the pending word in memory across retries. It never enters the TV DOM unless
// the players explicitly choose a QR code or hold the reveal button.
let drawingMode='hold'
const drawingTurns=new WeakMap()
function drawingStartWord(plan){
 const {id,num}=nextTurn()
 const last=drawingTurns.get(plan)
 if(last&&last.id===id&&last.num===num)return last.word
 const word=deal('pics')
 drawingTurns.set(plan,{id,num,word})
 return word
}
function drawingCost(g){return g?.skip??15}
function drawingRules(g){
 return `<p class="drawRules">До конца времени · Пробел — угадали +1 · F — пропуск −${drawingCost(g)} с</p>`
}
function drawingQR(){
 const qr=qrcode(0,'M');qr.addData(secretWord);qr.make()
 return `<div id="qr">${qr.createSvgTag(5,20)}</div>`
}
function drawingRevealButton(){
 const button=$('reveal')
 button.onpointerdown=e=>{
  if(e.button!==0)return
  e.preventDefault();button.setPointerCapture(e.pointerId);reveal(true)
 }
 for(const event of ['pointerup','pointercancel','lostpointercapture'])
  button.addEventListener(event,()=>{if(button===$('reveal'))reveal(false)})
}
function drawingFooter(g){
 return `<div class="drawingTools">
 <span>ЛКМ · Рисовать<br>ПКМ · Отмена</span>
 ${btn('freshPaper','Чистый лист','small','title="Начать тот же рисунок заново. ПКМ вернёт рисунок"')}
 ${btn('drawingHelp','Задание 1','small','id="drawNumber" title="Получить то же задание ещё раз"')}
 ${btn('skipDrawing','F · Пропуск −'+drawingCost(g)+' с','drawPass')}
 ${btn('guess','Пробел · Угадали +1','cyan')}
 </div>`
}
function drawingLive(){return view==='playing'&&R?.id===4&&canPlay()}
function drawingPanel(mode){
 const panel=$('drawPanel')
 if(!panel)return
 R.drawing=false
 panel.hidden=!mode
 panel.replaceChildren()
 if(!mode)return
 const qr=mode==='qr',offline=mode==='offline'
 const phoneAvailable=!R.g.secret&&window.polls?.enabled()
 let body=''
 if(qr||mode==='hold'){
  body=qr?drawingQR()+'<p>Напарник, отсканируй код. Остальные не сканируют.</p>':
   '<p>Художник и зрители закрывают глаза. Напарник, удерживай кнопку мышью.</p><button id="reveal">Удерживать для показа</button>'
  body+='<div class="row">'+(qr?btn('roundHold','Показ по удержанию'):'')+
   (phoneAvailable?btn('roundPhone','На телефон'):'')+btn('closeDrawingHelp','Я запомнил','cyan')+'</div>'
 }else{
  body=`<p>${offline?'Пульт не отвечает. Разблокируйте телефон и повторите отправку.':'Выберите способ показа того же задания.'}</p>
    ${phoneAvailable?btn('roundPhone','Отправить на телефон','cyan'):''}
    <p class="soft">QR-код со словом сможет прочитать любой зритель.</p>
    <div class="row">${btn('roundQR','QR-код со словом')+btn('roundHold','Показ по удержанию')}</div>
    ${offline?'':btn('closeDrawingHelp','К рисунку','cyan')}`
 }
 panel.innerHTML=`<section><div class="over">Только для напарника · Задание ${R.cards}</div>
 <b class="gold">Время идёт</b>${body}</section>`
 if($('reveal'))drawingRevealButton()
}
function drawingNote(text,positive=true){
 const note=$('drawNotice')
 note.textContent=text
 note.className=positive?'mint':'pink'
 clearTimeout(R.drawMessage)
 R.drawMessage=setTimeout(()=>note.textContent='',2100)
}
async function drawingDeliver(mode){
 if(!drawingLive()||R.drawPending)return
 const turn=R,card=++secretVersion
 drawingMode=mode
 if(mode!=='phone'){
  window.polls?.clearDrawing?.()
  drawingPanel(mode)
  return
 }
 drawingPanel(null)
 turn.drawPending=true
 const sent=await window.polls.sendDrawing(secretWord)
 if(card!==secretVersion||turn!==R||view!=='playing'||run==='ended')return
 turn.drawPending=false
 if(!sent){drawingPanel('offline');return}
 $('drawNumber').textContent='Задание '+turn.cards+' · телефон'
}
function drawAction(skip){
 if(!drawingLive()||R.drawPending)return
 const now=performance.now()
 const panel=$('drawPanel')
 if(now<(R.drawLock||0)||(!skip&&!panel.hidden))return
 R.drawLock=now+420
 if(skip){
  R.drawSeries=0
  game.misses++
  R.end-=drawingCost(R.g)*1000
  stageEffect('miss')
  audio.fx('miss')
  if(!canPlay())return
  updateClock(R.end-performance.now())
 }else{
  game.hits++
  R.lastSuccess=now
  points();audio.fx('hit')
  R.drawSeries=(R.drawSeries||0)+1
  if(R.drawSeries===3||R.drawSeries===4)liveComment('gallery')
 }
 // Undo and captured pointer events must not bring a previous card's drawing back.
 const paper=$('paper'),pen=paper.getContext('2d')
 R.drawing=false;R.drawn=false;R.undo.length=0
 pen.beginPath();pen.clearRect(0,0,paper.width,paper.height)
 R.cards++
 secretWord=deal('pics')
 drawingTurns.set(R.g,{id:game.id,num:game.num,word:secretWord})
 $('drawNumber').textContent='Задание '+R.cards
 const note=skip?'Пропуск −'+drawingCost(R.g)+' с':'Угадали +1'
 drawingNote(note+(drawingMode==='phone'?' · Откройте задание на телефоне':''),!skip)
 // An offline retry must always require explicit selection of a public QR.
 drawingDeliver(drawingMode)
}
Object.assign(commands,{
 skipDrawing:()=>drawAction(true),
 drawingHelp:()=>{if(drawingLive()&&!R.drawPending)drawingPanel('choose')},
 roundPhone:()=>drawingDeliver('phone'),
 roundQR:()=>drawingDeliver('qr'),
 roundHold:()=>drawingDeliver('hold'),
 closeDrawingHelp:()=>{if(drawingLive())drawingPanel(null)}
})

