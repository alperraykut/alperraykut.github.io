// Bağlantı, TV katmanı, telefon ekranı ve açılış
import * as E from './engine.js';
import {art,face,die,I} from './art.js';
const {S,W,R,ALL,NS,NW,MIN,MAX,wc,rc,kind,route,hops,rid}=E;

// Firebase Realtime Database adresi. Site dışında ya da ?deneme ile açılınca boş kalır: botlarla tek cihazda deneme modu.
const DB=location.hostname=="alperraykut.github.io"&&!/[?&]deneme/.test(location.search)?"https://yalida-gece-yarisi-default-rtdb.europe-west1.firebasedatabase.app":"";

const esc=t=>String(t).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const first=i=>S[i].split(" ")[1];

// ---------- Bağlantı ----------
const ROOM=(new URLSearchParams(location.search).get("oda")||"").toUpperCase().replace(/[^A-Z]/g,"");
const url=p=>`${DB.replace(/\/$/,"")}/rooms/${p}.json`,pend={},busy={};
async function put(p,v){pend[p]={v};if(busy[p])return;busy[p]=1; // aynı yola sırayla yazılır, sadece en yenisi kalır
  while(pend[p]){const {v}=pend[p];delete pend[p];try{const r=await fetch(url(p),{method:"PUT",body:JSON.stringify(JSON.stringify(v))});if(!r.ok)throw 0}catch{if(!pend[p])pend[p]={v};await new Promise(r=>setTimeout(r,1500))}}busy[p]=0}
function listen(p,fn){const es=new EventSource(url(p));es.addEventListener("put",e=>{const {path,data}=JSON.parse(e.data);fn(path,data)});return es}

// ---------- Ses: hepsi tarayıcıda üretilir ----------
const Snd=(()=>{let c,out,on=store.get("yali-ses")!==false,nb;
  const boot=()=>{if(!c)try{c=new (window.AudioContext||webkitAudioContext)();out=c.createGain();out.gain.value=on?.5:0;out.connect(c.destination);
      nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
      const w=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),l=c.createOscillator(),lg=c.createGain();w.buffer=nb;w.loop=true;f.type="bandpass";f.frequency.value=380;f.Q.value=1.4;g.gain.value=.05;l.frequency.value=.09;lg.gain.value=170;l.connect(lg).connect(f.frequency);w.connect(f).connect(g).connect(out);w.start();l.start()}catch{c=null}
    if(c?.state=="suspended")c.resume()};
  addEventListener("pointerdown",boot);
  const tone=(f,t,d,v=.2,type="sine")=>{if(!c)return;const o=c.createOscillator(),g=c.createGain(),s=c.currentTime+t;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(v,s+.02);g.gain.exponentialRampToValueAtTime(.001,s+d);o.connect(g).connect(out);o.start(s);o.stop(s+d)};
  const hit=(t,fr,d,v)=>{if(!c)return;const b=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),s=c.currentTime+t;b.buffer=nb;f.type="bandpass";f.frequency.value=fr;f.Q.value=5;g.gain.setValueAtTime(v,s);g.gain.exponentialRampToValueAtTime(.001,s+d);b.connect(f).connect(g).connect(out);b.start(s,Math.random());b.stop(s+d)};
  return{get on(){return on},toggle(){on=!on;store.set("yali-ses",on);if(out)out.gain.value=on?.5:0},
    step(){hit(0,900,.07,.5)},dice(){for(let i=0;i<9;i++)hit(.1+i*i*.021,1500+Math.random()*1200,.08,1.1-i*.09)},
    bell(){for(let i=0;i<4;i++)for(const [f,v] of [[220,.2],[523,.1],[659,.05]])tone(f,i*1.5,2.6,v)},
    turn(){tone(392,0,.6,.09,"triangle");tone(587,.13,.9,.09,"triangle")},
    card(n=3,g=.7){for(let i=0;i<n;i++){hit(i*g+.1,600,.16,.6);tone([146.8,174.6,207.7][i%3],i*g+.12,1.6,.16,"triangle")}},
    sus(){tone(73.4,0,5,.28,"sawtooth");tone(77.8,0,5,.14,"sawtooth");for(let i=0;i<8;i++)tone(55,i*.6,.24,.4)},
    bad(){tone(110,0,1.6,.3,"sawtooth");tone(116,0,1.6,.3,"sawtooth");hit(0,200,.4,2)},
    win(){[262,330,392,523,659,784].forEach((f,i)=>tone(f,5+i*.14,2,.14,"triangle"));this.card(3,1.4)}}})();

