// Oyun kuralları. Ekrandan bağımsız: TV bunu çalıştırır, telefonlar sadece harita fonksiyonlarını kullanır.
export const S=["Kaptan Rüstem","Falcı Nermin","Doktor Cevdet","Soprano Belkıs","Antikacı Hikmet","Aşçı Güllü","Gazeteci Selim","Avukat Leyla"];
export const W=["Semaver","İpek fular","Şampanya","Zıpkın","Mektup açacağı","Zehirli lokum","Kar küresi","Kemençe yayı"];
export const R=["Sandık odası","Cihannüma","Müzik odası","Hamam","Avlu","Mutfak","Mahzen","Rıhtım","Kayıkhane"];
export const ALL=[...S,...W,...R],NS=S.length,NW=W.length,MIN=4,MAX=8;
export const COL=["#3f8fd0","#a55cc0","#4fae7c","#ef5f8c","#d9a534","#f28a3a","#8fa3b0","#22b8b0"];
export const kind=c=>c<NS?0:c<NS+NW?1:2, wc=i=>NS+i, rc=i=>NS+NW+i;
const pick=a=>a[Math.random()*a.length|0];
const shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
export const rid=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>"abcdefghjkmnpqrstuvwxyz23456789"[b%31]).join("");

// ---- Harita: 19x16 kare, 3x3 oda, aralarda 2 kare koridor. Düğüm: 0-8 oda, 100+ koridor karesi
export const COLS=19,ROWS=16;
export const inRoom=(x,z)=>x%7<5&&z%6<4;
export const cell=(x,z)=>100+z*COLS+x, xy=n=>[(n-100)%COLS,(n-100)/COLS|0];
export const DOORS=[[0,5,1],[1,6,2],[1,9,4],[2,16,4],[3,5,7],[3,2,10],[4,9,5],[4,9,10],[4,6,7],[4,12,8],[5,16,5],[5,13,8],[6,2,11],[7,12,13],[7,9,11],[8,13,14]];
const near=n=>{if(n<100)return DOORS.filter(d=>d[0]==n).map(d=>cell(d[1],d[2]));
  const [x,z]=xy(n),o=[];for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const u=x+a,v=z+b;if(u>=0&&v>=0&&u<COLS&&v<ROWS&&!inRoom(u,v))o.push(cell(u,v))}
  for(const d of DOORS)if(d[1]==x&&d[2]==z)o.push(d[0]);return o};
const memo=new Map();
export function route(a,b){ // odaların içinden geçilmez, girince durulur
  const k=a+">"+b;if(memo.has(k))return memo.get(k);
  const prev=new Map([[a,-1]]),q=[a];
  while(q.length){const n=q.shift();if(n==b)break;if(n<9&&n!=a)continue;for(const m of near(n))if(!prev.has(m)){prev.set(m,n);q.push(m)}}
  const p=[];for(let n=b;n!=-1;n=prev.get(n))p.unshift(n);memo.set(k,p);return p}
export const hops=(a,b)=>Math.abs(a%3-b%3)+Math.abs((a/3|0)-(b/3|0));
export const steps=(a,b)=>route(a,b).length-1;

// ---- Durum
export let G=null;export const setG=g=>G=g;
export const SP={v:1};
let onCommit=()=>{};export const hook=f=>onCommit=f;
export const fresh=demo=>({at:Date.now(),n:0,demo,code:Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>"ABCDEFGHKLMNPRSTUVYZ"[b%20]).join(""),gid:rid(6),phase:"lobby",opt:{mode:"klasik",sure:0},players:[],log:[]});
export function commit(){G.at=Date.now();G.n++;onCommit()}
const go=(sub,ms)=>{G.sub=sub;G.span=ms*SP.v;G.dl=ms?Date.now()+G.span:0};
const wait=(sub,i,bot)=>{const h=!G.players[i].bot;G.human=h;go(sub,h?0:bot);if(h&&G.opt.sure){G.span=G.opt.sure*1000;G.dl=Date.now()+G.span}};
export function addPlayer(tok,name,s,bot){
  if(G.phase!="lobby"||G.players.length>=MAX||G.players.some(p=>p.tok==tok))return;
  const free=S.map((_,i)=>i).filter(i=>!G.players.some(p=>p.s==i));if(!free.includes(s))s=pick(free);
  G.players.push({tok,name:String(name||"").trim().slice(0,12)||S[s].split(" ")[1],s,bot:!!bot,host:!bot&&!G.players.some(p=>p.host)})}
