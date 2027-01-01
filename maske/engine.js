// Oyun kuralları. Ekrandan bağımsız: hakem TV sayfasıdır, telefonlar sadece istek yollar.
import {C,W} from './words.js?v=2';
import {NEAR} from './near.js?v=2';
export {C,W};
export const S=["Güneş","Ay","Kedi","Tilki","Soytarı","Karga","Kelebek","Aslan"];
export const COL=["#b07a1c","#4a5f9e","#7a2438","#b4531d","#3d7a4a","#4b4458","#23808a","#8a3f86"];
export const BN=["Zeynep","Mert","Elif","Kerem","Defne","Emre","Selin","Burak","Ece","Onur","Derya","Tolga"];
export const MIN=3,MAX=8,OPT=8,LAPS=4; // en çok 4 el ipucu, sonra doğrudan oylama
const pick=a=>a[Math.random()*a.length|0];
const shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
export const rid=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>"abcdefghjkmnpqrstuvwxyz23456789"[b%31]).join("");
export let G=null;export const setG=g=>G=g;
export const SP={v:1};
let onCommit=()=>{};export const hook=f=>onCommit=f;
export const fresh=(demo,used=[])=>({at:Date.now(),n:0,demo,used,code:Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>"ABCDEFGHKLMNPRSTUVYZ"[b%20]).join(""),gid:rid(6),phase:"lobby",opt:{tur:5,sah:1,sure:0},players:[]});
export function commit(){G.at=Date.now();G.n++;onCommit()}
// Sahne süreleri (ms). scene.js ve ses aynı sayıları kullanır.
export const CNT0=1400,CNT1=1050;          // oylar tek tek gelir
export const UM={dark:5200,on:6000,txt:7000,end:10500}; // maske: karanlık, ışık, yazı
export const TR={stop:4200,dark:5400,on:6200,txt:7000,end:10000}; // gerçek sahtekâr aranır
export const PK0=1500,PK1=520,PKW=2600;    // yanlış kelimeler kararır, sonra gerilim
const go=(sub,ms)=>{G.sub=sub;G.nom=ms;G.span=ms*SP.v;G.dl=ms?Date.now()+G.span:0;G.need=[];G.bt={}};
export const el=()=>!G||!G.dl?0:(1-Math.max(0,G.dl-Date.now())/G.span)*G.nom;
const LIM={look:30,clue:45,talk:90,ask:90,vote:45,guess:60};
const wait=(sub,need)=>{go(sub,0);G.need=need;need.forEach((i,k)=>{if(G.players[i].bot)G.bt[i]=Date.now()+({look:900,clue:2600,talk:7000,ask:5000,vote:3500,guess:4500}[sub]+Math.random()*3500)*SP.v});
  if(human()&&G.opt.sure){G.nom=G.span=LIM[sub]*1000;G.dl=Date.now()+G.span}};
export const human=()=>G.phase=="play"&&(G.need||[]).some(i=>!G.players[i].bot);
export function addPlayer(tok,name,s,bot){
  if(G.phase!="lobby"||G.players.length>=MAX||G.players.some(p=>p.tok==tok))return;
  const free=S.map((_,i)=>i).filter(i=>!G.players.some(p=>p.s==i));if(!free.includes(s))s=pick(free);
  G.players.push({tok,name:String(name||"").trim().slice(0,12)||(bot?pick(BN.filter(n=>!G.players.some(p=>p.name==n))):S[s]),s,bot:!!bot,pt:0,host:!bot&&!G.players.some(p=>p.host)})}
export const addBot=()=>addPlayer("bot"+rid(8),"",-1,true);
export function dropBot(){const i=G.players.findLastIndex(p=>p.bot);if(G.phase=="lobby"&&i>=0)G.players.splice(i,1)}
const all=()=>G.players.map((_,i)=>i);
export const nImp=()=>G.opt.sah==2&&G.players.length>=6?2:1;
export function start(){
  if(G.phase!="lobby"||G.players.length<MIN)return;
  G.players=shuf(G.players);G.players.forEach(p=>{p.pt=0;p.im=0});G.round=0;G.phase="play";clean();go("open",9500)}
