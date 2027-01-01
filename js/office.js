import * as People from './people.js'
import { L } from './league.js'
import * as Z from './season.js'
import {rng,TAC} from './rink.js'
export const S=()=>Z.G.s, M=()=>S().gm, teams=()=>[...L.t.keys()], P=id=>L.p.get(+id), all=()=>M().players
export const max=104000000,min=76900000, minimum=()=>[850000,900000,950000,1000000][Math.min(3,M().year-2026)]
export const age=p=>p.born?M().year-Number(p.born.slice(0,4))+Number(p.born.slice(5)<'07-01'):null
export const by=(a,b)=>b.ov-a.ov, group=Zkind=>Z.grp(Zkind), totals={F:12,D:6,G:2}
export const club=t=>all().filter(p=>p.team===t&&!p.free), active=t=>M().up[t].map(P)
export const dead=t=>M().dead.filter(x=>x[0]===t&&x[2]>M().year)
export const cost=(t,a=active(t))=>dead(t).reduce((v,x)=>v+x[1],0)+a.reduce((v,p)=>v+p.cap,0)
export const injured=p=>!!Z.out(p.id), ir=t=>club(t).filter(injured)
export const bill=t=>cost(t)+ir(t).reduce((v,p)=>v+p.cap,0)
export const log=msg=>{let m=M();m.log.unshift([m.year,m.summer==='Market'?null:S().day,msg]);m.log.length=Math.min(100,m.log.length)}
export const deadline=()=>Z.date(S().day)<=new Date(Date.UTC(M().year+1,2,1))&&!S().cup
export function reset(){L.p=new Map(L.original.map(p=>[p.id,p]));Z.calendar(0)}
export function open(){
 const s=S(),d=L.office
 if(!s.gm){
 s.gm={year:2026,players:structuredClone(L.original),up:{},seq:10000000,dead:structuredClone(d.dead),picks:{...d.picks},history:[],log:[],waivers:[],offers:[]}
 for(const p of all()){if(d.ext[p.id])p.ext=d.ext[p.id];if(d.missing.includes(p.id))p.estimate=1}
 }
 L.p=new Map(all().map(p=>[p.id,p]))
 Z.calendar(M().year-2026);People.init()
 if(!M().summer){
 for(const p of all())if(injured(p))p.hurt=true
 for(const t of teams())if(!M().up[t])balance(t,true)
 Z.patch(s.lines,s.me,[])
 }
}
export function recruit(k,r,level,young=false){
 const pick=l=>l[Math.floor(r()*l.length)],id=M().seq++,a=young?18:22+Math.floor(r()*8)
 const first=pick('Kit Emil Bruno Cal Nils Ivo Gabe Jules Max Alec Will Ben Theo Owen Alex Luke Elias Tom Hugo Jack Mika Jon Marc Arlo Anton Leon Felix Jari Oskar Ryan Lev Noah Kai'.split(' '))
 const last=pick('Bell Vale Ward Kallio Woods North Frost Hardy James Shaw Lane Flynn Pike Ross Holt Clarke Marsh Cole Kent Reid Anders Beck Dahl Long Dean Gill Wells Carr Falk Hart Berg Rusk West'.split(' '))+ '-'+pick('Hall Stone Nash Moss Banks Drew Grey Fox Lake Price Hooper Reed White Cook York Booth Young Wood Hill Hunt Rose Grant Ford Knight Scott'.split(' '))
 const p={id,name:first+' '+last,last,team:'',pos:k==='F'?pick(['L','C','R']):k,num:1+Math.floor(r()*98),born:(M().year+Number(young)-a)+'-01-01',hand:r()<.65?'L':'R',nat:'',ov:level,tpg:k==='D'?16:k==='G'?0:11,cap:minimum(),end:M().year+1,exp:'RFA',gp:0,g:0,a:0,sim:1}
 for(const f of ['fin','gen','ply','dfn','phy','blk','dis','fo','sv'])p[f]=Math.max(5,Math.round(level+(r()-.5)*24))
 if(k==='G')p.sv=level
 return p
}
export function add(p,t){p.team=t;all().push(p);L.p.set(p.id,p)}
const count=(a,k)=>a.filter(p=>group(p)===k).length
export const legal=a=>a.length<=23&&Object.entries(totals).every(([k,n])=>count(a,k)>=n)
export function balance(t,fresh=false){
 const m=M(),old=m.up[t]||[],mine=t===S().me&&!m.manager,prefer=new Set(fresh&&mine&&!m.history.length?[...S().lines.f.flat(),...S().lines.d.flat(),...S().lines.g]:old)
 let list=club(t).filter(p=>!injured(p)&&!p.down),a=[]
 const score=p=>p.ov+(prefer.has(p.id)&&mine&&!fresh?200:prefer.has(p.id)&&fresh?9:0)
 list.sort((x,y)=>score(y)-score(x))
 for(const [k,n] of Object.entries(totals)){
 let b=list.filter(p=>group(p)===k).slice(0,n)
 while(b.length<n){
 let p=club(t).find(p=>p.down&&!injured(p)&&group(p)===k)
 if(p)delete p.down
 else{p=recruit(k,rng(S().seed+m.seq),34);p.emergency=1;add(p,t)}
 b.push(p)}
 a.push(...b)}
 const spare=()=>list.filter(p=>!a.includes(p))
 while(cost(t,a)>max){
 let swap
 for(const p of a)for(const q of spare())if(group(p)===group(q)&&p.cap>q.cap){
 let loss=(Math.max(0,p.ov-q.ov)+2)/(p.cap-q.cap)
 if(!swap||loss<swap.loss)swap={p,q,loss}}
 if(!swap)break
 a[a.indexOf(swap.p)]=swap.q}
 const hurt=ir(t).reduce((v,p)=>v+p.cap,0)
 for(const p of spare().sort((p,q)=>cost(t,a)+hurt<min?q.cap-p.cap:score(q)-score(p))){
 if(a.length<23&&cost(t,a)+p.cap+hurt<=max&&(fresh||!mine||prefer.has(p.id)||cost(t,a)+hurt<min))a.push(p)}
 while(cost(t,a)+hurt<min){
 let swap
 for(const p of a)for(const q of spare())if(group(p)===group(q)&&q.cap>p.cap&&(!swap||q.cap-p.cap>swap.diff))swap={p,q,diff:q.cap-p.cap}
 if(!swap)break
 a[a.indexOf(swap.p)]=swap.q}
 m.up[t]=a.map(p=>p.id)
}
export function daily(){
 const s=S(),m=M()
 const changed=new Set(all().filter(p=>!!p.hurt!==injured(p)).map(p=>p.team))
 for(const p of all())if(injured(p))p.hurt=true;else delete p.hurt
 for(const t of changed)if(L.t.has(t))balance(t)
 wire();transactions()
 if(m.coach){s.lines=Z.best(s.me);s.tac={...TAC,...Z.style(s.me)};s.auto.g=1}
}
export const exempt=p=>(age(p)||30)<23&&(p.gp||0)+(S().st[p.id]?.[0]||S().go[p.id]?.[0]||0)<70
export function move(p,recall){
 let t=S().me,a=active(t),up=a.includes(p)
 if(p.team!==t||injured(p)||M().waivers.includes(p.id))return 'Unavailable.'
 let b=up?a.filter(q=>q!==p):a.concat(p)
 if(recall){
 if(!up||recall.team!==t||injured(recall)||a.includes(recall)||M().waivers.length)return 'That exchange is no longer available.'
 b.push(recall)
 }
 if(!legal(b))return up?'Keep twelve forwards, six defenders and two goalies.':'Twenty-three is quite enough. Send someone down first.'
 const next=bill(t)+(up?-p.cap:p.cap)+(recall?.cap||0)
 if(next<min||next>max)return 'That would put us outside the payroll range.'
 if(up&&!exempt(p)){M().offers=[];M().waivers.push(p.id);if(recall)M().swap=recall.id;log(p.name+' on waivers until tomorrow.');return}
 if(recall){delete recall.down;log(recall.name+' recalled.')}
 M().offers=[];p.down=up;M().up[t]=b.map(q=>q.id);Z.patch(S().lines,t,[]);log(p.name+(up?' sent down.':' recalled.'))
}
function transactions(){
 const m=M(),t=S().me
 for(const id of m.waivers.splice(0)){
 const p=P(id),a=active(t).filter(q=>q!==p),q=P(m.swap)
 delete m.swap
 if(q&&!a.includes(q)&&!injured(q)&&q.team===t)a.push(q)
 if((q&&!a.includes(q))||!active(t).includes(p)||!legal(a)||cost(t,a)+bill(t)-cost(t)<min||cost(t,a)+bill(t)-cost(t)>max||injured(p)){log(p.name+' stays up. Short bench.');continue}
 if(q&&a.includes(q)){delete q.down;log(q.name+' recalled.')}
 m.up[t]=a.map(q=>q.id)
 const winner=[...Z.table().values()].sort(Z.above).reverse().map(x=>x.t).find(u=>u!==t&&active(u).length<23&&club(u).length<50&&bill(u)+p.cap<=max&&active(u).some(q=>group(q)===group(p)&&q.ov<p.ov-2))
 if(winner){p.team=winner;m.up[winner].push(id)}else p.down=true
 log(p.name+(winner?' claimed by '+winner+'.':' cleared waivers.'))}
 if(marketTick)marketTick()
 m.offers=m.offers.filter(d=>active(t).includes(P(d.give))&&active(d.u).includes(P(d.take)))
}
let marketTick
export function register(f){marketTick=f}