export const addBot=()=>addPlayer("bot"+rid(8),"",-1,true);
export function dropBot(){const i=G.players.findLastIndex(p=>p.bot);if(G.phase=="lobby"&&i>=0)G.players.splice(i,1)}
export function start(){
  if(G.phase!="lobby"||G.players.length<MIN)return;
  G.sol=[Math.random()*NS|0,Math.random()*NW|0,Math.random()*9|0];
  const [s,w,r]=G.sol,deck=shuf(ALL.map((_,c)=>c).filter(c=>c!=s&&c!=wc(w)&&c!=rc(r)));
  G.players=shuf(G.players);const n=G.players.length;
  G.players.forEach((p,i)=>Object.assign(p,{hand:deck.filter((_,k)=>k%n==i).sort((a,b)=>a-b),seen:[],out:false,at:4,pulled:false}));
  G.log=[];G.turn=-1;G.round=0;G.sug=G.ver=null;G.phase="play";go("open",15500)}
function next(){const n=G.players.length;
  if(G.players.every(p=>p.out))return finish(-1);
  do G.turn=(G.turn+1)%n;while(G.players[G.turn].out);
  G.round++;G.sug=G.ver=G.dice=G.path=null;go("intro",2800)}
function finish(i){G.phase="end";G.win=i;G.sub="end";G.dl=0}
const me=()=>G.players[G.turn];
export const total=()=>G.dice.reduce((a,b)=>a+b,0);
function roll(){G.dice=G.opt.mode=="klasik"?[1+Math.random()*6|0,1+Math.random()*6|0]:[1+Math.random()*6|0];go("rolling",3300)}
function move(r){const p=me();
  if(!(r>=0&&r<9))return;
  if(r==p.at){if(!p.pulled)return;p.pulled=false;return wait("ask",G.turn,2600)}
  let path=route(p.at,r);
  if(G.opt.mode=="klasik")path=path.slice(0,total()+1);else if(hops(p.at,r)>total())return;
  p.pulled=false;p.at=path.at(-1);G.path=path;G.goal=r;go("walk",1700+(path.length-1)*STEP)}
export const STEP=430;
function ask(s,w){const p=me(),i=G.turn,r=p.at,n=G.players.length,cs=[s,wc(w),rc(r)];
  if(!S[s]||!W[w])return;
  const t=G.players.find(x=>x.s==s);if(t&&t!=p&&t.at!=r){t.at=r;t.pulled=true}
  let refs=[];for(let k=1;k<n;k++){const j=(i+k)%n;if(G.players[j].hand.some(c=>cs.includes(c)))refs.push(j)}
  if(G.opt.mode=="klasik")refs=refs.slice(0,1);
  const pass=[];for(let k=1;k<n;k++){const j=(i+k)%n;if(refs.includes(j)){if(G.opt.mode=="klasik")break}else pass.push(j)}
  G.sug={by:i,s,w,r,refs,pass,wait:[...refs],got:[],done:false};go("scene",5600)}
const knows=(p,c)=>p.hand.includes(c)||p.seen.some(x=>x.c==c);
const matches=j=>{const g=G.sug,cs=[g.s,wc(g.w),rc(g.r)];return G.players[j].hand.filter(c=>cs.includes(c))};
function give(j,c){const g=G.sug,p=G.players[g.by];if(!knows(p,c))p.seen.push({c,by:j});g.got.push({c,by:j});g.wait=g.wait.filter(x=>x!=j)}
function openAsk(){const g=G.sug,p=me();
  if(!g.refs.length){if(p.bot)[g.s,wc(g.w),rc(g.r)].forEach(c=>{if(!p.hand.includes(c))ALL.forEach((_,d)=>{if(d!=c&&kind(d)==kind(c)&&!knows(p,d))p.seen.push({c:d,by:-1})})});return closeAsk()}
  const h=g.refs.find(j=>!G.players[j].bot);h==null?wait("refute",g.refs[0],2600):wait("refute",h,0);
  g.refs.filter(j=>G.players[j].bot).forEach(j=>give(j,pick(matches(j))))}
function closeAsk(){const g=G.sug;g.done=true;G.log.unshift({by:g.by,s:g.s,w:g.w,r:g.r,who:g.refs,pass:g.pass});G.log.length=Math.min(G.log.length,40);wait("after",g.by,4200)}
function accuse(s,w,r){if(!S[s]||!W[w]||!(r>=0&&r<9))return;G.ver={by:G.turn,s,w,r};go("accuse",6800)}
function judge(){const v=G.ver;if(v.s==G.sol[0]&&v.w==G.sol[1]&&v.r==G.sol[2])return finish(v.by);
  G.players[v.by].out=true;G.log.unshift({acc:1,...v});go("verdict",6200)}
