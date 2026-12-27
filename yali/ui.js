// Bağlantı, TV katmanı, telefon ekranı ve açılış
import * as E from './engine.js?v=14';
import {art,face,die,I} from './art.js?v=14';
import {Zarf} from './zarf.js?v=14';
const {S,W,R,ALL,NS,NW,MIN,MAX,wc,rc,kind,route,hops,rid}=E;

// Sitede çok telefonlu oyun, site dışında (yapıtta) botlarla tek cihazda deneme modu
const LIVE=location.hostname=="alperraykut.github.io"||!!window.__live;

const esc=t=>String(t).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const first=i=>S[i].split(" ")[1];

const PAIR=(new URLSearchParams(location.search).get("tv")||"").replace(/[^A-Za-z0-9]/g,"");
const pin=u=>{let h=7;for(const c of u)h=(h*31+c.charCodeAt(0))>>>0;return String(h%9000+1000)}; // iki ekranda aynı çıkan 4 haneli eşleşme kodu
const ROOM=(new URLSearchParams(location.search).get("oda")||"").toUpperCase().replace(/[^A-Z]/g,"");

// ---------- Ses: hepsi tarayıcıda üretilir ----------
const Snd=(()=>{let c,out,on=store.get("yali-ses")!==false,nb;
  let windOn=false,winds=false;const startWind=()=>{if(winds)return;winds=true;const w=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),l=c.createOscillator(),lg=c.createGain();w.buffer=nb;w.loop=true;f.type="bandpass";f.frequency.value=380;f.Q.value=1.4;g.gain.value=.05;l.frequency.value=.09;lg.gain.value=170;l.connect(lg).connect(f.frequency);w.connect(f).connect(g).connect(out);w.start();l.start()};
  const boot=()=>{if(!c)try{c=new (window.AudioContext||webkitAudioContext)();out=c.createGain();out.gain.value=on?.5:0;out.connect(c.destination);
      nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
      if(windOn)startWind()}catch{c=null}
    if(c?.state=="suspended")c.resume()};
  addEventListener("pointerdown",boot);addEventListener("touchend",boot);document.addEventListener("visibilitychange",()=>{if(!document.hidden&&c)c.resume().catch(()=>{})});
  const tone=(f,t,d,v=.2,type="sine")=>{if(!c)return;const o=c.createOscillator(),g=c.createGain(),s=c.currentTime+t;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(v,s+.02);g.gain.exponentialRampToValueAtTime(.001,s+d);o.connect(g).connect(out);o.start(s);o.stop(s+d)};
  const hit=(t,fr,d,v)=>{if(!c)return;const b=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),s=c.currentTime+t;b.buffer=nb;f.type="bandpass";f.frequency.value=fr;f.Q.value=5;g.gain.setValueAtTime(v,s);g.gain.exponentialRampToValueAtTime(.001,s+d);b.connect(f).connect(g).connect(out);b.start(s,Math.random());b.stop(s+d)};
  return{get on(){return on},toggle(){on=!on;store.set("yali-ses",on);if(out)out.gain.value=on?.5:0},
    step(){hit(0,900,.07,.5)},dice(){for(let i=0;i<9;i++)hit(.1+i*i*.021,1500+Math.random()*1200,.08,1.1-i*.09)},
    bell(){for(let i=0;i<4;i++)for(const [f,v] of [[220,.2],[523,.1],[659,.05]])tone(f,i*1.5,2.6,v)},
    turn(){tone(392,0,.6,.09,"triangle");tone(587,.13,.9,.09,"triangle")},
    card(n=3,g=.7){for(let i=0;i<n;i++){hit(i*g+.1,600,.16,.6);tone([146.8,174.6,207.7][i%3],i*g+.12,1.6,.16,"triangle")}},
    sus(){for(let i=0;i<9;i++){const t=i*.72-(i>5?(i-5)*.12:0);tone(58,t,.22,.5);tone(52,t+.17,.24,.34)}[196,247,294].forEach((f,i)=>tone(f,.4+i*1.5,6-i*1.5,.035,"triangle"));tone(98,0,6.6,.1,"triangle")},
    bad(){tone(110,0,1.6,.3,"sawtooth");tone(116,0,1.6,.3,"sawtooth");hit(0,200,.4,2)},
    win(){[262,330,392,523,659,784].forEach((f,i)=>tone(f,i*.14,2.2,.16,"triangle"));for(let i=0;i<9;i++){hit(1.6+i*.75,90,.9,2.2);hit(1.75+i*.75,2600,.5,.35)}},lost(){this.card(3,1.4)},
    wind(){windOn=true;if(c)startWind()},
    slide(k=0,v=1){hit(0,k?1500:2600,k?.3:.12,.5*v)},riffle(n=14,d=.024){for(let i=0;i<n;i++)hit(i*d,2200+Math.random()*1500,.035,.55)},
    thump(){tone(72,0,.35,.7);hit(0,240,.18,1.8)},crack(){hit(0,3200,.06,1.6);hit(.05,1700,.1,1.2);hit(.11,2600,.05,.8)},creak(){for(let i=0;i<16;i++)hit(i*.05+Math.random()*.02,420+i*38,.05,.55)},beat(){tone(58,0,.22,.55);tone(52,.17,.24,.36)},
    ring(){[[880,0],[1175,.16],[1568,.32],[880,.62],[1175,.78],[1568,.94]].forEach(([f,t])=>{tone(f,t,.3,.55,"triangle");tone(f*2,t,.18,.16)})}}})();

