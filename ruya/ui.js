// Bağlantı, TV katmanı, telefon ekranı ve açılış
import * as E from './engine.js?v=7';
import {face,img,I} from './art.js?v=7';
const {S,MIN,MAX,HANG0,HANG1,LIT0,LIT1,GS0,GS1}=E;
const LIVE=location.hostname=="alperraykut.github.io"||!!window.__live; // site dışında: tek ekranda deneme
const esc=t=>String(t).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const PAIR=(new URLSearchParams(location.search).get("tv")||"").replace(/[^A-Za-z0-9]/g,"");
const pin=u=>{let h=7;for(const c of u)h=(h*31+c.charCodeAt(0))>>>0;return String(h%9000+1000)};
const ROOM=(new URLSearchParams(location.search).get("oda")||"").toUpperCase().replace(/[^A-Z]/g,"");

// ---------- Ses: hepsi tarayıcıda üretilir ----------
const Snd=(()=>{let c,out,on=store.get("ruya-ses")!==false,nb;
  let padOn=false,pads=false;const startPad=()=>{if(pads)return;pads=true;[[65.4,.05],[98,.035],[130.8,.022],[196.2,.012]].forEach(([f,v],i)=>{const o=c.createOscillator(),g=c.createGain(),l=c.createOscillator(),lg=c.createGain();o.type="triangle";o.frequency.value=f;g.gain.value=v;l.frequency.value=.05+i*.023;lg.gain.value=v*.6;l.connect(lg).connect(g.gain);o.connect(g).connect(out);o.start();l.start()})};
  const boot=()=>{if(!c)try{c=new (window.AudioContext||webkitAudioContext)();out=c.createGain();out.gain.value=on?.5:0;out.connect(c.destination);
      nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
      if(padOn)startPad()}catch{c=null}
    if(c?.state=="suspended")c.resume()};
  addEventListener("pointerdown",boot);addEventListener("touchend",boot);document.addEventListener("visibilitychange",()=>{if(!document.hidden&&c)c.resume().catch(()=>{})});
  const tone=(f,t,d,v=.2,type="sine")=>{if(!c)return;const o=c.createOscillator(),g=c.createGain(),s=c.currentTime+t;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(v,s+.02);g.gain.exponentialRampToValueAtTime(.001,s+d);o.connect(g).connect(out);o.start(s);o.stop(s+d)};
  const hit=(t,fr,d,v)=>{if(!c)return;const b=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),s=c.currentTime+t;b.buffer=nb;f.type="bandpass";f.frequency.value=fr;f.Q.value=5;g.gain.setValueAtTime(v,s);g.gain.exponentialRampToValueAtTime(.001,s+d);b.connect(f).connect(g).connect(out);b.start(s,Math.random());b.stop(s+d)};
  return{get on(){return on},toggle(){on=!on;store.set("ruya-ses",on);if(out)out.gain.value=on?.5:0},pad(){padOn=true;if(c)startPad()},
    open(){[196,246.9,293.7,392,493.9].forEach((f,i)=>tone(f,i*.9,3.4,.09,"triangle"))},turn(){tone(392,0,.7,.09,"triangle");tone(493.9,.14,1,.09,"triangle")},
    clue(){[587.3,739.9,880].forEach((f,i)=>tone(f,i*.12,1.4,.08))},put(){hit(0,300,.16,1);tone(110,.02,.25,.25)},
    hang(n,a,b){for(let i=0;i<n;i++){const t=(a-500+i*b)/1000;for(let k=0;k<7;k++)hit(t+k*.13,1500+k*60,.05,.16);hit(t+1.25,220,.2,1.3);tone([293.7,349.2,440,523.3][i%4],t+1.35,1.5,.07,"triangle")}},
    sus(n,a,b){const T=(a+n*b)/1000;for(let t=0;t<T;t+=.95){tone(58,t,.22,.42);tone(52,t+.17,.24,.3)}for(let i=0;i<n;i++){const t=(a+i*b)/1000;hit(t,2400,.05,1.2);hit(t+.2,1200,.09,1);tone(92,t+.2,.5,.2)}tone(392,T+.15,3,.1,"triangle");tone(523.3,T+.3,3,.09,"triangle");tone(659.3,T+.45,3,.08,"triangle")},
    votes(n,a,b){for(let i=0;i<n;i++){const t=(a+i*b)/1000;hit(t,260,.14,.9);tone(130,t,.22,.2)}},win(){[262,330,392,523,659,784].forEach((f,i)=>tone(f,i*.14,2.4,.15,"triangle"));[523,659,784,1047].forEach((f,i)=>tone(f,1.4+i*.2,2.6,.1))}}})();

