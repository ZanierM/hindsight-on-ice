import {crest} from './crests.js'
import * as O from './office.js'
import * as Z from './season.js'
import {esc} from './match.js'
const {M,S,P,active,club,cost,ir,dead,age,by,exempt}=O
export const money=v=>'$'+(v/1e6).toFixed(3).replace(/0+$/,'').replace(/\.$/,'')+'m'
export const btn=(key,label)=>`<button data-gm="${key}">${label}</button>`
export const row=(p,buttons='',note='')=>`<div class="contract"><div><button data-p="${p.id}">${esc(p.name)}</button><small>${p.pos} · ${age(p)||'–'} yrs · ${p.ov} OVR ${note}</small></div><div>${p.estimate?'≈':''}${money(p.cap)}<small>${p.free?'Expired':p.end} · ${p.exp}</small></div>${buttons}</div>`
export function office(){
 const m=M(),s=S(),t=s.me,a=active(t),i=ir(t),room=O.max-O.bill(t),tab=m.tab||'Squad'
 let h=`<header class="top">${crest(t)}<div><h1>${t} · General manager</h1><p>${m.year}–${m.year+1} · ${s.over?'Summer':Z.said(s.day)}</p></div></header>
 <section><h2>${money(Math.max(0,room))} to spend</h2><meter aria-label="Club payroll" min="0" max="${O.max}" value="${O.bill(t)}"></meter>
 <p>${money(O.bill(t))} payroll · ${money(O.min)} floor · ${money(O.max)} cap</p>
 <p>${a.length}/23 up · ${club(t).length}/50 contracts · ${i.length} injured</p>
 <details><summary>How it adds up</summary><p>Active squad · ${money(a.reduce((n,p)=>n+p.cap,0))}<br>Injured reserve · ${money(i.reduce((n,p)=>n+p.cap,0))}<br>Dead money and retention · ${money(cost(t,[]))}</p><p class="key">Injuries can push the payroll over the limit for emergency cover. New signings and recalls still have to fit.</p></details>
 ${room<0?`<p>Emergency injury relief in use · ${money(-room)}</p>`:''}
 ${s.cup&&!s.over?`<p>Dressed twenty with charges · ${money(cost(t,[...s.lines.f.flat(),...s.lines.d.flat(),...s.lines.g].map(P)))}</p>`:''}
 </section><div class="gmnav">${(m.summer==='Draft'?['Draft','History']:m.summer?['Contracts','Free agents','History','Ledger']:['Squad','Farm','Trades','Contracts','Staff','Ledger','History']).map(k=>`<button aria-pressed="${k===tab}" data-gm="tab:${k}">${k}</button>`).join('')}</div>`
 const list=(title,q,f)=>`<section><h2>${title}</h2>${q.sort(by).map(f).join('')||'Nobody.'}</section>`
 if(m.summer)h=h.slice(0,h.indexOf('<section>'))+(m.summer==='Market'?`<section><h2>${money(C.commitment(t))} committed · ${club(t).length}/50</h2><p>Unsigned restricted players get a staff offer if there’s room. Staff fill gaps and meet the floor. Unrestricted players can leave.</p>${btn('next','Finish business and start the season')}</section>`:'')+h.slice(h.indexOf('<div class="gmnav">'))
 if(s.over&&!m.summer)h+='<section><h2>Next job · '+(s.desk.choice||t)+'</h2><button data-desk="tab:Board">Review job offers</button><p>Starting the summer confirms the job.</p></section>'+btn('summer',m.manager?'Let staff run the summer':'Go to the draft')
 h+=extra(tab)
 if(tab==='Squad')h+=list('With the club',a,p=>row(p,m.waivers.includes(p.id)?'Pending':btn('move:'+p.id,exempt(p)?'Send down':'Waive')))+list('Injured reserve',i,p=>row(p,'',Z.said(s.inj[p.id].d)))
 if(tab==='Farm'){
 const farm=club(t).filter(p=>!a.includes(p)&&!i.includes(p))
 const opt=p=>[p.id,p.pos+' · '+p.name+' · '+money(p.cap)]
 if(farm.length&&!m.waivers.length)h+=`<section><h2>One up, one down</h2>${select('send','Send down',a.map(opt))}${select('bring','Bring up',farm.map(opt))}<p class="key">If the player going down needs waivers, both moves wait until tomorrow. Another club can take him.</p>${btn('swap','Make both moves')}</section>`
 }
 if(tab==='Farm')h+=list('On waivers today',(m.wire||[]).map(P),p=>row(p,m.claim===p.id?'Claim lodged':btn('claim:'+p.id,'Claim'),p.team))+list('Farm team',club(t).filter(p=>!a.includes(p)&&!i.includes(p)),p=>row(p,btn('move:'+p.id,'Recall')))
 if(tab==='Staff')h+=`<section><h2>Who’s doing what?</h2><p>Coaching sets lines, tactics and starts each day. Management selects the squad, considers incoming trades and handles the summer. You can still intervene.</p>${btn('coach',m.coach?'Take back the bench':'Delegate coaching')}${btn('manager',m.manager?'Take back the office':'Delegate management')}</section>`
 if(tab==='Ledger')h+=`<section><h2>Draft picks</h2><p>${C.picks(t).join(' · ')}</p><p class="key">Year, round, original club. Where the original club is missing we infer it from the seller. Conditions are settled in the buyer’s favour. Nine ambiguous moves were left out.</p></section><section><h2>Still on the books</h2>${dead(t).map(x=>`<p>${esc(x[4])} · ${x[3].replaceAll('_',' ')} · ${money(x[1])} to ${x[2]}</p>`).join('')||'Nothing owing.'}<h2>Transactions</h2>${m.log.map(([y,d,msg])=>`<p>${d===null?'Summer '+y:new Date(Date.UTC(y,8,29+d)).toLocaleDateString('en-GB',{timeZone:'UTC'})} · ${esc(msg)}</p>`).join('')}</section>`
 return h+'<p class="key">≈ Minimum assumed where the contract file has no match. Waivers run until tomorrow. Injured players return to the selection pool automatically. Farm salaries are exempt. Staff arrange emergency cover. The payroll range stays fixed after 2026–27.</p>'
}
export function action(key){
 const [k,id]=key.split(':'),m=M()
 if(k==='tab')m.tab=id
 if(k==='swap')return O.move(P(val('send')),P(val('bring'))) || 'Exchange recorded.'
 if(k==='claim')return O.claim(+id)
 if(k==='move')return O.move(P(id))
 if(k==='manager'||k==='coach'){m[k]=!m[k];if(m[k]){if(k==='manager')O.balance(S().me,true);S().lines=Z.best(S().me);if(k==='coach'){S().tac={...S().tac,...Z.style(S().me)};S().auto.g=1}}}
 return deal(k,id)
}