// ---------- TV ----------
let qrSvg="",gate=null; // gate: oda henüz açılmadıysa {b: düğme, m: mesaj}
const cd=c=>`<div class="cd">${art(c)}<b>${ALL[c]}</b></div>`;
const three=o=>`<div class="cards">${cd(o.s)}${cd(wc(o.w))}${cd(rc(o.r))}</div>`;
const seg=(o,k,list)=>`<div class="seg">${list.map(([v,l])=>`<button data-opt="${k}" data-v="${v}" aria-pressed="${o[k]==v}">${l}</button>`).join("")}</div>`;
const settings=o=>seg(o,"mode",[["klasik","Klasik"],["hizli","Hızlı"]])+seg(o,"sure",[[0,"Süresiz"],[60,"60 sn"],[120,"120 sn"]]);
function stage(G){ // {k: sahne anahtarı, c: sınıf, h: içerik, live: sahne değişmeden güncellenen kısım}
  const n=G.players,s=G.sub,p=n[G.turn];
  if(G.phase=="lobby"){const seats=Array.from({length:MAX},(_,i)=>n[i]?`<div class="seat">${face(n[i].s)}<b>${esc(n[i].name)}</b></div>`:G.demo?"":`<div class="seat"><i></i><b>&nbsp;</b></div>`).join("");
    if(G.demo)return{k:"lob",c:"title",h:"<h1>Yalıda Gece Yarısı</h1>",live:`<div class="seats">${seats}</div>`};
    if(gate)return{k:"gate",c:"lob",h:"<h1>Yalıda Gece Yarısı</h1>",live:"",side:`<div class="set">${gate.q?`<div class="qr">${gate.q}</div><div class="code">${gate.c}</div>`:""}${gate.m?`<p class="gm">${gate.m}</p>`:""}${gate.b?`<button class="big" data-a="gate">${gate.b}</button>`:""}</div>`};
    return{k:"lob"+G.code,c:"lob",h:"<h1>Yalıda Gece Yarısı</h1>",live:`<div class="seats">${seats}</div>`,side:`<div class="qr">${qrSvg}</div><div class="code">${G.code}</div><div class="set">${settings(G.opt)}<div class="seg"><button data-a="unbot">− Bot</button><button data-a="bot">+ Bot</button></div><button class="big" data-a="start" ${n.length<MIN?"disabled":""}>${n.length<MIN?`${n.length} / ${MIN}`:"Başlat"}</button></div>`}}
  if(G.phase=="end")return{k:"end",c:"three endc "+(G.win<0?"slow":"won"),h:`<div class="bst">${three({s:G.sol[0],w:G.sol[1],r:G.sol[2]})}</div><h1>${G.win<0?"Katil kaçtı":esc(n[G.win].name)+" çözdü"}</h1><button class="big" data-a="again">Tekrar</button>`};
  const id=s+G.round;
  if(s=="open")return{k:id,c:"pill",h:""};
  if(s=="intro")return{k:"who"+G.round,c:"low",h:`<div class="who">${face(p.s)}<h2>${esc(p.name)}</h2></div>`};
  if(s=="roll")return{k:"who"+G.round,c:"low",h:`<div class="who">${face(p.s)}<h2>${esc(p.name)}</h2></div>`};
  if(s=="pick")return{k:id,c:"sumc",h:`<div class="sumd">${E.total()}</div>`};
  if(s=="walk")return{k:id,c:"pill goal",h:`<h2>${R[G.goal]}</h2>`};
  if(s=="scene")return{k:id,c:"three",h:three(G.sug)};
  if(s=="refute"||s=="after"){const g=G.sug,done=s=="after";
    return{k:(done?"a":"r")+G.round,c:"sm",h:three(g),live:done&&!g.refs.length?`<div class="mid"><h2>Kimse çürütemedi</h2></div>`:done?`<div class="mid">${g.refs.map((j,i)=>`<div class="back" style="animation-delay:${i*.35}s">${face(n[j].s)}</div>`).join("")}</div>`:""}}
  if(s=="accuse")return{k:id,c:"three acc slow",h:`${three(G.ver)}<h1>${esc(p.name)} suçluyor</h1>`};
  if(s=="zarf")return{k:"z"+G.round,c:"sm",h:three(G.ver)};
  if(s=="verdict")return{k:"z"+G.round,c:"sm",h:three(G.ver),live:`<div class="stamp"><b>Yanlış</b></div>`};
  return{k:id,c:"",h:""}}
