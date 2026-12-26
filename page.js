{
const $=i=>document.getElementById(i), root=document.documentElement, P=SALON.places, calm=matchMedia('(prefers-reduced-motion:reduce)');
let lang=(()=>{try{const l=localStorage.getItem('langue');if(l)return l}catch{}return (navigator.language||'en').startsWith('fr')?'fr':'en'})();
const L=()=>lang==='fr'?1:0, cap=s=>s.replace(/^(\s*)(\S)/,(m,a,b)=>a+b.toUpperCase());
const etat={}; for(const k in P) etat[k]=P[k].slots.map(()=>0);
let ici='rocs', dernier=null;

/* ---------- where we are: kept in the address, so a painting can be shared */
const nom=k=>[k,...P[k].slots.map((s,i)=>s.o[etat[k][i]].id)].join('-'), fichier=k=>'paintings/'+nom(k)+'.webp';
function lire(){const q=decodeURIComponent(location.hash.slice(1)).split('-'),p=P[q[0]]; if(!p||q.length!==p.slots.length+1)return false; const e=p.slots.map((s,i)=>s.o.findIndex(o=>o.id===q[i+1])); if(e.includes(-1))return false; ici=q[0];etat[ici]=e;return true}

/* ---------- the canvas: a new picture is laid over the old one, in the order the strokes were put down */
const C=$('toile'), c=C.getContext('2d'), W=1600,H=900, F=document.createElement('canvas'), f=F.getContext('2d'), M=document.createElement('canvas'), m=M.getContext('2d'); F.width=W;F.height=H;M.width=800;M.height=450;
const images=new Map(), ordres={};
function image(src){let p=images.get(src); if(!p){p=new Promise((ok,non)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=non;i.src=src});p.catch(()=>images.delete(src));images.set(src,p)} return p}
async function ordre(k){if(ordres[k])return ordres[k]; if(!P[k].order)return null; const i=await image(P[k].order); m.clearRect(0,0,800,450);m.drawImage(i,0,0,800,450); const d=m.getImageData(0,0,800,450).data,o=new Uint8Array(360000); for(let j=0;j<360000;j++)o[j]=d[j*4]; return ordres[k]=o}
let tour=0;
async function peindre(){
  const t=++tour, k=ici, src=fichier(k), tard=setTimeout(()=>{if(t===tour){$('busy').textContent=lang==='fr'?'On apporte les couleurs…':'Fetching the paint…';$('busy').classList.add('on')}},350);
  let im,o; try{[im,o]=await Promise.all([image(src),ordre(k)])}catch{if(t===tour){$('busy').textContent=lang==='fr'?'Ce tableau ne s’est pas chargé.':'This painting didn’t load.';$('busy').classList.add('on')}clearTimeout(tard);return}
  clearTimeout(tard); if(t!==tour)return; $('busy').classList.remove('on');
  document.body.style.backgroundColor=SALON.walls[nom(k)]||'';
  if(calm.matches||!o||document.hidden){c.drawImage(im,0,0,W,H);return}
  const N=28, D=m.createImageData(800,450), a=D.data; let s=0;
  (function pas(){ if(t!==tour)return; s++; const u=s/N, seuil=256*u*u*(3-2*u); for(let j=0;j<360000;j++){a[j*4+3]=o[j]<=seuil?255:0} m.putImageData(D,0,0);
    f.globalCompositeOperation='copy';f.drawImage(M,0,0,W,H);f.globalCompositeOperation='source-in';f.drawImage(im,0,0,W,H); c.drawImage(F,0,0);
    if(s<N)setTimeout(pas,83); else c.drawImage(im,0,0,W,H)})();
}

