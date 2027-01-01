import * as People from './people.js'
import * as O from './office.js'
import * as Z from './season.js'
import * as C from './career.js'
import {rng} from './rink.js'
const {S,M,P,group,age,active,club,dead,log,max,min,minimum,by}=O
export const movable=t=>active(t).filter(p=>!M().waivers.includes(p.id)&&!M().wire?.includes(p.id)&&!p.emergency&&!O.injured(p))
export function price(t,p,key,retain,table){
 const x=table.get(t),buyer=x.gp>6?x.pct>.54:true
 let v=key?[0,82,37,19,11,6,4,2][+key.split('-')[1]]*(buyer?.8:1.25):0
 if(!p)return v
 const weak=active(t).filter(q=>group(q)===group(p)).sort(by).at(-1)
 const need=Math.max(0,p.ov-(weak?.ov||40))
 const youth=Math.max(0,27-(age(p)||27)),term=p.end-M().year
 return v+Math.max(1,(p.ov-29)**2/24+need*(buyer?1.4:.6)+youth*(buyer?1:3)+(C.ask(p)-p.cap*(1-retain))*Math.min(3,term)/600000-(term===1&&!buyer?10:0))
}
export function trade(d,preview=false){
 const s=S(),m=M(),t=s.me,{u,give,take,outPick,inPick,keep=0,their=0}=d,p=P(give),q=P(take)
 if(!O.deadline())return 'The deadline has passed.'
 if(!u||u===t||(!p&&!outPick)||(!q&&!inPick))return 'Something on each side, please.'
 if(p&&!movable(t).includes(p)||q&&!movable(u).includes(q)||outPick&&C.owner(outPick)!==t||inPick&&C.owner(inPick)!==u)return 'That offer has gone stale.'
 const table=Z.table()
 const a=price(u,p,outPick,keep,table),b=price(u,q,inPick,0,table)+(q?.cap||0)*their/450000
 if(a<b*1.03)return u+' declined. '+(table.get(u).pct<.54?'They’d like a younger player or a better pick.':'They want someone who improves the side now.')
 for(const [team,lost,got,r,h] of [[t,p,q,keep,their],[u,q,p,their,keep]]){
 const charges=dead(team).filter(x=>x[3]==='retained_salary')
 if(r&&(!lost||lost.retained||r>.5||r<0||charges.length>=3||charges.reduce((x,y)=>x+y[1],0)+lost.cap*r>max*.15))return team+' cannot retain that salary.'
 if(got&&charges.some(x=>x[4]===got.name))return 'No buying him straight back.'
 const list=active(team).filter(z=>z!==lost)
 if(got)list.push(got)
 if(!O.legal(list)||club(team).length+Number(!!got)-Number(!!lost)>50)return team+' would be short of a position or out of space.'
 const bill=O.bill(team)-Math.round((lost?.cap||0)*(1-r))+Math.round((got?.cap||0)*(1-h))
 if(bill<min||bill>max)return team+' cannot fit that payroll.'
 }
 if(preview)return ''
 for(const [team,to,lost,r,key] of [[t,u,p,keep,outPick],[u,t,q,their,inPick]]){
 if(key)m.picks[key]=to
 if(!lost)continue
 if(r){const charge=lost.cap-Math.round(lost.cap*(1-r));m.dead.push([team,charge,lost.end,'retained_salary',lost.name]);lost.cap-=charge;lost.retained=true}
 lost.team=to;m.up[team]=m.up[team].filter(i=>i!==lost.id);m.up[to].push(lost.id)
 }
 Z.patch(s.lines,t,[])
 log('Deal with '+u+'. Out: '+[p?.name,outPick].filter(Boolean).join(', ')+'. In: '+[q?.name,inPick].filter(Boolean).join(', ')+'.')
 m.offers=[];return 'Deal agreed.'
}
export function approach(){
 const m=M(),s=S(),t=s.me
 if(!O.deadline()){m.offers=[];return}
 if(s.day%12!==2)return
 const r=rng(s.seed+s.day),list=O.teams().filter(u=>u!==t),table=Z.table()
 m.offers=[]
 for(let j=0;j<80;j++){
 const u=list[Math.floor(r()*list.length)],mine=movable(t),p=mine[Math.floor(r()*mine.length)]
 const q=movable(u).filter(x=>group(x)===group(p)&&Math.abs(x.ov-p.ov)<=6).sort((a,b)=>Math.abs(a.ov-p.ov)-Math.abs(b.ov-p.ov))[0]
 if(!q)continue
 let d={u,give:p.id,take:q.id}
 if(trade(d,true))continue
 if(m.manager){
 if(price(t,q,null,0,table)>price(t,p,null,0,table)*1.09){trade(d);break}
 }else{m.offers.push(d);if(M().people.staff[4]>=30)People.post('Big Sheila','Trade call',u+' have offered '+q.name+' for '+p.name+'. Have a look in GM.');break}
 }}