// ---------- TV ----------
let qrSvg="",gate=null;
const NAME="Rüya Müzesi";
const seg=(o,k,list)=>`<div class="seg">${list.map(([v,l])=>`<button data-opt="${k}" data-v="${v}" aria-pressed="${o[k]==v}">${l}</button>`).join("")}</div>`;
const settings=o=>seg(o,"hedef",[[20,"Kısa oyun"],[30,"Uzun oyun"]])+seg(o,"sure",[[0,"Süresiz"],[60,"60 sn"],[120,"120 sn"]]);
const BEK='<i class="bk" aria-label="bekleniyor"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12M6 21h12M7.500 3c0 5 4.500 6 4.500 9s-4.500 4-4.500 9M16.500 3c0 5-4.500 6-4.500 9s4.500 4 4.500 9"/></svg></i>';
const clueTxt=c=>c?`“${esc(c)}”`:`<i class="ic">${I.say}</i>Sesli ipucu`;
function stage(G){
  const n=G.players,s=G.sub,p=n[G.turn];
  if(G.phase=="lobby"){const seats=Array.from({length:MAX},(_,i)=>n[i]?`<div class="seat">${face(n[i].s)}<b>${esc(n[i].name)}</b></div>`:G.demo?"":`<div class="seat"><i></i><b>&nbsp;</b></div>`).join("");
    if(G.demo)return{k:"lob",c:"title",h:`<h1>${NAME}</h1>`,live:`<div class="seats">${seats}</div>`};
    if(gate)return{k:"gate",c:"lob",h:`<h1>${NAME}</h1>`,live:"",side:`<div class="set">${gate.q?`<div class="qr">${gate.q}</div><div class="code">${gate.c}</div>`:""}${gate.m?`<p class="gm">${gate.m}</p>`:""}${gate.b?`<button class="big" data-a="gate">${gate.b}</button>`:""}</div>`};
    return{k:"lob"+G.code,c:"lob",h:`<h1>${NAME}</h1>`,live:`<div class="seats">${seats}</div>`,side:`<div class="qr">${qrSvg}</div><div class="code">${G.code}</div><div class="set">${settings(G.opt)}<div class="seg"><button data-a="unbot">− Bot</button><button data-a="bot">+ Bot</button></div><button class="big" data-a="start" ${n.length<MIN?"disabled":""}>${n.length<MIN?`${n.length} / ${MIN}`:"Başlat"}</button></div>`}}
  if(G.phase=="end")return{k:"end",c:"endc",h:`<div class="win">${G.win.map(i=>`<div class="wf">${face(n[i].s)}</div>`).join("")}</div><h1>${G.win.map(i=>esc(n[i].name)).join(" ve ")}</h1><p>gecenin yıldızı</p><button class="big" data-a="again">Tekrar</button>`};
  if(s=="open")return{k:"open",c:"title op",h:`<h1>${NAME}</h1>`};
  if(s=="intro"||s=="clue")return{k:"w"+G.round,c:"low",h:`<div class="who">${face(p.s)}<div><h2>${esc(p.name)}</h2><p>anlatıyor</p></div></div>`};
  if(s=="clued")return{k:"c"+G.round,c:"cl",h:`<h1>${clueTxt(G.clue)}</h1>`};
  if(s=="put")return{k:"p"+G.round,c:"top",h:`<h1>${clueTxt(G.clue)}</h1><p>Bu ipucuna en uygun resmini seç</p>`};
  if(s=="hang")return{k:"h"+G.round,c:"top sml",h:`<h1>${clueTxt(G.clue)}</h1>`};
  if(["vote","hold","guess","ready","lights"].includes(s))return{k:"v"+G.round,c:"top sml",h:`<h1>${clueTxt(G.clue)}</h1>`,live:s=="vote"?`<p>${esc(p.name)} hangisini anlattı?</p>`:s=="hold"?`<p>Herkes tahminini yaptı</p>`:s=="guess"?"<p>Tahminler</p>":s=="ready"?`<p>Sonucu ${esc(p.name)} açıklayacak</p>`:""};
  if(s=="reveal")return{k:"r"+G.round,c:"top sml rv",h:`<h1>${{herkes:"Herkes bildi!",kimse:"Kimse bilemedi!",bazi:"Doğru resim bu!"}[G.res]}</h1><p>${G.res=="bazi"?clueTxt(G.clue):esc(p.name)+" puan alamadı"}</p>`};
  return{k:s,c:"",h:""}}