/* ---------- the sentence */
const trait=col=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 20' preserveAspectRatio='none'><path d='M1 11C20 5 52 8 88 6s74-3 110 1c2 3-1 5-9 6-34 3-70 1-104 4-30 2-60 1-82-1-4-1-4-3-2-5Z' fill='${col}'/><path d='M6 8c50-4 120-4 186-3' stroke='#fff' stroke-opacity='.28' stroke-width='1.4' fill='none'/></svg>`)}")`;
function phrase(boite,langue,vif){
  const p=P[ici], bouts=(langue?p.fr:p.en).split(/(\{\w\})/); boite.textContent=''; let debut=true;
  for(const b of bouts){ const g=b.match(/^\{(\w)\}$/);
    if(!g){ if(b){boite.append(debut?cap(b):b);debut=false} continue }
    const i=p.slots.findIndex(s=>s.id===g[1]), s=p.slots[i], o=s.o[etat[ici][i]], brut=langue?o.fr:o.en;
    if(!brut){ if(vif&&s.plus){const e=document.createElement('span');e.className='plus';e.textContent='+ '+s.plus[langue];bouton(e,i);boite.append(debut?'':' ',e,debut?' ':'')} continue }
    const x=brut.match(/^([\s,]*)(.*?)([\s,]*)$/), e=document.createElement('span'); e.textContent=debut?cap(x[2]):x[2]; e.className='w'; e.style.backgroundImage=trait(o.ink); if(vif)bouton(e,i); else{e.style.cursor='text'} boite.append(x[1],e,x[3]); debut=false }
}
function bouton(e,i){e.tabIndex=0;e.setAttribute('role','button');e.setAttribute('aria-haspopup','menu');e.setAttribute('aria-expanded','false');e.dataset.i=i;e.onclick=()=>ouvrir(e,i);e.onkeydown=v=>{if(v.key==='Enter'||v.key===' '||v.key==='ArrowDown'){v.preventDefault();ouvrir(e,i)}}}

/* ---------- choosing another word */
const K=$('pick'); let source=null;
function fermer(rendre){ if(K.hidden)return; K.hidden=true; const e=source; source=null; if(e){e.setAttribute('aria-expanded','false'); if(rendre){const n=$('say').querySelector(`[data-i="${e.dataset.i}"]`);n&&n.focus()}} }
function ouvrir(e,i){
  if(source===e){fermer(true);return} fermer(); source=e; e.setAttribute('aria-expanded','true'); const s=P[ici].slots[i]; K.textContent='';
  s.o.forEach((o,j)=>{ const b=document.createElement('button'); b.type='button'; b.setAttribute('role','menuitemradio'); b.setAttribute('aria-checked',etat[ici][i]===j); const net=t=>cap(t.replace(/^[\s,]+|[\s,]+$/g,'')), t=net(lang==='fr'?o.fr:o.en);
    if(t){b.textContent=t; if(lang==='en'){const q=document.createElement('small');q.lang='fr';q.textContent=net(o.fr);b.append(q)}} else {b.className='none';b.textContent=SALON.nothing[L()].replace(/^./,x=>x.toUpperCase())}
    b.onclick=()=>choisir(i,j); K.append(b) });
  K.hidden=false; K.setAttribute('aria-label',lang==='fr'?'Choisir un autre mot':'Choose another word');
  const r=e.getClientRects()[0], w=K.offsetWidth, h=K.offsetHeight, y=r.bottom+8+h>innerHeight&&r.top-8-h>0?r.top-8-h:r.bottom+8; K.style.left=Math.max(16,Math.min(r.left+r.width/2-w/2,document.documentElement.clientWidth-w-16))+scrollX+'px'; K.style.top=y+scrollY+'px';
  (K.querySelector('[aria-checked=true]')||K.firstChild).focus({preventScroll:true});
  const garde=etat[ici][i]; s.o.forEach((o,j)=>{etat[ici][i]=j;const u=fichier(ici);etat[ici][i]=garde;image(u).catch(()=>{})});
}
K.onkeydown=v=>{const b=[...K.children],j=b.indexOf(document.activeElement); if(v.key==='Escape'){fermer(true)} else if(v.key==='ArrowDown'||v.key==='ArrowUp'){v.preventDefault();b[(j+(v.key==='ArrowDown'?1:-1)+b.length)%b.length].focus()} else if(v.key==='Tab'){fermer(true)}};
addEventListener('pointerdown',v=>{if(!K.hidden&&!K.contains(v.target)&&!(source&&source.contains(v.target)))fermer()});
function choisir(i,j){ const change=etat[ici][i]!==j; etat[ici][i]=j; dernier=change?[i,j]:dernier; fermer(); tout(change); const n=$('say').querySelector(`[data-i="${i}"]`); n&&n.focus({preventScroll:true}) }