function TV(el,X={}){
  Snd.wind();
  el.innerHTML=`<canvas></canvas><div class="ov"><div class="vig"></div><i class="bar"></i><div class="zf"></div><div class="stage"></div><div class="strip"></div><div class="kn"></div><button class="rq" data-a="qr" hidden></button><div class="shm" hidden>${[["acilis","Açılış"],["dogru","Doğru bildi"],["yanlis","Yanlış bildi"],["kimse","Kimse bilemedi"]].map(([k,t])=>`<button data-show="${k}">${t}</button>`).join("")}</div><div class="ctl"></div></div>`;
  const $=q=>el.querySelector(q),ov=$(".ov"),st=$(".stage"),strip=$(".strip"),ctl=$(".ctl");let k0=null,live0="",side0="",sk="",tm=0,snd="",scene=null,ctl0="",kn0="";const zf=window.__zf=Zarf($(".zf"),Snd);
  import('./scene.js?v=14').then(m=>document.fonts.load('40px "Yeseva One"').catch(()=>{}).then(()=>{scene=window.__scene=m.createScene($("canvas"),{onStep:()=>Snd.step(),low:innerWidth<700,manual:window.__manual});scene.sync(E.G)})).catch(e=>console.warn("3D açılamadı",e));
  function draw(){const G=E.G,o=stage(G),s=G.sub,cine=["scene","accuse","zarf","verdict","open"].includes(s)&&G.phase=="play"||G.phase=="end";
    ov.classList.toggle("cine",cine);ov.classList.toggle("nostrip",G.phase!="play");ov.classList.toggle("dark",s=="verdict");ov.classList.toggle("sus",s=="accuse"||s=="zarf");ov.classList.toggle("clr",s=="rolling"||s=="pick");
    const fill=()=>{st.className="stage "+o.c;st.innerHTML=o.side!=null?`<div>${o.h}<div class="live">${o.live}</div></div><div class="side">${o.side}</div>`:o.h+`<div class="live">${o.live||""}</div>`;live0=o.live;side0=o.side};
    if(o.k!=k0){const had=k0!=null;k0=o.k;clearTimeout(tm);if(had){st.classList.add("off");tm=setTimeout(fill,380*E.SP.v)}else fill()}
    else if(!st.classList.contains("off")){if(o.live!=live0&&st.querySelector(".live"))st.querySelector(".live").innerHTML=live0=o.live||"";if(o.side!=side0&&st.querySelector(".side"))st.querySelector(".side").innerHTML=side0=o.side}
    const nk=G.gid+G.players.map(p=>p.tok).join();if(nk!=sk){sk=nk;strip.innerHTML=G.players.map(p=>`<div class="med">${face(p.s)}<b>${esc(p.name)}</b></div>`).join("")}
    [...strip.children].forEach((m,i)=>{const p=G.players[i];m.classList.toggle("on",i==G.turn);m.classList.toggle("out",!!p.out);const o=["refute","after"].includes(s)&&G.sug?G.sug.pass.indexOf(i):-1;m.classList.toggle("no",o>=0);if(o>=0)m.style.setProperty("--o",o);m.classList.toggle("w",s=="refute"&&!!G.sug?.wait.includes(i))});
    const c=(E.human()||s=="open"&&G.phase=="play"?`<button data-a="skip" aria-label="Sırayı geç" title="Bekleneni geç">${I.skip}</button>`:"")+(G.demo?`<button data-a="show" aria-label="Sahneler" title="Sahneleri izle"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 9h18v11H3z"/><path d="M3 7.6 19.8 3l.8 3L3.8 10.500z"/><path d="M10 11.500l5 3-5 3z" fill="#0a1226"/></svg></button>`:"")+(G.phase=="play"&&G.demo?`<button data-a="ff" aria-label="Hızlandır" aria-pressed="${E.SP.v<1}">${I.ff}</button>`:"")+`<button data-a="snd" aria-label="Ses">${Snd.on?I.snd:I.mute}</button>`+(!G.demo&&!gate&&G.phase!="lobby"?`<button data-a="qr" aria-label="Geri dönüş QR kodu" title="Oyundan düşen bu QR ile döner">${I.qr}</button>`:"")+(G.demo?"":`<button data-a="fs" aria-label="Tam ekran">${I.fs}</button>`)+(G.phase!="lobby"||!G.demo&&!gate?`<button data-a="new" aria-label="${G.phase=="lobby"?"Odayı kapat":"Oyunu bitir"}" title="${G.phase=="lobby"?"Odayı kapat":"Oyunu bitir"}">${I.x}</button>`:"");if(c!=ctl0)ctl.innerHTML=ctl0=c;
    const kh=(X.knocks?.()||[]).slice(0,2).map(k=>`<div>${face(k.s)}<span><b>${esc(k.name)}</b>${k.back?"geri dönüyor":"katılmak istiyor"}</span><button data-ok="${k.u}" aria-label="İzin ver">✓</button><button data-no="${k.u}" aria-label="Reddet">✕</button></div>`).join("");if(kh!=kn0)$(".kn").innerHTML=kn0=kh;
    const sn=[G.gid,G.phase,s,G.round].join();if(sn!=snd){const had=snd;snd=sn;if(had){if(s=="open")Snd.bell();if(s=="intro")Snd.turn();if(s=="rolling")Snd.dice();if(s=="scene")Snd.card();if(s=="after"&&G.sug.refs.length)Snd.card(1);if(s=="accuse")Snd.sus();if(s=="verdict")Snd.bad();if(G.phase=="end")G.win<0?Snd.lost():Snd.win()}}
    zf.sync(G);scene?.sync(G)}
  let armed=0,qt=0,kept=null; // kept: sahne izlenirken bekletilen gerçek oyun
  const watch=k=>{kept??={g:JSON.stringify(E.G),t:Date.now()};E.show(k);E.commit()},leave=()=>{const g=JSON.parse(kept.g);if(g.dl)g.dl+=Date.now()-kept.t;kept=null;E.setG(g);E.commit()};
  el.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const a=b.dataset.a,G=E.G,sm=$(".shm");if(a=="show"){sm.hidden=!sm.hidden;return}sm.hidden=true;if(b.dataset.show)return watch(b.dataset.show);if(G.show&&(a=="new"||a=="again"))return leave();if(a=="qr"){const q=$(".rq");clearTimeout(qt);if(q.hidden){q.innerHTML=`<div class="qr">${qrSvg}</div><b>${G.code}</b><span>Oyundan düşen okutsun</span>`;q.hidden=false;qt=setTimeout(()=>q.hidden=true,60000)}else q.hidden=true;return}if(a=="gate")return X.gate();if(b.dataset.ok)return X.answer(b.dataset.ok,true);if(b.dataset.no)return X.answer(b.dataset.no,false);
    if(b.dataset.opt)E.setOpt({[b.dataset.opt]:b.dataset.opt=="sure"?+b.dataset.v:b.dataset.v});
    if(a=="start")E.start();if(a=="bot")E.addBot();if(a=="unbot")E.dropBot();if(a=="again")E.again();
    if(a=="skip"&&(E.human()||G.phase=="play"&&G.sub=="open"))E.auto();if(a=="snd")Snd.toggle();if(a=="ff")E.SP.v=E.SP.v<1?1:.35;
    if(a=="new"){if(Date.now()-armed>2500){armed=Date.now();b.style.background="#c8402f";setTimeout(()=>b.style.background="",2500);return}armed=0;if(G.phase=="lobby"&&!G.demo)return X.close();E.again()}
    if(a=="fs"){(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.())?.catch?.(()=>{});return}
    E.commit()});
  setInterval(()=>{const G=E.G,bar=$(".bar");if(G?.show&&kept&&(G.sub=="intro"||G.phase=="end"&&Date.now()-G.at>9500))return leave();if(!G||G.phase!="play")return bar.style.width=0;
    if(G.dl){const left=G.dl-Date.now();bar.style.width=E.human()&&G.opt.sure?Math.max(0,left/G.span*100)+"%":0;if(left<=0){E.auto();E.commit()}}else bar.style.width=0},120);
  return draw}

