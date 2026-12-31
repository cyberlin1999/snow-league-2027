// All event choices are local. A cue without a recording is never queued.
if(TEDDY)window.teddy=(()=>{
 const {groups,rosters,guests,texts}=TEDDY
 const labels=rosters.map(ids=>ids.map(id=>guests[id]).join(' и '))
 const enabled=()=>host.voice===3
 const available=k=>Object.hasOwn(texts,k)?k:null
 const text=k=>enabled()?texts[k]:null
 const identity=t=>Number.isInteger(t?.people)&&rosters[t.people]?t.people:-1
 const person=(id,slot)=>available('person'+identity(team(id))+'_'+slot)
 const guest=(id,slot)=>{
  const ids=rosters[identity(team(id))]
  return ids?available('guest'+ids[(T.idx+id)%ids.length]+'_'+slot):null
 }
 // Use the displayed standings, including ties. Only read a place on request.
 function placeCue(t){
  if(!t||t.out||!T.history.length||T.stage!=='board'&&T.stage!=='done')return null
  const place=standings().find(r=>r.id===t.id)?.rank
  return available('private_rank'+identity(t)+'_'+place)||available('rank'+teamIndex(t.id)+'_'+place)
 }
 commands.readPlace=id=>{
  if(!enabled()||!host.enabled||view!=='board'&&!modal.open)return
  const key=placeCue(team(id))
  if(key)say(key)
 }
 function tableName(t){
  const label=labels[identity(t)]
  const show=label||t.name
  if(!enabled()||!host.enabled||view!=='board'&&T.stage!=='board'&&T.stage!=='done')return esc(show)
  const title='Озвучить место команды «'+esc(show)+'»'
  const sound=placeCue(t)?btn('readPlace:'+t.id,svg('sound'),'readPlace','title="'+title+'" aria-label="'+title+'"'):''
  return sound+(label?btn('salute:'+t.id,esc(show),'salute','title="Послушать Пломбира · '+label+'"'):esc(show))
 }
 commands.salute=id=>{
  if(!enabled()||!team(id)||!host.enabled||view!=='board'&&!modal.open)return
  const members=rosters[identity(team(id))]
  if(!members)return
  const final=T.stage==='done'
  const slot=final?[7,5,4]:[1,3,6]
  const key='salute'+id+final
  const turn=previous[key]??0
  previous[key]=turn+1
  const member=members[turn%members.length]
  say(available('guest'+member+'_'+slot[Math.floor(turn/members.length)%slot.length])||who(id))
 }
 const picker=i=>btn('cast:'+i,(labels[draft.people?.[i]]||'＋ Имена гостей')+'  ▾','rosterPick','aria-label="Имена команды '+(i+1)+'"')
 function roster(t){
  const n=identity(t)
  if(n<0)return ''
  const buttons=rosters[n].map(i=>btn('guestCall:'+i,guests[i],'small guestCall')).join(' ')
  return '<div class="mint">'+(enabled()&&host.enabled?buttons:labels[n])+'</div>'
 }
 commands.guestCall=i=>{
  if(view!=='ready'||!enabled()||!host.enabled)return
  const members=rosters[identity(team(nextTurn().id))]
  if(!members?.includes(i))return
  const slot=nextTurn().num>1?2:0
  say(available('guest'+i+'_'+slot)||'ready')
 }
 commands.cast=i=>{
  const selected=draft.people[i]??-1
  if(!draft.personal||!labels.length||draft.disabled?.includes(i))return
  openModal('<h2>Кто играет за «'+esc(draft.names[i])+'»?</h2><p>Выберите готовую пару. Если она уже играет за другую команду, составы поменяются местами.</p><div class="names people">'+
   [...labels,'Только название'].map((s,j)=>{
    const n=j===labels.length?-1:j
    return btn('assignCast:'+i+':'+j,s,n===selected?'cyan':'',n>=0&&draft.disabled?.includes(draft.people.indexOf(n))?'disabled':'')
   }).join('')+'</div>')
 }
 commands.assignCast=(i,j)=>{
  const n=j===labels.length?-1:j
  if(!draft.personal||i<0||i>=draft.names.length||n!==-1&&!labels[n])return
  const prev=n===-1?-1:draft.people.indexOf(n)
  if(draft.disabled?.includes(i)||draft.disabled?.includes(prev))return
  if(prev>=0&&prev!==i)draft.people[prev]=draft.people[i]??-1
  draft.people[i]=n
  setup()
  if(enabled())say(available('person'+n+'_0')||'ready')
 }
 const bags={},previous={}
 let scope
 function pick(group,options=groups[group]){
  if(scope!==T){scope=T;for(const k of Object.keys(bags)){delete bags[k];delete previous[k]}}
  if(!options?.length)return null
  if(!bags[group]?.length){
   const deck=bags[group]=shuffle([...options])
   if(deck.length>1&&deck.at(-1)===previous[group])deck.unshift(deck.pop())
  }
  return previous[group]=bags[group].pop()
 }
 const teamIndex=id=>names.indexOf(team(id).name)
 const identityCue=(id,event)=>available(event+identity(team(id))+'_'+current().id)
 function introduce(){
  const q=nextTurn(),g=current(),id=q.id,after=onDeck(),p=identity(team(id)),parts=[]
  const namedRole=available('private_role'+p+'_'+g.id+'_'+(q.num%2?1:2))
  const assignment=namedRole||available((q.num>1?'swap':'role')+g.id+'New')
  if(q.num>1)return say(assignment||person(id,10)||pick('swap'))
  if(practice)return say(assignment||'ready',window.polls?.opening())
  if(!T.rounds.length&&!window.coach?.done(g)){
   const prev=T.history.at(-1)
   const bridge=prev&&available('bridge'+prev.id+'_'+g.id)
   if(!prev)parts.push(active().length>1?'draw':null,g.id===5?'careful':'first')
   else if(g.id===5)parts.push(g.final===1?'tie':'careful')
   else parts.push(T.history.length===3&&T.plan.length===6&&!conditionalClock(T.plan,practice)?'half':bridge||'next')
   parts.push('title'+g.id)
   if(host.auto)parts.push(g.id<2?'rules'+g.id:'lesson'+g.id)
  }
  const i=teamIndex(id),intro=available('teamFun'+i+'_0'),joke=available('teamFun'+i+'_2'),call=identityCue(id,'start')
  if(namedRole)parts.push(namedRole)
  else if(p>=0){
   const which=(T.history.length+id)%4
   parts.push((which===0?person(id,1):which===1||Math.random()<.45?call:which===2?person(id,5):person(id,4))||who(id))
  }else if((intro||joke)&&Math.random()<.35){
   const line=pick('intro'+i,[intro,joke].filter(Boolean))
   if(line===intro)parts.push(line,who(id))
   else parts.push(who(id),line)
  }else if(available('named'+i+'_'+g.id)&&Math.random()<.4)parts.push('named'+i+'_'+g.id)
  else parts.push(!after&&active().length>1&&T.order.length>1&&Math.random()<.3?'last':pick('invite'),who(id))
  if(!namedRole&&assignment)parts.push(assignment)
  if(after){
   if(person(after.id,2))parts.push(person(after.id,2))
   else parts.push('standby',who(after.id))
  }
  const prompt=window.polls?.opening()
  if(prompt)parts.push(prompt)
  say(...parts)
 }
 function attemptMemory(r,g){
  const before=T.rounds.filter(x=>x.id===r.id&&x.num<r.num)
  const prior=before.at(-1)
  if(!prior||g.id>=4||!r.value)return null
  if(prior.misses>0&&!r.misses&&g.id<2)return g.id?'repair':'cleaner'
  if(prior.fouls>0&&!r.fouls&&g.id>=2)return 'legal'
  if(!before.some(x=>x.value))return 'fromZero'
  if(r.num===2&&r.value===prior.value)return 'equal'
  if(r.num===2&&r.value>prior.value)return 'better'
  return null
 }
 function react(r,g,reply,mark,weak){
  const memo=attemptMemory(r,g),p=identity(team(r.id)),n=teamIndex(r.id)
  const voice=slot=>person(r.id,slot)
  const actualCount=g.id<4?(r.value<=30?'count'+r.value:'over30'):null
  const alternate=available('points'+g.id+'_'+r.value)
  const result=alternate&&Math.random()<.35?alternate:actualCount
  if(memo&&groups[memo])reply=pick(memo)
  else if(weak)reply=(Math.random()<.28&&(guest(r.id,3)||voice(3)))||(Math.random()<.56&&pick('kind'+g.id))||reply
  else if(mark&&g.id===4&&groups.ok4&&Math.random()<.2)reply=pick('ok4')
  else if(mark){
   const options=[reply,pick('great'+g.id),voice(6),voice(9),voice(11),guest(r.id,1),p<0&&available('teamFun'+n+'_1')].filter(Boolean)
   reply=shuffle(options.filter(k=>k!==react.last))[0]||reply
  }else if(Math.random()<.5)reply=pick('ok'+g.id)||reply
  react.last=reply
  say(result,reply,r.fouls&&g.fine?'review':null)
 }
 function story(id,final){
  const count=T.history.length
  if(count<2||active().length<2)return null
  const ids=active().map(t=>t.id)
  // Recomputing old ranks after a withdrawal must not create a comeback.
  if(T.history.some(h=>!Array.isArray(h.roster)||h.roster.length!==ids.length||ids.some(i=>!h.roster.includes(i))))return null
  const all=T.history.map((_,i)=>standings(i+1))
  const ranks=all.map(a=>a.find(r=>r.id===id).rank)
  const unique=all.map((a,i)=>ranks[i]===1&&a.filter(r=>r.rank===1).length===1)
  const prev=ranks.at(-2),now=ranks.at(-1),earlier=ranks.slice(0,-2)
  if(final){
   if(!unique.at(-1))return null
   const last=T.history.at(-1),end=all.at(-1),first=end[0]
   if(last.id===5&&end.some(r=>r.id!==id&&r.pts===first.pts&&r.error>first.error&&last.scores.some(s=>s.id===r.id))&&last.scores.some(s=>s.id===id))return 'tieBreak'
   if(unique.every(Boolean))return 'winAll'
   if(unique.slice(0,-2).some((u,i)=>u&&ranks.slice(i+1,-1).some(rank=>rank>1)))return 'winBack'
   if(prev>1)return 'winLate'
   return null
  }
  if(unique.at(-1)){
   if(prev>1&&earlier.includes(1))return 'returnLead'
   if(prev===ids.length)return 'lastFirst'
   if(unique.at(-2))return 'hold'
  }
  if(now<prev&&prev<earlier.at(-1))return 'riseAgain'
  if(now<=3&&prev>3&&earlier.some(i=>i<=3))return 'podiumBack'
  return null
 }
 function board(final){
  if(!T.history.length)return say('thanks')
  const rows=standings(),winners=rows.filter(r=>r.rank===1),winner=rows[0].id
  if(final){
   if(winners.length>1)return say('finish',...winners.map(r=>who(r.id)),'lateTie','thanks')
   if(rows.length===1)return say('finish',who(winner),T.history.length===T.plan.length?'solo':'alone','thanks')
   const memory=pick(story(winner,true))
   if(!memory&&person(winner,8))return say('finish',person(winner,8),'thanks')
   return say('finish',who(winner),memory||pick('win'),'thanks')
  }
  const parts=[pick(Math.random()<.24?'podium':'reveal')]
  if(rows.length===1)return say(...parts,'alone')
  const old=standings(T.history.length-1)
  const changed=T.history.length<2||T.history.slice(-2).some(h=>h.roster?.length!==rows.length)
  const moved=rows.map(r=>({...r,delta:changed?0:old.find(p=>p.id===r.id).rank-r.rank})).sort((a,b)=>b.delta-a.delta)
  const top=moved[0],last=rows.at(-1)
  const open=T.plan.slice(T.idx+1).some(g=>g.id!==5||g.final===2)
  if(top.delta>0){
   let comment=pick(story(top.id,false))
   if(!comment&&top.rank===1&&winners.length===1)comment='newLead'
   if(!comment)comment=top.delta>=2?'climb1':pick('up')
   if(top.delta<2&&comment==='up1')comment='up0'
   parts.push(who(top.id),comment)
  }else if(winners.length>1)parts.push(winners.length===2?'tight':'joint')
  else if(open){
   const memory=pick(story(winner,false))
   if(!memory&&person(winner,7))parts.push(person(winner,7))
   else parts.push(who(winner),memory||pick('lead'))
  }
  if(last.rank>1&&last.id!==top.id&&open){
   if(person(last.id,3))parts.push(person(last.id,3))
   else parts.push(who(last.id),pick('rally'))
  }
  say(...parts)
 }
 return {active:enabled,label:t=>labels[identity(t)],person,text,groups,picker,roster,tableName,pick,introduce,react,board,story,attemptMemory}
})()

