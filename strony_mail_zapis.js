// Ile Naprawdę – N259 (SZKIC, gałąź n259-tygodnik-mail – NIE wdrożone): formularz „Tygodnik mailem”.
// Jedno pole (e-mail) + zgoda + przycisk. Bez skryptów i ciasteczek z zewnątrz: przeglądarka wysyła adres TYLKO do naszego
// Workera (POST /zapis), Worker przekazuje go do usługi mailowej, która sama wysyła mail z linkiem potwierdzającym (double opt-in).
// Dopóki adres nie zostanie potwierdzony, nie wysyłamy nic poza tym jednym mailem. Pokazuje się TYLKO, gdy dane/tygodnik_mail.json
// ma "wlaczony": true (decyzja Pawła); miejsce: /tydzien/ (archiwum tygodnika) i strona wydania – nie na głównej, nie w menu (N234).
'use strict';
const fs = require('fs');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cfg = () => { try { return JSON.parse(fs.readFileSync('dane/tygodnik_mail.json', 'utf8')); } catch (e) { return { wlaczony: false }; } };

function formularz(baza = '') {
  const C = cfg();
  if (C.wlaczony !== true || !C.url) return '';
  return `<section class="card tm-zapis" aria-labelledby="htm"><h2 id="htm">Tygodnik mailem</h2>
<p class="pyt">Raz w tygodniu, w niedzielę: co potaniało, co podrożało, jedna okazja i jedna porada. Bez reklam.</p>
<form id="ftm" novalidate>
 <label for="etm">Twój e-mail</label>
 <input id="etm" name="email" type="email" inputmode="email" autocomplete="email" maxlength="120" required placeholder="np. jan@poczta.pl">
 <label class="tm-zg"><input id="ztm" name="zgoda" type="checkbox" required> Chcę dostawać Tygodnik Ile Naprawdę. Wypiszę się w każdej chwili linkiem z maila. <a href="${baza}/prywatnosc/#tygodnik">Prywatność</a></label>
 <input class="sr" tabindex="-1" autocomplete="off" name="www" id="wtm" aria-hidden="true">
 <button class="cta" type="submit" id="btm">Zapisz mnie</button>
 <p class="pmsg" id="mtm" role="status" aria-live="polite"></p>
</form></section>
<script>(function(){var f=document.getElementById('ftm');if(!f)return;var e=document.getElementById('etm'),z=document.getElementById('ztm'),m=document.getElementById('mtm'),b=document.getElementById('btm'),t0=Date.now();
f.addEventListener('submit',function(ev){ev.preventDefault();var a=e.value.trim();
if(!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(a)){m.textContent='Wpisz poprawny adres e-mail.';m.className='pmsg zle';e.focus();return}
if(!z.checked){m.textContent='Zaznacz zgodę – bez niej nie możemy wysyłać tygodnika.';m.className='pmsg zle';return}
b.disabled=true;m.className='pmsg';m.textContent='Wysyłam…';
fetch(${JSON.stringify(C.url)},{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:a,zgoda:true,www:document.getElementById('wtm').value,ms:Date.now()-t0})})
.then(function(r){return r.json().catch(function(){return{ok:false}})}).then(function(j){m.textContent=j.ok?'Sprawdź skrzynkę i kliknij link potwierdzający. Bez kliknięcia nic nie wyślemy.':(j.tekst||'Nie udało się zapisać. Spróbuj jeszcze raz.');m.className='pmsg '+(j.ok?'ok':'zle');if(j.ok)e.value='';b.disabled=false})
.catch(function(){m.textContent='Nie udało się zapisać. Sprawdź internet i spróbuj jeszcze raz.';m.className='pmsg zle';b.disabled=false})})})()</script>`;
}

module.exports = { formularz };