function TV(el,X={}){
  Snd.pad();
  el.innerHTML=`<canvas></canvas><div class="lb"></div><div class="ov"><div class="vig"></div><i class="bar"></i><div class="stage"></div><div class="strip"></div><div class="kn"></div><button class="rq" data-a="qr" hidden></button><div class="shm" hidden>${[["acilis","Açılış"],["asma","Resimler asılıyor"],["bazi","Bazıları bildi"],["herkes","Herkes bildi"],["kimse","Kimse bilemedi"],["final","Final"]].map(([k,t])=>`<button data-show="${k}">${t}</button>`).join("")}</div><div class="ctl"></div></div>`;
  const $=q=>el.querySelector(q),ov=$(".ov"),st=$(".stage"),strip=$(".strip"),ctl=$(".ctl"),lb=$(".lb");let k0=null,live0="",side0="",sk="",tm=0,snd="",scene=null,ctl0="",kn0="",lk="",putN=0;
  // tabloların altındaki numara, sahip ve oy rozetleri: 3B konumu izler
  const onFrame=rs=>{const G=E.G,s=G.sub,e=E.el(),on=G.phase=="play"&&["hang","vote","hold","guess","ready","lights","reveal"].includes(s),vt=["guess","ready","lights"].includes(s);
    const key=on&&rs.length?[G.gid,G.round,s=="reveal",vt,rs.length].join():"";
    if(key!=lk){lk=key;const r=E.real?.();lb.innerHTML=!key?"":rs.map((_,i)=>{const w=G.wall[i],all=Object.entries(G.votes||{}),vs=all.map(([j,v],q)=>[j,v,q]).filter(x=>x[1].k==i);
        const vh=`<div class="vs ${vs.length>5?"cok":""}">${vs.map(([j,v,q])=>`<span class="${v.f?"fn":""}" style="${s=="guess"?`animation-delay:${Math.max(0,(GS0+q*GS1-e)/1000*E.SP.v)}s`:"animation:none"}">${face(G.players[j].s)}<b>${esc(G.players[j].name)}</b></span>`).join("")}</div>`;
        if(s!="reveal")return`<div class="tag">${vt?vh:""}<b class="no">${i+1}</b></div>`;
        return`<div class="tag ${i==r?"ok":""}">${vh}</div>`}).join("")}
    if(!key)return;const W=el.clientWidth,ph=innerWidth<900&&!LIVE;[...lb.children].forEach((d,i)=>{const r=rs[i];if(!r)return;d.style.transform=`translate(${r.x}px,${r.y}px)`;d.style.width=r.w+"px";d.style.height=r.h+"px";d.style.fontSize=Math.max(7,r.w*.1)+"px";d.style.opacity=s=="hang"?(e>HANG0+rs.length*HANG1+500?1:0):s=="lights"?(r.l<.4?.22:1):1})};
  import('./scene.js?v=7').then(m=>{scene=window.__scene=m.createScene($("canvas"),{low:innerWidth<700,manual:window.__manual,onFrame});scene.sync(E.G)}).catch(e=>{console.warn("3B açılamadı",e);el.classList.add("no3d")});
  function draw(){const G=E.G,o=stage(G),s=G.sub,play=G.phase=="play";
    ov.classList.toggle("cine",play&&["open","hang","lights"].includes(s));ov.classList.toggle("rvl",s=="reveal");ov.classList.toggle("nostrip",!play||["open","hang","lights","clued"].includes(s));
    const fill=()=>{st.className="stage "+o.c;st.innerHTML=o.side!=null?`<div>${o.h}<div class="live">${o.live}</div></div><div class="side">${o.side}</div>`:o.h+`<div class="live">${o.live||""}</div>`;live0=o.live;side0=o.side};
    if(o.k!=k0){const had=k0!=null;k0=o.k;clearTimeout(tm);if(had){st.classList.add("off");tm=setTimeout(fill,320*E.SP.v)}else fill()}
    else if(!st.classList.contains("off")){if(o.live!=live0&&st.querySelector(".live"))st.querySelector(".live").innerHTML=live0=o.live||"";if(o.side!=side0&&st.querySelector(".side"))st.querySelector(".side").innerHTML=side0=o.side}
    const nk=G.gid+G.players.map(p=>p.tok).join();if(nk!=sk){sk=nk;strip.innerHTML=G.players.map(p=>`<div class="med">${face(p.s)}<u></u><b>${esc(p.name)}</b><i class="anl">Anlatıcı</i>${BEK}<em></em></div>`).join("")}
    [...strip.children].forEach((m,i)=>{const p=G.players[i],w=(G.need||[]).includes(i),act=s=="put"||s=="vote",gn=s=="reveal"&&G.gain?G.gain[i]:0;m.classList.toggle("on",i==G.turn);m.classList.toggle("w",w);m.classList.toggle("dn",act&&!w&&i!=G.turn);
      const u=m.querySelector("u"),pt=String((p.pt||0)-0);if(u.textContent!=pt){if(s=="reveal"&&u.textContent)setTimeout(()=>u.textContent=String(E.G.players[i]?.pt??pt),3400*E.SP.v);else u.textContent=pt}
      const em=m.querySelector("em"),t=gn?"+"+gn:"";if(em.textContent!=t)em.textContent=t});
    const c=(E.canSkip()?`<button data-a="skip" aria-label="Geç" title="Geç">${I.skip}</button>`:"")+(G.demo?`<button data-a="show" aria-label="Sahneler" title="Sahneleri izle">${I.clap}</button>`:"")+(play&&G.demo?`<button data-a="ff" aria-label="Hızlandır" aria-pressed="${E.SP.v<1}">${I.ff}</button>`:"")+`<button data-a="snd" aria-label="Ses">${Snd.on?I.snd:I.mute}</button>`+(!G.demo&&!gate&&G.phase!="lobby"?`<button data-a="qr" aria-label="Geri dönüş QR kodu" title="Oyundan düşen bu QR ile döner">${I.qr}</button>`:"")+(X.big?.()?`<button data-a="tel" aria-label="Telefonu göster veya gizle" title="Telefonu göster / gizle (T)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="6.500" y="3" width="11" height="18" rx="2.500"/><path d="M11 18h2"/></svg></button>`:"")+(!G.demo||innerWidth>=900?`<button data-a="fs" aria-label="Tam ekran" title="Tam ekran (F)" aria-pressed="${!!X.big?.()}">${I.fs}</button>`:"")+(G.phase!="lobby"||!G.demo&&!gate?`<button data-a="new" aria-label="${G.phase=="lobby"?"Odayı kapat":"Oyunu bitir"}" title="${G.phase=="lobby"?"Odayı kapat":"Oyunu bitir"}">${I.x}</button>`:"");if(c!=ctl0)ctl.innerHTML=ctl0=c;
    const kh=(X.knocks?.()||[]).slice(0,2).map(k=>`<div>${face(k.s)}<span><b>${esc(k.name)}</b>${k.back?"geri dönüyor":"katılmak istiyor"}</span><button data-ok="${k.u}" aria-label="İzin ver">✓</button><button data-no="${k.u}" aria-label="Reddet">✕</button></div>`).join("");if(kh!=kn0)$(".kn").innerHTML=kn0=kh;
    const sn=[G.gid,G.phase,s,G.round].join();if(sn!=snd){const had=snd;snd=sn;putN=1;if(had){const v=E.SP.v;if(s=="open")Snd.open();if(s=="intro")Snd.turn();if(s=="clued")Snd.clue();if(s=="hang")Snd.hang(G.wall.length,HANG0*v,HANG1*v);if(s=="lights")Snd.sus(G.order.length,LIT0*v,LIT1*v);if(s=="guess")Snd.votes(Object.keys(G.votes).length,GS0*v,GS1*v);if(G.phase=="end")Snd.win()}}
    if(s=="put"&&G.wall.length>putN){putN=G.wall.length;Snd.put()}
    scene?.sync(G)}
  let armed=0,qt=0,kept=null;
  const watch=k=>{kept??={g:JSON.stringify(E.G),t:Date.now()};E.show(k);E.commit()},leave=()=>{const g=JSON.parse(kept.g),d=Date.now()-kept.t;if(g.dl)g.dl+=d;for(const i in g.bt)g.bt[i]+=d;kept=null;E.setG(g);E.commit()};
  el.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const a=b.dataset.a,G=E.G,sm=$(".shm");if(a=="show"){sm.hidden=!sm.hidden;return}sm.hidden=true;if(b.dataset.show)return watch(b.dataset.show);if(G.show&&(a=="new"||a=="again"))return leave();if(a=="qr"){const q=$(".rq");clearTimeout(qt);if(q.hidden){q.innerHTML=`<div class="qr">${qrSvg}</div><b>${G.code}</b><span>Oyundan düşen okutsun</span>`;q.hidden=false;qt=setTimeout(()=>q.hidden=true,60000)}else q.hidden=true;return}if(a=="gate")return X.gate();if(b.dataset.ok)return X.answer(b.dataset.ok,true);if(b.dataset.no)return X.answer(b.dataset.no,false);
    if(b.dataset.opt)E.setOpt({[b.dataset.opt]:+b.dataset.v});
    if(a=="start")E.start();if(a=="bot")E.addBot();if(a=="unbot")E.dropBot();if(a=="again")E.again();
    if(a=="skip"&&E.canSkip())E.auto();if(a=="snd")Snd.toggle();if(a=="ff"){E.SP.v=E.SP.v<1?1:.35}
    if(a=="new"){if(Date.now()-armed>2500){armed=Date.now();b.style.background="#c8402f";setTimeout(()=>b.style.background="",2500);return}armed=0;if(G.phase=="lobby"&&!G.demo)return X.close();E.again()}
    if(a=="tel")return X.tel();if(a=="fs"&&X.fs)return X.fs();
    if(a=="fs"){(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.())?.catch?.(()=>{});return}
    E.commit()});
  setInterval(()=>{const G=E.G,bar=$(".bar");if(G?.show&&kept&&(G.show=="acilis"?G.sub=="intro":G.show=="asma"?G.sub=="vote"&&Date.now()-G.at>1500:G.show=="final"?Date.now()-G.at>11000:G.sub=="intro"&&G.round>1))return leave();if(!G||G.phase!="play"){bar.style.width=0;return}
    if(E.tick())E.commit();
    if(G.dl){const left=G.dl-Date.now();bar.style.width=E.human()&&G.opt.sure?Math.max(0,left/G.span*100)+"%":0;if(left<=0){E.auto();E.commit()}}else bar.style.width=0},120);
  return draw}

