// Bağlantı, TV katmanı, telefon ekranı ve açılış
import * as E from './engine.js?v=2';
import {face,I} from './art.js?v=2';
const {S,MIN,MAX,CNT0,CNT1,UM,TR,PK0,PK1,PKW}=E;
const LIVE=location.hostname=="alperraykut.github.io"||!!window.__live; // site dışında: tek ekranda deneme
const esc=t=>String(t).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const PAIR=(new URLSearchParams(location.search).get("tv")||"").replace(/[^A-Za-z0-9]/g,"");
const pin=u=>{let h=7;for(const c of u)h=(h*31+c.charCodeAt(0))>>>0;return String(h%9000+1000)};
const ROOM=(new URLSearchParams(location.search).get("oda")||"").toUpperCase().replace(/[^A-Z]/g,"");

// ---------- Ses: hepsi tarayıcıda üretilir ----------
const Snd=(()=>{let c,out,mus,on=store.get("maske-ses")!==false,nb,want=0,bar=0,nx=0;
  const boot=()=>{if(!c)try{c=new (window.AudioContext||webkitAudioContext)();out=c.createGain();out.gain.value=on?.5:0;out.connect(c.destination);mus=c.createGain();mus.gain.value=0;mus.connect(out);
      nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch{c=null}
    if(c?.state=="suspended")c.resume()};
  addEventListener("pointerdown",boot);addEventListener("touchend",boot);document.addEventListener("visibilitychange",()=>{if(!document.hidden&&c)c.resume().catch(()=>{})});
  const tone=(f,t,d,v=.2,type="sine",to,abs)=>{if(!c)return;const o=c.createOscillator(),g=c.createGain(),s=abs??c.currentTime+t;o.type=type;o.frequency.setValueAtTime(f,s);if(to&&to>20)o.frequency.exponentialRampToValueAtTime(to,s+d);g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(v,s+.015);g.gain.exponentialRampToValueAtTime(.001,s+d);o.connect(g).connect(abs?mus:out);o.start(s);o.stop(s+d)};
  const hit=(t,fr,d,v,q=5)=>{if(!c)return;const b=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),s=c.currentTime+t;b.buffer=nb;b.loop=true;f.type="bandpass";f.frequency.value=fr;f.Q.value=q;g.gain.setValueAtTime(v,s);g.gain.exponentialRampToValueAtTime(.001,s+d);b.connect(f).connect(g).connect(out);b.start(s,Math.random());b.stop(s+d)};
  // vals: la minör, melodi her seferinde akor seslerinden kurulur
  const CH=[[110,220,261.6,329.6],[146.8,220,293.7,349.2],[164.8,207.7,246.9,329.6],[110,220,261.6,329.6],[174.6,220,261.6,349.2],[130.8,196,261.6,329.6],[164.8,207.7,246.9,293.7],[110,220,261.6,329.6]],B=.46;
  setInterval(()=>{if(!c||c.state!="running"||!nb)return;const w=want*(on?1:0);mus.gain.setTargetAtTime(w,c.currentTime,.7);if(!want||document.hidden){nx=0;return}if(nx<c.currentTime)nx=c.currentTime+.1;
    while(nx<c.currentTime+1.2){const h=CH[bar++%8];tone(h[0],0,1,.16,"triangle",0,nx);for(const k of[1,2])for(const f of h.slice(1))tone(f,0,.34,.028,"triangle",0,nx+k*B);let p=h[1+Math.random()*3|0]*2;for(const k of Math.random()<.5?[0,1,2]:[0,1.5,2]){tone(p,0,.7,.05,"sine",0,nx+k*B);tone(p*2,0,.4,.014,"triangle",0,nx+k*B);p=h[1+Math.random()*3|0]*2}nx+=3*B}},300);
  const beat=(from,to)=>{let t=from,g=1.05;while(t<to){tone(60,t,.24,.5);tone(50,t+.19,.26,.36);t+=g;g=Math.max(.52,g*.93)}};
  return{get on(){return on},toggle(){on=!on;store.set("maske-ses",on);if(out)out.gain.value=on?.5:0},music(v){want=v},
    open(){[220,261.6,329.6,440,523.3,659.3].forEach((f,i)=>tone(f,1+i*.8,3.4,.08,"triangle"))},deal(n){for(let i=0;i<n;i++)hit(.6+i*.26,1800,.4,.3,1.2);[329.6,440,523.3].forEach((f,i)=>tone(f,3.2+i*.14,1.6,.08))},
    turn(){tone(440,0,.6,.08,"triangle");tone(659.3,.13,1,.07,"triangle")},clue(){[523.3,659.3,880].forEach((f,i)=>tone(f,i*.09,1.2,.08))},
    votes(n,v){for(let i=0;i<n;i++){const t=(CNT0+i*CNT1)/1000*v;hit(t,240,.16,1);tone(118,t,.26,.28)}},tie(){tone(311,0,1.4,.12,"triangle");tone(329.6,0,1.4,.12,"triangle")},
    mask(from,T,ev,v){const s=1/1000*v;beat(from*s,T.dark*s);tone(70,from*s,(T.dark-from)*s,.07,"sawtooth",140);const k=T.dark*s;hit(k,500,.12,1.2,2);for(const [d,f] of [[.95,2100],[1.12,1700],[1.22,2400]].map(x=>[x[0]*v,x[1]]))hit(k+d,f,.09,1,7);
      const o=T.on*s;if(ev){for(const f of[55,58.3,82.4,116.5])tone(f,o,3.4,.17,"sawtooth",f*.8);tone(740,o,1.6,.07,"square",180);hit(o,180,1.8,1.3,.8);for(let i=0;i<6;i++)tone(196-i*9,o+1.2+i*.17,.15,.13,"sawtooth",150-i*9)}else{[523.3,659.3,784,1046.5,1318.5,1568].forEach((f,i)=>tone(f,o+i*.09,2.4,.1,"triangle"));for(let i=0;i<14;i++)tone(1800+Math.random()*2200,o+.4+i*.12,.5,.022)}},
    sweep(v){for(let i=0;i<13;i++){const t=Math.pow(i/13,1.7)*3.9*v;hit(t,900+i*40,.07,.8,8);tone(196+i*8,t,.18,.06)}},
    pick(n,ok,v){for(let i=0;i<n;i++)hit((PK0+i*PK1)/1000*v,700,.12,1,6);const a=(PK0+n*PK1)/1000*v,b=a+PKW/1000*v;beat(a,b);if(ok)[523.3,659.3,784,1046.5,1318.5].forEach((f,i)=>tone(f,b+i*.1,2.2,.12,"triangle"));else [392,349.2,293.7].forEach((f,i)=>tone(f,b+i*.22,1.3,.12,"triangle"))},
    score(){[440,554.4,659.3].forEach((f,i)=>tone(f,i*.12,1.8,.09,"triangle"))},win(){[262,330,392,523,659,784].forEach((f,i)=>tone(f,i*.14,2.4,.15,"triangle"));[523,659,784,1047].forEach((f,i)=>tone(f,1.4+i*.2,2.6,.1))}}})();

