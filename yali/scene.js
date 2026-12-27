// 3D yalı: karlı gece, sıcak ışıklar. Oyunun durumunu okur, kamera ve animasyonları yürütür.
import * as THREE from 'three';
import {LOOK} from './zarf.js?v=14';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {figure} from './figure.js?v=14';
import {R,COLS,ROWS,inRoom,xy,DOORS,steps,hops,total,STEP,SP} from './engine.js?v=14';

const V=(x,y,z)=>new THREE.Vector3(x,y,z), rnd=(a,b)=>a+Math.random()*(b-a), cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), ease=t=>t*t*(3-2*t);
const X=x=>x-9, Z=z=>z-7.5;                       // kare -> dünya
const RC=r=>V(X(r%3*7+2),0,Z((r/3|0)*6+1.5));      // oda merkezi

// Parçaları tek örgüde birleştirir: yüzlerce parça, tek çizim
class Batch{constructor(){this.g=[]}
  add(geo,col,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx){
    let g=geo.index?geo.toNonIndexed():geo.clone();g.deleteAttribute('uv');if(!g.attributes.normal)g.computeVertexNormals();
    g.applyMatrix4(new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),V(sx,sy,sz)));
    const c=new THREE.Color(col),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([c.r,c.g,c.b],i*3);
    g.setAttribute('color',new THREE.BufferAttribute(a,3));this.g.push(g);return this}
  box(w,h,d,col,x,y,z,ry=0){return this.add(new THREE.BoxGeometry(w,h,d),col,x,y+h/2,z,0,ry)}
  cyl(a,b,h,col,x,y,z,s=16){return this.add(new THREE.CylinderGeometry(a,b,h,s),col,x,y+h/2,z)}
  ball(r,col,x,y,z,sy=1){return this.add(new THREE.SphereGeometry(r,16,12),col,x,y,z,0,0,0,1,sy,1)}
  mesh(mat,shadow=true){const m=new THREE.Mesh(mergeGeometries(this.g),mat);m.castShadow=m.receiveShadow=shadow;return m}}
const lit=()=>new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82,metalness:.02});
const glow=()=>new THREE.MeshBasicMaterial({vertexColors:true});
const mix=(a,b,t)=>'#'+new THREE.Color(a).lerp(new THREE.Color(b),t).getHexString();

// Yürüyüş yolu: kapı karesi -> kapının içi -> odanın boş orta noktası
export const doorIn=(r,x,z)=>{const c=r%3*7,d=(r/3|0)*6;return V(X(cl(x,c,c+4)),.1,Z(cl(z,d,d+3)))};
export const hub=r=>{const c=RC(r);return V(c.x,.1,c.z+.35)};
export const slot=(r,i)=>{const c=RC(r);return V(c.x-1.65+(i%4)*1.1,.1,c.z+.45+(i>3?.95:0))};