// ---------- Telefon ----------
function Phone(el,send,O={}){
  let P=null,V=null,X={},sel={},name=store.get("ruya-name")||"",sent=false,gone=false,back=false,phase="",vk="",last="",big=null,txt="",fener=false,rules=false,kn="",key0="";
  const tile=(i,d)=>`<button class="t" data-sel="${i}" aria-pressed="${sel.me===i}" ${d?"disabled":""}>${face(i)}<b>${S[i]}</b></button>`;
  const HOW=`<div class="how"><p><b>1.</b> Anlatan, elindeki bir resme ipucu verir.</p><p><b>2.</b> Herkes kendi elinden o ipucuna uyan bir resim koyar.</p><p><b>3.</b> Resimler duvara asılır, anlatanın resmini bulmaya çalışırsın.</p><p><b>Puan:</b> Doğru bulan 3, anlatan 3 alır. Herkes bilirse ya da kimse bilemezse anlatan 0, diğerleri 2 alır. Senin resmine gelen her oy sana +1, en çok 3.</p><p><b>Fener:</b> Oyunda bir kez yakarsın. O tur doğru bilirsen puanın iki katı.</p></div>`;
  function lobby(){
    if(!P)return["w"+gone,`<div class="wt"><h2>${gone?"Oda kapalı":"Bağlanıyor"}</h2>${gone?"<p>QR'ı yeniden okut</p>":""}</div>`];
    if(X.wait)return["wait",`<div class="wt">${sel.w0!=null?face(sel.w0):""}<h2>İzin bekleniyor</h2><p>Oyun kurucu onaylayınca gireceksin</p></div><button class="go q" data-t="cancel">Vazgeç</button>`];
    const who=P.players.filter(p=>!p.bot),no=X.no?'<p class="gm">Bu istek kabul edilmedi</p>':"";
    if(P.phase!="lobby"||back)return["wx",`<h2>${P.phase!="lobby"?"Oyun sürüyor":"Hangisi sendin?"}</h2>${no}<p class="note">Oyundaysan rozetini seç, kaldığın yerden devam et</p><div class="g4">${who.map(p=>`<button class="t" data-back="${p.s}">${face(p.s)}<b>${esc(p.name)}</b></button>`).join("")}</div>${P.phase=="lobby"?'<button class="go q" data-bk="">Yeni katılıyorum</button>':""}`];
    const tk=P.players.map(p=>p.s);if(tk.length>=MAX)return["wf","<div class='wt'><h2>Oda dolu</h2></div>"+(O.net?'<button class="go q" data-bk="1">Zaten oyundaydım</button>':"")];if(tk.includes(sel.me))delete sel.me;
    return["join",`<h2>Sen kimsin?</h2>${no}<input id="pname" aria-label="Adın" placeholder="Adın" maxlength="12" autocomplete="off" value="${esc(name)}"><div class="g4">${S.map((_,i)=>tile(i,tk.includes(i))).join("")}</div><button class="go" data-t="join" ${sent?"disabled":""}>Müzeye gir</button>${O.net&&who.length?'<button class="go q" data-bk="1">Zaten oyundaydım</button>':""}`]}
  const hand=(on)=>`<div class="hd ${on?"":"idle"}">${V.hand.map(c=>`<button data-big="${c}" aria-label="Resmi büyüt">${img(c)}</button>`).join("")}</div>`;
  const wait=(p,h,t="")=>`<div class="wl">${face(p.s)}<div><h2>${h}</h2>${t?`<p>${t}</p>`:""}</div></div>`;
  function game(){
    const sahip=i=>i==V.i?"Senin resmin":esc(P.players[i].name)+" verdi",gelen=()=>`<div class="hd tah">${(V.gel||[]).map(([j,c])=>`<div class="${j==V.i?"bn":""}">${img(c)}<i class="kim">${sahip(j)}</i></div>`).join("")}</div>`;
    const n=P.players,me=n[V.i],s=P.sub,cur=n[P.turn],mine=P.turn==V.i,need=P.need.includes(V.i);
    if(P.phase=="lobby"){const bots=n.filter(p=>p.bot).length,hw=`<button class="go q" data-rules="1">${rules?"Kuralları kapat":"Nasıl oynanır?"}</button>${rules?HOW:""}`;if(!me.host)return["lw"+rules,`<div class="wt">${face(me.s)}<h2>${esc(me.name)}</h2><p>${n.length} kişi hazır</p></div>${hw}`];
      return["ls"+rules,`<h2>${n.length} kişi</h2>${settings(P.opt)}<p class="note">${P.opt.hedef} puana ilk ulaşan kazanır</p><div class="step"><button data-t="unbot" aria-label="Bot çıkar">−</button><b>${bots} bot</b><button data-t="bot" aria-label="Bot ekle">+</button></div>${hw}<button class="go" data-t="start" ${n.length<MIN?"disabled":""}>${n.length<MIN?`En az ${MIN} kişi`:"Başlat"}</button>`]}
    if(P.phase=="end"){const o=n.map((p,i)=>i).sort((a,b)=>n[b].pt-n[a].pt);return["end",`<h2>${P.win.includes(V.i)?"Kazandın!":esc(n[P.win[0]].name)+" kazandı"}</h2><div class="sc">${o.map(i=>`<div class="${i==V.i?"me":""}">${face(n[i].s)}<b>${esc(n[i].name)}</b><u>${n[i].pt}</u></div>`).join("")}</div><button class="go" data-t="again">Tekrar</button>`]}
    const q=P.clue==null?"":`<div class="qt">${P.clue?`“${esc(P.clue)}”`:`<i class="ic">${I.say}</i>Sesli ipucu`}</div>`;
    if(s=="open")return["open",`<h2>Elindeki resimler</h2>${hand()}`];
    if(s=="intro"||s=="clue")return mine?["cl"+P.round,`<h2>Sıra sende: bir resim seç</h2>${hand(s=="clue")}`]:["cw"+P.round,wait(cur,esc(cur.name)+" düşünüyor","Elindeki resimlere bak")+hand()];
    if(s=="clued"||s=="put"){if(mine)return["pw"+P.round,q+`<p class="note">Resimler sana geliyor. Belli etme!</p>`+gelen()];
      if(need||s=="clued")return["pt"+P.round,q+`<h2>${P.per==2?(V.mine.length?"Bir resim daha seç":"En uygun 2 resmini seç"):"En uygun resmini seç"}</h2>${hand(1)}`];
      return["pd"+P.round,q+`<p class="note">Resmini koydun, diğerleri bekleniyor</p><div class="one">${V.mine.map(c=>img(c)).join("")}</div>`]}
    if(s=="hang"&&mine)return["hm"+P.round,q+`<p class="note">Resimler TV'de asılıyor</p>`+gelen()];
    if(s=="hang")return["hg"+P.round,q+`<div class="wt"><h2>TV'ye bak</h2><p>Resimler asılıyor</p></div>`];
    if(mine&&(s=="vote"||s=="hold")){const t=V.tah||[];return["vm"+P.round+s,q+`<p class="note">${s=="hold"?"Tahminlerin hepsi sende":"Tahminler sende toplanıyor, belli etme"}</p><div class="hd tah">${P.wall.map((c,k)=>`<div class="${V.own.includes(k)?"bn":""}">${img(c)}<b class="no">${k+1}</b><i class="kim">${(o=>o?sahip(o[0]):"")((V.gel||[]).find(x=>x[1]==c))}</i><p>${t.filter(x=>x[1]==k).map(x=>`<span>${esc(n[x[0]].name)}</span>`).join("")}</p></div>`).join("")}</div>${s=="hold"?'<button class="go dev" data-t="place">Tahminleri yerleştir</button>':""}`]}
    if(s=="hold")return["ho"+P.round,q+`<div class="wt">${face(cur.s)}<h2>Tahminler ${esc(cur.name)} kişisinde</h2><p>Birazdan TV'ye yerleştirecek</p></div>`];
    if(s=="vote"){
      if(!need)return["vd"+P.round,q+`<p class="note">Oyun verildi, diğerleri bekleniyor</p><div class="one">${V.voted>=0?img(P.wall[V.voted],1):""}</div>`];
      return["vt"+P.round,q+`<h2>${esc(cur.name)} hangisini anlattı?</h2><div class="hd wl2">${P.wall.map((c,k)=>`<button data-vb="${k}" ${V.own.includes(k)?"disabled":""} aria-label="${k+1} numaralı resim">${img(c)}<b class="no">${k+1}</b>${V.own.includes(k)?"<em>Senin</em>":""}</button>`).join("")}</div>`]}
    if(s=="guess"||s=="ready")return mine&&s=="ready"?["rd"+P.round,q+`<div class="wt"><h2>Tahminler TV'de</h2><p>Hazır olunca sonucu sen açıkla</p></div><button class="go dev" data-t="open">Sonucu açıkla</button>`]:["gs"+P.round+s,q+`<div class="wt"><h2>Tahminler TV'de</h2><p>${s=="ready"?"Sonucu "+esc(cur.name)+" açıklayacak":"Kim neyi seçmiş, bak"}</p></div>`];
    if(s=="lights")return["li"+P.round,`<div class="wt"><h2>TV'ye bak</h2><p>Işıklar sönüyor</p></div>`];
    if(s=="reveal"&&P.res){const g=P.res.gain[V.i],r=P.res.r;return["rv"+P.round,`<div class="wt"><div class="gn ${g?"":"z"}">+${g}</div><p>${mine?{bazi:"Tam kıvamında bir ipucu",herkes:"Çok kolaydı, herkes bildi",kimse:"Çok zordu, kimse bilemedi"}[P.res.k]:P.res.votes[V.i]?.k==r?"Doğru bildin"+(P.res.votes[V.i].f?", fenerin puanı katladı":""):"Bu sefer olmadı"}</p><p>Toplam <b>${me.pt}</b></p></div><div class="one">${img(P.wall[r])}</div>`]}
    return["x"+s,hand()]}
  function sheet(){ // büyütülmüş resim ve tek düğme
    if(big==null||!V)return"";const s=P.sub,mine=P.turn==V.i,need=P.need.includes(V.i),vb=big.k!=null,c=vb?P.wall?.[big.k]:big.c;if(c==null||!vb&&!V.hand.includes(c)){big=null;return""}
    let a="";
    if(s=="clue"&&mine)a=`<input id="ctxt" aria-label="İpucun" placeholder="İpucunu yaz" maxlength="60" autocomplete="off" enterkeyhint="send" value="${esc(txt)}"><div class="row"><button class="go q" data-g="ses">Sesli söyledim</button><button class="go" data-g="yaz" ${txt.trim()?"":"disabled"}>Gönder</button></div>`;
    else if(s=="put"&&need)a=`<button class="go" data-g="put">Bunu koy</button>`;
    else if(s=="vote"&&need&&vb)a=`${V.fener?`<button class="fnr" data-fn="1" aria-pressed="${fener}">${I.fener}<span><b>${fener?"Fenerin yanık":"Fenerini yak"}</b>Doğruysa puanın iki katı, oyunda bir kez</span></button>`:""}<button class="go" data-g="vote">Bu resim</button>`;
    return`<div class="sheet"><button class="cx" data-shut="1" aria-label="Kapat">${I.x}</button><div class="bg" data-shut="1">${img(c,1)}</div><div class="ac">${a}</div></div>`}
  function top(){const k=V?.kn?.[0];let h="";if(X.off)h+='<div class="tp off">Bağlantı koptu, yeniden bağlanıyor</div>';
    if(k)h+=`<div class="tp ask"><span class="f">${face(k.s)}</span><span><b>${esc(k.name)}</b> ${k.back?"geri dönmek istiyor":"katılmak istiyor"}</span><button data-ok="${k.u}" aria-label="İzin ver">✓</button><button data-no="${k.u}" aria-label="Reddet">✕</button></div>`;
    if(P.phase!="play")return h;const act=P.sub=="put"||P.sub=="vote";
    return h+`<div class="tp">${P.players.map((p,i)=>`<span class="f ${i==P.turn?"an":""} ${P.need.includes(i)?"wt2":act&&i!=P.turn?"ok":""}">${face(p.s)}<u>${p.pt}</u><small>${esc(p.name)}</small>${P.need.includes(i)?BEK:""}</span>`).join("")}</div>`}
  const buzz=()=>{try{navigator.vibrate?.([160,80,160])}catch{}};
  setInterval(()=>{if(V&&P?.phase=="play"&&P.need.includes(V.i)&&!document.hidden&&big==null&&P.need.length==1&&P.sub!="clue")buzz()},9000);
  function draw(){
    let k,h,sh="",tp="";
    if(!V||!P||!P.players[V.i])[k,h]=lobby();
    else{const f=[P.gid,P.phase,P.round,P.sub].join();if(f!=phase){phase=f;sent=false;if(P.sub!="clue"||P.turn!=V.i)big=null;if(P.sub=="intro")txt="";fener=false}
      const nd=P.phase=="play"&&P.need.includes(V.i)?f:"";if(nd&&nd!=kn)buzz();kn=nd;
      [k,h]=game();sh=sheet();tp=top()}
    const all=tp+h+sh;if(all==last)return;last=all;
    const ip=document.activeElement,ty=ip&&el.contains(ip)&&ip.tagName=="INPUT"?ip.id:"",ps=ty?ip.selectionStart:0,sc=el.querySelector("main")?.scrollTop||0,sk=sh?JSON.stringify(big):"";
    el.innerHTML=`${tp}<main class="${k!=vk?"in":""}">${h}</main>${sh}`;if(sh&&sk!=key0)el.querySelector(".sheet").classList.add("new");key0=sk;if(k==vk)el.querySelector("main").scrollTop=sc;vk=k;
    if(ty){const i=document.getElementById(ty);if(i){i.focus({preventScroll:true});i.setSelectionRange(ps,ps)}}}
  const fire=g=>{const m=g=="put"?{t:"put",c:big.c}:g=="vote"?{t:"vote",k:big.k,f:fener}:{t:"clue",c:big.c,x:g=="yaz"?txt.trim():""};big=null;document.activeElement?.blur?.();send(m);draw()};
  el.addEventListener("input",e=>{if(e.target.id=="pname"){name=e.target.value;store.set("ruya-name",name)}if(e.target.id=="ctxt"){txt=e.target.value;const b=el.querySelector('[data-g="yaz"]');if(b)b.disabled=!txt.trim()}});
  el.addEventListener("keydown",e=>{if(e.key=="Enter"&&e.target.id=="ctxt"&&txt.trim())fire("yaz")});
  el.addEventListener("click",e=>{const b=e.target.closest("button,[data-shut]");if(!b||b.disabled)return;const d=b.dataset;
    if(d.ok||d.no){b.disabled=true;return send({t:d.ok?"ok":"no",u:d.ok||d.no})}
    if(d.bk!=null){back=!!d.bk;return draw()}if(d.back){sel.w0=+d.back;return send({t:"back",s:+d.back})}
    if(d.g){b.disabled=true;return fire(d.g)}
    if(d.shut)big=null;else if(d.big)big={c:+d.big};else if(d.vb)big={k:+d.vb};else if(d.fn)fener=!fener;else if(d.rules)rules=!rules;else if(d.sel)sel.me=+d.sel;
    else if(d.opt)return send({t:"opt",[d.opt]:+d.v});
    else if(d.t){const m={t:d.t};if(d.t=="join"){if(!name.trim()){const n=document.getElementById("pname");n.placeholder="Önce adını yaz";n.classList.add("err");n.focus();return}m.name=name;m.s=sel.me??-1;sel.w0=sel.me;sent=true;setTimeout(()=>{if(!V){sent=false;draw()}},O.net?1500:6000)}
      if(!["bot","unbot"].includes(d.t)){b.disabled=true;last=""}return send(m)}
    draw()});
  return(p,v,g,x)=>{P=p;V=v;gone=!!g;X=x||{};draw()}}

