// 3D yalı: karlı gece, sıcak ışıklar. Oyunun durumunu okur, kamera ve animasyonları yürütür.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {figure} from './figure.js?v=5';
import {R,COLS,ROWS,inRoom,xy,DOORS,steps,hops,total,STEP,SP} from './engine.js?v=5';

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

function house(){
  const b=new Batch(),g=new Batch(),SN='#e9f0f8',RED='#a5382a';
  b.box(23,1.2,19.5,'#77808a',0,-1.35,0);b.box(23.6,.3,20.1,'#aab3bc',0,-.4,0);b.box(20,.12,17,'#4d3226',0,-.12,0);
  // koridor kareleri
  for(let x=0;x<COLS;x++)for(let z=0;z<ROWS;z++)if(!inRoom(x,z)){const k=(x+z)%2;b.box(.95,.09,.95,k?'#d9c39c':'#b48a5c',X(x),0,Z(z));
    if([5,12].includes(x)&&z%6<4)b.box(.12,.02,.95,'#8e2b2b',X(x)+.5,.09,Z(z));if([4,10].includes(z)&&x%7<5)b.box(.95,.02,.12,'#8e2b2b',X(x),.09,Z(z)+.5)}
  // oda zeminleri
  const FL=[['#7a5a3a','#6b4c30'],['#2f4a78','#c9b277'],['#8a3f3a','#7a332f'],['#dfe8ea','#8fbcc4'],['#b9c0b8','#9aa69c'],['#e6d8bd','#b5583a'],['#5c5560','#514a55'],['#8c7152','#7d6447'],['#40707a','#386068']];
  for(let r=0;r<9;r++){const c=r%3*7,d=(r/3|0)*6,plank=[0,2,7].includes(r);
    if(plank)for(let i=0;i<8;i++)b.box(4.96,.1,.47,FL[r][i%2],X(c+2),0,Z(d)-.25+i*.5);
    else for(let x=0;x<10;x++)for(let z=0;z<8;z++)b.box(.48,.1,.48,FL[r][(x+z)%2],X(c)-.25+x*.5,0,Z(d)-.25+z*.5)}
  // oda duvarları: kapı kareleri boş kalır
  const wall=(x,z,w,d,h)=>{b.box(w,h,d,'#c9b394',x,.05,z);b.box(w+.06,.09,d+.06,'#5a2a20',x,h+.05,z)};
  const door=(r,x,z)=>DOORS.some(d=>d[0]==r&&d[1]==x&&d[2]==z);
  for(let r=0;r<9;r++){const c=r%3*7,d=(r/3|0)*6,H=.62;
    for(let i=0;i<5;i++){if(d>0&&!door(r,c+i,d-1))wall(X(c+i),Z(d)-.5,1.02,.12,H);if(d<12&&!door(r,c+i,d+4))wall(X(c+i),Z(d+3)+.5,1.02,.12,H)}
    for(let i=0;i<4;i++){if(c>0&&!door(r,c-1,d+i))wall(X(c)-.5,Z(d+i),.12,1.02,H);if(c<14&&!door(r,c+5,d+i))wall(X(c+4)+.5,Z(d+i),.12,1.02,H)}}
  for(const [r,x,z] of DOORS){const c=r%3*7,d=(r/3|0)*6,side=x<c?[-.5,0]:x>c+4?[.5,0]:0,wx=side?X(x)-side[0]:X(x),wz=side?Z(z):z<d?Z(z)+.5:Z(z)-.5;
    for(const s of [-1,1])b.box(.16,.95,.16,'#f0e4c8',wx+(side?0:s*.5),.05,wz+(side?s*.5:0));b.box(side?.16:.95,.03,side?.95:.16,'#d9a534',wx,.09,wz)}
  // dış duvarlar
  const Bx=9.75,Bz=8.25;b.box(19.8,2.5,.28,RED,0,0,-Bz);b.box(20,.16,.5,SN,0,2.5,-Bz);
  for(const s of [-1,1]){b.box(.28,1.7,16.8,RED,s*Bx,0,0);b.box(.5,.16,17,SN,s*Bx,1.7,0)}
  b.box(19.8,.5,.28,RED,0,0,Bz);b.box(20,.14,.46,SN,0,.5,Bz);
  for(let i=0;i<9;i++){const x=-8+i*2;b.box(.95,1.4,.1,'#f5ead2',x,.7,-Bz+.14);g.box(.72,1.15,.06,'#ffb84d',x,.83,-Bz+.19);b.box(.06,1.15,.05,'#f5ead2',x,.83,-Bz+.24)}
  // eşya: her odanın arka yarısı
  const at=r=>{const c=RC(r);return[c.x,c.z]};let x,z;
  [x,z]=at(0);for(const [a,c,s,h] of [[-1.7,-1.3,.9,.6],[-.4,-1.4,1.1,.75],[1.1,-1.2,1,.55],[-1.7,-.3,.7,.5]]){b.box(s,h,.65,'#7b4a22',x+a,.1,z+c);b.add(new THREE.CylinderGeometry(.33,.33,s,14,1,false,0,Math.PI),'#935a2b',x+a,.1+h,z+c,0,0,Math.PI/2);for(const q of [-.3,.3])b.box(.08,h+.05,.68,'#d9a534',x+a+q*s,.1,z+c)}
  b.box(.5,.5,.5,'#c43f6c',x+1.1,.95,z-1.2,.3);
  [x,z]=at(1);b.cyl(1.1,1.2,.12,'#6b2f2a',x,.1,z-.9,24);for(const a of [0,2.1,4.2])b.add(new THREE.CylinderGeometry(.04,.05,1.2,6),'#7b4a22',x+Math.sin(a)*.3,.75,z-.9+Math.cos(a)*.3,-Math.cos(a)*.45,0,Math.sin(a)*.45);
  b.add(new THREE.CylinderGeometry(.14,.2,1.5,14),'#d9a534',x,1.45,z-.9,-.9,0,.25);b.box(.9,1.5,.3,'#5a3420',x-1.9,.1,z-1.5);for(let i=0;i<5;i++)for(let j=0;j<3;j++)b.box(.12,.34,.2,['#b3272d','#2f7a4c','#3f6fb0','#d9a534'][(i+j)%4],x-2.2+i*.15,.2+j*.45,z-1.42);b.ball(.32,'#4d86b8',x+1.8,.85,z-1.3);b.cyl(.06,.25,.5,'#7b4a22',x+1.8,.1,z-1.3);
  [x,z]=at(2);b.box(1.9,.28,1.2,'#1d1518',x-.3,.65,z-1.1);b.cyl(.6,.6,.28,'#1d1518',x+.65,.65,z-1.1,24);b.box(1.5,.08,.3,'#fffaf0',x-.5,.72,z-.42);for(const q of [[-1.1,-.7],[.4,-.7],[-.3,-1.5]])b.cyl(.06,.05,.6,'#1d1518',x+q[0],.08,z+q[1],8);b.add(new THREE.BoxGeometry(1.8,.05,1.1),'#2b2024',x-.2,1.4,z-1.4,-.7);b.cyl(.28,.24,.45,'#8e2b3b',x-.5,.1,z+.1,18);
  for(const q of [1.6,2.1]){b.box(.35,1,.2,'#a8672f',x+q,.1,z-1.4);b.box(.08,.6,.08,'#4a2a18',x+q,1.1,z-1.4)}
  [x,z]=at(3);b.cyl(1,1.05,.42,'#f2f6f6',x,.1,z-.8,8);b.cyl(.85,.85,.06,'#a9cfd6',x,.52,z-.8,8);for(const q of [-1.9,1.9]){b.box(.7,.5,.5,'#dce6e8',x+q,.1,z-1.4);g.box(.5,.03,.32,'#5fd0e6',x+q,.6,z-1.4);b.cyl(.04,.04,.4,'#d9a534',x+q,.7,z-1.65,6)}
  [x,z]=at(4);b.cyl(1.05,1.15,.4,'#cfd6d4',x,.1,z-.9,24);g.cyl(.92,.92,.03,'#58c4d8',x,.45,z-.9,24);b.cyl(.14,.2,.9,'#cfd6d4',x,.4,z-.9);b.cyl(.48,.2,.16,'#e2e8e6',x,1.2,z-.9,20);g.cyl(.4,.4,.03,'#8fe6f5',x,1.34,z-.9,20);
  for(const q of [-1.9,1.9]){b.cyl(.28,.22,.4,'#a5583a',x+q,.1,z-1.4);for(let i=0;i<3;i++)b.add(new THREE.ConeGeometry(.5-i*.13,.6,9),mix('#1f5a3c',SN,i*.22),x+q,.75+i*.36,z-1.4);for(let i=0;i<14;i++){const a=i*2.4,h=i/14;g.ball(.045,['#ffcf5a','#ff5a4a','#6fe0ff'][i%3],x+q+Math.cos(a)*(.48-.36*h),.62+h*1.05,z-1.4+Math.sin(a)*(.48-.36*h))}}
  [x,z]=at(5);b.box(2.2,.75,.7,'#9a4a2c',x-1.1,.1,z-1.4);b.box(2.3,.07,.78,'#3a3336',x-1.1,.85,z-1.4);g.box(.5,.3,.05,'#ff7a2a',x-1.5,.3,z-1.03);b.cyl(.25,.22,.3,'#c4633a',x-1.6,.92,z-1.4);b.cyl(.2,.18,.22,'#b8c4c8',x-.7,.92,z-1.4);b.box(1.5,.08,.9,'#a8672f',x+1.2,.7,z-1);for(const q of [[.6,-1.3],[1.8,-1.3],[.6,-.7],[1.8,-.7]])b.box(.09,.6,.09,'#7b4a22',x+q[0],.1,z+q[1]);b.cyl(.13,.2,.45,'#e0a63a',x+1.1,.78,z-1.1);b.ball(.13,'#fff',x+1.1,1.3,z-1.1);b.ball(.1,'#d23b2f',x+1.6,.86,z-.9);b.ball(.1,'#f0a030',x+1.75,.86,z-1.1);
  [x,z]=at(6);for(const [a,c] of [[-1.8,-1.3],[-.9,-1.4],[0,-1.3],[-1.35,-.55]]){b.cyl(.36,.36,.2,'#8a5426',x+a,.1,z+c,14);b.cyl(.42,.42,.35,'#9c6230',x+a,.3,z+c,14);b.cyl(.36,.36,.2,'#8a5426',x+a,.65,z+c,14);for(const h of [.26,.6])b.cyl(.43,.43,.06,'#5d666c',x+a,h,z+c,14)}
  b.box(1.5,1.3,.35,'#4a2f1e',x+1.5,.1,z-1.5);for(let i=0;i<4;i++)for(let j=0;j<3;j++)b.add(new THREE.CylinderGeometry(.09,.09,.3,8),['#2f7a4c','#6b1f33','#2a4d6b'][(i+j)%3],x+.95+i*.36,.35+j*.4,z-1.3,Math.PI/2);
  [x,z]=at(7);for(const q of [-1.9,1.9]){b.cyl(.16,.2,.6,'#33383c',x+q,.1,z-1.2);b.cyl(.24,.24,.1,'#4a5054',x+q,.7,z-1.2)}b.add(new THREE.TorusGeometry(.42,.09,8,24),'#d9c08a',x-.9,.2,z-1.2,Math.PI/2);b.add(new THREE.TorusGeometry(.36,.09,8,24),'#c9ae74',x-.9,.36,z-1.2,Math.PI/2);b.add(new THREE.TorusGeometry(.34,.1,10,24),'#e8e2d4',x+.6,.5,z-1.4,-.3);for(const q of [0,1.57,3.14,4.71])b.box(.2,.2,.24,'#d23b2f',x+.6+Math.cos(q)*.34,.4+Math.sin(q)*.34,z-1.4);
  [x,z]=at(8);const hull=new THREE.SphereGeometry(1,18,10,0,Math.PI*2,Math.PI/2,Math.PI/2);b.add(hull,'#c0392b',x-.1,.85,z-.95,0,0,0,1.9,.75,.62);b.add(new THREE.TorusGeometry(1,.05,8,30),'#fff4e0',x-.1,.86,z-.95,Math.PI/2,0,0,1.9,.62,1);for(const q of [-.7,.2,1])b.box(.18,.05,1,'#a8672f',x+q-.1,.76,z-.95);b.add(new THREE.CylinderGeometry(.035,.035,2.4,6),'#d9b27a',x+.1,1.02,z-.6,0,.3,1.5);
  // rıhtım fenerleri ve iskele
  for(const q of [-10.6,-5.3,5.3,10.6]){b.cyl(.07,.1,1.9,'#23282c',q,-.1,9.3,8);g.ball(.2,'#ffc766',q,1.95,9.3);b.add(new THREE.ConeGeometry(.3,.2,8),SN,q,2.22,9.3)}
  b.box(3,.15,3.4,'#6b5138',0,-.55,11.2);for(const q of [-1.3,1.3])for(const w of [10.6,12.7])b.cyl(.1,.1,1.4,'#4a3828',q,-1.3,w,8);
  const m=b.mesh(lit());m.material.side=2;m.material.shadowSide=1;return[m,g.mesh(glow(),false)]}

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