// ---------- TV ----------
let qrSvg="";
const cd=c=>`<div class="cd">${art(c)}<b>${ALL[c]}</b></div>`;
const three=o=>`<div class="cards">${cd(o.s)}${cd(wc(o.w))}${cd(rc(o.r))}</div>`;
const seg=(o,k,list)=>`<div class="seg">${list.map(([v,l])=>`<button data-opt="${k}" data-v="${v}" aria-pressed="${o[k]==v}">${l}</button>`).join("")}</div>`;
const settings=o=>seg(o,"mode",[["klasik","Klasik"],["hizli","Hızlı"]])+seg(o,"sure",[[0,"Süresiz"],[60,"60 sn"],[120,"120 sn"]]);
function stage(G){ // {k: sahne anahtarı, c: sınıf, h: içerik, live: sahne değişmeden güncellenen kısım}
  const n=G.players,s=G.sub,p=n[G.turn];
  if(G.phase=="lobby"){const seats=Array.from({length:MAX},(_,i)=>n[i]?`<div class="seat">${face(n[i].s)}<b>${esc(n[i].name)}</b></div>`:G.demo?"":`<div class="seat"><i></i><b>&nbsp;</b></div>`).join("");
    if(G.demo)return{k:"lob",c:"title",h:"<h1>Yalıda Gece Yarısı</h1>",live:`<div class="seats">${seats}</div>`};
    return{k:"lob"+G.code,c:"lob",h:"<h1>Yalıda Gece Yarısı</h1>",live:`<div class="seats">${seats}</div>`,side:`<div class="qr">${qrSvg}</div><div class="code">${G.code}</div><div class="set">${settings(G.opt)}<div class="seg"><button data-a="unbot">− Bot</button><button data-a="bot">+ Bot</button></div><button class="big" data-a="start" ${n.length<MIN?"disabled":""}>${n.length<MIN?`${n.length} / ${MIN}`:"Başlat"}</button></div>`}}
  if(G.phase=="end")return{k:"end",c:"three endc slow",h:`${three({s:G.sol[0],w:G.sol[1],r:G.sol[2]})}<h1>${G.win<0?"Katil kaçtı":esc(n[G.win].name)+" çözdü"}</h1><button class="big" data-a="again">Tekrar</button>`};
  const id=s+G.round;
  if(s=="open")return{k:id,c:"pill",h:""};
  if(s=="intro")return{k:"who"+G.round,c:"low",h:`<div class="who">${face(p.s)}<h2>${esc(p.name)}</h2></div>`};
  if(s=="roll")return{k:"who"+G.round,c:"low",h:`<div class="who">${face(p.s)}<h2>${esc(p.name)}</h2></div>`};
  if(s=="pick")return{k:id,c:"pill",h:`<div class="sumd">${E.total()}</div>`};
  if(s=="walk")return{k:id,c:"pill goal",h:`<h2>${R[G.goal]}</h2>`};
  if(s=="scene")return{k:id,c:"three",h:three(G.sug)};
  if(s=="refute"||s=="after"){const g=G.sug,done=s=="after";
    return{k:(done?"a":"r")+G.round,c:"sm",h:three(g),live:done&&!g.refs.length?`<div class="mid"><h2>Kimse çürütemedi</h2></div>`:done?`<div class="mid">${g.refs.map((j,i)=>`<div class="back" style="animation-delay:${i*.35}s">${face(n[j].s)}</div>`).join("")}</div>`:""}}
  if(s=="accuse")return{k:id,c:"three acc slow",h:`${three(G.ver)}<h1>Suçlama</h1>`};
  if(s=="verdict")return{k:id,c:"three",h:`<style>.three .cd{animation:none}</style>${three(G.ver)}<div class="stamp"><b>Yanlış</b></div>`};
  return{k:id,c:"",h:""}}
