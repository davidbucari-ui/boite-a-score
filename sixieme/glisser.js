// Glisser une carte de la main vers le tapis pour la jouer (souris et doigt).
(()=>{
const main=document.getElementById('main'),tapis=document.getElementById('rangs'),jouer=document.getElementById('jouer');
const st=document.createElement('style');
st.textContent='#main .carte{touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;cursor:grab}.fantome{position:fixed;z-index:9;margin:0;pointer-events:none;transform:rotate(4deg) scale(1.12);box-shadow:0 12px 24px #0008!important}#main .carte.parti{opacity:.3}#rangs.cible{outline:4px dashed #ffb300;outline-offset:3px;border-radius:14px}';
document.head.append(st);
let d=null;
const dessus=e=>{const r=tapis.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom};
function fin(){if(d){d.f&&d.f.remove();d.c.classList.remove('parti')}tapis.classList.remove('cible');d=null}
main.addEventListener('pointerdown',e=>{const c=e.target.closest('.carte');if(!c||c.disabled||e.button)return;fin();
 d={c,n:c.dataset.id||c.querySelector('.num').textContent,id:e.pointerId,x:e.clientX,y:e.clientY}});
addEventListener('pointermove',e=>{if(!d||e.pointerId!==d.id)return;
 if(!d.f){if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<8)return;
  const r=d.c.getBoundingClientRect();d.f=d.c.cloneNode(true);d.f.classList.add('fantome');d.f.classList.remove('sel');
  d.f.style.width=r.width+'px';d.f.style.maxWidth=r.width+'px';document.body.append(d.f);d.c.classList.add('parti')}
 d.f.style.left=e.clientX-d.f.offsetWidth/2+'px';d.f.style.top=e.clientY-d.f.offsetHeight*.7+'px';
 tapis.classList.toggle('cible',dessus(e))});
addEventListener('pointerup',e=>{if(!d||e.pointerId!==d.id)return;
 const pose=d.f&&dessus(e),n=d.n,src=d.c;fin();if(!pose||jouer.hidden)return;
 // la main a pu être redessinée pendant le geste : on retrouve la carte par son numéro
 const c=(main.dataset.multi&&main.contains(src))?src:[...main.querySelectorAll('.carte')].find(x=>(x.dataset.id||x.querySelector('.num').textContent)===n);
 if(c&&!c.disabled){if(!(main.dataset.multi&&c.classList.contains('sel')))c.click();jouer.click()}});
addEventListener('pointercancel',fin);
})();