// ---------- Telefon ----------
function Phone(el,send,O={}){
  let P=null,V=null,X={},tab="oyun",sel={},acc=false,name=store.get("yali-name")||"",sent=false,gone=false,notes={},open=-1,peek=false,fresh1=false,al=false,back=false,nk="",phase="",vk="",last="";
  const note=c=>{const n=notes[c];return typeof n=="number"?{m:n,p:{},t:""}:n||{m:0,p:{},t:""}}, setN=(c,o)=>{notes[c]={...note(c),...o};save()};
  const held=c=>Object.values(note(c).p).includes(2),mark=c=>note(c).m||(held(c)?1:0); // birinde olduğu işaretlenen kart çözüm olamaz
  const denied=(c,j)=>P.log.some(l=>l.pass?.includes(j)&&(l.s==c||wc(l.w)==c||rc(l.r)==c));
  let st=0;const save=()=>{store.set(nk,notes);if(O.notes){clearTimeout(st);st=setTimeout(()=>O.notes({g:V?.gid,n:notes}),700)}};
  const known=c=>V.hand.includes(c)||V.seen.some(x=>x.c==c)||mark(c)==1;
  const tile=(k,i,c,x={})=>`<button class="t ${x.c||""} ${x.k!==false&&V&&known(c)?"known":""}" data-sel="${k}" data-i="${i}" aria-pressed="${sel[k]===i}" ${x.d?"disabled":""}>${art(c)}<b>${c<NS?first(c):ALL[c]}</b>${x.t?`<em>${x.t}</em>`:""}</button>`;
  const pc=(c,x="",t="div")=>`<${t} class="pc" ${x}>${art(c)}<b>${ALL[c]}</b></${t}>`;
  const hand=()=>`<div class="hand">${V.hand.map(c=>`<div class="pc sm">${art(c)}<b>${c<NS?first(c):ALL[c]}</b></div>`).join("")}</div>`;
  const sus=()=>`<div class="g4">${S.map((_,i)=>tile("s",i,i)).join("")}</div>`,wea=()=>`<div class="g4">${W.map((_,i)=>tile("w",i,wc(i))).join("")}</div>`;
  const accBtn='<button class="go q" data-acc="1">Çözdüm</button>';
  function lobby(){
    if(!P)return["w"+gone,`<div class="wt"><h2>${gone?"Oda kapalı":"Bağlanıyor"}</h2>${gone?"<p>QR'ı yeniden okut</p>":""}</div>`];
    if(X.wait)return["wait",`<div class="wt">${sel.w0!=null?face(sel.w0):""}<h2>İzin bekleniyor</h2><p>Oyun kurucu onaylayınca gireceksin</p></div><button class="go q" data-t="cancel">Vazgeç</button>`];
    const who=P.players.filter(p=>!p.bot),no=X.no?'<p class="gm">Bu istek kabul edilmedi</p>':"";
    if(P.phase!="lobby"||back)return["wx",`<h2>${P.phase!="lobby"?"Oyun sürüyor":"Hangisi sendin?"}</h2>${no}<p class="note">Oyundaysan karakterini seç, kaldığın yerden devam et</p><div class="g4">${who.map(p=>`<button class="t" data-back="${p.s}">${face(p.s)}<b>${esc(p.name)}</b></button>`).join("")}</div>${P.phase=="lobby"?'<button class="go q" data-bk="">Yeni katılıyorum</button>':""}`];
    const tk=P.players.map(p=>p.s);if(tk.length>=MAX)return["wf","<div class='wt'><h2>Oda dolu</h2></div>"+(O.net?'<button class="go q" data-bk="1">Zaten oyundaydım</button>':"")];if(tk.includes(sel.me))delete sel.me;
    return["join",`<h2>Sen kimsin?</h2>${no}<input id="pname" aria-label="Adın" placeholder="Adın" maxlength="12" autocomplete="off" value="${esc(name)}"><div class="g4">${S.map((_,i)=>tile("me",i,i,{d:tk.includes(i),k:false})).join("")}</div><button class="go" data-t="join" ${sent?"disabled":""}>Katıl</button>${O.net&&who.length?'<button class="go q" data-bk="1">Zaten oyundaydım</button>':""}`]}
  function game(){
    const n=P.players,me=n[V.i],mine=P.turn==V.i,s=P.sub,cur=n[P.turn];
    if(P.phase=="lobby"){const bots=n.filter(p=>p.bot).length;if(!me.host)return["lw",`<div class="wt">${face(me.s)}<h2>${esc(me.name)}</h2><p>${n.length} kişi hazır</p></div>`];
      return["ls",`<h2>${n.length} kişi</h2>${settings(P.opt)}<p class="note">${P.opt.mode=="klasik"?"Kare kare ilerle, tek kişi kart gösterir":"Odadan odaya geç, herkes kart gösterir"}</p><div class="step"><button data-t="unbot" aria-label="Bot çıkar">−</button><b>${bots} bot</b><button data-t="bot" aria-label="Bot ekle">+</button></div><button class="go" data-t="start" ${n.length<MIN?"disabled":""}>${n.length<MIN?`En az ${MIN} kişi`:"Başlat"}</button>`]}
    if(P.phase=="end")return["end",`<h2>${P.win==V.i?"Sen çözdün!":P.win<0?"Katil kaçtı":esc(n[P.win].name)+" çözdü"}</h2><div class="g3">${pc(P.sol[0])}${pc(wc(P.sol[1]))}${pc(rc(P.sol[2]))}</div><button class="go" data-t="again">Tekrar</button>`];
    if(V.ask)return["ask"+P.round,`<h2 class="rg">Hangisini göstereceksin?</h2><div class="g${V.ask.length>1?V.ask.length:2}">${V.ask.map(c=>pc(c,`data-show="${c}"`,"button")).join("")}</div>`];
    if(mine&&!me.out){
      if(acc&&["roll","pick","ask","after"].includes(s))return["acc",`<h2>Kim, neyle, nerede?</h2><p class="note">Yanlışsa elenirsin</p>${sus()}${wea()}<div class="g3">${R.map((_,i)=>tile("r",i,rc(i))).join("")}</div><div class="row"><button class="go q" data-acc="">Vazgeç</button><button class="go r" data-t="accuse" ${[sel.s,sel.w,sel.r].some(x=>x==null)?"disabled":""}>Suçla</button></div>`];
      if(s=="roll")return["roll"+P.round,`<button class="roll" data-t="roll"><span>${P.opt.mode=="klasik"?die(5)+die(2):die(5)}</span><b>Zar at</b></button>${hand()}${accBtn}`];
      if(s=="pick"){const t=P.dice.reduce((a,b)=>a+b,0),kl=P.opt.mode=="klasik";
        return["pick"+P.round,`<div class="dc">${P.dice.map(die).join("")}<h2>Nereye?</h2></div><div class="map">${R.map((_,r)=>{const here=r==me.at,far=here?0:kl?route(me.at,r).length-1-t:hops(me.at,r)-t;return tile("r",r,rc(r),{c:(here?"mine ":"")+(far>0?"far":""),d:here?!me.pulled:!kl&&far>0,t:kl&&far>0?"+"+far:""})}).join("")}</div>${sel.r==null?"":`<button class="go" data-t="move">${sel.r===me.at?"Burada kal":"Git"}</button>`}`]}
      if(s=="ask")return["say"+P.round,`<h2>${R[me.at]}: kim, neyle?</h2>${sus()}${wea()}<button class="go" data-t="ask" ${sel.s==null||sel.w==null?"disabled":""}>Sor</button>`];
      if(s=="after")return["got"+P.round,V.got?.length?`<h2>Sana gösterilen</h2><div class="g${Math.min(3,Math.max(2,V.got.length))}">${V.got.map(x=>`<div class="pc">${art(x.c)}<b>${ALL[x.c]}</b><small>${esc(n[x.by].name)}</small></div>`).join("")}</div><div class="row">${accBtn}<button class="go" data-t="end">Bitir</button></div>`:`<div class="wt"><h2>Kimse çürütemedi</h2></div><div class="row">${accBtn}<button class="go" data-t="end">Bitir</button></div>`]}
    if(me.out&&V.sol&&s!="refute")return["out"+(peek?1:0),`<div class="wt">${face(me.s)}<h2>Elendin</h2></div>`+(peek?`<div class="g3">${pc(V.sol[0])}${pc(wc(V.sol[1]))}${pc(rc(V.sol[2]))}</div><p class="note">Sadece sen görüyorsun, belli etme</p>`:"")+`<button class="go q" data-peek="1">${peek?"Kutuyu kapat":"Kutuya bak"}</button>${hand()}`];
    const w=P.sug&&s=="refute"&&P.sug.wait.length?n[P.sug.wait[0]]:cur;
    return["w"+P.turn+s,cur?`<div class="wt">${face(w.s)}<h2>${me.out?"Elendin":mine?"":esc(w.name)}</h2></div>${hand()}`:`<div class="wt"><h2>Kartların</h2></div>${hand()}`]}
  function book(){const own=c=>{const x=V.seen.find(x=>x.c==c);return V.hand.includes(c)?V.i:x?x.by:-1};
    return["book",[[0,"Kim"],[1,"Neyle"],[2,"Nerede"]].map(([k,t])=>`<div><h3>${t}</h3><div class="g${k==2?3:4}">${ALL.map((_,c)=>c).filter(c=>kind(c)==k).map(c=>{const by=own(c),n=note(c),pp=by>=0?[]:Object.entries(n.p).filter(e=>e[1]>0&&e[1]<3).sort((a,b)=>b[1]-a[1]).slice(0,4),no=by>=0?[]:Object.entries(n.p).filter(e=>e[1]==3);
      return `<button class="t ${by>=0?"k":"n"+mark(c)}" data-n="${c}">${by>=0?`<i class="by">${face(P.players[by].s)}</i>`:pp.length?`<span class="pp">${pp.map(([j,v])=>`<i class="v${v}">${face(P.players[j].s)}</i>`).join("")}</span>`:""}${no.length?`<span class="pp no">${no.map(([j])=>`<i>${face(P.players[j].s)}</i>`).join("")}</span>`:""}${n.t?'<span class="nt">✎</span>':""}${art(c)}<b>${c<NS?first(c):ALL[c]}</b></button>`}).join("")}</div></div>`).join("")+`<div><h3><label for="gnote">Notlar</label></h3><textarea id="gnote" maxlength="600">${esc(notes.g||"")}</textarea></div>`,open>=0?sheet(open,own(open)):""]}
  function sheet(c,by){const n=note(c),m=mark(c);
    return `<div class="sheet ${fresh1?"new":""}" data-shut="1"><div role="dialog" aria-label="${ALL[c]}"><div class="sh">${art(c)}<h2>${ALL[c]}</h2><button data-shut="1" aria-label="Kapat">${I.x}</button></div>
      ${by>=0?`<p class="note">${by==V.i?"Bu kart sende":esc(P.players[by].name)+" gösterdi"}</p>`:`<div class="seg">${["Boş","Değil","Belki","Bu!"].map((l,i)=>`<button data-m="${i}" aria-pressed="${m==i}">${l}</button>`).join("")}</div>
      <div><h3>Kimde?</h3><div class="pls">${P.players.map((p,j)=>j==V.i?"":`<button class="v${n.p[j]||0} ${denied(c,j)?"au":""}" data-pl="${j}" aria-label="${esc(p.name)}: ${["işaret yok","olabilir","onda","onda değil"][n.p[j]||0]}">${face(p.s)}${esc(p.name)}</button>`).join("")}</div></div><p class="note">? olabilir · ✓ onda · ✕ onda değil</p>`}
      <input id="cnote" aria-label="Not" placeholder="Not ekle" maxlength="60" autocomplete="off" value="${esc(n.t)}"></div></div>`}
  function top(){ // her sekmede görünen ince şerit: onay isteği, bağlantı ve kim kime kart gösterdi
    const kn=V.kn?.[0],f=(j)=>`<span class="f">${face(P.players[j].s)}</span>`,n=j=>j==V.i?"Sen":esc(P.players[j].name);let h="";
    if(X.off)h+='<div class="tp off">Bağlantı koptu, yeniden bağlanıyor</div>';
    if(kn)h+=`<div class="tp ask"><span class="f">${face(kn.s)}</span><span><b>${esc(kn.name)}</b> ${kn.back?"geri dönmek istiyor":"katılmak istiyor"}</span><button data-ok="${kn.u}" aria-label="İzin ver">✓</button><button data-no="${kn.u}" aria-label="Reddet">✕</button></div>`;
    if(P.phase!="play")return h;
    const g=P.sug,l=P.log[0]&&!P.log[0].acc?P.log[0]:null,ar='<svg class="ar" viewBox="0 0 44 24" aria-label="kart gösterdi"><rect x="2" y="3" width="13" height="18" rx="2.5" fill="#952c28" stroke="#fbf1da" stroke-width="2"/><path d="M20 12h20M33 5l7 7-7 7" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const who=(a,by)=>`<span class="nm">${a.length<3?a.map(j=>f(j)+n(j)).join(" "):a.map(f).join("")}</span>${ar}<span class="nm">${f(by)}${n(by)}</span>`;
    if(P.sub=="refute"&&g?.wait.length)return h+`<div class="tp">${g.wait.map(f).join("")}<span class="nm">${g.wait.length<3?g.wait.map(n).join(", "):""} kart seçiyor</span></div>`;
    if(P.sub=="scene"||!l)return h;
    return h+`<div class="tp ${P.sub=="after"?"hot":""}">${l.who.length?who(l.who,l.by):`<span class="nm">${f(l.by)}${n(l.by)}</span><span>sordu, kimse gösteremedi</span>`}</div>`}
  function past(){return["past"+P.log.length,P.log.length?`<div class="hl">${P.log.map(l=>`<div class="hr ${l.acc?"bad":""}"><span class="f">${face(P.players[l.by].s)}</span><s></s>${art(l.s)}${art(wc(l.w))}${art(rc(l.r))}<s></s>${l.acc?"<b>✕</b>":l.who.length?l.who.map(j=>`<span class="f">${face(P.players[j].s)}</span>`).join(""):"<b>?</b>"}${l.pass?.length?l.pass.map(j=>`<span class="f ps">${face(P.players[j].s)}</span>`).join(""):""}</div>`).join("")}</div>`:'<div class="wt"><h2>Henüz soru yok</h2></div>']}
  setInterval(()=>{if(V?.ask&&!document.hidden){Snd.ring();try{navigator.vibrate?.([220,90,220])}catch{}}},7000);
  function draw(){
    let k,h,nav="",sh="",tp="";
    if(!V||!P||!P.players[V.i])[k,h]=lobby();
    else{if(nk!="yali-n-"+V.gid){nk="yali-n-"+V.gid;notes=store.get(nk)||(O.old?.g==V.gid?O.old.n:null)||{};tab="oyun";open=-1}
      const f=[P.gid,P.phase,P.round,P.sub,!!V.ask].join();if(f!=phase){phase=f;al=false;sel={};acc=false;sent=false;
        if(V.ask||P.turn==V.i&&["roll","pick","ask"].includes(P.sub)&&!P.players[V.i].out){if(tab=="oyun")al=false;else if(tab=="gecmis")tab="oyun";else al=true;if(V.ask)Snd.ring();try{navigator.vibrate?.(V.ask?[220,90,220]:120)}catch{}}}
      [k,h,sh=""]=P.phase!="play"||tab=="oyun"?game():tab=="defter"?book():past();
      tp=top();if(P.phase=="play")nav=`<nav>${[["oyun","Oyun",I.play],["defter","Defter",I.book],["gecmis","Geçmiş",I.hist]].map(([a,b,c])=>`<button class="${al&&a=="oyun"?"al":""}" data-tab="${a}" aria-label="${b}" aria-pressed="${tab==a}">${c}</button>`).join("")}</nav>`}
    const all=tp+h+nav+sh;fresh1=false;if(all==last)return;last=all;
    const ip=document.activeElement,ty=ip&&el.contains(ip)&&/INPUT|TEXTAREA/.test(ip.tagName)?ip.id:"",ps=ty?ip.selectionStart:0,sc=el.querySelector("main")?.scrollTop||0;
    el.innerHTML=`${tp}<main class="${k!=vk?"in":""}">${h}</main>${nav}${sh}`;if(k==vk)el.querySelector("main").scrollTop=sc;vk=k;
    if(ty){const i=document.getElementById(ty);if(i){i.focus({preventScroll:true});i.setSelectionRange(ps,ps)}}}
  el.addEventListener("input",e=>{if(e.target.id=="pname"){name=e.target.value;store.set("yali-name",name)}if(e.target.id=="cnote")setN(open,{t:e.target.value});if(e.target.id=="gnote"){notes.g=e.target.value;save()}});
  el.addEventListener("click",e=>{if(e.target.classList.contains("sheet")){open=-1;return draw()}const b=e.target.closest("button");if(!b||b.disabled)return;const d=b.dataset;
    if(d.ok||d.no){b.disabled=true;return send({t:d.ok?"ok":"no",u:d.ok||d.no})}
    if(d.peek){peek=!peek;return draw()}if(d.bk!=null){back=!!d.bk;return draw()}if(d.back){sel.w0=+d.back;return send({t:"back",s:+d.back})}
    if(d.shut)open=-1;else if(d.m)setN(open,+d.m?{m:+d.m}:{m:0,p:{}});else if(d.pl){const p={...note(open).p};p[d.pl]=((p[d.pl]||0)+1)%4;setN(open,{p})}
    else if(d.sel)sel[d.sel]=+d.i;else if(d.tab){tab=d.tab;open=-1;if(tab=="oyun")al=false}else if(d.acc!=null){acc=!!d.acc;sel={}}
    else if(d.n){open=+d.n;fresh1=true}
    else if(d.opt)return send({t:"opt",[d.opt]:d.opt=="sure"?+d.v:d.v});
    else if(d.show){el.querySelectorAll("[data-show]").forEach(x=>x.disabled=true);return send({t:"show",c:+d.show})}
    else if(d.t){const m={t:d.t,s:sel.s,w:sel.w,r:sel.r};
      if(d.t=="join"){m.name=name;m.s=sel.me??-1;sel.w0=sel.me;sent=true;setTimeout(()=>{if(!V){sent=false;draw()}},O.net?1500:6000)}
      if(!["bot","unbot"].includes(d.t)){b.disabled=true;last=""}return send(m)}
    draw()});
  return(p,v,g,x)=>{P=p;V=v;gone=!!g;X=x||{};draw()}}