const clean=()=>{G.w=null;G.imp=[];G.clues=[];G.votes={};G.out=null;G.tie=null;G.got=null;G.pickW=null;G.gain=null;G.shown=[];G.el=1;G.yn={}};
function next(){
  if(G.round>=G.opt.tur){const top=Math.max(...G.players.map(p=>p.pt));G.phase="end";G.sub="end";G.win=all().filter(i=>G.players[i].pt==top);G.dl=0;G.need=[];return}
  clean();G.round++;
  let free=W.map((_,i)=>i).filter(i=>!G.used.includes(i));if(free.length<16){G.used=G.used.slice(-40);free=W.map((_,i)=>i).filter(i=>!G.used.includes(i))}
  const cats=[...new Set(free.map(i=>W[i].k))].filter(k=>k!=G.lastK),k=pick(cats.length?cats:[W[free[0]].k]);G.lastK=k;G.w=pick(free.filter(i=>W[i].k==k));G.used.push(G.w);
  // sahtekâr: az olan daha olası, ama herkese her tur ihtimal var
  while(G.imp.length<nImp()){const c=all().filter(i=>!G.imp.includes(i)),w=c.map(i=>1/(1+1.5*G.players[i].im));let r=Math.random()*w.reduce((a,b)=>a+b);const j=c[w.findIndex(x=>(r-=x)<=0)]??c[0];G.imp.push(j);G.players[j].im++}
  const st=Math.random()*G.players.length|0,o=all().map(i=>(i+st)%G.players.length);G.ordr=o;G.queue=[...o];G.turn=-1;
  go("deal",5200)}
const done=i=>{G.need=G.need.filter(x=>x!=i);delete G.bt[i]};
function step(){if(!G.queue.length){G.turn=-1;if(!G.ordr||G.el>=LAPS)return wait("talk",all());G.yn={};return wait("ask",all())}G.turn=G.queue.shift();wait("clue",[G.turn])}
// ---- ipucu denetimi: telefon da aynısını kullanır
export const norm=t=>String(t).toLocaleLowerCase("tr").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ı/g,"i").replace(/[^a-z0-9 ]/g,"").trim();
export function bad(txt,clues,word){const a=norm(txt);if(!a)return"Bir ipucu yaz";if(clues.some(c=>norm(c.x)==a))return"Bu ipucu söylendi";
  if(word){const w=norm(word);if(a.includes(w)||w.length>4&&a.split(" ").some(q=>q.length>3&&(w.split(" ").some(z=>z.length>3&&(q.startsWith(z)||z.startsWith(q))))))return"Kelimenin kendisini söyleyemezsin"}return""}
// her elin sonunda: oylayalım mı, bir el daha mı. Eşitlikte devam edilir
function yn(i,y){G.yn[i]=!!y;done(i);if(!G.need.length)asked()}
function asked(){const v=Object.values(G.yn),y=v.filter(x=>x).length;G.ask={y,n:v.length-y,go:y>v.length-y};go("asked",3800)}
const isI=i=>G.imp.includes(i);
function clue(i,x){x=String(x||"").replace(/\s+/g," ").trim().slice(0,24);if(bad(x,G.clues,isI(i)?"":W[G.w].w))return;G.clues.push({i,x});go("clued",3000)}
function vote(i,k){if(!Number.isInteger(k)||k==i||!G.players[k]||G.tie&&!G.tie.includes(k))return;G.votes[i]=k;done(i);if(!G.need.length)count()}
function count(){G.ord=shuf(Object.keys(G.votes).map(Number));go("count",CNT0+G.ord.length*CNT1+2400)}
const tally=()=>{const t=all().map(()=>0);for(const v of Object.values(G.votes))t[v]++;return t};
function verdict(){const t=tally(),m=Math.max(...t),top=all().filter(i=>t[i]==m);
  if(m>0&&top.length==1){G.out=top[0];return go("unmask",UM.end)}
  if(!G.tie&&m>0){G.tie=top;G.votes={};return go("tie",3600)}
  G.out=null;truth()}
function truth(){G.left=G.imp.filter(i=>!G.shown.includes(i));if(!G.left.length)return score();G.look=G.left[0];go("truth",TR.end)}
function askWord(){const w=W[G.w].w;G.opts=shuf([w,...shuf(NEAR[w]).slice(0,OPT-1)]);wait("guess",[G.out])}
function guess(k){const w=W[G.w].w;if(k!=null&&!(k in G.opts))return;G.pickW=k==null?null:G.opts[k];G.got=G.pickW===w||G.pickW===G.w;
  const keep=[w,G.w,G.pickW];if(G.got||k==null)keep.push(pick(G.opts.filter(x=>x!==w&&x!==G.w)));G.gone=shuf(G.opts.filter(x=>!keep.includes(x)));go("pick",PK0+G.gone.length*PK1+PKW+3600)}