// ---------- TV ----------
let qrSvg="",gate=null;
const NAME="Son Maske";
const newG=d=>E.fresh(d,store.get("maske-used")||[]);
const seg=(o,k,list)=>`<div class="seg">${list.map(([v,l])=>`<button data-opt="${k}" data-v="${v}" aria-pressed="${o[k]==v}">${l}</button>`).join("")}</div>`;
const settings=(o,n)=>seg(o,"tur",[[3,"3 tur"],[5,"5 tur"],[8,"8 tur"]])+(n>=6?seg(o,"sah",[[1,"1 sahtekâr"],[2,"2 sahtekâr"]]):"")+seg(o,"sure",[[0,"Süresiz"],[1,"Süreli"]]);
const BEK='<i class="bk" aria-label="bekleniyor"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12M6 21h12M7.500 3c0 5 4.500 6 4.500 9s-4.500 4-4.500 9M16.500 3c0 5-4.500 6-4.500 9s4.500 4 4.500 9"/></svg></i>';
const at=ms=>`style="animation-delay:${((ms-E.el())/1000*E.SP.v).toFixed(2)}s"`; // sahnenin o anında belirsin, sayfa yenilense de
const wn=x=>typeof x=="number"?E.W[x].w:x; // eski kayıtlarda numara
const names=(a,n)=>a.map(i=>esc(n[i].name)).join(a.length==2?" ve ":", ");
function stage(G){
  const n=G.players,s=G.sub,p=n[G.turn];
  if(G.phase=="lobby"){const seats=Array.from({length:MAX},(_,i)=>n[i]?`<div class="seat">${face(n[i].s)}<b>${esc(n[i].name)}</b></div>`:G.demo?"":`<div class="seat"><i></i><b>&nbsp;</b></div>`).join("");
    if(G.demo)return{k:"lob",c:"title",h:`<h1>${NAME}</h1>`,live:`<div class="seats">${seats}</div>`};
    if(gate)return{k:"gate",c:"lob",h:`<h1>${NAME}</h1>`,live:"",side:`<div class="set">${gate.q?`<div class="qr">${gate.q}</div><div class="code">${gate.c}</div>`:""}${gate.m?`<p class="gm">${gate.m}</p>`:""}${gate.b?`<button class="big" data-a="gate">${gate.b}</button>`:""}</div>`};
    return{k:"lob"+G.code,c:"lob",h:`<h1>${NAME}</h1>`,live:`<div class="seats">${seats}</div>`,side:`<div class="qr">${qrSvg}</div><div class="code">${G.code}</div><div class="set">${settings(G.opt,n.length)}<div class="seg"><button data-a="unbot">− Bot</button><button data-a="bot">+ Bot</button></div><button class="big" data-a="start" ${n.length<MIN?"disabled":""}>${n.length<MIN?`${n.length} / ${MIN}`:"Başlat"}</button></div>`}}
  if(G.phase=="end")return{k:"end",c:"endc",h:`<p>Balonun yıldızı</p><h1>${names(G.win,n)}</h1><button class="big" data-a="again">Tekrar</button>`};
  if(s=="open")return{k:"open",c:"title op",h:`<h1>${NAME}</h1>`};
  const cat=G.w!=null?E.C[E.W[G.w].k].n:"",R=G.round,two=E.nImp()==2;
  if(s=="deal"||s=="look")return{k:"d"+R,c:"top",h:`<p>Tur ${R} / ${G.opt.tur}</p><h1>${cat}</h1>`,live:`<p>${s=="look"?"Kartına telefonundan gizlice bak":two?"İki kişi kelimeyi bilmiyor":"Bir kişi kelimeyi bilmiyor"}</p>`};
  if(s=="clue")return{k:"c"+R+"."+G.clues.length,c:"low",h:`<div class="who">${face(p.s)}<div><h2>${esc(p.name)}</h2><p>ipucu yazıyor</p></div></div>`};
  if(s=="clued")return{k:"e"+R+"."+G.clues.length,c:"say",h:`<h1>${esc(G.clues.at(-1).x)}</h1>`};
  if(s=="talk")return{k:"t"+R,c:"top",h:`<h1>Kim sahtekâr?</h1><p>Konuşun, hazır olan telefonundan bassın</p>`};
  if(s=="ask")return{k:"q"+R+"."+G.el,c:"top",h:`<p>${G.el}. el bitti</p><h1>Oylama olsun mu?</h1><p>Konuşun, telefonundan seç</p>`};
  if(s=="asked")return{k:"qa"+R+"."+G.el,c:"top qs",h:`<h1>${G.ask.go?"Oylamaya geçiyoruz":G.ask.y==G.ask.n?"Eşit, bir el daha!":"Bir el daha!"}</h1><div class="sk"><span class="${G.ask.go?"k":""}"><b>${G.ask.y}</b>Oylama</span><span class="${G.ask.go?"":"k"}"><b>${G.ask.n}</b>Devam</span></div>`};
  if(s=="tie")return{k:"b"+R,c:"top",h:`<h1>Berabere!</h1><p>${names(G.tie,n)} arasında yeniden oylanıyor</p>`};
  if(s=="vote")return{k:"v"+R+!!G.tie,c:"top",h:`<h1>Oy zamanı</h1><p>${G.tie?names(G.tie,n)+" arasından seç":"Sahtekârı telefonundan seç"}</p>`};
  if(s=="count")return{k:"o"+R+!!G.tie,c:"top sml",h:`<h1>Oylar</h1>`};
  if(s=="unmask"){const o=n[G.out],im=G.imp.includes(G.out);return{k:"u"+R,c:"unm",h:`<h2 class="tz">${esc(o.name)}</h2><h1 class="${im?"kz":"al"}" ${at(UM.txt)}>${im?"Sahtekâr!":"Masum!"}</h1>`}}
  if(s=="truth"){const o=n[G.look];return{k:"y"+R+"."+G.shown.length,c:"unm",h:`<h2 class="tz">${G.imp.length>1&&G.shown.some(i=>G.imp.includes(i))?"Diğer sahtekâr kim?":"Peki sahtekâr kim?"}</h2><h1 class="kz" ${at(TR.txt)}>${esc(o.name)}</h1>`}}
  if(s=="guess"||s=="pick"){const a=PK0+(G.gone||[]).length*PK1+PKW;return{k:s+R,c:"wrd",h:`<h2>${s=="guess"?"Son şans: kelimeyi bilirse turu çalar":esc(n[G.out].name)+" seçti"}</h2><div class="cards">${G.opts.map(w=>{const g=s=="pick"?G.gone.indexOf(w):-1,r=wn(w)==E.W[G.w].w;return`<div class="${s=="pick"?(g>=0?"gn0":r?"rgt":"wrg")+(w===G.pickW?" pk":""):""}" ${s=="pick"?at(g>=0?PK0+g*PK1:a):""}>${esc(wn(w))}</div>`}).join("")}</div>${s=="pick"?`<h1 class="${G.got?"al":"nt"}" ${at(a+350)}>${G.got?"Bildi!":"Bilemedi!"}</h1>`:""}`}}
  if(s=="reveal")return{k:"r"+R,c:"top rv",h:`<p>Kelime</p><h1>${esc(E.W[G.w].w)}</h1><p>${G.res=="kacti"?names(G.imp,n)+" herkesi kandırdı":G.res=="caldi"?esc(n[G.out].name)+" kelimeyi bildi, turu çaldı":"Sahtekâr yakalandı"}</p>`};
  return{k:s,c:"",h:""}}
