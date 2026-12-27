// Ile Naprawdę – wspólny silnik strony: strona główna („ściana paragonów”) i podstrony kalkulatorów. Dane: dane.js (ILE).
(()=>{
const {KALK,ODCINKI,CATS,num,f1,zl,widoczne,LISTA_DOMYSLNA}=window.ILE;
const $=id=>document.getElementById(id);
const PINS=['#C62828','#1D4ED8','#15803D','#E0A800'];
const ROT=[-1.6,1.3,1.0,-1.2,-0.8,1.5];
const norm=s=>String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/ł/g,'l');
const calc=id=>KALK.find(c=>c.id===id);
const url=(id,params)=>(window.ILE_BAZA||'')+'/kalkulatory/'+id+'/'+(params&&Object.keys(params).length?'?'+new URLSearchParams(params).toString():'');
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
const opub=o=>!!(o.yt&&o.pa&&Date.now()>=Date.parse(o.pa));   // film widoczny dopiero od godziny publikacji
const filmUrl=o=>'https://youtube.com/shorts/'+o.yt;
const dm=iso=>{const d=new Date(iso);return isNaN(d)?'':String(d.getDate())+'.'+String(d.getMonth()+1).padStart(2,'0')};   // 18.11
const opis=o=>o.tytul||o.nazwa||'';
// ikonka ▶ przy #N – tylko gdy film opublikowany (oo z opub()==true); klikalna, otwiera film na YouTube w nowej karcie
const playIcon=oo=>{const pl=el('span','play','▶');pl.setAttribute('role','link');pl.tabIndex=0;pl.title='Obejrzyj film #'+oo.nr+' na YouTube';pl.setAttribute('aria-label','Obejrzyj film #'+oo.nr+' na YouTube');
 const go=ev=>{ev.preventDefault();ev.stopPropagation();window.open(filmUrl(oo),'_blank','noopener')};pl.addEventListener('click',go);pl.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();go(ev)}});return pl};
const MIN='−';
const fk=v=>{const x=Number.isInteger(v)?String(v):v.toFixed(2).replace('.',','),[i,d]=x.split(',');return i.replace(/\B(?=(\d{3})+(?!\d))/g,' ')+(d?','+d:'')+' zł'};
// wynik odcinka / kalkulatora: typ 'roznica' (zielone, z minusem), 'procent' (zielone), 'razy' (czerwone, „×5,11”), 'koszt' (neutralne, bez minusa); okres zawsze obok kwoty
const wynik=o=>{const t=o.typ||'koszt',per=o.okres?'/ '+o.okres:'',pr=o.procent!=null&&t!=='procent'?MIN+(Number.isInteger(o.procent)?o.procent:String(o.procent).replace('.',','))+'%':'';
 if(t==='razy')return{am:'×'+String(o.razy).replace('.',','),per:'',pr:'',kol:'red'};
 if(t==='procent')return{am:MIN+String(o.procent).replace('.',',')+'%',per:'',pr:'',kol:'green'};
 if(t==='roznica')return{am:MIN+fk(o.kwota),per,pr,kol:'green'};
 return{am:(o.znak||'')+fk(o.kwota),per,pr:'',kol:'red'}};
const okresSk=sk=>/SEZON/.test(sk)?'sezon':'rok';
const typSk=sk=>/OSZCZĘD/.test(sk)?'roznica':'koszt';
const defaults=c=>window.ILE.wartosciDomyslne(c);

/* ---------- karty: jeden kalkulator = jedna karta (wynik z najnowszego filmu albo przykład) ---------- */
function karty(){
 return KALK.map(c=>{const eps=ODCINKI.filter(o=>o.id===c.id&&!o.plan&&!o.href).sort((a,b)=>b.nr-a.nr),o=eps[0];
  if(o)return{id:c.id,nr:o.nr,o,params:o.params,nazwa:o.nazwa||c.krot,cat:c.cat,w:wynik(o),szukaj:[o.nazwa,c.t,c.k,CATS[c.cat],...eps.map(e=>e.nr+' '+(e.nazwa||''))].join(' ')};
  const r=c.f(defaults(c));
  return{id:c.id,nr:null,nazwa:c.krot,cat:c.cat,w:wynik({typ:c.typ||typSk(r.sk),kwota:Math.round(r.sv*100)/100,okres:c.okres||okresSk(r.sk)}),szukaj:[c.t,c.k,CATS[c.cat]].join(' ')}})
}
// karta: #N ▶ (albo PRZYKŁAD), nazwa, wynik – wynik zawsze na dole karty (wyrównany w rzędzie)
function karta(r,href){const a=el('a','card');a.href=href||url(r.id,r.params);
 const p=el('div','paper');const tr=el('div','tagrow');
 if(r.nr!=null){const tg=el('small','tg','#'+r.nr);if(r.o&&opub(r.o))tg.appendChild(playIcon(r.o));tr.appendChild(tg);if(r.o&&!opub(r.o))tr.appendChild(el('small','soon',dm(r.o.pa)))}
 else tr.appendChild(el('small','tg','przykład'));
 p.appendChild(tr);p.appendChild(el('div','t',r.nazwa));
 const v=el('div','v c-'+r.w.kol);v.appendChild(el('span','am',r.w.am));v.appendChild(el('span','per',(r.w.per||'')+(r.w.pr?(r.w.per?' · ':'')+r.w.pr:'')||' '));p.appendChild(v);
 a.appendChild(p);return a}

