// Adapted from Hindsight room, threads, owners, rivals, paper and hind.
// Career memories travel with the coach. Match comparisons stay with the season.
import * as Z from './season.js'
import * as O from './office.js'
import {clamp,finish,newGame} from './rink.js'
const {S,M,P,active,by,teams}=O
export const staff=['Pat Dunmore','Nish','Old Frank','Anneke','Big Sheila']
export const people=()=>M().people
export const book=()=>S().desk
const names=['Iris','Trevor','Caroline','Alan','Rosa','Gordon','Florence','Edgar']
const surnames=['Parslow','Winch','Baird','Vale','Beck','Fielding','Gale','Lake']
const ix=t=>teams().indexOf(t)
export const owner=t=>names[ix(t)%8]+' '+surnames[Math.floor(ix(t)/8)]
export const coach=t=>['Stan','Dave','Pete','Owen','Victor','Harry','Del','Mick'][ix(t)%8]+' '+['Mercer','Lund','Pike','Kerr'][Math.floor(ix(t)/8)]
export const brief=t=>['Make the playoffs','Win a round','Finish on 90 points'][ix(t)%3]
export function init(){
 if(!S()?.gm)return
 const s=S(),t=s.me
 M().people||={trust:{},why:{},rivals:{},career:[],staff:{},strikes:0}
 if(s.desk)return
 s.desk={tab:'Desk',mail:[],promises:[],asked:[],runs:[],paper:[],serial:0}
 post(owner(t),brief(t),'That’s the agreement for this season. Sheila has a copy. I mention this because the last chap said he’d lost his.')
 post(staff[4],'Your keys','The brass one opens the office. The little one opens the drawer with the spare brass one. I did raise this.')
 if(s.over)review()
}
export function post(from,title,text){
 const d=book()
 d.mail.unshift({id:++d.serial,from,title,text,day:S().day})
 if(d.mail.length>60){const i=d.mail.findLastIndex(x=>!x.pin);d.mail.splice(i>0?i:60,1)}
}
export const trust=i=>people()?.trust[i]??50
export function bump(i,delta,why){
 const r=people(),l=r.why[i]||=[]
 r.trust[i]=clamp(trust(i)+delta,3,97)
 if(l[0]?.why===why)l.shift()
 l.unshift({why,delta,year:M().year,day:S().day});l.length=Math.min(5,l.length)
}
const levels=[[-45,'A feud'],[-15,'Needle'],[15,'Polite'],[45,'Respect'],[999,'A friend']]
export const word=n=>levels.find(x=>n<x[0])[1]
export function rival(t){
 return people().rivals[t]||{games:0,wins:0,respect:0,reads:{}}
}
const replies={
 fore:['You sit back. They’ll carry it in.',{pace:2} , 'You send three. They’ll dump it behind you.',{pace:0}],
 pinch:['Your defence stays home. They’ll push up.',{pinch:2},'Your defenders join the rush. They’ll leave a man high.',{fore:0}],
 pace:['You dump it in. They’ll chase the first pass.',{fore:2},'You skate it in. They’ll wait at the line.',{fore:0}],
 ride:['You roll four. They’ll lean on their first.',{ride:2},'You lean on your first. They’ll match it with theirs.',{match:0}]
}
export function read(t){
 const v=rival(t),entry=Object.entries(v.reads).filter(([k,n])=>replies[k]&&Math.abs(n)>=2).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]))[0]
 const offset=entry?.[1]>0?2:0,answer=replies[entry?.[0]]
 return {note:answer?.[offset]||'No reliable read yet.',tac:{...answer?.[offset+1],...(v.respect< -45?{body:2}:{})}}
}
export function requests(){
 const d=book(),s=S()
 return active(s.me).filter(p=>!d.asked.includes(p.id)&&!O.injured(p)&&!p.emergency&&p.pos!=='G'&&!s.lines.f.slice(0,2).flat().concat(s.lines.d.slice(0,2).flat()).includes(p.id)).sort(by)
}
export function answer(k,id){
 const s=S(),d=book(),p=P(id)
 if(k==='open'){const m=d.mail.find(x=>x.id===id);if(m){m.read=true;d.letter=id;d.tab='Letters'}}
 if(k==='pin'){const m=d.mail.find(x=>x.id===id);if(m)m.pin=!m.pin}
 if(k==='promise'||k==='no'){
 if(!requests().includes(p))return 'He’s already had his answer.'
 d.asked.push(id)
 if(k==='no'){bump(id,-4,'Told to wait');post(p.name,'Understood','I’d rather have had the minutes. Still, at least I can tell my wife which answer I got.')}
 else{d.promises.push({id,name:p.name,left:4,played:0});post(p.name,'In writing','Two nights in the top two units in the next four games I’m fit for. I’ve put it on the fridge.')}
 }
 if(k==='praise'||k==='jab'){
 const t=teams()[id],v=people().rivals[t]
 if(!v||v.last===v.games)return
 v.last=v.games;v.respect+=k==='jab'?-28:14
 v.quote=k==='jab'?'They spent more time appealing for penalties than killing them.':'Credit to their bench. They made us work.'
 post(coach(t),'Saw the papers',k==='jab'?'I’ve pinned your remarks up in our room. Saves me doing a speech.':'Decent of you. I shall deny saying so.')
 }
 if(k==='staff'){
 if(d.chat===s.day)return 'They’ve heard from you today.'
 d.chat=s.day
 const r=people().staff
 r[id]=(r[id]||0)+10
 const note=advice()[id]
 const extra=[patList().at(-1),'Every line change in the replay belongs to Pat.', 'I’ll take another look at the draft board before June.', 'I’ll leave the recovery dates in your tray.', 'I’ll keep the offers together.'][id]
 post(staff[id],r[id]===30?'Between us':'A quiet word',note+(r[id]>=30?' '+extra:''))
 }
 if(k==='job'&&d.jobs?.includes(teams()[id])){d.choice=teams()[id];d.tab='Board'}
 if(k==='stay'&&!d.fired)delete d.choice
}
export function advice(){
 const s=S(),next=Z.next(),t=next&&(next.a===s.me?next.h:next.a),a=active(s.me),tired=a.slice().sort((p,q)=>Z.legs(q.id)-Z.legs(p.id))[0]
 const prospect=O.club(s.me).filter(p=>!a.includes(p)&&!O.injured(p)).sort(by)[0]
 const due=O.club(s.me).filter(p=>!p.ext&&p.end===M().year+1).sort(by)[0]
 return [t?coach(t)+' of '+t+'. '+read(t).note:'No fixture on the board.',book().runs.length?'I’ve put the comparison on the laptop. Same ice, same opposition. Pat’s lines.':'Give me one game. I’m good, but I do need one.',
 prospect?prospect.name+' is fit on the farm. '+prospect.pos+', rated '+prospect.ov+'.':'Nobody fit on the farm.',
 tired&&Z.legs(tired.id)>.5?tired.name+' looks heavy. '+Z.feel(tired.id)+'.':'No tired legs worth worrying about.',
 due?due.name+' is out of contract in June. The agent has found my direct number.':'No extensions outstanding. I’ve checked twice.']
}
function settle(x,kept){
 x.result=kept?'Kept':'Broken'
 bump(x.id,kept?17:-29,kept?'Given the promised role':'Promised ice time never came')
 for(const p of active(S().me))if(p.id!==x.id)bump(p.id,kept?2:-4,'Word given to '+x.name)
 post(x.name,kept?'As agreed':'About that fridge',kept?'You said two. I got two. That’ll do me.':'The note’s still there. I’ve taken your number off it.')
}
function promises(lineup){
 for(const x of book().promises.filter(x=>!x.result)){
 const p=P(x.id)
 if(!p||p.team!==S().me){settle(x,false);continue}
 if(O.injured(p))continue
 x.left--
 if(lineup.includes(p.id))x.played++
 if(x.played>=2||!x.left)settle(x,x.played>=2)
 }
}
export function replay(f){
 const sides=f.sides.map(side=>{
 const byId=new Map(),get=p=>{if(!byId.has(p.id))byId.set(p.id,{...p});return byId.get(p.id)}
 const a={id:side.id,tac:{...side.tac},g:get(side.g),b:get(side.b)}
 for(const k of ['f','d','pp','pk'])a[k]=side[k].map(l=>l.map(get))
 return a})
 return newGame(...sides,f.seed,{cup:f.cup})
}
export function prepare(g,A,seed){
 const s=S(),me=g.h===s.me?0:1,u=A[1-me].id
 Object.assign(A[1-me].tac,read(u).tac)
 const alt=Z.side(s.me,s.day,true)
 const sides=A.map((side,i)=>{
 const {at,...raw}=i===me?alt:side
 return structuredClone(raw)})
 const top=[...A[me].f.slice(0,2),...A[me].d.slice(0,2)].flat().map(p=>p.id)
 return {index:g.i,seed,me,cup:!!s.cup,sides,top,tac:{...A[me].tac},manual:!M().coach}
}
export const pts=(a,b,end)=>a>b?2:end==='REG'?0:1
export function after(game){
 const f=game.comparison
 if(!f)return
 const s=S(),d=book(),me=f.me,o=1-me,u=f.sides[o].id,alt=finish(replay(f))
 const a=game.sc[me],b=game.sc[o],c=alt.sc[me],e=alt.sc[o]
 const run={index:f.index,home:me===0,film:pack(f),day:s.day,u,a,b,c,e,cup:f.cup,actual:pts(a,b,game.end),other:pts(c,e,alt.end),manual:f.manual,end:game.end,altEnd:alt.end}
 d.runs.push(run)
 const r=people().rivals[u]=rival(u);r.games++;r.wins+=Number(a>b)
 for(const k of Object.keys(replies))r.reads[k]=clamp((r.reads[k]||0)+f.tac[k]-1,-5,5)
 r.respect+=Math.abs(a-b)>=4?-6:1
 promises(f.top)
 const scorer=game.ev.filter(v=>v.k==='goal'&&v.s===me).at(-1)?.p
 const line=a>b?(b===0?'The door stays shut':game.end==='OT'?'Extra work pays off':a-b===1?'Just enough':'Two points in the bag'):(a===0?'Nothing doing':game.end!=='REG'?'A long evening ends badly':'Back to the drawing board')
 d.paper.unshift({...run,headline:f.cup&&line==='Two points in the bag'?'One nearer the Cup':line,shots:[game.sog[me],game.sog[o]],scorer:scorer?.name})
 d.paper.length=Math.min(12,d.paper.length)
 const close=people().staff
 if(close[3]>=30){
 const injured=game.ev.filter(x=>x.k==='hurt'&&x.s===me)
 if(injured.length)post(staff[3],'Treatment room',injured.map(x=>x.p.name+' came off. See injured reserve for the estimate.').join(' '))
 }
 if(close[1]>=30&&run.actual!==run.other&&!f.cup)post(staff[1],'One for the tape','We took '+run.actual+' points against '+u+'. Pat got '+run.other+'. I’d watch that one again.')
 if(d.runs.length===1)post(staff[1],'The other result','I’ve played it again with Pat in charge. You may prefer to leave the lid shut.')
 if(d.runs.length%7===0)post(staff[0],'My list',advice().slice(2,5).join(' '))
 if(r.games===2&&Object.keys(read(u).tac).length)post(staff[0],'They’ve seen enough',coach(u)+' has watched both games. '+read(u).note)
}
export function review(){
 const s=S(),d=book(),t=s.me,r=people()
 if(!s.over||d.reviewed)return
 d.reviewed=true
 const table=[...Z.table().values()].sort(Z.above),x=table.find(x=>x.t===t)
 const rounds=s.cup.s.filter(l=>l.some(y=>y.a===t||y.b===t)).length
 const ok=[rounds>=1,rounds>=2,x.p>=90][ix(t)%3]
 for(const p of d.promises)if(!p.result)settle(p,false)
 r.strikes=ok?0:r.strikes+1
 d.fired=x.gp===84&&!ok&&(r.strikes>=2||x.p<65)
 d.jobs=table.slice().reverse().filter(y=>y.t!==t&&(ok||y.p<=x.p+10)).slice(0,ok?3:1).map(y=>y.t)
 if(!d.jobs.length)d.jobs=[table.findLast(y=>y.t!==t).t]
 if(d.fired)d.choice=d.jobs[0]
 r.career.unshift({club:t,year:M().year,points:x.p,cup:s.over===t,ok,fired:d.fired})
 post(owner(t),d.fired?'Please return the keys':ok?'As agreed':'A word before the draft',d.fired?'We’re making a change. Sheila will see you out.':ok?'You did what we asked. The office is yours next winter.':'We missed the target. Another year like that and we’ll need a new nameplate.')
}
export function changeJob(){
 const s=S(),d=book(),r=people()
 if(d.choice&&d.jobs?.includes(d.choice)){
 s.me=d.choice;r.strikes=0;delete M().partner
 s.tac={...s.tac,...Z.style(s.me)}
 }
}

