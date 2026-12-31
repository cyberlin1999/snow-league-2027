// A cue replaces a generic comment in the same slot. Never queue a remark
// to play on the next card, after the end of a turn or on a restored result.
window.moments=(()=>{
 const heard=new WeakMap()
 function pick(owner,options){
  if(!host.enabled||!host.frequency||!window.teddy?.active())return null
  const seen=heard.get(owner)||new Set()
  for(const candidate of options){
   if(!candidate)continue
   const key='v12_moment'+candidate
   if(!VOICES[3]?.[key]||seen.has(key))continue
   seen.add(key);heard.set(owner,seen)
   return key
  }
  return null
 }
 function live(event){
  if(event==='gallery'&&R.id===4){
   // Third consecutive correct card, or the fourth if the previous cue
   // was busy. A skip resets the chain. Only one celebration per turn.
   if(R.drawSeries===3||R.drawSeries===4)return pick(R.g,[R.drawSeries===3?'Three':'Four'])
  }
  if(event==='drift'&&R.id===1&&game.misses>=2)return pick(R.g,['Drift'])
  if((event==='near'||event==='miss')&&R.id===0&&R.missChain>=2)return pick(R.g,['Aim'])
  return null
 }
 function verdict(p,group,previous){
  // These four categories are only possible when the entire audience
  // answered. Partial turnout, a single voter and practice are distinct.
  const wrong=group==='pollShock'||group==='pollHigh'
  const right=group==='pollFaith'||group==='pollLow'
  const met=p.total>=p.target
  const n=previous.length+1
  const record=met&&n>1&&p.total>Math.max(...previous)
  const half=met&&T.voting.mode==='half'&&n>=4&&n%2===0&&
    previous.filter(value=>value>=p.total).length<n/2
  return pick(current(),[
   wrong&&'Upset',right&&'All',
   record&&p.total===Math.max(...previous)+1&&'Edge',
   record&&'Record',half&&'Half',p.total===p.target&&'Exact'
  ])
 }
 return {live,verdict}
})()