function TV(el,X={}){
  el.innerHTML=`<canvas></canvas><div class="lb"></div><div class="ov"><div class="vig"></div><i class="bar"></i><div class="stage"></div><div class="strip"></div><div class="kn"></div><button class="rq" data-a="qr" hidden></button><div class="shm" hidden>${[["acilis","Açılış"],["dagit","Kartlar dağılıyor"],["yakala","Sahtekâr yakalanıyor"],["masum","Masum suçlanıyor"],["devam","Oylama olsun mu"],["kelime","Son şans"],["final","Final"]].map(([k,t])=>`<button data-show="${k}">${t}</button>`).join("")}</div><div class="ctl"></div></div>`;
  const $=q=>el.querySelector(q),ov=$(".ov"),st=$(".stage"),strip=$(".strip"),ctl=$(".ctl"),lb=$(".lb");let k0=null,live0="",side0="",sk="",tm=0,snd="",scene=null,ctl0="",kn0="",lk="";
  // oylar kişinin başının üstünde birikir: 3B konumu izler
  const onFrame=rs=>{const G=E.G,on=G.phase=="play"&&G.sub=="count",key=on&&rs.length?[G.gid,G.round,!!G.tie,rs.length].join():"";
    if(key!=lk){lk=key;lb.innerHTML=!key?"":G.players.map((_,i)=>`<div class="tag"><div class="vs">${G.ord.map((j,q)=>G.votes[j]==i?`<span ${at(CNT0+q*CNT1)}>${face(G.players[j].s)}<b>${esc(G.players[j].name)}</b></span>`:"").join("")}</div></div>`).join("")}
    if(!key)return;[...lb.children].forEach((d,i)=>{const r=rs[i];if(r)d.style.transform=`translate(${r.x}px,${r.y}px)`})};
  import('./scene.js?v=2').then(m=>{scene=window.__scene=m.createScene($("canvas"),{low:innerWidth<700,manual:window.__manual,onFrame});scene.sync(E.G)}).catch(e=>{console.warn("3B açılamadı",e);el.classList.add("no3d")});
  function draw(){const G=E.G,o=stage(G),s=G.sub,play=G.phase=="play";o.k=G.gid+o.k;
    ov.classList.toggle("cine",play&&["open","unmask","truth","guess","pick"].includes(s));ov.classList.toggle("rvl",s=="reveal");ov.classList.toggle("nostrip",!play||["open","unmask","truth","guess","pick"].includes(s));
    const fill=()=>{st.className="stage "+o.c;st.innerHTML=o.side!=null?`<div>${o.h}<div class="live">${o.live}</div></div><div class="side">${o.side}</div>`:o.h+`<div class="live">${o.live||""}</div>`;live0=o.live;side0=o.side};
    if(o.k!=k0){const had=k0!=null;k0=o.k;clearTimeout(tm);if(had&&!["unmask","truth","pick"].includes(s)){st.classList.add("off");tm=setTimeout(fill,320*E.SP.v)}else fill()}
    else if(!st.classList.contains("off")){if(o.live!=live0&&st.querySelector(".live"))st.querySelector(".live").innerHTML=live0=o.live||"";if(o.side!=side0&&st.querySelector(".side"))st.querySelector(".side").innerHTML=side0=o.side}
    const nk=G.gid+G.players.map(p=>p.tok).join();if(nk!=sk){sk=nk;strip.innerHTML=G.players.map(p=>`<div class="med"><span class="ip"></span><div class="mf">${face(p.s)}<u></u>${BEK}</div><b>${esc(p.name)}</b><em></em></div>`).join("")}
    [...strip.children].forEach((m,i)=>{const p=G.players[i],w=(G.need||[]).includes(i),act=["look","talk","ask","vote"].includes(s),gn=s=="reveal"&&G.gain?G.gain[i]:0;m.classList.toggle("on",i==G.turn);m.classList.toggle("w",w);m.classList.toggle("dn",act&&!w);m.classList.toggle("im",s=="reveal"&&G.imp.includes(i));
      const ip=m.querySelector(".ip"),it=(G.clues||[]).filter(c=>c.i==i).map(c=>{const k=(E.G.players.length>6?10:13)/Math.max(1,c.x.length);return`<i ${k<1?`style="font-size:${Math.max(.78,k*1.12).toFixed(2)}em;white-space:normal;text-align:center"`:""}>${esc(c.x)}</i>`}).join("");if(ip.dataset.t!=it){ip.dataset.t=it;ip.innerHTML=it}
      const u=m.querySelector("u"),pt=String(p.pt||0);if(u.textContent!=pt){if(s=="reveal"&&u.textContent)setTimeout(()=>u.textContent=String(E.G.players[i]?.pt??pt),3400*E.SP.v);else u.textContent=pt}
      const em=m.querySelector("em"),t=s=="reveal"&&gn?"+"+gn:"";if(em.textContent!=t)em.textContent=t});
    const c=(E.canSkip()?`<button data-a="skip" aria-label="Geç" title="Geç">${I.skip}</button>`:"")+(G.demo?`<button data-a="show" aria-label="Sahneler" title="Sahneleri izle">${I.clap}</button>`:"")+(play&&G.demo?`<button data-a="ff" aria-label="Hızlandır" aria-pressed="${E.SP.v<1}">${I.ff}</button>`:"")+`<button data-a="snd" aria-label="Ses">${Snd.on?I.snd:I.mute}</button>`+(!G.demo&&!gate&&G.phase!="lobby"?`<button data-a="qr" aria-label="Geri dönüş QR kodu" title="Oyundan düşen bu QR ile döner">${I.qr}</button>`:"")+(X.big?.()?`<button data-a="tel" aria-label="Telefonu göster veya gizle" title="Telefonu göster / gizle (T)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="6.500" y="3" width="11" height="18" rx="2.500"/><path d="M11 18h2"/></svg></button>`:"")+(!G.demo||innerWidth>=900?`<button data-a="fs" aria-label="Tam ekran" title="Tam ekran (F)" aria-pressed="${!!X.big?.()}">${I.fs}</button>`:"")+(G.phase!="lobby"||!G.demo&&!gate?`<button data-a="new" aria-label="${G.phase=="lobby"?"Odayı kapat":"Oyunu bitir"}" title="${G.phase=="lobby"?"Odayı kapat":"Oyunu bitir"}">${I.x}</button>`:"");if(c!=ctl0)ctl.innerHTML=ctl0=c;
    const kh=(X.knocks?.()||[]).slice(0,2).map(k=>`<div>${face(k.s)}<span><b>${esc(k.name)}</b>${k.back?"geri dönüyor":"katılmak istiyor"}</span><button data-ok="${k.u}" aria-label="İzin ver">✓</button><button data-no="${k.u}" aria-label="Reddet">✕</button></div>`).join("");if(kh!=kn0)$(".kn").innerHTML=kn0=kh;
    Snd.music(!play||s=="open"?.8:["unmask","truth","guess","pick","count"].includes(s)?0:.3);
    const sn=[G.gid,G.phase,s,G.round,(G.clues||[]).length,!!G.tie,(G.shown||[]).length].join();if(sn!=snd){const had=snd;snd=sn;if(had){const v=E.SP.v;if(s=="open")Snd.open();if(s=="deal")Snd.deal(G.players.length);if(s=="clue")Snd.turn();if(s=="clued")Snd.clue();if(s=="vote"||s=="talk"||s=="ask")Snd.turn();if(s=="asked")G.ask.go?Snd.clue():Snd.tie();if(s=="count")Snd.votes(G.ord.length,v);if(s=="tie")Snd.tie();
      if(s=="unmask")Snd.mask(300,UM,G.imp.includes(G.out),v);if(s=="truth"){Snd.sweep(v);Snd.mask(TR.stop-400,TR,true,v)}if(s=="pick")Snd.pick(G.gone.length,G.got,v);if(s=="reveal")Snd.score();if(G.phase=="end")Snd.win()}}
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
  setInterval(()=>{const G=E.G,bar=$(".bar");if(G?.show&&kept&&(G.show=="acilis"?G.round>0:G.show=="dagit"?G.sub=="look":G.show=="devam"?G.sub=="clue"||G.sub=="vote":G.show=="final"?Date.now()-G.at>11000:G.round>1))return leave();if(!G||G.phase!="play"){bar.style.width=0;return}
    if(E.tick())E.commit();
    if(G.dl){const left=G.dl-Date.now();bar.style.width=E.human()&&G.opt.sure?Math.max(0,left/G.span*100)+"%":0;if(left<=0){E.auto();E.commit()}}else bar.style.width=0},120);
  return draw}

// ---------- Telefon ----------
function Phone(el,send,O={}){
  let P=null,V=null,X={},sel={},name=store.get("maske-name")||"",sent=false,gone=false,back=false,phase="",vk="",last="",txt="",rules=false,kn="",pk=false,saw=false,vt=null,gw=null,err="";
  const tile=(i,d)=>`<button class="t" data-sel="${i}" aria-pressed="${sel.me===i}" ${d?"disabled":""}>${face(i)}<b>${S[i]}</b></button>`;
  const HOW=`<div class="how"><p><b>1.</b> Herkesin kartında aynı gizli kelime yazar. Sahtekârın kartında yazmaz, o sadece konuyu bilir.</p><p><b>2.</b> Sırayla kelimeyle ilgili kısa bir ipucu yazılır. Çok açık yazarsan sahtekâr kelimeyi anlar.</p><p><b>3.</b> Her elin sonunda oylama olsun mu diye sorulur. Eşitlikte bir el daha dönülür. En çok 4 el, sonra oylama.</p><p><b>4.</b> Oylamada en çok oy alanın maskesi düşer.</p><p><b>5.</b> Yakalanan sahtekâr kelimeyi bilirse turu çalar.</p><p><b>Puan:</b> Kaçan sahtekâr 3, yakalanıp kelimeyi bilen 2 alır. Sahtekâr yakalanır ve kelimeyi bilemezse diğer herkes 2 alır. Oyu doğru olan ayrıca 1 alır.</p></div>`;
  function lobby(){
    if(!P)return["w"+gone,`<div class="wt"><h2>${gone?"Oda kapalı":"Bağlanıyor"}</h2>${gone?"<p>QR'ı yeniden okut</p>":""}</div>`];
    if(X.wait)return["wait",`<div class="wt">${sel.w0!=null?face(sel.w0):""}<h2>İzin bekleniyor</h2><p>Oyun kurucu onaylayınca gireceksin</p></div><button class="go q" data-t="cancel">Vazgeç</button>`];
    const who=P.players.filter(p=>!p.bot),no=X.no?'<p class="gm">Bu istek kabul edilmedi</p>':"";
    if(P.phase!="lobby"||back)return["wx",`<h2>${P.phase!="lobby"?"Oyun sürüyor":"Hangisi sendin?"}</h2>${no}<p class="note">Oyundaysan maskeni seç, kaldığın yerden devam et</p><div class="g4">${who.map(p=>`<button class="t" data-back="${p.s}">${face(p.s)}<b>${esc(p.name)}</b></button>`).join("")}</div>${P.phase=="lobby"?'<button class="go q" data-bk="">Yeni katılıyorum</button>':""}`];
    const tk=P.players.map(p=>p.s);if(tk.length>=MAX)return["wf","<div class='wt'><h2>Oda dolu</h2></div>"+(O.net?'<button class="go q" data-bk="1">Zaten oyundaydım</button>':"")];if(tk.includes(sel.me))delete sel.me;
    return["join",`<h2>Maskeni seç</h2>${no}<input id="pname" aria-label="Adın" placeholder="Adın" maxlength="12" autocomplete="off" value="${esc(name)}"><div class="g4">${S.map((_,i)=>tile(i,tk.includes(i))).join("")}</div><button class="go" data-t="join" ${sent?"disabled":""}>Baloya gir</button>${O.net&&who.length?'<button class="go q" data-bk="1">Zaten oyundaydım</button>':""}`]}
  // gizli kart: sadece basılı tutunca görünür, iki tarafta da aynı biçimde
  const card=big=>`<button class="kart ${big?"bg1":""} ${pk?"on":""}" data-peek="1"><span class="on1">${V.im?`<small>Sahtekâr sensin</small><b>${esc(P.cat)}</b><small>Konuyu biliyorsun, belli etme</small>`:`<small>${esc(P.cat)}</small><b>${esc(V.w)}</b><small>Çok açık verme</small>`}</span><span class="ar">${I.mask}<b>${big?"Basılı tut ve bak":"Kartım"}</b></span></button>`;
  const clist=(hl)=>P.clues.length?`<div class="cl2">${P.players.map((p,i)=>{const c=P.clues.filter(c=>c.i==i);return c.length?`<div class="${i==V.i?"me":""}">${face(p.s)}<b>${esc(p.name)}</b><span>${c.map(c=>`<i>${esc(c.x)}</i>`).join("")}</span></div>`:""}).join("")}</div>`:"";
  const tv=(h,t="")=>`<div class="wt"><h2>${h}</h2>${t?`<p>${t}</p>`:""}</div>`;
  function game(){
    const n=P.players,me=n[V.i],s=P.sub,cur=n[P.turn],mine=P.turn==V.i,need=P.need.includes(V.i),R=P.round;
    if(P.phase=="lobby"){const bots=n.filter(p=>p.bot).length,hw=`<button class="go q" data-rules="1">${rules?"Kuralları kapat":"Nasıl oynanır?"}</button>${rules?HOW:""}`;if(!me.host)return["lw"+rules,`<div class="wt">${face(me.s)}<h2>${esc(me.name)}</h2><p>${n.length} kişi hazır</p></div>${hw}`];
      return["ls"+rules,`<h2>${n.length} kişi</h2>${settings(P.opt,n.length)}<div class="step"><button data-t="unbot" aria-label="Bot çıkar">−</button><b>${bots} bot</b><button data-t="bot" aria-label="Bot ekle">+</button></div>${hw}<button class="go" data-t="start" ${n.length<MIN?"disabled":""}>${n.length<MIN?`En az ${MIN} kişi`:"Başlat"}</button>`]}
    if(P.phase=="end"){const o=n.map((p,i)=>i).sort((a,b)=>n[b].pt-n[a].pt);return["end",`<h2>${P.win.includes(V.i)?"Kazandın!":names(P.win,n)+" kazandı"}</h2><div class="sc">${o.map(i=>`<div class="${i==V.i?"me":""}">${face(n[i].s)}<b>${esc(n[i].name)}</b><u>${n[i].pt}</u></div>`).join("")}</div><button class="go" data-t="again">Tekrar</button>`]}
    if(s=="open")return["open",tv("Balo başlıyor","TV'ye bak")];
    if(s=="deal")return["dl"+R,tv("Kartlar dağılıyor","Kimse telefonunu görmesin")];
    if(s=="look")return need?["lk"+R,`<h2>Gizli kartın</h2><p class="note">Yanındakilere gösterme</p>${card(1)}<button class="go" data-t="seen" ${saw?"":"disabled"}>${saw?"Gördüm":"Önce kartına bak"}</button>`]:["lz"+R,`<h2>Hazırsın</h2><p class="note">Diğerleri kartına bakıyor</p>${card(1)}`];
    if(s=="clue"&&mine)return["cm"+P.clues.length,`<h2>Sıra sende</h2>${card()}<input id="ctxt" aria-label="İpucun" placeholder="Kısa bir ipucu yaz" maxlength="24" autocomplete="off" enterkeyhint="send" value="${esc(txt)}"><p class="gm" id="er">${err}</p><button class="go" data-g="clue" ${txt.trim()&&!sent?"":"disabled"}>Gönder</button>${clist()}`];
    if(s=="clue"||s=="clued")return["cw"+R,`<h2>${s=="clue"?esc(cur.name)+" yazıyor":"“"+esc(P.clues.at(-1).x)+"”"}</h2>${card()}${clist()}`];
    if(s=="talk")return["tk"+R,`<h2>Kim sahtekâr?</h2>${card()}${clist()}<button class="go" data-t="ready" ${need?"":"disabled"}>${need?"Oy vermeye hazırım":"Diğerleri bekleniyor"}</button>`];
    if(s=="ask")return["as"+R+P.el,`<h2>Oylama olsun mu?</h2>${card()}${clist()}${need?`<div class="row yn"><button class="go q" data-yn="">Bir el daha</button><button class="go" data-yn="1">Oylayalım</button></div>`:`<button class="go" disabled>Diğerleri bekleniyor</button>`}`];
    if(s=="asked")return["ad"+R+P.el,tv(P.ask.go?"Oylamaya geçiyoruz":"Bir el daha!",`${P.ask.y} oylama, ${P.ask.n} devam`)];
    if(s=="tie")return["ti"+R,tv("Berabere!","Yeniden oylanacak")];
    if(s=="vote"){if(!need)return["vd"+R,`<div class="wt">${V.voted>=0?face(n[V.voted].s):""}<h2>${V.voted>=0?"Oyun: "+esc(n[V.voted].name):"Oylama"}</h2><p>Diğerleri bekleniyor</p></div>`];
      return["vt"+R+!!P.tie,`<h2>Sahtekâr kim?</h2><div class="cl2 vv">${n.map((p,i)=>i==V.i||P.tie&&!P.tie.includes(i)?"":`<button data-vt="${i}" aria-pressed="${vt===i}">${face(p.s)}<b>${esc(p.name)}</b><span>${P.clues.filter(c=>c.i==i).map(c=>`<i>${esc(c.x)}</i>`).join("")}</span></button>`).join("")}</div><button class="go" data-g="vote" ${vt==null||sent?"disabled":""}>Oy ver</button>`]}
    if(s=="count")return["co"+R,tv("Oylar açılıyor","TV'ye bak")];
    if(s=="unmask")return["um"+R,tv(P.out==V.i?"Gözler sende":"Maske düşüyor","TV'ye bak")];
    if(s=="truth")return["tr"+R,tv("TV'ye bak","Gerçek sahtekâr aranıyor")];
    if(s=="guess")return P.out==V.i?["gu"+R,`<h2>Yakalandın! Kelime neydi?</h2><p class="note">Bilirsen turu çalarsın</p><div class="wg">${P.opts.map((w,k)=>`<button data-gw="${k}" aria-pressed="${gw===k}">${esc(wn(w))}</button>`).join("")}</div><button class="go" data-g="guess" ${gw==null||sent?"disabled":""}>Son cevabım</button>`]:["gw"+R,tv(esc(n[P.out].name)+" kelimeyi arıyor","Belli etme")];
    if(s=="pick")return["pi"+R,tv("Bildi mi?","TV'ye bak")];
    if(s=="reveal"&&P.res){const g=P.res.gain[V.i],im=P.res.imp.includes(V.i),k=P.res.k;return["rv"+R,`<div class="wt"><div class="gn ${g?"":"z"}">+${g}</div><p>${im?(g==3?"Kimse seni yakalayamadı":g==2?"Yakalandın ama kelimeyi bildin":"Bu tur yakalandın"):P.res.imp.includes(P.res.votes[V.i])?"Sahtekârı doğru bildin":k=="yakalandi"?"Sahtekâr yakalandı":"Bu sefer kandın"}</p><p>Kelime: <b>${esc(P.res.w)}</b></p><p>Toplam <b>${me.pt}</b></p></div>`]}
    return["x"+s,tv("TV'ye bak")]}
  function top(){const k=V?.kn?.[0];let h="";if(X.off)h+='<div class="tp off">Bağlantı koptu, yeniden bağlanıyor</div>';
    if(k)h+=`<div class="tp ask"><span class="f">${face(k.s)}</span><span><b>${esc(k.name)}</b> ${k.back?"geri dönmek istiyor":"katılmak istiyor"}</span><button data-ok="${k.u}" aria-label="İzin ver">✓</button><button data-no="${k.u}" aria-label="Reddet">✕</button></div>`;
    if(P.phase!="play")return h;const act=["look","talk","ask","vote"].includes(P.sub);
    return h+`<div class="tp">${P.players.map((p,i)=>`<span class="f ${i==P.turn?"an":""} ${P.need.includes(i)?"wt2":act?"ok":""}">${face(p.s)}<u>${p.pt}</u><small>${esc(p.name)}</small>${P.need.includes(i)?BEK:""}</span>`).join("")}</div>`}
  const buzz=()=>{try{navigator.vibrate?.([160,80,160])}catch{}};
  setInterval(()=>{if(V&&P?.phase=="play"&&P.need.includes(V.i)&&!document.hidden&&P.need.length==1&&document.activeElement?.id!="ctxt")buzz()},9000);
  function draw(){
    if(pk)return; // kart basılıyken ekran yenilenmez, bırakınca güncellenir
    let k,h,tp="";
    if(!V||!P||!P.players[V.i])[k,h]=lobby();
    else{const f=[P.gid,P.phase,P.round,P.sub,P.clues.length,!!P.tie].join();if(f!=phase){phase=f;sent=false;vt=gw=null;err="";if(P.sub=="deal")saw=false;if(P.sub!="clue")txt=""}
      const nd=P.phase=="play"&&P.need.includes(V.i)?f:"";if(nd&&nd!=kn)buzz();kn=nd;[k,h]=game();tp=top()}
    const all=tp+h;if(all==last)return;last=all;
    const ip=document.activeElement,ty=ip&&el.contains(ip)&&ip.tagName=="INPUT"?ip.id:"",ps=ty?ip.selectionStart:0,sc=el.querySelector("main")?.scrollTop||0;
    el.innerHTML=`${tp}<main class="${k!=vk?"in":""}">${h}</main>`;if(k==vk)el.querySelector("main").scrollTop=sc;vk=k;
    if(ty){const i=document.getElementById(ty);if(i){i.focus({preventScroll:true});i.setSelectionRange(ps,ps)}}}
  const fire=g=>{let m;if(g=="clue"){err=E.bad(txt,P.clues,V.im?"":V.w);if(err)return draw();m={t:"clue",x:txt.trim()}}else m=g=="vote"?{t:"vote",k:vt}:{t:"guess",w:gw};sent=true;document.activeElement?.blur?.();send(m);draw()};
  const peek=v=>{if(pk==v)return;pk=v;el.querySelectorAll(".kart").forEach(k=>k.classList.toggle("on",v));if(v&&P?.sub=="look")saw=true;if(!v)draw()};
  el.addEventListener("pointerdown",e=>{if(e.target.closest("[data-peek]")){peek(true)}});for(const x of["pointerup","pointercancel","blur"])addEventListener(x,()=>peek(false));
  el.addEventListener("keydown",e=>{if((e.key==" "||e.key=="Enter")&&e.target.closest?.("[data-peek]")){e.preventDefault();peek(true)}if(e.key=="Enter"&&e.target.id=="ctxt"&&txt.trim())fire("clue")});addEventListener("keyup",()=>peek(false));
  el.addEventListener("contextmenu",e=>{if(e.target.closest("[data-peek]"))e.preventDefault()});
  el.addEventListener("input",e=>{if(e.target.id=="pname"){name=e.target.value;store.set("maske-name",name)}if(e.target.id=="ctxt"){txt=e.target.value;err="";const b=el.querySelector('[data-g="clue"]'),r=el.querySelector("#er");if(b)b.disabled=sent||!txt.trim();if(r)r.textContent=""}});
  el.addEventListener("click",e=>{const b=e.target.closest("button");if(!b||b.disabled||b.dataset.peek)return;const d=b.dataset;
    if(d.ok||d.no){b.disabled=true;return send({t:d.ok?"ok":"no",u:d.ok||d.no})}
    if(d.bk!=null){back=!!d.bk;return draw()}if(d.back){sel.w0=+d.back;return send({t:"back",s:+d.back})}
    if(d.g)return fire(d.g);if(d.yn!=null){el.querySelectorAll("[data-yn]").forEach(x=>x.disabled=true);return send({t:"yn",y:!!d.yn})}
    if(d.vt)vt=+d.vt;else if(d.gw)gw=+d.gw;else if(d.rules)rules=!rules;else if(d.sel)sel.me=+d.sel;
    else if(d.opt)return send({t:"opt",[d.opt]:+d.v});
    else if(d.t){const m={t:d.t};if(d.t=="join"){if(!name.trim()){const n=document.getElementById("pname");n.placeholder="Önce adını yaz";n.classList.add("err");n.focus();return}m.name=name;m.s=sel.me??-1;sel.w0=sel.me;sent=true;setTimeout(()=>{if(!V){sent=false;draw()}},O.net?1500:6000)}
      if(!["bot","unbot"].includes(d.t)){b.disabled=true;last=""}return send(m)}
    draw()});
  return(p,v,g,x)=>{P=p;V=v;gone=!!g;X=x||{};draw()}}

// ---------- Açılış ----------
const app=document.getElementById("app"),HK=LIVE?"maske1-host":"maske1-deneme",ME="benimtelefonum00";
const saved=demo=>{const g=store.get(HK);return g&&g.demo===demo&&!g.show&&Date.now()-g.at<6*36e5?g:null};
const resume=()=>{const G=E.G;if(G.phase!="play")return;if(G.dl){G.span=G.nom;G.dl=Date.now()+(E.human()?G.span:Math.min(1500,G.span))}for(const i in G.bt)G.bt[i]=Date.now()+1500+Math.random()*2500};
if(!LIVE){
  app.innerHTML=`<div class="demo"><div class="tv"></div><div class="ph"></div></div>`;
  E.setG(saved(true)||newG(true));resume();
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
  E.hook(()=>{lay();draw();if(E.G.show)return;store.set(HK,E.G);store.set("maske-used",E.G.used);const i=E.G.players.findIndex(p=>p.tok==ME);ph(E.pub(),i<0?null:E.priv(i))});E.commit();window.__E=E;
}else import(window.__live||"./net.js?v=2").then(ROOM?guest:PAIR?pairTV:tvMain).catch(e=>{console.error(e);app.innerHTML='<div class="ph solo"><main><div class="wt"><h2>Bağlanamadı</h2><p>İnterneti kontrol edip sayfayı yenile</p></div></main></div>'});

async function guest(N){ // telefon: önce kapıyı çalar, izin verilince oyuna bağlanır
  app.innerHTML=`<div class="ph solo"></div>`;const b=`rooms/${ROOM}`,O={net:1};
  let L=null,P=null,V=null,mem=false,wait=false,no=false,off=false,gone=false,subs=[];
  const draw=()=>{const x={wait,no,off};if(mem){if(P&&V){if(P.n==V.n)ph(P,V,false,x)}else ph(null,null,gone,x)}else ph(L,null,gone,x)};
  const ph=Phone(app.firstChild,a=>{if(a.t=="join"||a.t=="back"){no=false;const nm=String(a.name||"").trim().slice(0,12);return N.upd(`${b}/knock`,{[me]:JSON.stringify(a.t=="back"?{c:a.s}:{name:nm,s:a.s})}).catch(()=>{no=true;draw()})}
    if(a.t=="cancel")return N.upd(`${b}/knock`,{[me]:null});return N.push(`${b}/in/${me}`,JSON.stringify(a))},O);
  ph(null,null);const wk=()=>navigator.wakeLock?.request("screen").catch(()=>{});addEventListener("pointerdown",wk,{once:true});document.addEventListener("visibilitychange",()=>document.hidden||wk());
  const me=await N.anon();let first=true;
  N.conn(c=>{if(c)first=false;const o=!c&&!first;if(o!=off){off=o;draw()}});
  const watchLob=()=>N.on(`${b}/lob`,d=>{L=d?JSON.parse(d):null;if(L&&L.o!='maske')L=null;gone=!L;draw()},()=>{L=null;gone=true;draw()});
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
    try{await N.upd("tv",{[PAIR]:Date.now()+12*36e5});show("TV açıldı","Şimdi TV'deki yeni QR'ı okutup baloya gir")}
    catch{await N.out();u=null;show("Bu hesap açamaz","Oyunun sahibi olan hesapla gir","Google ile giriş")}}}

