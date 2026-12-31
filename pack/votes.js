// The PC keeps the tournament. The local room owns controller tokens and unpublished votes.
window.polls=(()=>{
 const bridge=/^#league=(\d+)\.([a-f0-9]{32})$/.exec(location.hash)
 const guest=10
 const icon='<svg viewBox="0 0 24 24"><rect x="5.5" y="2" width="13" height="20" rx="3"/><path d="M10 18.5h4M10 5h4"/></svg>'
 let chain=Promise.resolve(),state=null,bound=null,pending=false,refreshing=false,lastBeat=0
 let openedAt=0
 let lanChoice=null,waitingForLan=false
 const enabled=()=>!!(T?.drawPhone||T?.voting&&!T.voting.off)
 const call=(op,fields={},signal)=>{
  const task=async()=>{
   if(!bridge)throw Error('offline')
   const res=await fetch('http://127.0.0.1:'+bridge[1]+'/host',{
    method:'POST',headers:{Authorization:'Bearer '+bridge[2],'Content-Type':'application/json'},
    body:JSON.stringify({op,...fields}),cache:'no-store',signal:signal||AbortSignal.timeout(3200)
   })
   const info=await res.json()
   if(!info.ok)throw Error(info.error)
   state=info;lastBeat=Date.now()
   return info
  }
  const done=chain.then(task)
  chain=done.catch(()=>{})
  return done
 }
 const silent=op=>call(op).catch(()=>{})
 let drawingVersion=0,drawingRequest=null,drawingSent=false
 function cancelDrawing(){
  drawingSent=false
  drawingRequest?.abort()
 }
 async function changeDrawing(op,fields){
  if(!bridge||!enabled()||bound!==T||!state?.url)return false
  const here=T,url=state.url,room=new URL(url).hash.slice(1)
  const version=drawingVersion=Math.max(drawingVersion,state.drawingVersion||0)+1
  drawingRequest?.abort()
  const request=drawingRequest=new AbortController()
  // Bound the entire wait, including time queued behind a heartbeat.
  const timeout=setTimeout(()=>request.abort(),1800)
  const cancelled=new Promise(resolve=>request.signal.addEventListener('abort',()=>resolve(false),{once:true}))
  try{
   const reply=call(op,{room,version,...fields},request.signal).then(s=>
    here===T&&here===bound&&s.url===url&&version===drawingVersion&&s.drawingVersion===version
   ).catch(()=>false)
   return await Promise.race([reply,cancelled])
  }finally{
   clearTimeout(timeout)
   if(drawingRequest===request)drawingRequest=null
  }
 }
 async function sendDrawing(word){
  if(!enabled()||bound!==T||current()?.id!==4)return false
  const turn=nextTurn()
  if(!turn)return false
  drawingSent=true
  const reply=changeDrawing('drawing',{id:practice?guest:turn.id,word,round:T.ballot?.round||''})
  const version=drawingVersion
  const sent=await reply
  // The host may have accepted the word just before the response timed out.
  if(!sent&&version===drawingVersion)clearDrawing()
  return sent
 }
 async function clearDrawing(){
  if(!drawingSent)return
  drawingSent=false
  await changeDrawing('clearDrawing')
 }
 function update(){
  if(!state||!T||bound!==T)return
  const {claimed,online,voted,count,phase,round}=state
  if($('connected'))$('connected').textContent=online.length+' из '+state.teams.length
  const notice=$('connectionHint')
  if(notice){
   const current=state.url&&new URL(state.url).hostname
   const valid=state.addresses.includes(current),mode=state.lan?.state
   const repair=valid&&!!state.lan?.prefix&&['conflict','failed','cancelled'].includes(mode)
   $('lanHelp').hidden=!repair
   if(waitingForLan&&mode==='direct'){
    toast('Прямой маршрут готов. Откройте пульт по тому же коду.')
    openedAt=Date.now()
   }
   waitingForLan=mode==='working'
   notice.textContent=!valid?'Адрес больше недоступен. Выберите сеть заново.':
    mode==='working'?'Ожидаем подтверждения Windows и проверяем сеть…':
    state.choosing?(practice?'Телефон на связи. Нажмите «Гости» на телефоне.':'Пульт открыт. Выберите команду на телефоне.'):
    repair?(mode==='cancelled'?'Изменение отменено.':mode==='failed'?'Маршрут не подтверждён. Проверьте сеть и VPN.':'Нет прямого пути к части устройств. Возможна помеха от VPN.'):
    mode==='restricted'&&!online.length?'Для настройки нужна доверенная частная сеть Windows.':
    online.length?'':Date.now()-openedAt>10000?'Страница не открывается? Проверьте сеть и доступ к локальным устройствам в настройках VPN.':''
   notice.hidden=!notice.textContent
  }
  for(const t of state.teams){
   const b=$('seat'+t.id)
   if(!b)continue
   const here=online.includes(t.id),taken=claimed.includes(t.id)
   b.classList.toggle('here',here)
   b.disabled=!taken
   b.querySelector('small').textContent=here?'В игре ✓':taken?'Нет связи':'Свободно'
  }
  if($('vcount')&&round===T.ballot?.round){
   refreshTime()
   $('vcount').textContent=phase==='poll'?'Голосов · '+voted+' / '+count:'Принято голосов · '+voted
  }
 }
 async function heartbeat(){
  if(!bridge||refreshing||pending)return
  const live=bound&&($('connected')||$('vcount'))
  if(!live&&Date.now()-lastBeat<14000)return
  refreshing=true
  try{await call('status');update()}
  catch{if($('vcount'))$('vcount').textContent='Нет связи с пультами'}
  finally{refreshing=false}
 }
 if(bridge){heartbeat();setInterval(heartbeat,950)}
 const step=n=>Math.min(n,5)
 const name=id=>id===guest?'Гости':displayName(team(id))
 const roster=()=>practice?[{id:guest,name:name(guest)}]:T.teams.map(t=>({id:t.id,name:displayName(t)}))
 const useGame=g=>g.id<5
 const useDrawing=g=>g.id===4&&!g.secret
 function planned(){
  const mode=bridge?(draft.phoneMode??(draft.duo?'all':'off')):'off'
  const votes=mode==='all'&&draft.list.some(g=>g.on&&useGame(g))
  const draw=mode!=='off'&&draft.list.some(g=>g.on&&useDrawing(g))
  return {votes,draw}
 }
 function practiceHint(){
  const {votes,draw}=planned()
  if(!bridge)return 'Для подключения телефона запустите «Снежная лига.exe».'
  if(!votes&&!draw)return 'Играем без пульта. Подключение можно настроить кнопкой «Телефон».'
  return 'После старта отсканируйте QR-код и выберите «Гости». '+(votes&&draw?'Один телефон для прогнозов и секретных рисунков.':votes?'Угадайте на телефоне свой результат.':'Передайте телефон тому, кто диктует рисунок.')
 }
 function button(){
  const {votes,draw}=planned()
  const label=draft.duo?(votes?'Телефон · прогнозы':draw?'Телефон · рисунок':'Телефон'):
   votes?'Телефоны · QR после старта':draw?'Телефоны · рисунок':'Телефоны'
  return btn('phones',icon+label,votes||draw?'cyan phones':'phones')
 }
 function configure(){
  const n=enabledSlots().length
  const canVote=draft.list.some(g=>g.on&&useGame(g))
  const canDraw=draft.list.some(g=>g.on&&useDrawing(g))
  const scoring=draft.duo?'Сделайте прогноз на собственный результат. У гостей нет отдельных ходов, их баллы в зачёт не идут.':
   'Шаг между местами — '+step(n)+'. Базовые баллы за места — '+Array.from({length:n},(_,i)=>(n-i)*step(n)).join(', ')+'. Нулевой результат даёт ноль.'
  openModal(`<div class="over">Мышь и GameSir остаются у игроков</div><h2>${draft.duo?'Один телефон на двоих':'Телефоны команд'}</h2>
   <p>Один телефон на пару. Подключитесь к одной сети Wi-Fi. Нажмите «${draft.duo?'Начать тест':'Начать турнир'}», отсканируйте общий QR-код и выберите ${draft.duo?'«Гости»':'свою команду'}.</p>
   ${canDraw?'<p class="mint">В «Художнике» задание придёт на телефон. При смене ролей передайте его тому, кто диктует.</p>':''}
   ${canVote?`<p>${scoring}</p>
   <p class="gold">За верный прогноз +1. За ошибку или пропуск 0.</p>
   <div class="setting"><label>Время на прогноз</label><div class="row">${[15,20,30,45].map(n=>btn('voteTime:'+n,n+' с',(draft.seconds||20)===n?'cyan':'')).join('')}</div></div>
   ${draft.duo?'':`<div class="setting"><label>После первой пары</label><div class="row">${['Середина','Обгон','Рекорд'].map((title,i)=>btn('forecast:'+i,title,(draft.forecast||'half')===modes[i]?'cyan':'')).join('')}</div></div>`}
   <p class="soft">${draft.duo?'Один прогноз на сумму попыток.':describe(draft.forecast)} В «Ровно в полночь» без прогнозов.</p>`:
    canDraw?'<p>Можно играть без прогнозов. Прочитайте слово на телефоне и скройте его от художника.</p>':
    '<p class="pink">Для пульта выберите конкурс с прогнозами или «Художника» с показом «Телефон или QR».</p>'}
   ${!bridge?'<p class="pink">Для подключения телефонов запустите «Снежная лига.exe». В отдельном HTML можно играть без телефонов.</p>':''}
   <div class="row phoneChoices">${btn('voting:0','Без пульта')}
   ${canDraw?btn('voting:2','Только рисунок',canVote?'':'cyan',bridge?'':'disabled'):''}
   ${canVote?btn('voting:1',canDraw?'Прогнозы и рисунок':'Включить прогнозы','cyan',bridge?'':'disabled'):''}</div>`,'wideModal')
 }
 function access(){
  return enabled()&&['ready','review','voteResult','board'].includes(view)&&T.stage!=='done'?btn('room',icon+'Пульты'):''
 }
 function detach(){
  cancelDrawing()
  lanChoice=null;waitingForLan=false
  if(!bridge)return
  if(bound||state?.url||view==='lobby')silent('close')
  bound=null
 }
 function stage(){
  cancelDrawing()
  if(!enabled())return
  delete T.ballot;delete T.showVote
  if(bound===T)silent('idle')
 }
 function qrCode(url){
  const qr=qrcode(0,'M');qr.addData(url);qr.make()
  return qr.createSvgTag(6,24)
 }
 function panel(){
  const {url,teams,addresses}=state
  const {hostname:own,host}=new URL(url)
  return `<div class="lobbyGrid"><div class="qrBox">${qrCode(url)}
   <div class="network"><span>${esc(state.adapters?.[own]||'')}<br>${esc(host)}</span>${btn('address',addresses.length>1?'Сменить сеть':'Проверить сеть','small')}</div></div>
   <div class="seats"><h3>Подключено <b id="connected" class="mint"></b></h3>
   ${teams.map(t=>btn('freeSeat:'+t.id,'<span>'+esc(t.name)+'</span><small></small>','seat','id="seat'+t.id+'" title="Отвязать этот телефон"')).join('')}
   <p id="connectionHint" class="gold" role="status" hidden></p>
   ${btn('lanHelp','Настроить сеть для всех','cyan small','id="lanHelp" hidden')}
   <p class="soft">${practice?[(T.voting?'Прогнозируйте свой результат. У гостей нет ходов.':''),T.plan.some(useDrawing)?'В «Художнике» передавайте телефон тому, кто диктует.':''].join(' '):'Один пульт на команду. Чтобы заменить телефон, нажмите на занятую команду.'}</p>
   </div></div>`
 }
 function showLobby(){
  screen('lobby',`<section class="box phoneLobby"><div class="over">${practice?'Тест вдвоём':'Пульты'} · одна сеть Wi-Fi</div>
  <h2>${practice?'Подключите один телефон':'Подключите телефоны'}</h2>
  <p>Сканируйте код и выберите ${practice?'«Гости»':'свою команду'}. ${T.voting&&!T.voting.off?(T.plan.some(useDrawing)?'На телефоне появятся прогнозы и задания для рисунка.':'На телефоне появятся прогнозы.'):'Телефон нужен только для заданий в «Художнике».'}</p>
  ${panel()}<div class="row">${btn('skipRoom','Без телефонов')}${mainButton('goRoom','К конкурсам')}</div></section>`)
  update()
  if(T.voting&&window.teddy?.active())say(practice?'pollGuide1':'pollGuide0',practice?null:'pollGuide1')
 }
 function roomModal(){
  if(bound!==T||!state?.url)return lobby()
  openModal(`<h2>Пульты команд</h2>${panel()}<div class="row">${btn('close','Готово','cyan')}</div>`,'wideModal phoneLobby')
  update()
 }
 async function lobby(address){
  const here=T
  screen('lobby','<section class="box intro"><h2>Подключаем пульты…</h2></section>')
  try{
   const status=await call('status')
   if(T!==here||view!=='lobby')return
   if(!status.addresses.length)throw Error('network')
   const previous=status.url&&new URL(status.url).hostname
   const ip=address||(status.addresses.includes(previous)?previous:status.addresses[0])
   const mode=T.voting&&!T.voting.off?(T.plan.some(useDrawing)?'all':'votes'):'drawing'
   const s=await call('open',{address:ip,teams:roster(),mode})
   if(T!==here||view!=='lobby')return
   // An F5 followed by a new tournament can reuse the server and seated phones.
   // Keep a matching saved ballot only. Stale votes would block drawing delivery.
   if(s.round&&s.round!==here.ballot?.round)await call('idle')
   if(T!==here||view!=='lobby')return
   bound=T
   openedAt=Date.now()
   if(T.ballot?.locked&&s.round!==T.ballot.round){
    T.ballot.lost=true;save()
   }
   showLobby()
  }catch(e){
   if(T!==here||view!=='lobby')return
   const msg=!bridge?'Пульты доступны при запуске через EXE.':e.message==='network'?'Подключите компьютер и телефоны к одной локальной сети Wi-Fi.':'Не удалось открыть комнату. Проверьте сеть и перезапустите EXE, если связь не восстановилась.'
   screen('lobby',`<section class="box intro"><h2>Нет связи с пультами</h2><p>${msg}</p>
    <div class="row">${btn('skipRoom','Без телефонов')}${bridge?btn('reconnect','Повторить','cyan'):''}</div></section>`)
  }
 }
 function restore(){
  if(T.showVote)showResult(false)
  else if(T.review)review()
  else if(T.stage==='board')board()
  else ready()
 }
 function skipRoom(){
  const fresh=!T.history.length&&!T.rounds?.length&&!T.review&&!T.ballot?.locked
  detach();delete T.ballot;delete T.drawPhone
  if(fresh||!T.voting)delete T.voting
  else T.voting.off=true
  save();restore()
 }
 function address(){
  openModal('<h2>Сеть для телефонов</h2><p>Выберите Wi-Fi или Ethernet, подключённый к тому же роутеру, что и телефон. Проверьте, разрешает ли VPN доступ к локальной сети.</p>'+
    state.addresses.map(ip=>btn('network:'+ip,esc(state.adapters?.[ip]||'')+' · '+esc(ip),ip===new URL(state.url).hostname?'cyan adapter':'adapter',T.ballot?.locked?'disabled':'')).join('')+
    '<p class="soft">При смене адреса отсканируйте код заново. Текущие голоса будут сброшены.</p>'+
    (T.ballot?.locked?'<p>Смена сети доступна после выступления.</p>':''))
 }
 function lanHelp(){
  if(!state?.lan?.prefix||!state.url||bound!==T)return
  lanChoice={url:state.url,prefix:state.lan.prefix,inModal:modal.open}
  const adapter=state.adapters?.[new URL(state.url).hostname]||'Локальная сеть'
  openModal(`<h2>Прямое соединение с телефонами</h2>
    <p class="mint">${esc(adapter)} · ${esc(lanChoice.prefix)}</p>
    <p>Windows запросит разрешение для PowerShell. Все программы на этом компьютере смогут обращаться к устройствам указанной сети напрямую, в обход VPN.</p>
    <p>На выезде выбирайте «До перезагрузки». Постоянный маршрут сохраняется на адаптере даже при смене сети. Используйте его только на своём постоянном подключении.</p>
    <div class="row phoneChoices">${btn('close','Отмена')}${btn('lanApply:0','До перезагрузки','cyan')}${btn('lanApply:1','Сохранить постоянно')}</div>`,'wideModal')
 }
 async function lanApply(persist){
  const choice=lanChoice
  lanChoice=null
  closeModal()
  if(!choice||bound!==T||choice.url!==state?.url||choice.prefix!==state.lan?.prefix)return
  if(choice.inModal)roomModal()
  if($('lanHelp'))$('lanHelp').hidden=true
  try{
   await call('lanFix',{room:new URL(choice.url).hash.slice(1),prefix:choice.prefix,persist:!!persist})
   update()
  }catch{toast('Проверьте выбранную сеть и повторите попытку.')}
 }
 const modes=['half','previous','record']
 function describe(mode){
  const next=mode==='previous'?'Затем нужно обойти предыдущую пару.':mode==='record'?'Затем нужно установить новый рекорд конкурса.':'Затем нужно обойти середину. Для третьей пары берём среднее двух результатов, для четвёртой — результат второго места.'
  return 'Первая пара играет на цель из настроек. '+next+' Равенство не считается обгоном.'
 }
 function limit(g){
  if(!useGame(g))return null
  if(Number.isInteger(g.target)&&g.target>0)return g.target
  // Seconds per success, including the expected cost of failed attempts.
  // The sled benchmark comes from the 90-second course, not the turn average.
  const seconds=[
   ()=>[5.35,6.6,8.25][g.level]+.30*g.cost,
   ()=>90/([38,37,36][g.level]-[.5,1,1.25][g.level]*(g.cost||0)),
   ()=>14+g.ban*1.3+.22*g.skip+.10*g.fine,
   ()=>3+.16*g.cost,
   ()=>37+.2*g.skip
  ][g.id]()
  return Math.max(1,Math.round(g.time*g.turns/seconds))
 }
 function initialControl(g,i){
  if(!useGame(g))return ''
  const target=limit(g)
  return `<div class="setting firstTarget"><label>Цель для первой пары</label><div class="row">
    ${btn('firstGoal:'+i+':0','−','mini',target<=1?'disabled':'')}<b class="gold">${target}+</b>${btn('firstGoal:'+i+':1','+','mini',target>=999?'disabled':'')}
    ${btn('firstGoal:'+i+':2','Авто',g.target?'':'cyan')}
   </div></div>`
 }
 // Choose a boundary using only completed competitors in this stage. Store it
 // on the ballot so a retry, a role change or a removal cannot move the goal.
 function benchmark(g,results,mode){
  if(!results.length)return {target:limit(g),label:'Стартовая цель',prompt:'Достигнут стартовой цели?'}
  const sorted=[...results].sort((a,b)=>b-a),n=sorted.length+1
  if(n===2||mode==='previous'){
   const prev=results.at(-1)
   return {target:prev+1,label:'Обогнать предыдущих',prompt:'Обгонят предыдущую пару? Её результат — '+prev+'.'}
  }
  if(mode==='record')return {target:sorted[0]+1,label:'Новый рекорд',prompt:'Побьют рекорд конкурса? Сейчас он равен '+sorted[0]+'.'}
  const j=Math.floor(n/2),low=sorted[j-1]
  if(n%2===0)return {target:low+1,label:'Войти в топ-'+j,prompt:'Обойдут границу топ-'+j+'? Сейчас на этом месте '+low+'.'}
  const high=sorted[j]
  return {target:Math.floor((low+high)/2)+1,label:'Выше середины',prompt:'Превысят середину между '+high+' и '+low+'?'}
 }
 function scoresBefore(q,g){
  const results=[]
  for(const id of T.order){
   if(id===q.id||team(id).out)continue
   const attempts=T.rounds.filter(r=>r.id===id)
   if(attempts.length===g.turns)results.push(sum(attempts.map(r=>r.value)))
  }
  return results
 }
 function goal(q,g){
  return benchmark(g,scoresBefore(q,g),T.voting.mode)
 }
 function before(q,g){
  if(enabled()&&bound!==T){lobby();return true}
  if(T.introPending&&window.leagueIntro){window.leagueIntro.start();return true}
  if(window.coach?.before(g))return true
  if(!enabled()||!T.voting)return false
  const eligible=practice?[guest]:active().filter(t=>t.id!==q.id).map(t=>t.id)
  const prev=T.ballot
  if(!useGame(g)||!eligible.length){
   if(prev){delete T.ballot;silent('idle')}
   return false
  }
  if(prev&&prev.active===q.id&&prev.idx===T.idx&&(prev.locked||
    prev.turns===g.turns&&prev.eligible.join()===eligible.join()))return false
  if(q.num>1){delete T.ballot;return false}
  const {target,label,prompt}=goal(q,g)
  const span=g.turns===2?'Сумма двух попыток':'Одна попытка'
  T.ballot={idx:T.idx,active:q.id,turns:g.turns,eligible,target,label,drawingRound:g.id===4,seconds:T.voting.seconds,
   round:crypto.randomUUID(),question:name(q.id)+' · '+titles[g.id]+'\n'+prompt+' '+span+'.',
   yes:target+' и больше',no:'Меньше '+target,locked:false}
  save()
  return false
 }
 function strip(){
  const b=T.ballot
  if(!b)return ''
  if(b.lost)return '<div class="soft">Связь прервалась. Эта попытка без прогноза.</div>'
  return `<div class="pollStrip"><b id="pollHeadline">Прогнозы</b><span>${esc(b.label||'Цель')} · <em>${b.target}+</em> ${b.turns===2?'за две попытки':''}</span><span id="vcount">…</span><strong id="pollTime">…</strong></div>`
 }
 function opening(){
  if(!T?.ballot||T.ballot.locked||!window.teddy?.active())return null
  return !T.rounds.length||Math.random()<.25?window.teddy.pick('pollOpen'):null
 }
 function openPoll(){
  const b=T.ballot
  if(!b||!enabled()||b.lost)return
  if(b.locked){update();return}
  call('poll',b).then(update).catch(()=>{if($('vcount'))$('vcount').textContent='Нет связи с пультами'})
 }

 function refreshTime(){
  const stamp=$('pollTime')
  if(!stamp||!state||state.round!==T?.ballot?.round)return
  const sec=state.phase==='poll'?Math.max(0,Math.ceil((state.leftMs-(Date.now()-lastBeat))/1000)):0
  stamp.textContent=sec?sec+' с':'Закрыто'
  stamp.classList.toggle('urgent',sec>0&&sec<=5)
  if($('pollHeadline'))$('pollHeadline').textContent=!sec?'Голоса зафиксированы':state.voted===state.count?'Все ответили':'Голосуйте'
 }
 if(bridge)setInterval(refreshTime,150)
 async function lockedAction(job,success){
  if(pending)return
  pending=true
  root.inert=$('bar').inert=true
  let response
  try{response=await job()}
  catch{
   openModal(`<h2>Пульты недоступны</h2><p>Проверьте связь. Можно повторить запрос или продолжить это выступление без бонуса за прогнозы.</p>
     <div class="row">${btn('ignorePoll','Без бонуса')}${btn('retryPoll','Повторить','cyan')}</div>`)
  }finally{root.inert=$('bar').inert=false;pending=false}
  if(response)success(response)
 }
 function play(force=false){
  if(pending)return
  const b=T.ballot
  if(!b||b.locked||b.lost)return prepare()
  // A click can beat the opening acknowledgement. Repeating the same round
  // on the server keeps its deadline and all votes, then checks for early start.
  if(state?.round!==b.round)return lockedAction(()=>call('poll',b),s=>{
   if(view!=='ready'||T.ballot!==b||s.round!==b.round)return
   update();play()
  })
  if(!force&&state?.phase==='poll'&&state.round===b.round&&state.voted<state.count&&state.leftMs>Date.now()-lastBeat)
   return confirmAction('Закрыть голосование раньше?','Проголосовали '+state.voted+' из '+state.count+'. Остальным будет засчитан пропуск.',()=>play(true),'Начать сейчас')
  lockedAction(()=>call('lock',{round:b.round}),s=>{
   b.locked=true;b.voted=s.voted;save();prepare()
  })
 }
 function category(s,answer){
  if(s.count>1&&s.voted===s.count){
   if(s.yesCount===0)return answer?'pollShock':'pollLow'
   if(s.yesCount===s.count)return answer?'pollFaith':'pollHigh'
  }
  if(s.voted===1)return s.winners.length?'pollTest':'pollTestMiss'
  if(!s.winners.length)return 'pollWrong'
  return s.winners.length===1?'pollOne':'pollRight'
 }
 function finishAttempt(){
  const b=T.ballot,r=T.review
  if(!b||b.active!==r.id||r.num!==b.turns||b.lost)return false
  if(!b.voted){
   delete T.ballot
   if(bound===T)silent('idle')
   return false
  }
  const total=r.value+sum(T.rounds.filter(x=>x.id===r.id).map(x=>x.value))
  const answer=total>=b.target
  const reason=name(r.id)+' · '+total+' за '+(b.turns===2?'две попытки':'попытку')+'. Верно «'+(answer?b.yes:b.no)+'».'
  lockedAction(()=>call('result',{round:b.round,answer,reason}),s=>{
   // Only the confirmed outcome is stored. Nothing from a losing or absent voter is saved.
   r.prediction={id:r.id,target:b.target,total,winners:s.winners,turns:b.turns,label:b.label}
   T.rounds.push(r);T.review=null;T.showVote=true
   delete T.ballot;save()
   showResult(true,category(s,answer))
  })
  return true
 }
 function showResult(fresh=false,group){
  const p=T.rounds.at(-1).prediction
  const won=p.winners
  const labels=won.map(id=>`<div class="vAward">${esc(name(id))}<strong>+1</strong></div>`).join('')
  screen('voteResult',`<section class="box intro vResult">
   <div class="over">${titles[current().id]} · ${esc(name(p.id))}</div>
   <h2>${won.length?'Прогноз сбылся!':'Неожиданный результат!'}</h2>
   <div class="actual">${esc(p.label||'Цель')} · ${p.target}+<br><b>${p.total}</b> за ${p.turns===2?'две попытки':'попытку'} · верно <span class="mint">«${p.total>=p.target?p.target+' и больше':'Меньше '+p.target}»</span></div>
   ${won.length?'<div class="awards">'+labels+'</div><p class="soft">По одному баллу за верный прогноз'+(practice?' · только в тесте':' · в зачёт конкурса')+'</p>':'<p>Никто не угадал. Все сохраняют свои очки.</p>'}
   ${mainButton('nextVote',nextTurn()?'Следующая команда':practice?'Дальше':'К итогам конкурса')}</section>`)
  if(fresh){
   if(won.length){audio.fx('hit');celebrate(24)}
   if(host.enabled&&host.frequency&&window.teddy?.active()&&(host.frequency===2||Math.random()<.4)){
    say(window.moments?.verdict(p,group,scoresBefore(p,current()))||window.teddy.pick(group))
   }
  }
 }
 function testSummary(){
  const tips=T.history.flatMap(h=>h.forecasts||[])
  if(!tips.length)return ''
  return '<p class="mint">Гости · точных прогнозов '+tips.filter(p=>p.winners.length).length+' из '+tips.length+' · вне зачёта</p>'
 }
 function breakdown(h){
  if(!h.forecasts?.length)return ''
  return '<div class="forecastLog"><h3>Прогнозы · по +1</h3>'+h.forecasts.map(p=>
    `<p>${esc(name(p.id))} · ${esc(p.label||'Цель')} · ${p.total} ${p.total>=p.target?'≥':'&lt;'} ${p.target}　→　<span class="mint">${p.winners.map(i=>esc(name(i))).join(', ')||'Нет верных прогнозов'}</span></p>`
   ).join('')+'</div>'
 }
 function valid(t,has){
  if(t.voting&&(!Number.isInteger(t.voting.step)||t.voting.step!==step(t.teams.length)||![15,20,30,45].includes(t.voting.seconds)))return false
  const good=p=>has(p.id)&&[p.total,p.target].every(v=>Number.isSafeInteger(v)&&v>=0)&&Array.isArray(p.winners)&&p.winners.every(id=>id!==p.id&&has(id))&&new Set(p.winners).size===p.winners.length
  if(t.ballot&&(!t.voting||!has(t.ballot.active)||!Number.isInteger(t.ballot.target)||!Array.isArray(t.ballot.eligible)||!t.ballot.eligible.every(has)||!Number.isInteger(t.ballot.turns)||!/^[-a-f0-9]{36}$/.test(t.ballot.round)))return false
  if(t.rounds.some(r=>r.prediction&&!good(r.prediction))||t.history.some(h=>h.forecasts&&!h.forecasts.every(good)))return false
  return !t.showVote||!!t.rounds.at(-1)?.prediction
 }
 Object.assign(commands,{
  firstGoal:(i,d)=>{
   const g=draft.list[i]
   if(d===2)delete g.target
   else g.target=clamp(limit(g)+(d?1:-1),1,999)
   options(i)
  },
  forecast:i=>{draft.forecast=modes[i];configure()},
  phones:configure,voteTime:n=>{draft.seconds=n;configure()},
  voting:i=>{
   draft.phoneMode=['off','all','drawing'][i]||'off'
   setup()
   const {votes,draw}=planned()
   if(votes||draw)toast('После старта появится QR-код'+(votes?' · голосование '+(draft.seconds||20)+' с':' · только рисунок'))
  },
  goRoom:restore,room:roomModal,skipRoom,reconnect:()=>lobby(),address,lanHelp,lanApply,
  network:ip=>lobby(ip),
  freeSeat:id=>confirmAction('Отвязать телефон?',esc(name(id))+' сможет подключиться с другого телефона. Поданный голос останется.',async()=>{
   try{await call('release',{id});if(view==='lobby')update();else roomModal()}
   catch{toast('Не удалось отвязать телефон')}
  },'Отвязать'),
  play:()=>play(false),
  retryPoll:()=>{closeModal();if(view==='review')accept();else play()},
  ignorePoll:()=>{closeModal();delete T.ballot;save();if(bound===T)silent('idle');if(view==='review')accept();else prepare()},
  nextVote:()=>{delete T.showVote;save();ready()}
 })
 function resumeRoom(){
  if(!enabled()||bound===T||!T.review||!T.ballot?.locked)return false
  lobby();return true
 }
 return {planned,resumeRoom,enabled,practiceHint,button,before,access,opening,openPoll,detach,stage,strip,finishAttempt,showResult,testSummary,breakdown,valid,category,limit,initialControl,benchmark,describe,sendDrawing,clearDrawing}
})()
