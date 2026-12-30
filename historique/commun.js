// Historique de famille : gardé sur l'appareil, partagé entre appareils avec un code de famille.
const Famille=(()=>{
 const API='https://fjueoqoyiuegetivluoi.supabase.co/rest/v1/rpc/',CLE='sb_publishable_Ts0EdJYBzyTDm-M-zm6uGA_vbsx_Ryv';
 const lire=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
 const ecrire=(k,v)=>{try{v===null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
 const code=()=>lire('boite:famille',null),parties=()=>lire('boite:parties',[]);
 async function rpc(f,args){
  let r;try{r=await fetch(API+f,{method:'POST',headers:{apikey:CLE,'Content-Type':'application/json'},body:JSON.stringify(args)})}
  catch(e){throw new Error('Pas de connexion : la partie reste sur cet appareil pour le moment.')}
  const t=await r.text(),d=t?JSON.parse(t):null;
  if(!r.ok)throw new Error(d&&d.message||'Erreur du serveur.');return d}
 // envoie ce qui ne l'est pas encore, puis reprend la liste commune
 async function synchroniser(){const c=code();if(!c)return;
  for(const p of parties().filter(p=>!p.envoyee)){
   await rpc('fh_ajouter',{p_code:c,p_id:p.id,p_jeu:p.jeu,p_quand:p.quand,p_joueurs:p.joueurs});
   ecrire('boite:parties',parties().map(x=>x.id===p.id&&x.quand===p.quand?{...x,envoyee:true}:x))}
  const d=await rpc('fh_lister',{p_code:c});
  if(code()!==c)return;
  const attente=parties().filter(p=>!p.envoyee),ids=new Set(attente.map(p=>p.id));
  ecrire('boite:parties',[...attente,...d.filter(p=>!ids.has(p.id)).map(p=>({...p,envoyee:true}))].sort((a,b)=>Date.parse(b.quand)-Date.parse(a.quand)))}
 function garder(p){ecrire('boite:parties',[{...p,envoyee:false},...parties().filter(x=>x.id!==p.id)])}
 async function supprimer(id){if(code())await rpc('fh_supprimer',{p_code:code(),p_id:id});ecrire('boite:parties',parties().filter(p=>p.id!==id))}
 async function creer(){ecrire('boite:famille',await rpc('fh_creer',{}));await synchroniser()}
 async function rejoindre(c){c=c.trim().toUpperCase();await rpc('fh_lister',{p_code:c});ecrire('boite:famille',c);await synchroniser()}
 return {code,parties,garder,supprimer,synchroniser,creer,rejoindre,quitter:()=>ecrire('boite:famille',null),lire,ecrire};
})();
