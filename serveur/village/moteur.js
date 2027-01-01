// Moteur de « Gare aux loups » : jeu de mémoire inspiré de Silver, avec nos noms et nos pouvoirs.
// Chaque carte porte un identifiant ; les joueurs virtuels ne connaissent que les cartes qu'ils ont vues.
export const NOMS=['Villageois','Éclaireur','Confidente','Garde','Chapardeur','Crieur','Veilleur','Curieux','Apprentie voyante','Voyante','Marchand de sable','Sorcière','Voleur','Sosie'];
const MANCHES=4;
const hasard=n=>Math.floor(Math.random()*n);
const melanger=a=>{for(let i=a.length-1;i>0;i--){const j=hasard(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const val=(e,id)=>e.val[id];
const noter=(e,t)=>{e.journal.push(t);if(e.journal.length>30)e.journal.shift()};
const savoir=(e,i,id)=>{if(!e.connu[i].includes(id))e.connu[i].push(id)};
const tousSavent=(e,id)=>e.J.forEach((_,i)=>savoir(e,i,id));
const oublier=(e,id,sauf=-1)=>e.connu.forEach((c,i)=>{if(i!==sauf){const p=c.indexOf(id);if(p>=0)c.splice(p,1)}});
// une carte face visible chez quelqu'un
export const visible=(e,v,chez)=>e.J.some((p,i)=>(chez===undefined||i===chez)&&p.v.some(c=>c.up&&val(e,c.id)===v));
export const total=(e,i)=>e.J[i].v.reduce((s,c)=>s+val(e,c.id),0);
const amu=(e,c)=>c.id===e.amuSur;
// protégée des adversaires : amulette, Garde visible, ou voisine d'un Garde visible
export function protegee(e,j,k){const v=e.J[j].v;if(!v[k])return false;
 return amu(e,v[k])||[k-1,k,k+1].some(n=>v[n]&&v[n].up&&val(e,v[n].id)===3)}
// le joueur « qui » peut-il viser la carte k du joueur j ?
const visable=(e,qui,j,k)=>!!e.J[j]?.v[k]&&(j===qui?!amu(e,e.J[j].v[k]):!protegee(e,j,k));

function distribuer(e){
 e.val=[];for(let v=0;v<=13;v++)for(let n=0;n<(v===0||v===13?2:4);n++)e.val.push(v);
 melanger(e.val);                               // l'identifiant ne révèle donc rien
 e.pioche=melanger([...e.val.keys()]);
 for(const p of e.J){p.v=e.pioche.splice(0,5).map(id=>({id,up:false}));p.manche=0}
 e.defausse=[e.pioche.pop()];
 e.connu=e.J.map(()=>[e.defausse[0]]);e.secret=e.J.map(()=>null);
 e.amuSur=null;e.appel=null;e.restant=0;e.phase='regard';e.att=null;e.prets=e.J.map(()=>false);
 noter(e,'Manche '+e.manche+' : chacun regarde deux de ses cartes.');
 e.J.forEach((p,i)=>{if(p.ia){const ks=melanger([0,1,2,3,4]).slice(0,2);ks.forEach(k=>savoir(e,i,p.v[k].id));e.prets[i]=true}});
 commencer(e)}
function commencer(e){if(e.phase==='regard'&&e.prets.every(Boolean)){e.phase='jeu';tour(e,e.debut)}}
export function nouvelle(joueurs){
 const e={J:joueurs.map(([nom,ia])=>({nom,ia,total:0})),manche:1,seq:0,journal:[],gagnant:null,amulette:null,niveau:2};
 e.debut=hasard(e.J.length);distribuer(e);return e}
function tour(e,qui){e.att={qui,t:'tour',confidente:false};e.seq++}
function montrerA(e,qui,cartes){ // cartes : [[joueur,place]] que « qui » regarde en secret
 e.secret[qui]={n:e.seq+1,cartes:cartes.map(([j,k])=>{const c=e.J[j].v[k];savoir(e,qui,c.id);return {j,k,v:val(e,c.id)}})}}
function finManche(e,motif){
 e.phase='fin_manche';e.att=null;e.seq++;
 const t=e.J.map((_,i)=>total(e,i)),min=Math.min(...t);
 let gagne=null;
 e.J.forEach((p,i)=>{let s=t[i];if(e.appel===i){if(s===min){s=0;gagne=i}else s+=10}p.manche=s;p.total+=s});
 noter(e,motif);
 if(e.appel!==null)noter(e,gagne===null?e.J[e.appel].nom+' s’est trompé : 10 loups de plus.':gagne===e.appel?e.J[gagne].nom+' gagne le vote : 0 loup et l’amulette !':'');
 e.amulette=gagne;
 e.debut=gagne!==null?gagne:(e.debut+1)%e.J.length;
 if(e.manche>=MANCHES){e.phase='fini';
  const m=Math.min(...e.J.map(p=>p.total));
  e.gagnant=gagne!==null&&e.J[gagne].total===m?gagne:e.J.findIndex(p=>p.total===m);
  noter(e,e.J[e.gagnant].nom+' gagne la partie !')}}
export function suite(e){if(e.phase!=='fin_manche')return false;e.manche++;e.seq++;distribuer(e);return true}
const deuxVillageois=e=>e.J.reduce((n,p)=>n+p.v.filter(c=>c.up&&val(e,c.id)===0).length,0)>=2;
// après chaque action terminée
function finTour(e){
 const qui=e.att.qui;
 if(deuxVillageois(e))return finManche(e,'Les deux Villageois sont visibles : la manche s’arrête.');
 if(!e.pioche.length)return finManche(e,'La pioche est vide : la manche s’arrête.');
 if(e.appel!==null&&qui!==e.appel&&--e.restant<=0)return finManche(e,'Dernier tour joué : on compte les loups.');
 tour(e,(qui+1)%e.J.length)}
export const peutVoter=(e,i)=>e.appel===null&&e.J[i].v.length<=4&&!e.att?.amulette;

function jeter(e,id){e.defausse.push(id);tousSavent(e,id)}
// échange des cartes aux places ks contre la carte tenue
function echanger(e,qui,ks){
 const p=e.J[qui],a=e.att,de=a.de,id=a.id;
 const choisies=ks.map(k=>p.v[k]),vals=choisies.map(c=>val(e,c.id));
 const normales=vals.filter(v=>v!==13);
 const bon=normales.every(v=>v===normales[0]);
 const neuve={id,up:de==='defausse'};
 if(bon){
  const place=Math.min(...ks);
  p.v=p.v.filter((_,k)=>!ks.includes(k));p.v.splice(place,0,neuve);
  choisies.forEach(c=>jeter(e,c.id));
  noter(e,p.nom+(ks.length>1?' se débarrasse de '+ks.length+' cartes : ':' échange une carte : ')+vals.join(', ')+'.')}
 else{
  choisies.forEach(c=>tousSavent(e,c.id));p.v.push(neuve);
  noter(e,p.nom+' se trompe ('+vals.join(', ')+') et garde tout.');
  if(ks.length>=3&&e.pioche.length){p.v.push({id:e.pioche.pop(),up:false});noter(e,p.nom+' pioche une carte de pénalité.')}}
 if(de==='pioche')savoir(e,qui,id);
 finTour(e)}

export function agir(e,x){
 if(!x||typeof x!=='object')return false;
 if(e.phase==='regard'){
  const i=x.qui,ks=x.ks;
  if(x.a!=='regard'||!Number.isInteger(i)||!e.J[i]||e.prets[i]||!Array.isArray(ks)||ks.length!==2||ks[0]===ks[1]||!ks.every(k=>Number.isInteger(k)&&k>=0&&k<5))return false;
  montrerA(e,i,ks.map(k=>[i,k]));e.prets[i]=true;e.seq++;commencer(e);return true}
 if(e.phase!=='jeu'||!e.att)return false;
 const a=e.att,qui=a.qui,p=e.J[qui];
 const place=k=>Number.isInteger(k)&&k>=0&&k<p.v.length;
 if(a.t==='tour'){
  if(x.a==='vote'){if(!peutVoter(e,qui))return false;
   e.secret[qui]=null;e.appel=qui;e.restant=e.J.length-1;noter(e,'🗳 '+p.nom+' appelle au vote : encore un tour pour les autres.');
   tour(e,(qui+1)%e.J.length);return true}
  if(x.a==='confidente'){if(a.confidente||!visible(e,2,qui)||!place(x.k)||p.v[x.k].up||amu(e,p.v[x.k]))return false;
   a.confidente=true;montrerA(e,qui,[[qui,x.k]]);noter(e,p.nom+' consulte la Confidente.');e.seq++;return true}
  if(x.a==='amulette'){if(e.amulette!==qui||e.amuSur!==null||!place(x.k))return false;
   e.amuSur=p.v[x.k].id;a.amulette=true;noter(e,p.nom+' pose l’amulette d’argent.');e.seq++;return true}
  if(x.a==='pioche'){e.secret[qui]=null;
   const deux=visible(e,4,qui)&&e.pioche.length>1,ids=e.pioche.splice(-(deux?2:1));
   ids.forEach(id=>savoir(e,qui,id));
   e.att={qui,de:'pioche',...(deux?{t:'choix',ids}:{t:'carte',id:ids[0]})};
   noter(e,p.nom+' pioche'+(deux?' deux cartes (Chapardeur).':'.'));e.seq++;return true}
  if(x.a==='prendre'){if(!e.defausse.length)return false;e.secret[qui]=null;
   e.att={qui,t:'carte',de:'defausse',id:e.defausse.pop()};noter(e,p.nom+' prend le '+val(e,e.att.id)+' de la défausse.');e.seq++;return true}
  return false}
 if(a.t==='choix'){
  if(x.a!=='choisir'||![0,1].includes(x.n))return false;
  e.pioche.unshift(a.ids[1-x.n]);e.att={qui,t:'carte',de:'pioche',id:a.ids[x.n]};e.seq++;return true}
 if(a.t==='carte'){
  if(x.a==='echanger'){const ks=x.ks;
   if(!Array.isArray(ks)||!ks.length||new Set(ks).size!==ks.length||!ks.every(k=>place(k)&&!amu(e,p.v[k])))return false;
   echanger(e,qui,ks);return true}
  if(x.a==='jeter'){if(a.de!=='pioche')return false;
   const v=val(e,a.id);jeter(e,a.id);
   if(x.pouvoir&&v>=5&&v<=12&&(v!==11||e.pioche.length)){e.att={qui,t:'pouvoir',v};noter(e,p.nom+' utilise : '+NOMS[v]+' ('+v+').');e.seq++;return true}
   noter(e,p.nom+' défausse un '+v+'.');finTour(e);return true}
  return false}
 // pouvoirs 5 à 12
 if(x.a==='passer'){finTour(e);return true}
 if(x.a!=='cibles'||!Array.isArray(x.c)||!x.c.every(c=>Array.isArray(c)&&Number.isInteger(c[0])&&Number.isInteger(c[1])&&visable(e,qui,c[0],c[1])))return false;
 const c=x.c,carte=([j,k])=>e.J[j].v[k],mien=t=>t[0]===qui,autre=t=>t[0]!==qui,n=c.length,v=a.v;
 if(v===5){if(n!==1||!mien(c[0])||carte(c[0]).up)return false;carte(c[0]).up=true;tousSavent(e,carte(c[0]).id);
  noter(e,p.nom+' montre son '+val(e,carte(c[0]).id)+'.')}
 else if(v===6){if(n!==1||carte(c[0]).up)return false;carte(c[0]).up=true;tousSavent(e,carte(c[0]).id);
  noter(e,p.nom+' retourne un '+val(e,carte(c[0]).id)+' chez '+(mien(c[0])?'lui':e.J[c[0][0]].nom)+'.')}
 else if(v===7){if(n<1||n>2||!c.every(mien)||(n===2&&c[0][1]===c[1][1]))return false;montrerA(e,qui,c);noter(e,p.nom+' regarde '+n+' de ses cartes.')}
 else if(v===8){if(n!==1||!autre(c[0]))return false;montrerA(e,qui,c);noter(e,p.nom+' regarde une carte de '+e.J[c[0][0]].nom+'.')}
 else if(v===9){if(n<1||n>2||(n===2&&mien(c[0])===mien(c[1])))return false;montrerA(e,qui,c);noter(e,p.nom+' consulte la Voyante.')}
 else if(v===10){if(n!==1||!carte(c[0]).up)return false;carte(c[0]).up=false;noter(e,p.nom+' recache le '+val(e,carte(c[0]).id)+' '+(mien(c[0])?'de son village':'de '+e.J[c[0][0]].nom)+'.')}
 else if(v===11){if(n!==1||!e.pioche.length)return false;
  const cible=carte(c[0]),neuve=e.pioche.pop(),j=c[0][0],k=c[0][1];
  e.J[j].v[k]={id:neuve,up:false};jeter(e,cible.id);savoir(e,qui,neuve);
  montrerA(e,qui,[[j,k]]);
  noter(e,p.nom+' (Sorcière) remplace une carte '+(j===qui?'de son village':'de '+e.J[j].nom)+' par celle de la pioche : le '+val(e,cible.id)+' part.')}
 else if(v===12){if(n!==2||mien(c[0])===mien(c[1]))return false;
  const [m,o]=mien(c[0])?[c[0],c[1]]:[c[1],c[0]];
  const A=carte(m),B=carte(o);e.J[m[0]].v[m[1]]=B;e.J[o[0]].v[o[1]]=A;
  noter(e,p.nom+' échange une carte avec '+e.J[o[0]].nom+'.')}
 finTour(e);return true}

// ——— joueurs virtuels (niveau 1 facile, 2 normal, 3 difficile) ———
const MOY=6.6;
export function ordi(e){
 const a=e.att,qui=a.qui,p=e.J[qui],niv=p.niv||e.niveau||2;
 // le joueur facile oublie souvent ce qu'il a vu (toujours les mêmes cartes, pas au hasard à chaque coup)
 const sait=c=>c.up||(e.connu[qui].includes(c.id)&&!(niv===1&&(c.id*7+e.manche)%6<1));
 const est=c=>sait(c)?val(e,c.id):MOY;
 const miennes=p.v.map((c,k)=>({c,k,v:est(c),s:sait(c)})).filter(m=>!amu(e,m.c));
 const somme=p.v.reduce((s,c)=>s+est(c),0);
 const autres=e.J.flatMap((q,j)=>j===qui?[]:q.v.map((c,k)=>({j,k,c,v:est(c),s:sait(c)})).filter(o=>!protegee(e,o.j,o.k)));
 // meilleur échange pour une carte de valeur v : un groupe de cartes égales, sinon la plus forte
 const meilleur=v=>{let m=null;
  const essayer=(ks,vals)=>{const gain=vals.reduce((s,x)=>s+x,0)-v+(ks.length-1)*(niv===1?1:3);if(!m||gain>m.gain)m={ks,gain}};
  miennes.forEach(x=>essayer([x.k],[x.v]));
  {const g={};miennes.filter(x=>x.s&&x.v!==13).forEach(x=>(g[x.v]??=[]).push(x));
   const sosies=miennes.filter(x=>x.s&&x.v===13);
   Object.values(g).forEach(l=>{const t=l.concat(sosies);if(t.length>1)essayer(t.map(x=>x.k),t.map(x=>x.v))})}
  return m};
 const haut=(l)=>[...l].sort((x,y)=>y.v-x.v)[0],bas=l=>[...l].sort((x,y)=>x.v-y.v)[0];
 if(a.t==='choix'){return {a:'choisir',n:val(e,a.ids[0])<=val(e,a.ids[1])?0:1}}
 if(a.t==='tour'){
  if(e.amulette===qui&&e.amuSur===null){const b=bas(miennes.filter(m=>m.s));if(b&&b.v<=3)return {a:'amulette',k:b.k}}
  if(peutVoter(e,qui)){
   const seuil=[0,11,10,8][niv]+(4-p.v.length)*(niv===3?2:0),inconnues=p.v.filter(c=>!sait(c)).length;
   if(somme<=seuil&&(niv<3||inconnues<=1))return {a:'vote'}}
  if(!a.confidente&&visible(e,2,qui)){const i=miennes.find(m=>!m.s);if(i)return {a:'confidente',k:i.k}}
  if(e.defausse.length){const v=val(e,e.defausse.at(-1)),m=meilleur(v);if(m&&v<=4&&m.gain>=2)return {a:'prendre'}}
  return {a:'pioche'}}
 if(a.t==='carte'){
  const v=val(e,a.id),m=meilleur(v);
  if(a.de==='defausse')return {a:'echanger',ks:m?m.ks:[miennes[0].k]};
  if(m&&m.gain>(v>=5&&v<=12?2.5:.5))return {a:'echanger',ks:m.ks};
  return {a:'jeter',pouvoir:v>=5&&v<=12&&!(niv===1&&Math.random()<.3)}}
 // pouvoirs
 const v=a.v,cibles=c=>c.length&&c.every(Boolean)?{a:'cibles',c:c.map(x=>[x.j??qui,x.k])}:{a:'passer'};
 const inc=miennes.filter(m=>!m.s),incA=autres.filter(o=>!o.s);
 if(v===5){const b=bas(miennes.filter(m=>m.s&&!m.c.up&&m.v>=2&&m.v<=4))||inc.find(m=>!m.c.up);return cibles(b?[b]:[])}
 if(v===6){const b=inc.find(m=>!m.c.up)||incA.find(o=>!o.c.up);return cibles(b?[b]:[])}
 if(v===7)return cibles(inc.slice(0,2));
 if(v===8)return cibles([incA[0]||autres.find(o=>!o.c.up)].filter(Boolean));
 if(v===9)return cibles([inc[0],incA[0]].filter(Boolean));
 if(v===10){const o=autres.find(o=>o.c.up&&o.v<=4);return cibles(o?[o]:[])}
 if(v===11){const h=haut(miennes);
  if(h&&h.v>=(niv===1?8:MOY))return cibles([h]);
  const o=bas(autres.filter(o=>o.s));return cibles(o&&o.v<=3?[o]:[])}
 if(v===12){const h=haut(miennes),o=bas(autres);return cibles(h&&o&&h.v-o.v>(niv===1?3.5:1.5)?[h,o]:[])}
 return {a:'passer'}}

const Moteur={NOMS,nouvelle,agir,ordi,suite,total,visible,protegee,peutVoter};
export default Moteur;