function label(t){const c=document.createElement('canvas');c.width=512;c.height=96;const x=c.getContext('2d');x.font='56px "Yeseva One",Georgia,serif';x.textAlign='center';x.textBaseline='middle';x.shadowColor='#000';x.shadowBlur=14;x.fillStyle='#ffeec4';x.fillText(t,256,50);x.fillText(t,256,50);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false,transparent:true,opacity:0,fog:false}));s.material.map.colorSpace=THREE.SRGBColorSpace;s.scale.set(4.6,.86,1);s.renderOrder=5;return s}
function softTex(a,b){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,a,64,64,64);g.addColorStop(0,b);g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)}
function dieMesh(){const PIP={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
  const m=[3,4,5,2,1,6].map(v=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#c9b48c';x.fillRect(0,0,128,128);x.fillStyle='#efe3c8';x.beginPath();x.roundRect(4,4,120,120,24);x.fill();x.fillStyle=v==1?'#b3272d':'#2a1c24';for(const k of PIP[v]){x.beginPath();x.arc(32+k%3*32,32+(k/3|0)*32,v==1?17:12,0,7);x.fill()}
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshLambertMaterial({map:t,depthTest:true,fog:false})});
  const d=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),m);d.visible=false;return d}
const FACE={1:[0,0],6:[0,Math.PI],5:[Math.PI/2,0],2:[-Math.PI/2,0],3:[0,-Math.PI/2],4:[0,Math.PI/2]};