// ---------- Açılış ----------
const app=document.getElementById("app"),HK=LIVE?"yali4-host":"yali3-host",ME="benimtelefonum00";
const saved=demo=>{const g=store.get(HK);return g&&g.demo===demo&&Date.now()-g.at<6*36e5?g:null};
const resume=()=>{if(E.G.phase=="play"&&E.G.dl)E.G.dl=Date.now()+1500};
if(!LIVE){
  app.innerHTML=`<div class="demo"><div class="tv"></div><div class="ph"></div></div>`;
  E.setG(saved(true)||E.fresh(true));resume();
  const draw=TV(app.querySelector(".tv")),ph=Phone(app.querySelector(".ph"),a=>{E.act(ME,a);if(a.t=="join")while(E.G.players.length<MIN){E.addBot();E.commit()}});
  E.hook(()=>{draw();if(E.G.show)return;store.set(HK,E.G);const i=E.G.players.findIndex(p=>p.tok==ME);ph(E.pub(),i<0?null:E.priv(i))});E.commit();
}else import(window.__live||"./net.js?v=5").then(ROOM?guest:PAIR?pairTV:tvMain).catch(e=>{console.error(e);app.innerHTML='<div class="ph solo"><main><div class="wt"><h2>Bağlanamadı</h2><p>İnterneti kontrol edip sayfayı yenile</p></div></main></div>'});