async function tvMain(N){ // TV: oyunu yönetir. Odayı sunucu kuralları gereği sadece sahibinin Google hesabı açabilir
  app.innerHTML=`<div class="full"><div class="tv"></div></div>`;
  let live=false,paired=false,code="",subs=[],K={},online={};const seen=new Set();
  E.setG(newG(false));gate={m:"Yükleniyor"};
  const hostP=()=>E.G.players.find(p=>p.host),list=()=>Object.entries(K).slice(0,12).map(([u,k])=>{const p=k.c!=null&&E.G.players.find(p=>p.s==k.c&&!p.bot);return k.c!=null?p&&{u,name:p.name,s:p.s,back:1,host:!!p.host}:E.G.phase=="lobby"&&{u,name:k.name||S[k.s]||"Misafir",s:S[k.s]?k.s:0}}).filter(Boolean);
  const alone=()=>{const h=hostP();return !h||online[h.tok]===false}; // kurucunun telefonu yoksa onay TV'de çıkar
  const X={knocks:()=>live?list().filter(k=>alone()||k.host):[],
    async gate(){const u=await N.user();try{if(!u||u.anon&&!paired)await N.google();await openRoom(true)}catch(e){const p=String(e?.code||e).includes("popup");if(!p)await N.out();await door();gate.m=p?"Giriş tamamlanmadı":"Bu hesap oda açamaz";draw()}},
    async close(){subs.forEach(f=>f());subs=[];live=false;await N.upd("rooms",{[code]:null}).catch(()=>{});store.set(HK,null);E.setG(newG(false));K={};gate={b:"Oda aç"};if(paired){paired=false;await N.upd("tv",{[(await N.user()).uid]:null}).catch(()=>{});await door()}draw()},
    async answer(u,ok){const k=K[u];if(!k||!live)return;delete K[u];const o={["knock/"+u]:null},G=E.G;let good=false;
      if(ok&&k.c!=null){const p=G.players.find(p=>p.s==k.c&&!p.bot);if(p){const old=p.tok;if(old!=u){for(const q of ["members/","priv/","notes/","on/"])o[q+old]=null}p.tok=u;good=true}}
      else if(ok){const n=G.players.length;E.addPlayer(u,k.name,k.s);good=G.players.length>n}
      if(good)o["members/"+u]=true;await N.upd(`rooms/${code}`,o);E.commit()}};
  const draw=TV(app.querySelector(".tv"),X);
  const state=()=>{const o={at:N.now,pub:JSON.stringify(E.pub()),lob:JSON.stringify({o:"maske",phase:E.G.phase,players:E.G.players.map(p=>({name:p.name,s:p.s,bot:p.bot}))})};
    E.G.players.forEach((p,i)=>{if(!p.bot)o["priv/"+p.tok]=JSON.stringify(p.host?{...E.priv(i),kn:list()}:E.priv(i))});return o};
  E.hook(()=>{if(live){store.set(HK,E.G);store.set("maske-used",E.G.used);N.upd(`rooms/${code}`,state()).catch(e=>console.warn(e))}draw()});
  const mkqr=l=>{if(!window.qrcode)return`<p style="color:#222;text-shadow:none">${esc(l)}</p>`;const q=qrcode(0,"M");q.addData(l);q.make();return q.createSvgTag({cellSize:4,margin:0,scalable:true})};
  let off=null;async function door(){ // giriş yapılmamış ekran: sahibinin telefonundan onay bekler
    const me=await N.anon();gate={q:mkqr(location.origin+location.pathname+"?tv="+me),c:pin(me),m:"Oyunun sahibi telefonuyla okutsun",b:"Google ile giriş"};
    off?.();off=N.on(`tv/${me}`,async t=>{if(!(t>Date.now())||live||paired)return;paired=true;const g=saved(false);if(g){E.setG(g);resume()}await openRoom(!g).catch(()=>{paired=false});draw()})}
  async function openRoom(isNew){
    if(isNew)E.setG(newG(false));code=E.G.code;await N.upd(`rooms/${code}`,isNew?{...state(),knock:null,in:null}:state());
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
  if(navigator.locks&&!await new Promise(r=>navigator.locks.request("maske-tv",{ifAvailable:true},l=>{r(!!l);return l&&new Promise(()=>{})}).catch(()=>r(true)))){gate={m:"Oyun başka bir sekmede açık. Burayı kapatıp oradan devam et."};return draw()}
  const u=await N.user(),g=saved(false);
  if(!u||u.anon)await door();
  else if(g){E.setG(g);resume();await openRoom(false).catch(()=>{gate={b:"Oda aç"};E.setG(newG(false))})}
  else gate={b:"Oda aç"};
  draw();const wake=()=>navigator.wakeLock?.request("screen").catch(()=>{});wake();document.addEventListener("visibilitychange",()=>document.hidden||wake())}