// ---------- Açılış ----------
const app=document.getElementById("app"),HK=LIVE?"ruya1-host":"ruya1-deneme",ME="benimtelefonum00";
const saved=demo=>{const g=store.get(HK);return g&&g.demo===demo&&!g.show&&Date.now()-g.at<6*36e5?g:null};
const resume=()=>{const G=E.G;if(G.phase!="play")return;if(G.dl){G.span=G.nom;G.dl=Date.now()+(E.human()?G.span:Math.min(1500,G.span))}for(const i in G.bt)G.bt[i]=Date.now()+1500+Math.random()*2500};
if(!LIVE){
  app.innerHTML=`<div class="demo"><div class="tv"></div><div class="ph"></div></div>`;
  E.setG(saved(true)||E.fresh(true));E.G.players.forEach(p=>{if(p.bot&&S.includes(p.name))p.name=E.BN.find(n=>!E.G.players.some(q=>q.name==n))});resume();
  const D=app.firstChild;let big=false,pin=null,ndK="";
  // tam ekran: TV her yeri kaplar, telefon sıra sana gelince yandan açılır
  const lay=()=>{const G=E.G,i=G.players.findIndex(p=>p.tok==ME),need=!G.show&&(G.phase!="play"||(G.need||[]).includes(i)),k=[G.phase,G.sub,G.round,need].join();if(k!=ndK){ndK=k;pin=null}D.classList.toggle("tamek",big);D.classList.toggle("tel",big&&(pin??need))};
  const setBig=v=>{big=v;lay();draw()};
  const fs=()=>{if(big){setBig(false);if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});return}setBig(true);document.documentElement.requestFullscreen?.()?.catch?.(()=>{})};
  const tel=()=>{pin=!D.classList.contains("tel");lay()};
  document.addEventListener("fullscreenchange",()=>{if(!document.fullscreenElement&&big)setBig(false)});
  addEventListener("resize",()=>{if(innerWidth<900&&big&&!document.fullscreenElement)setBig(false);else draw()});
  addEventListener("keydown",e=>{if(e.target.tagName=="INPUT"||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;const k=e.key.toLowerCase();if(k=="f"&&(big||innerWidth>=900))fs();else if(k=="t"&&big)tel();else if(k=="escape"&&big)setBig(false)});
  const draw=TV(app.querySelector(".tv"),{big:()=>big,fs,tel}),ph=Phone(app.querySelector(".ph"),a=>{E.act(ME,a);if(a.t=="join")while(E.G.players.length<5){E.addBot();E.commit()}});
  E.hook(()=>{lay();draw();if(E.G.show)return;store.set(HK,E.G);const i=E.G.players.findIndex(p=>p.tok==ME);ph(E.pub(),i<0?null:E.priv(i))});E.commit();window.__E=E;
}else import(window.__live||"./net.js?v=7").then(ROOM?guest:PAIR?pairTV:tvMain).catch(e=>{console.error(e);app.innerHTML='<div class="ph solo"><main><div class="wt"><h2>Bağlanamadı</h2><p>İnterneti kontrol edip sayfayı yenile</p></div></main></div>'});

