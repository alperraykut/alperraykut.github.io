// Karakter modellerini açar ve hareket ettirir
import * as THREE from 'three';
import DATA from './people.js';
const raw=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
const MAT={c:()=>new THREE.MeshStandardMaterial({vertexColors:true,roughness:.86}),s:()=>new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.56,sheen:.35,sheenColor:new THREE.Color('#ff9a7a'),sheenRoughness:.5}),g:()=>new THREE.MeshStandardMaterial({vertexColors:true,roughness:.28,metalness:.35})};
const cache=[];
function geo([n,v,i]){const b=raw(v),a=new Int16Array(b),s=new Int8Array(b),u=new Uint8Array(b),p=new Float32Array(n*3),m=new Float32Array(n*3),c=new Float32Array(n*3),k=new THREE.Color();
  for(let j=0;j<n;j++){for(let q=0;q<3;q++){p[j*3+q]=a[j*6+q]/16000;m[j*3+q]=s[j*12+6+q]/127}k.setRGB(u[j*12+9]/255,u[j*12+10]/255,u[j*12+11]/255,THREE.SRGBColorSpace);c.set([k.r,k.g,k.b],j*3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(m,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));g.setIndex(new THREE.BufferAttribute(new Uint16Array(raw(i)),1));return g}
export function figure(s){
  const d=DATA[s],o=new THREE.Group(),P={},J={},mats=[];cache[s]??={};
  const piv={head:[0,1.45,0],armL:[d.arm,1.345,0],armR:[-d.arm,1.345,0],legL:[d.leg,.9,0],legR:[-d.leg,.9,0],body:[0,0,0]};
  const M={};for(const k in MAT)mats.push(M[k]=MAT[k]());
  for(const [k,m] of Object.entries(d.parts)){const g=new THREE.Group();g.position.set(...piv[k]);J[k]=g;(k.startsWith('leg')||k=='body'?o:(J.up??=(()=>{const u=new THREE.Group();o.add(u);return u})())).add(g);
    for(const t in m){const x=new THREE.Mesh(cache[s][k+t]??=geo(m[t]),M[t]);x.position.set(-piv[k][0],-piv[k][1],-piv[k][2]);x.castShadow=x.receiveShadow=true;g.add(x)}}
  // gözler
  const e=d.eye,mk=(c,r=.18)=>{const m=new THREE.MeshPhysicalMaterial({color:c,roughness:r,clearcoat:1,clearcoatRoughness:.06});mats.push(m);return m},W=mk('#f1ebe4',.3),I=mk(e.col),K=mk('#050506'),H=new THREE.MeshBasicMaterial({color:'#fff'});mats.push(H);J.eyes=[];
  for(const q of [-1,1]){const g=new THREE.Group();g.position.set(q*e.x,e.y-1.45,e.z);const add=(r,m,z,f=1,x=0,y=0)=>{const b=new THREE.Mesh(new THREE.SphereGeometry(r,20,14),m);b.position.set(x,y,z);b.scale.z=f;g.add(b)};
    add(e.r,W,0);add(e.r*.5,I,e.r*.8,.46);add(e.r*.25,K,e.r*.985,.24);add(e.r*.075,H,e.r*1.04,.3,e.r*.17,e.r*.19);J.head.add(g);J.eyes.push(g)}
  const ph=s*1.7;
  // w: yürüme ağırlığı 0-1, st: adım fazı
  o.userData={mats,pose(t,w,st,still,h=0,gx=0,gy=0){const a=Math.sin(st)*w,b=Math.sin(t*1.6+ph)*(1-w);
    if(J.legL){J.legL.rotation.x=-a*.62;J.legR.rotation.x=a*.62}
    J.armL.rotation.set(a*.5+b*.03,0,.05+b*.012);J.armR.rotation.set(-a*.5+b*.03,0,-.05-b*.012);
    J.up.position.y=J.body.position.y=Math.abs(Math.cos(st))*.022*w;J.up.scale.y=J.body.scale.y=1+b*.004;J.body.rotation.y=a*.05;
    J.head.rotation.set(Math.sin(t*.7+ph)*.035,Math.sin(t*.45+ph*2)*.24*(1-w)+Math.sin(t*1.1+ph)*.04,Math.sin(t*.5+ph)*.03);
    if(still)J.head.rotation.set(0,-.12,0);const l=still?0:Math.sin(t*.9+ph*3);for(const g of J.eyes){g.rotation.y=l*.16*(1-w);g.rotation.x=0}
    if(h>0){const m=(o,x,y,z)=>o.rotation.set(o.rotation.x+(x-o.rotation.x)*h,o.rotation.y+(y-o.rotation.y)*h,o.rotation.z+(z-o.rotation.z)*h),br=Math.sin(t*1.6)*.012; // kartları iki eliyle tutar, sırayla bakar
      m(J.armL,-1.13+br,0,-.07);m(J.armR,-1.13+br,0,.07);m(J.head,gy*.34,gx*.3,-gx*.05);for(const g of J.eyes){g.rotation.y=g.rotation.y*(1-h)+gx*.3*h;g.rotation.x=gy*.3*h}}}};
  return o}