// Save the game-night ratings, not forty copies of every contract and biography.
const ratings=['fin','gen','ply','dfn','phy','fo','sv']
export function pack(f){
 const sides=f.sides.map(side=>{
 const players={},id=p=>{
 if(!players[p.id])players[p.id]=ratings.map(k=>p[k])
 return p.id}
 const a={id:side.id,tac:side.tac,g:id(side.g),b:id(side.b),players}
 for(const k of ['f','d','pp','pk'])a[k]=side[k].map(l=>l.map(id))
 return a})
 return {sides,seed:f.seed,me:f.me,cup:f.cup}
}
export function unpack(f){
 if(!f.sides[0].players)return f
 const sides=f.sides.map(side=>{
 const get=id=>Object.assign({...P(id)},Object.fromEntries(ratings.map((k,i)=>[k,side.players[id][i]])))
 const a={id:side.id,tac:side.tac,g:get(side.g),b:get(side.b)}
 for(const k of ['f','d','pp','pk'])a[k]=side[k].map(l=>l.map(get))
 return a})
 return {...f,sides}
}
export function alternateTable(){
 const res=S().res.slice()
 for(const x of book().runs)if(!x.cup&&x.index!==undefined){
 const scores=x.home?[x.e,x.c]:[x.c,x.e]
 res[x.index]=[...scores,{REG:0,OT:1,SO:2}[x.altEnd]]
 }
 return Z.table(res)
}
export function staffWord(i){
 const n=people().staff[i]||0
 return n>=30?'Confidant':n>=10?'On good terms':'Getting acquainted'
}
export function patList(){
 const s=S(),d=book(),a=advice(),items=[a[0],a[3],a[4]]
 const last=d.runs.slice(-5)
 if(last.length>=3){
 const gf=last.reduce((v,x)=>v+x.a,0),ga=last.reduce((v,x)=>v+x.b,0)
 items.push('Last '+last.length+' games. '+gf+' for, '+ga+' against. '+(gf<ga?'Worth another look at the pairs.':'Leave the screwdriver in the drawer.'))
 }
 const q=O.active(s.me).filter(p=>trust(p.id)<35).sort((x,y)=>trust(x.id)-trust(y.id))[0]
 if(q)items.push(q.name+' isn’t buying what we’re selling. Don’t expect an easy extension.')
 if(M().offers.length)items.push(M().offers[0].u+' have called about a trade.')
 return items
}