// Keep a waiver open for one league day. A pending claim reserves no roster spot.
export function wire(){
 const m=M(),s=S(),t=s.me
 for(const id of m.wire||[]){
 const p=P(id),u=p?.team
 if(!p||!u||!active(u).includes(p)||injured(p))continue
 const a=active(u).filter(q=>q!==p)
 if(!legal(a)||bill(u)-p.cap<min)continue
 const order=[...Z.table().values()].sort(Z.above).reverse().map(x=>x.t)
 const win=order.find(v=>v!==u&&club(v).length<50&&active(v).length<23&&bill(v)+p.cap<=max&&(v===t?m.claim===id:active(v).some(q=>group(q)===group(p)&&p.ov>q.ov+3)))
 m.up[u]=a.map(q=>q.id)
 if(win){p.team=win;m.up[win].push(id);delete p.down}
 else p.down=true
 if(m.claim===id)log(p.name+(win===t?' joins us on waivers.':win?' claimed ahead of us by '+win+'.':' cleared. No room here.'))
 }
 m.wire=[];delete m.claim
 if(!deadline()||s.day%4!==0)return
 const r=rng(s.seed+s.day+113)
 const order=teams().filter(x=>x!==t),i=Math.floor(r()*order.length)
 for(let n=0;n<order.length;n++){
 const u=order[(i+n)%order.length],a=active(u)
 const p=a.slice().sort(by).reverse().find(p=>!exempt(p)&&!p.emergency&&p.ov<49&&bill(u)-p.cap>=min&&legal(a.filter(q=>q!==p)))
 if(!p)continue
 m.wire=[p.id];break
 }
}
export function claim(id){
 const t=S().me,p=P(id)
 if(!M().wire?.includes(id))return 'He’s gone.'
 if(active(t).length>=23||club(t).length>=50||bill(t)+p.cap>max)return 'Clear a spot and check the payroll first.'
 M().claim=id;return 'Claim lodged. We’ll know tomorrow.'
}