async function guest(N){ // telefon: önce kapıyı çalar, izin verilince oyuna bağlanır
  app.innerHTML=`<div class="ph solo"></div>`;const b=`rooms/${ROOM}`,O={net:1};
  let L=null,P=null,V=null,mem=false,wait=false,no=false,off=false,gone=false,subs=[];
  const draw=()=>{const x={wait,no,off};if(mem){if(P&&V){if(P.n==V.n)ph(P,V,false,x)}else ph(null,null,gone,x)}else ph(L,null,gone,x)};
  const ph=Phone(app.firstChild,a=>{if(a.t=="join"||a.t=="back"){no=false;const nm=String(a.name||"").trim().slice(0,12);return N.upd(`${b}/knock`,{[me]:JSON.stringify(a.t=="back"?{c:a.s}:{name:nm,s:a.s})}).catch(()=>{no=true;draw()})}
    if(a.t=="cancel")return N.upd(`${b}/knock`,{[me]:null});return N.push(`${b}/in/${me}`,JSON.stringify(a))},O);
  ph(null,null);const wk=()=>navigator.wakeLock?.request("screen").catch(()=>{});addEventListener("pointerdown",wk,{once:true});document.addEventListener("visibilitychange",()=>document.hidden||wk());
  const me=await N.anon();let first=true;
  N.conn(c=>{if(c)first=false;const o=!c&&!first;if(o!=off){off=o;draw()}});
  const watchLob=()=>N.on(`${b}/lob`,d=>{L=d?JSON.parse(d):null;if(L&&L.o!='ruya')L=null;gone=!L;draw()},()=>{L=null;gone=true;draw()});
  let was=false,lob=watchLob();
  N.on(`${b}/knock/${me}`,d=>{if(was&&!d&&!mem)setTimeout(()=>{if(!mem&&!wait){no=true;draw()}},900);was=wait=!!d;draw()});
  N.on(`${b}/members/${me}`,async d=>{const m=d===true;if(m==mem)return;mem=m;subs.forEach(f=>f());subs=[];P=V=null;
    if(m){wait=no=false;gone=false;lob();
      subs=[N.on(`${b}/pub`,d=>{P=d?JSON.parse(d):null;if(!d)gone=true;draw()},()=>{gone=true;P=null;draw()}),N.on(`${b}/priv/${me}`,d=>{V=d?JSON.parse(d):null;draw()})];N.here(`${b}/on/${me}`)}
    else{lob();lob=watchLob()}draw()})}

