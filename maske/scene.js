// Venedik balosu. Sadece durumu çizer: kamera, konuklar, ışık, düşen maske.
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {el,UM,TR,CNT0,CNT1,PK0,PK1,PKW} from './engine.js?v=2';
import {makeGuest,faceTex,surf,gold,cloakG,capeG,hoodG} from './guest.js?v=2';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=t=>{t=cl(t);return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t,TAU=Math.PI*2;
const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
let sd=11;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;
export function createScene(cv,o={}){
  const rd=new THREE.WebGLRenderer({canvas:cv,antialias:!!o.low,powerPreference:'high-performance'});
  rd.toneMapping=THREE.ACESFilmicToneMapping;rd.toneMappingExposure=1.1;rd.shadowMap.enabled=!o.low;rd.shadowMap.type=THREE.PCFSoftShadowMap;
  const sc=new THREE.Scene();sc.background=new THREE.Color('#05040a');sc.fog=new THREE.Fog('#0b0710',12,34);
  sc.environment=new THREE.PMREMGenerator(rd).fromScene(new RoomEnvironment(),.04).texture;sc.environmentIntensity=.16;
  const cam=new THREE.PerspectiveCamera(32,16/9,.1,80);
  const std=(c,r=.8,m=0,x={})=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,...x});
  const add=(g,m,x=0,y=0,z=0,p=sc,sh=true)=>{const a=new THREE.Mesh(g,m);a.position.set(x,y,z);a.receiveShadow=true;a.castShadow=sh;p.add(a);return a},box=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
  const addM=(t,op=1,c='#fff')=>new THREE.MeshBasicMaterial({map:t,color:c,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,fog:false});
  const haloT=canvas(128,128,(c)=>{const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.25,'#ffffff70');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,128,128)});
  // ---- zemin: damalı mermer ve yansıma
  const marb=canvas(1024,1024,(c,w)=>{const s=w/4;for(let y=0;y<4;y++)for(let x=0;x<4;x++){const d=(x+y)%2;c.save();c.beginPath();c.rect(x*s,y*s,s,s);c.clip();c.fillStyle=d?'#1a1216':'#c9b79a';c.fillRect(x*s,y*s,s,s);for(let i=0;i<9;i++){c.strokeStyle=d?`rgba(190,140,90,${.08+R()*.2})`:`rgba(110,70,45,${.06+R()*.18})`;c.lineWidth=.6+R()*2.6;c.beginPath();let a=x*s+R()*s,b=y*s-10;c.moveTo(a,b);while(b<y*s+s){a+=(R()-.5)*70;b+=20+R()*36;c.lineTo(a,b)}c.stroke()}c.strokeStyle='#7a5a2a';c.lineWidth=5;c.strokeRect(x*s,y*s,s,s);c.restore()}});
  marb.wrapS=marb.wrapT=THREE.RepeatWrapping;marb.repeat.set(5,5);
  if(!o.low){const rf=new Reflector(new THREE.PlaneGeometry(26,26),{textureWidth:1024,textureHeight:576,color:'#8a8088',multisample:2});rf.rotation.x=-Math.PI/2;rf.position.set(0,-.012,-1);sc.add(rf)}
  const fl=add(new THREE.PlaneGeometry(26,26),std('#d8d0c8',.6,.05,{map:marb,transparent:!o.low,opacity:o.low?1:.74,envMapIntensity:.7}),0,0,-1,sc,false);fl.rotation.x=-Math.PI/2;
  // ---- duvarlar
  const wallT=canvas(512,512,(c,w,h)=>{c.fillStyle='#3a1420';c.fillRect(0,0,w,h);c.strokeStyle='#5e2a30';c.fillStyle='#5e2a30';c.lineWidth=6;for(const [x,y] of [[128,128],[384,384]])for(let k=0;k<8;k++){c.save();c.translate(x,y);c.rotate(k*Math.PI/4);c.beginPath();c.ellipse(0,-56,13,46,0,0,7);c.stroke();c.beginPath();c.arc(0,-112,6,0,7);c.fill();c.restore()}});wallT.wrapS=wallT.wrapT=THREE.RepeatWrapping;wallT.repeat.set(.35,.35);
  const WM=std('#fff',.85,0,{map:wallT}),cream=std('#8c7a62',.6),stone=std('#a3937c',.42,.05,{envMapIntensity:1.4}),velvet=new THREE.MeshPhysicalMaterial({color:'#5e0d1c',roughness:.8,sheen:1,sheenColor:new THREE.Color('#d8576a'),side:2}),dark=std('#120c10',.9);
  const BZ=-9,H=9,WX=[-7.6,-3.8,0,3.8,7.6];
  {const s=new THREE.Shape();s.moveTo(-12,0);s.lineTo(12,0);s.lineTo(12,H);s.lineTo(-12,H);s.closePath();for(const x of WX){const p=new THREE.Path();p.moveTo(x-1.05,.9);p.lineTo(x-1.05,5);p.absarc(x,5,1.05,Math.PI,0,true);p.lineTo(x+1.05,.9);p.closePath();s.holes.push(p);
      const a=new THREE.Shape();a.moveTo(x-1.24,.75);a.lineTo(x-1.24,5);a.absarc(x,5,1.24,Math.PI,0,true);a.lineTo(x+1.24,.75);a.closePath();a.holes.push(p);add(new THREE.ExtrudeGeometry(a,{depth:.12,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:2,curveSegments:24}),gold,0,0,BZ+.4);
      for(const q of[-.35,.35])add(box(.05,5,.06),dark,x+q,3.2,BZ+.2);for(const y of[2.1,3.5,5])add(box(2.1,.05,.06),dark,x,y,BZ+.2)}
    add(new THREE.ExtrudeGeometry(s,{depth:.4,bevelEnabled:false,curveSegments:24}),WM,0,0,BZ)}
  const drape=(x,k)=>add(surf(40,30,(u,v)=>{const y=6.3*v+.05,t=1-Math.abs(v-.36)*1.25,pin=Math.max(0,t);const w=mix(1,.42,ease(pin));return[k*(1.55-(1-u)*w*1.05-0),y,.12*Math.sin(u*26)*w+.1]}),velvet,x,0,BZ+.62);
  for(const x of WX){drape(x,1);drape(x,-1);add(surf(60,12,(u,v)=>[(u-.5)*3.3,6.75-(1-v)*(.35+.5*Math.sin(u*Math.PI)),.18+.09*Math.sin(u*34)]),velvet,x,0,BZ+.62)}
  // sütunlar
  const colm=(x,z)=>{add(new THREE.CylinderGeometry(.27,.32,6.6,28),stone,x,3.8,z);add(box(.95,.5,.95),stone,x,.25,z);add(new THREE.CylinderGeometry(.42,.42,.14,28),gold,x,.57,z);add(new THREE.LatheGeometry([[.28,0],[.33,.1],[.3,.2],[.46,.55],[.55,.62],[.55,.72]].map(p=>new THREE.Vector2(...p)),28),gold,x,6.9,z);add(box(1.1,.22,1.1),stone,x,7.7,z)};
  for(const x of[-9.5,-5.7,-1.9,1.9,5.7,9.5])colm(x,BZ+1.1);
  add(box(24,.5,.7),stone,0,8.05,BZ+1);add(box(24,.1,.85),gold,0,7.83,BZ+1);
  for(const s of[-1,1]){const w=add(new THREE.PlaneGeometry(22,H),std('#fff',.85,0,{map:wallT}),s*10.9,H/2,1);w.rotation.y=-s*Math.PI/2;w.geometry.attributes.uv.array.forEach((v,i,a)=>a[i]=v*(i%2?9:22));for(const z of[-5,-1.5,2,5.5])colm(s*10.3,z);
    for(const z of[-3.2,.3,3.8]){const g=new THREE.Group();g.position.set(s*10.8,3.6,z);g.rotation.y=-s*Math.PI/2;sc.add(g);const sh=new THREE.Shape();sh.absellipse(0,0,.95,1.5,0,TAU);const hl=new THREE.Path();hl.absellipse(0,0,.78,1.32,0,TAU);sh.holes.push(hl);add(new THREE.ExtrudeGeometry(sh,{depth:.08,bevelEnabled:true,bevelSize:.04,bevelThickness:.05,curveSegments:40}),gold,0,0,0,g);const m=add(new THREE.CircleGeometry(1,40),std('#4a4550',.05,1,{envMapIntensity:3}),0,0,.02,g);m.scale.set(.8,1.34,1)}}
  // tavan
  const ceil=add(new THREE.PlaneGeometry(24,24),new THREE.MeshBasicMaterial({map:canvas(1024,1024,(c,w)=>{c.fillStyle='#140b10';c.fillRect(0,0,w,w);const s=w/6;for(let y=0;y<6;y++)for(let x=0;x<6;x++){c.strokeStyle='#5a3c18';c.lineWidth=9;c.strokeRect(x*s+8,y*s+8,s-16,s-16);c.strokeStyle='#33200f';c.lineWidth=4;c.strokeRect(x*s+26,y*s+26,s-52,s-52);c.fillStyle='#4a3014';for(let k=0;k<8;k++){c.save();c.translate(x*s+s/2,y*s+s/2);c.rotate(k*Math.PI/4);c.beginPath();c.ellipse(0,-22,7,20,0,0,7);c.fill();c.restore()}}})}),0,H,0,sc,false);ceil.rotation.x=Math.PI/2;
  // ---- dışarısı: ay ışığında kanal
  const outT=canvas(2048,1024,(c,w,h)=>{let g=c.createLinearGradient(0,0,0,h*.62);g.addColorStop(0,'#0a1236');g.addColorStop(.7,'#24407c');g.addColorStop(1,'#5a76a8');c.fillStyle=g;c.fillRect(0,0,w,h);for(let i=0;i<500;i++){c.fillStyle=`rgba(255,250,235,${.2+R()*.8})`;c.beginPath();c.arc(R()*w,R()*h*.45,.6+R()*1.5,0,7);c.fill()}
    const mx=1190,my=235;g=c.createRadialGradient(mx,my,30,mx,my,330);g.addColorStop(0,'#fff4d0b0');g.addColorStop(.2,'#c9d6ff50');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#fff6dc';c.beginPath();c.arc(mx,my,56,0,7);c.fill();
    const Y=h*.66;for(let q=0;q<2;q++){let x=-20;while(x<w){const bw=90+R()*120,bh=(q?130:190)+R()*110;c.fillStyle=q?'#141a36':'#1f2c58';c.fillRect(x,Y-bh,bw,bh);if(R()<.3){c.beginPath();c.arc(x+bw/2,Y-bh,bw*.36,Math.PI,0);c.fill();c.fillRect(x+bw/2-3,Y-bh-bw*.36-34,6,36)}if(q)for(let a=0;a<4;a++)for(let b=0;b<3;b++)if(R()<.5){const X=x+bw*(.14+a*.21),yy=Y-bh+26+b*48;c.fillStyle=['#ffc56a','#ffdf9c','#e8913a'][R()*3|0];c.beginPath();c.arc(X+7,yy,7,Math.PI,0);c.rect(X,yy,14,20);c.fill()}x+=bw+(R()<.25?26:2)}}
    c.fillStyle='#22325e';c.fillRect(1500,Y-420,54,420);c.beginPath();c.moveTo(1494,Y-420);c.lineTo(1527,Y-520);c.lineTo(1560,Y-420);c.fill();
    c.save();c.translate(0,2*Y);c.scale(1,-1);c.globalAlpha=.55;c.drawImage(c.canvas,0,Y-(h-Y),w,h-Y,0,Y-(h-Y),w,h-Y);c.restore();c.globalAlpha=1;c.fillStyle='#0a1230a0';c.fillRect(0,Y,w,h-Y);for(let i=0;i<340;i++){const y=Y+R()*(h-Y),k=(y-Y)/(h-Y);c.fillStyle=R()<.5?'#ffdf9c55':'#b9ccff44';c.fillRect((R()<.5?mx+(R()-.5)*(120+k*260):R()*w),y,14+R()*70*(.4+k),1.5+k*2)}});
  const out=add(new THREE.PlaneGeometry(30,13),new THREE.MeshBasicMaterial({map:outT,fog:false}),0,4.6,BZ-3.4,sc,false);
  // havai fişek: pencerelerin ardında
  const FW=[];const fwG=new THREE.BufferGeometry(),FN=520,fpos=new Float32Array(FN*3),fcol=new Float32Array(FN*3);fwG.setAttribute('position',new THREE.BufferAttribute(fpos,3));fwG.setAttribute('color',new THREE.BufferAttribute(fcol,3));for(let i=0;i<4;i++)FW.push({t:9,x:0,y:0,c:new THREE.Color(),d:Array.from({length:130},()=>{const a=R()*TAU,r=Math.sqrt(R());return[Math.cos(a)*r,Math.sin(a)*r]})});
  const fw=new THREE.Points(fwG,new THREE.PointsMaterial({size:.16,map:haloT,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false}));fw.frustumCulled=false;sc.add(fw);
  // ---- avizeler
  const flT=canvas(64,128,(c)=>{const g=c.createRadialGradient(32,84,2,32,76,44);g.addColorStop(0,'#fff');g.addColorStop(.3,'#ffe09a');g.addColorStop(.65,'#ff9a3080');g.addColorStop(1,'#0000');c.fillStyle=g;c.beginPath();c.moveTo(32,2);c.quadraticCurveTo(66,84,32,122);c.quadraticCurveTo(-2,84,32,2);c.fill()});
  const flames=[],cry=std('#fff6e0',.05,.1,{envMapIntensity:6,transparent:true,opacity:.75}),wax=std('#efe2c4',.5,0,{emissive:'#ff9c40',emissiveIntensity:.35});
  const fMat=new THREE.SpriteMaterial({map:flT,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,toneMapped:false,fog:false}),hMat=new THREE.SpriteMaterial({map:haloT,color:'#ff9a3c',opacity:.16,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,fog:false});
  const candle=(x,y,z,p=sc,k=1)=>{add(new THREE.CylinderGeometry(.022*k,.026*k,.2*k,10),wax,x,y,z,p,false);const f=new THREE.Sprite(fMat);f.position.set(x,y+.17*k,z);f.scale.set(.075*k,.15*k,1);const q=new THREE.Sprite(hMat);q.position.copy(f.position);q.scale.setScalar(.75*k);p.add(f,q);flames.push([f,.075*k,.15*k,R()*9])};
  const chand=(x,y,z,k)=>{const g=new THREE.Group();g.position.set(x,y,z);g.scale.setScalar(k);sc.add(g);add(new THREE.CylinderGeometry(.02,.02,4),gold,0,2.4,0,g,false);add(new THREE.LatheGeometry([[0,-.5],[.1,-.42],[.05,-.3],[.2,-.12],[.09,.1],[.16,.3],[.05,.5],[0,.6]].map(p=>new THREE.Vector2(...p)),24),gold,0,0,0,g,false);
    for(const [r,yy,n] of [[1.25,-.1,12],[.72,.36,7]]){const t=add(new THREE.TorusGeometry(r,.028,10,60),gold,0,yy,0,g,false);t.rotation.x=Math.PI/2;for(let i=0;i<n;i++){const a=i/n*TAU,cx=Math.cos(a)*r,cz=Math.sin(a)*r;candle(cx,yy+.14,cz,g,1.15);add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(0,yy-.05,0),V(cx*.55,yy-.38,cz*.55),V(cx,yy,cz)),14,.016,6),gold,0,0,0,g,false);for(let q=0;q<3;q++){const m=add(new THREE.OctahedronGeometry(.034-.005*q),cry,cx,yy-.1-q*.085,cz,g,false);m.scale.y=1.6}}
      for(let i=0;i<n*3;i++){const a=i/(n*3)*TAU,b=(i%3)/3,m=add(new THREE.OctahedronGeometry(.02),cry,Math.cos(a)*r,yy-.03-.09*Math.sin(b*Math.PI),Math.sin(a)*r,g,false)}}return g};
  chand(0,5.7,-2.4,1.15);chand(-6.3,6,-4.6,.85);chand(6.3,6,-4.6,.85);
  for(const s of[-1,1])for(const [x,z] of [[6.9,-1.2],[8.2,1.6]]){const g=new THREE.Group();g.position.set(s*x,0,z);sc.add(g);add(new THREE.LatheGeometry([[.3,0],[.3,.05],[.1,.12],[.05,.5],[.08,.7],[.04,.9],[.05,1.5],[.12,1.6]].map(p=>new THREE.Vector2(...p)),22),gold,0,0,0,g);candle(0,1.98,0,g,1.5);for(let i=0;i<4;i++){const a=i*Math.PI/2+.5,cx=Math.cos(a)*.34,cz=Math.sin(a)*.34;add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(0,1.45,0),V(cx,1.3,cz),V(cx,1.7,cz)),14,.018,6),gold,0,0,0,g);candle(cx,1.82,cz,g,1.4)}}
  // ---- ışık
  const hem=new THREE.HemisphereLight('#ffcf9a','#2a1018',.5);sc.add(hem);
  const moon=new THREE.DirectionalLight('#7fa0ff',1.0);moon.position.set(3,8,-14);moon.target.position.set(0,.5,2);sc.add(moon,moon.target);
  const key=new THREE.SpotLight('#ffd6a0',150,22,.62,.7,1.5);key.position.set(-3.4,6.6,7.6);key.target.position.set(0,1,0);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0004;key.shadow.normalBias=.02;key.shadow.radius=5;sc.add(key,key.target);
  const ch=new THREE.PointLight('#ffae5c',46,16,1.5);ch.position.set(0,4.1,-2);sc.add(ch);const ch2=[-1,1].map(s=>{const l=new THREE.PointLight('#ffae5c',26,12,1.5);l.position.set(s*6.3,4.8,-4.6);sc.add(l);return l});
  const spot=new THREE.SpotLight('#fff0d0',0,16,.13,.55,1.2);spot.position.set(0,7.5,4.5);sc.add(spot,spot.target);
  const evil=new THREE.PointLight('#ff2408',0,7,1.4),good=new THREE.PointLight('#ffc860',0,8,1.4);sc.add(evil,good);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(.12,.85,7.4,40,1,true),new THREE.MeshBasicMaterial({color:'#ffe2b0',transparent:true,opacity:0,side:2,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,alphaMap:canvas(4,128,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#fff');g.addColorStop(1,'#000');c.fillStyle=g;c.fillRect(0,0,w,h)})}));beam.position.y=3.7;sc.add(beam);
  // ---- arkada dans edenler
  const DP=[],dcol=['#1c2a55','#5a1426','#3f2a10','#173c2c','#3b1b46','#2a2a33'].map(c=>new THREE.MeshPhysicalMaterial({color:c,roughness:.85,sheen:1,sheenColor:new THREE.Color(c).lerp(new THREE.Color('#fff'),.4),side:2})),fm=std('#e8d6b0',.35,.3,{envMapIntensity:2});
  for(let i=0;i<(o.low?3:7);i++){const g=new THREE.Group();for(const k of[0,1]){const q=new THREE.Group();q.position.z=k?.44:-.44;q.rotation.y=k?Math.PI:0;g.add(q);const m=dcol[(i*2+k)%6];const c=add(cloakG,m,0,0,0,q);c.scale.set(k?.95:.72,1,k?.95:.72);add(capeG,m,0,0,0,q).scale.set(.85,1,.85);add(hoodG,m,0,1.82,0,q);const f=add(new THREE.SphereGeometry(.17,20,16),fm,0,1.8,.12,q);f.scale.set(.95,1.25,.7)}sc.add(g);DP.push({g,a:i/7*TAU,s:R()*6})}
  // toz
  const DN=260,dp=new Float32Array(DN*3);for(let i=0;i<DN;i++){dp[i*3]=(R()-.5)*14;dp[i*3+1]=R()*6;dp[i*3+2]=-7+R()*12}const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(dp,3));const dust=new THREE.Points(dg,new THREE.PointsMaterial({size:.035,map:haloT,color:'#ffcf8a',transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false}));sc.add(dust);
  // altın yağmuru, altın kelebekler, duman
  const inst=(g,m,n)=>{const q=new THREE.InstancedMesh(g,m,n);q.frustumCulled=false;q.visible=false;sc.add(q);return q};
  const conf=inst(new THREE.PlaneGeometry(.05,.08),std('#ffc95e',.25,.95,{side:2,envMapIntensity:4,emissive:'#6b4408'}),420),cf=Array.from({length:420},()=>({x:(R()-.5)*11,y:R()*7,z:(R()-.5)*6+1,v:.5+R()*.7,r:R()*7}));
  const wg=(()=>{const s=new THREE.Shape();s.moveTo(0,0);s.bezierCurveTo(.03,.09,.13,.13,.13,.05);s.bezierCurveTo(.13,.01,.07,0,.06,-.01);s.bezierCurveTo(.1,-.04,.08,-.1,.04,-.08);s.bezierCurveTo(.02,-.07,0,-.02,0,0);const g=new THREE.ShapeGeometry(s,8),q=g.attributes.position,c=[],a=new THREE.Color('#fff0b0'),b=new THREE.Color('#e07a10');for(let i=0;i<q.count;i++){const k=a.clone().lerp(b,Math.min(1,q.getX(i)/.12));c.push(k.r,k.g,k.b)}g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return g})();
  const BN=44,bf=inst(wg,new THREE.MeshBasicMaterial({vertexColors:true,side:2,toneMapped:false}),BN*2),bs=Array.from({length:BN},()=>({a:R()*TAU,u:.4+R()*1.5,o:.5+R()*1.3,s:.8+R()*.8,d:R()*900,f:14+R()*9}));
  const smT=canvas(128,128,c=>{const g=c.createRadialGradient(64,64,4,64,64,62);g.addColorStop(0,'#fff8');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(0,0,128,128)}),smk=Array.from({length:22},()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:smT,color:'#2a0a0c',transparent:true,opacity:0,depthWrite:false}));s.userData={a:R()*TAU,p:R(),r:R()};sc.add(s);return s});
  // zarflar
  const envM=std('#f1e2c0',.7),seal=std('#a3141f',.35,.1,{envMapIntensity:2}),envs=Array.from({length:8},()=>{const g=new THREE.Group();add(box(.36,.24,.012),envM,0,0,0,g);const s=new THREE.Shape();s.moveTo(-.18,.12);s.lineTo(.18,.12);s.lineTo(0,-.03);add(new THREE.ShapeGeometry(s),std('#dcc79c',.7,0,{side:2}),0,0,.008,g);const q=add(new THREE.CylinderGeometry(.036,.04,.016,20),seal,0,-.01,.014,g);q.rotation.x=Math.PI/2;g.visible=false;sc.add(g);return g});
  // ---- konuklar
  let GS=[],gk='',G=null,W=0,HH=0,first=true,lp=0,T0=performance.now(),comp=null,bloom=null,dim=1,wasSub='';
  const pool={};
  const lay=n=>{const sp=Math.min(1.75,n>1?10/(n-1):0,n>6?1.4:2);return Array.from({length:n},(_,i)=>{const q=i-(n-1)/2,x=q*sp;return{x,z:.3-Math.abs(x)*Math.abs(x)*.045,ry:-x*.055,sp}})};
  function seat(){const k=G.players.map(p=>p.s).join();if(k==gk)return;gk=k;const L=lay(G.players.length),old=GS;GS=G.players.map((p,i)=>{const m=pool[p.s]??=makeGuest(p.s);const nw=!m.g.parent;sc.add(m.g);const h={...m,...L[i],i};if(nw)m.g.userData.in=first?1:0;else m.g.userData.fx=m.g.position.x;m.mask.visible=true;return h});for(const q of old)if(!GS.some(x=>x.s==q.s))sc.remove(q.g)}
  // maske açık mı: 0 kapalı, 1 düştü
  const offAt=i=>{const s=G.sub,e=el();if(G.phase!='play')return -1;if(s=='unmask'&&i==G.out)return e-UM.dark-350;if(s=='truth'&&i==G.look)return e-TR.dark-350;if(G.shown?.includes(i))return 1e5;if(i===G.out&&['guess','pick','truth','reveal'].includes(s))return 1e5;return -1};
  const imp=i=>G.imp?.includes(i);
  const cp=V(0,3,12),ct=V(0,1.5,0);
  const fit=(w,d=0)=>{const hf=Math.tan(cam.fov*Math.PI/360)*cam.aspect;return Math.max(w/2/hf,6.2)+d};
  function shot(t){
    const s=G.sub,e=el(),n=GS.length,L=GS.length?GS:[],wide=Math.max(4.5,(n-1)*(L[0]?.sp||1.6)+2.6);
    let z=fit(wide),P=V(Math.sin(t*.16)*.5,2.05,z),K=V(0,n?1.12:1.8,0);
    const near=(g,d,y=0,side=.5,ty=1.62)=>[V(g.x*.9+side,1.85+y,g.z+d),V(g.x,ty,g.z)];
    if(G.phase=='lobby'){const demo=G.demo;P=V(Math.sin(t*.1)*1.5+(demo?0:-.4),1.9+Math.sin(t*.13)*.15,fit(wide,.6));K=V(demo?0:z*.17,demo?1.35:1.55,0);if(!demo)P.x+=z*.17;return[P,K]}
    if(G.phase=='end'){const g=GS[G.win[0]];if(!g)return[P,K];if(G.win.length>1)return[P,K];const k=ease((Date.now()-G.at)/2600);const[a,b]=near(g,3.6,.05,Math.sin(t*.25)*.35,1.42);return[P.lerp(a,k),K.lerp(b,k)]}
    if(s=='open'){const k=ease(e/6800),q=ease((e-2500)/6000);return[V(mix(-2.6,0,k),mix(5.9,2.05,k),mix(1.2,z,k)),V(mix(.5,0,q),mix(5.3,1.12,q),mix(-6,0,q))]}
    if(s=='deal'){const k=ease(e/5200);return[V(mix(1.6,-.8,k),mix(2.7,1.9,k),z*mix(1.02,.93,k)),V(0,mix(1.9,1.2,k),0)]}
    if(s=='clue'||s=='clued'){const g=GS[G.turn];if(!g)return[P,K];const sd=g.x>0?-.75:.75;const[a,b]=near(g,s=='clue'?4.4:3.7,.02,sd+Math.sin(t*.3)*.12,s=='clue'?1.3:1.22);return[a,b]}
    if(s=='talk'||s=='ask')return[V(Math.sin(t*.2)*z*.16,1.95,z*.97),K];
    if(s=='count'||s=='vote'||s=='tie'){const q=s=='count'?ease(e/9000)*.05:0;return[V(Math.sin(t*.16)*.25,2.15,z*(1.06-q)),V(0,1.32,0)]}
    if(s=='unmask'||s=='guess'||s=='pick'){const g=GS[G.out];if(!g)return[P,K];if(s=='unmask'){const k=ease(e/4800),q=ease((e-UM.on)/2600);return[V(g.x+mix(1.1,.12,k),1.85,g.z+mix(4.2,2.1,k)+q*.7),V(g.x,mix(1.5,1.84,k)-q*.12,g.z)]}
      return[V(g.x+Math.sin(t*.35)*.2,1.8,g.z+3.4),V(g.x,1.36,g.z)]}
    if(s=='truth'){const g=GS[G.look];if(e<TR.stop-500||!g)return[V(0,2,z*.95),V(0,1.25,0)];const k=ease((e-TR.stop+500)/1500),q=ease((e-TR.on)/2200);const a=V(g.x+.15,1.85,g.z+2.2+q*.8);return[V(0,2,z*.95).lerp(a,k),V(0,1.25,0).lerp(V(g.x,1.8-q*.1,g.z),k)]}
    if(s=='reveal')return[V(Math.sin(t*.2)*.4,2.1,z*1.05),V(0,1.55,0)];
    return[P,K]}
  function frame(now){
    const dt=Math.min(.1,(now-lp)/1000);lp=now;const t=(now-T0)/1000;if(!G)return;
    const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;
    if(w!=W||h!=HH){W=w;HH=h;const pr=Math.min(devicePixelRatio||1,o.low?1.5:1.6);rd.setPixelRatio(pr);rd.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
      if(!o.low){comp?.dispose();const rt=new THREE.WebGLRenderTarget(w*pr,h*pr,{type:THREE.HalfFloatType,samples:o.manual?0:4});comp=new EffectComposer(rd,rt);comp.setPixelRatio(1);comp.setSize(w*pr,h*pr);comp.addPass(new RenderPass(sc,cam));bloom=new UnrealBloomPass(new THREE.Vector2(w*pr/2,h*pr/2),.34,.5,.92);comp.addPass(bloom);comp.addPass(new OutputPass())}}
    seat();const s=G.sub,play=G.phase=='play',e=el(),n=GS.length;
    if(s!=wasSub){wasSub=s}
    // ---- salonun ışığı
    const U=play&&s=='unmask',X=play&&s=='truth',T=U?UM:TR;let want=1;
    if(play){if(s=='clue'||s=='clued')want=.55;if(s=='vote')want=.62;if(s=='count'||s=='tie')want=.5;if(U)want=e<T.dark?mix(.45,.2,ease(e/3500)):e<T.on?.004:.3;if(X)want=e<T.dark?.13:e<T.on?.004:.3;if(s=='guess'||s=='pick')want=.24;if(s=='open')want=mix(.25,1,ease((e-800)/4500))}
    dim=(U||X)&&e>T.dark&&e<T.on+100?want:dim+(want-dim)*(1-Math.exp(-dt*3));if(first)dim=want;
    const fk=1+Math.sin(t*11)*.025+Math.sin(t*17.3)*.02;
    hem.intensity=.5*dim;key.intensity=150*dim;ch.intensity=46*dim*fk;ch2.forEach((l,i)=>l.intensity=26*dim*(1+Math.sin(t*13+i*4)*.03));moon.intensity=1.0*Math.max(.12,Math.min(1,dim*1.8))*((U||X)&&e>T.dark&&e<T.on?.1:1);sc.environmentIntensity=.02+.15*dim;fMat.opacity=cl(dim*1.7);hMat.opacity=.16*cl(dim*1.4);wax.emissiveIntensity=.35*dim;ceil.material.color.setScalar(.25+.75*dim);out.material.color.setScalar(.35+.65*cl(dim*1.6));dust.material.opacity=.5*cl(dim*1.4);
    for(const [f,a,b,q] of flames){const k=1+Math.sin(t*12+q)*.1+Math.sin(t*7.7+q*2)*.08;f.scale.set(a*(2-k),b*k,1)}
    // ---- odak ışığı
    let sx=0,sz=0,si=0;
    if(play&&(s=='clue'||s=='clued')&&GS[G.turn]){sx=GS[G.turn].x;sz=GS[G.turn].z;si=30}
    if(U&&GS[G.out]){sx=GS[G.out].x;sz=GS[G.out].z;si=e<T.dark?mix(16,40,ease(e/2500)):e<T.on?0:16}
    if((s=='guess'||s=='pick')&&play&&GS[G.out]){sx=GS[G.out].x;sz=GS[G.out].z;si=24}
    if(X&&GS[G.look]){const k=1-Math.pow(1-cl(e/(TR.stop-200)),2.2),tg=G.look,path=2*(n-1)+tg+(n-1),d=k*path;let q=d%(2*(n-1)||1);q=q>n-1?2*(n-1)-q:q;const end=ease((e-TR.stop+700)/600);const a=GS[Math.floor(q)]||GS[0],b=GS[Math.min(n-1,Math.ceil(q))]||a,f=q%1;sx=mix(mix(a.x,b.x,f),GS[tg].x,end);sz=mix(mix(a.z,b.z,f),GS[tg].z,end);si=e<T.dark?62:e<T.on?0:16}
    if(G.phase=='end'&&GS[G.win[0]]&&G.win.length==1){sx=GS[G.win[0]].x;sz=GS[G.win[0]].z;si=18}
    const sk=X||first?1:1-Math.exp(-dt*4.5);spot.target.position.x+=(sx-spot.target.position.x)*sk;spot.target.position.z+=(sz-spot.target.position.z)*sk;spot.target.position.y=1;spot.position.x=spot.target.position.x*.75;spot.intensity=(U||X)&&e>T.dark&&e<T.on?0:spot.intensity+(si-spot.intensity)*(first?1:1-Math.exp(-dt*5));beam.position.x=spot.target.position.x;beam.position.z=spot.target.position.z;beam.material.opacity=spot.intensity*.0007;
    // ---- konuklar
    evil.intensity=0;good.intensity=0;let bfOn=-1,smOn=-1,eT=0;
    GS.forEach((g,i)=>{const u=g.g.userData;u.in=Math.min(1,(u.in??1)+dt/1.4);const a=ease(u.in);u.fx=u.fx==null||first?g.x:u.fx+(g.x-u.fx)*(1-Math.exp(-dt*4));
      const br=Math.sin(t*1.25+i*1.7);g.g.position.set(u.fx,-(1-a)*.05,g.z-(1-a)*3);g.g.rotation.y=g.ry+Math.sin(t*.35+i*2.1)*.05;g.g.scale.set(1,1+br*.004,1);g.g.visible=u.in>.02;
      // başlar konuşana döner
      let ty=Math.sin(t*.5+i*1.9)*.16,tx=Math.sin(t*.42+i)*.03,lk=null;if(play&&(s=='clue'||s=='clued')&&i!=G.turn)lk=GS[G.turn];if((U||s=='guess'||s=='pick')&&i!=G.out)lk=GS[G.out];if(X&&e>TR.stop&&i!=G.look)lk=GS[G.look];if((s=='talk'||s=='ask')&&play){const q=GS[(Math.floor(t/2.6+i*.37)*7+i*3)%n];if(q!=g)lk=q}
      if(lk)ty=Math.atan2((lk.x-g.x)*1.0,1.9)*.85;if(play&&i==G.turn&&(s=='clue'||s=='clued')||U&&i==G.out||X&&i==G.look&&e>TR.stop||(s=='guess'||s=='pick')&&i==G.out||G.phase=='end'){ty=Math.sin(t*.6)*.05;tx=0}
      const f=offAt(i),tr=(U&&i==G.out&&e<UM.dark?ease((e-1500)/3200):X&&i==G.look&&e<TR.dark?ease((e-TR.stop+400)/1100):0);
      u.ry=first?ty:(u.ry??0)+(ty-(u.ry??0))*(1-Math.exp(-dt*3.2));g.head.rotation.set(tx+(tr?Math.sin(t*41)*.012*tr:0),u.ry,tr?Math.sin(t*37)*.018*tr:Math.sin(t*.6+i)*.015);
      const m=g.mask;if(f<0){m.position.set(tr?Math.sin(t*53)*.004*tr:0,tr?Math.sin(t*47)*.003*tr:0,.17+tr*.012);m.rotation.set(0,0,tr?Math.sin(t*31)*.03*tr:0);m.visible=true}
      else{const q=f/1000,y=-2.3*q*q-.0,fl=-(1.84/1.22)+.07;if(y>fl){m.position.set(.02*q,y,.17+q*.5);m.rotation.set(-q*2.6,q*.5,q*.7)}else{m.position.set(.1,fl,.62);m.rotation.set(-1.42,.12,.5)}}
      g.ev.material.opacity=0;g.gl.material.opacity=0;
      if(f>=0){const on=f-(U?UM.on-UM.dark-350:TR.on-TR.dark-350),now=(U&&i==G.out)||(X&&i==G.look),k=now?ease(on/500):1;if(imp(i)){const we=s=='pick'?e-PK0-(G.gone||[]).length*PK1-PKW:1e5,gd=G.got&&i==G.out&&we>0&&['pick','truth','reveal'].includes(s),mp=faceTex(gd);if(g.ev.material.map!=mp){g.ev.material.map=mp}if(gd&&s=='pick'){g.gl.material.opacity=ease(we/500)*.45;good.position.set(u.fx,1.85,g.z+.8);good.intensity=ease(we/400)*2.6;bfOn=i;eT=we}const fl=now&&on<700?(Math.sin(on*.07)>-.2?1:.3):1;g.ev.material.opacity=k*fl*(.88+Math.sin(t*9)*.08);evil.position.set(u.fx,1.75,g.z+.75);const q=k*fl*(now?6.5:s=='guess'||s=='pick'?5:2)*(1+Math.sin(t*8)*.1);if(!gd&&q>evil.intensity){evil.intensity=q}if(!gd&&(now||s=='guess'||s=='pick')){smOn=i;eT=on}}
        else{g.gl.material.opacity=k*(now?.95:.5);good.position.set(u.fx,1.85,g.z+.7);good.intensity=k*(now?7:2.5);if(now){bfOn=i;eT=on}}}});
    // altın kelebekler
    bf.visible=bfOn>=0&&eT>0;if(bf.visible){const g=GS[bfOn],M=new THREE.Matrix4(),q=new THREE.Quaternion(),eu=new THREE.Euler();bs.forEach((b,j)=>{const a=Math.max(0,eT-b.d)/1000,r=.14+a*b.o*.42,y=1.85+a*b.u*.6+Math.sin(a*4+j)*.12,sc0=a>0?b.s*.55*cl(a*3)*cl((5.2-a)*.8):0,an=b.a+a*.9;for(const k of[0,1]){const fp=Math.sin(a*b.f+j)*1.05;eu.set(-.5,(k?Math.PI:0)+(k?-1:1)*fp,.4*Math.sin(j+a));q.setFromEuler(eu);M.compose(V(g.x+Math.cos(an)*r,y,g.z+.3+Math.sin(an)*r*.35),q,V(sc0,sc0,sc0));bf.setMatrixAt(j*2+k,M)}});bf.instanceMatrix.needsUpdate=true}
    smk.forEach(m=>{const d=m.userData,g=GS[smOn],p=(d.p+t*.16)%1;if(!g||eT<=0){m.material.opacity=0;return}m.position.set(g.x+Math.cos(d.a)*(.3+p*.7),1.35+p*1.5,g.z-.15+Math.sin(d.a)*.25);m.scale.setScalar(.6+p*1.3);m.material.color.set(d.r<.4?'#5a120c':'#17080a');m.material.opacity=Math.sin(p*Math.PI)*.42*cl(eT/900)});
    // zarflar
    envs.forEach((q,i)=>{const g=GS[i],on=play&&s=='deal'&&g;q.visible=!!on;if(!on)return;const k=ease((e-500-i*260)/2300),z=ease((e-3300-i*180)/700),a=(1-k)*7+i;q.position.set(mix(Math.cos(a)*1.4,g.x,k),mix(5.6,1.2,k)+Math.sin(k*Math.PI)*.5,mix(-2.4+Math.sin(a)*1.4,g.z+.75-z*.4,k));q.rotation.set((1-k)*4,(1-k)*7,Math.sin(t*3+i)*.1*(1-z));q.scale.setScalar(Math.max(.001,k>0?1-z:.6)*1.15);q.visible=e>500+i*260&&z<.99});
    // dans
    const dv=(U||X||s=='guess'||s=='pick')&&play?0:1;DP.forEach(d=>{d.v=(d.v??1)+(dv-(d.v??1))*(1-Math.exp(-dt*2));d.a+=dt*.11*d.v;d.s+=dt*1.15*d.v;d.g.position.set(Math.cos(d.a)*7.4,Math.abs(Math.sin(d.s*1.5))*.03,-4.9+Math.sin(d.a)*1.75);d.g.rotation.y=d.s});
    for(let i=0;i<DN;i++){dp[i*3+1]+=dt*.04;dp[i*3]+=Math.sin(t*.3+i)*dt*.04;if(dp[i*3+1]>6.5)dp[i*3+1]=0}dg.attributes.position.needsUpdate=true;
    conf.visible=G.phase=='end';if(conf.visible){const M=new THREE.Matrix4(),q=new THREE.Quaternion(),eu=new THREE.Euler();cf.forEach((g,i)=>{g.y-=dt*g.v;if(g.y<0)g.y=7;eu.set(t*g.v*3+g.r,t*1.7+g.r,g.r);M.compose(V(g.x+Math.sin(t+g.r)*.25,g.y,g.z),q.setFromEuler(eu),V(1,1,1));conf.setMatrixAt(i,M)});conf.instanceMatrix.needsUpdate=true}
    fw.visible=G.phase=='end'||G.phase=='lobby'||s=='open';if(fw.visible)FW.forEach((f,j)=>{f.t+=dt;if(f.t>2.4+j*.35){f.t=-R()*1.4;f.x=WX[R()*5|0]*1.25+(R()-.5)*1.4;f.y=5.4+R()*1.6;f.c.setHSL([.1,.98,.58,.35,.8,.13][R()*6|0],.9,.6)}const a=Math.max(0,f.t),r=1.5*(1-Math.exp(-a*2.4)),l=a>0?cl(1.35-a*.75):0;f.d.forEach((d,i)=>{const k=(j*130+i)*3;fpos[k]=f.x+d[0]*r;fpos[k+1]=f.y+d[1]*r-a*a*.13;fpos[k+2]=BZ-3;fcol[k]=f.c.r*l*1.6;fcol[k+1]=f.c.g*l*1.6;fcol[k+2]=f.c.b*l*1.6})}),fwG.attributes.position.needsUpdate=fwG.attributes.color.needsUpdate=true;
    const [a,b]=shot(t),k=first||s=='open'||X&&e<200?1:1-Math.exp(-dt*(U||X?3.6:2.3));cp.lerp(a,k);ct.lerp(b,k);first=false;cam.position.copy(cp);cam.lookAt(ct);
    if(comp)comp.render();else rd.render(sc,cam);o.onFrame?.(rects())}
  const p3=V(0,0,0);
  function rects(){return GS.map(g=>{p3.set(g.g.position.x,2.42,g.z).project(cam);return{x:(p3.x+1)/2*W,y:(1-p3.y)/2*HH}})}
  if(o.manual)return{sync(g){G=g},step(ms=16){frame(lp+ms)},snap(){first=true;frame(lp+16)},rects};
  const loop=n=>{requestAnimationFrame(loop);if(!document.hidden)frame(n)};requestAnimationFrame(loop);
  return{sync(g){G=g},rects}}