function score(){const g=G.players.map(()=>0),c=G.out!=null&&isI(G.out);
  G.imp.forEach(i=>g[i]=i==G.out?(G.got?2:0):3);
  all().forEach(i=>{if(isI(i))return;if(c&&!G.got)g[i]+=2;if(isI(G.votes[i]))g[i]+=1});
  G.res=!c?"kacti":G.got?"caldi":"yakalandi";G.gain=g;G.players.forEach((p,i)=>p.pt+=g[i]);go("reveal",11000)}
// ---- Botlar: sadece kendi kartını ve söylenen ipuçlarını görür
const MORE="tanıdık,klasik,bilindik,vazgeçilmez,tartışmalı,çocukluk,popüler,gereksiz,ilginç,masraflı,keyifli,alışkanlık,hayal,meşhur,garip,önemli,farklı,sıradan,merak,gelenek".split(",");
const has=(w,x)=>W[w].c.some(c=>norm(c)==norm(x));
function bot(i){
  if(G.sub=="look")return seen(i);
  if(G.sub=="talk")return ready(i);
  if(G.sub=="ask")return yn(i,Math.random()<[.35,.6,.8][Math.min(2,G.el-1)]);
  if(G.sub=="clue"){const cat=C[W[G.w].k],ok=x=>!bad(x,G.clues,isI(i)?"":W[G.w].w);let a;
    if(isI(i)){ // duyduklarından kelimeyi sezmeye çalışır
      const f=W.map((_,w)=>w).filter(w=>W[w].k==W[G.w].k).map(w=>[w,G.clues.filter(c=>has(w,c.x)).length]).sort((a,b)=>b[1]-a[1])[0];
      a=f[1]>1&&Math.random()<.7?W[f[0]].c.filter(ok):cat.g.filter(ok)}
    else a=W[G.w].c.filter(ok);
    if(!a.length)a=cat.g.filter(ok);if(!a.length)a=MORE.filter(ok);return clue(i,a.length?pick(a):"aynen "+(G.clues.length+1))}
  if(G.sub=="vote"){const c=(G.tie||all()).filter(k=>k!=i),sc=c.map(k=>G.clues.filter(q=>q.i==k).reduce((s,q)=>s+(isI(i)?Math.random():has(G.w,q.x)?0:C[W[G.w].k].g.includes(q.x)?.8:.45),0)+Math.random()*.9);
    return vote(i,c[sc.indexOf(Math.max(...sc))])}
  if(G.sub=="guess"){const sc=G.opts.map(o=>{const w=W.findIndex(x=>x.w==o);return(w<0?.55:Math.min(3,G.clues.filter(c=>c.i!=i&&has(w,c.x)).length)*.35)+Math.random()*1.3});return guess(sc.indexOf(Math.max(...sc)))}}
function seen(i){done(i);if(!G.need.length)step()}
function ready(i){done(i);if(!G.need.length||!human()&&!G.players.every(p=>p.bot)){G.need=[];wait("vote",all())}}
export function tick(){
  if(G.phase!="play")return false;const i=(G.need||[]).find(i=>G.bt[i]&&G.bt[i]<=Date.now());if(i==null)return false;bot(i);return true}
export function auto(){ // sahne bitti, süre doldu ya da TV'den "geç"e basıldı
  if(G.phase!="play")return;
  switch(G.sub){
    case"open":return next();
    case"deal":return wait("look",all());
    case"clued":return step();
    case"asked":if(G.ask.go)return wait("vote",all());G.el++;G.queue=[...G.ordr];return step();
    case"count":return verdict();
    case"tie":return wait("vote",all());
    case"unmask":if(isI(G.out)){G.shown.push(G.out);return askWord()}return truth();
    case"truth":G.shown.push(G.look);return truth();
    case"pick":return truth();
    case"reveal":return next()}
  // beklenen insan cevap vermediyse pas geçilir, kalan botlar oynar
  const s=G.sub;
  if(s=="talk"){return wait("vote",all())}
  if(s=="clue"){const i=G.turn;if(G.players[i].bot)return bot(i);G.clues.push({i,x:"…"});return go("clued",1600)}
  if(s=="guess")return G.players[G.out].bot?bot(G.out):guess(null);
  for(const i of [...G.need]){if(G.sub!=s)return;if(G.players[i].bot||s=="look")bot(i);else{done(i);if(!G.need.length)s=="ask"?asked():count()}}}