/* ---------- strona główna: najnowsze filmy + 6 działów ---------- */
function home(){
 const wsz=karty();
 $('ile').textContent=KALK.length+' kalkulatorów w '+CATS.length+' działach – każdy ze wzorem, źródłem i datą cen.';
 // skróty do działów
 const nav=$('cats');nav.innerHTML='';
 CATS.forEach((n,i)=>{const k=wsz.filter(r=>r.cat===i).length;if(!k)return;const a=el('a','chip',n+' · '+k);a.href='#d'+i;nav.appendChild(a)});
 // 3 najnowsze filmy (opublikowane albo zapowiedziane)
 const najn=[...ODCINKI].filter(o=>!o.plan&&!o.href&&opub(o)).sort((a,b)=>b.nr-a.nr).slice(0,3);
 const w=$('wall');w.innerHTML='';
 najn.forEach(o=>{const c=calc(o.id);w.appendChild(karta({id:o.id,nr:o.nr,o,params:o.params,nazwa:o.nazwa||c.krot,w:wynik(o)}))});
 const box=$('dzialy');box.innerHTML='';const sek=[];
 CATS.forEach((n,i)=>{const lista=wsz.filter(r=>r.cat===i).sort((a,b)=>(b.nr??-1)-(a.nr??-1));if(!lista.length)return;
  const s=el('section','dz');s.id='d'+i;s.setAttribute('aria-labelledby','dh'+i);
  const h=el('h2','sec');h.id='dh'+i;h.appendChild(document.createTextNode(n.toUpperCase()));const sp=el('span');h.appendChild(sp);s.appendChild(h);
  const g=el('div','grid');lista.forEach(r=>{const k=karta(r);k._r=r;g.appendChild(k)});
  (window.ILE.STRONY||[]).filter(x=>x.cat===i).forEach(x=>{const a=el('a','card');a.href=x.href;const p=el('div','paper');const tr=el('div','tagrow');tr.appendChild(el('small','tg',x.tag));p.appendChild(tr);p.appendChild(el('div','t',x.nazwa));const v=el('div','v');v.appendChild(el('span','per',x.am));p.appendChild(v);a.appendChild(p);a._r={szukaj:x.nazwa+' '+x.szukaj};g.appendChild(a)});s.appendChild(g);box.appendChild(s);sek.push({s,sp,g})});
 function filtr(){const ws=norm($('q').value.trim()).split(/\s+/).filter(Boolean);let ile=0;
  sek.forEach(({s,sp,g})=>{let k=0;[...g.children].forEach(a=>{const ok=ws.every(x=>norm(a._r.szukaj).includes(x));a.hidden=!ok;if(ok)k++});s.hidden=!k;ile+=k;
   sp.textContent=k===1?'1 kalkulator':k+(k%10>=2&&k%10<=4&&(k%100<10||k%100>=20)?' kalkulatory':' kalkulatorów')});
  $('nowe').hidden=ws.length>0;nav.hidden=ws.length>0;$('none').hidden=ile>0}
 $('q').addEventListener('input',filtr);filtr();
}

/* ---------- podstrona kalkulatora ---------- */
const filmTT=o=>o.tt?'https://www.tiktok.com/@ilenaprawde/video/'+o.tt:'https://www.tiktok.com/@ilenaprawde';   // o.tt = ID filmu na TikToku (opcjonalne); bez niego – profil kanału
const link=(u,cls,lbl)=>{const a=el('a',cls);a.href=u;a.target='_blank';a.rel='noopener';if(lbl)a.setAttribute('aria-label',lbl);return a};
const ikona=(src,w,h)=>{const i=document.createElement('img');i.src=src;i.alt='';i.width=w;i.height=h;return i};
const blokFilmu=o=>{
 const bl=el('div','fblok'),yt=filmUrl(o),lbl=n=>'Obejrzyj odcinek #'+o.nr+' na '+n;
 const th=link(yt,'fth',lbl('YouTube'));
 const pc=document.createElement('picture'),so=document.createElement('source');so.type='image/webp';so.srcset='/img/filmy/mini/'+o.nr+'.webp?v=n180';pc.appendChild(so);
 const im=document.createElement('img');im.src='/img/filmy/mini/'+o.nr+'.png?v=n180';im.alt='';im.width=300;im.height=300;im.loading='lazy';im.onerror=()=>{th.remove()};pc.appendChild(im);th.appendChild(pc);bl.appendChild(th);
 const t=link(yt,'ftyt');t.appendChild(el('small',null,'Odc. #'+o.nr));if(opis(o))t.appendChild(el('b',null,opis(o)));bl.appendChild(t);
 const bt=el('div','fbtn');
 const by=link(yt,'fb-yt',lbl('YouTube'));by.appendChild(ikona('/img/youtube.svg',29,20));by.appendChild(el('span',null,'YouTube'));bt.appendChild(by);
 const bk=link(filmTT(o),'fb-tt',lbl('TikToku'));bk.appendChild(ikona('/img/tiktok.svg?v=n180',22,22));bk.appendChild(el('span',null,'TikTok'));bt.appendChild(bk);
 bl.appendChild(bt);return bl};