function TV(el){
  el.innerHTML=`<canvas></canvas><div class="ov"><div class="vig"></div><i class="bar"></i><div class="stage"></div><div class="strip"></div><div class="ctl"></div></div>`;
  const $=q=>el.querySelector(q),ov=$(".ov"),st=$(".stage"),strip=$(".strip"),ctl=$(".ctl");let k0=null,live0="",side0="",sk="",tm=0,snd="",scene=null,ctl0="";
  import('./scene.js').then(m=>document.fonts.load('40px "Yeseva One"').catch(()=>{}).then(()=>{scene=window.__scene=m.createScene($("canvas"),{onStep:()=>Snd.step(),low:innerWidth<700,manual:window.__manual});scene.sync(E.G)})).catch(e=>console.warn("3D açılamadı",e));
  function draw(){const G=E.G,o=stage(G),s=G.sub,cine=["scene","accuse","verdict","open"].includes(s)&&G.phase=="play"||G.phase=="end";
    ov.classList.toggle("cine",cine);ov.classList.toggle("nostrip",G.phase!="play");ov.classList.toggle("dark",s=="accuse"||s=="verdict");
    const fill=()=>{st.className="stage "+o.c;st.innerHTML=o.side!=null?`<div>${o.h}<div class="live">${o.live}</div></div><div class="side">${o.side}</div>`:o.h+`<div class="live">${o.live||""}</div>`;live0=o.live;side0=o.side};
    if(o.k!=k0){const had=k0!=null;k0=o.k;clearTimeout(tm);if(had){st.classList.add("off");tm=setTimeout(fill,380*E.SP.v)}else fill()}
    else if(!st.classList.contains("off")){if(o.live!=live0&&st.querySelector(".live"))st.querySelector(".live").innerHTML=live0=o.live||"";if(o.side!=side0&&st.querySelector(".side"))st.querySelector(".side").innerHTML=side0=o.side}
    const nk=G.gid+G.players.map(p=>p.tok).join();if(nk!=sk){sk=nk;strip.innerHTML=G.players.map(p=>`<div class="med">${face(p.s)}<b>${esc(p.name)}</b></div>`).join("")}
    [...strip.children].forEach((m,i)=>{const p=G.players[i];m.classList.toggle("on",i==G.turn);m.classList.toggle("out",!!p.out);const o=["refute","after"].includes(s)&&G.sug?G.sug.pass.indexOf(i):-1;m.classList.toggle("no",o>=0);if(o>=0)m.style.setProperty("--o",o);m.classList.toggle("w",s=="refute"&&!!G.sug?.wait.includes(i))});
    const c=(E.human()?`<button data-a="skip" aria-label="Sırayı geç" title="Bekleneni geç">${I.skip}</button>`:"")+(G.phase=="play"&&G.demo?`<button data-a="ff" aria-label="Hızlandır" aria-pressed="${E.SP.v<1}">${I.ff}</button>`:"")+`<button data-a="snd" aria-label="Ses">${Snd.on?I.snd:I.mute}</button>`+(G.demo?"":`<button data-a="fs" aria-label="Tam ekran">${I.fs}</button>`)+(G.phase!="lobby"||!G.demo&&G.players.length?`<button data-a="new" aria-label="${G.phase=="lobby"?"Yeni oda aç":"Oyunu bitir"}" title="${G.phase=="lobby"?"Yeni oda aç":"Oyunu bitir"}">${I.x}</button>`:"");if(c!=ctl0)ctl.innerHTML=ctl0=c;
    const sn=[G.gid,G.phase,s,G.round].join();if(sn!=snd){const had=snd;snd=sn;if(had){if(s=="open")Snd.bell();if(s=="intro")Snd.turn();if(s=="rolling")Snd.dice();if(s=="scene")Snd.card();if(s=="after"&&G.sug.refs.length)Snd.card(1);if(s=="accuse")Snd.sus();if(s=="verdict")Snd.bad();if(G.phase=="end")Snd.win()}}
    scene?.sync(G)}
  let armed=0;
  el.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const a=b.dataset.a,G=E.G;
    if(b.dataset.opt)E.setOpt({[b.dataset.opt]:b.dataset.opt=="sure"?+b.dataset.v:b.dataset.v});
    if(a=="start")E.start();if(a=="bot")E.addBot();if(a=="unbot")E.dropBot();if(a=="again")E.again();
    if(a=="skip"&&E.human())E.auto();if(a=="snd")Snd.toggle();if(a=="ff")E.SP.v=E.SP.v<1?1:.35;
    if(a=="new"){if(Date.now()-armed>2500){armed=Date.now();b.style.background="#c8402f";setTimeout(()=>b.style.background="",2500);return}if(G.phase=="lobby"&&!G.demo){store.set(HK,null);return location.reload()}E.again()}
    if(a=="fs"){(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.())?.catch?.(()=>{});return}
    E.commit()});
  setInterval(()=>{const G=E.G,bar=$(".bar");if(!G||G.phase!="play")return bar.style.width=0;
    if(G.dl){const left=G.dl-Date.now();bar.style.width=E.human()&&G.opt.sure?Math.max(0,left/G.span*100)+"%":0;if(left<=0){E.auto();E.commit()}}else bar.style.width=0},120);
  return draw}

