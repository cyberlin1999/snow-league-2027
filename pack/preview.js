// The TV presents the actual tournament settings before the first invitation.
// There is no live poll, game clock or input capture during the opening.
window.leagueIntro=(()=>{
 const shown=new WeakSet()
 let lines=[],index=0,advanceTimer,voiced=false
 function script(){
  const n=T.teams.length
  const phone=T.voting&&!T.voting.off&&T.plan.some(g=>g.id<5)
  const timer=T.plan.find(g=>g.id===5)
  const onlyTimer=timer&&T.plan.length===1
  const doubled=T.plan.some(g=>g.weight===2)
  const sections=[]
  const page=(key,title,kind='tour')=>sections.push({key,title,kind})
  if(practice)page(T.plan.every(g=>g.turns===2)?'duetPractice':'introDuo','Тест вдвоём')
  else {
   page('introStart','Снежная лига')
   page('introOrder','Играем по очереди','order')
   if(T.plan.some(g=>g.turns===2)){
    const single=T.plan.filter(g=>g.turns===1)
    page(single.length?'introSwap':'duetIntro',single.length?'Смена ролей во второй попытке':'Меняемся ролями')
   }
   if(!onlyTimer){
    page(T.voting?'introScale'+n:'introBase',doubled?'Базовые баллы за места':'Баллы за места','scores')
    page('introEqual','При равном результате','equal')
    if(doubled)page('introWeight','Двойные баллы за место','weight')
    page(T.plan.length===1?'introSingle':'introTable','Общий зачёт','table')
   }
  }
  if(phone){
   if(practice)page('v12_votePractice','Пульт гостей','question')
   else{
    page('introVote','Один голос от команды','question')
    page('v12_voteFirst','Цель первой пары','question')
    for(const cue of window.narration.forecasts(T.voting.mode,n)){
     const title={votePrevious:'Обгон предыдущей пары',voteTwo:'Обгон первой пары',voteRecord:'Новый рекорд',voteOdd:'Третья пара',voteThree:'Как обогнать соперников'}[cue]||'Середина таблицы'
     page('v12_'+cue,title,cue)
    }
    if(T.plan.some(g=>g.id<5&&g.turns>1))page('v12_voteOnce','Один прогноз на пару','question')
   }
   page('introTime'+T.voting.seconds,'Успейте до нуля','phones')
   page('introScore','Цена прогноза','answer')
  }
  if(!practice&&timer)page(onlyTimer?'introTimer':['introTie','introTopTie','introDouble'][timer.final],!onlyTimer&&timer.final===1?'При ничьей за первое место':'Ровно в полночь','timer')
  page('introGood','Всем удачи!','finish')
  return sections
 }
 function graphic(kind){
  if(kind.startsWith('vote')){
   // The example uses the same strict boundary as a real ballot.
   const [scores,mode,title]=({
    votePrevious:[[30,20],'previous','Последняя пара'],
    voteRecord:[[30,20],'record','Лучший результат'],
    voteTwo:[[20],'previous','Первая пара'],
    voteHalf:[[30,20,28],'half','Четвёртая пара'],
    voteSmall:[[30,20,28],'half','Четвёртая пара']
   })[kind]||[[20,30],'half','Третья пара']
   const {target}=window.polls.benchmark(null,scores,mode)
   const example=mode==='previous'?scores.at(-1):mode==='record'?Math.max(...scores):
    scores.length===2?'(20 + 30) ÷ 2 = 25':'2-е место · 28'
   return `<div class="forecastExample"><div><small>ПРИМЕР · ${title}</small><strong>${example}</strong></div>
   <div class="forecastKeys"><b>Нужно ${target}+</b><span>Меньше ${target}</span></div></div>`
  }
  if(kind==='question'||kind==='answer'){
   const g=T.plan.find(g=>g.id<5),target=window.polls.limit(g)
   const answer=kind==='answer'
   return `<div class="forecastExample">${art(g.id,'titleGame')}<div><small>ПРИМЕР · ${titles[g.id]}</small>
   <strong>${answer?'Результат — '+target:'Наберут '+target+' или больше?'}</strong></div>
   <div class="forecastKeys"><b>${target} и больше ${answer?'· +1':'✓'}</b><span>Меньше ${target} ${answer?'· 0':''}</span></div></div>`
  }
  if(kind==='equal'){
   const prize=T.teams.length*(T.voting?.step||1)
   return `<div class="prizes">${['1 место','1 место','Нет очков'].map((s,i)=>`<span class="${i<2?'equalPrize':''}" style="--i:${i}"><small>${s}</small><b>+${i<2?prize:0}</b></span>`).join('')}</div>`
  }
  if(kind==='weight')return '<div class="sumGames">'+T.plan.filter(g=>g.weight===2).map((g,i)=>art(g.id,'titleGame').replace('background-position:','--i:'+i+';background-position:')+'<b>×2</b>').join('')+'</div>'
  if(kind==='table'){
   const games=T.plan.filter(g=>g.id!==5||g.final===2)
   return `<div class="sumGames">${games.map((g,i)=>(i?' + ':'')+art(g.id,'titleGame').replace('background-position:','--i:'+i+';background-position:')).join('')} = <div class="introCup">${svg('cup')}</div></div>`
  }
  if(kind==='order')return '<div class="introOrder">'+T.order.map((id,i)=>badge(team(id)).replace('--accent:','--i:'+i+';--accent:')).join('')+'</div>'
  if(kind==='scores'){
   const n=T.teams.length,k=T.voting?.step||1
   return '<div class="prizes">'+Array.from({length:n},(_,i)=>`<span style="--i:${i}"><small>${i+1} место</small><b>+${(n-i)*k}</b></span>`).join('')+'</div>'
  }
  if(kind==='phones')return `<div class="introVote"><b>${T.voting.seconds} с</b><div>Прогноз до старта<br><span class="mint">Угадали +1</span> · Пропуск 0</div></div>`
  if(kind==='timer')return art(5,'large')
  if(kind==='finish')return '<div class="introCup">'+svg('cup')+'</div>'
  return '<div class="introGames">'+T.plan.map((g,i)=>art(g.id,'titleGame').replace('background-position:','--i:'+i+';background-position:')).join('')+'</div>'
 }
 function paint(){
  const {key,title,kind}=lines[index]
  const text=TEDDY.texts[key]
  $('introDots').innerHTML=lines.map((_,i)=>'<i class="'+(i===index?'now':i<index?'before':'')+'"></i>').join('')
  $('introSheet').innerHTML=`<div class="sheet"><h2>${title}</h2><div class="illustration">${graphic(kind)}</div><p>${esc(text)}</p></div>`
  $('introNumber').textContent=(index+1)+' / '+lines.length
  $('advanceIntro').textContent=index===lines.length-1?'К игре':'Дальше'
  if(kind==='finish')celebrate(30)
 }
 function advance(){
  if(view!=='preview')return
  clearTimeout(advanceTimer)
  if(index+1>=lines.length)return skip()
  index++;narrate()
 }
 function narrate(){
  clearTimeout(advanceTimer)
  paint()
  const key=lines[index].key
  if(voiced){
   say(key)
   // Fallback if the decoder or autoplay is unavailable.
   advanceTimer=setTimeout(advance,Math.max(12500,TEDDY.texts[key].length*115))
  }else{
   advanceTimer=setTimeout(advance,Math.max(3000,TEDDY.texts[key].length*74))
  }
 }
 function ended(key){
  if(view!=='preview'||lines[index]?.key!==key)return
  clearTimeout(advanceTimer)
  advanceTimer=setTimeout(advance,370)
 }
 function start(){
  lines=script();index=0
  voiced=host.enabled&&window.teddy?.active()
  screen('preview',`<section class="introShow${voiced?'':' textOnly'}">
   <div class="between"><div class="over">${practice?'Разминка':'Правила лиги'}　·　Пломбир</div><b id="introNumber"></b></div>
   <div id="introDots"></div><div id="introSheet" aria-live="polite"></div>
   <div class="row">${btn('againIntro','Сначала')}${btn('skipIntro','Пропустить')}${btn('advanceIntro','Дальше','cyan','id="advanceIntro"')}</div>
  </section>`)
  narrate()
 }
 function skip(){
  if(view!=='preview')return
  clearTimeout(advanceTimer);delete T.introPending;save();ready()
 }
 function transition(g){
  if(shown.has(g)||T.rounds.length||T.ballot?.locked||window.coach?.done(g))return
  shown.add(g)
  window.contestTransition?.play(g,T.idx,T.plan.length)
 }
 Object.assign(commands,{advanceIntro:advance,skipIntro:skip,againIntro:start})
 return {start,ended,transition,script}
})()
