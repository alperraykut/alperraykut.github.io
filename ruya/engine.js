// Oyun kuralları. Ekrandan bağımsız: hakem TV sayfasıdır, telefonlar sadece istek yollar.
import {TH} from './themes.js?v=7';
export const S=["Baykuş","Tilki","Kedi","Güve","Kirpi","Balık","Tavşan","Kuzgun"];
export const COL=["#c98b4a","#e0703c","#7f77c9","#b9a06a","#9c7258","#2f9fb0","#d987a4","#5f7fa8"];
export const BN=["Zeynep","Mert","Elif","Kerem","Defne","Emre","Selin","Burak","Ece","Onur","Derya","Tolga"];
export const N=96,MIN=3,MAX=8,HAND=6;
const pick=a=>a[Math.random()*a.length|0];
const shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
export const rid=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>"abcdefghjkmnpqrstuvwxyz23456789"[b%31]).join("");
export let G=null;export const setG=g=>G=g;
export const SP={v:1};
let onCommit=()=>{};export const hook=f=>onCommit=f;
export const fresh=demo=>({at:Date.now(),n:0,demo,code:Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>"ABCDEFGHKLMNPRSTUVYZ"[b%20]).join(""),gid:rid(6),phase:"lobby",opt:{hedef:30,sure:0},players:[]});
export function commit(){G.at=Date.now();G.n++;onCommit()}
// Sahne süreleri (ms). scene.js aynı sayıları kullanır.
export const GS0=700,GS1=800; // tahminler resimlere tek tek konur
export const HANG0=1500,HANG1=2300,LIT0=3000,LIT1=1500;
const go=(sub,ms)=>{G.sub=sub;G.nom=ms;G.span=ms*SP.v;G.dl=ms?Date.now()+G.span:0;G.need=[];G.bt={}};
export const el=()=>!G||!G.dl?0:(1-Math.max(0,G.dl-Date.now())/G.span)*G.nom; // sahnenin kaçıncı ms'sindeyiz
const wait=(sub,need)=>{go(sub,0);G.need=need;need.forEach(i=>{if(G.players[i].bot)G.bt[i]=Date.now()+(1800+Math.random()*4200)*SP.v});
  if(human()&&G.opt.sure){G.nom=G.span=G.opt.sure*1000;G.dl=Date.now()+G.span}};
export const human=()=>G.phase=="play"&&(G.need||[]).some(i=>!G.players[i].bot);
export function addPlayer(tok,name,s,bot){
  if(G.phase!="lobby"||G.players.length>=MAX||G.players.some(p=>p.tok==tok))return;
  const free=S.map((_,i)=>i).filter(i=>!G.players.some(p=>p.s==i));if(!free.includes(s))s=pick(free);
  G.players.push({tok,name:String(name||"").trim().slice(0,12)||(bot?pick(BN.filter(n=>!G.players.some(p=>p.name==n))):S[s]),s,bot:!!bot,pt:0,host:!bot&&!G.players.some(p=>p.host)})}
export const addBot=()=>addPlayer("bot"+rid(8),"",-1,true);
export function dropBot(){const i=G.players.findLastIndex(p=>p.bot);if(G.phase=="lobby"&&i>=0)G.players.splice(i,1)}
const draw=()=>{if(!G.deck.length){G.deck=shuf(G.disc);G.disc=[]}return G.deck.pop()};
export function start(){
  if(G.phase!="lobby"||G.players.length<MIN)return;
  G.players=shuf(G.players);G.deck=shuf([...Array(N).keys()]);G.disc=[];
  G.players.forEach(p=>{p.pt=0;p.fener=true;p.hand=Array.from({length:HAND},draw)});
  G.turn=-1;G.round=0;G.wall=[];G.phase="play";go("open",9000)}
const others=()=>G.players.map((_,i)=>i).filter(i=>i!=G.turn);
export const per=()=>G.players.length==3?2:1; // üç kişide herkes iki resim koyar
function next(){
  for(const w of G.wall)G.disc.push(w.c);G.wall=[];
  const top=Math.max(...G.players.map(p=>p.pt));
  if(G.round&&top>=G.opt.hedef){G.phase="end";G.sub="end";G.win=G.players.map((_,i)=>i).filter(i=>G.players[i].pt==top);G.dl=0;G.need=[];return}
  G.players.forEach(p=>{while(p.hand.length<HAND)p.hand.push(draw())});
  G.turn=(G.turn+1)%G.players.length;G.round++;G.clue=null;G.gain=null;G.votes={};G.order=[];go("intro",3000)}