O.register(approach)
export function compensation(v,n){
 const band=[1575969,2387832,4775666,7163498,9551332,11939166,Infinity].findIndex(x=>v*n/Math.min(5,n)<=x)
 let first=0
 return [[],[3],[2],[1,3],[1,2,3],[1,1,2,3],[1,1,1,1]][band].map(i=>[M().year+1+(i===1?first++:0),i,S().me].join('-'))
}
export function offer(p,v,n,arb=false){
 const t=S().me,m=M(),own=p.team===t,extension=!m.summer
 if(!Number.isInteger(n)||n<1||n>(own?7:6)||!Number.isFinite(v)||v<minimum()||v>max*.2)return 'Check the pay and the term.'
 if(own&&!arb&&People.trust(p.id)<30)return 'He remembers the promise. He won’t sign with you.'
 if(extension){
 if(!own||p.end!==m.year+1||p.ext)return 'He isn’t due a deal.'
 const booked=dead(t).filter(x=>x[2]>m.year+1).reduce((n,x)=>n+x[1],0)+active(t).reduce((x,q)=>x+(q.ext?.[0]??(q.end>m.year+1?q.cap:0)),0)
 if(booked+v>max)return 'That ties up next year’s budget.'
 if(v<C.ask(p))return 'His agent has put the phone down.'
 p.ext=[v,m.year+1+n];log(p.name+' extended to '+p.ext[1]+'.');return 'Extension signed.'
 }
 if(!p.free||club(t).length>=50||p.bought===t)return 'We cannot sign him.'
 if(arb){
 if(!own||p.exp!=='RFA'||(m.arbs||0)>=2)return 'No hearing available.'
 n=1;v=Math.max(minimum(),Math.round((C.ask(p)*.8+p.cap*.2)/50000)*50000)
 }else if(v<C.ask(p))return 'Below his asking price.'
 if(C.commitment(t)+v>max)return 'We can’t afford him.'
 if(!own&&p.exp==='RFA'){
 const u=p.team,keys=compensation(v,n)
 if(keys.some(k=>C.owner(k)!==t))return 'You don’t own the compensation picks.'
 if(v<=C.ask(p)*1.12&&C.commitment(u)+v<=max&&club(u).length<50){
 C.sign(p,u,v,n);log(u+' matched for '+p.name+'.');return u+' matched.'}
 for(const k of keys)m.picks[k]=u
 }
 if(arb)m.arbs=(m.arbs||0)+1
 C.sign(p,t,v,n);log(p.name+(arb?' awarded $':' signed for $')+v.toLocaleString('en-US')+' a year to '+p.end+'.')
 return arb?'Award binding.':'Signed.'
}
export function buy(p){
 const n=p.end-M().year,fee=Math.round(p.cap*((age(p)||27)<26?1:2)/6)
 if(!p.free&&p.team===S().me&&M().summer==='Market'&&n>0&&!p.prospect){
 M().dead.push([p.team,fee,M().year+2*n,'buyout',p.name]);p.bought=p.team;p.team='';p.free=true;p.exp='UFA';log(p.name+' bought out.');return 'Contract bought out.'}
}
