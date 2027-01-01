// Arbitre en ligne de « Gare aux loups » : les cartes cachées restent ici, chaque écran ne reçoit que ce que son joueur a le droit de voir.
import M from './moteur.js';
const URL_=Deno.env.get('SUPABASE_URL')!,CLE=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const CORS={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS'};
class Refus extends Error{}
async function rpc(f:string,args:unknown){const r=await fetch(URL_+'/rest/v1/rpc/'+f,{method:'POST',headers:{apikey:CLE,Authorization:'Bearer '+CLE,'Content-Type':'application/json'},body:JSON.stringify(args)});
 if(!r.ok)throw new Error(await r.text());const t=await r.text();return t?JSON.parse(t):null}
const nomPropre=(n:unknown)=>{const s=String(n??'').trim().slice(0,14);if(!s)throw new Refus('Choisissez un prénom.');return s};
const code5=()=>[...crypto.getRandomValues(new Uint8Array(5))].map(b=>'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[b%31]).join('');
function vue(code:string,d:any,moi:number,version:number){const e=d.e;
 const fin=e&&(e.phase==='fin_manche'||e.phase==='fini'),a=e?.att,aMoi=a&&a.qui===moi;
 const val=(id:number)=>e.val[id];
 return {code,version,moi,hote:moi===0,attente:e?Date.now()-d.t:0,
  inscrits:d.joueurs.map((j:any)=>({nom:j.nom,ia:j.ia})),
  partie:e&&{phase:e.phase,manche:e.manche,seq:e.seq,gagnant:e.gagnant,appel:e.appel,journal:e.journal,pioche:e.pioche.length,
   dessus:e.pioche.length&&M.visible(e,1)?val(e.pioche[e.pioche.length-1]):null,
   defausse:e.defausse.length?val(e.defausse[e.defausse.length-1]):null,
   prets:e.prets,debut:e.debut,
   att:a&&{qui:a.qui,t:a.t,de:a.de,pouvoir:a.v,confidente:!!a.confidente,
    carte:a.t==='carte'&&(aMoi||a.de==='defausse')?val(a.id):null,
    choix:a.t==='choix'&&aMoi?a.ids.map(val):null},
   moi:{vote:e.phase==='jeu'&&!!aMoi&&M.peutVoter(e,moi),confidente:M.visible(e,2,moi),
    amulette:e.amulette===moi&&e.amuSur===null,secret:e.secret[moi]},
   J:e.J.map((p:any,i:number)=>({nom:p.nom,ia:p.ia,total:p.total,manche:p.manche,
    v:p.v.map((c:any,k:number)=>({up:c.up,amu:c.id===e.amuSur,protege:M.protegee(e,i,k),v:c.up||fin?val(c.id):null}))}))}}}
async function traiter(b:any){
 const jeton=typeof b.jeton==='string'?b.jeton:'';
 if(b.op==='creer'){const nouveau=crypto.randomUUID(),code=code5();
  const d={joueurs:[{nom:nomPropre(b.nom),jeton:nouveau,ia:false}],e:null,t:Date.now()};
  if(!await rpc('village_creer',{p_code:code,p_doc:d}))throw new Refus('Trop de salons ouverts, réessayez plus tard.');
  return {jeton:nouveau,...vue(code,d,0,1)}}
 const code=String(b.code??'').toUpperCase().slice(0,5);
 for(let essai=0;essai<4;essai++){
  const s=await rpc('village_lire',{p_code:code});if(!s)throw new Refus('Salon introuvable.');
  const d=s.doc;let moi=d.joueurs.findIndex((j:any)=>j.jeton===jeton),change=false,nouveau:string|undefined;
  if(b.op==='rejoindre'&&moi<0){
   if(d.e)throw new Refus('La partie a déjà commencé.');if(d.joueurs.length>=4)throw new Refus('Salon complet (4 joueurs).');
   const nom=nomPropre(b.nom);if(d.joueurs.some((j:any)=>j.nom.toLowerCase()===nom.toLowerCase()))throw new Refus('Ce prénom est déjà pris.');
   nouveau=crypto.randomUUID();d.joueurs.push({nom,jeton:nouveau,ia:false});moi=d.joueurs.length-1;change=true}
  if(moi<0)throw new Refus('Vous ne faites pas partie de ce salon.');
  const host=()=>{if(moi!==0)throw new Refus('Seul le créateur du salon peut faire cela.')};
  if(b.op==='ordi'){host();if(d.e||d.joueurs.length>=4)throw new Refus('Impossible d’ajouter un joueur.');
   const n=['Robot Léon','Robot Zoé','Robot Max','Robot Lili','Robot Gus','Robot Nina'].find(x=>!d.joueurs.some((j:any)=>j.nom===x));
   if(!n)throw new Refus('Pas plus de robots.');d.joueurs.push({nom:n,jeton:null,ia:true});change=true}
  else if(b.op==='demarrer'){host();if(d.joueurs.length<2)throw new Refus('Il faut au moins 2 joueurs.');
   if(d.e&&d.e.phase!=='fini')throw new Refus('La partie est en cours.');
   if([1,2,3].includes(b.niveau))d.niveau=b.niveau;
   d.e=M.nouvelle(d.joueurs.map((j:any)=>[j.nom,j.ia]));d.e.niveau=d.niveau||2;change=true}
  else if(b.op==='jouer'){const e=d.e;const refus=()=>new Refus('Ce coup n’est pas possible.');
   if(!e||!b.x||typeof b.x!=='object')throw refus();
   if(e.phase!=='regard'&&(!e.att||e.att.qui!==moi||b.seq!==e.seq))throw refus();
   if(!M.agir(e,{...b.x,qui:moi}))throw refus();change=true}
  else if(b.op==='suite'){if(d.e&&d.e.phase==='fin_manche'&&b.manche===d.e.manche)change=M.suite(d.e)}
  else if(b.op==='relais'){host();const e=d.e;
   if(!e||Date.now()-d.t<20000)throw new Refus('Laissez-lui encore un peu de temps.');
   if(e.phase==='regard'){e.prets.forEach((p:boolean,i:number)=>{if(!p&&i!==0){M.agir(e,{a:'regard',qui:i,ks:[0,1]});change=true}})}
   else{const k=e.att?.qui;if(k===undefined||k===0)throw new Refus('Laissez-lui encore un peu de temps.');
    e.J[k].ia=true;d.joueurs[k].ia=true;change=true}}
  else if(b.op==='etat'){const e=d.e;
   // un robot joue un seul coup à la fois, pour que chacun voie ce qui se passe
   if(e?.phase==='jeu'&&e.att&&e.J[e.att.qui].ia&&Date.now()-d.t>1400)change=M.agir(e,M.ordi(e))}
  let version=s.version;
  if(change){if(b.op!=='rejoindre'&&b.op!=='ordi')d.t=Date.now();
   if(!await rpc('village_ecrire',{p_code:code,p_version:s.version,p_doc:d}))continue;version++}
  return {...(nouveau?{jeton:nouveau}:{}),...vue(code,d,moi,version)}}
 throw new Refus('Le salon est très occupé, réessayez.')}
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response(null,{headers:CORS});
 const rep=(o:unknown,status=200)=>new Response(JSON.stringify(o),{status,headers:{...CORS,'Content-Type':'application/json'}});
 try{const t=await req.text();if(t.length>2000)return rep({message:'Demande trop longue.'},400);return rep(await traiter(JSON.parse(t)))}
 catch(x){if(x instanceof Refus)return rep({message:x.message},400);console.error(x);return rep({message:'Erreur du serveur.'},500)}
});