export const canSkip=()=>G.phase=="play"&&(human()||["open","reveal","talk","asked"].includes(G.sub));
export function show(k){ // deneme sürümünde sahneyi tek başına oynatır
  const u=G.used;G=fresh(true,[...u]);G.show=k;for(let i=0;i<6;i++)addBot();start();if(k=="acilis")return;
  if(k=="final"){G.players.forEach((p,i)=>p.pt=[6,14,9,8,12,4][i]);G.round=G.opt.tur;next();return}
  next();if(k=="dagit")return;for(let q=0;q<2;q++)for(const i of [...G.ordr]){G.sub="clue";bot(i)}
  const I=G.imp[0],o=all().filter(i=>i!=I);wait("vote",all());
  G.queue=[];if(k=="devam"){G.el=2;wait("ask",all());all().forEach(i=>yn(i,i%2));return}
  if(k=="kelime"){G.votes={};G.out=I;G.shown=[I];askWord();G.bt[I]=Date.now()+2500;return}
  const tg=k=="yakala"?I:o[2];all().forEach(i=>G.votes[i]=i==tg?o[0]:i==o[1]?o[3]:tg);G.need=[];G.bt={};count()}
export function again(){const u=G.used;G.players.forEach(p=>{p.pt=0});clean();G.used=u;G.phase="lobby";G.sub="";G.gid=rid(6);G.need=[];G.dl=0}
export function setOpt(o){if(G.phase!="lobby")return;const L={tur:[3,5,8],sah:[1,2],sure:[0,1]};for(const k in L)if(L[k].includes(o[k]))G.opt[k]=o[k]}
export function act(tok,a){
  if(!a||typeof a!="object")return;
  if(a.t=="join")addPlayer(tok,a.name,a.s);
  const i=G.players.findIndex(p=>p.tok==tok);if(i<0)return;
  if(G.players[i].host){if(a.t=="start")start();if(a.t=="bot")addBot();if(a.t=="unbot")dropBot();if(a.t=="opt")setOpt(a)}
  if(a.t=="again"&&G.phase=="end")again();
  if(G.phase=="play"&&G.need.includes(i)){
    if(a.t=="seen"&&G.sub=="look")seen(i);
    else if(a.t=="clue"&&G.sub=="clue")clue(i,a.x);
    else if(a.t=="ready"&&G.sub=="talk")ready(i);
    else if(a.t=="yn"&&G.sub=="ask")yn(i,a.y);
    else if(a.t=="vote"&&G.sub=="vote")vote(i,a.k);
    else if(a.t=="guess"&&G.sub=="guess"&&Number.isInteger(a.w))guess(a.w)}
  commit()}
export function pub(){const s=G.sub||"",open=s=="reveal";
  return{n:G.n,gid:G.gid,phase:G.phase,opt:G.opt,turn:G.turn??-1,sub:s,round:G.round||0,need:G.need||[],win:G.win||[],ni:G.phase=="play"?nImp():0,
    cat:G.phase=="play"&&G.w!=null?C[W[G.w].k].n:"",clues:G.clues||[],tie:G.tie||null,out:["unmask","guess","pick"].includes(s)?G.out:null,opts:s=="guess"?G.opts:null,el:G.el||1,ask:s=="asked"?G.ask:null,
    res:open?{w:W[G.w].w,imp:G.imp,gain:G.gain,k:G.res,votes:G.votes}:null,
    players:G.players.map(p=>({name:p.name,s:p.s,bot:p.bot,host:!!p.host,pt:p.pt||0}))}}
export function priv(i){const p=G.players[i],on=G.phase=="play"&&G.w!=null,im=on&&isI(i);
  return{n:G.n,i,gid:G.gid,im,w:on&&!im?W[G.w].w:null,voted:G.votes?.[i]??-1}}