async function guest(N){ // telefon: önce kapıyı çalar, izin verilince oyuna bağlanır
  app.innerHTML=`<div class="ph solo"></div>`;const b=`rooms/${ROOM}`,O={net:1};
  let L=null,P=null,V=null,mem=false,wait=false,no=false,off=false,gone=false,subs=[];
  const draw=()=>{const x={wait,no,off};if(mem){if(P&&V){if(P.n==V.n)ph(P,V,false,x)}else ph(null,null,gone,x)}else ph(L,null,gone,x)};
  const ph=Phone(app.firstChild,a=>{if(a.t=="join"||a.t=="back"){no=false;const nm=String(a.name||"").trim().slice(0,12);return N.upd(`${b}/knock`,{[me]:JSON.stringify(a.t=="back"?{c:a.s}:{name:nm,s:a.s})}).catch(()=>{no=true;draw()})}
    if(a.t=="cancel")return N.upd(`${b}/knock`,{[me]:null});return N.push(`${b}/in/${me}`,JSON.stringify(a))},O);
  ph(null,null);const wk=()=>navigator.wakeLock?.request("screen").catch(()=>{});addEventListener("pointerdown",wk,{once:true});document.addEventListener("visibilitychange",()=>document.hidden||wk());
  const me=await N.anon();let first=true;
  N.conn(c=>{if(c)first=false;const o=!c&&!first;if(o!=off){off=o;draw()}});
  const watchLob=()=>N.on(`${b}/lob`,d=>{L=d?JSON.parse(d):null;gone=!d;draw()},()=>{L=null;gone=true;draw()});
  let was=false,lob=watchLob();
  N.on(`${b}/knock/${me}`,d=>{if(was&&!d&&!mem)setTimeout(()=>{if(!mem&&!wait){no=true;draw()}},900);was=wait=!!d;draw()});
  N.on(`${b}/members/${me}`,async d=>{const m=d===true;if(m==mem)return;mem=m;subs.forEach(f=>f());subs=[];P=V=null;
    if(m){wait=no=false;gone=false;lob();O.old=await N.get(`${b}/notes/${me}`).then(x=>x&&JSON.parse(x)).catch(()=>null);O.notes=o=>N.upd(`${b}/notes`,{[me]:JSON.stringify(o)}).catch(()=>{});
      subs=[N.on(`${b}/pub`,d=>{P=d?JSON.parse(d):null;if(!d)gone=true;draw()},()=>{gone=true;P=null;draw()}),N.on(`${b}/priv/${me}`,d=>{V=d?JSON.parse(d):null;draw()})];N.here(`${b}/on/${me}`)}
    else{lob();lob=watchLob()}draw()})}

