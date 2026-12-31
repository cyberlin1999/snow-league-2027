const host={enabled:true,voice:VOICES[3]?3:0,vol:.92,auto:true,frequency:2,...local.host}
if(VOICES[3]&&!local.host?.teddyVersion){host.voice=3;host.teddyVersion=1}
if(!VOICES[host.voice])host.voice=0
const speech=new Audio()
const variants={}
let speechId=0
function variant(k,n){
 if(window.teddy?.active()&&window.teddy.groups[k])return window.teddy.pick(k)
 if(!variants[k]?.length)variants[k]=shuffle(Array.from({length:n},(_,i)=>k+i))
 return variants[k].pop()
}
function who(id){
 if(window.teddy?.active()&&window.teddy.person(id,0))return window.teddy.person(id,0)
 const i=names.indexOf(team(id).name)
 return i<0?'pair'+(id+1):'team'+i
}
function stopVoice(){
 window.presenter?.exit()
 speechId++
 speech.pause();speech.onended=null;speech.onerror=null
 $('voicing').hidden=true
 settings.duck=false;audio.mix()
}
function say(...keys){
 stopVoice()
 const live=view==='playing'
 if(!host.enabled||live&&(!host.frequency||run!=='active'||![0,1,3,4].includes(R.id)||!window.presenter?.live))return
 const ticket=speechId
 const deck=VOICES[host.voice]||VOICES[0]
 const playlist=keys.filter(k=>k&&deck[k])
 function play(){
 if(ticket!==speechId)return
 const key=playlist.shift()
 if(!key)return stopVoice()
 $('voicing').hidden=live
 window.presenter?.enter(key)
 $('voicing').title=(window.teddy?.text(key)||LINES[key])+' · Пропустить'
 settings.duck=true;audio.mix()
 speech.src=deck[key];speech.volume=host.vol*(live?.74:1)
 window.coach?.cue(key)
 speech.onended=()=>{
 const pause=window.teddy?.active()?(/^(rules|title|welcome|setup|x_|bridge|up|lead|rally|win)/.test(key)?375:235):/^(rules|title|count|setup|team|pair|first|reveal|welcome)/.test(key)?225:65
 if(playlist.length)setTimeout(play,pause)
 else {stopVoice();window.leagueIntro?.ended(key);window.coach?.ended(key)}
 }
 speech.onerror=()=>{if(ticket===speechId){stopVoice();window.leagueIntro?.ended(key);window.coach?.ended(key)}}
 speech.play().catch(()=>{if(ticket===speechId)stopVoice()})
 }
 play()
}
function hostMenu(){
 openModal(`<h2>Ведущий Пломбир</h2>
 <p>${personalSlots&&(view==='setup'?draft?.personal:view==='home'||T?.teams.some(t=>t.people>=0))?'В режиме «Новый год 2027» Тедди обращается к гостям по имени. Нажмите на имя в таблице для приветствия, на динамик — чтобы услышать место.':'Названия из списка Пломбир произнесёт целиком, а для своих названий объявит номер пары.'}</p>
 <div class="setting"><label>Голос</label><div class="row">${(VOICES[3]?[3,0,1,2]:[0,1,2]).map(i=>btn('voice:'+i,['Дмитрий','Ирина','Выкл.','Тедди'][i],(host.enabled?host.voice===i:i===2)?'cyan':'')).join('')}</div></div>
 <div class="setting"><label>Громкость</label><input type="range" min="10" max="100" value="${host.vol*100}" id="volume"></div>
 <div class="setting"><label>Читать правила</label><div class="row">${btn('auto:1','Автоматически',host.auto?'cyan':'')}${btn('auto:0','По кнопке',!host.auto?'cyan':'')}</div></div>
 <div class="setting"><label>Шутки в игре</label><div class="row">${['Выкл.','Изредка','В эфире'].map((v,i)=>btn('pace:'+i,v,host.frequency===i?'cyan':'')).join('')}</div></div>
 <p class="soft">Пломбир не мешает угадывать слова и считать секунды. В перерывах попробуйте его поймать!</p>
 <div class="row">${btn('testHost','Послушать')}${btn('close','Готово','cyan')}</div>`)
 $('volume').oninput=e=>{host.vol=e.target.value/100;speech.volume=host.vol;save()}
}
function onDeck(){
 const q=nextTurn()
 return queue().filter(a=>!T.rounds.some(b=>a.id===b.id&&a.num===b.num)).find(a=>a.id!==q.id)
}
function introduce(){
 if(window.teddy?.active())return window.teddy.introduce()
 if(practice){
  const g=current(),q=nextTurn()
  if(q.num>1)return say('swap0')
  if(window.coach?.done(g))return say(window.polls?.opening(),who(q.id),'ready')
  return say(window.polls?.opening(),'title'+g.id,host.auto&&g.id<2?'rules'+g.id:null,who(q.id))
 }
 const g=current(),q=nextTurn(),after=onDeck()
 if(q.num>1)return say(Math.random()<.4?variant('swapfun',3):variant('swap',3))
 const phrases=[]
 if(!T.rounds.length&&!window.coach?.done(g)){
 if(T.idx===0)phrases.push(active().length>1?'draw':null,g.id===5?'careful':'first')
 else if(g.id===5)phrases.push(g.final===1?'tie':'careful')
 else phrases.push(T.idx===3&&T.plan.length===6&&!conditionalClock(T.plan,practice)?'half':'next')
 phrases.push('title'+g.id)
 if(host.auto&&g.id<2)phrases.push('rules'+g.id)
 }
 phrases.push(!after&&active().length>1&&T.order.length>1&&Math.random()<.32?'last':variant('invite',4),who(q.id))
 if(after)phrases.push('standby',who(after.id))
 say(...phrases)
}
function react(r,g){
 const same=T.rounds.filter(a=>a.num===r.num)
 const avg=same.length?sum(same.map(a=>a.value))/same.length:0
 const baseline=[4,5,4,6][g.id]*g.time/45
 const mark=g.id===5?r.value<1700:g.id===4?r.hits:r.value>=Math.max(1,avg,baseline)
 const weak=g.id===5?r.value>5000:g.id===4?!r.hits:r.value===0||r.value<avg*.45
 let reply
 if(weak)reply=variant('encourage',3)==='encourage0'?'kind'+g.id:variant('cheer',3)
 else if(mark){
 const pool=['joke'+g.id,'fun'+g.id,variant('nice',4)]
 if(g.id===0&&!r.misses)pool.push('clean')
 if(g.id===1&&!r.misses)pool.push('flawless')
 if(g.id===5)pool.push('closeCall')
 const last=react.last
 reply=shuffle(pool.filter(k=>k!==last))[0]
 }else reply=variant('steady',3)
 react.last=reply
 if(window.teddy?.active())return window.teddy.react(r,g,reply,mark,weak)
 say(g.id<4?r.value<=30?'count'+r.value:'over30':null,reply,r.fouls&&g.fine?'review':null)
}
function announceBoard(final){
 if(window.teddy?.active())return window.teddy.board(final)
 const list=standings(),prev=standings(Math.max(0,T.history.length-1))
 const first=list[0],last=list.at(-1)
 const winners=list.filter(r=>r.rank===1)
 if(!T.history.length)return say('thanks')
 if(final)return say('finish',...winners.map(r=>who(r.id)),winners.length>1?'lateTie':list.length===1&&T.history.length===T.plan.length?'solo':variant('win',3),'thanks')
 const leaders=list.map(r=>({...r,jump:prev.find(p=>p.id===r.id).rank-r.rank})).sort((a,b)=>b.jump-a.jump)
 const parts=[]
 if(leaders[0].jump>0){
 const k=variant('up',4)
 const top=leaders[0]
 parts.push(who(top.id),top.rank===1&&winners.length===1?'newLead':k==='up1'&&top.jump<2?'up0':k)
 }
 const later=T.plan.slice(T.idx+1)
 if(later.length&&list.length>1){
 const open=later.some(g=>g.id!==5||g.final===2)
 if(winners.length===1&&leaders[0].jump<=0&&open)parts.push(who(first.id),variant('lead',3))
 if(winners.length>1&&!parts.length)parts.push(winners.length===2?'tight':'joint')
 if(last.rank>1&&(open||list.at(-2).pts===last.pts)&&!(leaders[0].jump>0&&last.id===leaders[0].id))parts.push(who(last.id),variant('rally',3))
 }
 if(first&&list.length===1)parts.push('alone')
 say(Math.random()<.22?variant('podium',3):variant('reveal',3),...parts)
}
Object.assign(commands,{
 host:hostMenu,skipVoice:stopVoice,
 pace:i=>{host.frequency=i;save();hostMenu()},
 voice:i=>{host.enabled=i!==2;if(host.enabled)host.voice=i;save();topbar();hostMenu();say('ready')},
 auto:i=>{host.auto=!!i;save();hostMenu()},
 testHost:()=>{if(host.enabled)say('intro');else stopVoice()},
 repeat:()=>{if(host.enabled)say('rules'+current().id);else hostMenu()},
 pick:i=>openModal(`<h2>Название пары</h2><div class="names">${names.map((s,n)=>btn('pickName:'+i+':'+n,s,draft.names[i]===s?'cyan':'',draft.names.includes(s)&&draft.names[i]!==s?'disabled':'')).join('')}</div>`,'wideModal'),
 pickName:(i,n)=>{draft.names[i]=names[n];setup();say('team'+n)}
})
snowfall(0)
home()
