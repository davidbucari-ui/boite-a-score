// Petits sons des jeux à l'écran, fabriqués par le navigateur (aucun fichier audio).
(()=>{
const K='boite:son';let muet=false,ctx=null,dernier='';
try{muet=localStorage.getItem(K)==='0'}catch(e){}
function audio(){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;ctx=ctx||new C();if(ctx.state==='suspended')ctx.resume();return ctx}
// une note : fréquence, départ, durée, forme, volume, fréquence d'arrivée
function note(f,t,d,forme='sine',v=.18,vers){const c=ctx,o=c.createOscillator(),g=c.createGain(),a=c.currentTime+t;
 o.type=forme;o.frequency.setValueAtTime(f,a);if(vers)o.frequency.exponentialRampToValueAtTime(vers,a+d);
 g.gain.setValueAtTime(.0001,a);g.gain.exponentialRampToValueAtTime(v,a+.01);g.gain.exponentialRampToValueAtTime(.0001,a+d);
 o.connect(g).connect(c.destination);o.start(a);o.stop(a+d+.02)}
// un souffle bref : la carte qui claque sur le tapis
function carte(){const c=ctx,n=Math.floor(c.sampleRate*.09),b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);
 for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3);
 const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=b;f.type='bandpass';f.frequency.value=2200;f.Q.value=.7;g.gain.value=.5;
 s.connect(f).connect(g).connect(c.destination);s.start()}
const SONS={
 carte,
 touche:()=>note(900,0,.05,'triangle',.08),
 vous:()=>{note(660,.12,.14);note(990,.26,.22)},
 aie:()=>{note(300,0,.25,'sawtooth',.12,180);note(180,.2,.35,'sawtooth',.12,90)},
 bravo:()=>[784,988,1175].forEach((f,i)=>note(f,i*.08,.2,'triangle')),
 manche:()=>{note(523,0,.18,'triangle');note(392,.18,.3,'triangle')},
 victoire:()=>[523,659,784,1047,784,1047].forEach((f,i)=>note(f,i*.13,i===5?.5:.16,'triangle',.2))
};
function jouer(n){if(muet||document.hidden||!audio())return;SONS[n]()}
// le son est choisi d'après la phrase que le jeu affiche
const choisir=t=>/gagn|Victoire/i.test(t)?'victoire':/saute|doublon|ramasse \d|oublié|pioche \d|malchanceux/i.test(t)?'aie'
 :/sept cartes|Plus qu['’]une/i.test(t)?'bravo':/[Àà] vous|[Cc]hoisissez une carte|ramassez-vous/.test(t)?'vous'
 :/terminée/.test(t)?'manche':/pose|joue|reçoit|pioche|retourne|chipe|échange|jette|révélées/i.test(t)?'carte':'';
function annoncer(t){if(!t||t===dernier)return;dernier=t;const n=choisir(t);if(n)jouer(n)}
function ecouter(){
 const msg=document.getElementById('msg'),journal=document.getElementById('journal');
 if(msg)new MutationObserver(()=>annoncer(msg.textContent.trim())).observe(msg,{childList:true,characterData:true,subtree:true});
 // « Sept sans doublon » raconte les coups des autres dans son journal
 if(journal){let vu='';new MutationObserver(()=>{const t=journal.firstElementChild?.textContent||'';if(t&&t!==vu){vu=t;const n=choisir(t);if(n&&n!=='vous')jouer(n)}}).observe(journal,{childList:true})}
 const b=document.createElement('button');b.type='button';b.id='son';
 b.style.cssText='position:absolute;top:18px;right:18px;width:44px;height:44px;min-height:0;padding:0;border-radius:50%;border:0;background:#00000040;color:#fff;font-size:1.2rem;line-height:1;z-index:5';
 const peindre=()=>{b.textContent=muet?'🔇':'🔊';b.setAttribute('aria-label',muet?'Remettre le son':'Couper le son');b.setAttribute('aria-pressed',muet)};
 b.onclick=()=>{muet=!muet;try{localStorage.setItem(K,muet?'0':'1')}catch(e){}peindre();jouer('vous')};
 peindre();document.body.append(b);
 const titre=document.querySelector('h1');if(titre)titre.style.paddingInline='56px'}
// les navigateurs n'autorisent le son qu'après un premier toucher
addEventListener('pointerdown',e=>{if(!muet)audio();if(e.target.closest?.('button.carte,#pioche'))jouer('touche')},true);
window.Son={jouer,choisir};
ecouter();
})();
