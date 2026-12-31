// Firebase bağlantısı: giriş ve veritabanı. Yetkileri sunucudaki kurallar (rules.json) denetler, buradaki kod değil.
import {CONFIG} from './config.js';
const V='https://www.gstatic.com/firebasejs/11.1.0/firebase-';
const [{initializeApp},A,D]=await Promise.all([import(V+'app.js'),import(V+'auth.js'),import(V+'database.js')]);
const app=initializeApp(CONFIG),au=A.getAuth(app),db=D.getDatabase(app),R=p=>D.ref(db,p);
au.languageCode='tr';
export const now=D.serverTimestamp();
export const user=()=>new Promise(r=>{const s=A.onAuthStateChanged(au,u=>{s();r(u&&{uid:u.uid,anon:u.isAnonymous})})});
export const google=async()=>{const p=new A.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});return(await A.signInWithPopup(au,p)).user.uid};
export const anon=async()=>{const u=await user();return u?u.uid:(await A.signInAnonymously(au)).user.uid};
export const out=()=>A.signOut(au);
export const on=(p,fn,deny)=>D.onValue(R(p),s=>fn(s.val()),()=>deny?.());
export const get=async p=>(await D.get(R(p))).val();
export const upd=(p,o)=>D.update(R(p),o);
export const push=(p,v)=>D.push(R(p),v);
export const conn=fn=>D.onValue(R('.info/connected'),s=>fn(s.val()));
export const here=p=>conn(c=>{if(c){D.onDisconnect(R(p)).set(false);D.set(R(p),true).catch(()=>{})}});