async function pairTV(N){ // sahibinin telefonu: TV'ye 12 saatlik oda açma izni verir
  app.innerHTML=`<div class="ph solo"></div>`;const el=app.firstChild,show=(t,p,b,k)=>el.innerHTML=`<main><div class="wt"><h2>${t}</h2>${k?`<div class="code">${k}</div>`:""}<p>${p}</p></div>${b?`<button class="go">${b}</button>`:""}</main>`;
  const ask=()=>show("TV'yi aç","TV'de de bu sayı yazıyorsa onayla","Bu TV'yi aç",pin(PAIR));let u=await N.user();
  if(!u||u.anon)show("TV'yi aç","Önce kendi hesabınla gir","Google ile giriş");else ask();
  el.onclick=async e=>{const b=e.target.closest(".go");if(!b)return;b.disabled=true;
    if(!u||u.anon){try{await N.google();u=await N.user();ask()}catch{show("Giriş tamamlanmadı","Tekrar dene","Google ile giriş")}return}
    try{await N.upd("tv",{[PAIR]:Date.now()+12*36e5});show("TV açıldı","Şimdi TV'deki yeni QR'ı okutup oyuna katıl")}
    catch{await N.out();u=null;show("Bu hesap açamaz","Oyunun sahibi olan hesapla gir","Google ile giriş")}}}

