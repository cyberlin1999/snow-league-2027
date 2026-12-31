const $=id=>document.getElementById(id), root=$('root'), modal=$('modal')
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const svg=id=>`<svg><use href="#${id}"/></svg>`
const btn=(id,label,cls='',attrs='')=>`<button data-do="${id}" class="${cls}" ${attrs}>${label}</button>`
const mainButton=(id,text)=>btn(id,svg('play')+text,'red')
const closeBtn=btn('close',svg('close'),'circle close','aria-label="Закрыть"')
const art=(id,cls='')=>`<i class="art ${cls}" style="background-position:${id%3*50}% ${id>=3?100:0}%"></i>`
const sum=xs=>xs.reduce((a,b)=>a+b,0)
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
const clone=x=>JSON.parse(JSON.stringify(x))
const names=['Мандарины','Снежные барсы','Мороз и солнце','Хлопушки','Ледоколы','Два оливье','Северное сияние','Искры','Тёплые носки','Два билета','Снежки','Сладкая парочка','Звёзды льда','Два пингвина','Сугробики','Пряники','Ёлки-палки','Горячий шоколад','Хитрые лисы','Снежный патруль','Бубенцы','Друзья метели','Варежки','Куранты']
const titles=['Наведи меня!','Сани на двоих','Ни слова про ёлку','Диспетчер подарков','Художник в варежках','Ровно в полночь']
const info=[
 'Игрок с мышкой сидит спиной к экрану. Напарник подсказывает, куда двигаться. Когда центр прицела на шаре, жмите левую кнопку. Один шар — одно очко.',
 'Первый ведёт сани влево и вправо на A и D. Второй управляет высотой мышью или R и F. Собирайте подарки и объезжайте сугробы.',
 'Угадывающий сидит спиной к экрану с мышкой. Напарник объясняет без однокоренных слов и слов из списка. После подтверждения ответа нажмите левую кнопку, для пропуска — правую.',
 'Клавиатура у игрока спиной к экрану. Напарник называет ряд сверху и столбец слева. Второй ряд, третий столбец — клавиша E. Можно называть буквы, цифры и направления.',
 'Оба смотрят на экран. Напарник видит тайное задание и диктует только фигуры, линии, количество, размеры и расположение. Художник рисует левой кнопкой мыши, правой отменяет последнюю линию и сам угадывает предмет. Зал молчит.',
 'Оба смотрят на часы. Через пять секунд цифры исчезнут. Считайте мысленно. На нуле первый нажимает левую кнопку мыши, второй — пробел. Молчим и не отбиваем ритм.'
]
const hints=['ЛКМ · поймать шар','A / D  +  мышь или R / F','ЛКМ · верно　 ПКМ · пропуск　 Пробел · нарушение','1 2 3 4　/　Q W E R　/　A S D F　/　Z X C V','ЛКМ · рисовать　 ПКМ · отмена　 Пробел · +1　 F · пропуск','Левая кнопка мыши　 +　 Пробел']
const cfg=(id,time,turns,rest={})=>({id,time,turns,on:true,...(id===5?{}:{weight:1}),...rest})
const defaults=[cfg(0,90,2,{level:1,cost:3}),cfg(2,120,2,{ban:3,fine:10,skip:5}),cfg(1,90,1,{level:1,cost:2}),cfg(4,120,2,{secret:0,skip:15}),cfg(3,30,2,{cost:2,on:false}),cfg(5,12,1,{final:1})]
const titlesFields={weight:'Баллы за место',time:'Секунд на попытку',turns:'Попытки на команду',level:'Сложность',cost:'Промах',fine:'Нарушение',ban:'Слов под запретом',skip:'Пропуск слова',secret:'Секретное слово',final:'Режим финала'}
function choices(g){
 const time=g.id===5?[8,10,12,15,20,25,30]:[30,35,40,45,50,60,75,90,120,150,180,200,240,300]
 const common={time,weight:[1,2],turns:[1,2],level:['Легко','Средне','Сложно'],cost:['Нет','−1 с','−2 с','−3 с','−4 с','−5 с'],fine:[0,5,8,10,15,20],ban:['Нет','Одно','Два','Три'],skip:g.id===4?[5,10,15,20,25,30]:[3,5,8,10,15],secret:['Телефон или QR','Удержание'],final:['Решает ничьи','При ничьей за 1-е','Очки ×2']}
 return Object.keys(common).filter(k=>Object.hasOwn(g,k)).map(k=>[k,common[k]])
}
function durationLabel(time){
 return time<60?time+' с':Math.floor(time/60)+':'+String(time%60).padStart(2,'0')
}
function gameText(g,duo=false){
 const n=g.turns+' × '+durationLabel(g.time)
 if(g.id===1&&g.turns===1)return '1 заезд · '+durationLabel(g.time)+(g.cost?' · Сугроб −'+g.cost+' с':' · Без штрафа')
 if(duo&&g.id===5)return n+' · Точность'
 return n+(!duo&&g.weight===2?' · Баллы ×2':'')+' · '+[['Легко','Средне','Сложно'][g.level]+(g.cost?' · −'+g.cost+' с':''),['Легко','Средне','Сложно'][g.level],'Пропуск −'+g.skip+' с · Запрет −'+g.fine+' с','4 × 4'+(g.cost?' · −'+g.cost+' с':''),g.secret?'Показ по кнопке':'Телефон или QR',['Решает ничьи','При ничьей за 1-е','Очки ×2'][g.final]][g.id]
}
function instructions(g){
 if(g.id===2&&!g.ban)return 'Объясняйте без самого слова и однокоренных слов. Угадывающий сидит спиной к экрану с мышью. ЛКМ — верный ответ, ПКМ — пропуск.'
 return info[g.id]
}
function detail(g,duo=false){
 if(duo&&g.id===5)return 'Сравните свои отклонения от нуля. На каждую кнопку даётся ещё 5 секунд после полуночи.'
 return [
  `Промах ${g.cost?'отнимает '+g.cost+' с':'не штрафуется'}. Если браузер спросит, разрешите захват мыши.`,
  (g.turns===1?'Один заезд без смены ролей. ':'')+'За подарок +1. Сугроб замедляет сани'+(g.cost?' и отнимает '+g.cost+' с':'')+'. Маршрут у всех одинаковый.',
  `Верно +1. Пропуск −${g.skip} с. ${duo?'Пробел у напарника или судьи':'Пробел у судьи в зале'} · ${g.fine?'за нарушение −'+g.fine+' с':'карточка сгорает без вычета'}. Затем сразу новое слово.`,
  `Счёт рядов и столбцов с единицы. ${g.cost?'За ошибку −'+g.cost+' с.':'Промах без штрафа.'} Один подарок — одно очко.`,
  `Только фигуры и линии. Нельзя называть предмет, его части, однокоренные слова или сравнения. Угадали — +1 и новый рисунок. Пропуск −${g.skip} с.`,
  `Меньше сумма ошибок — лучше. Пропуск — ${g.time+5} с ошибки. ${['При равных очках выше более точная пара.','Играют только лидеры при равенстве за первое место.','За места начисляются двойные очки.'][g.final]}`
 ][g.id]
}
const personalSlots=typeof TEDDY==='object'&&TEDDY?.rosters?.length||0
const maxPairs=10
const storageKey=personalSlots?'snow.league.1':'snow.league.public.1'
const displayName=t=>window.teddy?.label(t)||t.name
let local={}
try{local=JSON.parse(localStorage.getItem(storageKey))||{}}catch{}
const settings={music:local.music??true,sound:local.sound??true,silent:false}
const audio=makeAudio(settings)
function upgradePlan(t){
 if(!Array.isArray(t?.plan))return t
 for(const g of t.plan){
  if(g&&g.id!==5&&g.weight===undefined)g.weight=1
  if(g?.id===1)g.cost??=0
  if(g?.id===2){
   g.skip??=5
   if(!t.scoring&&[1,2].includes(g.fine))g.fine*=10
  }
  if(g?.id===3){delete g.ban;delete g.fine}
  if(g?.id===4){
   delete g.bonus;g.skip??=15
   // Finished tournaments retain their standings. Normalize pending drawings to counts.
   if(!t.scoring&&t.plan[t.idx]===g&&t.stage==='round'){
    for(const row of [...(t.rounds||[]),t.review])if(row)row.value=row.hits
   }
  }
 }
 t.scoring=2
 return t
}
let T=upgradePlan(local.T)||null, decks=local.decks||{}, draft, view='', toastTimer, question, selection, captureKey=false
// Practice runs on a private copy of the decks. Always persist the real league.
let practice=null
const active=()=>T.teams.filter(t=>!t.out)
const team=id=>T.teams.find(t=>t.id===id)
const current=()=>T.plan[T.idx]
function conditionalClock(plan,duo){
 return !duo&&plan.length>1&&plan.at(-1)?.id===5&&plan.at(-1).final===1
}
function stageTitle(){
 const conditional=conditionalClock(T.plan,practice)
 if(conditional&&current()?.id===5)return 'За первое место'
 return 'Конкурс '+(T.idx+1)+' из '+(T.plan.length-Number(conditional))
}
function nextStageLabel(){
 if(T.idx+1>=T.plan.length)return 'Назвать победителя'
 if(conditionalClock(T.plan,practice)&&T.idx+2===T.plan.length){
  return standings()[1]?.rank===1?'Решить ничью':'Назвать победителя'
 }
 return 'Следующий конкурс'
}
const color=id=>`hsl(${[192,43,332,157,269,14,215,68,300,178][id]},94%,70%)`
const badge=t=>`<b class="badge" style="--accent:${color(t.id)}">${t.id+1}</b>`
function toast(message){$('toast').textContent=message;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,4000)}
function save(){
 try{localStorage.setItem(storageKey,JSON.stringify({...(practice||{T,decks}),host,music:settings.music,sound:settings.sound}))}
 catch{toast('Автосохранение недоступно. Скачайте копию через меню турнира.')}
}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function deal(key){
 const list=key==='words'?WORDS:PICS
 if(!decks[key]?.length)decks[key]=shuffle(list.map((_,i)=>i))
 const index=decks[key].pop()
 save()
 return list[index]
}
function openModal(html,cls=''){
 modal.className=cls
 modal.innerHTML=closeBtn+html
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function closeModal(){modal.close();modal.innerHTML='';captureKey=false}
modal.oncancel=e=>{e.preventDefault();closeModal()}
function confirmAction(title,body,callback,label='Подтвердить'){
 question=callback
 openModal(`<h2>${title}</h2><p>${body}</p><div class="row">${btn('close','Отмена')}${btn('confirm',label,'red')}</div>`)
}
function topbar(){
 const left=view==='lobby'?btn('home','‹  В меню'):view==='home'?btn('help',svg('question')+'Как играть'):(view==='setup'?btn('home','‹  Назад'):btn('manage',svg('pair')+(practice?'Тест':'Турнир')))
 $('bar').innerHTML=`<div class="row">${left}${window.polls?.access()||''}${view==='ready'&&!practice?btn('standings',svg('cup')+'Зачёт'):''}</div><div class="row">${btn('host','Ведущий','speaker '+(host.enabled?'':'off'))}${['music','sound','full'].map(k=>btn(k,svg(k==='full'&&document.fullscreenElement?'exitfull':k),'circle '+(settings[k]===false?'off':''),`title="${{music:'Музыка',sound:'Звуки',full:'На весь экран'}[k]}"`)).join('')}</div>`
}
function screen(name,html){
 window.contestTransition?.stop()
 if(name!==view)$('toast').hidden=true
 if(name!==view||name!=='setup')stopVoice()
 settings.track=name==='playing'?current().id:'menu'
 view=name
 closeModal()
 document.body.className=name
 root.innerHTML=html
 root.scrollTop=0
 topbar()
 settings.silent=false;audio.mix()
}
function home(){
 window.polls?.detach()
 if(practice){({T,decks}=practice);practice=null}
 const resumable=T&&T.stage!=='done'
 screen('home',`<div class="splash">
 <div class="over">✦　Новогодний турнир　✦</div>
  <h1><b>Снежная</b><span>лига</span></h1>
 <div class="strip">${defaults.map(g=>btn('info:'+g.id,art(g.id),'tile',`title="${titles[g.id]}"`)).join('')}</div>
 ${resumable?mainButton('resume','Продолжить'):''}
 ${personalSlots?`<div class="row modes">${btn('holiday',svg('play')+'<span>Новый год 2027<small>6 пар · по именам</small></span>','red')}${btn('new',svg('pair')+'<span>Обычная игра<small>2–'+maxPairs+' пар · по названиям</small></span>','generalMode')}</div>`:resumable?btn('new','Новый турнир · 2–'+maxPairs+' пар'):mainButton('new','Турнир · 2–'+maxPairs+' пар')}
 <div class="row menuTools">${btn('duo',svg('pair')+'Тест вдвоём')}${btn('guide','Все конкурсы')}${btn('load','Загрузить')}</div>
 ${T?.stage==='done'?btn('resume',svg('cup')+'Итоги турнира','ghost'):''}
 </div>`)
}
function help(){
 openModal(`<h2>Правила лиги</h2><p>Для турнира выберите от 2 до ${maxPairs} пар. Для одной пары есть «Тест вдвоём». Он не меняет сохранённый турнир.</p>
 <p>Пары проходят конкурсы по очереди. Во втором заходе меняйтесь ролями. В новогодней программе у каждой пары один общий заезд на санях. Первый старт в каждом конкурсе переходит по кругу.</p>
 <p>Без прогнозов победитель получает по баллу за каждую команду в конкурсе. За каждое место ниже — на балл меньше. За одинаковый результат баллы равны, за нулевой — ноль.</p>
 <p>С прогнозами шаг между местами равен числу команд на старте, максимум пять. Точная шкала есть в меню «Телефоны». У каждой команды зрителей один тайный голос на все попытки выступающих. Угадали — плюс один балл, ошибка или пропуск — ноль.</p>
 <p>Новогодняя игра включает часы только при ничьей за первое место. Тогда играют лидеры. В шестерёнке конкурса можно удвоить баллы за место. Прогноз по-прежнему приносит один балл.</p>
 <p>Tab — пауза. Esc тоже ставит игру на паузу, но может вывести из полного экрана. Перед зачётом можно изменить результат. В меню турнира можно снять пару, пропустить конкурс или сохранить копию.</p>
 <div class="row">${btn('keys','Проверить GameSir')}${btn('guide','Все конкурсы','cyan')}</div>`)
}
function guide(){
 openModal(`<h2>Шесть конкурсов</h2><div class="catalog">${defaults.map(g=>btn('info:'+g.id,art(g.id)+titles[g.id],'cover')).join('')}</div><p class="soft">${WORDS.length} карточек со словами · ${PICS.length} заданий для рисунка</p>`)
}
function showInfo(id){
 openModal(`${art(id,'large')}<h2>${titles[id]}</h2><p>${info[id]}</p><p class="gold">${hints[id]}</p><p>${detail(defaults.find(g=>g.id===id))}</p>${btn('guide','Все конкурсы')}`)
}
function keyboardTest(){
 openModal(`<h2>Проверка GameSir</h2><p>Нажимайте кнопки на клавиатуре. Здесь они должны загораться. Проверьте пробел и клавиши управления.</p>${['12345','QWERT','ASDFG','ZXCVB'].map(row=>`<div class="row">${[...row].map(c=>`<kbd id="${/\d/.test(c)?'Digit':'Key'}${c}">${c}</kbd>`).join('')}</div>`).join('')}<div class="row"><kbd id="Space">Пробел</kbd></div><p class="soft">В финале один игрок нажимает пробел, второй — левую кнопку мыши.</p>`)
 captureKey=true
}
function quickRounds(list){
 for(const g of list){g.time=[30,30,90,30,90,12][g.id];delete g.target}
 return list
}
function defaultPlan(){return clone(defaults)}
function enabledSlots(){
 return draft.names.map((_,i)=>i).filter(i=>!draft.disabled?.includes(i))
}
// An opening and one lesson per game. Forecasts and taking seats run in parallel.
// A conditional final is optional. Budget separately for two tied leaders.
function estimate(){
 const n=enabledSlots().length,games=draft.list.filter(g=>g.on)
 const votes=window.polls?.planned().votes&&games.some(g=>g.id<5)
 // Approximate seconds at the recorded pace, including the rule variations.
 let seconds=draft.duo?(votes?37:12):votes?109:50,extra=0
 for(const g of games){
  const voting=votes&&g.id<5
  const tie=!draft.duo&&g.id===5&&g.final===1&&games.length>1
  const perAttempt=g.time+3+5+(g.id===4?10:g.id===5?5:0)
  const perPair=g.turns*perAttempt+Math.max(15,voting?(draft.seconds||20):0)+(g.turns-1)*10+(voting?6:0)
  const spoken=[34,28,46,36,64,25][g.id]-(g.id<5&&(!voting||draft.duo)?5:0)
  const time=(tie?2:n)*perPair+(host.auto?spoken:0)+(draft.duo?0:15)
  if(tie)extra=time
  else seconds+=time
 }
 return {minutes:games.length?Math.ceil(seconds/60):0,extra:Math.round(extra/60)}
}
function timeHint(){
 const {minutes,extra}=estimate()
 return `<span class="timeHint ${minutes>90?'gold':'soft'}" title="Без подключения и перерывов. При ничьей расчёт на двух лидеров.">≈ ${minutes} мин${extra?'<small>Ничья +'+extra+' мин</small>':''}</span>`
}
function applyTimes(){
 for(const g of draft.list){g.time=defaults.find(d=>d.id===g.id).time;delete g.target}
 setup()
}
function applyHolidayTimes(compact=false){
 const plan=defaultPlan(true)
 for(const g of draft.list){
  const source=plan.find(p=>p.id===g.id)
  delete g.target
  g.time=compact?({0:45,1:75}[g.id]??source.time):source.time
  g.turns=source.turns
 }
 setup();timing()
}
function newDraft(personal=false,duo=false){
 if(personal&&!personalSlots)return
 // Numbers 0–4 are present in older saves. Place the new pair next to the other pairs.
 const people=duo?[-1]:personal?[0,1,2,3,5,4]:Array(7).fill(-1)
 if(personal&&!duo)host.voice=3
 draft={personal,duo,names:names.slice(0,people.length),reserve:[],people,disabled:[],list:defaultPlan(personal&&!duo),...(personal&&!duo?{seconds:15,phoneMode:"all"}:{})}
 setup()
 if(duo)return say('ready')
 const cue=window.teddy?.active()?(personal?window.teddy.pick('privateSetup'):'setupPublic'):'setup'
 say('welcome',cue||'setup')
}
function freshName(old){return shuffle(names.filter(n=>!draft.names.includes(n)&&n!==old))[0]}
function resizePairs(n){
 if(draft.duo||!Number.isInteger(n)||n<2||n>maxPairs)return
 // Remember the hidden names if the host tries out different party sizes.
 while(draft.names.length>n){
  const removed=draft.names.pop()
  draft.reserve[draft.names.length]=removed
  draft.people.pop()
 }
 while(draft.names.length<n){
  const saved=draft.reserve[draft.names.length]
  draft.names.push(saved&&!draft.names.includes(saved)?saved:freshName())
  draft.people.push(-1)
 }
 setup()
}
function pairControls(n){
 return '<div class="pairCounts" role="group" aria-label="Количество пар">'+Array.from({length:maxPairs-1},(_,i)=>btn('pairs:'+(i+2),i+2,n===i+2?'cyan':'','aria-pressed="'+(n===i+2)+'"')).join('')+'</div>'
}
function practiceInfo(){
 return `<div class="practiceInfo"><div class="row">${art(0)}${art(4)}${art(5)}</div>
 <h3>Одна пара, два игрока</h3>
 <p>Выберите один или несколько конкурсов. Если заходов два, поменяйтесь местами после первого.</p>
 <p class="mint">${window.polls?.practiceHint()||''}</p>
 <p class="soft">Тест не меняет сохранённый турнир и его колоды заданий.</p></div>`
}
function setup(){
 const n=draft.names.length, list=draft.list, selected=list.filter(g=>g.on)
 const count=enabledSlots().length
 const {personal,duo}=draft
 screen('setup',`<h2>${duo?'Тест вдвоём':personal?'Новый год 2027':'Собираем лигу'}</h2>
 <div class="columns">
 <section><div class="between"><h3>${duo?'Ваша пара':personal?'Пары · '+count+' из '+n:'Пары · '+n}</h3>${duo?'':personal?btn('seats','Жеребьёвка','small','title="Перемешать составы между командами целиком"'):btn('shuffle','Сменить названия','small')}</div>
 ${personal||duo?'':pairControls(n)}
 <div class="teamlist ${duo?'practiceList':personal?'':'ordinaryList'}" style="--pairs:${n}">${draft.names.map((v,i)=>`<div class="teamrow row ${draft.disabled?.includes(i)?'excludedPair':''}">${personal&&!duo?btn('pair:'+i,draft.disabled?.includes(i)?'':'✓','check '+(draft.disabled?.includes(i)?'':'checked'),`aria-pressed="${!draft.disabled?.includes(i)}" aria-label="${esc(window.teddy.label({people:draft.people[i]})||v)}"`):''}${badge({id:i})}<div class="teamFields" ${draft.disabled?.includes(i)?'inert':''}><input maxlength="22" data-name="${i}" aria-label="Пара ${i+1}" value="${esc(v)}">${personal?window.teddy.picker(i):''}</div>${btn('pick:'+i,'☷','mini','title="Выбрать из списка"')}${btn('rename:'+i,'↻','mini','title="Другое имя"')}${duo||personal&&i<6?'':btn('remove:'+i,svg('close'),'mini',n<=2?'disabled':'title="Убрать пару"')}</div>`).join('')}
 ${!personal&&!duo&&n<=4?`<p class="rosterHint soft"><b>${n*2} ${n===2?'игрока':'игроков'}</b><br>☷ — список озвученных названий. Для своего названия Пломбир объявит номер пары.</p>`:''}</div>
 ${duo?practiceInfo():personal?`<div class="row draftTools">${btn('add','＋ Команда','small',n>=maxPairs?'disabled':'')}${btn('shuffle','Сменить названия','small')}</div>`:btn('add',n===maxPairs?maxPairs+' пар · '+(2*maxPairs)+' игроков':'＋ Добавить пару','wide',n>=maxPairs?'disabled':'')}</section>
 <section><div class="between"><h3>${conditionalClock(selected,duo)?'Конкурсы · '+(selected.length-1)+' + финал':'Конкурсы · '+selected.length}</h3>${btn('timing','Время и роли','cyan small')}${btn('reset','Сброс','small')}</div>
 ${list.map((g,i)=>`<div class="gamerow ${g.on?'':'muted'}">
 ${btn('toggle:'+i,g.on?'✓':'','check '+(g.on?'checked':''),`aria-label="${titles[g.id]}" aria-pressed="${g.on}"`)}
 ${btn('options:'+i,art(g.id)+`<span>${titles[g.id]}<small>${gameText(g,duo||g.id===5&&g.on&&selected.length===1)}</small></span>`,'gamebutton')}
 ${g.id!==5?`<div class="move">${btn('up:'+i,'▲','arrow',i===0?'disabled':'')}${btn('down:'+i,'▼','arrow',i===4?'disabled':'')}</div>`:'<small>Финал</small>'}
 ${btn('options:'+i,'⚙','mini','title="Настройки конкурса"')}</div>`).join('')}</section></div>
 <div class="row bottom">${btn('keys','Проверка клавиш')}${window.polls?.button()||''}${timeHint()}${mainButton('begin',duo?'Начать тест':'Начать турнир')}</div>`)
}
root.addEventListener('input',e=>{if(e.target.matches('[data-name]'))draft.names[+e.target.dataset.name]=e.target.value})
function durationOptions(g){
 return choices(g).find(([k])=>k==='time')[1].map(n=>`<option value="${n}" ${n===g.time?'selected':''}>${durationLabel(n)}${n>=60?' мин':''}</option>`).join('')
}
function changeDuration(i,n){
 const g=draft.list[i]
 if(!g||!choices(g).find(([k])=>k==='time')[1].includes(+n))return
 g.time=+n;delete g.target
}
function timing(){
 if(view!=='setup')return
 openModal(`<div class="over">Перед стартом</div><h2>Время и смена ролей</h2>
 <p class="soft">Время на заход. Во втором заходе меняемся ролями.　${timeHint()}</p>
 <div class="clubItems">${draft.list.map((g,i)=>`<div class="clubRow ${g.on?'':'inactive'}">${art(g.id)}<b>${titles[g.id]}</b>
 <select aria-label="Время · ${titles[g.id]}" data-time="${i}">${durationOptions(g)}</select>
 ${btn('turns:'+i+':1','Один',g.turns===1?'cyan':'')}${g.id===5?'<span class="soft">Без смены</span>':btn('turns:'+i+':2','Со сменой',g.turns===2?'cyan':'')}
 ${btn('options:'+i,'⚙','mini','aria-label="Настроить '+titles[g.id]+'"')}</div>`).join('')}</div>
 <div class="row">${btn('partyTime','Новый год')}${btn('compactParty','≈ 90 мин','', 'title="На 6 пар и 4 конкурса. Шарики 2 × 45 с, сани 1 × 75 с, слова и рисунок по 2 минуты"')}${btn('allDefault','Обычное время')}${btn('allShort','Короче')}${btn('close','Готово','cyan')}</div>`,'wideModal schedule')
}
modal.addEventListener('change',e=>{
 if(view!=='setup'||!e.target.matches('[data-time]'))return
 const i=+e.target.dataset.time,all=modal.classList.contains('schedule')
 changeDuration(i,e.target.value)
 setup();if(all)timing();else options(i)
})
function options(i){
 if(view!=='setup')return
 const g=draft.list[i],duo=draft.duo
 selection={g,i}
 openModal(`<div class="row">${art(g.id)}<h2>${titles[g.id]}</h2></div>
 <p>${instructions(g,duo)}</p>
 <div class="setting"><label>Время на попытку</label><select data-time="${i}" aria-label="Время на попытку">${durationOptions(g)}</select></div>
 ${choices(g).filter(([k])=>k!=='time'&&!(g.id===5&&k==='turns')&&!(duo&&(k==='final'||k==='weight'))).map(([k,vals])=>`<div class="setting"><label>${k==='cost'&&g.id===1?'За сугроб':k==='skip'&&g.id===4?'Пропуск рисунка':titlesFields[k]}</label><div class="row">${vals.map((v,x)=>{
 const value=typeof v==='string'?x:v
 return btn('set:'+k+':'+value,k==='weight'?'×'+v:k==='skip'||k==='fine'?v?'−'+v+' с':'Нет':k==='turns'&&v===2?'2 · со сменой':v,g[k]===value?'cyan':'')
 }).join('')}</div></div>`).join('')}
  ${window.polls?.initialControl?.(g,i)||''}
  <p class="soft">${detail(g,duo)}</p><div class="row">${btn('timing','Все конкурсы')}${btn('close','Готово','cyan')}</div>`, 'wideModal')
}
function startTournament(){
 const slots=enabledSlots()
 if(!slots.length||draft.personal&&!draft.duo&&slots.length<2)return toast('Для турнира нужны хотя бы две пары. Для одной есть «Тест вдвоём».')
 const roster=slots.map((i,j)=>draft.names[i].trim()||'Пара '+(j+1))
 if(new Set(roster.map(s=>s.toLowerCase())).size<roster.length)return toast('Дайте парам разные названия.')
 const plan=draft.list.filter(g=>g.on)
 if(!plan.length)return toast('Выберите хотя бы один конкурс.')

 const begin=()=>{
 if(draft.duo){practice={T,decks};decks=clone(decks)}
 T={scoring:2,lot:shuffle(roster.map((_,i)=>i)),teams:roster.map((name,id)=>({name,id,people:draft.people?.[slots[id]]??-1})),plan:clone(plan),idx:0,history:[],seed:Math.floor(Math.random()*100000000)}
 const phones=window.polls?.planned()
 if(phones?.votes)T.voting={step:practice?1:clamp(roster.length,2,5),seconds:draft.seconds||20,mode:draft.forecast||'half'}
 else if(phones?.draw)T.drawPhone=true
 if(window.leagueIntro)T.introPending=true
 startStage()
 }
 if(!draft.duo&&T&&T.stage!=='done')confirmAction('Начать заново?','Текущий турнир будет заменён. Копию можно скачать в меню турнира.',begin,'Новый турнир')
 else begin()
}
function rank(rows,compare){
 rows.sort(compare)
 rows.forEach((r,i)=>r.rank=i&&compare(r,rows[i-1])===0?rows[i-1].rank:i+1)
 return rows
}
function standings(count=T.history.length){
 let rows=active().map(t=>({id:t.id,pts:0,error:0}))
 for(const h of T.history.slice(0,count)){
  for(const r of rows){
   const a=h.scores.find(a=>a.id===r.id)
   if(a){r.pts+=a.gain;if(h.id===5)r.error=a.raw}
  }
 }
 return rank(rows,(a,b)=>b.pts-a.pts||a.error-b.error)
}
function startStage(){
 window.polls?.stage()
 if(T.idx>=T.plan.length){T.stage='done';save();return board(true)}
 const g=current(), list=standings()
 let ids=T.lot?T.lot.filter(id=>!team(id).out):active().map(t=>t.id)
 const shift=T.idx%ids.length
 ids=ids.slice(shift).concat(ids.slice(0,shift))
 if(g.id===5&&!T.history.length&&!practice)g.final=2
 if(g.id===5&&T.history.length&&!practice){
  ids=list.slice().reverse().filter(r=>g.final!==1||(r.rank===1&&list[1]?.rank===1)).map(r=>r.id)
  if(!ids.length){T.stage='done';T.note='Первое место определено без решающего отсчёта.';save();return board(true)}
 }
 T.order=ids;T.rounds=[];T.stage='round';T.review=null;save();ready()
}
function queue(){
 return T.order.filter(id=>!team(id).out).flatMap(id=>Array.from({length:current().turns},(_,i)=>({id,num:i+1})))
}
function nextTurn(){return queue().find(q=>!T.rounds.some(r=>r.id===q.id&&r.num===q.num))}
function rolePanel(t,g,q){
 const roles=[
  ['Мышь · спиной к экрану','Подсказывает направление'],
  ['Клавиатура · влево и вправо','Мышь · вверх и вниз'],
  ['Мышь · угадывает','Объясняет слово'],
  ['Клавиатура · спиной к экрану','Называет ряд и столбец'],
  ['Рисует и угадывает',!g.secret&&window.polls?.enabled()?'Берёт телефон и диктует':'Смотрит задание и диктует'],
  ['Левая кнопка мыши','Пробел']
 ][g.id]
 const members=personalSlots&&TEDDY.rosters[t.people]
 const slots=members?[...members]:[null,null]
 if(members&&t.people===0)slots.reverse()
 const pair=slots.map((id,i)=>({id,name:id===null?'Игрок '+(i+1):TEDDY.guests[id]}))
 if(q.num%2===0)pair.reverse()
 const heading=q.num>1?(g.id===4?'Поменяйтесь ролями!':'Поменяйтесь местами!'):'Кто что делает'
 return `<section class="assignments"><strong>${heading}</strong><div class="rolePair">
 ${pair.map(({id,name},i)=>`<div class="roleSlot">${id!=null&&id>=0&&host.enabled&&window.teddy?.active()?btn('guestCall:'+id,'<b>'+esc(name)+'</b>','guestCall'):'<b>'+esc(name)+'</b>'}<span>${roles[i]}</span></div>`).join('')}
 </div></section>`
}
function ready(announce=true){
 const q=nextTurn(),g=current()
 if(!q)return settle()
 if(window.polls?.before(q,g))return
 const t=team(q.id), index=T.order.filter(id=>!team(id).out).indexOf(q.id)
 screen('ready',`<div class="box intro roleIntro${q.num>1?' isSwap':''}${T.ballot?' votingReady':''}"><div class="over">${stageTitle()}　·　${gameText(g,practice||T.plan.length===1&&g.id===5)}</div>
 <div class="row">${art(g.id,'big')}<h2>${titles[g.id]}</h2></div>
 <div class="teamtitle row">${badge(t)}${esc(t.name)}</div>
 ${rolePanel(t,g,q)}
 <div class="soft">${practice?'Тест вдвоём':`Команда ${index+1} из ${new Set(queue().map(r=>r.id)).size}`}　 ·　 Попытка ${q.num} из ${g.turns}</div>
 <p>${instructions(g,practice)}</p><div class="keys">${hints[g.id]}</div><p class="soft">${detail(g,practice)}</p>
 ${window.polls?.strip()||''}
 ${onDeck()?`<div class="soft standby">На очереди · ${esc(displayName(team(onDeck().id)))}</div>`:''}
 <div class="row">${btn('repeat',svg('sound')+'Правила')}${mainButton('play',g.id===4?'Узнать задание':q.num>1?'Мы поменялись · Старт':'Начать')}</div>
 </div>`)
 if(announce)introduce()
 window.leagueIntro?.transition(g)
 window.polls?.openPoll()
}
function settle(){
 const forecasts=T.rounds.map(r=>r.prediction).filter(Boolean)
 const g=current(),rows=active().filter(t=>T.order.includes(t.id)).map(t=>{
 const rs=T.rounds.filter(r=>r.id===t.id)
 return {id:t.id,raw:sum(rs.map(r=>r.value)),attempts:rs.map(r=>r.value),bonus:0,...(forecasts.length?{tips:forecasts.filter(p=>p.winners.includes(t.id)).length}:{})}
 })
 if(!rows.length){T.idx++;return startStage()}
 rank(rows,(a,b)=>g.id===5?a.raw-b.raw:b.raw-a.raw)
 for(const r of rows){
 const points=(rows.length-r.rank+1)*(T.voting?.step||1)
 r.gain=(g.id===5?(g.final===2?points*2:0):r.raw?points*(g.weight||1):0)+r.bonus+(r.tips||0)
 }
 T.history.push({id:g.id,scores:rows,...(g.weight===2?{weight:2}:{}),...(forecasts.length?{forecasts}:{}),roster:active().map(t=>t.id),...(g.id===5?{final:g.final}:{})})
 if(practice){T.idx++;return startStage()}
 T.stage='board';save();board()
}
function scoreText(value,id){return id===5?(value/1000).toFixed(3).replace('.',',')+' с':value}
function table(animate=false){
 const last=T.history.at(-1),prev=standings(Math.max(0,T.history.length-1)),list=standings()
 return `<div class="scorelist" style="--n:${list.length}"><div class="scores labels"><span>Место</span><span>Пара</span><span>${last?'Результат':' '}</span><span>Баллы</span><span>Сумма</span></div>`+list.map((r,i)=>{
 const t=team(r.id),a=last?.scores.find(x=>x.id===r.id),old=prev.find(x=>x.id===r.id)
 const comparable=T.history.length>1&&T.history.slice(-2).every(h=>h.roster?.length===list.length)
 const delta=comparable?old.rank-r.rank:0
 return `<div class="scores place${r.rank} ${animate?'roll':''}" style="--move:${(prev.indexOf(old)-i)*110}%;--delay:${.5+i*.06}s"><b>${r.rank}</b><div>${badge(t)} ${window.teddy?.tableName(t)??esc(t.name)}</div><span>${a?scoreText(a.raw,last.id):'—'}</span><span class="mint">${a?'+'+a.gain:'—'}</span><strong>${r.pts}<small class="${delta<0?'pink':'mint'}">${delta?(delta>0?'▲':'▼')+Math.abs(delta):''}</small></strong></div>`
 }).join('')+'</div>'
}
function board(final=false){
 if(final)window.polls?.detach()
 if(practice){
  screen('board',`<section class="box intro"><div class="over">Результаты теста</div><h2>${esc(displayName(team(0)))}</h2>
  <div class="testResults">${T.history.map(h=>`<div class="line"><b>${titles[h.id]}</b><span class="mint">${h.scores[0].attempts?.length>1?h.scores[0].attempts.map(v=>scoreText(v,h.id)).join(' + ')+' = ':''}${scoreText(h.scores[0].raw,h.id)}</span></div>`).join('')||'Нет завершённых конкурсов'}</div>
  ${window.polls?.testSummary()||''}
  <div class="row">${btn('home','В меню')}${mainButton('againDuo','Ещё раз')}</div></section>`)
  say('finish',T.history.length===T.plan.length?'solo':null,'thanks')
  audio.fx('end');celebrate(35)
  return
 }
 const winners=T.history.length?standings().filter(r=>r.rank===1).map(r=>esc(displayName(team(r.id)))).join(' · '):'Нет завершённых конкурсов'
 screen('board',`<section class="box podium"><div class="over">${final?'✦　Итоги турнира　✦':'После конкурса «'+titles[T.history.at(-1).id]+'»'+(T.history.at(-1).weight===2?' · места ×2':'')}</div>
 <h2>${final?svg('cup')+' '+winners:'Общий зачёт'}</h2>${T.note?`<div>${esc(T.note)}</div>`:''}
 ${table(!final)}
 <div class="row">${btn('log','Все результаты')}${final?btn('save','Сохранить'):''}${mainButton(final?'home':'advance',final?'В меню':nextStageLabel())}</div></section>`)
 announceBoard(final);audio.fx(final?'win':'end');celebrate(final?105:35)
}
function log(){
 openModal(`<h2>По конкурсам</h2>${T.history.map(h=>`<h3>${titles[h.id]}${h.weight===2?' · места ×2':''}</h3>${h.scores.map(a=>`<div class="between line"><b>${a.rank}. ${esc(displayName(team(a.id)))}</b><span>${scoreText(a.raw,h.id)}　<span class="mint">+${a.gain}</span>${a.bonus?' (зрители +'+a.bonus+')':''}${a.tips?' (прогнозы +'+a.tips+')':''}</span></div>`).join('')}${window.polls?.breakdown(h)||''}`).join('')||'Ещё нет завершённых конкурсов.'}`)
}
function manage(){
 const ongoing=T.stage==='round'&&!T.review&&!T.showVote
 if(practice)return openModal(`<h2>Тест вдвоём</h2><p>Сохранённый турнир останется на месте.</p><div class="row">${ongoing?btn('skip','Пропустить конкурс'):''}${btn('home','Выйти из теста')}</div>`)
 openModal(`<h2>Меню турнира</h2><div class="row">${btn('save','Скачать копию')}${btn('home','В меню')}${btn('log','Итоги')}</div>
 ${ongoing?`<p class="soft">Снятая пара покидает турнир. Завершённые конкурсы не пересчитываются.</p>`:''}
 ${T.teams.map(t=>`<div class="teamrow row">${badge(t)}<b class="grow">${esc(displayName(t))}</b>${t.out?'Вышли':ongoing&&active().length>1?btn('drop:'+t.id,'Снять','small'):''}</div>`).join('')}
 ${ongoing?`<div class="row">${btn('skip','Пропустить конкурс')}${btn('early','Завершить турнир')}</div>`:''}`)
}
function resume(){
 if(T.stage==='done')board(true)
 else if(T.showVote)window.polls?.showResult(false)
 else if(window.polls?.resumeRoom?.())return
 else if(T.stage==='board')board()
 else if(T.review)review()
 else ready()
}
function download(){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,T,decks})],{type:'application/json'}))
 a.download='Снежная лига '+new Date().toISOString().slice(0,16).replace(':','-')+'.json'
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function validCopy(v){
 const t=v.T
 if(v.version!==1||!Array.isArray(t?.teams)||!t.teams.length||t.teams.length>maxPairs||!t.teams.some(x=>!x.out)||!t.teams.every((x,i)=>x.id===i&&typeof x.name==='string'&&x.name.length<=22))return false
 const assigned=t.teams.map(x=>x.people??-1).filter(n=>n!==-1)
 if(assigned.some(n=>!Number.isInteger(n)||n<0||n>=personalSlots)||new Set(assigned).size!==assigned.length)return false
 if(!['round','board','done'].includes(t.stage)||!Number.isInteger(t.idx)||t.idx<0||t.idx>t.plan.length||!t.plan.length||t.plan.length>6||t.stage!=='done'&&!t.plan[t.idx])return false
 if(!t.plan.every(g=>{const d=defaults.find(x=>x.id===g.id);return d&&choices(d).every(([k,vs])=>(g.id===5&&k==='turns'&&g.turns===3)||vs.some((a,i)=>g[k]===(typeof a==='string'?i:a)))&&Object.keys(g).every(k=>Object.hasOwn(d,k)||k==='target'&&g.id<5&&Number.isInteger(g.target)&&g.target>=1&&g.target<=999)}))return false
 const has=id=>t.teams.some(x=>x.id===id)
 if(window.polls&&!window.polls.valid(t,has))return false
 if(t.lot&&(!Array.isArray(t.lot)||!t.lot.every(has)||new Set(t.lot).size!==t.teams.length))return false
 if(!t.order.every(has)||!t.history.every(h=>Number.isInteger(h.id)&&titles[h.id]&&h.scores.every(a=>has(a.id)&&[a.raw,a.gain,a.rank,a.bonus].every(Number.isFinite))))return false
 if(![...t.rounds,...(t.review?[t.review]:[])].every(r=>has(r.id)&&Number.isInteger(r.num)&&[r.hits,r.misses,r.fouls,r.value].every(Number.isFinite)&&(!r.stamps||r.stamps.every(Number.isFinite))))return false
 return Object.entries(v.decks).every(([k,ids])=>['words','pics'].includes(k)&&ids.every(i=>Number.isInteger(i)&&i>=0&&i<(k==='words'?WORDS:PICS).length))
}
$('import').onchange=async e=>{
 const file=e.target.files[0];e.target.value=''
 if(!file)return
 try{
 if(file.size>1000000)throw Error()
 const data=JSON.parse(await file.text())
 upgradePlan(data.T)
 if(!validCopy(data))throw Error()
 confirmAction('Загрузить турнир?','Текущее сохранение заменится выбранной копией.',()=>{
 const old=[T,decks]
 try{window.polls?.detach();T=data.T;decks=data.decks;resume();save()}catch{[T,decks]=old;home();toast('Ошибка данных турнира')}
 },'Загрузить')
 }catch{toast('Не удалось прочитать копию турнира. Выберите JSON из меню игры.')}
}
const commands={
 home,new:()=>newDraft(),holiday:()=>newDraft(true),duo:()=>newDraft(!!personalSlots,true),againDuo:()=>{home();setup()},help,guide,info:showInfo,keys:keyboardTest,close:closeModal,confirm:()=>{closeModal();question()},
 resume,begin:startTournament,options,manage,log,save:download,load:()=>$('import').click(),
 standings:()=>openModal(`<h2>Общий зачёт</h2>${table()}`,'wideModal'),
 music:()=>toggle('music'),sound:()=>toggle('sound'),
 full:async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('Браузер не разрешил полный экран.')}},
 pair:i=>{
  if(!draft.personal||draft.duo||!Number.isInteger(i)||i<0||i>=draft.names.length)return
  draft.disabled=draft.disabled.includes(i)?draft.disabled.filter(j=>j!==i):[...draft.disabled,i]
  setup()
 },
 pairs:n=>{if(!draft.personal)resizePairs(n)},
 add:()=>resizePairs(draft.names.length+1),
 rename:i=>{draft.names[i]=freshName(draft.names[i]);setup()},
 shuffle:()=>{draft.names=shuffle([...names]).slice(0,draft.names.length);setup()},
 seats:()=>{
  if(!draft.personal||draft.people.length<2)return
  const slots=enabledSlots(),values=slots.map(i=>draft.people[i]),old=values.join()
  if(values.length<2)return
  shuffle(values)
  if(values.join()===old)values.push(values.shift())
  slots.forEach((i,j)=>draft.people[i]=values[j])
  setup();audio.fx('end')
 },
 remove:i=>{if(draft.names.length<=2)return;draft.names.splice(i,1);draft.people.splice(i,1);draft.disabled=(draft.disabled||[]).filter(x=>x!==i).map(x=>x>i?x-1:x);setup()},
 up:i=>reorder(i,i-1),down:i=>reorder(i,i+1),
 toggle:i=>{draft.list[i].on=!draft.list[i].on;setup()},
 reset:()=>{draft.list=defaultPlan(draft.personal&&!draft.duo);setup()},
 rehearse:applyTimes,preset:()=>{quickRounds(draft.list);setup()},
 timing,turns:(i,n)=>{delete draft.list[i].target;draft.list[i].turns=draft.list[i].id===5?1:n;setup();timing()},
 partyTime:()=>applyHolidayTimes(),compactParty:()=>applyHolidayTimes(true),
 allDefault:()=>{applyTimes();timing()},allShort:()=>{quickRounds(draft.list);setup();timing()},
 set:(k,v)=>{const {g,i}=selection;if(!['weight','secret'].includes(k))delete g.target;g[k]=v;setup();options(i)},
 drop:id=>confirmAction('Снять пару?',esc(displayName(team(id)))+' больше не будет участвовать в этом турнире.',()=>{team(id).out=true;save();ready()},'Снять'),
 skip:()=>confirmAction('Пропустить конкурс?','Все попытки текущего конкурса будут отменены.',()=>{T.idx++;startStage()},'Пропустить'),
 early:()=>confirmAction('Подвести итоги?','В зачёт попадут только завершённые конкурсы.',()=>{T.stage='done';save();board(true)},'Завершить'),
 advance:()=>{T.idx++;startStage()}
}
function reorder(i,j){const list=draft.list;[list[i],list[j]]=[list[j],list[i]];setup()}
function toggle(key){settings[key]=!settings[key];audio.mix();topbar();save();if(settings[key])audio.fx('tap')}
document.addEventListener('fullscreenchange',topbar)
for(const event of ['pointerdown','keydown'])document.addEventListener(event,()=>audio.start(),{once:true,capture:true})
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-do]')
 if(!b||b.disabled)return
 const [id,...args]=b.dataset.do.split(':')
 if(view!=='playing'&&id!=='play'&&id!=='startDraw')audio.fx('tap')
 commands[id]?.(...args.map(a=>/^\d+$/.test(a)?Number(a):a))
})
function celebrate(n){
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)return
 for(let i=0;i<n;i++){
 const p=document.createElement('i');p.className='confetti'
 p.style.cssText=`left:${Math.random()*100}%;background:${color(i%10)};animation-delay:${Math.random()*1.3}s;animation-duration:${1.9+Math.random()*2.1}s`
 document.body.append(p);setTimeout(()=>p.remove(),5700)
 }
}
const snow=$('flakes'),ctx=snow.getContext('2d')
const flakes=Array.from({length:98},()=>[Math.random(),Math.random(),Math.random()+.25])
function snowfall(t){
 if(snow.width!==innerWidth||snow.height!==innerHeight){snow.width=innerWidth;snow.height=innerHeight}
 ctx.clearRect(0,0,innerWidth,innerHeight);ctx.fillStyle='white'
 for(const [x,y,r] of flakes){ctx.globalAlpha=.52*r;ctx.beginPath();ctx.arc(x*innerWidth+Math.sin(t*.0005+x*40)*12,((y+t*.000032*r)%1)*innerHeight,Math.max(.65,r*innerHeight*.0025),0,Math.PI*2);ctx.fill()}
 if(!matchMedia('(prefers-reduced-motion:reduce)').matches)setTimeout(()=>requestAnimationFrame(snowfall),40)
}