// ---------- Telefon ----------
function Phone(el,send){
  let P=null,V=null,tab="oyun",sel={},acc=false,name=store.get("yali-name")||"",sent=false,gone=false,notes={},open=-1,fresh1=false,al=false,nk="",phase="",vk="",last="";
  const note=c=>{const n=notes[c];return typeof n=="number"?{m:n,p:{},t:""}:n||{m:0,p:{},t:""}}, setN=(c,o)=>{notes[c]={...note(c),...o};store.set(nk,notes)};
  const held=c=>Object.values(note(c).p).includes(2),mark=c=>note(c).m||(held(c)?1:0); // birinde olduğu işaretlenen kart çözüm olamaz
  const denied=(c,j)=>P.log.some(l=>l.pass?.includes(j)&&(l.s==c||wc(l.w)==c||rc(l.r)==c));
  const known=c=>V.hand.includes(c)||V.seen.some(x=>x.c==c)||mark(c)==1;
  const tile=(k,i,c,x={})=>`<button class="t ${x.c||""} ${x.k!==false&&V&&known(c)?"known":""}" data-sel="${k}" data-i="${i}" aria-pressed="${sel[k]===i}" ${x.d?"disabled":""}>${art(c)}<b>${c<NS?first(c):ALL[c]}</b>${x.t?`<em>${x.t}</em>`:""}</button>`;
  const pc=(c,x="",t="div")=>`<${t} class="pc" ${x}>${art(c)}<b>${ALL[c]}</b></${t}>`;
  const hand=()=>`<div class="hand">${V.hand.map(c=>`<div class="pc sm">${art(c)}<b>${c<NS?first(c):ALL[c]}</b></div>`).join("")}</div>`;
  const sus=()=>`<div class="g4">${S.map((_,i)=>tile("s",i,i)).join("")}</div>`,wea=()=>`<div class="g4">${W.map((_,i)=>tile("w",i,wc(i))).join("")}</div>`;
  const accBtn='<button class="go q" data-acc="1">Çözdüm</button>';
  function lobby(){
    if(!P)return["w"+gone,`<div class="wt"><h2>${gone?"Oda kapalı":"Bağlanıyor"}</h2>${gone?"<p>QR'ı yeniden okut</p>":""}</div>`];
    if(P.phase!="lobby")return["wx","<div class='wt'><h2>Oyun sürüyor</h2><p>Sonraki elde katıl</p></div>"];
    const tk=P.players.map(p=>p.s);if(tk.length>=MAX)return["wf","<div class='wt'><h2>Oda dolu</h2></div>"];if(tk.includes(sel.me))delete sel.me;
    return["join",`<h2>Sen kimsin?</h2><input id="pname" aria-label="Adın" placeholder="Adın" maxlength="12" autocomplete="off" value="${esc(name)}"><div class="g4">${S.map((_,i)=>tile("me",i,i,{d:tk.includes(i),k:false})).join("")}</div><button class="go" data-t="join" ${sent?"disabled":""}>Katıl</button>`]}
  function game(){
    const n=P.players,me=n[V.i],mine=P.turn==V.i,s=P.sub,cur=n[P.turn];
    if(P.phase=="lobby"){const bots=n.filter(p=>p.bot).length;if(!me.host)return["lw",`<div class="wt">${face(me.s)}<h2>${esc(me.name)}</h2><p>${n.length} kişi hazır</p></div>`];
      return["ls",`<h2>${n.length} kişi</h2>${settings(P.opt)}<p class="note">${P.opt.mode=="klasik"?"Kare kare ilerle, tek kişi kart gösterir":"Odadan odaya geç, herkes kart gösterir"}</p><div class="step"><button data-t="unbot" aria-label="Bot çıkar">−</button><b>${bots} bot</b><button data-t="bot" aria-label="Bot ekle">+</button></div><button class="go" data-t="start" ${n.length<MIN?"disabled":""}>${n.length<MIN?`En az ${MIN} kişi`:"Başlat"}</button>`]}
    if(P.phase=="end")return["end",`<h2>${P.win==V.i?"Sen çözdün!":P.win<0?"Katil kaçtı":esc(n[P.win].name)+" çözdü"}</h2><div class="g3">${pc(P.sol[0])}${pc(wc(P.sol[1]))}${pc(rc(P.sol[2]))}</div><button class="go" data-t="again">Tekrar</button>`];
    if(V.ask)return["ask"+P.round,`<h2>Hangisini göstereceksin?</h2><div class="g${V.ask.length>1?V.ask.length:2}">${V.ask.map(c=>pc(c,`data-show="${c}"`,"button")).join("")}</div>`];
    if(mine&&!me.out){
      if(acc&&["roll","pick","ask","after"].includes(s))return["acc",`<h2>Kim, neyle, nerede?</h2><p class="note">Yanlışsa elenirsin</p>${sus()}${wea()}<div class="g3">${R.map((_,i)=>tile("r",i,rc(i))).join("")}</div><div class="row"><button class="go q" data-acc="">Vazgeç</button><button class="go r" data-t="accuse" ${[sel.s,sel.w,sel.r].some(x=>x==null)?"disabled":""}>Suçla</button></div>`];
      if(s=="roll")return["roll"+P.round,`<button class="roll" data-t="roll"><span>${P.opt.mode=="klasik"?die(5)+die(2):die(5)}</span><b>Zar at</b></button>${hand()}${accBtn}`];
      if(s=="pick"){const t=P.dice.reduce((a,b)=>a+b,0),kl=P.opt.mode=="klasik";
        return["pick"+P.round,`<div class="dc">${P.dice.map(die).join("")}<h2>Nereye?</h2></div><div class="map">${R.map((_,r)=>{const here=r==me.at,far=here?0:kl?route(me.at,r).length-1-t:hops(me.at,r)-t;return tile("r",r,rc(r),{c:(here?"mine ":"")+(far>0?"far":""),d:here?!me.pulled:!kl&&far>0,t:kl&&far>0?"+"+far:""})}).join("")}</div>${sel.r==null?"":`<button class="go" data-t="move">${sel.r===me.at?"Burada kal":"Git"}</button>`}`]}
      if(s=="ask")return["say"+P.round,`<h2>${R[me.at]}: kim, neyle?</h2>${sus()}${wea()}<button class="go" data-t="ask" ${sel.s==null||sel.w==null?"disabled":""}>Sor</button>`];
      if(s=="after")return["got"+P.round,V.got?.length?`<h2>Sana gösterilen</h2><div class="g${Math.min(3,Math.max(2,V.got.length))}">${V.got.map(x=>`<div class="pc">${art(x.c)}<b>${ALL[x.c]}</b><small>${esc(n[x.by].name)}</small></div>`).join("")}</div><div class="row">${accBtn}<button class="go" data-t="end">Bitir</button></div>`:`<div class="wt"><h2>Kimse çürütemedi</h2></div><div class="row">${accBtn}<button class="go" data-t="end">Bitir</button></div>`]}
    const w=P.sug&&s=="refute"&&P.sug.wait.length?n[P.sug.wait[0]]:cur;
    return["w"+P.turn+s,cur?`<div class="wt">${face(w.s)}<h2>${me.out?"Elendin":mine?"":esc(w.name)}</h2></div>${hand()}`:`<div class="wt"><h2>Kartların</h2></div>${hand()}`]}
  function book(){const own=c=>{const x=V.seen.find(x=>x.c==c);return V.hand.includes(c)?V.i:x?x.by:-1};
    return["book",[[0,"Kim"],[1,"Neyle"],[2,"Nerede"]].map(([k,t])=>`<div><h3>${t}</h3><div class="g${k==2?3:4}">${ALL.map((_,c)=>c).filter(c=>kind(c)==k).map(c=>{const by=own(c),n=note(c),pp=by>=0?[]:Object.entries(n.p).filter(e=>e[1]<3).sort((a,b)=>b[1]-a[1]).slice(0,3);
      return `<button class="t ${by>=0?"k":"n"+mark(c)}" data-n="${c}">${by>=0?`<i class="by">${face(P.players[by].s)}</i>`:pp.length?`<span class="pp">${pp.map(([j,v])=>`<i class="v${v}">${face(P.players[j].s)}</i>`).join("")}</span>`:""}${n.t?'<span class="nt">✎</span>':""}${art(c)}<b>${c<NS?first(c):ALL[c]}</b></button>`}).join("")}</div></div>`).join("")+`<div><h3><label for="gnote">Notlar</label></h3><textarea id="gnote" maxlength="600">${esc(notes.g||"")}</textarea></div>`,open>=0?sheet(open,own(open)):""]}
  function sheet(c,by){const n=note(c),m=mark(c);
    return `<div class="sheet ${fresh1?"new":""}" data-shut="1"><div role="dialog" aria-label="${ALL[c]}"><div class="sh">${art(c)}<h2>${ALL[c]}</h2><button data-shut="1" aria-label="Kapat">${I.x}</button></div>
      ${by>=0?`<p class="note">${by==V.i?"Bu kart sende":esc(P.players[by].name)+" gösterdi"}</p>`:`<div class="seg">${["Boş","Değil","Belki","Bu!"].map((l,i)=>`<button data-m="${i}" aria-pressed="${m==i}">${l}</button>`).join("")}</div>
      <div><h3>Kimde?</h3><div class="pls">${P.players.map((p,j)=>j==V.i?"":`<button class="v${n.p[j]||0} ${denied(c,j)?"au":""}" data-pl="${j}" aria-label="${esc(p.name)}: ${["işaret yok","olabilir","onda","onda değil"][n.p[j]||0]}">${face(p.s)}${esc(p.name)}</button>`).join("")}</div></div><p class="note">? olabilir · ✓ onda · ✕ onda değil</p>`}
      <input id="cnote" aria-label="Not" placeholder="Not ekle" maxlength="60" autocomplete="off" value="${esc(n.t)}"></div></div>`}
  function past(){return["past"+P.log.length,P.log.length?`<div class="hl">${P.log.map(l=>`<div class="hr ${l.acc?"bad":""}"><span class="f">${face(P.players[l.by].s)}</span><s></s>${art(l.s)}${art(wc(l.w))}${art(rc(l.r))}<s></s>${l.acc?"<b>✕</b>":l.who.length?l.who.map(j=>`<span class="f">${face(P.players[j].s)}</span>`).join(""):"<b>?</b>"}${l.pass?.length?l.pass.map(j=>`<span class="f ps">${face(P.players[j].s)}</span>`).join(""):""}</div>`).join("")}</div>`:'<div class="wt"><h2>Henüz soru yok</h2></div>']}
  function draw(){
    let k,h,nav="",sh="";
    if(!V||!P||!P.players[V.i])[k,h]=lobby();
    else{if(nk!="yali-n-"+V.gid){nk="yali-n-"+V.gid;notes=store.get(nk)||{};tab="oyun";open=-1}
      const f=[P.gid,P.phase,P.round,P.sub,!!V.ask].join();if(f!=phase){phase=f;al=false;sel={};acc=false;sent=false;
        if(V.ask||P.turn==V.i&&["roll","pick","ask"].includes(P.sub)&&!P.players[V.i].out){if(tab=="oyun")al=false;else if(tab=="gecmis")tab="oyun";else al=true;try{navigator.vibrate?.(120)}catch{}}}
      [k,h,sh=""]=P.phase!="play"||tab=="oyun"?game():tab=="defter"?book():past();
      if(P.phase=="play")nav=`<nav>${[["oyun","Oyun",I.play],["defter","Defter",I.book],["gecmis","Geçmiş",I.hist]].map(([a,b,c])=>`<button class="${al&&a=="oyun"?"al":""}" data-tab="${a}" aria-label="${b}" aria-pressed="${tab==a}">${c}</button>`).join("")}</nav>`}
    const all=h+nav+sh;fresh1=false;if(all==last)return;last=all;
    const ip=document.activeElement,ty=ip&&el.contains(ip)&&/INPUT|TEXTAREA/.test(ip.tagName)?ip.id:"",ps=ty?ip.selectionStart:0,sc=el.querySelector("main")?.scrollTop||0;
    el.innerHTML=`<main class="${k!=vk?"in":""}">${h}</main>${nav}${sh}`;if(k==vk)el.querySelector("main").scrollTop=sc;vk=k;
    if(ty){const i=document.getElementById(ty);if(i){i.focus({preventScroll:true});i.setSelectionRange(ps,ps)}}}
  el.addEventListener("input",e=>{if(e.target.id=="pname"){name=e.target.value;store.set("yali-name",name)}if(e.target.id=="cnote")setN(open,{t:e.target.value});if(e.target.id=="gnote"){notes.g=e.target.value;store.set(nk,notes)}});
  el.addEventListener("click",e=>{if(e.target.classList.contains("sheet")){open=-1;return draw()}const b=e.target.closest("button");if(!b||b.disabled)return;const d=b.dataset;
    if(d.shut)open=-1;else if(d.m)setN(open,{m:+d.m});else if(d.pl){const p={...note(open).p};p[d.pl]=((p[d.pl]||0)+1)%4;setN(open,{p})}
    else if(d.sel)sel[d.sel]=+d.i;else if(d.tab){tab=d.tab;open=-1;if(tab=="oyun")al=false}else if(d.acc!=null){acc=!!d.acc;sel={}}
    else if(d.n){open=+d.n;fresh1=true}
    else if(d.opt)return send({t:"opt",[d.opt]:d.opt=="sure"?+d.v:d.v});
    else if(d.show){el.querySelectorAll("[data-show]").forEach(x=>x.disabled=true);return send({t:"show",c:+d.show})}
    else if(d.t){const m={t:d.t,s:sel.s,w:sel.w,r:sel.r};
      if(d.t=="join"){m.name=name;m.s=sel.me??-1;sent=true;setTimeout(()=>{if(!V){sent=false;draw()}},6000)}
      if(!["bot","unbot"].includes(d.t)){b.disabled=true;last=""}return send(m)}
    draw()});
  return(p,v,g)=>{P=p;V=v;gone=!!g;draw()}}