async function pairTV(N){ // sahibinin telefonu: TV'ye 12 saatlik oda açma izni verir
  app.innerHTML=`<div class="ph solo"></div>`;const el=app.firstChild,show=(t,p,b,k)=>el.innerHTML=`<main><div class="wt"><h2>${t}</h2>${k?`<div class="code">${k}</div>`:""}<p>${p}</p></div>${b?`<button class="go">${b}</button>`:""}</main>`;
  const ask=()=>show("TV'yi aç","TV'de de bu sayı yazıyorsa onayla","Bu TV'yi aç",pin(PAIR));let u=await N.user();
  if(!u||u.anon)show("TV'yi aç","Önce kendi hesabınla gir","Google ile giriş");else ask();
  el.onclick=async e=>{const b=e.target.closest(".go");if(!b)return;b.disabled=true;
    if(!u||u.anon){try{await N.google();u=await N.user();ask()}catch{show("Giriş tamamlanmadı","Tekrar dene","Google ile giriş")}return}
    try{await N.upd("tv",{[PAIR]:Date.now()+12*36e5});show("TV açıldı","Şimdi TV'deki yeni QR'ı okutup müzeye gir")}
    catch{await N.out();u=null;show("Bu hesap açamaz","Oyunun sahibi olan hesapla gir","Google ile giriş")}}}