async function tvMain(N){ // TV: oyunu yönetir. Odayı sunucu kuralları gereği sadece sahibinin Google hesabı açabilir
  app.innerHTML=`<div class="full"><div class="tv"></div></div>`;
  let live=false,paired=false,code="",subs=[],K={},online={};const seen=new Set();
  E.setG(E.fresh(false));gate={m:"Yükleniyor"};
  const hostP=()=>E.G.players.find(p=>p.host),list=()=>Object.entries(K).slice(0,12).map(([u,k])=>{const p=k.c!=null&&E.G.players.find(p=>p.s==k.c&&!p.bot);return k.c!=null?p&&{u,name:p.name,s:p.s,back:1,host:!!p.host}:E.G.phase=="lobby"&&{u,name:k.name||S[k.s]?.split(" ")[1]||"Misafir",s:S[k.s]?k.s:0}}).filter(Boolean);
  const alone=()=>{const h=hostP();return !h||online[h.tok]===false}; // kurucunun telefonu yoksa onay TV'de çıkar
  const X={knocks:()=>live?list().filter(k=>alone()||k.host):[],
    async gate(){const u=await N.user();try{if(!u||u.anon&&!paired)await N.google();await openRoom(true)}catch(e){const p=String(e?.code||e).includes("popup");if(!p)await N.out();await door();gate.m=p?"Giriş tamamlanmadı":"Bu hesap oda açamaz";draw()}},
    async close(){subs.forEach(f=>f());subs=[];live=false;await N.upd("rooms",{[code]:null}).catch(()=>{});store.set(HK,null);E.setG(E.fresh(false));K={};gate={b:"Oda aç"};if(paired){paired=false;await N.upd("tv",{[(await N.user()).uid]:null}).catch(()=>{});await door()}draw()},
    async answer(u,ok){const k=K[u];if(!k||!live)return;delete K[u];const o={["knock/"+u]:null},G=E.G;let good=false;
      if(ok&&k.c!=null){const p=G.players.find(p=>p.s==k.c&&!p.bot);if(p){const old=p.tok;if(old!=u){const nt=await N.get(`rooms/${code}/notes/${old}`).catch(()=>null);for(const q of ["members/","priv/","notes/","on/"])o[q+old]=null;if(nt)o["notes/"+u]=nt}p.tok=u;good=true}}
      else if(ok){const n=G.players.length;E.addPlayer(u,k.name,k.s);good=G.players.length>n}
      if(good)o["members/"+u]=true;await N.upd(`rooms/${code}`,o);E.commit()}};
  const draw=TV(app.querySelector(".tv"),X);
  const state=()=>{const o={at:N.now,pub:JSON.stringify(E.pub()),lob:JSON.stringify({phase:E.G.phase,players:E.G.players.map(p=>({name:p.name,s:p.s,bot:p.bot}))})};
    E.G.players.forEach((p,i)=>{if(!p.bot)o["priv/"+p.tok]=JSON.stringify(p.host?{...E.priv(i),kn:list()}:E.priv(i))});return o};
  E.hook(()=>{if(live){store.set(HK,E.G);N.upd(`rooms/${code}`,state()).catch(e=>console.warn(e))}draw()});
  const mkqr=l=>{if(!window.qrcode)return`<p style="color:#222;text-shadow:none">${esc(l)}</p>`;const q=qrcode(0,"M");q.addData(l);q.make();return q.createSvgTag({cellSize:4,margin:0,scalable:true})};
  let off=null;async function door(){ // giriş yapılmamış ekran: sahibinin telefonundan onay bekler
    const me=await N.anon();gate={q:mkqr(location.origin+location.pathname+"?tv="+me),c:pin(me),m:"Oyunun sahibi telefonuyla okutsun",b:"Google ile giriş"};
    off?.();off=N.on(`tv/${me}`,async t=>{if(!(t>Date.now())||live||paired)return;paired=true;const g=saved(false);if(g){E.setG(g);resume()}await openRoom(!g).catch(()=>{paired=false});draw()})}
  async function openRoom(isNew){
    if(isNew)E.setG(E.fresh(false));code=E.G.code;await N.upd(`rooms/${code}`,isNew?{...state(),knock:null,in:null}:state());
    const link=location.origin+location.pathname+"?oda="+code;
    qrSvg=mkqr(link);
    live=true;gate=null;K={};online={};
    subs=[N.on(`rooms/${code}/in`,d=>{if(!d)return;const del={};
        for(const [u,m] of Object.entries(d))for(const k of Object.keys(m).sort()){del[`${u}/${k}`]=null;if(seen.has(k))continue;seen.add(k);let a;try{a=JSON.parse(m[k])}catch{continue}
          if(!a||a.t=="join")continue;if(a.t=="ok"||a.t=="no"){if(hostP()?.tok==u)X.answer(String(a.u),a.t=="ok")}else E.act(u,a)}
        N.upd(`rooms/${code}/in`,del)}),
      N.on(`rooms/${code}/knock`,d=>{K={};for(const [u,s] of Object.entries(d||{}))try{const k=JSON.parse(s);if(k&&typeof k=="object")K[u]={name:String(k.name||"").slice(0,12),s:k.s|0,c:Number.isInteger(k.c)?k.c:null}}catch{}E.commit()}),
      N.on(`rooms/${code}/on`,d=>{online=d||{};draw()})];
    E.commit()}
  await new Promise(r=>{const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/qrcode-generator@2.0.4/dist/qrcode.js";s.onload=s.onerror=r;document.head.append(s)});
  // aynı odayı iki sekme birden yönetmesin
  if(navigator.locks&&!await new Promise(r=>navigator.locks.request("yali-tv",{ifAvailable:true},l=>{r(!!l);return l&&new Promise(()=>{})}).catch(()=>r(true)))){gate={m:"Oyun başka bir sekmede açık. Burayı kapatıp oradan devam et."};return draw()}
  const u=await N.user(),g=saved(false);
  if(!u||u.anon)await door();
  else if(g){E.setG(g);resume();await openRoom(false).catch(()=>{gate={b:"Oda aç"};E.setG(E.fresh(false))})}
  else gate={b:"Oda aç"};
  draw();const wake=()=>navigator.wakeLock?.request("screen").catch(()=>{});wake();document.addEventListener("visibilitychange",()=>document.hidden||wake())}