/* ---------- putting it all on the page */
function tout(peint){
  const p=P[ici], fr=L(), change=etat[ici].filter(x=>x).length; phrase($('say'),fr,true); phrase($('orig'),1,false);
  $('did').textContent=dernier?p.slots[dernier[0]].o[dernier[1]].say[fr]:(lang==='fr'?'Touchez un mot souligné : le tableau se repeint.':'Press an underlined word and the painting is painted again.');
  const autre=change&&ici!=='quai'?(fr?`, avec ${change===1?'un changement':change+' changements'} de votre main`:`, with ${change===1?'one change':change+' changes'} of yours`):''; $('src').textContent=p.src[fr]+autre; $('back').hidden=!change;
  $('save').href=fichier(ici); $('save').download='le-salon-'+nom(ici)+'.webp'; {const q=$('say').cloneNode(true);q.querySelectorAll('.plus').forEach(x=>x.remove());C.setAttribute('aria-label',q.textContent.trim())}
  for(const b of $('places').children)b.setAttribute('aria-pressed',b.dataset.k===ici);
  if(peint){ history.replaceState(null,'','#'+nom(ici)); peindre() }
}
for(const k in P){ const b=document.createElement('button'); b.type='button'; b.dataset.k=k; b.innerHTML=`<img src="paintings/small-${k}.jpg" alt="" width="320" height="180"><span class="en"></span><span class="fr"></span>`; b.querySelector('.en').textContent=P[k].name[0]; b.querySelector('.fr').textContent=P[k].name[1]; b.onclick=()=>{if(k===ici)return;ici=k;dernier=null;fermer();tout(true)}; $('places').append(b) }
$('back').onclick=()=>{etat[ici]=etat[ici].map(()=>0);dernier=null;tout(true)};
$('link').onclick=async()=>{const b=$('link').querySelector(lang==='fr'?'.fr':'.en'),t=b.dataset.t||(b.dataset.t=b.textContent); try{await navigator.clipboard.writeText(location.href.split('#')[0]+'#'+nom(ici));b.textContent=lang==='fr'?'Lien copié':'Link copied'}catch{b.textContent=lang==='fr'?'Copiez l’adresse de la page':'Copy the page address'} setTimeout(()=>b.textContent=t,1800)};
addEventListener('hashchange',()=>{if(lire()){dernier=null;fermer();tout(true)}});
function langue(l){lang=l;root.lang=l;try{localStorage.setItem('langue',l)}catch{} fermer(); for(const b of document.querySelectorAll('[data-lang]'))b.setAttribute('aria-pressed',b.dataset.lang===l); tout(false); etape()}
for(const b of document.querySelectorAll('[data-lang]'))b.onclick=()=>langue(b.dataset.lang);

/* ---------- moving paintings: they play only while you can see them */
const B=[['rocks','the birds come, the door opens','les oiseaux arrivent, la porte s’ouvre'],['snow','the fire slowly dies out','l’incendie s’éteint lentement'],['sky','the clouds tear like gauze','les nuages se déchirent comme une gaze'],['boats','the moon rises','la lune se lève'],['river','violet floods the city','le violet envahit la ville']];
$('loops').innerHTML=B.map(([k,en,fr])=>`<li><video muted loop playsinline preload="none" poster="moving/${k}.jpg" src="moving/${k}.mp4" aria-label="${en}"></video><p><span class="en">${cap(en)}</span><span class="fr">${cap(fr)}</span></p></li>`).join('');
const films=[...document.querySelectorAll('#loops video')]; if(calm.matches)films.forEach(v=>v.controls=true); else{ const vue=new IntersectionObserver(l=>l.forEach(e=>{e.isIntersecting?e.target.play().catch(()=>{e.target.controls=true}):e.target.pause()}),{threshold:.25}); films.forEach(v=>vue.observe(v)) }

/* ---------- his words on the original */
for(const b of $('keys').children)b.onclick=()=>{const oui=b.getAttribute('aria-pressed')!=='true'; for(const x of $('keys').children)x.setAttribute('aria-pressed',x===b&&oui); for(const i of $('lit').querySelectorAll('[data-k]'))i.classList.toggle('on',oui&&i.dataset.k===b.dataset.lit)};

/* ---------- the real stages */
const E=ETAPES; $('stage').max=E.length-1; $('stack').innerHTML=E.map((e,i)=>`<img src="stages/${e[0]}" alt="" loading="lazy"${i?'':' class="on"'}>`).join('');
function etape(){const j=+$('stage').value; [...$('stack').children].forEach((x,i)=>x.classList.toggle('on',i<=j)); $('stagecap').textContent=E[j][1+L()]; $('stage').setAttribute('aria-valuetext',E[j][1+L()])}
$('stage').oninput=etape;

lire(); langue(lang); peindre();
}
