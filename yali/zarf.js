// Kilitli kutu: açılışta sırrın kutuya kilitlenmesi, suçlamada açılması. Oyunun durumundan çizilir, TV sayfası yenilense de kaldığı yerden sürer.
import {S,W,R,ALL,NS,NW} from './engine.js?v=14';
import {art} from './art.js?v=14';
const tf=(x,y,z=0,rz=0,ry=0,rx=0,s=1)=>`translate3d(${typeof x=="string"?x:x+"em"},${typeof y=="string"?y:y+"em"},${z}em) rotateZ(${rz}deg) rotateY(${ry}deg) rotateX(${rx}deg) scale(${s})`;
const IO="cubic-bezier(.6,0,.25,1)",OUT="cubic-bezier(.15,.8,.3,1)",IN="cubic-bezier(.6,0,.9,.5)";
const BW=15,BH=8,BD=8.6,BL=2.8; // kutu: en, boy, derinlik, kapak
const CORNER=tf("calc(50cqw - 5.2em)","calc(50cqh - 3.6em)",-3,0,-24,-20,.43),SIDE=tf("calc(50cqw - 8.2em)","calc(50cqh - 4.6em)",-4,0,-26,-20,.62);
export const T={open:15500,zarf:10500,verdict:6200,end:9000};
export const LOOK=[5.7,6.7,7.7]; // elindeki kartlara sırayla baktığı anlar (sn)
const back='<i class="bk"></i>';
// yüzler: x,y,z yüzün merkezi (em)
const fc=(c,w,h,t,x="")=>`<div class="fc ${c}" style="width:${w}em;height:${h}em;margin:${-h/2}em 0 0 ${-w/2}em;transform:${t}">${x}</div>`;
const orn=(w,h)=>`<svg viewBox="0 0 ${w*10} ${h*10}">${[[0,0,1,1],[w*10,0,-1,1],[0,h*10,1,-1],[w*10,h*10,-1,-1]].map(([x,y,a,b])=>`<g transform="translate(${x} ${y}) scale(${a} ${b})"><path d="M0 0H20Q17 7 11 8T8 11 0 20z" fill="url(#kg)"/><circle cx="5" cy="5" r="1.5" fill="#6b4a12"/></g>`).join("")}<rect x="5" y="5" width="${w*10-10}" height="${h*10-10}" rx="5" fill="none" stroke="#d9a94a" stroke-width=".9" opacity=".75"/>${h>5?`<g fill="none" stroke="#d9a94a" stroke-width="1" opacity=".6"><path d="M${w*5-46} ${h*5+4}q-14-16-24-3t6 14 7-9M${w*5+46} ${h*5+4}q14-16 24-3t-6 14-7-9M${w*5-46} ${h*5+4}q8 10 18 5M${w*5+46} ${h*5+4}q-8 10-18 5"/></g>`:""}</svg>`;
const LOCK='<svg class="lk" viewBox="0 0 40 46"><path d="M20 1q9 0 11 6 7 2 6 10 0 14-8 21-4 6-9 7-5-1-9-7-8-7-8-21-1-8 6-10 2-6 11-6" fill="url(#kg)" stroke="#6b4a12"/><path d="M20 5q6 0 8 5 5 1 5 7 0 12-7 18-3 4-6 6-3-2-6-6-7-6-7-18 0-6 5-7 2-5 8-5" fill="none" stroke="#fff0b8" stroke-width=".8" opacity=".7"/><path d="M20 14a5 5 0 0 1 2.6 9.2L25 32H15l2.4-8.8A5 5 0 0 1 20 14" fill="#120b05"/></svg>';
const KEY='<div class="ky"><svg viewBox="0 0 90 34"><path d="M4 15h54v4H4z" fill="url(#kg)"/><path d="M8 19h5v9H8zM16 19h4v6h-4zM52 12h4v10h-4z" fill="#d9a94a"/><path d="M58 17a14 14 0 1 1 28 0 14 14 0 0 1-28 0m6 0a8 8 0 1 0 16 0 8 8 0 0 0-16 0" fill="url(#kg)" stroke="#6b4a12" stroke-width=".8" fill-rule="evenodd"/></svg></div>';
const ENV=`<div class="env"><svg width="0" height="0" style="position:absolute"><linearGradient id="kg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe7a3"/><stop offset=".5" stop-color="#d9a94a"/><stop offset="1" stop-color="#8f6420"/></linearGradient></svg>
${fc("in b",BW,BD,`translateY(${BH/2-.1}em) rotateX(90deg)`)}${fc("in",BW,BH,`translateZ(${-BD/2+.1}em)`)}${fc("in s",BD,BH,`translateX(${-BW/2+.1}em) rotateY(90deg)`)}${fc("in s",BD,BH,`translateX(${BW/2-.1}em) rotateY(-90deg)`)}
<div class="gw"></div>${[0,1,2].map(()=>`<div class="ec">${back}</div>`).join("")}
${fc("ot d",BD,BH,`translateX(${-BW/2}em) rotateY(-90deg)`,orn(BD,BH))}${fc("ot d",BD,BH,`translateX(${BW/2}em) rotateY(90deg)`,orn(BD,BH))}${fc("ot",BW,BH,`translateZ(${BD/2}em)`,orn(BW,BH)+LOCK)}
<div class="fl" style="top:${-BH/2}em">${fc("ot t",BW,BD,`translate3d(0,${-BL}em,${BD/2}em) rotateX(90deg)`,orn(BW,BD))}${fc("in v",BW,BD,`translateZ(${BD/2}em) rotateX(-90deg)`)}${fc("ot",BW,BL,`translate3d(0,${-BL/2}em,${BD}em)`,orn(BW,BL)+'<i class="hs"></i>')}${fc("ot d",BW,BL,`translateY(${-BL/2}em) rotateY(180deg)`)}${fc("ot d",BD,BL,`translate3d(${-BW/2}em,${-BL/2}em,${BD/2}em) rotateY(-90deg)`)}${fc("ot d",BD,BL,`translate3d(${BW/2}em,${-BL/2}em,${BD/2}em) rotateY(90deg)`)}</div>${KEY}</div>`;
export function Zarf(el,Snd){
  let st0="",as=[],tm=[],out=null;
  const $=q=>el.querySelector(q),$$=q=>[...el.querySelectorAll(q)];
  const snd=(t,f)=>tm.push([t,f]);
  const sync=G=>{
    const s=G.phase=="play"&&T[G.sub]?G.sub:G.phase=="end"?"end":G.phase=="play"?"rest":"",k=s&&G.gid+s+(s=="rest"?"":G.round);
    if(k==st0)return;st0=k;as.forEach(a=>a.cancel());as=[];tm.forEach(x=>clearTimeout(x.id));tm=[];
    el.className="zf "+s;if(!s){el.innerHTML="";return}
    const dur=T[s],an=(e,ks,o={})=>{ks=ks.map(([t,v,ease])=>({offset:Math.min(1,t/dur),easing:ease||"linear",...(typeof v=="string"?{transform:v}:v)}));
      if(ks[0].offset>0)ks.unshift({...ks[0],offset:0,easing:"linear"});if(ks.at(-1).offset<1)ks.push({...ks.at(-1),offset:1});as.push(e.animate(ks,{duration:dur,fill:"both",...o}))};
    el.innerHTML=`<div class="zb"></div><div class="pl">${s=="open"?'<div class="tb"></div>':""}${ENV}</div>`;
    const env=$(".env"),ec=$$(".ec"),fl=$(".fl"),ky=$(".ky"),gw=$(".gw"),pl=$(".pl");
    const EC=i=>[(i-1)*3.6,.3,(i-1)*.5-.6,0,0,0,.74];
    ec.forEach((e,i)=>e.style.transform=tf(...EC(i)));const LID=d=>`rotateX(${d}deg)`;fl.style.transform=LID(0);ky.style.opacity=gw.style.opacity=0;env.style.transform=CORNER;
    if(s=="rest")return;
    // kapak: açılırken ağır, kapanırken çarparak
    const lid=(t,open)=>open?[[t,LID(0),"cubic-bezier(.5,0,.2,1)"],[t+900,LID(108),"ease-in-out"],[t+1200,LID(104)]]:[[t,LID(104),"cubic-bezier(.6,0,1,.6)"],[t+420,LID(0),"ease-out"],[t+500,LID(3.5),"ease-in"],[t+590,LID(0)]];
    const KY=(z,turn,x=0)=>tf(x,-.55,BD/2+z,0,-58,turn);
    const key=(t,open,out)=>{an(ky,[[t,KY(6,open?0:90,3),OUT],[t+450,KY(-.7,open?0:90),"linear"],[t+600,KY(-.7,open?0:90),IO],[t+850,KY(-.7,open?90:0),"linear"],...(out?[[t+1050,KY(-.7,open?90:0),IN],[t+1450,KY(7,open?90:0,4)]]:[])]);
      an(ky,[[t,{opacity:0}],[t+150,{opacity:1}],...(out?[[t+1250,{opacity:1}],[t+1450,{opacity:0}]]:[])]);snd(t+380,()=>Snd.slide(1,.6));snd(t+720,()=>Snd.crack())};
    const glow=(a,b)=>an(gw,[[0,{opacity:a[1]}],[a[0],{opacity:a[1]},IO],[b[0],{opacity:b[1]}]]);
    if(s=="open"){
      const EY=8.5,wood=$(".tb"),g=[S,W,R].map((l,p)=>l.map((_,i)=>[p,i,(p?NS:0)+(p>1?NW:0)+i])),K=[];
      pl.insertAdjacentHTML("beforeend",g.flat().map(([,,c])=>`<div class="k"><div class="kf">${art(c)}</div>${back}</div>`).join("")+["Kim?","Neyle?","Nerede?"].map(t=>`<b class="lb">${t}</b>`).join(""));
      const kids=(e,k)=>[...e.children].forEach(c=>an(c,k)),ks=$$(".k");let q=0;g.forEach(l=>l.forEach(a=>K.push([...a,ks[q++],l.length])));
      an(el,[[1500,{opacity:0}],[2300,{opacity:1}]]);
      pl.insertAdjacentHTML("beforeend",'<div class="sh"></div>');
      an(wood,[[13400,{opacity:1},IO],[14300,{opacity:0}]]);an($(".zb"),[[13400,{opacity:1},IO],[14300,{opacity:0}]]);
      an(pl,[[1500,tf(0,-2,-16,0,0,46),OUT],[4000,tf(0,3,.5,0,0,22),"linear"],[6200,tf(0,3,1.5,0,0,19),IO],[7900,tf(0,0,0,0,0,24),IO],[9100,tf(0,5.5,-7,0,0,58),"linear"],[13000,tf(0,6,-3,0,0,56),IO],[14800,tf(0,0,0,0,0,0)]]);
      $$(".lb").forEach((e,p)=>{const x=(p-1)*20.5;e.style.transform=tf(x/2.1,5.4/2.1,.1);an(e,[[2900+p*250,{opacity:0}],[3400+p*250,{opacity:1}],[5300,{opacity:1}],[5700,{opacity:0}]])});
      K.forEach(([p,i,,e,n])=>{const X=(p-1)*20.5,Y=-5,top=Math.ceil(n/2),r=i<top?0:1,c=r?i-top:i,m=r?n-top:top;
        const gx=X+(c-(m-1)/2)*(m>4?3.95:4.7),gy=-8.4+r*7,j=((i*37+p*11)%7-3)*.9,t0=2000+p*250+i*70;
        const P=[[t0,tf(X*.4,-34,14,40-i*9,0,0,.6),OUT],[t0+750,tf(gx,gy,.1+i*.02,j,0,0,.6)],[5400+p*90+i*22,tf(gx,gy,.1+i*.02,j,0,0,.6),IO],[5950+p*90+i*22,tf(X,Y,.1+i*.09,j*.4,180,0,1),IO]];
        let rank=i;const h=n>>1;
        for(let u=0;u<2;u++){const t=6250+p*140+u*1000,L=rank<h,d=L?-1:1,nr=L?rank*2+(n%2):Math.min(n-1,(rank-h)*2+(n%2?0:1)); // yarı yarıya ayır, sırayla araya geçir
          P.push([t,tf(X,Y,.1+rank*.09,j*.4,180),IO],[t+330,tf(X+d*4.3,Y,.1+rank*.09,d*7,180),"linear"],[t+400+nr*34,tf(X+d*4.3,Y,.6+nr*.09,d*7,180),IO],[t+560+nr*34,tf(X,Y,.1+nr*.09,j*.4,180)]);rank=nr}
        if(rank==n-1){ // en üstteki kart zarfa gider; hangisi olduğu görünmez ve gerçek cevapla ilgisi yoktur
          const t=9100+p*600,a=EC(p),bx=(up,sc)=>tf(a[0],EY+a[2],BH/2-a[1]+up,0,180,90,sc);e.dataset.z=1;
          P.push([t,tf(X,Y,.1+rank*.09,j*.4,180),IO],[t+450,tf(X*.8,Y+1,9,0,180,80,.9),IO],[t+900,bx(9,.85),IN],[t+1300,bx(0,.74)]);
          kids(e,[[t+1299,{opacity:1}],[t+1300,{opacity:0}]]);an(ec[p],[[t+1299,{opacity:0}],[t+1300,{opacity:1}]]);snd(t+80,()=>Snd.slide());snd(t+1000,()=>Snd.slide(1))
        }else{const t=12250+rank*45+p*18,an1=(rank*3+p)*47%100/100;P.push([t,tf(X,Y,.1+rank*.09,j*.4,180),IN],[t+620,tf(p==1?(an1<.5?-1:1)*(48+an1*8):(an1-.5)*30+(p-1)*34,p==1?-4+an1*8:34+an1*6,p==1?7:4,an1*500-250,180)]);kids(e,[[t+520,{opacity:1}],[t+620,{opacity:0}]])}
        P.sort((a,b)=>a[0]-b[0]);an(e,P)});
      const BX=(x,y,z=BH/2)=>tf(x,y,z,0,0,-90);an(env,[[8300,BX(0,46),OUT],[9200,BX(0,EY),"linear"],[13300,BX(0,EY),IO],[14950,CORNER]]);
      an($(".sh"),[[8300,tf(0,46,.04),OUT],[9200,tf(0,EY,.04)]]);an($(".sh"),[[13300,{opacity:1}],[13700,{opacity:0}]]);
      an(fl,[[0,LID(104)],...lid(11650,false)]);key(12050,false,true);glow([11650,.55],[12000,0]);
      for(let i=0;i<8;i++)snd(2150+i*200,()=>Snd.slide(0,.5));[6500,6700,7500,7700].forEach(t=>snd(t,()=>Snd.riffle()));snd(12070,()=>Snd.thump());snd(12250,()=>Snd.riffle(20,.05));snd(13500,()=>Snd.slide(1))}
    const M=(y,z,rz=0,ry=0,sc=1.08)=>tf(0,y,z,rz,ry,-20,sc),MID=M(10,-2);
    // Kartlar zarftan çıkıp suçlayanın eline geçer; elindeki kartları ve yüzünü 3B sahne çizer (scene.js)
    const OUTY=i=>[(i-1)*6.2,-11+Math.abs(i-1)*.8,3+i*.1,(i-1)*8,0,0,.95],HAND=(i,k=1)=>[(i-1)*4.3*k-1.7,-6.5+Math.abs(i-1)*.4,3+i*.1,(i-1)*11,0,0,.95*k],
      air=()=>{pl.insertAdjacentHTML("beforeend",`<div class="env hv" style="transform:${MID}">${[0,1,2].map(()=>`<div class="ec">${back}</div>`).join("")}</div>`);return $$(".hv .ec")};
    if(s=="zarf"){
      an($(".zb"),[[0,{opacity:0}],[800,{opacity:1}],[3500,{opacity:1}],[4500,{opacity:0}]]);
      an(env,[[0,CORNER,IO],[1050,MID,"ease-in-out"],[2000,M(10,-1,0,-5),"ease-in-out"],[3500,MID,"linear"],[3850,MID,IO],[4600,SIDE]]);
      key(950,true);an(fl,lid(1950,true));an(gw,[[1950,{opacity:0},OUT],[2700,{opacity:1}],[3850,{opacity:1}],[4600,{opacity:.6}]]);
      // kartlar havada asılı kalır, kutu altlarından çekilir, sonra ele inerler
      const hv=air();
      ec.forEach((e,i)=>{const t=2750+i*140;an(e,[[t,tf(...EC(i)),IO],[t+720,tf(...OUTY(i))]]);an(e,[[3799,{opacity:1}],[3800,{opacity:0}]]);snd(t,()=>Snd.slide(1));
        an(hv[i],[[3800,tf(...OUTY(i)),"ease-in-out"],[4300+i*50,tf(OUTY(i)[0],OUTY(i)[1]-.5,...OUTY(i).slice(2)),IO],[5050+i*50,tf(...HAND(i))]]);an(hv[i],[[3799,{opacity:0}],[3800,{opacity:1}],[5140,{opacity:1}],[5260,{opacity:0}]])});
      snd(0,()=>Snd.slide(1));snd(1950,()=>Snd.creak());snd(4350,()=>Snd.slide(1));for(const t of LOOK)snd(t*1000,()=>Snd.slide(0,.7));for(let i=0;i<7;i++)snd(4700+i*(820-i*22),()=>Snd.beat())}
    if(s=="verdict"){
      an($(".zb"),[[300,{opacity:0}],[1000,{opacity:.8}],[4000,{opacity:.8}],[4900,{opacity:0}]]);
      const hv=air();
      ec.forEach((e,i)=>{an(hv[i],[[250,tf(...HAND(i,1.17)),IO],[1050+i*50,tf(...OUTY(i))]]);an(hv[i],[[0,{opacity:0}],[120,{opacity:1}],[1499,{opacity:1}],[1500,{opacity:0}]]);
        const t=1500+(2-i)*110;an(e,[[t,tf(...OUTY(i)),IO],[t+720,tf(...EC(i))]]);an(e,[[1499,{opacity:0}],[1500,{opacity:1}]]);snd(t,()=>Snd.slide(1))});
      an(fl,lid(2500,false));key(3000,false,true);glow([2500,.8],[2900,0]);
      an(env,[[200,SIDE,IO],[1350,MID,"linear"],[2900,MID,OUT],[2970,M(10.7,-2,.8),OUT],[3120,MID,"linear"],[4350,MID,IO],[5500,CORNER]]);
      snd(2920,()=>Snd.thump());snd(4400,()=>Snd.slide(1))}
    if(s=="end"){const w=G.win>=0,t=w?700:3250; // kartlar fırlar; faili kimse bulamadıysa zarf önce ortaya gelip açılır
      an($(".zb"),w?[[0,{opacity:0}],[1500,{opacity:.55}]]:[[0,{opacity:0}],[900,{opacity:1}]]);
      if(w){fl.style.transform=LID(104);an(env,[[200,SIDE,IN],[1100,tf("calc(50cqw + 2em)","calc(50cqh + 14em)",0,24,-26,-20,.62)]]);ec.forEach(e=>e.style.opacity=0);gw.style.opacity=.6}
      else{an(env,[[0,CORNER,IO],[1050,MID,"linear"],[t,MID,OUT],[t+160,M(12,-2,-2),OUT],[t+420,M(9,-2,2),IN],[t+1200,tf(0,46,-2,12,0,-20,1.08)]]);key(850,true);an(fl,lid(1800,true));an(gw,[[1800,{opacity:0}],[2500,{opacity:1}]]);snd(1800,()=>Snd.creak())}
      if(!w)ec.forEach((e,i)=>{an(e,[[2450,tf(...EC(i)),IO],[3150,tf(...OUTY(i))]]);an(e,[[t+99,{opacity:1}],[t+100,{opacity:0}]])});
      const cs=["#ffd98a","#f3c65a","#c8402f","#fbf1da","#7dffd2"];
      if(w){pl.insertAdjacentHTML("beforeend",Array.from({length:54},(_,i)=>`<i class="cf" style="background:${cs[i%5]}"></i>`).join(""));
        $$(".cf").forEach((e,i)=>{const a=-Math.PI/2+((i*29)%54/53-.5)*2.5,v=13+(i*17)%19,x=Math.cos(a)*v*1.35,y=Math.sin(a)*v,b=t+60+(i*13)%160;
          an(e,[[b,tf(0,3,4,0,0,0,.3),OUT],[b+900,tf(x,3+y,5,i*70,i*110,0,1),IN],[b+3600+(i%7)*160,tf(x*1.25,26,5,i*150,i*400,0,1)]]);an(e,[[b-1,{opacity:0}],[b,{opacity:1}]])})}
      snd(t+60,()=>{Snd.thump();Snd.riffle(12,.03)})}
    const el0=G.phase=="play"&&G.dl?Math.max(0,(1-(G.dl-Date.now())/G.span)*dur):0,rate=G.phase=="play"&&G.span?dur/G.span:1;
    as.forEach(a=>{a.playbackRate=rate;a.currentTime=el0;if(window.__manual)a.pause()});
    if(!window.__manual)tm.forEach(x=>{if(x[0]>=el0)x.id=setTimeout(x[1],(x[0]-el0)/rate)})};
  return{sync,seek:t=>as.forEach(a=>{a.pause();a.currentTime=t})}}
const d0=p=>p-1;
