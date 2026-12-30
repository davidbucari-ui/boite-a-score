// Règles de « Sept sans doublon » (façon Flip 7 : classique, ou option « Soif de vengeance »). Toutes les cartes sont visibles.
const Moteur=(()=>{
const ACTIONS=['A1','F4','SW','ST','DI'],MODS=['h','m2','m4','m6','m8','m10'];
const ACTIONS_C=['FR','F3','SC'],MODS_C=['p2','p4','p6','p8','p10','x2'];
const estNum=c=>c[0]==='n'||c==='u7'||c==='l13';
const val=c=>c==='u7'?7:c==='l13'?13:+c.slice(1);
const nom=c=>estNum(c)?(c==='u7'?'7 malchanceux':c==='l13'?'13 chanceux':String(val(c)))
 :{A1:'Encore une !',F4:'Quatre d\'affilée',SW:'Échange',ST:'Chipe',DI:'Jette',h:'÷2',FR:'Stop',F3:'Trois d\'affilée',SC:'Seconde chance',x2:'×2'}[c]||(c[0]==='p'?'+':'−')+c.slice(1);
function jeuNeuf(classique){const d=['n0','n1'];
 if(classique){for(let v=2;v<=12;v++)for(let i=0;i<v;i++)d.push('n'+v);ACTIONS_C.forEach(a=>d.push(a,a,a));return d.concat(MODS_C)}
 for(let v=2;v<=13;v++)for(let i=0;i<v;i++)d.push(v===7&&i===0?'u7':v===13&&i===0?'l13':'n'+v);
 ACTIONS.forEach(a=>d.push(a,a));return d.concat(MODS)}
const melanger=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const noter=(e,t)=>{e.seq++;e.journal.push(t);if(e.journal.length>12)e.journal.shift()};
const actif=p=>!p.bust&&!p.stay;
const cartes=p=>p.nums.concat(p.mods);
function nouvelle(noms,brutal,classique){const e={phase:'jeu',manche:1,classique:!!classique,brutal:!classique&&!!brutal,donneur:0,tour:0,pile:[],att:null,flip:null,seq:0,journal:[],pioche:melanger(jeuNeuf(classique)),defausse:[],gagnant:null,
 J:noms.map(([n,ia])=>({nom:n,ia:!!ia,total:0,nums:[],mods:[],stay:false,bust:false,manche:0}))};
 donner(e);avancer(e);return e}
// la pile se lit par la fin : on empile dans l'ordre inverse de l'exécution
function donner(e){const n=e.J.length;e.pile=[];for(let i=n;i>=1;i--)e.pile.push({t:'donne',k:(e.donneur+i)%n});e.tour=e.donneur;noter(e,'Manche '+e.manche+' : une carte chacun.')}
function tirer(e){if(!e.pioche.length){e.pioche=melanger(e.defausse);e.defausse=[]}return e.pioche.pop()}
function sauter(e,k){const p=e.J[k];p.bust=true;noter(e,p.nom+' saute : doublon !')}
function doublon(p){const n={};for(const c of p.nums){const v=val(c);n[v]=(n[v]||0)+1}
 return Object.entries(n).some(([v,q])=>q>(+v===13&&p.nums.includes('l13')?2:1))}
// après tout changement de la rangée de k : 7 malchanceux, doublon, sept cartes
function verifier(e,k,arrivee){const p=e.J[k];if(p.bust)return;
 if(arrivee==='u7'){e.defausse.push(...p.nums.filter(c=>c!=='u7'),...p.mods);p.nums=['u7'];p.mods=[];noter(e,p.nom+' tombe sur le 7 malchanceux et perd tout le reste.');return}
 if(doublon(p)){
  if(e.classique&&p.mods.includes('SC')){p.mods.splice(p.mods.indexOf('SC'),1);p.nums.splice(p.nums.lastIndexOf(arrivee),1);e.defausse.push('SC',arrivee);noter(e,p.nom+' utilise sa seconde chance.');return}
  return sauter(e,k)}
 if(p.nums.length>=7&&e.flip===null){e.flip=k;noter(e,p.nom+' a sept cartes !')}}
function recevoir(e,k,c){const p=e.J[k];
 if(!estNum(c)){
  // en classique, on garde pour soi ses bonus et sa première seconde chance
  if(e.classique&&(MODS_C.includes(c)||(c==='SC'&&!p.mods.includes('SC')))){p.mods.push(c);noter(e,p.nom+' reçoit : '+nom(c));return}
  e.pile.push({t:'jouer',c,k});return}
 p.nums.push(c);noter(e,p.nom+' reçoit : '+nom(c));verifier(e,k,c)}
// qui peut être visé par la carte c jouée par k
function cibles(e,c){
 if(e.classique){const l=e.J.map((p,i)=>i).filter(i=>actif(e.J[i]));return c==='SC'?l.filter(i=>!e.J[i].mods.includes('SC')):l}
 const v=e.J.map((p,i)=>i).filter(i=>!e.J[i].bust||(e.brutal&&MODS.includes(c)));
 if(c==='DI')return v.filter(i=>cartes(e.J[i]).length);return v}
function possible(e,c,k){
 if(c==='ST')return e.J.some((p,i)=>i!==k&&!p.bust&&cartes(p).length);
 if(c==='SW')return e.J.filter(p=>!p.bust&&cartes(p).length).length>1;
 return cibles(e,c).length>0}
function finie(e){return e.flip!==null||(!e.pile.length&&e.J.every(p=>!actif(p)))}
function avancer(e){
 while(!e.att&&e.phase==='jeu'){
  if(e.flip!==null)return conclure(e);
  const a=e.pile.pop();
  if(!a){
   if(e.J.every(p=>!actif(p)))return conclure(e);
   const n=e.J.length;for(let i=1;i<=n;i++){const k=(e.tour+i)%n;if(actif(e.J[k])){e.tour=k;e.att={t:'tour',qui:k};break}}
   return e}
  const p=a.k===undefined?null:e.J[a.k];
  if(a.t==='donne'){if(actif(p))recevoir(e,a.k,tirer(e))}
  else if(a.t==='prend'){if(!p.bust)recevoir(e,a.k,tirer(e))}
  else if(a.t==='reste'){if(!p.bust){p.stay=true}}
  else if(a.t==='quatre'){
   if(p.bust){e.defausse.push(...a.file);continue}
   if(a.reste){const c=tirer(e),b={...a,reste:a.reste-1};
    if(estNum(c)||(e.classique&&c!=='FR'&&c!=='F3')){e.pile.push(b);recevoir(e,a.k,c);if(p.bust){e.pile.pop();e.defausse.push(...b.file)}}
    else{b.file=a.file.concat(c);e.pile.push(b);noter(e,p.nom+' retourne : '+nom(c))}}
   else for(let i=a.file.length-1;i>=0;i--)e.pile.push({t:'jouer',c:a.file[i],k:a.k})}
  else if(a.t==='jouer'){
   // un joueur sauté ne joue plus les cartes qu'il avait en attente
   if(p.bust){e.defausse.push(a.c);continue}
   if(!possible(e,a.c,a.k)){e.defausse.push(a.c);noter(e,nom(a.c)+' : personne à viser, carte défaussée.');continue}
   e.att={t:a.c,qui:a.k}}
 }
 return e}
// réponse du joueur attendu ; rend false si le choix n'est pas permis
const rang=i=>Number.isInteger(i),paire=v=>v===undefined||(Array.isArray(v)&&rang(v[0])&&typeof v[1]==='string');
function agir(e,x){const a=e.att;if(!a||e.phase!=='jeu'||!x||!paire(x.de)||!paire(x.vers)||(x.cible!==undefined&&!rang(x.cible)))return false;const k=a.qui,p=e.J[k];
 const carteDe=([i,c])=>e.J[i]&&!e.J[i].bust&&cartes(e.J[i]).includes(c);
 const oter=(i,c)=>{const q=e.J[i],l=estNum(c)?q.nums:q.mods;l.splice(l.indexOf(c),1)};
 const mettre=(i,c)=>{(estNum(c)?e.J[i].nums:e.J[i].mods).push(c)};
 if(a.t==='tour'){
  if(x.a==='pioche'){e.att=null;e.pile.push({t:'prend',k})}
  else if(x.a==='reste'&&(e.classique?cartes(p).length:!p.nums.includes('n0'))){e.att=null;p.stay=true;noter(e,p.nom+' reste.')}
  else return false}
 else if(a.t==='bonus'){
  if(!e.J[x.cible])return false;
  e.att=null;return marquer(e,x.cible)}
 else if(a.t==='jeter'){
  if(!carteDe([k,x.carte]))return false;e.att=null;oter(k,x.carte);e.defausse.push(x.carte);noter(e,p.nom+' jette : '+nom(x.carte))}
 else if(a.t==='ST'){
  if(!x.de||x.de[0]===k||!carteDe(x.de))return false;const [i,c]=x.de;e.att=null;oter(i,c);mettre(k,c);e.defausse.push('ST');
  noter(e,p.nom+' chipe « '+nom(c)+' » à '+e.J[i].nom+'.');verifier(e,k,c)}
 else if(a.t==='SW'){
  if(!x.de||!x.vers||x.de[0]===x.vers[0]||!carteDe(x.de)||!carteDe(x.vers))return false;
  const [i,c]=x.de,[j,d]=x.vers;e.att=null;oter(i,c);oter(j,d);mettre(i,d);mettre(j,c);e.defausse.push('SW');
  noter(e,p.nom+' échange « '+nom(c)+' » ('+e.J[i].nom+') et « '+nom(d)+' » ('+e.J[j].nom+').');verifier(e,i,d);verifier(e,j,c)}
 else{
  if(!cibles(e,a.t).includes(x.cible))return false;const q=e.J[x.cible];e.att=null;
  noter(e,p.nom+' : '+nom(a.t)+' → '+q.nom);
  if(MODS.includes(a.t)||a.t==='SC')q.mods.push(a.t);
  else{e.defausse.push(a.t);
   if(a.t==='FR')q.stay=true;
   else if(a.t==='F3')e.pile.push({t:'quatre',k:x.cible,reste:3,file:[]});
   else if(a.t==='A1')e.pile.push({t:'reste',k:x.cible},{t:'prend',k:x.cible});
   else if(a.t==='F4')e.pile.push({t:'quatre',k:x.cible,reste:4,file:[]});
   else e.att={t:'jeter',qui:x.cible}}}
 avancer(e);return true}
function points(e,i){const p=e.J[i];let s=0;
 if(!p.bust){s=p.nums.reduce((t,c)=>t+val(c),0);if(!e.classique&&p.nums.includes('n0')&&e.flip!==i)s=0}
 if(e.classique){if(p.bust)return 0;if(p.mods.includes('x2'))s*=2;return p.mods.reduce((t,m)=>m[0]==='p'?t+ +m.slice(1):t,s)}
 if(p.bust&&!e.brutal)return 0;
 if(p.mods.includes('h'))s=Math.floor(s/2);
 p.mods.forEach(m=>{if(m!=='h')s-=+m.slice(1)});
 return e.brutal?s:Math.max(0,s)}
function conclure(e){
 // les cartes encore en attente retournent à la défausse
 e.pile.forEach(a=>{if(a.t==='jouer')e.defausse.push(a.c);if(a.t==='quatre')e.defausse.push(...a.file)});e.pile=[];
 if(e.flip!==null&&e.brutal){e.att={t:'bonus',qui:e.flip};return e}
 return marquer(e,e.flip)}
function marquer(e,cible){
 e.J.forEach((p,i)=>p.manche=points(e,i));
 if(e.flip!==null){if(cible===e.flip)e.J[e.flip].manche+=15;else e.J[cible].manche-=15}
 e.J.forEach(p=>p.total+=p.manche);
 const max=Math.max(...e.J.map(p=>p.total)),tete=e.J.map((p,i)=>i).filter(i=>e.J[i].total===max);
 e.att=null;
 if(max>=200&&tete.length===1){e.phase='fini';e.gagnant=tete[0];noter(e,e.J[tete[0]].nom+' gagne la partie avec '+max+' points !')}
 else{e.phase='fin_manche';noter(e,'Manche '+e.manche+' terminée.')}
 return e}
function suite(e){if(e.phase!=='fin_manche')return false;
 e.J.forEach(p=>{e.defausse.push(...p.nums,...p.mods);p.nums=[];p.mods=[];p.stay=false;p.bust=false});
 e.manche++;e.donneur=(e.donneur+1)%e.J.length;e.flip=null;e.att=null;e.phase='jeu';donner(e);avancer(e);return true}
// choix d'un ordinateur, selon le niveau : 1 facile, 2 normal, 3 difficile
function ordi(e){const n=(e.att&&e.J[e.att.qui].niv)||e.niveau||2;return n===1?facile(e):n===3?difficile(e):normal(e)}
const hasard=l=>l[Math.floor(Math.random()*l.length)];
function facile(e){const a=e.att,k=a.qui,p=e.J[k];
 if(a.t==='tour'){const force=(!e.classique&&p.nums.includes('n0'))||!cartes(p).length;return {a:force||p.nums.length<2||Math.random()<.5?'pioche':'reste'}}
 if(a.t==='jeter')return {carte:hasard(cartes(p))};
 const toutes=i=>cartes(e.J[i]).map(c=>[i,c]),ouverts=e.J.map((q,i)=>i).filter(i=>!e.J[i].bust);
 if(a.t==='ST')return {de:hasard(ouverts.filter(i=>i!==k).flatMap(toutes))};
 if(a.t==='SW'){const l=ouverts.flatMap(toutes),x=hasard(l);return {de:x,vers:hasard(l.filter(y=>y[0]!==x[0]))}}
 if(a.t==='bonus')return {cible:k};
 return {cible:hasard(cibles(e,a.t))}}
// chances de sauter en piochant, et gain moyen d'une carte chiffre, d'après les cartes restantes
function risque(e,p){const d=e.pioche.length?e.pioche:e.defausse;if(!d.length)return {saut:0,gain:6};
 const tenus=p.nums.map(val);let saut=0,somme=0,nb=0;
 for(const c of d){if(!estNum(c))continue;const v=val(c);
  if(c!=='u7'&&tenus.includes(v)&&!(v===13&&p.nums.includes('l13')&&tenus.filter(t=>t===13).length<2))saut++;else{somme+=v;nb++}}
 return {saut:saut/d.length,gain:nb?somme/nb:0}}
function difficile(e){const a=e.att,k=a.qui,p=e.J[k];
 if(a.t==='tour'){const s=points(e,k),{saut,gain}=risque(e,p);
  if((!e.classique&&p.nums.includes('n0'))||!cartes(p).length)return {a:'pioche'};
  if(p.mods.includes('SC'))return {a:'pioche'};
  if(p.total+s>=200)return {a:'reste'};
  const prime=p.nums.length===6?15:p.nums.length===5?5:0;
  return {a:(1-saut)*(gain+prime)>saut*s*1.05?'pioche':'reste'}}
 if(a.t==='F3'||a.t==='F4'){const l=cibles(e,a.t),adv=l.filter(i=>i!==k),moi=risque(e,p).saut;
  if(!adv.length||(moi<.08&&p.nums.length>=3&&l.includes(k)))return {cible:k};
  return {cible:adv.slice().sort((x,y)=>(risque(e,e.J[y]).saut+e.J[y].total/1000)-(risque(e,e.J[x]).saut+e.J[x].total/1000))[0]}}
 if(a.t==='FR'){const adv=cibles(e,a.t).filter(i=>i!==k);
  // on arrête tôt le rival le mieux placé qui a peu marqué ; seul en jeu, on encaisse
  if(!adv.length)return {cible:k};
  return {cible:adv.slice().sort((x,y)=>(e.J[y].total-3*points(e,y))-(e.J[x].total-3*points(e,x)))[0]}}
 return normal(e)}
function normal(e){const a=e.att,k=a.qui,p=e.J[k];
 const autres=e.J.map((q,i)=>i).filter(i=>i!==k),mene=l=>l.slice().sort((x,y)=>e.J[y].total-e.J[x].total)[0];
 const toutes=i=>cartes(e.J[i]).map(c=>[i,c]),gene=(i,c)=>estNum(c)&&doublon({nums:e.J[i].nums.concat(c)});
 const poids=c=>estNum(c)?(c==='n0'?-20:c==='u7'?-10:val(c)):c==='h'?-15:-+c.slice(1);
 if(a.t==='tour'){const s=points(e,k),sur=p.mods.includes('SC');return {a:(!e.classique&&p.nums.includes('n0'))||p.nums.length<3||(s<(sur?40:26)&&p.nums.length<(sur?6:5))?'pioche':'reste'}}
 if(e.classique){const l=cibles(e,a.t),adv=l.filter(i=>i!==k);
  if(!adv.length)return {cible:l[0]};
  if(a.t==='SC')return {cible:adv.slice().sort((x,y)=>e.J[x].total-e.J[y].total)[0]};
  if(a.t==='F3')return {cible:adv.slice().sort((x,y)=>e.J[y].nums.length-e.J[x].nums.length)[0]};
  return {cible:mene(adv)}}
 if(a.t==='bonus'){const t=mene(autres);return {cible:e.J[t].total+e.J[t].manche>e.J[k].total+25?t:k}}
 if(a.t==='jeter')return {carte:cartes(p).slice().sort((x,y)=>poids(x)-poids(y))[0]};
 if(a.t==='ST'){const l=autres.filter(i=>!e.J[i].bust).flatMap(toutes);const bon=l.filter(([,c])=>!gene(k,c)).sort((x,y)=>poids(y[1])-poids(x[1]));return {de:bon[0]||l[0]}}
 if(a.t==='SW'){const l=e.J.flatMap((q,i)=>q.bust?[]:toutes(i));let mieux=null,score=-1e9;
  for(const x of l)for(const y of l){if(x[0]>=y[0])continue;
   // gain pour moi (ou tort fait à l'autre) si x et y changent de place
   const d=(m,n)=>(m[0]===k?poids(n[1])-poids(m[1]):-(poids(n[1])-poids(m[1]))/2),s=d(x,y)+d(y,x)-(x[0]===k&&gene(k,y[1])?99:0)-(y[0]===k&&gene(k,x[1])?99:0);
   if(s>score){score=s;mieux={de:x,vers:y}}}
  return mieux}
 const c=cibles(e,a.t),adv=c.filter(i=>i!==k),actifs=adv.filter(i=>actif(e.J[i]));
 return {cible:adv.length?mene(actifs.length?actifs:adv):k}}
const total=e=>e.pioche.length+e.defausse.length+e.J.reduce((t,p)=>t+p.nums.length+p.mods.length,0)
 +e.pile.reduce((t,a)=>t+(a.t==='jouer'?1:a.t==='quatre'?a.file.length:0),0)+(e.att&&[...ACTIONS,...MODS,...ACTIONS_C].includes(e.att.t)?1:0);
return {nouvelle,agir,suite,ordi,points,cibles,cartes,val,nom,estNum,total,MODS};
})();
export default Moteur;