export function createScene(canvas,opt={}){
  const rd=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  rd.toneMapping=THREE.ACESFilmicToneMapping;rd.toneMappingExposure=1.15;rd.shadowMap.enabled=true;rd.shadowMap.type=THREE.PCFSoftShadowMap;
  const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(40,1.7,.1,500);sc.add(cam);sc.fog=new THREE.FogExp2('#1c2c4a',.0075);
  sc.add(new THREE.Mesh(new THREE.SphereGeometry(300,24,16),new THREE.ShaderMaterial({side:1,depthWrite:false,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 p;void main(){float y=max(p.y,0.);vec3 c=mix(vec3(.10,.15,.28),vec3(.012,.022,.06),pow(y,.55));c+=vec3(.16,.09,.05)*exp(-y*14.);c+=vec3(.2,.26,.4)*pow(max(dot(p,normalize(vec3(-.45,.5,-.6))),0.),24.)*.5;gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'})));
  const soft=softTex(2,'#fff');
  {const n=700,a=new Float32Array(n*3);for(let i=0;i<n;i++){const u=rnd(0,7),y=rnd(.08,1),r=Math.sqrt(1-y*y);a.set([Math.cos(u)*r*280,y*280,Math.sin(u)*r*280],i*3)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(a,3));sc.add(new THREE.Points(g,new THREE.PointsMaterial({size:1.7,map:soft,transparent:true,depthWrite:false,color:'#cfe0ff',fog:false})))}
  const moon=new THREE.Mesh(new THREE.CircleGeometry(9,40),new THREE.MeshBasicMaterial({color:'#f4f1dc',fog:false}));moon.position.set(-112,96,-190);moon.lookAt(0,0,0);sc.add(moon);
  const hemi=new THREE.HemisphereLight('#7f9fe0','#5a3d38',.95),dl=new THREE.DirectionalLight('#a9c4ff',1.35);dl.position.set(-14,24,10);dl.castShadow=true;dl.shadow.mapSize.set(2048,2048);Object.assign(dl.shadow.camera,{left:-16,right:16,top:14,bottom:-14,near:4,far:60});dl.shadow.bias=-.0008;dl.shadow.normalBias=.03;sc.add(hemi,dl);
  const wat=sea();wat.position.y=-1;sc.add(wat,world(),...house());const roof=shell();sc.add(roof);
  const lamps=[...Array(9)].map((_,r)=>{const c=RC(r),l=new THREE.PointLight(r==3?'#ffe0b8':'#ffb060',0,8.5,1.5);l.position.set(c.x,3.3,c.z+.1);sc.add(l);return l});
  const names=R.map((t,r)=>{const s=label(t),c=RC(r);s.position.set(c.x,1.5,c.z-2.1);sc.add(s);return s});
  const hi=R.map((_,r)=>{const c=RC(r),m=new THREE.Mesh(new THREE.PlaneGeometry(4.9,3.9).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#7dffd2',transparent:true,opacity:0,blending:2,depthWrite:false}));m.position.set(c.x,.17,c.z);m.userData.r=r;sc.add(m);return m});
  const ring=new THREE.Mesh(new THREE.RingGeometry(.5,.64,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#ffe08a',transparent:true,depthWrite:false}));ring.visible=false;sc.add(ring);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(.35,1.1,7,28,1,true).translate(0,3.5,0),new THREE.MeshBasicMaterial({color:'#ffdf9a',transparent:true,opacity:.16,blending:2,side:2,depthWrite:false,map:(()=>{const c=document.createElement('canvas');c.width=4;c.height=128;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,128);g.addColorStop(0,'#000');g.addColorStop(1,'#fff');x.fillStyle=g;x.fillRect(0,0,4,128);return new THREE.CanvasTexture(c)})()}));beam.visible=false;sc.add(beam);
  const spot=new THREE.PointLight('#fff0d0',0,7,1.4);sc.add(spot);
  // kar
  const SNOW=1700,sp=new Float32Array(SNOW*3),sv=[...Array(SNOW)].map(()=>[rnd(.7,1.7),rnd(0,7)]);for(let i=0;i<SNOW;i++)sp.set([rnd(-32,32),rnd(-1,26),rnd(-26,32)],i*3);
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));const snow=new THREE.Points(sg,new THREE.PointsMaterial({size:.2,map:soft,transparent:true,opacity:.75,depthWrite:false,color:'#eaf2ff'}));snow.frustumCulled=false;sc.add(snow);
  // zarlar kameranın önünde yuvarlanır
  const dice=[dieMesh(),dieMesh()],dlamp=new THREE.PointLight('#fff2d8',0,14,1.2);dlamp.position.set(-2,3,-3);cam.add(...dice,dlamp);

  let comp=null,bloom=null,q=opt.low?1:2,W=1,H=1;
  const build=()=>{const ratio=[1,1.25,1.75][q];rd.setPixelRatio(Math.min(devicePixelRatio||1,ratio));rd.setSize(W,H,false);
    if(q>0){const t=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:q>1?4:0});comp=new EffectComposer(rd,t);comp.setPixelRatio(rd.getPixelRatio());comp.setSize(W,H);comp.addPass(new RenderPass(sc,cam));bloom=new UnrealBloomPass(new THREE.Vector2(W/2,H/2),.42,.65,.9);comp.addPass(bloom);comp.addPass(new OutputPass())}else comp=null;
    if(q<1){dl.castShadow=false}};
  const size=()=>{const r=canvas.parentElement.getBoundingClientRect();W=Math.max(2,r.width|0);H=Math.max(2,r.height|0);cam.aspect=W/H;cam.updateProjectionMatrix();build()};
  const ro=new ResizeObserver(size);ro.observe(canvas.parentElement);size();

  let G=null,gid='',P=[],key='',kt=0,clock=0,roofT=0,roofGoal=0,dv=null;
  const SZ=.82,home=(i,a,act)=>{if(act&&a.node<9){const c=RC(a.node);return V(c.x,.1,c.z+(['intro','roll'].includes(G?.sub)?1.74:1.12))}return spotOf(i,a.node)};
  const spotOf=(i,node)=>{if(node<9){const c=RC(node);return V(c.x-1.65+(i%4)*1.1,.1,c.z+.45+(i>3?.95:0))}const [x,z]=xy(node);return V(X(x)+(i%2?.14:-.14)*(i>1),.1,Z(z)+(i%3-1)*.1)};
  const eye=V(20,8,34),look=V(0,3,0),gp=V(0,0,0),gl=V(0,0,0);
  function sync(g){G=g;
    if(gid!=g.gid+g.phase){gid=g.gid+g.phase;if(g.phase!='end'){P.forEach(p=>sc.remove(p.o));P=[]}
      if(g.phase=='play')P=g.players.map((p,i)=>{const o=figure(p.s);o.scale.setScalar(SZ);o.position.copy(spotOf(i,p.at));sc.add(o);return{o,node:p.at,path:[],w:0,st:0,v:1.7,pop:1}})}
    roofGoal=g.phase=='lobby'?0:1;if(g.phase!='lobby'&&g.sub!='open'&&!key)roofT=1;
    const k=[g.phase,g.sub,g.round,g.gid].join();if(k!=key){key=k;kt=0;if(g.sub=='rolling')dv=g.dice}
    if(g.phase=='play')g.players.forEach((p,i)=>{const a=P[i];if(!a||a.node==p.at)return;
      if(i==g.turn&&g.sub=='walk'&&g.path){a.path=g.path.slice(1,p.at<9?-1:undefined).map(n=>V(X(xy(n)[0]),.1,Z(xy(n)[1])));if(p.at<9){const c=RC(p.at);a.path.push(V(c.x,.1,c.z+1.12))}
        let L=0,q=a.o.position;for(const b of a.path){L+=q.distanceTo(b);q=b}a.v=L/((g.path.length-1)*STEP/1000+.25)}
      else{const d=DOORS.filter(d=>d[0]==p.at),e=d[i%d.length];a.o.position.set(X(e[1]),.1,Z(e[2]));a.path=[];a.v=1.7;a.pop=0} // soruya çağrılan kişi kapıdan girer
      a.node=p.at});
    P.forEach((a,i)=>{for(const m of a.o.userData.mats)if(m.userData.c0??=m.color.clone())m.color.copy(m.userData.c0).multiplyScalar(g.players[i].out?.22:1)})}
  function shot(){const f=Math.max(1,1.42/cam.aspect),s=G?.sub,t=clock,me=P[G?.turn]?.o.position;let k=1.5;
    const orbit=(c,r,h,sp=.12,y=.5)=>{const a=Math.sin(kt*sp-.5)*.75,m=Math.sqrt(f);gp.set(c.x+Math.sin(a)*r*m,h*m,c.z+Math.cos(a)*r*m);gl.set(c.x,y,c.z)};
    const over=()=>{gp.set(Math.sin(t*.12)*1.6,19.5*f,14.500*f+1);gl.set(0,0,.9)};
    if(!G||G.phase=='lobby'){const a=Math.sin(t*.05)*.62+.12,r=33*Math.max(1,1.35/cam.aspect);gp.set(Math.sin(a)*r,6.5+Math.sin(t*.09)*2,Math.cos(a)*r);gl.set(0,3.4,0);return .9}
    if(G.phase=='end'){orbit(RC(G.sol[2]),7,4,.1);return .8}
    if(s=='open'){if(kt<2.6){gp.set(6,15*f,27*f);gl.set(0,2,0);return .8}over();return 1}
    if(s=='intro'||s=='roll'){if(me){gp.set(me.x+1+Math.sin(kt*.25)*.5,2.15,me.z+3.5*Math.sqrt(f));gl.set(me.x+.1,.95,me.z);return 1.7}}
    if(s=='walk'&&me){gp.set(me.x*.8,8*f,me.z+7.5*f);gl.set(me.x,.3,me.z);return 1.7}
    if(s=='accuse'||s=='verdict'){if(me){gp.set(me.x-.7+kt*.07,1.95,me.z+2.9*Math.sqrt(f));gl.set(me.x,.62,me.z);return 1.3}}
    if(['ask','scene','refute','after'].includes(s)&&me){orbit(RC(G.players[G.turn].at),5.6,4.3,.13,.65);return 1.3}
    over();return 1.35}
  const Q=new THREE.Quaternion(),Q2=new THREE.Quaternion(),ax=[V(1,.7,.3).normalize(),V(-.5,1,.6).normalize()];
  function frame(dt,paint=true){clock+=dt;kt+=dt/Math.max(SP.v,.35);const sp=1/SP.v,s=G?.sub,play=G?.phase=='play';
    wat.material.uniforms.t.value=clock;
    for(let i=0;i<SNOW;i++){sp_(i,dt)}sg.attributes.position.needsUpdate=true;
    // çatı
    roofT+=(roofGoal-roofT>0?1:-1)*Math.min(Math.abs(roofGoal-roofT),dt/4.2);const e=ease(cl(roofT*1.15-.1));roof.position.y=e*34;roof.rotation.y=e*.25;roof.visible=roofT<.98;
    // ışıklar
    const act=play&&['ask','scene','refute','after'].includes(s)?G.players[G.turn].at:G?.phase=='end'?G.sol[2]:-1,dark=s=='accuse'||s=='verdict';
    lamps.forEach((l,r)=>{const g=roofT<.4?0:dark?3:act<0?15:r==act?17:4.5;l.intensity+=(g*(1+Math.sin(clock*7+r*2)*.03+Math.sin(clock*13+r)*.02)-l.intensity)*Math.min(1,dt*2.5)});
    hemi.intensity+=((dark?.35:act>=0?.6:.95)-hemi.intensity)*Math.min(1,dt*2);
    names.forEach((n,r)=>{const on=play&&(s=='open'&&kt>4||s=='rolling'||s=='pick'||s=='walk')?1:0;n.material.opacity+=(on-n.material.opacity)*Math.min(1,dt*3);const f=Math.max(1,.9/cam.aspect);n.scale.set(4.6*f,.86*f,1)});
    hi.forEach((m,r)=>{let o=0;if(play&&s=='pick'){const p=G.players[G.turn],ok=r==p.at?p.pulled:G.opt.mode=='klasik'?steps(p.at,r)<=total():hops(p.at,r)<=total();if(ok)o=.2+.1*Math.sin(clock*3.5)}else if(play&&s=='walk'&&r==G.goal)o=.22;m.material.opacity+=(o-m.material.opacity)*Math.min(1,dt*4)});
    // piyonlar
    P.forEach((a,i)=>{const o=a.o,go=a.path.length>0,b=go?a.path[0]:home(i,a,play&&i==G.turn&&s!='walk'),dx=b.x-o.position.x,dz=b.z-o.position.z,L=Math.hypot(dx,dz),v=(go?a.v:1.7)*sp*dt;
      const mv=L>.03;if(mv){const k=Math.min(1,v/L);o.position.x+=dx*k;o.position.z+=dz*k;const h=a.st;a.st+=Math.min(v,L)*4.3;if(go&&Math.floor(h/Math.PI)!=Math.floor(a.st/Math.PI))opt.onStep?.()}
      if(go&&L<=Math.max(v,.03))a.path.shift();
      const want=mv?Math.atan2(dx,dz):Math.sin(i*2.3)*.18;let e=(want-o.rotation.y)%(Math.PI*2);if(e>Math.PI)e-=Math.PI*2;if(e<-Math.PI)e+=Math.PI*2;o.rotation.y+=e*Math.min(1,dt*(mv?10:4));
      a.w+=((mv?1:0)-a.w)*Math.min(1,dt*9);a.pop=Math.min(1,a.pop+dt*2.5);o.scale.setScalar(SZ*(.02+.98*ease(a.pop)));o.userData.pose(clock,a.w,a.st)});
    const me=play&&P[G.turn]?.o;ring.visible=!!me;beam.visible=!!me&&['rolling','pick','walk'].includes(s);if(me){ring.position.set(me.position.x,.19,me.position.z);ring.scale.setScalar(1+Math.sin(clock*4)*.07);ring.material.color.set(dark?'#ff4a3a':'#ffe08a');beam.position.copy(ring.position);beam.material.color.copy(ring.material.color);spot.position.set(me.position.x+.7,2,me.position.z+1.7)}
    spot.intensity+=((me?(dark?10:s=='intro'||s=='roll'?6:3):0)-spot.intensity)*Math.min(1,dt*3);spot.color.set(dark?'#ff6a4a':'#fff0d0');
    // zarlar
    const dOn=play&&dv&&(s=='rolling'||s=='pick');dlamp.intensity+=((dOn?11:0)-dlamp.intensity)*Math.min(1,dt*6);
    dice.forEach((d,i)=>{const on=dOn&&i<dv.length;if(!on){d.scale.multiplyScalar(1-Math.min(1,dt*6));if(d.scale.x<.05)d.visible=false;return}
      const k=s=='pick'?1:cl((kt-i*.12)/2),u=1-Math.pow(1-k,3),n=dv.length,hw=Math.tan(.35)*7*cam.aspect,fx=(n>1?(i?.75:-.75):0),up=s=='pick'?cl(kt/.8):0;
      d.visible=true;d.scale.setScalar(1-.45*ease(up));d.position.set((hw+1)*(1-u)+fx*(1-.4*ease(up)),(1-u)*2.500+Math.abs(Math.cos(u*Math.PI*2.5))*(1-u)*2.200-.1+ease(up)*1.75,-7);
      const [rx,ry]=FACE[dv[i]];Q.setFromEuler(new THREE.Euler(rx,ry,0));Q2.setFromAxisAngle(ax[i],(1-u)*17);d.quaternion.copy(new THREE.Quaternion().setFromEuler(new THREE.Euler(.3,(i?-.3:.3),0)).multiply(Q2).multiply(Q))});
    const r=shot(),a=1-Math.exp(-dt*r*Math.min(sp,2.5));eye.lerp(gp,a);look.lerp(gl,a);cam.position.copy(eye);cam.lookAt(look);
    if(paint)comp?comp.render(dt):rd.render(sc,cam)}
  const sp_=(i,dt)=>{const j=i*3,v=sv[i];sp[j+1]-=v[0]*dt*1.3;sp[j]+=Math.sin(clock*.8+v[1])*dt*.5;if(sp[j+1]<-1)sp[j+1]=26};
  let last=0,sum=0,cnt=0,stop=false;
  const loop=now=>{if(stop)return;requestAnimationFrame(loop);if(document.hidden)return;const dt=Math.min(.05,(now-last)/1000||.016);const real=now-last;last=now;frame(dt);
    if(opt.adapt!==false&&real<400){sum+=real;if(++cnt>=70){if(sum/cnt>30&&q>0){q--;build()}sum=cnt=0}}};
  if(!opt.manual)requestAnimationFrame(loop);
  return{sync,frame,step:dt=>frame(dt,false),destroy(){stop=true;ro.disconnect();rd.dispose()}}}
