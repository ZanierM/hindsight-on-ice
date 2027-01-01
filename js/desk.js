import {L} from './league.js'
import {crest} from './crests.js'
import * as Z from './season.js'
import * as O from './office.js'
import * as H from './people.js'
import {esc} from './match.js'
const {S,M,P}=O
const b=(action,label)=>`<button data-desk="${action}">${esc(label)}</button>`
const when=d=>Z.said(d,{day:'numeric',month:'short'})
const tabs=['Desk','Letters','Room','Paper','Nish','Board','Rivals']
const sign=n=>n>0?'+'+n:String(n)
const unread=()=>H.book().mail.filter(x=>!x.read).length
export function strip(){
 const d=H.book(),s=S(),head=d.mail.find(m=>!m.read)
 return `<div class="deskstrip"><button data-desk="tab:Desk">Desk · ${unread()} unread</button>${s.over?b('tab:Board',d.fired?'Board · contract ended':'Board · job offers'):head?b('open:'+head.id,head.from+' · '+head.title):b('tab:Nish','Nish’s laptop')}</div>`
}
export function handle(v){
 const [k,id]=v.split(':'),d=H.book()
 if(k==='tab'){d.tab=id;delete d.letter}
 else H.answer(k,+id)
}
function letters(){
 const d=H.book(),m=d.mail.find(x=>x.id===d.letter)
 return m?`<article class="note"><small>${when(m.day)} · ${esc(S().me)}</small><h2>${esc(m.title)}</h2><p>${esc(m.text)}</p><em>${esc(m.from)}</em>${b('pin:'+m.id,m.pin?'Unpin':'Pin this letter')}${b('tab:Letters','Back to the tray')}</article>`:
 `<article><h2>Sheila’s in-tray</h2>${d.mail.slice().sort((a,b)=>!!b.pin-!!a.pin).map(q=>`<button class="envelope" data-desk="open:${q.id}"><small>${when(q.day)} · ${esc(q.from)}</small><strong>${q.pin?'★ ':q.read?'':'● '}${esc(q.title)}</strong></button>`).join('')}</article>`
}
function room(){
 const s=S(),d=H.book(),r=H.people(),q=H.requests()[0]
 const notices=d.promises.map(x=>`<p><b>${esc(x.name)}</b> · ${x.result||x.played+' of 2 starts in the top two units, '+x.left+' games left'}</p>`).join('')
 return `<article><h2>The dressing room</h2>${notices}
 ${q&&!s.over&&!d.promises.some(x=>!x.result)?`<blockquote>“Any chance of a run on one of the first two ${q.pos==='D'?'pairs':'lines'}?”<br>— ${esc(q.name)}</blockquote>
 <p>Starting units count. Injury pauses the clock. A trade ends the promise.</p>${b('promise:'+q.id,'Promise two of the next four')}${b('no:'+q.id,'Tell him to wait')}`:''}
 <p>Keeping your word helps the whole room. Lose a player’s trust and he may refuse an extension.</p>
 ${O.club(s.me).sort((a,b)=>H.trust(a.id)-H.trust(b.id)||O.by(a,b)).map(p=>`<details><summary>${esc(p.name)} · ${H.trust(p.id)<35?'Disillusioned':H.trust(p.id)<50?'Wary':H.trust(p.id)>60?'Backs you':'Settled'}</summary>${(r.why[p.id]||[]).map(x=>`<p>${x.year}–${x.year+1} · ${esc(x.why)}</p>`).join('')||'Nothing raised.'}<button data-p="${p.id}">Player card</button></details>`).join('')}</article>`
}
function paper(){
 const s=S(),d=H.book(),x=d.paper[0]
 if(!x)return '<article>The presses start after your first game.</article>'
 const i=O.teams().indexOf(x.u),r=H.rival(x.u)
 return `<article class="print"><h2>The Evening Ice</h2><small>${Z.said(x.day)} · Sports final</small><h3>${x.headline}</h3>
 <strong>${s.me} ${x.a}–${x.b} ${x.u} · ${x.end}</strong>
 <p>${x.scorer?esc(x.scorer)+' got the last goal for '+s.me+'.':'No goal credited to a '+s.me+' skater.'} Shots finished ${x.shots.join('–')}. ${x.cup?'The series file is in League.':s.me+' took '+x.actual+' point'+(x.actual===1?'':'s')+'.'}</p>
 ${r.last===r.games?`<blockquote>“${esc(r.quote)}”</blockquote>`:`<p>One question before the coach leaves. What did you make of ${H.coach(x.u)}?</p>${b('praise:'+i,'Give their bench credit')}${b('jab:'+i,'Have a dig about the appeals')}`}
 <h4>Earlier editions</h4>${d.paper.slice(1).map(z=>`<p>${when(z.day)} · ${s.me} ${z.a}–${z.b} ${z.u} · ${z.headline}</p>`).join('')||'First edition.'}</article>`
}
function nish(){
 const d=H.book(),last=d.runs.at(-1),reg=d.runs.filter(x=>!x.cup),sum=k=>reg.reduce((n,x)=>n+x[k],0)
 if(!last)return '<article><h2>Nish’s laptop</h2>Play a game first. Old saves start recording from the next face-off.</article>'
 const alt=H.alternateTable(),rank=m=>[...m.values()].sort(Z.above).findIndex(x=>x.t===S().me)+1
 return `<article class="laptop"><h2>With Pat on the bench</h2><p>${when(last.day)} · ${last.u} · ${last.cup?'Playoffs':'Regular season'}</p>
 <div class="twos"><div>Actual<strong>${last.a}–${last.b}</strong>${last.end}</div><div>Replay<strong>${last.c}–${last.e}</strong>${last.altEnd}</div></div>
 ${b('film','Watch the replay')}<h3>Regular season · ${reg.length} games recorded</h3>
 <p>${sum('actual')} points against Pat’s ${sum('other')} (${sign(sum('actual')-sum('other'))}).</p>
 <p>League position with all other fixtures unchanged · ${rank(Z.table())} actual, ${rank(alt)} under Pat. Any results before recording began stay as played.</p>
 <p>Each replay starts with the same available players, opposition and random seed. Pat chooses the lines, starter and tactics. Your trades stand. One run per game, with no carry-over into tomorrow. Playoffs are listed separately from the points tally.</p>
 <details><summary>Every comparison</summary>${d.runs.slice().reverse().map((x,i)=>`<p>${when(x.day)} · ${x.u} ${x.cup?'Cup':''} · ${x.a}–${x.b} / ${x.c}–${x.e} ${x.manual?'':'· staff'} ${b('film:'+(d.runs.length-1-i),'Watch')}</p>`).join('')}</details></article>`
}
function board(){
 const d=H.book(),s=S(),r=H.people(),x=Z.table().get(s.me)
 return `<article><h2>${H.owner(s.me)} · ${s.me}</h2><p>${H.brief(s.me)}. ${x.p} points from ${x.gp} games.</p>
 <p>Two missed targets running or a missed target below 65 points costs you the job. ${r.strikes} consecutive misses.</p>
 ${s.over?`<h3>${d.fired?'Your contract has ended':'Next season'}</h3><p>${d.fired?'The first offer is pencilled in. ':''}You’ll take ${d.choice||s.me} into the draft. Opening the draft confirms your choice.</p>${(d.jobs||[]).map(t=>b('job:'+O.teams().indexOf(t),t+' · '+H.brief(t))).join('')}${d.fired?'':b('stay','Stay here')}<button data-go="office">Go to GM</button>`:''}
 <h3>Career</h3>${r.career.map(q=>`<p>${q.year}–${q.year+1} · ${q.club} · ${q.points} pts · ${q.fired?'Dismissed':q.cup?'Cup winners':q.ok?'Target met':'Missed target'}</p>`).join('')||'First review after the Cup.'}</article>`
}
function rivals(){
 const entries=Object.entries(H.people().rivals).sort((a,b)=>b[1].games-a[1].games)
 return `<article><h2>Behind the other bench</h2>${entries.map(([t,v])=>`<details><summary>${t} · ${H.coach(t)} · ${H.word(v.respect)}</summary><p>Won ${v.wins} of ${v.games} against them. ${H.read(t).note} ${v.respect< -45?'They’re finishing every check.':''}</p>${v.quote?`<p>Your last comment · “${esc(v.quote)}”</p>`:''}</details>`).join('')||'Nobody has seen you coach yet.'}</article>`
}
function gameCard(){
 const s=S(),g=Z.next(),t=s.me,tab=Z.table()
 const team=id=>{
  const x=tab.get(id)
  return `<div class="ticketTeam">${crest(id)}<strong>${esc(L.t.get(id).name)}</strong><small>${x.w}–${x.l}–${x.o}</small></div>`
 }
 if(!g)return `<article class="fixture"><h2>${s.over?s.over+' lift the Cup':Z.alive(t)?'Between rounds':'Out of the playoffs'}</h2>
 ${s.over?b('tab:Board','Read the board’s verdict')+'<button data-go="office">Summer business</button>':'<button data-on>Continue the playoffs</button>'}<button data-notes>Season summary</button></article>`
 const ready=g.d===s.day
 return `<article class="fixture"><div class="ticketDate">${s.cup?Z.ROUND[s.cup.r]+' · Game '+(g.x.g.length+1):'Regular season'} · ${Z.said(g.d)}</div>
 <div class="ticketTeams">${team(g.a)}<span>AT</span>${team(g.h)}</div>
 <div class="ticketAct">${ready?`<button class="faceoff" ${M().coach?'data-sim':'data-play-it'}>${M().coach?'Let Pat coach':'Drop the puck'}</button>${M().coach?'':'<button data-sim>Let Pat coach</button>'}`:'<button data-on>Next game</button>'}<button data-notes>Match notes</button></div></article>`
}
function desk(){
 const s=S(),d=H.book(),tips=H.advice(),last=d.paper[0]
 return `${last?`<button class="lastEdition" data-desk="tab:Paper">Last game &nbsp; <b>${s.me} ${last.a}–${last.b} ${last.u}</b> · ${last.end} &nbsp; Read the paper →</button>`:''}${gameCard()}${!s.cup?'<div class="skipLine"><button data-jump="7">Jump a week</button><button data-jump="30">Jump a month</button><button data-jump="999">To the playoffs</button></div>':''}<div class="papers"><article class="note"><small>${Z.said(s.day)}</small><h2>Pat’s list</h2><ul>${[...H.patList(),...d.promises.filter(p=>!p.result).map(p=>p.name+' · '+(2-p.played)+' more in the top two units.')].map(x=>`<li>${esc(x)}</li>`).join('')}</ul><em>Pat</em><button data-lines>Check the lines</button></article>
 <div><article class="print"><h2>The Evening Ice</h2><h3>${last?last.headline:'Opening edition'}</h3>${last?b('tab:Paper',s.me+' '+last.a+'–'+last.b+' '+last.u):esc(H.brief(s.me))}</article>
 <article><h2>Sheila’s tray · ${unread()}</h2>${d.mail.slice(0,3).map(m=>b('open:'+m.id,m.title)).join('')}</article></div></div>
 <article><h2>Down the corridor</h2><p>One conversation per day. Replies go to your tray.</p>${H.staff.map((name,i)=>b('staff:'+i,name+' · '+['bench','analysis','scouting','treatment','contracts'][i]+' · '+H.staffWord(i))).join('')}${d.chat===s.day?'<p>Reply waiting in Letters.</p>':''}</article><div class="filing"><button data-home>Other careers &amp; saved copies</button></div>`
}
export function view(){
 const tab=H.book().tab
 return `<header>${crest(S().me)}<small>${esc(L.t.get(S().me).name)} / ${M().year}–${M().year+1}</small><h1>${tab==='Desk'?'The office':tab}</h1></header><div class="tabs4">${tabs.map(k=>`<button aria-pressed="${tab===k}" data-desk="tab:${k}">${k}${k==='Letters'?' · '+unread():''}</button>`).join('')}</div>${({Desk:desk,Letters:letters,Room:room,Paper:paper,Nish:nish,Board:board,Rivals:rivals})[tab]()}`
}