function kalk(c){
 const eps=ODCINKI.filter(o=>o.id===c.id).map(o=>o.nr).sort((a,b)=>b-a);
 const P=new URLSearchParams(location.search);
 // N227: liczby z „Moich rachunków” przychodzą po znaku # (np. #k=1996&tn=22) – tej części adresu przeglądarka nie wysyła do serwera,
 // a tutaj od razu znika z adresu (zanim ruszy licznik odwiedzin). Działają jak zwykłe parametry pól; obce nazwy są pomijane.
 // N409: tą samą drogą przychodzą liczby z „Udostępnij” (#wynik=1&…). Wszystko sprawdza liczby.js – złe albo ręcznie popsute wartości = zwykły przykład.
 const hasP=id=>P.has(id)&&!(id==='z'&&/^[a-z]+$/i.test(P.get(id)));   // ?z=fb to znacznik promocji, nie wartość pola 'z'
 const LB=window.ILE_LICZBY,FW=window.ILE.FILM_WIDOK||{},widokNr=n=>FW[n]&&ODCINKI.find(o=>String(o.nr)===String(n)&&o.id===c.id)||null;
 let FV=widokNr(P.get('film')),OD=null,ZAP=null,ZAP_JEST=false,BRAK_PRZ=false,DOPRZ=null;   // FV = widok filmu, OD = liczby z wysłanego linku, ZAP = zapamiętane w telefonie, DOPRZ = nazwa przykładu do wstawienia
 const przyc=n=>{const S=$('przyklady');if(!S||!n)return null;const dz=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'});return[...S.querySelectorAll('button.w')].find(b=>b.querySelector('b').textContent===n&&!(b.dataset.do<dz))||null};
 const baz=e=>{const b=przyc(e);return b?JSON.parse(b.dataset.w).set:FV?FV.params:{}};
 let HS=location.hash;try{if(!(HS.indexOf('=')>0)&&history.state&&history.state.ileWynik)HS=history.state.ileWynik}catch(e){}   // odświeżenie karty z wysłanym wynikiem
 if(HS.indexOf('=')>0){let H=null;
  if(LB){H=LB.zAdresu(c,HS);if(H){const s=LB.zestaw(window.ILE,c,H.v,baz(H.e));if(!s||(H.od&&!Object.keys(s).length&&!H.l&&!H.e))H=null;else H.v=s}}
  else{H={v:{}};try{new URLSearchParams(HS.slice(1)).forEach((w,k)=>{const x=c.in.find(y=>y.id===k);if(x&&/^[\d.,]{1,12}$/.test(w))H.v[k]=w})}catch(e){H=null}}
  if(H){if(H.od){OD=H;DOPRZ=przyc(H.e)?H.e:null}Object.entries(H.v).forEach(([k,w])=>P.set(k,w))}
  try{history.replaceState(H&&H.od?{ileWynik:HS}:null,'',location.pathname+location.search)}catch(e){}}
 // N409: zapamiętane liczby – tylko, gdy człowiek wszedł zwyczajnie (adres filmu, link z liczbami i wysłany wynik mają pierwszeństwo)
 if(LB){const z=LB.odczyt(c);ZAP_JEST=!!z;if(z&&!OD&&!FV&&!P.has('film')&&!c.in.some(x=>hasP(x.id))&&!(c.lista&&P.get('k'))){
  const f=z.f?widokNr(z.f):null;if(z.e&&!przyc(z.e))BRAK_PRZ=true;else{if(f)FV=f;const s=LB.zestaw(window.ILE,c,z.v,baz(z.e));if(s&&(!z.f||f)){ZAP=z;ZAP.v=s;DOPRZ=z.e||null;Object.entries(s).forEach(([k,w])=>P.set(k,w))}else FV=null}}}
 if(c.stare){const s={};c.in.forEach(x=>{if(hasP(x.id))s[x.id]=P.get(x.id)});Object.entries(c.stare(s)).forEach(([k,w])=>P.set(k,w))}   // N428: dawny link ?pk=… (parking) bez pola wyboru
 if(FV)Object.entries(FV.params).forEach(([k,w])=>{if(!hasP(k))P.set(k,w)});
 if(DOPRZ)Object.entries(baz(DOPRZ)).forEach(([k,w])=>{if(!hasP(k))P.set(k,w)});
 if(c.id==='abonament'){const ln=el('a','cmpl','Porównaj oferty wszystkich sieci →');ln.href=(window.ILE_BAZA||'')+'/abonamenty/';const sh=$('share'),ak=sh&&(sh.closest('.akcje')||sh);if(ak)ak.parentNode.insertBefore(ln,ak)}
 const fb=$('filmy'),fl=ODCINKI.filter(o=>o.id===c.id&&opub(o)).sort((x,y)=>x.nr-y.nr);if(fb)fb.hidden=!fl.length;
 if(fb&&fl.length)fl.forEach(o=>fb.appendChild(blokFilmu(o)));   // N408: do dnia publikacji nic o filmie
 const asc=[...eps].sort((x,y)=>x-y),ktag=$('ktag');
 if(!ktag.dataset.sig){ktag.innerHTML='';   // N226: znaczniki odcinków z budowy (data-sig) zostają – rysuje je nowy.js tylko przy zmianie stanu
 if(asc.length){ktag.appendChild(document.createTextNode('ODC. '));
  asc.forEach((n,i)=>{if(i>0)ktag.appendChild(document.createTextNode(i===asc.length-1?' i ':', '));ktag.appendChild(document.createTextNode('#'+n));
   const oo=ODCINKI.find(x=>x.nr===n);if(oo&&opub(oo))ktag.appendChild(playIcon(oo))});
  ktag.appendChild(document.createTextNode(' · '))}
 ktag.appendChild(document.createTextNode(CATS[c.cat]));}
 if(FV)c.wst=Object.assign({set:FV.params,film:FV.nr},FW[FV.nr]);
 // N404: liczby z filmu – adres ma dokładnie parametry odcinka (krótki adres /N, karta filmu); podpis pola mówi wtedy „z filmu #N”, a nie „Twoja liczba”
 const FI=ODCINKI.find(o=>o.id===c.id&&o.params&&Object.keys(o.params).length&&Object.entries(o.params).every(([k,w])=>P.get(k)===String(w))&&c.in.every(x=>x.id in o.params||!hasP(x.id)));
 window.ILE.film=FV?null:FI?{nr:FI.nr,params:FI.params}:null;window.ILE.od=OD?OD.v:null;
 // N404: pola z tym samym `wsp` pytają o to samo (spalanie) dla innego paliwa. Własna liczba człowieka idzie za nim na nowe paliwo (nie ginie po cichu; pole ma
 // wtedy napis „Twoja liczba” i powrót do przykładu), a pola, które sam zmienił albo przywrócił, zostają jego. Liczba z filmu i cena litra nie przechodzą.
 const RUSZONE=new Set(),wspolne=()=>c.in.filter(x=>x.wsp&&!$('f_'+x.id).closest('.f').hidden).map(x=>{const w=$('f_'+x.id).value.trim(),f=window.ILE.film;
  return{x,w,moja:num(w)>=0&&num(w)!==num(x.v)&&!(f&&x.id in f.params&&num(f.params[x.id])===num(w))}});
 const przenies=przed=>{if(!przed.length)return;wartosci();wspolne().forEach(({x})=>{const z=przed.find(p=>p.x.wsp===x.wsp);if(z&&z.x.id!==x.id&&!RUSZONE.has(x.id))$('f_'+x.id).value=z.moja?z.w:x.v})};
 const box=$('cf');box.innerHTML='';
 c.in.forEach(x=>{const d=el('div','f');const id='f_'+x.id;const lb=el('label');lb.htmlFor=id;lb.appendChild(el('span',null,x.l));d.appendChild(lb);
  if(x.gdy)d.dataset.gdy=x.gdy;if(x.sek)d.classList.add('fsek');
  if(x.opt){const inp=document.createElement('input');inp.type='hidden';inp.id=id;inp.value=hasP(x.id)?P.get(x.id):x.v;const ch=el('div','kchips'+(x.duze?' duze':'')+(x.k2?' k2':'')+(x.k3?' k3':''));if(x.k2)d.classList.add('fszer');ch.setAttribute('role','group');ch.setAttribute('aria-label',x.l);
   x.opt.forEach(([lab,val,pod])=>{const b=el('button','chip',lab);if(pod)b.appendChild(el('small',null,pod));b.type='button';b.dataset.v=val;b.setAttribute('aria-pressed',String(String(val)===inp.value));
    b.onclick=()=>{const przed=wspolne();inp.value=String(val);ch.querySelectorAll('button').forEach(z=>z.setAttribute('aria-pressed',String(z===b)));przenies(przed);if(c.zmiana)c.zmiana(x.id,ustaw);run()};ch.appendChild(b)});
   d.appendChild(inp);d.appendChild(ch);if(x.h)d.appendChild(el('p','small fh',x.h));d.classList.add('fopt');box.appendChild(d);return}   // N257: x.h pod przyciskami, opt[2] = druga linijka przycisku, k2 = siatka 2×2
  const w=el('div','fw');const inp=document.createElement('input');inp.id=id;
  if(x.chk){inp.type='checkbox';inp.checked=(hasP(x.id)?P.get(x.id):x.v)==='1';inp.addEventListener('change',()=>{if(c.zmiana)c.zmiana(x.id,ustaw);run()});d.classList.add('fchk')}else{inp.setAttribute('inputmode',x.txt?'text':'decimal');if(x.txt)inp.maxLength=40;inp.autocomplete='off';inp.value=hasP(x.id)?P.get(x.id):x.v;if(hasP(x.id))RUSZONE.add(x.id);inp.addEventListener('input',()=>{RUSZONE.add(x.id);run()})}w.appendChild(inp);if(x.u)w.appendChild(el('span',null,x.u));d.appendChild(w);if(x.h)d.appendChild(el('p','small fh',x.h));box.appendChild(d)});
 if(c.pre&&!c.lista){const ch=el('div','kchips');ch.setAttribute('aria-label',c.preSek||'Przykładowe wartości');
  c.pre.forEach(([lab,set])=>{const b=el('button','chip',lab);b.type='button';b.onclick=()=>{Object.entries(set).forEach(([k,v])=>{const e=$('f_'+k);e.value=v;const g=e.closest('.fopt');if(g)g.querySelectorAll('button').forEach(z=>z.setAttribute('aria-pressed',String(z.dataset.v===String(v))))});run()};ch.appendChild(b)});
  if(c.preSek){const dt=el('details','presek');dt.appendChild(el('summary',null,c.preSek));dt.appendChild(ch);box.appendChild(dt)}   // N200: długa lista ofert zwinięta na dole
  else box.insertBefore(ch,box.children[0])}
 // N225: pola zaawansowane (c.zaaw = lista id pól, dane.js → ZAAW) – zwinięte na samym dole w „Ustawienia zaawansowane”. Liczą się ZAWSZE
 // (zwinięcie to tylko wygląd), więc wynik, linki z liczbami i parametry odcinków działają jak dotąd. Sekcja otwiera się sama, gdy adres zmienia któreś z tych pól.
 const ZA=(c.zaaw||[]).map(id=>c.in.find(x=>x.id===id)).filter(Boolean);let zaawD=null;
 if(ZA.length){zaawD=el('details','zaaw');zaawD.id='zaaw';zaawD.appendChild(el('summary',null,c.zaawT||'Ustawienia zaawansowane'));const zw=el('div','zaaw-in');zaawD.appendChild(zw);
  ZA.forEach(x=>{const d=$('f_'+x.id).closest('.f');if(d)zw.appendChild(d)});box.appendChild(zaawD);
  zaawD.open=ZA.some(x=>{if(!hasP(x.id))return false;const w=P.get(x.id);return x.chk||x.opt||x.txt?String(w)!==String(x.v):num(w)!==num(x.v)})}

 let items=[];try{localStorage.removeItem('ile_lampki_v1')}catch(e){}   // N409: dawny zapis lampek bez kliknięcia – już nie zapisujemy (zapis tylko przy gwiazdce)
 let rysLista=()=>{};if(c.lista){
  const zS=z=>z.map(i=>[i.nm.replace(/[|;]/g,' '),i.w,i.n,i.h,i.o==='1'?'1':'0'].join('|')).join(';');
  const zP=t=>t.split(';').map(q=>{const a=q.split('|');return{nm:a[0]||'',w:a[1]||'',n:a[2]||'1',h:a[3]||'',o:a[4]==='1'?'1':'0'}}).filter(i=>i.w!=='').slice(0,20);
  try{const kk=P.get('k')||((P.get('z')||'').indexOf('|')>=0?P.get('z'):'');if(kk)items=zP(kk);else if(P.has('w'))items=[{nm:'Lampki',w:P.get('w'),n:P.get('n')||'1',h:P.get('h')||'24',o:'0'}];else{const sv=(OD&&OD.l)||(ZAP&&ZAP.l);if(sv)items=zP(sv)}}catch(e){}
  if(!items.length)items=LISTA_DOMYSLNA.map(z=>Object.assign({},z));
  c.zS=zS;
  const lw=el('div','llist');const lb=el('div','ladd');
  const add=(o)=>{if(items.length>=20)return;items.push(Object.assign({nm:'Komplet '+(items.length+1),w:'6',n:'1',h:'6',o:'0'},o||{}));rys();run()};
  function rys(){lw.innerHTML='';
   items.forEach((z,ix)=>{const r=el('div','litem');
    const nm=document.createElement('input');nm.type='text';nm.className='lnm';nm.maxLength=40;nm.value=z.nm;nm.placeholder='Nazwa, np. Girlanda przód';nm.setAttribute('aria-label','Nazwa pozycji '+(ix+1));nm.addEventListener('input',()=>{z.nm=nm.value;run()});
    const del=el('button','ldel','Usuń');del.type='button';del.disabled=items.length<2;del.setAttribute('aria-label','Usuń pozycję '+(ix+1));del.onclick=()=>{items.splice(ix,1);rys();run()};
    const top=el('div','ltop');top.appendChild(nm);top.appendChild(del);r.appendChild(top);
    const g=el('div','lgrid');
    [['w','Moc 1 kompletu (W)'],['n','Liczba kompletów'],['h','Godzin dziennie']].forEach(([k,lab])=>{const f=el('div','f');const l=el('label',null,lab);const id='li_'+ix+'_'+k;l.htmlFor=id;f.appendChild(l);
     const w=el('div','fw');const inp=document.createElement('input');inp.id=id;inp.setAttribute('inputmode','decimal');inp.autocomplete='off';inp.value=z[k];inp.addEventListener('input',()=>{z[k]=inp.value;run()});w.appendChild(inp);f.appendChild(w);g.appendChild(f)});
    r.appendChild(g);
    const ch=el('label','lchk');const cb=document.createElement('input');cb.type='checkbox';cb.checked=z.o==='1';cb.addEventListener('change',()=>{z.o=cb.checked?'1':'0';run()});ch.appendChild(cb);ch.appendChild(el('span',null,'moc podana na zasilaczu jako wyjście (OUTPUT) – doliczam 20% strat'));r.appendChild(ch);
    r.appendChild(el('p','small lhint','Moc znajdziesz na etykiecie lub zasilaczu. Jeśli podana jest jako OUTPUT (wyjście zasilacza), zaznacz – zasilacz zużywa zwykle 15–25% więcej.'));
    lw.appendChild(r)})}
  const ab=el('button','chip addb','+ dodaj lampki');ab.type='button';ab.onclick=()=>add();lb.appendChild(ab);
  const tc=el('div','kchips');tc.setAttribute('aria-label','Gotowe zestawy – dodają nową pozycję');
  c.pre.forEach(([lab,set])=>{const b=el('button','chip',lab);b.type='button';b.onclick=()=>add(set);tc.appendChild(b)});
  const wr=el('div','lwrap');wr.appendChild(lw);wr.appendChild(lb);wr.appendChild(el('p','small','Gotowe zestawy (dodają nową pozycję):'));wr.appendChild(tc);
  box.insertBefore(wr,box.firstChild);rys();rysLista=rys;
 }
 function ustaw(id,val){const e=$('f_'+id);if(!e)return;if(e.type==='checkbox'){e.checked=String(val)==='1';return}e.value=val;const g=e.closest('.fopt');if(g)g.querySelectorAll('button').forEach(z=>z.setAttribute('aria-pressed',String(z.dataset.v===String(val))))}   // N266: ptaszki i przyciski też
 function wartosci(){const v={};let bad=false;c.in.forEach(x=>{const e=$('f_'+x.id);v[x.id]=x.chk?(e.checked?1:0):x.txt?e.value.trim():num(e.value)});
  c.in.forEach(x=>{const wid=widoczne(x,v),d=$('f_'+x.id).closest('.f');if(d)d.hidden=!wid;if(!wid)v[x.id]=x.txt?x.v:num(x.v);else if(x.txt){}else if(!(v[x.id]>=0)){if(x.opc&&!$('f_'+x.id).value.trim())v[x.id]=0;else bad=true}});   // opc: puste pole = 0 (źródło „brak”)
  if(zaawD)zaawD.hidden=![...zaawD.querySelectorAll('.f')].some(d=>!d.hidden);
  if(c.nazwy){const P=c.nazwy(c,v,c.wst);if(P)v._p=P;nazwyPol(P)}   // N393: nazwy produktów z przykładu
  if(c.lista){v.items=items.map(z=>({nm:z.nm.trim(),w:num(z.w),n:num(z.n),h:num(z.h),o:z.o==='1'}));v.items.forEach(z=>{if(!(z.w>=0&&z.n>=0&&z.h>=0&&z.h<=24))bad=true});if(!(v.d>=1))bad=true}
  return{v,bad}}  // ukryte pola: nie liczą się (wartość domyślna)
 // N393: „Inne przykłady” (wiersze z budowy: inne_przyklady.js) – „Wstaw” zmienia liczby, nazwy, linijkę „Przykład” i źródło z datą
 function nazwyPol(P){[1,2,3].forEach(i=>{const e=$('f_c'+i),q=$('f_q'+i);if(!e||!q)return;const n=P?P.n[i-1]:c.in.find(x=>x.id==='c'+i).l.split(': ')[0],g=e.closest('.grupa');
  if(g){const h=g.querySelector('h3');if(h&&h.textContent!==n)h.textContent=n}else [[e,'cena'],[q,(P&&P.il)||'ilość']].forEach(([z,t])=>{z.closest('.f').querySelector('label > span').textContent=n+': '+t})})}
 const SP=$('przyklady'),etyk={};
 if(SP){const dz=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'}),W=[...SP.querySelectorAll('.w')];W.forEach(w=>{if(w.dataset.do<dz)w.hidden=true});   // cena bez świeżego odczytu – wiersz znika też bez nowej budowy strony
  const D=SP.querySelector('details');if(D&&!D.querySelector('.w:not([hidden])'))D.hidden=true;
  if(W.filter(w=>!w.hidden).length<2){SP.hidden=true;const a=$('przyk-a');if(a)a.hidden=true}
  SP.addEventListener('click',ev=>{const b=ev.target.closest('button.w');if(b)wstaw(b)})}
 function opisPrzykladu(b){const w=c.wst;widokFilmu();if(SP)SP.querySelectorAll('button.w').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',String(x===b));x.querySelector('u').textContent=x===b?'✓ Wstawione':'Wstaw'});
  c.in.forEach(x=>{const s=$('f_'+x.id).closest('.f').querySelector('label > span'),n=w&&w.lab&&w.lab[x.id];if(n){if(!(x.id in etyk))etyk[x.id]=s.textContent;s.textContent=n}else if(x.id in etyk){s.textContent=etyk[x.id];delete etyk[x.id]}});
  const z=$('zrl');if(z){if(!z.dataset.t)z.dataset.t=z.firstChild.nodeValue;z.firstChild.nodeValue=w&&w.zrl?w.zrl+' · ':z.dataset.t}
  document.querySelectorAll('.zfilmu,.dorank').forEach(e=>{e.hidden=!!w})}   // wynik filmu i porada dotyczą pierwszego przykładu
 // N409: widok filmu – tytuł, pytanie, okruszek i źródło mówią o urządzeniu z filmu; pytania i tabela o domyślnym produkcie są schowane
 const TF={};function widokFilmu(){const w=c.wst&&c.wst.film?c.wst:null,U=(k,e,t)=>{if(!e)return;if(!(k in TF))TF[k]=e.textContent;e.textContent=w?t:TF[k]};if(!w&&!('h1'in TF))return;if(!('h1'in TF))TF.h1=c.h1||c.st||c.t;
  U('h1',$('h1'),w&&w.h1);U('i',document.querySelector('.pyt'),w&&w.i);U('okr',document.querySelector('.okr span[aria-current]'),w&&w.okr);
  if(!('tytul'in TF))TF.tytul=document.title;document.title=w?w.h1+' | Ile Naprawdę':TF.tytul;document.querySelectorAll('.faq,.tabela').forEach(e=>{e.hidden=!!w});
  let z=$('zr-film');if(w&&w.zr&&$('cs')){if(!z){z=el('p',null);z.id='zr-film';$('cs').before(z);z.className='mono-s'}z.textContent=w.zr}else if(z)z.remove()}
 const czyscAdres=()=>{try{const Q=new URLSearchParams(location.search);Q.delete('film');c.in.forEach(x=>Q.delete(x.id));history.replaceState(null,'',location.pathname+(Q.toString()?'?'+Q.toString():''))}catch(e){}};
 function wstaw(b){OD=null;window.ILE.od=null;c.wst=JSON.parse(b.dataset.w);opisPrzykladu(b);c.in.forEach(x=>ustaw(x.id,c.wst.set[x.id]!=null?c.wst.set[x.id]:x.v));czyscAdres();run();
  const y=$('wynik').getBoundingClientRect().top+scrollY-110;scrollTo({top:Math.max(0,y),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}
 function run(){const {v,bad}=wartosci();$('cerr').hidden=!bad;if(bad)return;
  const r=c.f(v);const cl=$('cl');cl.innerHTML='';
  {const IK=window.ILE,KD=IK.KOSZYK&&IK.KOSZYK[c.id],kin=document.querySelector('#kosz .kosz-in');if(KD&&KD.dyn&&kin){try{kin.innerHTML=IK.koszykHtml(IK.koszyk(c,null,v),(function(){try{return JSON.parse(document.getElementById('kosz').dataset.h||'{}')}catch(e){return{}}})())}catch(e){}}}   // N266: „Co jest w cenie?” liczone z wyboru (Wigilia: osoby i potrawy)
  r.l.forEach(([a,b,m])=>{if(/NaN|Infinity|∞/.test(String(b)))b='–';/* N287: zamiast „∞ zł” / „NaN%” */const d=el('div','line');d.appendChild(el('span','l',a));d.appendChild(el('span','fill'));const rr=el('span','r',b);if(m)rr.appendChild(el('small','sub',m));d.appendChild(rr);cl.appendChild(d)});
  const bx=$('bars');if(bx){bx.innerHTML='';const re=c.sl?new RegExp(c.sl):null;
   const B=re?r.l.filter(([a])=>re.test(a)).map(([a,b])=>{const m=/(-?[\d\s\u00a0]+(?:,\d+)?)\s*zł/.exec(String(b));return m?{a,b,v:num(m[1].replace(/[\s\u00a0]/g,''))}:null}).filter(x=>x&&x.v>=0):[];
   bx.hidden=B.length<2;if(B.length>=2){const mx=Math.max(...B.map(x=>x.v)),mn=Math.min(...B.map(x=>x.v));bx.appendChild(el('h2','kh','PORÓWNANIE'));
    B.forEach(x=>{const d=el('div','bar'+(x.v===mn?' min':x.v===mx?' max':''));const l=el('div','bl');l.appendChild(el('span',null,x.a));l.appendChild(el('b',null,x.b));d.appendChild(l);
     const tr=el('div','bt');const fi=el('div','bf');fi.style.width=(mx>0?Math.max(2,x.v/mx*100):0)+'%';tr.appendChild(fi);d.appendChild(tr);bx.appendChild(d)})}}
  $('sk').textContent=r.sk;const sv=$('sv');{const t=window.ILE.svtL(r);sv.textContent=/NaN|Infinity|∞/.test(t)?'–':t}
  let pod=$('spod');if(r.pod&&r.sk!=='SPRAWDŹ DANE'){if(!pod){pod=el('p','small spod');pod.id='spod';sv.closest('.sum').after(pod)}pod.textContent=r.pod;pod.style.color=r.podKol==='red'?'var(--red)':'';pod.style.fontWeight=r.podKol==='red'?'700':''}else if(pod)pod.remove();
  {let op=$('op');const ore=c.op?new RegExp(c.op):null,or=r.kiedy?['Kiedy znów dostaniesz taką ofertę',r.kiedy]:ore&&r.l.find(([x])=>ore.test(x));
   if(or){if(!op){op=el('p','op');op.id='op';($('spod')||sv.closest('.sum')).after(op)}op.textContent='';op.classList.toggle('kiedy',!!r.kiedy);op.appendChild(el('span',null,or[0]));op.appendChild(el('b',null,or[1]))}else if(op)op.remove()}
  sv.style.color=r.kol?'var(--'+r.kol+')':/OSZCZ|TAŃSZE|NAJTANIEJ/.test(r.sk)?'var(--green)':r.sv>=500?'var(--red)':r.sv>=50?'var(--amber)':'var(--green)';if(window.__rstChk)window.__rstChk()}
 if($('cw'))$('cw').textContent=c.w;if($('cs')&&!$('cs').dataset.pre)$('cs').textContent=c.s||'';   // data-pre: źródła z linkami są już w HTML (prerender)
 // N159: „Przywróć domyślne” (c.reset) – widoczny tylko gdy któreś pole różni się od wartości domyślnej; czyści też liczby z adresu
 if(c.reset){const rb=el('button','rst',SP?'Wróć do pierwszego przykładu':'Przywróć domyślne');rb.type='button';rb.id='rst';rb.hidden=true;box.after(rb);
  const zm=()=>c.in.some(x=>{const e=$('f_'+x.id);return x.chk?(e.checked?'1':'0')!==x.v:x.opt?e.value!==String(x.v):x.txt?e.value.trim()!==x.v:!(e.value.trim()===String(x.v).trim()||num(e.value)===num(x.v))});
  window.__rstChk=()=>{const F=c.wst&&c.wst.film;rb.hidden=!(F?c.in.some(x=>zmienione(x)):zm()||c.wst);rb.textContent=F?'Wróć do przykładu z filmu':SP?'Wróć do pierwszego przykładu':'Przywróć domyślne'};
  rb.onclick=()=>{RUSZONE.clear();OD=null;window.ILE.od=null;if(c.wst&&!c.wst.film){c.wst=null;opisPrzykladu(null)}c.in.forEach(x=>ustaw(x.id,baza(x)));if(c.lista){items=LISTA_DOMYSLNA.map(z=>Object.assign({},z));rysLista()}
   try{const Q=new URLSearchParams(location.search);c.in.forEach(x=>Q.delete(x.id));history.replaceState(null,'',location.pathname+(Q.toString()?'?'+Q.toString():'')+location.hash)}catch(e){}
   run();rb.hidden=true;if(LB)pasek()};setTimeout(window.__rstChk,0)}
 function link(){const q=new URLSearchParams();c.in.forEach(x=>{const e=$('f_'+x.id);q.set(x.id,x.chk?(e.checked?'1':'0'):e.value.trim())});if(c.lista)q.set('k',c.zS(items));return location.origin+(window.__p0?window.__p0.split('?')[0].split('#')[0]:location.pathname)+'?'+q.toString()}
 const msg=$('msg');
 // N229: „Udostępnij” (N234; dawniej „Wyślij jako obrazek”, obrazek.js) – obrazek z wynikiem powstaje w przeglądarce, niczego nie wysyłamy. Kwoty użytkownika są TYLKO na obrazku:
 // wiadomość to „Sprawdź swoje:” + krótki adres z ?z=obraz (bez liczb). Na #53 napis przycisku „Udostępnij komuś, kto pali” (c.ud.l).
 if(window.ILE_OBRAZ)$('share').onclick=()=>{const w=wartosci();if(w.bad){msg.textContent='Popraw liczby – wtedy zrobię obrazek.';return}
  const r=c.f(w.v),h=$('h1');window.ILE_OBRAZ.wyslij(Object.assign(window.ILE_OBRAZ.zKalkulatora(c,r,w.v,h?h.textContent.trim():''),linkWyniku()),{msg})};
 // N234: „Zapisz obrazek w telefonie” pod „Udostępnij” – sam plik PNG
 if(window.ILE_OBRAZ&&$('share-zap'))$('share-zap').onclick=()=>{const w=wartosci();if(w.bad){msg.textContent='Popraw liczby – wtedy zrobię obrazek.';return}
  const r=c.f(w.v),h=$('h1');window.ILE_OBRAZ.zapisz(window.ILE_OBRAZ.zKalkulatora(c,r,w.v,h?h.textContent.trim():''),{msg})};
 else $('share').onclick=async()=>{const u=link();let tx='';   // N221b: c.ud.t(r,v) = gotowe zdanie z kwotą z liczb użytkownika (np. „Udostępnij komuś, kto pali”)
  try{if(c.ud&&c.ud.t){const w=wartosci();if(!w.bad)tx=String(c.ud.t(c.f(w.v),w.v)||'')}}catch(e){tx=''}
  if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share(tx?{title:c.t+' – Ile Naprawdę',text:tx,url:u}:{title:c.t+' – Ile Naprawdę',url:u});return}catch(e){if(e&&e.name==='AbortError')return}}
  const sk=tx?tx+' '+u:u;
  try{await navigator.clipboard.writeText(sk)}catch(e){const t=document.createElement('textarea');t.value=sk;document.body.appendChild(t);t.select();try{document.execCommand('copy')}catch(_){}t.remove()}
  msg.textContent=tx?'Skopiowano tekst z linkiem – wklej i wyślij.':'Skopiowano link z Twoimi liczbami.';setTimeout(()=>{msg.textContent=''},4000)};
 // POLICZ TEŻ: dwa inne rachunki (najpierw z tego samego działu)
 const sc=x=>(c.rel&&c.rel.includes(x.id)?2:0)+(x.cat===c.cat?1:0),inne=KALK.filter(x=>x.id!==c.id).sort((a,b)=>sc(b)-sc(a)).slice(0,3),mini=$('mini');
 if(mini&&!mini.children.length)inne.forEach(x=>{const a=el('a');a.href=url(x.id);const ee=ODCINKI.filter(o=>o.id===x.id).map(o=>o.nr).sort((p,q)=>q-p)[0];
  a.appendChild(el('small',null,(ee?'#'+ee+' · ':'')+CATS[x.cat]));a.appendChild(el('p',null,x.krot));mini.appendChild(a)});
 // ---------- N409: gwiazdka z liczbami i wysłany wynik (liczby.js) ----------
 function baza(x){return String(c.wst&&c.wst.set&&c.wst.set[x.id]!=null?c.wst.set[x.id]:x.v)}
 function wart(x){const e=$('f_'+x.id);return x.chk?(e.checked?'1':'0'):e.value.trim()}
 function inna(x,b){const w=wart(x);return x.chk||x.opt||x.txt?w!==b:!(w===b.trim()||num(w)===num(b))}
 function zmienione(x){return !$('f_'+x.id).closest('.f').hidden&&inna(x,baza(x))}
 const listaMoja=()=>c.lista&&c.zS(items)!==c.zS(LISTA_DOMYSLNA)?c.zS(items):null;
 const przyklad=()=>{const b=c.wst&&!c.wst.film&&SP&&SP.querySelector('button.w.on b');return b?b.textContent:''};
 // liczby zmienione przez człowieka (pole nietknięte zostaje przy cenie z automatu); caly = razem z liczbami wstawionego przykładu (do wysłania: odbiorca ma widzieć dokładnie ten wynik)
 const moje=caly=>{const o={v:{}},e=przyklad();c.in.forEach(x=>{const b=caly&&e?String(x.v):baza(x);if(!$('f_'+x.id).closest('.f').hidden&&inna(x,b)&&(!LB||LB.sprawdz(c,x.id,wart(x))!=null))o.v[x.id]=wart(x)});if(e)o.e=e;const l=listaMoja();if(l&&LB&&LB.lista(l))o.l=l;return o};
 const saMoje=o=>Object.keys(o.v).length>0||!!o.l;
 // link „Udostępnij”: stały adres kalkulatora + liczby po „#”; bez zmian w polach = krótki adres jak dotąd
 function linkWyniku(){if(!LB)return{};const o=moje(true),h=LB.doAdresu(o);if(!h)return c.wst&&c.wst.film?{link:window.ILE_OBRAZ.link('/kalkulatory/'+c.id+'/')+'&film='+c.wst.film}:{};
  return{link:window.ILE_OBRAZ.link('/kalkulatory/'+c.id+'/')+(c.wst&&c.wst.film?'&film='+c.wst.film:'')+h}}
 const LZ=LB&&$('lz-z'),LG=LB&&$('lz-g'),LU=LB&&$('lz-u'),gw=$('ul-gw');
 const guzik=(t,f)=>{const b=el('button','lz-b',t);b.type='button';b.onclick=f;return b};
 let kom='';
 function zapiszMoje(){const o=moje(),d={v:o.v};if(o.l)d.l=o.l;if(o.e)d.e=o.e;if(c.wst&&c.wst.film)d.f=String(c.wst.film);
  if(LB.zapisz(c.id,d)){ZAP=LB.odczyt(c);ZAP_JEST=true;kom='zapisane'}else kom='blad';pasek()}
 const takieSame=()=>{const z=LB.odczyt(c);if(!z)return false;const o=moje(),n=x=>Object.keys(x.v).sort().map(k=>{const p=c.in.find(y=>y.id===k);return k+'='+(p&&(p.opt||p.chk||p.txt)?x.v[k]:num(x.v[k]))}).join('&')+'|'+(x.e||'')+'|'+(x.l||'');return n(o)===n(z)&&(z.f||'')===String(c.wst&&c.wst.film||'')};
 function pasek(){if(!LZ)return;const w=wartosci(),o=moje(),sa=saMoje(o)&&!w.bad,gwiazda=gw&&gw.getAttribute('aria-pressed')==='true',te=takieSame();
  LZ.textContent='';const dd=z=>z&&z.d?' '+z.d.slice(8)+'.'+z.d.slice(5,7):'';
  if(kom==='blad')LZ.appendChild(el('span',null,'Ta przeglądarka nie pozwala zapisać liczb.'));
  else if(te&&sa){LZ.appendChild(el('span',null,(kom==='zapisane'?'★ Zapamiętane w tym telefonie.':'★ Twoje liczby, zapamiętane w tym telefonie'+dd(LB.odczyt(c))+'.')));LZ.appendChild(guzik('Usuń liczby',()=>{LB.usun(c.id);ZAP=null;ZAP_JEST=false;kom='usuniete';pasek()}))}
  else if(kom==='usuniete')LZ.appendChild(el('span',null,'Usunięte z tego telefonu.'));
  else if(sa){LZ.appendChild(guzik(ZAP_JEST?'☆ Zapamiętaj nowe liczby':'☆ Zapamiętaj moje liczby',()=>{if(gw&&!gwiazda)gw.click();else zapiszMoje()}));LZ.appendChild(el('span',null,'Tylko w tym telefonie. Nic nie wysyłamy.'))}
  else if(ZAP_JEST&&!BRAK_PRZ){const a=el('a','lz-b','Wstaw moje zapamiętane liczby');a.href=location.pathname;LZ.appendChild(a)}
  else if(BRAK_PRZ&&ZAP_JEST){LZ.appendChild(el('span',null,'Zapamiętany przykład jest już nieaktualny – wpisz liczby jeszcze raz.'));LZ.appendChild(guzik('Usuń liczby',()=>{LB.usun(c.id);ZAP_JEST=false;kom='usuniete';pasek()}))}
  if(kom)LZ.setAttribute('role','status');   // czytnik ekranu słyszy skutek kliknięcia (przy wczytaniu – nie)
  LZ.hidden=!LZ.childNodes.length;
  // napis nad polami: czyje to liczby
  const tuOd=OD&&c.in.every(x=>!(x.id in OD.v)||!inna(x,String(OD.v[x.id])))&&(!OD.l||c.zS(items)===OD.l);
  LG.textContent='';LG.hidden=!tuOd;if(tuOd){LG.appendChild(el('span',null,'To liczby od osoby, która to wysłała.'));LG.appendChild(guzik('Pokaż zwykły przykład',()=>{$('rst').click();LG.hidden=true}))}
  if(LU)LU.hidden=!saMoje(moje(true))||w.bad}
 if(LZ){const po=()=>setTimeout(()=>{if(kom&&kom!=='blad'&&!takieSame())kom='';pasek()},0);box.addEventListener('input',po);box.addEventListener('change',po);box.addEventListener('click',po);if(SP)SP.addEventListener('click',po);
  // gwiazdka: ulubione.js zapisał już id; liczby dokładamy tylko, gdy człowiek jakieś zmienił. Zdjęcie gwiazdki kasuje też liczby.
  if(gw)gw.addEventListener('click',()=>setTimeout(()=>{if(gw.getAttribute('aria-pressed')==='true'){if(saMoje(moje())&&!wartosci().bad)zapiszMoje();else pasek()}else{if(LB.odczyt(c)){LB.usun(c.id);kom='usuniete'}ZAP=null;ZAP_JEST=false;pasek()}},0));
  setTimeout(pasek,0)}
 if(DOPRZ&&przyc(DOPRZ)){const b=przyc(DOPRZ);c.wst=JSON.parse(b.dataset.w);opisPrzykladu(b)}else if(FV)opisPrzykladu(null);
 if(c.start)c.start(ustaw,P);   // N266: zgodność pól na starcie (Wigilia: ?p=12 z adresu → ptaszki 12 potraw)
 run();document.body.classList.remove('fw-cz');
}

/* ---------- start ---------- */
const s=document.body.dataset.strona;
if(s==='home'){
 const h=location.hash.slice(1);
 if(h&&calc(h)){location.replace(url(h));}   // stare adresy /#id -> /kalkulatory/id/
 else home();
 window.addEventListener('hashchange',()=>{const g=location.hash.slice(1);if(g&&calc(g))location.replace(url(g))});
}else if(s==='kalk'){
 const c=calc(document.body.dataset.id);if(c)kalk(c);
}
})();