export function auto(){ // süre doldu, animasyon bitti, bot düşündü ya da TV'den "geç"e basıldı
  const p=me();
  switch(G.sub){
    case"open":return next();
    case"intro":return wait("roll",G.turn,1400);
    case"rolling":return wait("pick",G.turn,1900);
    case"walk":return p.at<9?wait("ask",G.turn,2600):next();
    case"scene":return openAsk();
    case"refute":[...G.sug.wait].forEach(j=>give(j,pick(matches(j))));return closeAsk();
    case"accuse":return go("zarf",10500);
    case"zarf":return judge();
    case"verdict":return next()}
  const c=[0,1,2].map(k=>ALL.map((_,c)=>c).filter(c=>kind(c)==k&&!knows(p,c)));
  if(p.bot&&c.every(x=>x.length==1)&&(G.sub=="roll"||G.sub=="after"))return accuse(c[0][0],c[1][0]-NS,c[2][0]-NS-NW);
  if(G.sub=="roll")return roll();
  if(G.sub=="after")return next();
  if(G.sub=="pick"){
    const open=c[2].map(x=>x-NS-NW),fast=G.opt.mode!="klasik";
    if(p.bot&&p.pulled&&open.includes(p.at))return move(p.at);
    const ok=r=>r!=p.at&&(!fast||hops(p.at,r)<=total());
    let a=(p.bot?open:[]).filter(ok);if(!a.length)a=R.map((_,r)=>r).filter(ok);
    const d=r=>steps(p.at,r)+Math.random();return move(a.map(r=>[d(r),r]).sort((x,y)=>x[0]-y[0])[0][1])}
  if(G.sub=="ask"){if(!p.bot)return next();return ask(pick(c[0]),pick(c[1])-NS)}}
export function show(k,room){ // deneme sürümünde sahneyi tek başına oynatır: acilis, dogru, yanlis, kimse
  G=fresh(true);G.show=k;for(let i=0;i<6;i++)addBot();start();if(k=="acilis")return;
  const [s,w,r]=G.sol;if(room>=0)G.sol[2]=room;G.turn=0;G.round=1;G.players[0].at=G.sol[2];if(k=="kimse")G.players.forEach((p,i)=>p.out=i>0);
  accuse(k=="dogru"?s:(s+1+Math.random()*(NS-1)|0)%NS,w,G.sol[2])}
export function again(){G.players.forEach(p=>{delete p.hand;p.out=false;p.at=4});G.phase="lobby";G.sub="";G.gid=rid(6);G.log=[];G.sug=G.ver=G.dice=G.path=null;G.dl=0}
export function setOpt(o){if(G.phase!="lobby")return;if(["klasik","hizli"].includes(o.mode))G.opt.mode=o.mode;if([0,60,120].includes(o.sure))G.opt.sure=o.sure}
export const human=()=>G.phase=="play"&&["roll","pick","ask","refute","after"].includes(G.sub)&&G.human;
export function act(tok,a){
  if(!a||typeof a!="object")return;
  if(a.t=="join")addPlayer(tok,a.name,a.s);
  const i=G.players.findIndex(p=>p.tok==tok);if(i<0)return;
  if(G.players[i].host){if(a.t=="start")start();if(a.t=="bot")addBot();if(a.t=="unbot")dropBot();if(a.t=="opt")setOpt(a)}
  if(a.t=="again"&&G.phase=="end")again();
  if(G.phase=="play"){const mine=i==G.turn,s=G.sub;
    if(mine&&s=="roll"&&a.t=="roll")roll();
    else if(mine&&s=="pick"&&a.t=="move")move(a.r);
    else if(mine&&s=="ask"&&a.t=="ask")ask(a.s,a.w);
    else if(mine&&s=="after"&&a.t=="end")next();
    else if(mine&&["roll","pick","ask","after"].includes(s)&&a.t=="accuse")accuse(a.s,a.w,a.r);
    else if(s=="refute"&&a.t=="show"&&G.sug.wait.includes(i)&&matches(i).includes(a.c)){give(i,a.c);if(!G.sug.wait.length)closeAsk()}}
  commit()}
export function pub(){const g=G.sug;return{n:G.n,gid:G.gid,phase:G.phase,opt:G.opt,turn:G.turn??-1,sub:G.sub||"",round:G.round||0,dice:G.dice||null,log:G.log.slice(0,25),win:G.win??-1,sol:G.phase=="end"?G.sol:null,
  sug:g?{by:g.by,s:g.s,w:g.w,r:g.r,refs:G.sub=="scene"?[]:g.refs,pass:G.sub=="scene"?[]:g.pass,wait:g.wait,done:g.done}:null,ver:G.ver||null,
  players:G.players.map(p=>({name:p.name,s:p.s,out:!!p.out,bot:p.bot,host:!!p.host,at:p.at??4,pulled:!!p.pulled}))}}
export function priv(i){const p=G.players[i],g=G.sug;return{n:G.n,i,gid:G.gid,hand:p.hand||[],seen:(p.seen||[]).filter(x=>x.by>=0),
  ask:G.phase=="play"&&G.sub=="refute"&&g.wait.includes(i)?matches(i):null,got:g&&g.by==i&&g.done?g.got:null,sol:G.phase=="play"&&p.out?G.sol:null}}