import * as C from './career.js'
import * as D from './deals.js'
const select=(id,title,values)=>`<label>${title}<select id="${id}">${values.map(([k,v])=>`<option value="${k}">${esc(String(v))}</option>`).join('')}</select></label>`
function trades(){
 const m=M(),t=S().me,u=m.partner||O.teams().find(x=>x!==t)
 if(!O.deadline())return '<section>The deadline was 1 March. The fax machine is having a lie down.</section>'
 const side=(x,k)=>`<section><h2>${crest(x)}${x} send</h2>${select(k,'Player',[['','Nobody'],...D.movable(x).sort(by).map(p=>[p.id,`${p.pos} · ${p.name} · ${p.ov} · ${money(p.cap)} to ${p.end}`])])}
 ${select(k+'R','Salary kept',[[0,'None'],[.25,'25%'],[.5,'50%']])}
 ${select(k+'P','Draft pick',[['','None'],...C.picks(x).map(p=>[p,p])])}</section>`
 const f=m.offers[0]
 return `<section><h2>Calls · deadline 1 March</h2>${f?`<p>${f.u} offer ${esc(P(f.take).name)} (${money(P(f.take).cap)}) for ${esc(P(f.give).name)} (${money(P(f.give).cap)}).</p>${btn('accept','Accept')} ${btn('reject','Decline')}`:'Nobody on the line.'}</section>
 ${select('team','Choose a club', [u,...O.teams().filter(x=>x!==u&&x!==t)].map(x=>[x,x]))}${btn('partner','Call club')}
 <p>${u} · ${money(O.max-O.bill(u))} room · ${active(u).length} up</p>
 <div class="gmcols">${side(t,'give')}${side(u,'take')}</div>
 ${btn('trade','Submit trade')}<p class="key">Picks show year, round and original club. Unspecified origins are inferred from the seller. Conditional transfers are treated as final.</p>`
}
function contracts(){
 const s=S(),m=M(),t=s.me,market=m.summer==='Market',free=m.tab==='Free agents'
 const list=free?O.all().filter(p=>p.free&&p.team!==t&&p.bought!==t):O.all().filter(p=>p.team===t)
 const p=P(m.negotiate)
 let h=''
 if(p&&list.includes(p)){
 const fee=Math.round(p.cap*((age(p)||27)<26?1:2)/6)
 h+=`<section><h2>${esc(p.name)}</h2>`+(market&&!p.free?
 `<p>Buyout · ${money(fee)} each year for ${2*(p.end-m.year)} years.</p>${btn('buy:'+p.id,'Confirm buyout')}`:
 `<p>Wants ${money(C.ask(p))} a year. ${free&&p.exp==='RFA'?'Their club can match. You must own the picks.':''}</p><label>Annual pay ($)<input type="number" inputmode="numeric" id="salary" value="${C.ask(p)}"></label>${select('years','Years',Array.from({length:free?6:7},(_,i)=>[i+1,i+1]))}
 ${btn('offer:'+p.id,free&&p.exp==='RFA'?'Review offer sheet':'Offer contract')}
 ${market&&!free&&p.exp==='RFA'?btn('arb:'+p.id,'Binding arbitration · one year'):''}
 ${m.sheet?`<p>${money(m.sheet.v)} for ${m.sheet.n} years. If unmatched we owe ${D.compensation(m.sheet.v,m.sheet.n).join(', ')||'no picks'}.</p>${btn('sheet:'+p.id,'Submit sheet')}`:''}`)+btn('cancel','Leave it')+'</section>'
 }
 return h+`<section><h2>${free?'On the market':'Our contracts'}</h2>${list.sort(by).map(q=>{
 const act=market?q.free?'Talk':q.prospect?'':'Buy out':q.end===m.year+1&&!q.ext?'Extend':''
 return row(q,act?btn('talk:'+q.id,act):'',(q.ext?' · Next '+money(q.ext[0])+' to '+q.ext[1]:'')+(q.free?' · '+(q.team||'Open')+' asks '+money(C.ask(q)):'')+(q.change?' · '+(q.change>0?'+':'')+q.change:''))}).join('')||'No contracts to show.'}</section>`
}
function extra(tab){
 const m=M(),s=S(),t=s.me
 if(tab==='Trades')return trades()
 if(tab==='Contracts'||tab==='Free agents')return contracts()
 if(tab==='Draft')return `<section><h2>Pick ${225-m.queue.length} · round ${m.queue[0].split('-')[1]}</h2><p>${m.queue[0]} · Your scouts’ estimates of ability now and at maturity. They also recommended the office printer.</p>${btn('skipDraft','Let staff finish the draft')}
 ${m.pool.map(p=>`<div class="contract"><div>${esc(p.name)}<small>${p.pos} · 18</small></div><span>${p.grade} → ${p.scout}</span>${btn('draft:'+p.id,'Pick')}</div>`).join('')}</section>`
 if(tab==='History'&&m.history.length){
 const best=key=>m.history.reduce((a,b)=>a[key]>b[key]?a:b),pts=best('pts'),goals=best('goals')
 const records=m.history.flatMap(y=>y.table.map(x=>[x[0],x[4],y.year])).sort((a,b)=>b[1]-a[1]),record=records[0]
 const high=`<section><h2>Since you took over</h2><p>Most points · ${esc(pts.top)}, ${pts.pts} (${pts.year}–${pts.year+1})<br>Most goals · ${esc(goals.scorer)}, ${goals.goals} (${goals.year}–${goals.year+1})</p>${record?'<p>Best regular season · '+record[0]+' with '+record[1]+' points in '+record[2]+'–'+(record[2]+1)+'</p>':''}<p>Your Cups · ${m.people.career.filter(y=>y.cup).length}</p></section>`
 return high+m.history.map(y=>`<section><h2>${y.year}–${y.year+1} · ${y.cup} win the Cup</h2><p>Points · ${esc(y.top)} ${y.pts}<br>Goals · ${esc(y.scorer)} ${y.goals}</p>
 <details><summary>Standings</summary>${y.table.slice().sort((a,b)=>b[4]-a[4]).map(x=>`<div>${x[0]} · ${x.slice(1,4).join('–')} · ${x[4]} pts</div>`).join('')}</details>
 <details><summary>Draft history</summary>${y.draft.map(([u,n,k,pos],i)=>`<div>${i+1}. ${u} · ${esc(n)} · ${pos} (${k})</div>`).join('')}</details>
 <details><summary>Retired</summary>${esc(y.retired.join(', '))}</details></section>`).join('')}
 if(tab==='History')return '<section>First things first. Finish a season.</section>'
 return ''
}
const val=id=>document.getElementById(id).value
function deal(k,id){
 const m=M(),s=S(),p=P(id)
 if(k==='summer'){C.summer();if(m.manager)return C.finishSummer()}
 if(k==='draft')C.draft(+id)
 if(k==='skipDraft')C.draft(null,true)
 if(k==='next')return C.finishSummer()
 if(k==='partner')m.partner=val('team')
 if(k==='trade'&&val('team')!==(m.partner||O.teams().find(x=>x!==s.me)))return 'Call the club first.'
 if(k==='trade')return D.trade({u:m.partner||O.teams().find(x=>x!==s.me),give:+val('give'),take:+val('take'),keep:+val('giveR'),their:+val('takeR'),outPick:val('giveP'),inPick:val('takeP')})
 if(k==='accept')return D.trade(m.offers[0])
 if(k==='reject')m.offers=[]
 if(k==='talk')m.negotiate=+id
 if(k==='cancel'||k==='tab'||k==='talk')delete m.sheet
 if(k==='offer'&&p.free&&p.team&&p.team!==s.me){
 const v=+val('salary'),n=+val('years')
 if(v<O.minimum()||v>O.max*.2)return 'Check the salary.'
 m.sheet={v,n};return
 }
 if(['buy','offer','sheet','arb','cancel','tab'].includes(k)){
 delete m.negotiate
 if(k==='buy')return D.buy(p)
 if(k==='sheet')return D.offer(p,m.sheet.v,m.sheet.n)
 if(k==='arb'||k==='offer')return D.offer(p,+val('salary'),+val('years'),k==='arb')
 }
}