// ---------- Açılış ----------
const app=document.getElementById("app"),HK="yali3-host",ME="benimtelefonum00";
const saved=demo=>{const g=store.get(HK);return g&&g.demo===demo&&Date.now()-g.at<6*36e5?g:null};
const resume=()=>{if(E.G.phase=="play"&&E.G.dl)E.G.dl=Date.now()+1500};
if(!DB){
  app.innerHTML=`<div class="demo"><div class="tv"></div><div class="ph"></div></div>`;
  E.setG(saved(true)||E.fresh(true));resume();
  const draw=TV(app.querySelector(".tv")),ph=Phone(app.querySelector(".ph"),a=>{E.act(ME,a);if(a.t=="join")while(E.G.players.length<MIN){E.addBot();E.commit()}});
  E.hook(()=>{store.set(HK,E.G);draw();const i=E.G.players.findIndex(p=>p.tok==ME);ph(E.pub(),i<0?null:E.priv(i))});E.commit();
}else if(ROOM){
  app.innerHTML=`<div class="ph solo"></div>`;
  const all=store.get("yali-tok")||{},tok=all[ROOM]||(all[ROOM]=rid(16));store.set("yali-tok",all);let P=null,V=null;
  const ph=Phone(app.firstChild,async a=>{for(let k=0;k<4;k++){try{if((await fetch(url(`${ROOM}/in`),{method:"POST",body:JSON.stringify(JSON.stringify({tok,a}))})).ok)return}catch{}await new Promise(r=>setTimeout(r,800))}});
  const upd=g=>{if(P&&V&&P.n!=V.n)return;ph(P,V,g)}; // genel ve gizli durum ayrı kanaldan gelir, aynı hamleye ait olmadan çizme
  listen(`${ROOM}/pub`,(_,d)=>{P=d?JSON.parse(d):null;upd(!d)});listen(`${ROOM}/priv/${tok}`,(_,d)=>{V=d?JSON.parse(d):null;upd(false)});ph(null,null);
}else{
  app.innerHTML=`<div class="full"><div class="tv"></div></div>`;E.setG(saved(false)||E.fresh(false));resume();
  const done=new Set();
  const open=()=>{const c=E.G.code,link=location.origin+location.pathname+"?oda="+c;
    if(window.qrcode){const q=qrcode(0,"M");q.addData(link);q.make();qrSvg=q.createSvgTag({cellSize:4,margin:0,scalable:true})}else qrSvg=`<p style="color:#222;text-shadow:none">${esc(link)}</p>`;
    const eat=(k,raw)=>{if(done.has(k)||!raw)return;done.add(k);fetch(url(`${c}/in/${k}`),{method:"DELETE"}).catch(()=>{});let m;try{m=JSON.parse(raw)}catch{return}if(/^[a-z0-9]{16}$/.test(m?.tok))E.act(m.tok,m.a)};
    listen(`${c}/in`,(path,d)=>{if(!d)return;if(path=="/")Object.keys(d).sort().forEach(k=>eat(k,d[k]));else eat(path.slice(1),d)});
    const draw=TV(app.querySelector(".tv"));
    E.hook(()=>{store.set(HK,E.G);put(`${c}/pub`,E.pub());E.G.players.forEach((p,i)=>p.bot||put(`${c}/priv/${p.tok}`,E.priv(i)));draw()});E.commit()};
  const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/qrcode-generator@2.0.4/dist/qrcode.js";s.onload=s.onerror=open;document.head.append(s);
  const wake=()=>navigator.wakeLock?.request("screen").catch(()=>{});wake();document.addEventListener("visibilitychange",()=>document.hidden||wake());
}