// Oda oda karartma: 0-8 odalar, 9 koridor ve dışarısı
export const DIM={value:new Array(10).fill(1)};
const DIMGL=`uniform float uDim[10];varying vec3 vW;
float dimAt(){float x=vW.x+9.66,z=vW.z+8.16;float c=floor(x/7.),d=floor(z/6.);bool in_=x>0.&&x<19.32&&z>0.&&z<16.32&&x-c*7.<5.32&&z-d*6.<4.32;int k=in_?int(clamp(d,0.,2.)*3.+clamp(c,0.,2.)):9;float v=1.;for(int i=0;i<10;i++)if(i==k)v=uDim[i];return v;}
float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const GRAIN={wood:'float gn=mix(.5,ns(vW*vec3(2.2,24.,24.)),lod)*.6+mix(.5,ns(vW*vec3(6.,60.,60.)),lod2)*.4;diffuseColor.rgb*=.72+.5*gn;',
  stone:'float gv=abs(sin(vW.x*2.3+vW.z*1.7+ns(vW*2.6)*7.));float gn=mix(.5,ns(vW*22.),lod);diffuseColor.rgb*=(.86+.2*gn)*mix(.8,1.04,smoothstep(0.,.16,gv));',
  cloth:'float gn=mix(.5,ns(vW*vec3(46.)),lod)*.5+ns(vW*7.)*.5;diffuseColor.rgb*=.86+.28*gn;',metal:'float gn=mix(.5,ns(vW*30.),lod);',glow:'float gn=.5;'};
function mat(kind,p){const m=kind=='glow'?new THREE.MeshBasicMaterial({vertexColors:true}):new THREE.MeshStandardMaterial({vertexColors:true,side:2,shadowSide:1,...p});
  m.onBeforeCompile=q=>{q.uniforms.uDim=DIM;q.vertexShader='varying vec3 vW;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    q.fragmentShader=DIMGL+'\n'+q.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat px=length(fwidth(vW));float lod=clamp(1.4-px*34.,0.,1.),lod2=clamp(1.4-px*90.,0.,1.);\n'+GRAIN[kind]).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*(.72+.55*gn),.05,1.);').replace('#include <opaque_fragment>','outgoingLight*=dimAt();\n#include <opaque_fragment>')};
  m.customProgramCacheKey=()=>'yali'+kind;return m}

export function house(){
  const w=new Batch(),f=new Batch(),s=new Batch(),m=new Batch(),g=new Batch(),SN='#e9f0f8',RED='#a5382a',GO='#e2aa3e',AO=[];
  s.box(23,1.2,19.5,'#77808a',0,-1.35,0);s.box(23.6,.3,20.1,'#aab3bc',0,-.4,0);w.box(20,.12,17,'#4d3226',0,-.12,0);
  const ao=(x,z,W,D,k=1)=>AO.push([x,z,W,D,k]);
  // koridor: taş kareler, ortada halı yol
  for(let x=0;x<COLS;x++)for(let z=0;z<ROWS;z++)if(!inRoom(x,z)){const k=(x+z)%2;s.add(new RoundedBoxGeometry(.97,.09,.97,1,.02),k?'#dcc8a4':'#b98f62',X(x),.045,Z(z));
    if([5,12].includes(x)&&z%6<4){f.box(.95,.02,1,'#7d2226',X(x)+.5,.09,Z(z));for(const q of [-.4,.4])f.box(.05,.022,1,GO,X(x)+.5+q,.09,Z(z))}
    if([4,10].includes(z)&&x%7<5){f.box(1,.02,.95,'#7d2226',X(x),.09,Z(z)+.5);for(const q of [-.4,.4])f.box(1,.022,.05,GO,X(x),.09,Z(z)+.5+q)}}
  // zeminler
  const FL=[['#8a6440','#765233'],['#33507f','#d1b87c'],['#7a3a30','#682f28'],['#e6eef0','#93bfc8'],['#c3cac2','#a2aea4'],['#ece0c8','#bd5b3e'],['#655d68','#575060'],['#957856','#83694a'],['#7d5f42','#6d5138']];
  for(let r=0;r<9;r++){const c=r%3*7,d=(r/3|0)*6;
    if([0,2,7,8].includes(r))for(let i=0;i<10;i++)for(let k=0;k<2;k++){const L=k?1.9+(i*37%9)*.12:4.96-(1.9+(i*37%9)*.12);w.add(new RoundedBoxGeometry(L-.015,.1,.385,1,.012),FL[r][(i+k)%2],X(c)-.48+(k?4.96-L/2:L/2),.05,Z(d)-.3+i*.4)}
    else for(let x=0;x<10;x++)for(let z=0;z<8;z++)s.add(new RoundedBoxGeometry(.485,.1,.485,1,.012),FL[r][(x+z)%2],X(c)-.25+x*.5,.05,Z(d)-.25+z*.5);
    const q=RC(r);for(const [a,b,W,D] of [[0,-1.9,5.2,.7],[0,1.9,5.2,.7],[-2.4,0,.7,4.2],[2.4,0,.7,4.2]])ao(q.x+a,q.z+b,W,D,.75)}
  // oda duvarları: süpürgelik, lambri çıtası, ahşap başlık
  const wall=(x,z,W,D,h)=>{f.box(W,h,D,'#cdb899',x,.05,z);w.box(W+.03,.13,D+.06,'#5a2f22',x,.05,z);w.box(W+.02,.045,D+.045,'#7a4631',x,h-.17,z);w.add(new RoundedBoxGeometry(W+.07,.1,D+.12,2,.035),'#642f22',x,h+.09,z)};
  const door=(r,x,z)=>DOORS.some(d=>d[0]==r&&d[1]==x&&d[2]==z);
  for(let r=0;r<9;r++){const c=r%3*7,d=(r/3|0)*6,H=.62;
    for(let i=0;i<5;i++){if(d>0&&!door(r,c+i,d-1))wall(X(c+i),Z(d)-.5,1.02,.12,H);if(d<12&&!door(r,c+i,d+4))wall(X(c+i),Z(d+3)+.5,1.02,.12,H)}
    for(let i=0;i<4;i++){if(c>0&&!door(r,c-1,d+i))wall(X(c)-.5,Z(d+i),.12,1.02,H);if(c<14&&!door(r,c+5,d+i))wall(X(c+4)+.5,Z(d+i),.12,1.02,H)}}
  for(const [r,x,z] of DOORS){const c=r%3*7,d=(r/3|0)*6,sd=x<c?-1:x>c+4?1:0,wx=sd?X(x)-sd*.5:X(x),wz=sd?Z(z):z<d?Z(z)+.5:Z(z)-.5;
    for(const q of [-1,1]){const a=wx+(sd?0:q*.5),b=wz+(sd?q*.5:0);w.add(new RoundedBoxGeometry(.17,1,.17,2,.03),'#f0e4c8',a,.55,b);m.ball(.085,GO,a,1.11,b)}w.box(sd?.2:.95,.03,sd?.95:.2,'#8a5a30',wx,.09,wz)}
  // dış duvarlar ve pencereler
  const Bx=9.75,Bz=8.25;f.box(19.8,2.5,.28,RED,0,0,-Bz);f.box(20,.16,.5,SN,0,2.5,-Bz);w.box(19.6,.5,.06,'#5a2a20',0,.05,-Bz+.17);w.box(19.6,.06,.1,'#7a4631',0,.55,-Bz+.18);
  for(const q of [-1,1]){f.box(.28,1.7,16.8,RED,q*Bx,0,0);f.box(.5,.16,17,SN,q*Bx,1.7,0);w.box(.06,.5,16.6,'#5a2a20',q*(Bx-.17),.05,0)}
  f.box(19.8,.5,.28,RED,0,0,Bz);f.box(20,.14,.46,SN,0,.5,Bz);
  for(let i=0;i<9;i++){const x=-8+i*2,cu=['#7a2030','#274a78','#7a2030'][(i/3)|0];w.box(1,1.45,.1,'#f5ead2',x,.68,-Bz+.16);g.box(.76,1.18,.05,'#ffb24a',x,.82,-Bz+.2);w.box(.05,1.18,.06,'#f5ead2',x,.82,-Bz+.23);w.box(.76,.05,.06,'#f5ead2',x,1.45,-Bz+.23);
    for(const q of [-1,1])for(let k=0;k<3;k++)f.add(new THREE.CylinderGeometry(.055,.075,1.55,8),cu,x+q*(.4+k*.09),1.42,-Bz+.29);m.add(new THREE.CylinderGeometry(.022,.022,1.25,8),GO,x,2.22,-Bz+.3,0,0,Math.PI/2);for(const q of [-1,1])m.ball(.04,GO,x+q*.63,2.22,-Bz+.3)}
  // ---- eşya. Yerel ölçü: x -2.4..2.4, z -1.9 arka duvar. Kapı yolları ve ön yarı boş kalır (walk.js denetler)
  const rug=(r,W,D,a,b,z=.75)=>{const q=RC(r);f.box(W,.02,D,a,q.x,.1,q.z+z);f.box(W-.18,.022,D-.18,b,q.x,.1,q.z+z);f.box(W-.34,.024,D-.34,a,q.x,.1,q.z+z);for(let i=0;i<5;i++)f.add(new THREE.CylinderGeometry(.13,.13,.026,4),b,q.x+(i-2)*(W-.7)/4,.113,q.z+z);for(let i=0;i<16;i++)for(const e of [-1,1])f.box(.02,.012,.09,'#f0e0bc',q.x-W/2+.05+i*(W-.1)/15,.1,q.z+z+e*(D/2+.04))};
  const O=r=>{const q=RC(r),rb=B=>(W,H,D,c,x,y,z,ry=0)=>B.add(new RoundedBoxGeometry(W,H,D,2,Math.min(.035,W*.3,H*.3,D*.3)),c,q.x+x,.1+y+H/2,q.z+z,0,ry);
    return{w:rb(w),f:rb(f),s:rb(s),m:rb(m),g:rb(g),c:(B,a,b,h,c,x,y,z,n=18)=>B.add(new THREE.CylinderGeometry(a,b,h,n),c,q.x+x,.1+y+h/2,q.z+z),o:(B,R,c,x,y,z,sy=1)=>B.ball(R,c,q.x+x,.1+y,q.z+z,sy),
      a:(B,G,c,x,y,z,rx=0,ry=0,rz=0,...k)=>B.add(G,c,q.x+x,.1+y,q.z+z,rx,ry,rz,...k),l:(B,pts,c,x,y,z,n=22)=>B.add(new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(...p)),n),c,q.x+x,.1+y,q.z+z),ao:(x,z,W,D,k)=>ao(q.x+x,q.z+z,W,D,k),
      candle(x,y,z,h=.16){this.c(f,.028,.03,h,'#fbf1da',x,y,z,10);g.add(new THREE.SphereGeometry(.026,8,8),'#ffd27a',q.x+x,.1+y+h+.035,q.z+z,0,0,0,1,1.7,1)},
      lamp(x,y,z){this.c(m,.07,.1,.03,GO,x,y,z);this.c(m,.018,.018,.26,GO,x,y+.03,z,8);g.add(new THREE.CylinderGeometry(.075,.13,.16,16,1,true),'#ffcf85',q.x+x,.1+y+.33,q.z+z)}}};
  let o;
  // 0 sandık odası
  o=O(0);rug(0,3.4,1.5,'#5b3b5c','#caa15a');
  const chest=(x,z,W,H,D,c,ry=0,open=0)=>{o.ao(x,z,W*1.5,D*1.8);o.w(W,H,D,c,x,0,z,ry);const L=new THREE.CylinderGeometry(D/2,D/2,W,18,1,false,0,Math.PI);
      if(open){o.a(w,L,c,x,H+.12,z-D*.42,-1.1,0,Math.PI/2);o.g(W*.8,.03,D*.6,'#ffd46a',x,H-.02,z);for(let i=0;i<14;i++)m.ball(.05,GO,RC(0).x+x+rnd(-.38,.38)*W,.1+H+rnd(.01,.07),RC(0).z+z+rnd(-.3,.3)*D)}
      else{o.a(w,L,c,x,H,z,0,0,Math.PI/2)}
      for(const q of [-.36,0,.36]){o.m(.07,H+.01,D+.03,'#b98a3a',x+q*W,0,z);if(!open)o.a(m,new THREE.CylinderGeometry(D/2+.014,D/2+.014,.07,18,1,false,0,Math.PI),'#b98a3a',x+q*W,H,z,0,0,Math.PI/2)}
      o.m(.14,.16,.05,GO,x,H-.12,z+D/2);for(const q of [-1,1])o.a(m,new THREE.TorusGeometry(.07,.016,8,14),'#7a5a2a',x+q*(W/2+.02),H*.6,z,0,Math.PI/2)};
  chest(-1.75,-1.45,1.05,.5,.66,'#74441f');chest(-.45,-1.5,1.15,.55,.68,'#8a5526',0,1);chest(1,-1.52,1.05,.48,.6,'#5f3a24');chest(-2,-.55,.62,.34,.46,'#7c4a2a',Math.PI/2);
  o.w(.62,.2,.42,'#a8763f',1,.78,-1.52);o.w(.5,.17,.36,'#4d6b57',1.02,.98,-1.52);for(const y of [.8,1])o.m(.05,.14,.38,'#caa15a',1.2,y,-1.51);
  o.c(f,.26,.26,.24,'#c43f6c',1.95,0,-1.55,24);o.c(f,.28,.28,.06,'#e88aa8',1.95,.24,-1.55,24);o.c(f,.21,.21,.2,'#3f6fb0',1.95,.3,-1.55,24);o.c(f,.225,.225,.05,'#8fb4e0',1.95,.5,-1.55,24);
  o.lamp(-1.75,.84,-1.45);o.w(.7,1,.04,'#5a3420',2.0,1.15,-1.86);
  // 1 cihannüma
  o=O(1);rug(1,3.2,1.5,'#1f3a66','#d9b45a');o.ao(0,-1,3,2.2);o.c(w,1,1.08,.12,'#5a2c22',0,0,-1,36);o.c(m,.98,.98,.015,GO,0,.12,-1,36);o.c(w,.92,.92,.02,'#7a3a2c',0,.13,-1,36);
  for(const t of [0,2.1,4.2])o.a(w,new THREE.CylinderGeometry(.03,.045,1.05,10),'#6b3d22',Math.sin(t)*.28,.62,-1+Math.cos(t)*.28,-Math.cos(t)*.42,0,Math.sin(t)*.42);
  o.o(m,.11,GO,0,1.12,-1);{const T=[[.09,-.75],[.09,-.55],[.12,-.55],[.12,.1],[.155,.1],[.155,.7],[.185,.7],[.185,.86],[.15,.86],[0,.86]];o.l(m,T,GO,0,1.36,-1.06,24)}
  const lt=m.g.at(-1);lt.translate(-RC(1).x,-1.46,-RC(1).z+1.06);lt.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-.85,0,.2)));lt.translate(RC(1).x,1.46,RC(1).z-1.06);
  o.ao(-1.9,-1.6,1.2,.9);o.w(.95,1.65,.36,'#5a3420',-1.88,0,-1.68);for(let j=0;j<4;j++){o.w(.84,.03,.3,'#3d2114',-1.88,.1+j*.4,-1.64);let x=-2.27;for(let i=0;x<-1.55;i++){const t=.05+(i*13%4)*.013,h=.22+(i*7%5)*.022;f.box(t-.006,h,.22,['#8f2a2f','#2f6b4a','#355f96','#b98a34','#5b3b5c','#d9c9a0'][(i*5+j)%6],RC(1).x+x+t/2,.1+.13+j*.4,RC(1).z-1.6);x+=t}}
  o.ao(1.85,-1.45,1.2,1);o.c(w,.2,.27,.06,'#5a3420',1.85,0,-1.45);o.c(w,.045,.06,.55,'#5a3420',1.85,.06,-1.45,12);o.o(s,.33,'#4d86b8',1.85,.95,-1.45);o.a(m,new THREE.TorusGeometry(.375,.018,8,36),GO,1.85,.95,-1.45,0,.6,.35);for(const [a,b] of [[.4,.3],[2,.1],[3.4,-.3],[5,.5]])o.a(f,new THREE.SphereGeometry(.13,10,8),'#6f9a55',1.85+Math.cos(a)*Math.cos(b)*.24,.95+Math.sin(b)*.24,-1.45+Math.sin(a)*Math.cos(b)*.24);
  for(let i=0;i<9;i++)g.ball(.028,'#fff2c0',RC(1).x-1.2+i*.3,2.32+Math.sin(i*1.7)*.12,RC(1).z-1.72);
  // 2 müzik odası
  o=O(2);rug(2,3.3,1.5,'#6b1f2a','#d9a55a');{const S=new THREE.Shape();S.moveTo(-1,-.62);S.lineTo(.95,-.62);S.bezierCurveTo(1.3,-.5,1.1,-.02,.62,.06);S.bezierCurveTo(.1,.14,-.1,.62,-.5,.62);S.lineTo(-1,.62);
    const E=(h,b)=>new THREE.ExtrudeGeometry(S,{depth:h,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:2,curveSegments:18});o.ao(-.2,-1.05,3,2);o.a(m,E(.22,.02),'#141012',-.15,.86,-1.1,Math.PI/2);o.a(m,E(.015,.012),'#1c1517',-.15,1.06,-1.3,Math.PI/2-.62)}
  o.f(.2,.04,1.1,'#fbf7ec',-1.14,.78,-1.1);for(let i=0;i<14;i++)if(![2,6,9,13].includes(i))o.f(.12,.03,.035,'#111',-1.18,.81,-1.6+i*.077);o.w(.24,.06,1.24,'#141012',-1.16,.72,-1.1);for(const [a,b] of [[-1,-1.6],[-1,-.6],[.7,-1.5]])o.l(w,[[.03,0],[.045,.05],[.035,.12],[.06,.5],[.075,.66]],'#141012',a,0,b,12);
  o.c(w,.05,.16,.34,'#141012',-1.75,0,-1.1);o.c(f,.24,.24,.09,'#8e2b3b',-1.75,.34,-1.1,24);o.candle(.35,1.0,-1.55);o.candle(.5,1.0,-1.5,.11);
  {const x=1.75,z=-1.45;o.ao(x,z,1,.9);o.w(.55,.62,.45,'#5f341f',x,0,z);o.w(.46,.14,.4,'#7a4527',x,.62,z);o.c(m,.17,.17,.02,'#15130f',x,.76,z,28);o.l(m,[[.02,0],[.035,.12],[.07,.24],[.16,.36],[.31,.44],[.32,.45]],GO,x-.02,.86,z-.1,26);const L=m.g.at(-1),C=[RC(2).x+x,.96,RC(2).z+z-.1];L.translate(-C[0],-C[1],-C[2]);L.rotateX(.75);L.translate(...C)}
  {const x=2.12,z=-.55;o.a(w,new THREE.SphereGeometry(.17,18,14),'#9a5426',x,.28,z,0,0,0,1,1.15,.42);o.a(w,new THREE.SphereGeometry(.13,18,14),'#9a5426',x,.56,z,0,0,0,1,1.15,.42);o.w(.045,.6,.04,'#24140d',x,.62,z);for(const q of [-.012,.012])o.m(.004,.85,.004,'#e8e2d0',x+q,.3,z+.085)}
  // 3 hamam
  o=O(3);o.ao(-.35,-1.1,2.5,2.1);o.a(s,new THREE.CylinderGeometry(.82,.86,.36,8),'#f4f7f7',-.35,.18,-1.1,0,Math.PI/8);o.a(s,new THREE.CylinderGeometry(.9,.88,.09,8),'#dbe6e8',-.35,.4,-1.1,0,Math.PI/8);o.a(s,new THREE.CylinderGeometry(.34,.34,.02,8),'#5fa3ae',-.35,.455,-1.1,0,Math.PI/8);
  for(const x of [-1.95,1.7]){o.ao(x,-1.6,1,.8);o.s(.75,.34,.5,'#eef3f3',x,0,-1.6);o.l(s,[[0,0],[.16,.02],[.27,.13],[.3,.22],[.24,.22],[0,.12]],'#f8fafa',x,.34,-1.6);o.a(g,new THREE.CircleGeometry(.23,22),'#58cfe4',x,.51,-1.6,-Math.PI/2);o.s(.8,.75,.07,'#cfdde0',x,.34,-1.86);o.a(m,new THREE.TorusGeometry(.06,.018,8,14,Math.PI),GO,x,.98,-1.76,0,Math.PI/2);o.c(m,.03,.03,.05,GO,x,.96,-1.8)}
  for(const [x,z] of [[-1,-1.78],[.8,-1.78]]){o.c(s,.1,.12,.08,'#e4ecee',x,0,z);o.c(s,.075,.085,1.3,'#f6f9f9',x,.08,z);o.c(s,.13,.08,.12,'#e4ecee',x,1.38,z)}
  o.l(m,[[0,0],[.08,.0],[.13,.06],[.12,.06],[0,.02]],'#c8733a',.15,.46,-.75);for(let i=0;i<3;i++)o.f(.36,.07,.24,['#f2ede0','#c94f55','#f2ede0'][i],-.75,.46+i*.07,-1.4,.3);o.w(.95,.06,.3,'#a87442',-1.85,.3,-.35);for(const q of [-.38,.38])o.w(.06,.3,.26,'#8a5a30',-1.85+q,0,-.35);o.f(.3,.08,.22,'#c94f55',-1.7,.36,-.35);
  // 4 avlu
  o=O(4);{const x=1.42,z=-1.05;o.ao(x,z,2.1,1.9);o.l(s,[[0,.02],[.72,.02],[.76,.06],[.72,.12],[.74,.32],[.8,.38],[.78,.42],[.66,.42],[.64,.3],[0,.3]],'#d5dcda',x,0,z,32);o.a(g,new THREE.CircleGeometry(.65,30),'#3fb2cc',x,.36,z,-Math.PI/2);
    o.l(s,[[.16,.28],[.1,.4],[.07,.62],[.12,.8],[.4,.94],[.44,1],[.4,1.01],[.1,.95],[0,.95]],'#e6ebe9',x,0,z,28);o.a(g,new THREE.CircleGeometry(.36,24),'#7fdcf0',x,.985,z,-Math.PI/2);o.l(s,[[.07,.95],[.05,1.1],[.1,1.2],[.03,1.28],[0,1.3]],'#e6ebe9',x,0,z,16)}
  {const x=-1.65,z=-1.5;o.ao(x,z,1.2,1);o.l(s,[[0,0],[.2,0],[.27,.32],[.3,.34],[.3,.4],[0,.38]],'#a8583a',x,0,z);o.c(w,.05,.06,.3,'#4a2f1e',x,.35,z,10);for(let k=0;k<5;k++)for(let i=0;i<13;i++){const a=i/13*6.283+k*.4,R=.42-k*.082;o.a(f,new THREE.ConeGeometry(.085,.34,6),mix('#1c5236','#e4eef8',.12+k*.05+(i%3)*.05),x+Math.cos(a)*R*.62,.6+k*.24,z+Math.sin(a)*R*.62,Math.sin(a)*1.9,0,-Math.cos(a)*1.9)}o.a(f,new THREE.ConeGeometry(.1,.4,8),'#2a6a48',x,1.86,z);o.a(g,new THREE.OctahedronGeometry(.085),'#ffe08a',x,2.1,z);
    for(let i=0;i<30;i++){const a=i*2.4,h=i/30,R=.42*(1-h)+.05;g.ball(.026,['#ffcf5a','#ff5a4a','#6fe0ff','#b7ff8a'][i%4],RC(4).x+x+Math.cos(a)*R,.65+h*1.25,RC(4).z+z+Math.sin(a)*R)}for(let i=0;i<9;i++){const a=i*2.1,h=i/9,R=.4*(1-h)+.04;m.ball(.045,['#c4213f',GO,'#c4213f'][i%3],RC(4).x+x+Math.cos(a)*R,.62+h*1.1,RC(4).z+z+Math.sin(a)*R)}
    for(const [a,b,c,e] of [[-2.15,-1.65,'#c4213f',.26],[-1.12,-1.7,'#2f6fa8',.22]]){o.f(e,e*.8,e,c,a,0,b,.3);o.f(e+.01,e*.8+.01,.04,'#ffe2a0',a,0,b,.3);o.a(f,new THREE.TorusGeometry(.04,.014,6,12),'#ffe2a0',a,e*.8+.03,b)}}
  // 5 mutfak
  o=O(5);{const x=-1.52,z=-1.52;o.ao(x,z,2.2,1.2);o.s(1.65,.72,.66,'#9c4a30',x,0,z);for(let i=0;i<4;i++)for(let j=0;j<8;j++)o.s(.19,.15,.02,j%2^i%2?'#b05a3c':'#8d402a',x-.71+j*.203,.04+i*.17,z+.335);o.s(1.72,.07,.74,'#3d373b',x,.72,z);
    o.m(.52,.36,.03,'#2a2427',x-.42,.2,z+.35);o.g(.4,.2,.02,'#ff7a2a',x-.42,.27,z+.362);for(const q of [-.15,0,.15])o.m(.02,.22,.02,'#1a1618',x-.42+q,.26,z+.375);
    o.l(m,[[0,0],[.19,0],[.23,.05],[.23,.24],[.25,.25],[.22,.25],[.21,.06],[0,.04]],'#c8693a',x-.42,.8,z);o.a(m,new THREE.TorusGeometry(.05,.015,6,12),'#8c4a24',x-.67,.98,z,0,Math.PI/2);o.a(m,new THREE.TorusGeometry(.05,.015,6,12),'#8c4a24',x-.17,.98,z,0,Math.PI/2);o.l(m,[[0,0],[.15,0],[.17,.18],[.16,.19],[0,.17]],'#aab4b8',x+.2,.8,z-.05);o.l(m,[[0,0],[.12,.02],[.13,.12],[.05,.2],[.03,.22],[0,.22]],'#c8733a',x+.6,.8,z+.05);
    o.m(1.7,.03,.03,'#4a4448',x,1.48,-1.83);for(let i=0;i<5;i++){o.a(m,new THREE.CylinderGeometry(.13-.012*i,.12-.012*i,.05,20),'#c8693a',x-.68+i*.34,1.12,-1.8,Math.PI/2);o.m(.025,.24,.012,'#8c4a24',x-.68+i*.34,1.24,-1.8)}}
  {const x=1.5,z=-1.2;o.ao(x,z,1.9,1.4);o.w(1.4,.06,.8,'#a56a38',x,.66,z);for(const q of [[-.6,-.3],[.6,-.3],[-.6,.3],[.6,.3]])o.l(w,[[.03,0],[.045,.1],[.03,.2],[.05,.5],[.05,.66]],'#7b4a22',x+q[0],0,z+q[1],10);o.f(.5,.012,.82,'#f0ead8',x,.72,z);
    o.l(m,[[0,0],[.13,0],[.13,.03],[.05,.08],[.06,.14],[.17,.26],[.19,.42],[.12,.55],[.09,.57],[0,.57]],'#e3a83a',x-.1,.73,z-.1,26);o.l(f,[[0,0],[.06,.01],[.085,.07],[.05,.13],[0,.14]],'#f6f1e4',x-.1,1.31,z-.1);o.c(m,.012,.012,.1,'#a87418',x-.1,.92,z+.1,8);for(let i=0;i<3;i++){o.l(f,[[0,0],[.07,.0],[.08,.012],[0,.014]],'#f8f4ea',x+.28+i*.02,.73,z-.22+i*.22);o.l(m,[[0,.012],[.025,.012],[.022,.05],[.032,.09],[0,.09]],'#c4502a',x+.28+i*.02,.73,z-.22+i*.22,14)}
    o.l(f,[[0,0],[.13,.01],[.19,.07],[.17,.07],[0,.03]],'#f0ead8',x-.5,.73,z+.18);for(const [a,b,c] of [[-.05,0,'#d23b2f'],[.06,.04,'#f0a030'],[0,-.06,'#8fb03a']])o.o(f,.06,c,x-.5+a,.83,z+.18+b)}
  // 6 mahzen
  o=O(6);const brl=(x,z,k=1)=>{o.ao(x,z,1.05*k,1.05*k);o.l(w,[[0,0],[.33,0],[.4,.18],[.425,.42],[.4,.66],[.33,.84],[.3,.84],[.3,.8],[0,.8]].map(p=>[p[0]*k,p[1]*k]),'#96602f',x,0,z,20);for(const [h,R] of [[.12,.385],[.27,.42],[.57,.42],[.72,.385]])o.a(m,new THREE.CylinderGeometry(R*k,R*k,.055*k,26,1,true),'#6d767c',x,h*k,z)};
  brl(-1.92,-1.45);brl(-1.05,-1.48);brl(-1.95,-.6,.8);
  {const x=1.55,z=-1.62;o.ao(x,z,2,.9);o.w(1.6,1.35,.06,'#3a2415',x,0,-1.86);for(const q of [-.78,0,.78])o.w(.05,1.35,.4,'#5a3a22',x+q,0,z-.03);for(let j=0;j<4;j++){o.w(1.6,.035,.4,'#5a3a22',x,.02+j*.33,z-.03);for(let i=0;i<8;i++){const c=['#2c6b45','#5a1a2c','#24455f','#6b5a1c'][(i*3+j)%4],a=x-.68+i*.194;if((i*7+j*3)%9){o.a(m,new THREE.CylinderGeometry(.055,.055,.26,12),c,a,.13+j*.33,z,Math.PI/2);o.a(m,new THREE.CylinderGeometry(.02,.045,.1,10),c,a,.13+j*.33,z+.17,Math.PI/2);o.a(m,new THREE.CylinderGeometry(.023,.023,.045,10),'#c4213f',a,.13+j*.33,z+.23,Math.PI/2)}}}}
  {const x=2.05,z=-.75;o.w(.52,.42,.46,'#8a6238',x,0,z);for(let i=0;i<3;i++)o.w(.54,.05,.48,'#6f4c2a',x,.04+i*.16,z);o.candle(x-.08,.42,z,.2);o.l(m,[[0,0],[.045,0],[.045,.14],[.018,.2],[.018,.27],[0,.27]],'#2c6b45',x+.13,.42,z)}
  // 7 rıhtım
  o=O(7);const rope=(x,z,R,n,c='#d9c08a')=>{o.ao(x,z,R*3,R*3);for(let i=0;i<n;i++)o.a(f,new THREE.TorusGeometry(R-i*.02,.055,8,30),i%2?c:'#c4a872',x+(i%2)*.015,.06+i*.095,z,Math.PI/2)};
  rope(-1.15,-1.45,.36,4);for(const [x,z] of [[-2.05,-.75],[2.05,-1.65]]){o.ao(x,z,.8,.8);o.l(m,[[0,0],[.23,0],[.23,.06],[.15,.1],[.13,.42],[.23,.5],[.24,.57],[.16,.62],[0,.63]],'#3d4449',x,0,z)}
  {const x=-1.95,z=-1.6;o.w(.6,.5,.5,'#94703f',x,0,z);for(const q of [.02,.18,.34])o.w(.62,.09,.52,'#7c5a30',x,q,z);o.w(.46,.36,.4,'#a07a48',x+.02,.5,z,.25);o.a(f,new THREE.TorusGeometry(.27,.075,12,28),'#f2ece0',x+.06,.42,z+.36,-.25);for(let i=0;i<4;i++){const a=i*1.571+.4;o.a(f,new THREE.TorusGeometry(.27,.08,10,8,.42),'#cf3a2e',x+.06,.42,z+.362,-.25,0,a)}}
  {const x=1.35,z=-1.7;o.a(m,new THREE.CylinderGeometry(.035,.035,1.15,10),'#59636a',x,.62,z,-.12);o.a(m,new THREE.TorusGeometry(.36,.045,8,22,Math.PI),'#59636a',x,.42,z+.03,-.12,0,Math.PI);o.a(m,new THREE.TorusGeometry(.085,.022,8,16),'#59636a',x,1.27,z-.07,-.12);o.a(w,new THREE.CylinderGeometry(.03,.03,.6,8),'#8a5a30',x,1.06,z-.05,0,0,Math.PI/2);for(const q of [-1,1])o.a(m,new THREE.ConeGeometry(.08,.16,4),'#59636a',x+q*.36,.45,z+.03,0,0,q*.5)}
  o.m(.2,.03,.2,'#23282c',-1.93,.87,-1.6);o.g(.13,.2,.13,'#ffc766',-1.93,.9,-1.6);for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]])o.m(.02,.22,.02,'#23282c',-1.93+a*.08,.9,-1.6+b*.08);o.a(m,new THREE.ConeGeometry(.16,.12,4),'#23282c',-1.93,1.17,-1.6,0,Math.PI/4);
  // 8 kayıkhane
  o=O(8);{const x=.35,z=-1.08;o.ao(x,z,4.2,1.7);const N=26,P=[],I=[],sec=9;for(let i=0;i<=N;i++){const t=i/N*2-1,B=.5*Math.pow(1-Math.pow(Math.abs(t),2.4),.7)+.012,D=.42*(1-.25*t*t),sh=.17*t*t;for(let k=0;k<=sec;k++){const a=k/sec*Math.PI;P.push(t*1.75,.72+sh-Math.sin(a)*D,-Math.cos(a)*B)}}
    for(let i=0;i<N;i++)for(let k=0;k<sec;k++){const a=i*(sec+1)+k,b=a+sec+1;I.push(a,b,a+1,b,b+1,a+1)}const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(P.length/3*2),2));G.setIndex(I);G.computeVertexNormals();o.a(w,G,'#b8362a',x,0,z);
    for(const q of [-1,1]){const C=new THREE.CatmullRomCurve3(Array.from({length:15},(_,i)=>{const t=i/7-1;return V(t*1.75,.73+.17*t*t,q*(.5*Math.pow(1-Math.pow(Math.abs(t),2.4),.7)+.012))}));o.a(w,new THREE.TubeGeometry(C,36,.032,8),'#f6ead2',x,0,z)}
    for(const q of [-.85,-.05,.75])o.w(.2,.04,.88-Math.abs(q)*.12,'#a56a38',x+q,.6,z);for(const q of [-1,1]){o.w(.1,.34,.95,'#5a3a22',x+q*.95,0,z);o.w(.12,.12,1.15,'#4a2f1c',x+q*.95,0,z)}o.a(w,new THREE.CylinderGeometry(.022,.022,2.3,8),'#d9b27a',x+.05,.86,z+.12,0,.12,1.5);o.a(w,new THREE.SphereGeometry(.1,12,8),'#d9b27a',x+1.24,.93,z-.02,0,0,0,2,.22,.8)}
  {const x=-2.05,z=-1.6;o.c(f,.2,.2,.42,'#e0862a',x,.08,z);o.a(f,new THREE.SphereGeometry(.2,16,10),'#e0862a',x,.5,z);o.c(f,.205,.205,.1,'#f6efe0',x,.24,z);o.m(.5,.2,.28,'#35506b',2.1,0,.0-.35);}
  const out=[[w,'wood',{roughness:.62}],[f,'cloth',{roughness:.92}],[s,'stone',{roughness:.42}],[m,'metal',{roughness:.34,metalness:.72}],[g,'glow']].map(([b,k,p])=>{const x=b.mesh(mat(k,p),k!='glow');x.name=k;return x});out.AO=AO;return out}

function shell(){ // açılışta görünen tam cephe ve karlı çatı, oyun başlayınca yükselip kaybolur
  const b=new Batch(),g=new Batch(),RED='#a5382a',D='#8a2c20',WH='#f5ead2',SN='#eef4fb',w=19.9,d=16.9,h=6.4;
  b.box(w,h,d,RED,0,.02,0);for(const y of [3.1,h-.15])b.box(w+.35,.2,d+.35,WH,0,y,0);
  for(const s of [-1,1])for(const t of [-1,1])b.box(.35,h,.35,WH,s*w/2,0,t*d/2);
  const win=(x,y,z,ry,on)=>{const c=Math.cos(ry),s=Math.sin(ry),o=k=>[x+s*k,z+c*k];b.box(1.05,1.75,.14,WH,...[o(.05)].flatMap(p=>[p[0],y,p[1]]),ry);(on?g:b).box(.78,1.45,.1,on?'#ffb24a':'#22364c',o(.1)[0],y+.14,o(.1)[1],ry);b.box(.06,1.45,.06,WH,o(.17)[0],y+.14,o(.17)[1],ry);b.box(.8,.06,.06,WH,o(.17)[0],y+.9,o(.17)[1],ry);b.box(1.2,.1,.3,SN,o(.15)[0],y-.06,o(.15)[1],ry)};
  for(let i=0;i<9;i++)for(const y of [.8,3.9]){const x=-8.4+i*2.1;if(!(i==4&&y<1)&&!(y>3&&i>2&&i<6))win(x,y,d/2,0,(i*7+(y|0))%5!=0);win(x,y,-d/2,Math.PI,i%3!=0)}
  for(let i=0;i<7;i++)for(const y of [.8,3.9]){const z=-6.6+i*2.2;win(w/2,y,z,Math.PI/2,(i+(y|0))%4!=0);win(-w/2,y,z,-Math.PI/2,(i+(y|0))%3!=0)}
  b.box(6.6,3.3,1.6,D,0,3.1,d/2+.8);b.box(6.9,.18,1.9,WH,0,3,d/2+.8);b.box(6.9,.18,1.9,WH,0,6.4,d/2+.8);b.box(7,.22,2,SN,0,6.55,d/2+.8);for(const x of [-2.1,0,2.1])win(x,3.95,d/2+1.6,0,true);for(const x of [-2.8,2.8])b.box(.2,1.4,1,WH,x,1.7,d/2+.5);
  b.box(1.7,2.5,.2,WH,0,0,d/2+.02);b.box(1.35,2.2,.2,'#4a2318',0,0,d/2+.08);g.ball(.17,'#ffc766',-1.3,2.3,d/2+.35);g.ball(.17,'#ffc766',1.3,2.3,d/2+.35);
  const roof=new THREE.ConeGeometry(1,1,4,1);roof.rotateY(Math.PI/4);b.add(roof,SN,0,h+1.85,0,0,0,0,(w+1.6)/1.414,3.4,(d+1.6)/1.414);b.box(w+1.5,.3,d+1.5,'#d3deea',0,h,0);
  for(const [x,z] of [[-5,-2],[5,1]]){b.box(.9,2.6,.9,'#8d5a48',x,h+.8,z);b.box(1.1,.22,1.1,SN,x,h+3.4,z)}
  for(let i=0;i<=40;i++)g.ball(.075,['#ffcf5a','#ff5a4a','#6fe0ff','#ffcf5a'][i%4],-w/2+i*w/40,h-.25-Math.abs(Math.sin(i*Math.PI/8))*.35,d/2+.35);
  const o=new THREE.Group();o.add(b.mesh(lit()),g.mesh(glow(),false));return o}

function world(){
  const b=new Batch(),g=new Batch(),tree=(x,z,s)=>{b.cyl(.13*s,.18*s,.7*s,'#3d2c22',x,-.4,z,6);for(let i=0;i<4;i++)b.add(new THREE.ConeGeometry((1.15-i*.25)*s,1.2*s,8),mix('#17402f','#dfeaf5',.25+i*.18),x,(.7+i*.68)*s-.2,z,0,i)};
  b.add(new THREE.CylinderGeometry(1,1.03,1.6,48),'#c9d7ea',0,-1.25,-31,0,0,0,46,1,27);
  for(const [x,z,s] of [[-12,-8,1.1],[-14,-4,.9],[12.8,-7,1.2],[14.8,-9,.9],[-13,-11.5,1.4],[-7,-12,1.2],[-2,-13,1.5],[4,-12,1.1],[9,-13,1.4],[17,-13,1.5],[-18,-12,1.6],[-21,-16,1.8],[22,-17,1.7],[0,-18,1.9],[-10,-18,1.7],[11,-19,1.8]])tree(x,z,s);
  for(const [x,z,r,h] of [[-26,-46,22,13],[2,-54,27,17],[28,-50,17,10],[-58,-62,28,14],[-8,-66,40,21]])b.add(new THREE.SphereGeometry(1,20,12),mix('#5a6f92','#c5d4ea',rnd(.1,.35)),x,-3,z,0,rnd(0,3),0,r,h,r*.7);
  for(let i=0;i<150;i++){const x=rnd(-44,38),z=rnd(-36,-28),t=Math.random();g.box(rnd(.1,.24),rnd(.12,.28),.1,t<.8?'#ffb95e':'#bfe2ff',x,rnd(-.2,5)*(1-Math.abs(x)/60),z)}
  // uzakta asma köprü
  const A=V(34,-1,-30),B=V(130,-1,-92),dir=B.clone().sub(A),P=t=>A.clone().addScaledVector(dir,t),yaw=-Math.atan2(dir.z,dir.x);
  b.add(new THREE.BoxGeometry(dir.length(),.5,1.6),'#31415c',P(.5).x,6,P(.5).z,0,yaw);
  for(const t of [.18,.82]){const p=P(t);for(const s of [-.8,.8])b.box(.7,20,.7,'#3c4f70',p.x+s*Math.sin(yaw),-1,p.z+s*Math.cos(yaw),yaw);g.ball(.3,'#ff4a3a',p.x,19.6,p.z)}
  for(let i=0;i<=90;i++){const t=i/90,p=P(t),u=(t-.5)/.32,y=Math.abs(u)<=1?7+11.500*u*u:18.500-(Math.abs(t-.5)-.32)/.18*11;g.ball(.17,'#a9c8ff',p.x,y,p.z);if(i%3==0)g.ball(.15,'#ffc46b',p.x,6.8,p.z)}
  const o=new THREE.Group(),m=b.mesh(lit());m.castShadow=false;o.add(m,g.mesh(new THREE.MeshBasicMaterial({vertexColors:true,fog:false}),false));return o}

function sea(){return new THREE.Mesh(new THREE.PlaneGeometry(420,420).rotateX(-Math.PI/2),new THREE.ShaderMaterial({uniforms:{t:{value:0},cam:{value:V(0,0,0)}},
  vertexShader:'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`uniform float t;varying vec3 p;
  float h(vec2 q){return sin(q.x*.9+t*.7)*.5+sin(q.y*1.3-t*.9+q.x*.4)*.4+sin((q.x+q.y)*2.3+t*1.3)*.22+sin(q.x*4.1-q.y*3.3+t*1.9)*.12+sin(q.y*7.-q.x*2.+t*2.4)*.07;}
  void main(){vec3 v=cameraPosition-p;float d=length(v);v/=d;vec2 q=p.xz;float e=.12,f=1./(1.+d*.02);
  vec3 n=normalize(vec3((h(q)-h(q+vec2(e,0.)))/e*.13*f,1.,(h(q)-h(q+vec2(0.,e)))/e*.13*f));
  float fr=pow(1.-max(dot(n,v),0.),4.);vec3 c=mix(vec3(.012,.045,.085),vec3(.10,.17,.30),fr);
  vec3 m=normalize(vec3(-.45,.5,-.6));c+=vec3(.75,.85,1.)*pow(max(dot(reflect(-m,n),v),0.),320.)*.7;
  float a=max(p.z-9.,0.),w=exp(-a*.13)*smoothstep(13.,5.,abs(p.x))*step(8.,p.z);c+=vec3(1.,.5,.14)*w*(.12+.75*smoothstep(.25,.95,h(q*vec2(1.6,.8))*.5+.5));
  c=mix(c,vec3(.075,.12,.22),smoothstep(50.,190.,d));gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`}))}

function hotLabel(t){ // gidilebilen oda: yeşil çerçeveli, parlayan isim
  const c=document.createElement('canvas');c.width=640;c.height=160;const x=c.getContext('2d');x.font='62px "Yeseva One",Georgia,serif';const w=Math.min(590,x.measureText(t).width+78);
  x.shadowColor='#35ffb0';x.shadowBlur=30;x.lineWidth=9;x.strokeStyle='#5dffbe';x.fillStyle='rgba(4,44,34,.92)';x.beginPath();x.roundRect(320-w/2,28,w,104,52);x.fill();x.stroke();x.stroke();x.shadowBlur=0;x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';x.fillText(t,320,84);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false,transparent:true,opacity:0,fog:false,toneMapped:false}));s.material.map.colorSpace=THREE.SRGBColorSpace;s.renderOrder=6;return s}
function label(t){const c=document.createElement('canvas');c.width=512;c.height=96;const x=c.getContext('2d');x.font='56px "Yeseva One",Georgia,serif';x.textAlign='center';x.textBaseline='middle';x.shadowColor='#000';x.shadowBlur=14;x.fillStyle='#ffeec4';x.fillText(t,256,50);x.fillText(t,256,50);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false,transparent:true,opacity:0,fog:false}));s.material.map.colorSpace=THREE.SRGBColorSpace;s.scale.set(4.6,.86,1);s.renderOrder=5;return s}
function softTex(a,b){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,a,64,64,64);g.addColorStop(0,b);g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)}
function dieMesh(){const PIP={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
  const m=[3,4,5,2,1,6].map(v=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#c9b48c';x.fillRect(0,0,128,128);x.fillStyle='#efe3c8';x.beginPath();x.roundRect(4,4,120,120,24);x.fill();x.fillStyle=v==1?'#b3272d':'#2a1c24';for(const k of PIP[v]){x.beginPath();x.arc(32+k%3*32,32+(k/3|0)*32,v==1?17:12,0,7);x.fill()}
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshLambertMaterial({map:t,emissive:'#fff',emissiveMap:t,emissiveIntensity:.42,fog:false})});
  const d=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),m);d.visible=false;return d}
const FACE={1:[0,0],6:[0,Math.PI],5:[Math.PI/2,0],2:[-Math.PI/2,0],3:[0,-Math.PI/2],4:[0,Math.PI/2]};

export function createScene(canvas,opt={}){
  const rd=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  rd.toneMapping=THREE.ACESFilmicToneMapping;rd.toneMappingExposure=1.15;rd.shadowMap.enabled=true;rd.shadowMap.type=THREE.PCFSoftShadowMap;
  const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(40,1.7,.1,500);sc.add(cam);sc.fog=new THREE.FogExp2('#1c2c4a',.0075);
  sc.add(new THREE.Mesh(new THREE.SphereGeometry(300,24,16),new THREE.ShaderMaterial({side:1,depthWrite:false,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 p;void main(){float y=max(p.y,0.);vec3 c=mix(vec3(.10,.15,.28),vec3(.012,.022,.06),pow(y,.55));c+=vec3(.16,.09,.05)*exp(-y*14.);c+=vec3(.2,.26,.4)*pow(max(dot(p,normalize(vec3(-.45,.5,-.6))),0.),24.)*.5;gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'})));
  const soft=softTex(2,'#fff');let ENV=null;const refl=(m,k)=>{if('envMap' in m&&m.roughness!=null){m.envMap=ENV;m.envMapIntensity=k}};
  {const p=new THREE.PMREMGenerator(rd);ENV=p.fromScene(new RoomEnvironment(),.04).texture;p.dispose()}
  {const n=700,a=new Float32Array(n*3);for(let i=0;i<n;i++){const u=rnd(0,7),y=rnd(.08,1),r=Math.sqrt(1-y*y);a.set([Math.cos(u)*r*280,y*280,Math.sin(u)*r*280],i*3)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(a,3));sc.add(new THREE.Points(g,new THREE.PointsMaterial({size:1.7,map:soft,transparent:true,depthWrite:false,color:'#cfe0ff',fog:false})))}
  const moon=new THREE.Mesh(new THREE.CircleGeometry(9,40),new THREE.MeshBasicMaterial({color:'#f4f1dc',fog:false}));moon.position.set(-112,96,-190);moon.lookAt(0,0,0);sc.add(moon);
  const hemi=new THREE.HemisphereLight('#7f9fe0','#5a3d38',.95),dl=new THREE.DirectionalLight('#a9c4ff',1.35);dl.position.set(-14,24,10);dl.castShadow=true;dl.shadow.mapSize.set(2048,2048);Object.assign(dl.shadow.camera,{left:-16,right:16,top:14,bottom:-14,near:4,far:60});dl.shadow.bias=-.0008;dl.shadow.normalBias=.03;sc.add(hemi,dl);
  const wat=sea();wat.position.y=-1;const hs=house();hs.forEach(m=>refl(m.material,{metal:.75,stone:.22,wood:.14,cloth:.08}[m.name]||0));sc.add(wat,world(),...hs);
  {const t=softTex(4,'rgba(255,255,255,1)'),a=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#000',map:t,transparent:true,opacity:.62,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),hs.AO.length),M=new THREE.Matrix4();hs.AO.forEach(([x,z,w,d],i)=>a.setMatrixAt(i,M.compose(V(x,.128+i*.00012,z),new THREE.Quaternion(),V(w,1,d))));sc.add(a)}const roof=shell();sc.add(roof);
  const lamps=[...Array(9)].map((_,r)=>{const c=RC(r),l=new THREE.PointLight(r==3?'#ffe0b8':'#ffb060',0,8.5,1.5);l.position.set(c.x,3.3,c.z+.1);sc.add(l);return l});
  const names=R.map((t,r)=>{const s=label(t),c=RC(r);s.position.set(c.x,1.5,c.z-2.1);sc.add(s);return s});
  const hot=R.map((t,r)=>{const s=hotLabel(t),c=RC(r);s.position.set(c.x,1.5,c.z-1.9);sc.add(s);return s});
  const hi=R.map((_,r)=>{const c=RC(r),m=new THREE.Mesh(new THREE.PlaneGeometry(4.9,3.9).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#7dffd2',transparent:true,opacity:0,blending:2,depthWrite:false}));m.position.set(c.x,.17,c.z);m.userData.r=r;const b=new Batch();for(const q of [-1,1]){b.box(5.02,.08,.15,'#4dffb4',0,0,q*1.93);b.box(.15,.08,4,'#4dffb4',q*2.43,0,0)}m.userData.e=new THREE.Mesh(mergeGeometries(b.g),new THREE.MeshBasicMaterial({color:'#4dffb4',transparent:true,opacity:0,depthWrite:false,fog:false,toneMapped:false}));m.add(m.userData.e);sc.add(m);return m});
  const ring=new THREE.Mesh(new THREE.RingGeometry(.5,.64,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#ffe08a',transparent:true,depthWrite:false}));ring.visible=false;sc.add(ring);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(.35,1.1,7,28,1,true).translate(0,3.5,0),new THREE.MeshBasicMaterial({color:'#ffdf9a',transparent:true,opacity:.08,blending:2,side:2,depthWrite:false,map:(()=>{const c=document.createElement('canvas');c.width=4;c.height=128;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,128);g.addColorStop(0,'#000');g.addColorStop(1,'#fff');x.fillStyle=g;x.fillRect(0,0,4,128);return new THREE.CanvasTexture(c)})()}));beam.visible=false;sc.add(beam);
  const kl=new THREE.SpotLight('#ffd9a0',0,16,.62,.75,1.1);kl.castShadow=true;kl.shadow.mapSize.set(1024,1024);kl.shadow.bias=-.0006;kl.shadow.normalBias=.03;kl.shadow.camera.near=2;kl.shadow.camera.far=14;sc.add(kl,kl.target);
  const spot=new THREE.PointLight('#fff0d0',0,7,1.4);sc.add(spot);
  // kar
  const SNOW=1700,sp=new Float32Array(SNOW*3),sv=[...Array(SNOW)].map(()=>[rnd(.7,1.7),rnd(0,7)]);for(let i=0;i<SNOW;i++)sp.set([rnd(-32,32),rnd(-1,26),rnd(-26,32)],i*3);
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));const snow=new THREE.Points(sg,new THREE.PointsMaterial({size:.2,map:soft,transparent:true,opacity:.75,depthWrite:false,color:'#eaf2ff'}));snow.frustumCulled=false;sc.add(snow);
  const PS=(n,size,col,op,add=true)=>{const a=new Float32Array(n*3).fill(-99),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(a,3));const p=new THREE.Points(g,new THREE.PointsMaterial({size,map:soft,transparent:true,opacity:op,depthWrite:false,color:col,blending:add?2:1,fog:false}));p.frustumCulled=false;sc.add(p);return p};
  const steam=PS(46,.75,'#dff3f7',.1,false),jets=PS(90,.07,'#bff3ff',.8),dust=PS(120,.05,'#ffdca0',.5);const HB=RC(3),FT=RC(4);
  const FN=8,FM=110,fire=[...Array(FN)].map((_,i)=>{const p=PS(FM,.62,['#ffd76a','#ff6a5a','#7fe6ff','#b9ff8a','#ff9dda','#fff1c4','#ffb04a','#a7b6ff'][i],0);p.userData={t:-i*.42-.2,v:[...Array(FM)].map(()=>{const y=rnd(-1,1),a=rnd(0,7),q=Math.sqrt(1-y*y)*rnd(.75,1);return[Math.cos(a)*q,y,Math.sin(a)*q]}),c:V(0,0,0)};return p});
  // zarlar kameranın önünde yuvarlanır
  const dice=[dieMesh(),dieMesh()],dlamp=new THREE.PointLight('#fff2d8',0,14,1.2);dlamp.position.set(-2,3,-3);cam.add(...dice,dlamp);

  let comp=null,bloom=null,q=opt.low?1:3,W=1,H=1;
  const build=()=>{const ratio=[1,1.25,1.5,2][q];rd.setPixelRatio(Math.min(devicePixelRatio||1,ratio));rd.setSize(W,H,false);
    if(q>0){const t=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:q>1?4:0});comp=new EffectComposer(rd,t);comp.setPixelRatio(rd.getPixelRatio());comp.setSize(W,H);comp.addPass(new RenderPass(sc,cam));bloom=new UnrealBloomPass(new THREE.Vector2(W/2,H/2),.42,.65,.9);comp.addPass(bloom);comp.addPass(new OutputPass())}else comp=null;
    dl.castShadow=q>0;kl.castShadow=q>1};
  const size=()=>{const r=canvas.parentElement.getBoundingClientRect();W=Math.max(2,r.width|0);H=Math.max(2,r.height|0);cam.aspect=W/H;cam.updateProjectionMatrix();build()};
  const ro=new ResizeObserver(size);ro.observe(canvas.parentElement);size();

  let G=null,gid='',P=[],key='',kt=0,clock=0,roofT=0,roofGoal=0,dv=null;
  const SZ=.82,home=(i,a,act)=>{if(act&&a.node<9){const c=RC(a.node);return V(c.x,.1,c.z+(['intro','roll'].includes(G?.sub)?1.55:1.12))}return spotOf(i,a.node)};
  const spotOf=(i,node)=>{if(node<9)return slot(node,i);const [x,z]=xy(node);return V(X(x)+(i%2?.14:-.14)*(i>1),.1,Z(z)+(i%3-1)*.1)};
  const eye=V(20,8,34),look=V(0,3,0),gp=V(0,0,0),gl=V(0,0,0);
  function sync(g){G=g;
    if(gid!=g.gid+g.phase){gid=g.gid+g.phase;if(g.phase!='end'){P.forEach(p=>sc.remove(p.o));P=[]}
      if(g.phase=='play')P=g.players.map((p,i)=>{const o=figure(p.s);o.userData.mats.forEach(m=>refl(m,m.clearcoat?.6:.14));o.scale.setScalar(SZ);o.position.copy(spotOf(i,p.at));sc.add(o);return{o,node:p.at,path:[],w:0,st:0,v:1.7,pop:1}})}
    roofGoal=g.phase=='lobby'?0:1;if(g.phase!='lobby'&&g.sub!='open'&&(!key||g.show))roofT=1;
    const k=[g.phase,g.sub,g.round,g.gid].join();if(k!=key){key=k;kt=0;if(g.sub=='rolling')dv=g.dice}
    if(g.phase=='play')g.players.forEach((p,i)=>{const a=P[i];if(!a||a.node==p.at)return;
      if(i==g.turn&&g.sub=='walk'&&g.path){const cells=g.path.filter(n=>n>=9),n0=g.path[0],pt=n=>V(X(xy(n)[0]),.1,Z(xy(n)[1]));a.path=cells.map(pt);
        if(n0<9)a.path.unshift(hub(n0),doorIn(n0,...xy(cells[0])));if(p.at<9){a.path.push(doorIn(p.at,...xy(cells.at(-1))),hub(p.at),home(i,{node:p.at},true))}
        let L=0,q=a.o.position;for(const b of a.path){L+=q.distanceTo(b);q=b}a.v=L/((g.path.length-1)*STEP/1000+1)}
      else{const d=DOORS.filter(d=>d[0]==p.at),e=d[i%d.length];a.o.position.set(X(e[1]),.1,Z(e[2]));a.path=[doorIn(p.at,e[1],e[2]),hub(p.at)];a.v=1.9;a.pop=0} // soruya çağrılan kişi kapıdan girer
      a.node=p.at});
    P.forEach((a,i)=>{for(const m of a.o.userData.mats)if(m.userData.c0??=m.color.clone())m.color.copy(m.userData.c0).multiplyScalar(g.players[i].out?.22:1)})}
  function shot(){const f=Math.max(1,1.42/cam.aspect),s=G?.sub,t=clock,me=P[G?.turn]?.o.position;let k=1.5;
    const orbit=(c,r,h,sp=.12,y=.5)=>{const a=Math.sin(kt*sp-.5)*.75,m=Math.sqrt(f);gp.set(c.x+Math.sin(a)*r*m,h*m,c.z+Math.cos(a)*r*m);gl.set(c.x,y,c.z)};
    const over=()=>{gp.set(Math.sin(t*.12)*1.6,19.5*f,14.500*f+1);gl.set(0,0,.9)};
    if(!G||G.phase=='lobby'){const a=Math.sin(t*.05)*.62+.12,r=33*Math.max(1,1.35/cam.aspect);gp.set(Math.sin(a)*r,6.5+Math.sin(t*.09)*2,Math.cos(a)*r);gl.set(0,3.4,0);return .9}
    if(G.phase=='end'){if(G.win>=0&&kt>4.5){const a=Math.sin(t*.07)*.35;gp.set(Math.sin(a)*26*f,8.5,Math.cos(a)*26*f);gl.set(0,6.5,-2);return .55}orbit(RC(G.sol[2]),7,4,.1);return .8}
    if(s=='open'){if(kt<2.6){gp.set(6,15*f,27*f);gl.set(0,2,0);return .8}over();return 1}
    if(s=='intro'||s=='roll'){if(me){gp.set(me.x+1+Math.sin(kt*.25)*.5,2.15,me.z+3.5*Math.sqrt(f));gl.set(me.x+.1,.95,me.z);return 1.7}}
    if(s=='walk'&&me){gp.set(me.x*.8,8*f,me.z+7.5*f);gl.set(me.x,.3,me.z);return 1.7}
    if(s=='zarf'&&zt()>3.2||s=='verdict'&&kt<1.6){if(me){const q=s=='zarf'?zt()-3.2:7;gp.set(me.x+.42-q*.05,1.56-q*.01,me.z+(1.95-q*.045)*Math.sqrt(f));gl.set(me.x,1.24,me.z+.2);return 2}}
    if(s=='accuse'||s=='zarf'||s=='verdict'){if(me){gp.set(me.x-.7+kt*.07,1.95,me.z+2.9*Math.sqrt(f));gl.set(me.x,.62,me.z);return 1.3}}
    if(['ask','scene','refute','after'].includes(s)&&me){orbit(RC(G.players[G.turn].at),5.6,4.3,.13,.65);return 1.3}
    over();return 1.35}
  // suçlayanın eli: zarftan çıkan kartlar, arkaları bize dönük
  let hold=0,gz=0,gy=0,spotH=0;const me0=()=>P[G?.turn]?.o;
  const zt=()=>G?.sub!='zarf'?0:G.dl&&G.span?(1-(G.dl-Date.now())/G.span)*10.5:kt;
  const HG=new THREE.Group();{const c=document.createElement('canvas');c.width=210;c.height=288;const x=c.getContext('2d');x.fillStyle='#fbf1da';x.beginPath();x.roundRect(0,0,210,288,20);x.fill();x.beginPath();x.roundRect(11,11,188,266,12);x.clip();x.fillStyle='#952c28';x.fillRect(0,0,210,288);x.strokeStyle='#7a1f20';x.lineWidth=13;for(let i=-300;i<300;i+=38){x.beginPath();x.moveTo(i,288);x.lineTo(i+288,0);x.stroke()}
    x.fillStyle='#7a1f20';x.beginPath();x.arc(105,144,42,0,7);x.fill();x.strokeStyle='#f3c65a';x.lineWidth=5;x.stroke();x.fillStyle='#f3c65a';x.beginPath();x.arc(105,144,21,0,7);x.fill();
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;const m=new THREE.MeshStandardMaterial({map:t,emissive:'#fff',emissiveMap:t,emissiveIntensity:.12,roughness:.75,alphaTest:.5,side:THREE.DoubleSide});
    for(let i=0;i<3;i++){const k=new THREE.Mesh(new THREE.PlaneGeometry(.2,.274),m);k.position.set((i-1)*.125,0,i*.006);k.rotation.set(.28,0,-(i-1)*.2);k.castShadow=true;HG.add(k)}HG.visible=false;sc.add(HG)}
  const COLK=new THREE.Color(),FZ=V(0,0,1),DV=V(0,0,0),QT=new THREE.Quaternion(),Q=new THREE.Quaternion(),Q2=new THREE.Quaternion(),ax=[V(1,.7,.3).normalize(),V(-.5,1,.6).normalize()];
  function frame(dt,paint=true){clock+=dt;kt+=dt/Math.max(SP.v,.35);const sp=1/SP.v,s=G?.sub,play=G?.phase=='play';
    wat.material.uniforms.t.value=clock;
    for(let i=0;i<SNOW;i++){sp_(i,dt)}sg.attributes.position.needsUpdate=true;
    // çatı
    roofT+=(roofGoal-roofT>0?1:-1)*Math.min(Math.abs(roofGoal-roofT),dt/4.2);const e=ease(cl(roofT*1.15-.1));roof.position.y=e*34;roof.rotation.y=e*.25;roof.visible=roofT<.98;
    {const q=zt(),z=play&&s=='zarf',b=play&&s=='verdict'&&kt<.3,w=G?.phase=='end'&&G.win>=0&&kt<.8,k=LOOK.findLastIndex(t=>q>t),up=z&&q>LOOK[2]+1.15; // sırayla üç karta bakar, sonra başını kaldırır
      hold+=((z&&q>4.1||b||w?1:0)-hold)*Math.min(1,dt*(b||z?6:4));if(hold<.004)hold=0;
      gz+=((z&&!up&&k>=0?k-1:0)-gz)*Math.min(1,dt*6);gy+=((b?1.5:up||w?-.12:1)-gy)*Math.min(1,dt*5)}
    // ışıklar
    const act=play&&['ask','scene','refute','after'].includes(s)?G.players[G.turn].at:G?.phase=='end'?G.sol[2]:-1,sus=play&&(s=='accuse'||s=='zarf'),dark=play&&s=='verdict',won=G?.phase=='end'&&G.win>=0;
    const can=r=>{const p=G.players[G.turn];return r==p.at?p.pulled:G.opt.mode=='klasik'?steps(p.at,r)<=total():hops(p.at,r)<=total()},pickN=play&&s=='pick',here=play?G.players[G.turn]?.at??-1:-1;
    const lv=r=>roofT<.4?1:pickN?(r==9?.5:can(r)?1.2:.3):sus||dark?(r==here||here>8&&r==9?.8:.16):act>=0?(r==act?1.12:.38):play&&s=='walk'?(r==G.goal?1.2:r==9?.95:.5):1;
    for(let r=0;r<10;r++)DIM.value[r]+=(lv(r)-DIM.value[r])*Math.min(1,dt*3);
    lamps.forEach((l,r)=>{const g=roofT<.4?0:sus?2:dark?3:pickN?(can(r)?10:4):act<0?11:r==act?7.5:4.5;l.intensity+=(g*(1+Math.sin(clock*7+r*2)*.03+Math.sin(clock*13+r)*.02)-l.intensity)*Math.min(1,dt*2.5)});
    hemi.intensity+=((sus?.22:dark?.3:pickN?.6:act>=0?.5:.85)-hemi.intensity)*Math.min(1,dt*2);
    {const p=P[G?.turn]?.o.position,on=play&&(act>=0||sus||dark||s=='intro'||s=='roll')&&p,c=act>=0&&play?RC(act):p,k=on?(sus?(hold>.3||zt()>2.4?9:34):dark?(hold>.3?12:26):act>=0?19:12):won?24:0;kl.intensity+=(k-kl.intensity)*Math.min(1,dt*2.2);kl.color.lerp(COLK.set(dark?'#ff5a3c':sus?'#ffe9c4':'#ffd9a0'),Math.min(1,dt*3));const t=won?RC(G.sol[2]):c;if(t){kl.position.set(t.x-2.2,7.6,t.z+3.2);kl.target.position.set(t.x,.3,t.z+(act>=0?.1:0))}}
    names.forEach((n,r)=>{let on=play&&(s=='open'&&kt>4||s=='rolling'&&kt<.25||s=='pick'||s=='walk')?1:0;if(on&&pickN)on=can(r)?0:.2;n.material.opacity+=(on-n.material.opacity)*Math.min(1,dt*3);const f=Math.max(1,.9/cam.aspect);n.scale.set(4.6*f,.86*f,1);const H=hot[r],g=pickN&&can(r)||play&&s=='walk'&&r==G.goal?1:0,z=(1+.05*Math.sin(clock*4))*f*(.7+.3*H.material.opacity);H.material.opacity+=(g-H.material.opacity)*Math.min(1,dt*5);H.visible=H.material.opacity>.02;H.scale.set(5.6*z,1.4*z,1);if(g&&!pickN)n.material.opacity*=.8});
    hi.forEach((m,r)=>{const a=pickN&&can(r),w=play&&s=='walk'&&r==G.goal,pu=.5+.5*Math.sin(clock*3.5),k=Math.min(1,dt*4);m.material.opacity+=((a?.13+.09*pu:w?.12:0)-m.material.opacity)*k;const e=m.userData.e.material;e.opacity+=((a?.65+.35*pu:w?.6:0)-e.opacity)*k});
    // buhar, fıskiye, toz, havai fişek
    {const S=steam.geometry.attributes.position,J=jets.geometry.attributes.position,U=dust.geometry.attributes.position;
      for(let i=0;i<46;i++){const t=(clock*.13+i*.618)%1,a=i*2.4;S.setXYZ(i,HB.x-.35+Math.cos(a+t)*(.3+t*.8),.5+t*1.5,HB.z-1+Math.sin(a+t)*(.2+t*.5))}
      for(let i=0;i<90;i++){const t=(clock*.9+i*.37)%1,a=i*.7,q=i%3?1:.45;S.needsUpdate=true;J.setXYZ(i,FT.x+1.42+Math.cos(a)*t*.42*q,1.35+t*.75*q-t*t*1.35,FT.z-1.05+Math.sin(a)*t*.42*q)}
      for(let i=0;i<120;i++){const t=clock*.05+i;U.setXYZ(i,Math.sin(t*1.3+i*7)*9,.6+((i*.37+clock*.04)%1)*2.2,Math.cos(t+i*3)*7.5)}J.needsUpdate=U.needsUpdate=true;dust.visible=roofT>.9}
    fire.forEach((p,i)=>{const u=p.userData;if(!(won&&kt>1.2)){p.material.opacity=0;return}u.t+=dt*.55;if(u.t>=1){u.t=0;u.c.set(rnd(-15,15),rnd(12,19),rnd(-16,-4))}if(u.t<0||!u.c.y){p.material.opacity=0;return}
      const e=1-Math.pow(1-u.t,3),A=p.geometry.attributes.position,Rr=5.2;u.v.forEach((v,k)=>A.setXYZ(k,u.c.x+v[0]*Rr*e,u.c.y+v[1]*Rr*e-u.t*u.t*2.6,u.c.z+v[2]*Rr*e));A.needsUpdate=true;p.material.opacity=Math.pow(1-u.t,1.4)*(.75+.25*Math.sin(clock*40+i))});
    // piyonlar
    P.forEach((a,i)=>{const o=a.o,go=a.path.length>0,b=go?a.path[0]:home(i,a,play&&i==G.turn&&s!='walk');if(!go)P.forEach((e,j)=>{if(j==i||!(e.path.length||play&&j==G.turn))return;const x=b.x-e.o.position.x,z=b.z-e.o.position.z,D=Math.hypot(x,z);if(D<.62){const k=(.62-D)/(D||1);b.x+=(D<.01?.6:x*k);b.z+=z*k*.6}});const dx=b.x-o.position.x,dz=b.z-o.position.z,L=Math.hypot(dx,dz),v=(go?a.v:1.7)*sp*dt;
      const mv=L>.03;if(mv){const k=Math.min(1,v/L);o.position.x+=dx*k;o.position.z+=dz*k;const h=a.st;a.st+=Math.min(v,L)*4.3;if(go&&Math.floor(h/Math.PI)!=Math.floor(a.st/Math.PI))opt.onStep?.()}
      if(go&&L<=Math.max(v,.03))a.path.shift();
      const want=mv?Math.atan2(dx,dz):Math.sin(i*2.3)*.18;let e=(want-o.rotation.y)%(Math.PI*2);if(e>Math.PI)e-=Math.PI*2;if(e<-Math.PI)e+=Math.PI*2;o.rotation.y+=e*Math.min(1,dt*(mv?10:4));
      a.w+=((mv?1:0)-a.w)*Math.min(1,dt*9);a.pop=Math.min(1,a.pop+dt*2.5);o.scale.setScalar(SZ*(.02+.98*ease(a.pop)));const h=i==G?.turn&&(play||G.phase=='end')?hold:0;if(h>0){o.rotation.y*=1-Math.min(1,dt*6);o.userData.pose(clock,a.w,a.st,0,h,gz,gy)}else o.userData.pose(clock,a.w,a.st);
      o.visible=!(hold>.02&&i!=G?.turn&&P[G.turn]&&o.position.z>P[G.turn].o.position.z-.15&&Math.abs(o.position.x-P[G.turn].o.position.x)<1.2)});
    {const m=P[G?.turn]?.o,on=m&&hold>.9&&(play?s=='zarf'?zt()>5.12:kt<.2:G.win>=0&&kt<.8);HG.visible=!!on;if(on){HG.position.set(m.position.x,m.position.y+1.31*SZ,m.position.z+.57*SZ);HG.children.forEach((c,i)=>{const k=LOOK.findLastIndex(t=>zt()>t),u=s=='zarf'&&k==i&&zt()<LOOK[2]+1.1?1:0;c.position.y+=(.0-Math.abs(i-1)*.02+u*.06-c.position.y)*Math.min(1,dt*7)})}}
    if(play&&(s=='zarf'||s=='verdict')&&me0()){spotH=1}else spotH=0;const me=play&&P[G.turn]?.o;ring.visible=!!me;beam.visible=!!me&&['rolling','pick','walk'].includes(s);if(me){ring.position.set(me.position.x,.19,me.position.z);ring.scale.setScalar(1+Math.sin(clock*4)*.07);ring.material.color.set(dark?'#ff4a3a':'#ffe08a');beam.position.copy(ring.position);beam.material.color.copy(ring.material.color);if(spotH&&hold>.3)spot.position.set(me.position.x+.1,1.15,me.position.z+1.05);else spot.position.set(me.position.x+.7,2,me.position.z+1.7)}
    spot.intensity+=((me?(spotH&&(hold>.3||zt()>2.4)?(dark?1.4:1.3):dark?9:sus?9:s=='intro'||s=='roll'?6:3):0)-spot.intensity)*Math.min(1,dt*3);spot.color.set(dark?'#ff6a4a':'#fff0d0');
    // zarlar
    const dOn=play&&dv&&(s=='rolling'||s=='pick');dlamp.intensity+=((dOn?4.5:0)-dlamp.intensity)*Math.min(1,dt*6);
    dice.forEach((d,i)=>{const on=dOn&&i<dv.length;if(!on){d.scale.multiplyScalar(1-Math.min(1,dt*6));if(d.scale.x<.05)d.visible=false;return}
      const k=s=='pick'?1:cl((kt-i*.12)/2),u=1-Math.pow(1-k,3),n=dv.length,hw=Math.tan(.35)*7*cam.aspect,fx=(n>1?(i?.75:-.75):0),up=s=='pick'?cl(kt/.8):0;
      d.visible=true;d.scale.setScalar(1-.62*ease(up));d.position.set((hw+1)*(1-u)+fx*(1-.55*ease(up))-(hw-.72)*ease(up),(1-u)*2.500+Math.abs(Math.cos(u*Math.PI*2.5))*(1-u)*2.200-.1+ease(up)*2.05,-7);
      const [rx,ry]=FACE[dv[i]];Q.setFromEuler(new THREE.Euler(rx,ry,0));Q2.setFromAxisAngle(ax[i],(1-u)*17);const tl=.13*(1-ease(up)),L=d.position; // köşede dururken yüzü tam kameraya döner, yan yüz görünmez
      d.quaternion.setFromUnitVectors(FZ,DV.set(-L.x,-L.y,-L.z).normalize()).multiply(QT.setFromEuler(new THREE.Euler(tl,(i?-tl:tl),0))).multiply(Q2).multiply(Q)});
    const r=shot(),a=1-Math.exp(-dt*r*Math.min(sp,2.5));eye.lerp(gp,a);look.lerp(gl,a);cam.position.copy(eye);cam.lookAt(look);
    if(paint)comp?comp.render(dt):rd.render(sc,cam)}
  const sp_=(i,dt)=>{const j=i*3,v=sv[i];sp[j+1]-=v[0]*dt*1.3;sp[j]+=Math.sin(clock*.8+v[1])*dt*.5;if(sp[j+1]<-1)sp[j+1]=26};
  let last=0,sum=0,cnt=0,stop=false;
  const loop=now=>{if(stop)return;requestAnimationFrame(loop);if(document.hidden)return;const dt=Math.min(.05,(now-last)/1000||.016);const real=now-last;last=now;frame(dt);
    if(opt.adapt!==false&&real<400){sum+=real;if(++cnt>=70){if(sum/cnt>(q>2?21:30)&&q>0){q--;build()}sum=cnt=0}}};
  if(!opt.manual)requestAnimationFrame(loop);
  return{sc,rd,kl,dl,hs,dbg:()=>fire.map(p=>[p.userData.t.toFixed(2),p.material.opacity.toFixed(2),p.userData.c.y.toFixed(1)].join()).join(' '),sync,frame,step:dt=>frame(dt,false),destroy(){stop=true;ro.disconnect();rd.dispose()}}}
