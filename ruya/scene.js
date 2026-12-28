// 3B gece müzesi. Sadece durumu çizer: kamera, tablolar, paketler, ışıklar.
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {el,HANG0,HANG1,LIT0,LIT1} from './engine.js?v=7';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=t=>{t=cl(t);return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t;
const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
let sd=7;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;

// Duvar düzeni: beşe kadar tek sıra, fazlası iki sıra
export function layout(n){
  const w=1.72,g=n>5?.5:.62;return Array.from({length:n},(_,i)=>({x:(i-(n-1)/2)*(w+g),y:3.02,w,h:w*1.6}))}

export function createScene(cv,o={}){
  const rd=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
  rd.toneMapping=THREE.ACESFilmicToneMapping;rd.toneMappingExposure=1.12;rd.shadowMap.enabled=!o.low;rd.shadowMap.type=THREE.PCFSoftShadowMap;
  const sc=new THREE.Scene();sc.background=new THREE.Color('#05070f');sc.fog=new THREE.Fog('#070a16',14,42);
  const pm=new THREE.PMREMGenerator(rd);sc.environment=pm.fromScene(new RoomEnvironment(),.04).texture;sc.environmentIntensity=.16;
  const cam=new THREE.PerspectiveCamera(38,16/9,.1,90);
  // ---- salon
  const wallT=canvas(512,512,(c,w,h)=>{c.fillStyle='#1d3d3a';c.fillRect(0,0,w,h);c.strokeStyle='#2a524d';c.fillStyle='#2a524d';c.lineWidth=5;
    for(const [x,y] of [[128,128],[384,384]]){for(let k=0;k<6;k++){c.save();c.translate(x,y);c.rotate(k*Math.PI/3);c.beginPath();c.ellipse(0,-58,17,40,0,0,7);c.stroke();c.beginPath();c.arc(0,-108,7,0,7);c.fill();c.restore()}c.beginPath();c.arc(x,y,13,0,7);c.fill()}
    c.globalAlpha=.05;for(let i=0;i<2600;i++){c.fillStyle=R()<.5?'#000':'#9cc';c.fillRect(R()*w,R()*h,1+R()*2,8+R()*20)}});
  wallT.wrapS=wallT.wrapT=THREE.RepeatWrapping;wallT.repeat.set(12,3.4);
  const floorT=canvas(1024,1024,(c,w,h)=>{const s=128;for(let y=0;y<8;y++)for(let x=0;x<8;x++){c.save();c.translate(x*s+64,y*s+64);if((x+y)%2)c.rotate(Math.PI/2);for(let i=0;i<4;i++){const l=22+R()*11;c.fillStyle=`hsl(${20+R()*8} ${42+R()*10}% ${l}%)`;c.fillRect(-64,-64+i*32,128,31);c.globalAlpha=.16;c.fillStyle='#1a0a04';for(let k=0;k<5;k++)c.fillRect(-64,-64+i*32+R()*30,128,1);c.globalAlpha=1}c.restore()}});
  floorT.wrapS=floorT.wrapT=THREE.RepeatWrapping;floorT.repeat.set(7,6);
  const std=(c,r=.8,m=0,x={})=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,...x});
  const add=(g,m,x,y,z,p=sc,sh=true)=>{const a=new THREE.Mesh(g,m);a.position.set(x,y,z);a.receiveShadow=true;a.castShadow=sh;p.add(a);return a},box=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
  const WM=std('#fff',.92,0,{map:wallT}),wood=std('#2a1710',.55),gold=std('#c08a35',.34,.92,{envMapIntensity:4}),stone=std('#8f8a80',.75),velvet=std('#6d1424',.95);
  add(new THREE.PlaneGeometry(30,8.6),WM,0,4.3,0);
  const sideT=wallT.clone();sideT.repeat.set(9,3.4);const SM=std('#fff',.92,0,{map:sideT});
  for(const s of [-1,1]){const w=add(new THREE.PlaneGeometry(24,8.6),SM,s*11.5,4.3,12);w.rotation.y=-s*Math.PI/2}
  const fl=add(new THREE.PlaneGeometry(30,26),std('#fff',.32,.08,{map:floorT,transparent:true,opacity:.86,envMapIntensity:.6}),0,0,12,sc,false);fl.rotation.x=-Math.PI/2;
  add(box(23,.62,.09),wood,0,.31,.05);add(box(23,.07,.14),gold,0,.65,.07);add(box(23,.5,.3),wood,0,7.6,.15);add(box(23,.08,.36),gold,0,7.32,.18);
  for(const s of [-1,1]){add(box(.09,.62,24),wood,s*11.45,.31,12);add(box(.3,.5,24),wood,s*11.35,7.6,12);
    for(const z of [.35,8,15]){add(new THREE.CylinderGeometry(.36,.42,6.6,24),stone,s*10.6,3.75,z);add(box(1.1,.45,1.1),stone,s*10.6,.22,z);add(box(1.05,.4,1.05),stone,s*10.6,7.2,z)}
    // kaideler ve vazolar
    const vz=new THREE.LatheGeometry([[.02,0],[.26,0],[.3,.06],[.2,.16],[.42,.5],[.46,.78],[.3,1.06],[.17,1.2],[.2,1.34],[.3,1.42]].map(p=>new THREE.Vector2(...p)),30);
    add(box(.9,1.2,.9),stone,s*8.9,.6,3.4);add(vz,s<0?std('#24506b',.28,.1,{side:2,envMapIntensity:2.5}):std('#7c3a2a',.4,.1,{side:2,envMapIntensity:2}),s*8.9,1.2,3.4);
    // yan duvardaki koyu tablolar
    for(const z of [4.6,11.5]){const g=new THREE.Group();g.position.set(s*11.42,3.6,z);g.rotation.y=-s*Math.PI/2;sc.add(g);add(box(2.4,1.7,.1),gold,0,0,0,g);add(box(2.05,1.35,.12),std('#0d1420',.6),0,0,.01,g)}}
  // tavan ve cam tavandan ay ışığı
  const cm=std('#10131d',1);for(const s of [-1,1])add(box(8.4,.3,26),cm,s*8,8.7,12);add(box(8,.3,3),cm,0,8.7,1);for(let i=0;i<8;i++)add(box(8,.12,.1),wood,0,8.62,3+i*2.6);for(const x of [-2,0,2])add(box(.1,.12,24),wood,x,8.62,13);
  const sky=add(new THREE.PlaneGeometry(40,40),new THREE.MeshBasicMaterial({map:canvas(1024,1024,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#16244c');g.addColorStop(1,'#0a1026');c.fillStyle=g;c.fillRect(0,0,w,h);for(let i=0;i<420;i++){c.fillStyle=`rgba(255,250,230,${.2+R()*.8})`;c.beginPath();c.arc(R()*w,R()*h,.5+R()*1.5,0,7);c.fill()}const q=c.createRadialGradient(512,470,20,512,470,130);q.addColorStop(0,'#fff6d8');q.addColorStop(.24,'#ffeec0');q.addColorStop(.27,'#7d8fc866');q.addColorStop(1,'#0000');c.fillStyle=q;c.fillRect(300,250,430,430)}),fog:false}),0,16,14,sc,false);sky.rotation.x=Math.PI/2;
  // halat ve ayaklar
  const post=(x,z)=>{add(new THREE.CylinderGeometry(.035,.035,.95,14),gold,x,.5,z);add(new THREE.CylinderGeometry(.2,.23,.05,24),gold,x,.03,z);add(new THREE.SphereGeometry(.075,16,12),gold,x,1,z)};
  const PX=[-6.6,-3.3,0,3.3,6.6];PX.forEach(x=>post(x,2.1));for(let i=0;i<4;i++){const a=PX[i],b=PX[i+1];add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({length:13},(_,k)=>{const t=k/12;return V(mix(a,b,t),.9-Math.sin(t*Math.PI)*.34,2.1)})),30,.032,8),velvet,0,0,0)}
  // bank
  for(const s of [-1,1]){add(box(2.6,.16,.8),velvet,s*6.4,.52,7);for(const q of [-1,1])add(box(.12,.44,.7),wood,s*6.4+q*1.1,.22,7)}
  sc.add(new THREE.HemisphereLight('#7f97d6','#1c1210',.5));
  const moon=new THREE.DirectionalLight('#8fa8ee',.95);moon.position.set(3.5,15,15);moon.target.position.set(0,0,5);moon.castShadow=true;moon.shadow.mapSize.set(2048,2048);Object.assign(moon.shadow.camera,{left:-12,right:12,top:12,bottom:-12,far:40});moon.shadow.bias=-.0006;moon.shadow.normalBias=.03;sc.add(moon,moon.target);
  // ışık huzmesi ve hale
  const beamT=canvas(128,256,(c,w,h)=>{const d=c.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const t=y/h,hw=.1+t*.4,u=Math.abs(x/w-.5)/hw,a=Math.max(0,1-u*u)*Math.pow(1-t,1.1)*Math.min(1,t*9),i=(y*w+x)*4;d.data[i]=255;d.data[i+1]=216;d.data[i+2]=156;d.data[i+3]=a*150}c.putImageData(d,0,0)});
  const haloT=canvas(256,256,(c,w,h)=>{const g=c.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,'#ffd796cc');g.addColorStop(.4,'#ffb96048');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,w,h)});
  const addM=(t,op=1)=>new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,fog:false});
  // ---- tablolar
  const loader=new THREE.TextureLoader(),texs=new Map(),tex=c=>{if(!texs.has(c)){const t=loader.load(`k/${String(c).padStart(2,'0')}.jpg`);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;texs.set(c,t)}return texs.get(c)};
  const frameG=(w,h)=>{const t=.13,s=new THREE.Shape();s.moveTo(-w/2-t,-h/2-t);s.lineTo(w/2+t,-h/2-t);s.lineTo(w/2+t,h/2+t);s.lineTo(-w/2-t,h/2+t);s.closePath();const k=new THREE.Path();k.moveTo(-w/2,-h/2);k.lineTo(-w/2,h/2);k.lineTo(w/2,h/2);k.lineTo(w/2,-h/2);k.closePath();s.holes.push(k);return new THREE.ExtrudeGeometry(s,{depth:.07,bevelEnabled:true,bevelSize:.035,bevelThickness:.04,bevelSegments:4})};
  const pics=[],PL=new THREE.Group(),MR=new THREE.Group();MR.scale.y=-1;sc.add(PL,MR);
  const lamps=Array.from({length:8},()=>{const l=new THREE.SpotLight('#ffcf8e',0,9,.36,.8,1.2);sc.add(l,l.target);return l});
  let wk='';
  function hangWall(wall){const k=wall.join();if(k==wk)return;wk=k;for(const g of [PL,MR])while(g.children.length){const c=g.children[0];g.remove(c);c.traverse(m=>{m.geometry?.dispose();if(m.material&&m.material!=gold)m.material.dispose()})}pics.length=0;
    const L=layout(wall.length);wall.forEach((c,i)=>{const q=L[i],g=new THREE.Group();g.position.set(q.x,q.y,.1);PL.add(g);
      const M=new THREE.MeshBasicMaterial({map:tex(c),toneMapped:false,fog:false}),fm=gold.clone();add(new THREE.PlaneGeometry(q.w,q.h),M,0,0,.05,g,false);add(frameG(q.w,q.h),fm,0,0,0,g);
      // sahibinin adı: resmin arkasından inen ek çerçeve
      const pl=new THREE.Group();pl.visible=false;g.add(pl);const pm2=new THREE.MeshBasicMaterial({map:canvas(768,150,(x,w,h)=>{x.fillStyle='#fdf3df';x.fillRect(0,0,w,h);x.fillStyle='#1d140a';x.textAlign='center';x.textBaseline='middle';const nm=G.players?.[G.wall?.[i]?.by]?.name||'';let z=118;do{x.font=`700 ${z}px Fraunces, Georgia, serif`;z-=4}while(x.measureText(nm).width>w-60&&z>40);x.fillText(nm,w/2,h/2+6)}),toneMapped:false,fog:false});
      add(new THREE.PlaneGeometry(q.w,q.w*150/768),pm2,0,0,.05,pl,false);add(frameG(q.w,q.w*150/768),fm,0,0,0,pl);
      const wm=std('#3b3b3b',.5,.6);for(const s of [-1,1])add(new THREE.CylinderGeometry(.008,.008,7),wm,s*q.w*.36,q.h/2+3.5,0,g,false);
      const hz=new THREE.Mesh(new THREE.PlaneGeometry(q.w*2.1,q.h*1.55),addM(beamT));hz.position.set(q.x,q.y+q.h*.2,.42);PL.add(hz);
      const ha=new THREE.Mesh(new THREE.PlaneGeometry(q.w*2.7,q.h*1.9),addM(haloT));ha.position.set(q.x,q.y,.03);PL.add(ha);
      const m2=new THREE.Mesh(new THREE.PlaneGeometry(q.w,q.h),new THREE.MeshBasicMaterial({map:tex(c),toneMapped:false,side:2}));m2.position.set(q.x,q.y,.14);MR.add(m2);
      lamps[i].position.set(q.x,q.y+q.h/2+1.1,2.1);lamps[i].target.position.set(q.x,q.y-.1,0);
      pics.push({pl,pm2,g,M,fm,hz,ha,m2,q,l:0,y:0})})}
  // ---- şövale ve paketler
  const ES=new THREE.Group();ES.position.set(0,0,6);sc.add(ES);
  for(const [x,rz] of [[-.55,.09],[.55,-.09]]){const l=add(box(.09,2.7,.09),wood,x,1.32,.02,ES);l.rotation.z=-rz;l.rotation.x=-.12}{const l=add(box(.09,2.9,.09),wood,0,1.35,-.55,ES);l.rotation.x=.26}add(box(1.7,.1,.26),wood,0,.86,.24,ES);
  const paper=canvas(512,820,(c,w,h)=>{c.fillStyle='#a87b4c';c.fillRect(0,0,w,h);for(let i=0;i<900;i++){c.globalAlpha=.07;c.fillStyle=R()<.5?'#4a2c12':'#f3d6a4';c.fillRect(R()*w,R()*h,20+R()*90,1+R()*2)}c.globalAlpha=1;c.strokeStyle='#7f1d28';c.lineWidth=15;c.beginPath();c.moveTo(w/2,0);c.lineTo(w/2,h);c.moveTo(0,h*.42);c.lineTo(w,h*.42);c.stroke();c.fillStyle='#96283a';for(const s of [-1,1]){c.beginPath();c.ellipse(w/2+s*44,h*.42-16,48,23,s*-.35,0,7);c.fill()}c.fillStyle='#6d1424';c.beginPath();c.arc(w/2,h*.42,17,0,7);c.fill()});
  const packG=box(1.3,2.08,.13),packM=[std('#8d653c',.9),std('#8d653c',.9),std('#8d653c',.9),std('#8d653c',.9),std('#fff',.9,0,{map:paper}),std('#8d653c',.9)];
  // örtülü tablo: kumaş dalgalı düzlem
  const cg=new THREE.PlaneGeometry(1.62,2.42,46,60);{const p=cg.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),t=(1.21-y)/2.42;p.setZ(i,.17+Math.sin(x*15+Math.sin(y*2)*1.2)*.045*t+Math.sin(x*6.5+1)*.05*t);p.setX(i,x*(1+t*.07));if(y<-1.15)p.setY(i,y+Math.sin(x*9)*.05)}cg.computeVertexNormals()}
  const ez=new THREE.Group();ez.position.set(0,1.98,.42);ez.rotation.x=-.12;ES.add(ez);add(box(1.4,2.2,.1),wood,0,0,-.04,ez);const cloth=add(cg,std('#74182b',.8,0,{side:2}),0,.02,.03,ez);
  const eh=new THREE.Mesh(new THREE.PlaneGeometry(4.6,5.4),addM(haloT,.8));eh.position.set(0,2,-.7);ES.add(eh);
  const key=new THREE.SpotLight('#ffd49a',0,14,.42,.75,1.1);key.position.set(1.6,6.6,10.4);key.target.position.set(0,1.6,6);sc.add(key,key.target);
  const packs=new Map(),spot=(j,n)=>{const s=j%2?1:-1,k=j>>1;return V(s*(1.95+k*1.42),1.02,5.9-k*.42)};
  // toz
  const dn=o.low?120:320,dp=new Float32Array(dn*3);for(let i=0;i<dn;i++){dp[i*3]=(Math.random()-.5)*18;dp[i*3+1]=Math.random()*7;dp[i*3+2]=1+Math.random()*13}
  const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(dp,3));const dust=new THREE.Points(dg,new THREE.PointsMaterial({color:'#ffdca6',size:.035,transparent:true,opacity:.5,map:haloT,blending:THREE.AdditiveBlending,depthWrite:false}));sc.add(dust);
  // final: altın yağmuru
  const gn=260,GD=new THREE.InstancedMesh(new THREE.PlaneGeometry(.09,.055),new THREE.MeshStandardMaterial({color:'#ffcf62',metalness:.7,roughness:.35,side:2,emissive:'#a8660f'}),gn),gs=Array.from({length:gn},()=>({x:(Math.random()-.5)*13,z:.8+Math.random()*6,y:Math.random()*9,v:.6+Math.random(),r:Math.random()*6}));GD.frustumCulled=false;sc.add(GD);
  // ---- durum -> görüntü
  let G=null,cp=V(0,2.4,20),ct=V(0,3,0),first=true,T0=performance.now(),lp=T0,W=0,H=0;
  const fit=(L,wide)=>{ // duvarı üst başlık ve alt şerit boşluğuyla kadraja sığdırır
    const x=Math.max(...L.map(q=>Math.abs(q.x)+q.w/2))+.45,mv=wide?Math.max(0,...L.map((_,i)=>Object.values(G.votes||{}).filter(v=>v.k==i).length)):0,y1=L[0].y+L[0].h/2+.2+mv*.37,y0=L[0].y-L[0].h/2-(wide?1.2:.25),t=Math.tan(cam.fov*Math.PI/360);
    const top=.155,bot=.2,use=1-top-bot,d=Math.max((y1-y0)/use/(2*t),x/(t*cam.aspect));const vh=2*t*d,cy=(y0+y1)/2+(top-bot)/2*vh;return[V(0,cy,d+.15),V(0,cy,.15)]};
  const near=(q,k=1)=>{const t=Math.tan(cam.fov*Math.PI/360),d=Math.max(q.h*1.62/(2*t),q.w*1.5/(2*t*cam.aspect))*k;return[V(q.x+.25,q.y+.05,d),V(q.x,q.y-.06,.1)]};
  function shot(t){
    const s=G.sub,e=el();
    if(G.phase=='lobby')return[V(Math.sin(t*.09)*2.4,2.5+Math.sin(t*.13)*.2,11.5*Math.max(1,1.5/cam.aspect)),V(Math.sin(t*.07)*.9,2.45,0)];
    if(G.phase=='end')return[V(Math.sin(t*.15)*.6,3.1,10.8),V(0,3.5,0)];
    if(s=='open'){const k=ease(e/8600);return[V(mix(-5.5,0,k),mix(6.2,2.5,k),mix(21,11.6,k)),V(mix(1.5,0,k),mix(6.6,2.1,ease(e/6500)),mix(8,5,k))]}
    if(['intro','clue','clued','put'].includes(s)){const w=s=='put'||s=='clued',z=cam.aspect<1.3?1.25:1;return[V(w?Math.sin(t*.16)*.5:1.5+Math.sin(t*.16)*.3,w?2.35:2.15,6+(w?8.6:6)*z),V(0,w?1.95:1.8,6)]}
    const L=pics.map(p=>p.q);if(!L.length)return[V(0,3,12),V(0,3,0)];const F=fit(L,['guess','ready','lights','reveal'].includes(s));
    if(s=='hang'){const i=Math.floor((e-HANG0)/HANG1);if(i<0||i>=L.length)return F;return near(L[i])}
    if(s=='lights'){const r=G.wall.findIndex(w=>w.by==G.turn),k=ease((e-LIT0-G.order.length*LIT1+300)/2200);if(k<=0){F[0].z*=1-.03*ease(e/9000);return F}const N=near(L[r],1.25);return[F[0].lerp(N[0],k),F[1].lerp(N[1],k)]}
    if(s=='reveal'){const N=near(L[G.wall.findIndex(w=>w.by==G.turn)],1.25),k=ease((e-1500)/1700);return[N[0].lerp(F[0],k),N[1].lerp(F[1],k)]}
    F[0].x+=Math.sin(t*.2)*.12;return F}
  function frame(now){
    const dt=Math.min(.1,(now-lp)/1000);lp=now;const t=(now-T0)/1000;if(!G)return;
    const s=G.sub,play=G.phase=='play',e=el(),w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;
    if(w!=W||h!=H){W=w;H=h;rd.setPixelRatio(Math.min(devicePixelRatio||1,o.low?1.5:1.6));rd.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
    const onWall=play&&['hang','vote','hold','guess','ready','lights','reveal'].includes(s);
    if(onWall)hangWall(G.wall.map(x=>x.c));else if(G.phase=='lobby'){hangWall([88,13,32,66,9])}else if(pics.length)hangWall([]);
    if(play&&s=='put')G.wall.forEach(x=>tex(x.c));if(texs.size>70)for(const [k,v] of texs){if(texs.size<50)break;if(!G.wall?.some(x=>x.c==k)){v.dispose();texs.delete(k)}}
    // tablolar: yukarıdan tellerle iner, sonuçta ışıkları tek tek söner
    pics.forEach((p,i)=>{let dn=1,lv=1;const r=G.phase=="play"&&G.wall?.[i]?.by==G.turn;
      if(s=='hang'){const k=(e-HANG0+500-i*HANG1);dn=ease(k/1300);lv=ease((k-900)/500)*(e>HANG0+pics.length*HANG1?1:Math.floor((e-HANG0)/HANG1)==i?1:.55)}
      if(s=='lights'){const j=G.order.indexOf(i),z=LIT0+j*LIT1;lv=.82;if(j>=0&&e>z)lv=e<z+260?(Math.sin(e*.09)>0?.75:.25):.045;const fin=LIT0+G.order.length*LIT1;if(r)lv=mix(.82,1.12,ease((e-fin)/900))}
      if(s=='reveal')lv=r?1.1:mix(.045,.5,ease((e-1800)/1200));
      if(G.phase=='lobby')lv=.62;p.l=s=='lights'&&lv<.8&&lv>.1?lv:p.l+(lv-p.l)*Math.min(1,dt*9);const y=p.q.y+(1-dn)*7;p.g.position.y=y;p.g.rotation.z=dn<1||s=='hang'?Math.sin(t*3+i)*.012*(1-ease((e-HANG0-i*HANG1)/2200)):0;
      {const k=s=='reveal'?ease((e-(r?500:3000))/900):0,hh=p.q.w*150/768;p.pl.visible=k>0;p.pl.position.set(0,mix(-p.q.h/2+hh/2+.05,-p.q.h/2-hh/2-.31,k),-.1);p.pm2.color.setScalar(r?1:.8)}
      p.M.color.setScalar(p.l);p.m2.material.color.setScalar(p.l*.5);p.m2.position.y=y;p.fm.color.set(r&&s=='reveal'?'#ffc95e':'#c08a35').multiplyScalar(.25+p.l*.8);p.hz.material.opacity=p.l*.34*dn;p.ha.material.opacity=p.l*(r&&(s=='reveal')?.95:.42)*dn;lamps[i].intensity=p.l*13*dn});
    for(let i=pics.length;i<8;i++)lamps[i].intensity=0;
    // şövale bölümü
    const st=play&&['open','intro','clue','clued','put'].includes(s);ES.visible=st;key.intensity=st?(s=='open'?ease((e-4500)/2500):1)*46:0;eh.material.opacity=st?(s=='open'?ease((e-4500)/2500):1)*(.34+Math.sin(t*1.7)*.05):0;
    cloth.material.color.set(['#74182b','#1f4a63','#5b3a75','#7a4a17','#23573f','#7d2f4a','#30407c','#6b2a1c'][Math.max(0,G.turn)%8]);
    const need=new Set();if(st&&s=='put'){const seq=G.wall.slice(1);seq.forEach((x,j)=>{const k=G.round+':'+x.c;need.add(k);if(!packs.has(k)){const m=add(packG,packM,0,0,0),to=spot(j);m.userData={to,from:V(Math.sign(to.x)*13,1.12,to.z+1.6),a:first?1:0,j};packs.set(k,m)}})}
    for(const [k,m] of packs){if(!need.has(k)){sc.remove(m);packs.delete(k);continue}const u=m.userData;u.a=Math.min(1,u.a+dt/1.25);const q=ease(u.a);m.position.lerpVectors(u.from,u.to,q);m.position.y=1.04+Math.abs(Math.sin(u.a*Math.PI*4))*.07*(1-u.a);m.rotation.set(-.1*q,-Math.sign(u.to.x)*.3,0)}
    // toz ve altın
    for(let i=0;i<dn;i++){dp[i*3+1]+=dt*.05;dp[i*3]+=Math.sin(t*.3+i)*dt*.05;if(dp[i*3+1]>7)dp[i*3+1]=0}dg.attributes.position.needsUpdate=true;
    GD.visible=G.phase=='end'||s=='reveal'&&G.res=='bazi'&&e>1200&&e<6000&&false;if(GD.visible){const m=new THREE.Matrix4(),q=new THREE.Quaternion(),eu=new THREE.Euler();gs.forEach((g,i)=>{g.y-=dt*g.v;if(g.y<0)g.y=8.4;eu.set(t*g.v*2+g.r,t*1.3+g.r,g.r);m.compose(V(g.x+Math.sin(t+g.r)*.25,g.y,g.z),q.setFromEuler(eu),V(1,1,1));GD.setMatrixAt(i,m)});GD.instanceMatrix.needsUpdate=true}
    const [a,b]=shot(t),cut=first,k=cut?1:1-Math.exp(-dt*(s=='hang'?3.4:s=='open'?6:2.6));cp.lerp(a,k);ct.lerp(b,k);first=false;cam.position.copy(cp);cam.lookAt(ct);rd.render(sc,cam);o.onFrame?.(rects())}
  const p3=V(0,0,0);
  function rects(){return pics.map(p=>{const f=(x,y)=>{p3.set(p.q.x+x,p.g.position.y+y,.17).project(cam);return[(p3.x+1)/2*W,(1-p3.y)/2*H]},a=f(-p.q.w/2,p.q.h/2),b=f(p.q.w/2,-p.q.h/2);return{x:a[0],y:a[1],w:b[0]-a[0],h:b[1]-a[1],l:p.l}})}
  if(o.manual)return{sync(g){G=g},step(ms=16){frame(lp+ms)},snap(){first=true;frame(lp+16);for(let i=0;i<40;i++)frame(lp+90)},rects,tex,info:()=>rd.info.render};
  const loop=n=>{requestAnimationFrame(loop);if(!document.hidden)frame(n)};requestAnimationFrame(loop);
  return{sync(g){G=g},rects}}