async function tvMain(N){ // TV: oyunu yönetir. Odayı sunucu kuralları gereği sadece sahibinin Google hesabı açabilir
  app.innerHTML=`<div class="full"><div class="tv"></div></div>`;
  let live=false,paired=false,code="",subs=[],K={},online={};const seen=new Set();
  E.setG(E.fresh(false));gate={m:"Yükleniyor"};
  const hostP=()=>E.G.players.find(p=>p.host),list=()=>Object.entries(K).slice(0,12).map(([u,k])=>{const p=k.c!=null&&E.G.players.find(p=>p.s==k.c&&!p.bot);return k.c!=null?p&&{u,name:p.name,s:p.s,back:1,host:!!p.host}:E.G.phase=="lobby"&&{u,name:k.name||S[k.s]||"Misafir",s:S[k.s]?k.s:0}}).filter(Boolean);
  const alone=()=>{const h=hostP();return !h||online[h.tok]===false}; // kurucunun telefonu yoksa onay TV'de çıkar
  const X={knocks:()=>live?list().filter(k=>alone()||k.host):[],
    async gate(){const u=await N.user();try{if(!u||u.anon&&!paired)await N.google();await openRoom(true)}catch(e){const p=String(e?.code||e).includes("popup");if(!p)await N.out();await door();gate.m=p?"Giriş tamamlanmadı":"Bu hesap oda açamaz";draw()}},
    async close(){subs.forEach(f=>f());subs=[];live=false;await N.upd("rooms",{[code]:null}).catch(()=>{});store.set(HK,null);E.setG(E.fresh(false));K={};gate={b:"Oda aç"};if(paired){paired=false;await N.upd("tv",{[(await N.user()).uid]:null}).catch(()=>{});await door()}draw()},
    async answer(u,ok){const k=K[u];if(!k||!live)return;delete K[u];const o={["knock/"+u]:null},G=E.G;let good=false;
      if(ok&&k.c!=null){const p=G.players.find(p=>p.s==k.c&&!p.bot);if(p){const old=p.tok;if(old!=u){for(const q of ["members/","priv/","notes/","on/"])o[q+old]=null}p.tok=u;good=true}}
      else if(ok){const n=G.players.length;E.addPlayer(u,k.name,k.s);good=G.players.length>n}
      if(good)o["members/"+u]=true;await N.upd(`rooms/${code}`,o);E.commit()}};
  const draw=TV(app.querySelector(".tv"),X);
  const state=()=>{const o={at:N.now,pub:JSON.stringify(E.pub()),lob:JSON.stringify({o:"ruya",phase:E.G.phase,players:E.G.players.map(p=>({name:p.name,s:p.s,bot:p.bot}))})};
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
  if(window.__live)window.__E=E; // sadece testte
  addEventListener("keydown",e=>{if(e.key.toLowerCase()=="f"&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.repeat)(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.())?.catch?.(()=>{})});
  await new Promise(r=>{const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/qrcode-generator@2.0.4/dist/qrcode.js";s.onload=s.onerror=r;document.head.append(s)});
  // aynı odayı iki sekme birden yönetmesin
  if(navigator.locks&&!await new Promise(r=>navigator.locks.request("ruya-tv",{ifAvailable:true},l=>{r(!!l);return l&&new Promise(()=>{})}).catch(()=>r(true)))){gate={m:"Oyun başka bir sekmede açık. Burayı kapatıp oradan devam et."};return draw()}
  const u=await N.user(),g=saved(false);
  if(!u||u.anon)await door();
  else if(g){E.setG(g);resume();await openRoom(false).catch(()=>{gate={b:"Oda aç"};E.setG(E.fresh(false))})}
  else gate={b:"Oda aç"};
  draw();const wake=()=>navigator.wakeLock?.request("screen").catch(()=>{});wake();document.addEventListener("visibilitychange",()=>document.hidden||wake())}