const take=(i,c)=>{const h=G.players[i].hand,k=h.indexOf(c);if(k<0)return false;h.splice(k,1);G.wall.push({c,by:i});return true};
const done=i=>{G.need=G.need.filter(x=>x!=i);delete G.bt[i]};
function clue(i,c,txt){if(!take(i,c))return;G.clue=String(txt||"").replace(/\s+/g," ").trim().slice(0,60);go("clued",3600)}
function put(i,c){if(!take(i,c))return;if(G.wall.filter(w=>w.by==i).length>=per())done(i);if(!G.need.length)hang()}
function hang(){G.wall=shuf(G.wall);go("hang",HANG0+G.wall.length*HANG1+1700)}
function vote(i,k,f){const w=G.wall[k];if(!w||w.by==i)return;const p=G.players[i];f=!!f&&p.fener;if(f)p.fener=false;G.votes[i]={k,f};done(i);if(!G.need.length){wait("hold",[G.turn]);soon()}}
const soon=()=>{if(G.bt[G.turn])G.bt[G.turn]=Date.now()+2400*SP.v};
// tahminler önce anlatanda toplanır, o yerleştirince ekrana gelir, sonra yine o açıklar
function place(){go("guess",GS0+Object.keys(G.votes).length*GS1+900)}
function lights(){G.order=shuf(G.wall.map((_,k)=>k).filter(k=>G.wall[k].by!=G.turn));go("lights",LIT0+G.order.length*LIT1+2200)}
export const real=()=>G.wall.findIndex(w=>w.by==G.turn);
function score(){const r=real(),o=others(),ok=o.filter(i=>G.votes[i]?.k==r),g=G.players.map(()=>0);
  G.res=!ok.length?"kimse":ok.length==o.length?"herkes":"bazi";
  if(G.res=="bazi"){g[G.turn]=3;ok.forEach(i=>g[i]=3)}else o.forEach(i=>g[i]=2);
  ok.forEach(i=>{if(G.votes[i].f)g[i]*=2});
  const extra=G.players.map(()=>0);for(const i of o){const w=G.wall[G.votes[i]?.k];if(w&&w.by!=G.turn)extra[w.by]=Math.min(3,extra[w.by]+1)}
  G.gain=g.map((x,i)=>x+extra[i]);G.players.forEach((p,i)=>p.pt+=G.gain[i]);go("reveal",11000)}
// ---- Botlar: sadece kendi elini, ipucunu ve duvardaki resimleri görür
const norm=t=>t.toLocaleLowerCase("tr");
const fits=c=>G.clue?TH[c].some(t=>{const a=norm(t),b=norm(G.clue);return a==b||b.split(" ").some(w=>w.length>3&&a.includes(w.slice(0,5)))}):false;
const best=a=>{const f=a.filter(fits);return f.length&&Math.random()<.85?pick(f):pick(a)};
function bot(i){const h=G.players[i].hand;
  if(G.sub=="clue"){const c=pick(h);return clue(i,c,pick(TH[c]))}
  if(G.sub=="put")return put(i,best(h));
  if(G.sub=="hold")return place();if(G.sub=="ready")return lights();
  if(G.sub=="vote"){const a=G.wall.map((w,k)=>k).filter(k=>G.wall[k].by!=i),f=a.filter(k=>fits(G.wall[k].c));
    return vote(i,f.length&&Math.random()<.85?pick(f):pick(a),f.length==1&&Math.random()<.5)}}
export function tick(){ // süresi gelen botu oynatır
  if(G.phase!="play")return false;const i=(G.need||[]).find(i=>G.bt[i]&&G.bt[i]<=Date.now());if(i==null)return false;
  if(G.sub=="put"&&per()>1){bot(i);if(G.need.includes(i))G.bt[i]=Date.now()+900*SP.v}else bot(i);return true}
