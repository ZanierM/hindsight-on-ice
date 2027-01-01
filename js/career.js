import * as People from './people.js'
import * as Z from './season.js'
import {M,S,all,club,group,active,by,cost,age,minimum,max,min,teams,P,dead,log,recruit,add,balance,legal} from './office.js'
import {rng,clamp,TAC} from './rink.js'
import {L} from './league.js'
export const owner=k=>M().picks[k]||k.split('-')[2]
export function picks(t){
 const a=[]
 for(let y=M().year+1;y<=M().year+4;y++)for(let i=1;i<=7;i++)for(const u of teams()){
 const k=[y,i,u].join('-');if(owner(k)===t)a.push(k)}
 return a
}
export function summer(){
 const s=S(),m=M(),r=rng(s.seed+876)
 if(!s.over||m.summer)return
 People.review();People.changeJob()
 const order=[...Z.table().values()].sort(Z.above).reverse().map(x=>x.t)
 const round=t=>s.cup.s.filter(l=>l.some(x=>x.a===t||x.b===t)).length+(t===s.over?1:0)
 order.sort((a,b)=>round(a)-round(b))
 const first=order.slice(),odds=[185,135,115,95,85,75,65,60,50,35,30,25,20,15,5,5]
 for(let i=0;i<2;i++){
 let n=r()*odds.reduce((u,v)=>u+v),j=odds.findIndex(v=>(n-=v)<0)
 odds[j]=0
 first.splice(Math.max(i,j-10),0,...first.splice(first.indexOf(order[j]),1))}
 m.queue=Array.from({length:7},(_,i)=>(i?order:first).map(t=>[m.year+1,i+1,t].join('-'))).flat()
 m.pool=Array.from({length:245},(_,j)=>{
 const k=r()<.1?'G':r()<.35?'D':'F',v=Math.round(25+28*Math.exp(-j/39)+10*r()),p=recruit(k,r,v,true)
 p.ceiling=Math.round(clamp(v+7+21*r(),35,92));p.scout=Math.round(p.ceiling+(r()-.5)*((m.people.staff[2]||0)>=30?12:22));p.grade=Math.round(p.ov+(r()-.5)*10)
 return p}).sort((a,b)=>b.grade+b.scout-a.grade-a.scout)
 const points=Object.entries(s.st).sort(([,a],[,b])=>b[1]+b[2]-a[1]-a[2])[0]
 const goals=Object.entries(s.st).sort(([,a],[,b])=>b[1]-a[1])[0]
 m.history.unshift({year:m.year,cup:s.over,table:s.fin,top:P(points[0]).name,pts:points[1][1]+points[1][2],goals:goals[1][1],scorer:P(goals[0]).name,draft:[],retired:[]})
 m.summer='Draft';m.tab='Draft';m.offers=[]
 draft()
}
export function draft(id,auto=false){
 const m=M(),s=S()
 while(m.queue.length){
 const key=m.queue[0],t=owner(key)
 if(t===s.me&&!auto&&!m.manager&&!id)return
 const i=t===s.me&&id?m.pool.findIndex(p=>p.id===id):0
 if(i<0)return
 const p=m.pool.splice(i,1)[0];m.queue.shift()
 m.history[0].draft.push([t,p.name,key,p.pos])
 p.cap=minimum()+50000;p.end=m.year+4;p.rights=true;p.prospect=true;add(p,t)
 if(t===s.me)id=null
 }
 delete m.pool
 m.arbs=0;m.summer='Market';m.tab='Contracts';m.year++
 const r=rng(s.seed+2983)
 s.inj={}
 for(const p of all()){
 delete p.down;delete p.hurt;delete p.bought
 if(p.rights){delete p.rights;if(club(p.team).length>50){p.free=true;p.team='';p.exp='UFA'}continue}
 const a=age(p)||28,games=s.st[p.id]?.[0]||s.go[p.id]?.[0]||0
 p.service=(p.service||0)+Number(games>=(p.pos==='G'?30:40))
 p.gp=(p.gp||0)+games
 if(a>=43||a>=34&&r()<(a-33)*.08+(p.ov<43?.2:0)||p.emergency){
 if(!p.emergency)m.history[0].retired.push(p.name)
 p.retired=true;continue}
 const d=Math.round((r()-.5)*5+(a<26?Math.min(3,Math.max(0,((p.ceiling||58)-p.ov)/5))+(games>35?.6:0):a>=31?-(a-29)*.53:0))
 p.change=clamp(p.ov+d,15,97)-p.ov
 for(const k of ['ov','fin','gen','ply','dfn','phy','blk','fo','sv'])p[k]=clamp(p[k]+p.change,1,99)
 if(p.end<=m.year){delete p.retained;
 if(p.ext){[p.cap,p.end]=p.ext;delete p.ext;delete p.estimate;p.exp=p.end-m.year+a>=27?'UFA':'RFA'}
 else {p.free=true;if(p.exp==='UFA'||a>=27||p.service>=7){p.exp='UFA';p.former=p.team;p.team=''}else p.exp='RFA'}
 }}
 m.players=all().filter(p=>!p.retired)
 m.dead=m.dead.filter(x=>x[2]>m.year)
 m.up=Object.fromEntries(teams().map(t=>[t,[]]))
}
export const ask=p=>Math.max(minimum(),Math.round((1+Math.max(0,p.ov-36)**1.45*.044)*(p.exp==='RFA'?.88:1)*20)*50000)
export const commitment=t=>cost(t,club(t).sort(by).slice(0,23))
export function sign(p,t,v,n){
 p.team=t;p.cap=v;p.end=M().year+n;p.exp=(age(p)||27)+n>=27||p.service+n>=7?'UFA':'RFA'
 delete p.estimate;delete p.free;delete p.former
}
export function finishSummer(){
 const m=M(),s=S(),r=rng(s.seed+871)
 if(m.summer!=='Market')return
 // Tend qualifying offers before the open market
 for(const p of all().filter(p=>p.free&&p.team).sort(by)){
 const t=p.team
 if(club(t).length<45&&commitment(t)+ask(p)<=98500000)sign(p,t,ask(p),2)
 else{p.team='';p.exp='UFA'}}
 for(const t of teams()){
 const a=club(t)
 // Give priority to signed veterans. Late picks without room enter the open market.
 for(const p of a.filter(p=>p.prospect).sort(by).reverse()){
 if(club(t).length>40){p.free=true;p.team='';p.exp='UFA'}
 delete p.prospect
 }}
 const free=all().filter(p=>p.free).sort(by)
 const order=teams().sort((a,b)=>commitment(a)-commitment(b))
 for(const t of order){
 const own=club(t)
 const need=k=>own.filter(p=>group(p)===k).length
 for(const [k,n] of [['G',4],['D',10],['F',17]]){
 while(need(k)<n&&own.length<50){
 const room=97000000-commitment(t),p=free.find(p=>p.free&&group(p)===k&&ask(p)<=room&&p.bought!==t)
 if(p){sign(p,t,ask(p),1+Math.floor(r()*3));own.push(p)}
 else{const q=recruit(k,r,32+Math.floor(r()*8));add(q,t);own.push(q)}
 }}
 balance(t,true)
 // Bid for the best remaining upgrades; a club below the floor can pay a premium.
 for(let j=0;j<10&&cost(t)<91500000&&club(t).length<50;j++){
 const a=active(t),room=max-cost(t)
 const replace=k=>a.filter(q=>group(q)===k).sort(by).at(-1)
 let p=free.find(q=>q.free&&q.bought!==t&&q.ov>replace(group(q)).ov&&ask(q)<=room+replace(group(q)).cap)
 if(!p&&cost(t)>=min)break
 if(!p){p=recruit('F',r,42);add(p,t)}
 let old=replace(group(p)),v=Math.min(20000000,Math.max(ask(p),Math.min(9500000,min-cost(t)+old.cap+500000)))
 sign(p,t,v,1);m.up[t][a.indexOf(old)]=p.id
 }
 if(cost(t)<min||cost(t)>max||!legal(active(t))||club(t).length>50)throw Error(t+' payroll '+cost(t))
 }
 m.players=all().filter(p=>!p.free)
 delete m.negotiate;delete m.sheet;m.summer=null;m.tab='Squad';delete m.swap;delete m.claim;m.wire=[];m.waivers=[];m.offers=[]
 const fresh={v:1,cid:s.cid,me:s.me,gm:m,seed:(s.seed+72437)|0,from:'open',day:0,res:s.res.map(()=>0),st:{},go:{},tm:{},ps:{},pg:{},inj:{},tired:{},wear:{},tog:{},tac:s.tac,auto:{g:1,sp:1},mine:{},news:[],cup:null,over:0}
 Z.G.s=fresh;L.p=new Map(all().map(p=>[p.id,p]));Z.calendar(m.year-2026)
 fresh.lines=Z.best(s.me);People.init()
 return 'Opening night'
}
