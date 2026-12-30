// Bouton « Garder cette partie » ajouté au bas de chaque compteur.
(()=>{
const moi=document.currentScript,jeu=moi.dataset.jeu,L=Famille.lire;
const petit=['skyjo','skyjo-action','6-qui-prend']; // le plus petit total gagne
const CLES={'skyjo':'boite:skyjo','skyjo-action':'boite:skyjo-action','skipbo':'boite:skipbo','uno':'boite:uno','uno-flip':'boite:uno-flip','6-qui-prend':'sixquiprend','flip7':'flip7v'};
// rend {cle, scores:[[nom,total]]} ; cle reconnaît la même partie pour la mettre à jour au lieu de la doubler
function partie(){
 if(jeu==='yahtzee'){
  const p=[...parties].filter(p=>p.scores.some(s=>Object.keys(s).length)).sort((a,b)=>b.maj-a.maj)[0];
  return p&&{cle:p.id,scores:p.joueurs.map((n,j)=>[n,totalGeneral(p,j)])}}
 if(jeu==='3000'){
  const d=L('les3000:v1',null);if(!d||!d.players||!d.players.some(p=>p.score))return;
  const noms=d.players.map(p=>p.name),avant=L('boite:suivi:3000',null),s=d.players.map(p=>p.score);
  // nouvelle partie si les joueurs changent, si un total redescend à zéro ou après une victoire déjà gardée
  const suite=avant&&JSON.stringify(avant.noms)===JSON.stringify(noms)&&!avant.fini&&s.some((v,i)=>v>=avant.s[i]&&v>0);
  const cle=suite?avant.cle:Date.now().toString(36);Famille.ecrire('boite:suivi:3000',{noms,s,cle,fini:d.phase==='win'});
  return {cle,scores:d.players.map(p=>[p.name,p.score])}}
 const d=L(CLES[jeu],null);if(!d||!d.rounds||!d.rounds.length)return;
 const scores=d.players.map((p,i)=>jeu==='flip7'?[p.name??p,d.rounds.reduce((a,r)=>a+(r[i]||0),0)]:[p.name,d.rounds.reduce((a,r)=>a+(r[p.id]||0),0)]);
 const empreinte=JSON.stringify([scores.map(x=>x[0]),d.rounds[0]]),avant=L('boite:suivi:'+jeu,null);
 const cle=avant&&avant.empreinte===empreinte?avant.cle:Date.now().toString(36)+Math.random().toString(36).slice(2,6);
 Famille.ecrire('boite:suivi:'+jeu,{empreinte,cle});
 return {cle,scores}}
const z=document.createElement('div');z.style.cssText=(jeu==='yahtzee'?'color:#dbe8ff;':'')+'max-width:560px;margin:18px auto;padding:0 12px;text-align:center';
const b=document.createElement('button');b.type='button';b.textContent='📒 Garder cette partie dans l\'historique';
b.style.cssText='width:100%;min-height:48px;border-radius:999px;border:2px solid currentColor;background:transparent;color:inherit;font:700 1rem system-ui,sans-serif;cursor:pointer';
const m=document.createElement('p');m.setAttribute('role','status');m.style.cssText='font:.9rem system-ui,sans-serif;margin:8px 0';
z.append(b,m);(document.getElementById('ecran-accueil')||document.body).append(z);
b.onclick=async()=>{const p=partie();
 if(!p){m.textContent='Aucune manche à garder pour le moment.';return}
 const bon=(petit.includes(jeu)?Math.min:Math.max)(...p.scores.map(x=>x[1]));
 Famille.garder({id:jeu+'-'+p.cle,jeu,quand:new Date().toISOString(),joueurs:p.scores.map(([nom,score])=>({nom:String(nom).slice(0,30),score,gagne:score===bon}))});
 m.textContent='Partie gardée.';
 if(!Famille.code()){m.textContent='Partie gardée sur cet appareil. Pour la voir ailleurs, créez le code de famille dans « Historique en famille ».';return}
 try{await Famille.synchroniser();m.textContent='Partie gardée et partagée avec la famille.'}catch(e){m.textContent=e.message}};
})();