export function auto(){ // sahne bitti, süre doldu ya da TV'den "geç"e basıldı
  if(G.phase!="play")return;
  switch(G.sub){
    case"open":return next();
    case"intro":return wait("clue",[G.turn]);
    case"clued":return wait("put",others());
    case"hang":return wait("vote",others());
    case"guess":wait("ready",[G.turn]);return soon();
    case"lights":return score();
    case"reveal":return next()}
  const s=G.sub;let g=40;while(g--&&G.sub==s&&G.need.length)bot(G.need[0])}
export const canSkip=()=>G.phase=="play"&&(human()||["open","hang","reveal"].includes(G.sub));
export function show(k){ // deneme sürümünde sahneyi tek başına oynatır
  G=fresh(true);G.show=k;for(let i=0;i<6;i++)addBot();start();if(k=="acilis")return;
  next();const t=G.turn;if(k=="final"){G.players.forEach((p,i)=>p.pt=[12,31,24,19,27,8][i]);G.wall=[];next();return}
  clue(t,G.players[t].hand[0],TH[G.players[t].hand[0]][0]);wait("put",others());others().forEach(i=>put(i,G.players[i].hand[0]));
  if(k=="asma")return;const r=real(),o=others();wait("vote",o);
  o.forEach((i,j)=>vote(i,k=="herkes"||k=="bazi"&&j<2?r:pick(G.wall.map((_,x)=>x).filter(x=>x!=r&&G.wall[x].by!=i)),j==0))}
export function again(){G.players.forEach(p=>{delete p.hand;p.pt=0});G.phase="lobby";G.sub="";G.gid=rid(6);G.wall=[];G.need=[];G.dl=0}
export function setOpt(o){if(G.phase!="lobby")return;if([20,30].includes(o.hedef))G.opt.hedef=o.hedef;if([0,60,120].includes(o.sure))G.opt.sure=o.sure}
export function act(tok,a){
  if(!a||typeof a!="object")return;
  if(a.t=="join")addPlayer(tok,a.name,a.s);
  const i=G.players.findIndex(p=>p.tok==tok);if(i<0)return;
  if(G.players[i].host){if(a.t=="start")start();if(a.t=="bot")addBot();if(a.t=="unbot")dropBot();if(a.t=="opt")setOpt(a)}
  if(a.t=="again"&&G.phase=="end")again();
  if(G.phase=="play"&&G.need.includes(i)){
    if(a.t=="clue"&&G.sub=="clue")clue(i,a.c,a.x);
    else if(a.t=="put"&&G.sub=="put")put(i,a.c);
    else if(a.t=="place"&&G.sub=="hold")place();
    else if(a.t=="open"&&G.sub=="ready")lights();
    else if(a.t=="vote"&&G.sub=="vote"&&Number.isInteger(a.k))vote(i,a.k,a.f)}
  commit()}
export function pub(){const s=G.sub||"",seen=["vote","hold","guess","ready","lights","reveal"].includes(s),open=s=="reveal";
  return{n:G.n,gid:G.gid,phase:G.phase,opt:G.opt,turn:G.turn??-1,sub:s,round:G.round||0,clue:G.clue??null,need:G.need||[],per:G.players.length==3?2:1,win:G.win||[],
    wall:seen?G.wall.map(w=>w.c):null,res:open?{r:real(),by:G.wall.map(w=>w.by),votes:G.votes,gain:G.gain,k:G.res}:null,
    votes:["guess","ready","lights"].includes(s)?G.votes:null,
    players:G.players.map(p=>({name:p.name,s:p.s,bot:p.bot,host:!!p.host,pt:p.pt||0}))}}
export function priv(i){const p=G.players[i];return{n:G.n,i,gid:G.gid,hand:p.hand||[],fener:!!p.fener,
  mine:["put","hang","clued"].includes(G.sub)?(G.wall||[]).filter(w=>w.by==i).map(w=>w.c):[],own:G.sub=="vote"?G.wall.map((w,k)=>w.by==i?k:-1).filter(k=>k>=0):[],voted:G.votes?.[i]?.k??-1,gel:G.phase=="play"&&i==G.turn&&["put","hang","vote","hold","guess","ready"].includes(G.sub)?G.wall.map(w=>[w.by,w.c]):null, // sadece anlatan görür
  tah:G.phase=="play"&&i==G.turn&&["vote","hold"].includes(G.sub)?Object.entries(G.votes).map(([j,v])=>[+j,v.k]):null}}
