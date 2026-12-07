"use strict";
const $=s=>document.querySelector(s);
const money=n=>(n/100).toLocaleString('pl-PL',{minimumFractionDigits:2,maximumFractionDigits:2})+' zł';
const amount=n=>(n/100).toFixed(2).replace('.',',');
const parseMoney=s=>{const t=String(s).trim().replace(/\s/g,'').replace(',','.');return /^\d+(\.\d{1,2})?$/.test(t)?Math.round(Number(t)*100):NaN};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sum=a=>a.reduce((x,y)=>x+y,0);
const names={card:'Karta',cash:'Gotówka',blik:'BLIK',split:'Gotówka + karta'};
const ops=[['cancel','×','Anuluj paragon'],['refund','↶','Zwrot / reklamacja'],['mistake','⚠','Oczywista pomyłka'],['deposit','♻','Zwrot kaucji'],['open','▣','Otwarcie zmiany'],['cashout','↗','Wypłata kasowa'],['count','▤','Rozlicz szufladę'],['daily','▥','Raport dobowy'],['monthly','▦','Raport miesięczny'],['paper','▧','Wymiana papieru'],['procedure','?','Procedura']];
const KEY='kasa-lab-pl-v1';
let progress={};try{progress=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch{}
let level=0, stepIndex=0, page='map', cart={}, nip='', events=new Set(), errors=0,hints=0,attempt=0,category='Wszystkie',query='', payment=null, lastReceipt=null, modalClose=null, ledger={}, toastTimer;
let stageStart=Date.now();
let nipMode=false, menuIndex=-1, keyBuffer='', selectedId=null, pendingWeight=null, keyStatus='GOTOWA DO SPRZEDAŻY';
const current=()=>LEVELS[level], step=()=>current().steps[stepIndex];
const best=i=>Math.max(0,Math.min(3,Number(progress[i+1])||0));
const unlocked=i=>i===0||best(i-1)>0||best(i)>0;
const star=n=>'★'.repeat(n)+'☆'.repeat(3-n);
function save(){try{localStorage.setItem(KEY,JSON.stringify(progress))}catch{notify('Przeglądarka zablokowała zapis postępów.','warn')}}
function notify(msg,kind='info'){const t=$('#toast');t.innerHTML=esc(msg);t.className='toast visible '+kind;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.className='toast',3400)}
function wrong(msg){errors++;notify(msg,'error');updateCounter();return false}
function updateCounter(){const x=$('#counter');if(x)x.textContent=errors+' błędów · '+hints+' podpowiedzi'}
function header(){const done=LEVELS.filter((_,i)=>best(i)).length,stars=sum(LEVELS.map((_,i)=>best(i)));return '<header><button class="brand" data-act="map"><span class="logo">K<span>.</span></span><span>KASA<span class="brand-accent">LAB</span><small>AKADEMIA KASJERA</small></span></button><div class="top-progress"><span class="progress-label">POSTĘP KURSU</span><div class="bar"><i style="width:'+done*2+'%"></i></div><b>'+done+'/50</b></div><div class="top-stars">★ <b>'+stars+'</b><span>/150</span></div><button class="icon-btn author-icon" data-act="about" aria-label="O autorze i feedback" title="O autorze i feedback">✉</button><button class="icon-btn" data-act="info" aria-label="Informacje">?</button></header>'}
function renderMap(){page='map';closeModal();const done=LEVELS.filter((_,i)=>best(i)).length;const next=LEVELS.findIndex((_,i)=>!best(i));$('#app').innerHTML=header()+'<main class="map"><section class="hero"><div><div class="eyebrow"><span class="status"></span> SKLEP SZKOLENIOWY • STANOWISKO 01</div><h1>Dzień dobry!<br><em>Otwieramy kasę.</em></h1><p>Przećwicz obsługę kasy w 50 zadaniach — od pierwszego paragonu do samodzielnej zmiany.</p><button class="primary large" data-act="start" data-i="'+(next<0?49:next)+'">'+(done===0?'Rozpocznij trening':done===50?'Powtórz egzamin':'Kontynuuj trening')+' <span>▶</span></button></div><div class="hero-graphic"><div class="shop-sign">KASA 01<span>STANOWISKO TRENINGOWE</span></div><div class="wood-counter" aria-hidden="true"></div><div class="pos-illustration"><div class="pos-top"><span>KASA / TRYB DEMO</span><span class="status"></span></div><div class="pos-display"><small>SUMA DO ZAPŁATY</small><strong>16,97 <i>PLN</i></strong><div><span>3 POZYCJE</span><span>GOTOWA</span></div></div><div class="pos-keys">'+Array.from({length:12},(_,i)=>'<i'+(i===11?' class="green"':'')+'>'+(i<9?i+1:['C','0','OK'][i-9])+'</i>').join('')+'</div></div><div class="paper-illustration"><b>KASA LAB</b><div>PARAGON TRENINGOWY</div><hr>Chleb <span>5,49</span><br>Mleko <span>3,99</span><br>Masło <span>7,49</span><hr><strong>SUMA</strong><span>16,97</span><div class="stars big">★★★</div></div></div></section><div class="section-title"><div><div class="eyebrow">TWOJA ŚCIEŻKA</div><h2>Mapa poziomów</h2></div><div class="legend"><span>★ zaliczone</span><span>🔒 zablokowane</span></div></div>'+GROUPS.map(([title,desc],g)=>'<section class="chapter"><div class="chapter-head"><span class="chapter-no">'+String(g+1).padStart(2,'0')+'</span><div><h3>'+title+'</h3><p>'+desc+'</p></div><span class="chapter-stars">★ '+sum(Array.from({length:10},(_,i)=>best(g*10+i)))+'/30</span></div><div class="levels">'+LEVELS.slice(g*10,g*10+10).map((l,j)=>{const i=g*10+j,n=best(i),u=unlocked(i);return '<button class="level '+(!u?'locked':n?'passed':'active-level')+'" '+(!u?'disabled':'data-act="start" data-i="'+i+'"')+'><span class="level-num">'+(i+1)+'</span><span class="level-name">'+esc(l.title)+'</span><span class="stars">'+(u?star(n):'🔒')+'</span></button>'}).join('')+'</div></section>').join('')+'<footer>Tryb edukacyjny • Dokumenty niefiskalne • Postępy zapisane w tej przeglądarce <div class="footer-links"><button class="text-btn" data-act="about">O autorze i feedback</button><button class="text-btn" data-act="info">Zasady i źródła</button><a class="text-btn" href="/prywatnosc.html" target="_blank" rel="noopener">Polityka prywatności</a><a class="text-btn" href="/admin/">Panel autora</a></div></footer></main>'}
function start(i){if(!unlocked(i))return;level=i;stepIndex=0;errors=0;hints=0;attempt=0;ledger={opening:0,cash:0,card:0,deposit:0,out:0,sales:0,receipts:[]};page='game';startStage();window.scrollTo(0,0)}
function startStage(){operationFlow=null;closeModal();menuIndex=-1;nipMode=false;cart={};nip=step().initialNip||'';events=new Set();category='Wszystkie';query='';payment=null;lastReceipt=null;stageStart=Date.now();keyBuffer='';selectedId=null;pendingWeight=null;keyStatus='GOTOWA DO SPRZEDAŻY';if(step().initial)for(const [id,qty] of Object.entries(step().initial))cart[id]={qty,discount:0};selectedId=Object.keys(cart).at(-1)||null;renderGame()}
function lineGross(id,r){return Math.round(P[id].price*r.qty*(100-r.discount)/100)}
function total(){return sum(Object.entries(cart).map(([id,r])=>lineGross(id,r)+Math.round(P[id].deposit*r.qty)))}
function saleGross(){return sum(Object.entries(cart).map(([id,r])=>lineGross(id,r)))}
function depositTotal(){return total()-saleGross()}
function vatFor(gross,p){return Math.round(gross*p.vat/(100+p.vat))}
function stageLabel(s){if(s.type==='sale')return 'Sprzedaż i płatność';return ({cancel:'Anulowanie otwartej transakcji',refund:'Ewidencja zwrotów i reklamacji',mistake:'Ewidencja oczywistych pomyłek',deposit:'Zwrot opakowań',open:'Otwarcie zmiany',cashout:'Wypłata do sejfu',count:'Rozliczenie gotówki',daily:'Raport dobowy',monthly:'Raport miesięczny',paper:'Wymiana papieru',procedure:'Decyzja proceduralna'})[s.type]}
function stageDescription(s){if(current().steps.length===1)return stageLabel(s);if(s.type==='sale')return Object.entries(s.items).map(([id,q])=>P[id].name+' × '+q.toLocaleString('pl-PL')+(P[id].unit==='kg'?' kg':'')).join(', ')+' · '+names[s.method]+(s.tender?' · '+money(s.tender):'');if(s.type==='deposit')return 'Zwrot '+s.pet+' opakowań PET / puszek oraz '+s.glass+' szklanych.';if(s.type==='open'||s.type==='cashout')return stageLabel(s)+' · '+money(s.amount);return stageLabel(s)}
const CHARACTERS=[
 {name:'Anna',role:'Klientka',skin:'#e6ad89',hair:'#744735',shirt:'#547f94',bg:'#dbe9f0',style:'bob'},
 {name:'Marek',role:'Klient',skin:'#dba17f',hair:'#4e4038',shirt:'#63896f',bg:'#e1eee0',style:'short',beard:true},
 {name:'Zofia',role:'Klientka',skin:'#f1cbb3',hair:'#c9b8a7',shirt:'#8b7098',bg:'#ece4f3',style:'short',glasses:true},
 {name:'Kamil',role:'Klient',skin:'#b98561',hair:'#322c2b',shirt:'#c69148',bg:'#f4e7d2',style:'curly'},
 {name:'Ola',role:'Klientka',skin:'#edbc9c',hair:'#b76b3c',shirt:'#567c9e',bg:'#dce7f3',style:'long'},
 {name:'Piotr',role:'Klient',skin:'#c58b67',hair:'#583d2b',shirt:'#8197ab',bg:'#e2ebef',style:'short',glasses:true},
 {name:'Iga',role:'Klientka',skin:'#a76a4d',hair:'#362728',shirt:'#b57b8d',bg:'#f1dfe6',style:'curly'},
 {name:'Tomasz',role:'Klient',skin:'#e8b99a',hair:'#8a8078',shirt:'#777aa1',bg:'#e8e7f2',style:'short',beard:true},
 {name:'Ewa',role:'Klientka',skin:'#edb79a',hair:'#432f32',shirt:'#b98555',bg:'#f2e7d9',style:'bob',glasses:true},
 {name:'Paweł',role:'Klient',skin:'#a97656',hair:'#292b29',shirt:'#4f8d8a',bg:'#dceeed',style:'short'},
 {name:'Magda',role:'Kierowniczka',skin:'#e6ad89',hair:'#754b39',shirt:'#24594d',bg:'#d9eee3',style:'bob',manager:true},
 {name:'Robert',role:'Kierownik',skin:'#ddb092',hair:'#4b4542',shirt:'#285e53',bg:'#dbeee5',style:'short',glasses:true,manager:true}
];
const MANAGER_LINES={
 37:'Przyjmujemy zwrot tej pasty. Zwrot 12,99 zł już rozliczyliśmy. Zapisz go w ewidencji.',
 38:'Uznaliśmy reklamację proszku. Zwrot 15 zł już rozliczyliśmy. Uzupełnij ewidencję.',
 41:'Dzień dobry! Masz tu 200 zł na wydawanie reszty. Otwórz zmianę.',
 42:'Odłóż proszę sto złotych z szuflady do sejfu i zarejestruj wypłatę.',
 45:'Ta kasa nie działa. Obok mamy sprawną kasę rezerwową. Co zrobisz?',
 46:'Na dziś już koniec sprzedaży. Zrób raport dobowy, proszę.',
 47:'Listopad zamknięty. Przygotuj raport miesięczny.',
 48:'Przeliczymy gotówkę. Porównaj stan z rozliczeniem i zapisz ewentualną różnicę.'
};
// Objective facts visible to the trainee, not spoken by the customer.
const WORKPLACE_NOTES={
 4:['Ćwiczenie: wprowadź jogurt kodem PLU.'],
 5:['Na opakowaniu jajek: kod kreskowy 5900000000106. W tym modelu wpisujesz EAN ręcznie, aby zasymulować skan.'],
 7:['Ćwiczenie: użyj klawisza ILOŚĆ.'],
 8:['Kod kawy jest nieczytelny. Odszukaj towar w wyszukiwarce ściągawki.'],
 9:['Stawki VAT są przypisane do towarów. Kasa nalicza je automatycznie.'],
 21:['Odczyt wagi: jabłka 0,750 kg.'],
 22:['Odczyt wagi: banany 1,200 kg; pomidory 0,450 kg.'],
 23:['Odczyt wagi: ziemniaki 1,500 kg.'],
 24:['Kierownik zatwierdził 10% rabatu na kawę.'],
 25:['Promocja zatwierdzona przez kierownika: 20% na masło, bez rabatu na chleb.'],
 28:['Na ladzie: 3 nieuszkodzone puszki i 2 nieuszkodzone butelki zwrotne, wszystkie z czytelnym znakiem kaucji oraz 1 puszka bez tego znaku. Sklep przyjmuje opakowania ręcznie.'],
 29:['Kierownik zatwierdził rabat 10% na colę. Kaucja nie podlega rabatowi.'],
 30:['Odczyt wagi: jabłka 0,600 kg. Woda 1,5 l.'],
 31:['Transakcja jeszcze otwarta. Płatność nie została pobrana.'],
 32:['Transakcja jeszcze otwarta. Płatność nie została pobrana.'],
 33:['Odczyt wagi: 0,820 kg. Na otwartym paragonie widnieje 2 kg.'],
 34:['Transakcja jeszcze otwarta. Płatność nie została pobrana.'],
 36:['Transakcja jeszcze otwarta. Na paragonie zapisano błędny NIP 1234567877. Płatność nie została pobrana.','Inny klient. Paragon bez NIP został już wydrukowany; zakup na firmę.'],
 37:['Paragon R-137 z 28.11.2026: pasta do zębów, 12,99 zł. Zwrot dopuszczony przez sklep; protokół podpisują obie strony.'],
 38:['Paragon R-138 z 29.11.2026: proszek do prania, 39,99 zł. Uznana reklamacja; protokół podpisują obie strony.'],
 39:['Oryginał paragonu R-139: 2 × masło, 14,98 zł. Kierownik rozliczył całą błędną płatność; nie pobieraj jej ponownie.', 'Poprawna sprzedaż po rozliczeniu pomyłki.'],
 40:['Oryginał paragonu R-140: kawa, 34,99 zł. Kierownik rozliczył całą błędną płatność.', 'Poprawna sprzedaż po rozliczeniu pomyłki.'],
 42:['Stan szuflady przed operacją: 300 zł.'],
 43:['Terminal nie zwrócił jednoznacznego wyniku poprzedniej próby.'],
 46:['Sprzedaż zakończona: obrót 320,50 zł.'],
 47:['Zakończony miesiąc: listopad 2026. Obrót 12 540,20 zł.'],
 48:['Stan początkowy 200 zł; wpływy gotówkowe 380,50 zł; karta 620 zł; wypłata do sejfu 100 zł; naliczono 480 zł.'],
 49:['','','Odczyt wagi: banany 0,800 kg. Woda 1,5 l.'],
 50:['','','Odczyt wagi: jabłka 1,250 kg.','Dwie nieuszkodzone puszki z czytelnym znakiem kaucji. Sklep przyjmuje zwroty ręcznie.']
};
// A fixed character per mission, with different customers as the queue advances.
function missionSpeaker(levelIndex=level,phase=stepIndex){
 const n=levelIndex+1,l=LEVELS[levelIndex];
 let isManager=false, managerIndex=phase%2, text=l.customer, customerIndex=(levelIndex*7+phase*3)%10;
 if(Object.hasOwn(MANAGER_LINES,n)){isManager=true;managerIndex=levelIndex%2;text=MANAGER_LINES[n]}
 if(n===43)text='Nie wiem, czy poszło. Może przyłożę kartę jeszcze raz?';
 const stages={
  26:[[false,'Dzień dobry, poproszę tę dużą wodę. Mam piątkę.'],[false,'Chwileczkę, na półce było 2,29 zł. Skąd te dodatkowe 50 groszy?']],
  27:[[false,'Poproszę dwie cole w puszce, ten napój w szklanej butelce i sok jabłkowy w kartonie. Kartą.'],[false,'A te dwa złote kaucji to za co dokładnie? Za sok też?']],
  36:[[false,'Przepraszam, podałem zły NIP. Powinno być 1234567883. Poproszę proszek do prania, kartą.'],[false,'Ojej, zapomniałem podać NIP. Czy da się jeszcze dopisać go do tego paragonu?']],
  39:[[true,'Klient zauważył, że na paragonie są dwa masła zamiast jednego. Błędną płatność już rozliczyliśmy. Zapisz pomyłkę, zanim nabijesz zakupy ponownie.'],[false,'Poproszę tylko jedno masło. Zapłacę kartą.']],
  40:[[true,'Pomyłka: zamiast mleka nabito kawę. Błędna płatność została już rozliczona. Zapisz korektę, potem sprzedaj mleko.'],[false,'Kupuję tylko mleko. Płacę kartą.']],
  44:[[true,'Skończył się papier. Wymień rolkę, zanim obsłużysz następną osobę.'],[false,'Dzień dobry, poproszę chleb i mleko. Płacę kartą.']],
  49:[[false,'Poproszę dwa mleka. Zapłacę kartą.'],[false,'Poproszę chleb i trzy bułki. Daję 20 zł.'],[false,'Poproszę te banany i dużą wodę. BLIK-iem.']],
  50:[[true,'Zaczynamy zmianę. Przekazuję Ci 200 zł gotówki na start. Otwórz zmianę.'],[false,'Dzień dobry! Poproszę chleb i dwa mleka. Płacę banknotem 50 zł.'],[false,'Poproszę jabłka, colę w puszce i torbę. Kartą.'],[false,'Mogę oddać te dwie puszki? Poproszę gotówkę.'],[true,'Przekaż 50 zł z szuflady do sejfu.'],[true,'Rozlicz stan gotówki w szufladzie. Stan fizyczny znajdziesz na wyświetlaczu kasy.'],[true,'Sprzedaż zakończona. Wykonaj raport dobowy.']]
 };
 if(stages[n]?.[phase]){[isManager,text]=stages[n][phase];managerIndex=n===50?1:0}
 if(n===26||n===27)customerIndex=(levelIndex*7)%10;
 return {character:CHARACTERS[isManager?10+managerIndex:customerIndex],text};
}
function avatarSVG(c){
 const skin=c.skin,hair=c.hair;
 const behind=c.style==='long'?'<path d="M22 32 Q19 12 49 10 Q79 13 78 35 L82 78 Q68 85 51 70 Q34 85 18 76Z" fill="'+hair+'"/>':c.style==='bob'?'<path d="M22 34 Q19 12 49 11 Q78 13 78 37 L79 60 Q71 72 51 64 Q30 72 20 60Z" fill="'+hair+'"/>':'';
 const top=c.style==='curly'?'<path d="M21 39 Q12 28 23 23 Q19 14 31 15 Q35 5 46 12 Q56 3 63 13 Q78 9 78 22 Q89 23 80 37 L76 45 L71 32 Q46 35 33 27 L25 44Z" fill="'+hair+'"/>':c.style==='short'?'<path d="M23 41 Q17 17 42 13 Q64 8 77 25 L76 40 L70 29 Q51 22 32 30 L27 43Z" fill="'+hair+'"/>':'<path d="M22 41 Q15 13 48 11 Q80 10 80 36 L74 45 L69 29 Q54 19 29 36 L25 49Z" fill="'+hair+'"/>';
 return '<svg class="speaker-avatar" viewBox="0 0 100 100" role="img" aria-label="Portret: '+esc(c.name)+'"><defs><clipPath id="avatar-crop"><circle cx="50" cy="50" r="50"/></clipPath></defs><g clip-path="url(#avatar-crop)"><circle cx="50" cy="50" r="50" fill="'+c.bg+'"/>'+behind+'<path d="M10 100 Q13 79 32 75 L40 70 H60 L68 75 Q88 79 90 100Z" fill="'+c.shirt+'"/><path d="M41 63 H59 V75 Q50 85 41 75Z" fill="'+skin+'"/><ellipse cx="25" cy="47" rx="5" ry="7" fill="'+skin+'"/><ellipse cx="75" cy="47" rx="5" ry="7" fill="'+skin+'"/><path d="M26 36 Q26 16 50 16 Q74 16 74 36 L74 50 Q72 62 62 69 Q50 78 38 69 Q28 62 26 50Z" fill="'+skin+'"/>'+top+(c.beard?'<path d="M28 52 Q34 58 39 61 Q50 64 61 61 Q66 59 72 52 Q70 69 57 73 Q47 77 37 69 Q30 64 28 52Z" fill="'+hair+'" opacity=".65"/>':'')+'<path d="M34 40 Q39 37 44 40 M56 40 Q61 37 66 40" fill="none" stroke="'+hair+'" stroke-width="2.1" stroke-linecap="round"/><circle cx="39.5" cy="46" r="2.2" fill="#243137"/><circle cx="60.5" cy="46" r="2.2" fill="#243137"/><path d="M50 46 L47 54 L51 55" stroke="#99674f" fill="none" stroke-width="1.25" stroke-linecap="round"/><path d="M44 60 Q50 63 56 60" fill="none" stroke="#7b453e" stroke-width="1.7" stroke-linecap="round"/>'+(c.glasses?'<g fill="none" stroke="#354753" stroke-width="2"><rect x="30" y="41" width="19" height="12" rx="4"/><rect x="51" y="41" width="19" height="12" rx="4"/><path d="M49 46 H51"/></g>':'')+(c.manager?'<path d="M37 73 L50 84 63 73" fill="none" stroke="#d7f0e2" stroke-width="3"/><rect x="62" y="86" width="19" height="8" rx="2" fill="#e1ede8"/><path d="M65 89 h13 M65 91 h8" stroke="#55766b" stroke-width="1"/>':'')+'</g></svg>';
}
function missionDialogue(){const {character:c,text}=missionSpeaker();const note=WORKPLACE_NOTES[level+1]?.[stepIndex];return '<div class="mission-dialogue '+(c.manager?'manager-dialogue':'')+'"><div class="speaker">'+avatarSVG(c)+'<span class="speaker-name">'+esc(c.name)+'</span><span class="speaker-role">'+esc(c.role)+'</span></div><div class="speech"><span class="speech-caption">'+(c.manager?'POLECENIE KIEROWNIKA':'KLIENT PRZY KASIE')+'</span><p>'+esc(text)+'</p>'+'</div></div>'+(note?'<div class="workplace-note"><b>NA STANOWISKU</b><span>'+esc(note)+'</span></div>':'')}

function mobileTabs(active){return '<nav class="mobile-tabs" aria-label="Widoki stanowiska">'+[['register','Kasa'],['codes','Kody PLU'],['receipt','Paragon']].map(([id,label])=>'<button type="button" data-act="mobile-tab" data-tab="'+id+'" aria-pressed="'+(id===active)+'">'+label+'</button>').join('')+'</nav>'}
function mobileTab(id){if(!['register','codes','receipt'].includes(id))return;const game=$('.game');if(!game)return;game.dataset.mobileView=id;game.querySelectorAll('.mobile-tabs button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===id)));}
function renderGame(){const s=step(),l=current(),g=Math.floor(level/10),mobileView='register';$('#app').innerHTML=header()+'<main class="game" data-mobile-view="'+mobileView+'"><nav class="crumb"><button class="text-btn" data-act="map">▦ Mapa poziomów</button><span> / '+esc(GROUPS[g][0])+'</span><span class="counter" id="counter">'+errors+' błędów · '+hints+' podpowiedzi</span></nav><section class="mission"><div class="mission-badge"><small>POZIOM</small><b>'+String(level+1).padStart(2,'0')+'</b><span>/50</span></div><div class="mission-text"><div class="eyebrow">'+esc(GROUPS[g][0])+' '+(l.steps.length>1?' · ETAP '+(stepIndex+1)+'/'+l.steps.length:'')+'</div><h1>'+esc(l.title)+'</h1>'+missionDialogue()+(l.steps.length>1?'<details class="mission-plan"><summary>Plan całego zadania</summary><p>'+esc(l.customer)+'</p></details>':'')+'</div><div class="mission-actions"><button class="secondary" data-act="hint">💡 Podpowiedź</button><button class="text-btn" data-act="restart">↻ Od nowa</button></div></section>'+(l.steps.length>1?'<div class="step-track">'+l.steps.map((v,i)=>'<div class="'+(i<stepIndex?'finished':i===stepIndex?'current':'')+'"><b>'+(i<stepIndex?'✓':i+1)+'</b><span>'+esc(stageLabel(v))+'</span></div>').join('')+'</div>':'')+mobileTabs(mobileView)+'<div class="workstation register-workstation"><section class="catalog panel codebook"><div class="panel-top"><div><span class="eyebrow">01 / ŚCIĄGAWKA</span><h2>Kody towarów</h2></div><span class="label-chip muted">TYLKO ODCZYT</span></div><p class="codebook-intro">Odszukaj kod PLU, wpisz go na klawiaturze kasy i zatwierdź przyciskiem PLU. Lista nie dodaje produktów.</p><div class="filters"><input id="search" aria-label="Szukaj produktu w ściągawce" placeholder="Szukaj po nazwie…" value="'+esc(query)+'"><div id="categories" class="categories"></div></div><div class="codebook-list" id="products"></div></section><section class="register-shell" aria-label="Panel kasy fiskalnej"><div class="register-brand"><div><b>KASA LAB</b><span> / MODEL TRENINGOWY</span></div><span class="register-power"><i></i> ONLINE</span></div><p class="register-instruction">Kod → <b>PLU</b>. <b>SUMA</b> — płatność. <b>MENU</b> — operacje kasy.</p><div class="register-lcd" aria-live="polite"><div class="lcd-top"><span id="keyMode">PLU / SPRZEDAŻ</span><span>PLN</span></div><div id="keyBuffer" class="lcd-digits">_</div><div id="keyStatus" class="lcd-status">GOTOWA DO SPRZEDAŻY</div><div id="operationContext" class="operation-context" hidden></div><div class="lcd-bottom"><span>SUMA PARAGONU</span><b id="keyTotal">'+money(total())+'</b></div></div><div class="register-keys">'+keypadMarkup()+'</div><div class="register-bottom"><span>TRYB NIEFISKALNY</span><span>PLU · EAN · WAGA</span></div><details class="register-guide"><summary>Jak obsługiwać kasę?</summary><p>Kod → PLU. Pełny kod kreskowy → EAN. Dla towaru ważonego: kod → PLU → masa → WAGA. Zaznacz pozycję paragonu, wpisz liczbę i naciśnij ILOŚĆ lub RABAT. STORNO usuwa pozycję. NIP: wpisz 10 cyfr i naciśnij NIP. Aby zmienić zapisany NIP, naciśnij NIP, C, wpisz nowy numer i zatwierdź NIP. SUMA przechodzi do płatności. MENU otwiera operacje: wybierz strzałkami, zatwierdź SUMA, wróć C.</p><p>Możesz też używać cyfr z fizycznej klawiatury, Enter (PLU/EAN), Backspace i Escape (C). Wklejanie kodów jest wyłączone.</p></details></section><section class="checkout panel"><div class="panel-top"><div><span class="eyebrow">02 / PARAGON</span><h2>Aktywna sprzedaż</h2></div><span class="label-chip muted">NIEFISKALNY</span></div><div class="display"><small>DO ZAPŁATY</small><div><strong id="grand">'+money(total())+'</strong></div><div class="display-sub"><span id="itemsCount">0 pozycji</span><span id="vatSum">VAT: 0,00 zł</span></div></div><div id="receipt" class="receipt"></div><div id="summary" class="summary"></div></section></div><section id="paperwork" class="paperwork" hidden></section><footer>Stanowisko szkoleniowe • Fikcyjne ceny, kody i paragony • '+(best(level)?'Najlepszy wynik: '+star(best(level)):'Ukończ misję, aby odblokować kolejny poziom.')+'</footer></main>';renderCatalog();renderCart();renderKeypad();$('#search').addEventListener('input',e=>{query=e.target.value;if(query.trim())events.add('search');renderCatalog()})}
function renderCatalog(){const cats=['Wszystkie',...new Set(PRODUCTS.map(p=>p.cat))];$('#categories').innerHTML=cats.map(c=>'<button class="chip '+(category===c?'selected':'')+'" data-act="cat" data-cat="'+esc(c)+'">'+esc(c)+'</button>').join('');const list=PRODUCTS.filter(p=>(category==='Wszystkie'||p.cat===category)&&(!query||[p.name,p.id,p.ean].some(v=>v.toLowerCase().includes(query.toLowerCase()))));$('#products').innerHTML=list.length?'<table class="codes" aria-label="Lista kodów PLU"><thead><tr><th>PLU</th><th>Towar</th><th>Cena</th></tr></thead><tbody>'+list.map(p=>'<tr><td class="code-number">'+p.id+'</td><td><b>'+esc(p.name)+'</b>'+(p.deposit?'<small>+ '+money(p.deposit)+' kaucji</small>':'')+'</td><td>'+money(p.price)+'<small>/'+p.unit+'</small></td></tr>').join('')+'</tbody></table>':'<p class="empty">Nie znaleziono produktów.</p>'}

function renderCart(){const entries=Object.entries(cart);$('#grand').textContent=money(total());$('#itemsCount').textContent=entries.length+' poz.';$('#vatSum').textContent='VAT: '+money(sum(entries.map(([id,r])=>vatFor(lineGross(id,r),P[id]))));if(!cart[selectedId])selectedId=entries.at(-1)?.[0]||null;$('#receipt').innerHTML=entries.length?entries.map(([id,r])=>{const p=P[id];return '<button class="receipt-line receipt-select '+(selectedId===id?'selected-line':'')+'" data-act="select-line" data-id="'+id+'" aria-pressed="'+(selectedId===id)+'"><div class="line-name"><strong>'+esc(p.name)+'</strong><small>PLU '+id+' · VAT '+p.vat+'%'+(r.discount?' · rabat '+r.discount+'%':'')+'</small><small>'+r.qty.toLocaleString('pl-PL',{maximumFractionDigits:3})+' '+p.unit+' × '+money(p.price)+'</small></div><div class="line-end"><b>'+money(lineGross(id,r))+'</b>'+(selectedId===id?'<span class="selected-tag">WYBRANA</span>':'')+'</div></button>'}).join(''):'<div class="empty-receipt"><div>▤</div><b>Paragon jest pusty</b><p>Wprowadź kod na klawiaturze kasy.</p></div>';$('#summary').innerHTML='<div><span>Wartość produktów</span><b>'+money(saleGross())+'</b></div>'+(depositTotal()?'<div><span>Kaucja (poza wartością towarów)</span><b>'+money(depositTotal())+'</b></div>':'')+'<div class="total-line"><span>Razem do zapłaty</span><b>'+money(total())+'</b></div>';$('#summary').innerHTML+=nip?'<div><span>NIP nabywcy</span><b>'+esc(nip)+'</b></div>':'';renderKeypad()}
function keypadMarkup(){const rows=[
[['MENU','menu','key-menu']],
[['7','7'],['8','8'],['9','9'],['PLU','PLU','key-plu']],
[['4','4'],['5','5'],['6','6'],['EAN','EAN','key-function']],
[['1','1'],['2','2'],['3','3'],['ILOŚĆ','qty','key-function']],
[['0','0'],['00','00'],[',',','],['WAGA','weight','key-function']],
[['C','clear','key-clear'],['⌫','back','key-clear'],['▲','prev','key-function'],['▼','next','key-function']],
[['RABAT','discount','key-function'],['STORNO','remove','key-danger'],['NIP','nip','key-function'],['SUMA','pay','key-total']]
];return rows.flat().map(([label,key,klass=''])=>'<button type="button" class="register-key '+klass+'" data-act="key" data-key="'+key+'" aria-label="'+esc(label==='⌫'?'Cofnij znak':label==='▲'?'Poprzednia pozycja':label==='▼'?'Następna pozycja':label)+'">'+label+'</button>').join('')}
function renderKeypad(){const b=$('#keyBuffer');if(!b)return;if(operationFlow)return renderOperation();if($('#operationContext'))$('#operationContext').hidden=true;if(menuIndex>=0){b.textContent=(menuIndex+1)+'. '+ops[menuIndex][2];$('#keyMode').textContent='MENU KASY · '+(menuIndex+1)+'/'+ops.length;$('#keyStatus').textContent='▲ ▼ WYBIERZ · SUMA OK · C WRÓĆ';$('#keyTotal').textContent=money(total());b.classList?.add('menu-selection');return}b.classList?.remove('menu-selection');b.textContent=keyBuffer||'_';if(nipMode){$('#keyMode').textContent='NIP NABYWCY · '+keyBuffer.length+'/10';$('#keyStatus').textContent=keyStatus;$('#keyTotal').textContent=money(total());return}$('#keyMode').textContent=pendingWeight?'WAGA · '+P[pendingWeight].name:'PLU / SPRZEDAŻ';$('#keyStatus').textContent=keyStatus;$('#keyTotal').textContent=money(total())}
function setKeyStatus(msg){keyStatus=msg;renderKeypad()}
function keyError(msg){setKeyStatus(msg.toUpperCase());return wrong(msg)}
function selectedLine(id){if(!cart[id])return;selectedId=id;renderCart();setKeyStatus('WYBRANO: '+P[id].name.toUpperCase())}
function moveLine(delta){const ids=Object.keys(cart);if(!ids.length)return keyError('Brak pozycji paragonu.');const i=ids.indexOf(selectedId),next=ids[Math.max(0,Math.min(ids.length-1,i+delta))];selectedLine(next)}
function submitCode(mode){
 if(!saleGuard())return;
 if(pendingWeight)return keyError('Najpierw podaj masę i zatwierdź WAGA lub anuluj C.');
 if(!keyBuffer)return keyError('Wprowadź kod produktu.');
 const p=PRODUCTS.find(p=>mode==='plu'?p.id===keyBuffer:p.ean===keyBuffer);
 if(!p)return keyError('Nie znaleziono kodu '+mode.toUpperCase()+'.');
 events.add(mode);keyBuffer='';
 if(p.unit==='kg'){pendingWeight=p.id;setKeyStatus('WPISZ MASĘ W KG, NACIŚNIJ WAGA');return}
 cart[p.id]??={qty:0,discount:0};cart[p.id].qty++;selectedId=p.id;
 setKeyStatus('DODANO: '+p.name.toUpperCase());renderCart();
}
function parseKeyQuantity(){return /^\d+(?:,\d{1,3})?$/.test(keyBuffer)?Number(keyBuffer.replace(',','.')):NaN}
function keypadQuantity(weight=false){
 if(!saleGuard())return;
 const id=pendingWeight||selectedId,p=P[id];
 if(!p||(!pendingWeight&&!cart[id]))return keyError('Wybierz pozycję paragonu.');
 if(pendingWeight&&!weight)return keyError('Potwierdź masę przyciskiem WAGA.');
 if(weight&&p.unit!=='kg')return keyError('Wybrany towar nie jest ważony.');
 const v=parseKeyQuantity();
 if(!Number.isFinite(v)||v<=0||v>100||(p.unit==='szt.'&&!Number.isInteger(v)))return keyError('Wprowadź poprawną ilość lub masę.');
 const old=cart[id]?.qty||0;
 cart[id]={qty:pendingWeight?Math.round((old+v)*1000)/1000:v,discount:cart[id]?.discount||0};
 if(p.unit==='kg')events.add('weight');events.add('qty');events.add('edit');
 selectedId=id;keyBuffer='';pendingWeight=null;setKeyStatus('ZAPISANO: '+p.name.toUpperCase());renderCart();
}
function keypadDiscount(){
 if(!saleGuard())return;
 if(!selectedId||!cart[selectedId])return keyError('Zaznacz pozycję do rabatu.');
 const s=step(),v=parseKeyQuantity();
 if(s.discount?.id!==selectedId)return keyError('Brak autoryzacji rabatu na ten produkt.');
 if(!Number.isInteger(v)||v<0||v>100)return keyError('Wpisz rabat procentowy 0–100.');
 cart[selectedId].discount=v;keyBuffer='';setKeyStatus('RABAT '+v+'% ZASTOSOWANY');renderCart();
}
function toggleRegisterMenu(){menuIndex=menuIndex<0?0:-1;renderKeypad()}
function handleMenuKey(key){
 if(key==='menu'||key==='clear'||key==='back'){menuIndex=-1;renderKeypad();return}
 if(key==='prev'||key==='next'){menuIndex=(menuIndex+(key==='prev'?-1:1)+ops.length)%ops.length;renderKeypad();return}
 if(/^\d{1,2}$/.test(key)&&Number(key)>=1&&Number(key)<=ops.length){menuIndex=Number(key)-1;renderKeypad();return}
 if(key==='pay'||key==='PLU'){const op=ops[menuIndex][0];menuIndex=-1;renderKeypad();opDialog(op);return}
 // Other sale keys have no action while the menu is open.
}
function handleKey(key){
 if(page!=='game')return;
 if(payment?.authorized)return receiptDialog();
 if(operationFlow)return operationKey(key);if(menuIndex>=0)return handleMenuKey(key);
 if(nipMode)return handleNipKey(key);
 if(key==='menu')return toggleRegisterMenu();
 if(/^\d{1,2}$/.test(key)||key===','){if(key===','&&keyBuffer.includes(','))return;if(keyBuffer.length+key.length>13)return keyError('Maksymalnie 13 znaków.');keyBuffer+=key;renderKeypad();return}
 switch(key){
 case'clear':if(!keyBuffer&&pendingWeight){pendingWeight=null;setKeyStatus('WAŻENIE ANULOWANE')}else{keyBuffer='';setKeyStatus(pendingWeight?'WPISZ MASĘ W KG, NACIŚNIJ WAGA':'GOTOWA DO SPRZEDAŻY')}break;
 case'back':keyBuffer=keyBuffer.slice(0,-1);renderKeypad();break;
 case'PLU':submitCode('plu');break;case'EAN':submitCode('ean');break;
 case'qty':keypadQuantity();break;case'weight':keypadQuantity(true);break;
 case'prev':moveLine(-1);break;case'next':moveLine(1);break;
 case'discount':keypadDiscount();break;
 case'remove':if(!selectedId)return keyError('Wybierz pozycję do anulowania.');removeProduct(selectedId);keyBuffer='';setKeyStatus('STORNO POZYCJI');break;
 case'nip':enterNip();break;
 case'pay':if(pendingWeight||keyBuffer)return keyError('Zakończ wprowadzanie lub wyczyść bufor C.');paymentDialog();break;
 }
}
function saleGuard(){if(step().type!=='sale'&&step().type!=='cancel'){wrong('Najpierw wykonaj odpowiednią operację z zadania.');return false}if(payment?.authorized){wrong('Płatność jest już potwierdzona. Zakończ wydanie paragonu.');return false}return true}
function addProduct(id){if(!saleGuard())return;const p=P[id];if(p.unit==='kg'){qtyDialog(id,true);return}cart[id]??={qty:0,discount:0};cart[id].qty++;renderCart()}
function changeQty(id,delta){if(!saleGuard()||!cart[id])return;cart[id].qty+=delta;events.add('edit');if(cart[id].qty<=0){delete cart[id];events.add('remove')}renderCart()}
function removeProduct(id){if(!saleGuard())return;delete cart[id];events.add('remove');events.add('edit');renderCart()}
function showModal(title,body,action='Zatwierdź',callback=null){const m=$('#modal');m.hidden=false;m.innerHTML='<div class="overlay"><section role="dialog" aria-modal="true" aria-label="'+esc(title)+'" class="dialog"><div class="dialog-head"><h2>'+esc(title)+'</h2><button class="close" data-act="close" aria-label="Zamknij">×</button></div><form id="dialogForm"><div class="dialog-body">'+body+'</div><div class="dialog-actions"><button type="button" class="secondary" data-act="close">Wróć</button>'+(action?'<button class="primary" type="submit">'+esc(action)+'</button>':'')+'</div></form></section></div>';modalClose=()=>{m.hidden=true;m.innerHTML=''};$('#dialogForm').addEventListener('submit',e=>{e.preventDefault();if(callback)callback(Object.fromEntries(new FormData(e.target).entries()))});const input=m.querySelector('input:not([type=checkbox])');if(input)input.focus();else m.querySelector('.close').focus()}
function closePaperwork(){const p=$('#paperwork');if(p){p.hidden=true;p.innerHTML=''}}
function todayLabel(){return new Date().toLocaleDateString('pl-PL',{day:'2-digit',month:'2-digit',year:'numeric'})}
function originalReceipt(s){
 const p=P[s.item],gross=s.type==='mistake'?s.amount:p.price,qty=s.type==='mistake'?gross/p.price:1;
 return '<aside class="original-receipt" aria-label="Oryginalny paragon"><div class="eyebrow">DOWÓD SPRZEDAŻY · DO ODCZYTU</div><div class="printed"><div class="print-head"><b>KASA LAB · SKLEP DEMO</b><span>PARAGON TRENINGOWY</span><span>Nr '+esc(s.receipt)+' · '+esc(s.date.split('-').reverse().join('.'))+'</span></div><hr><div class="print-row"><span>'+esc(p.name)+'<br>'+qty.toLocaleString('pl-PL')+' × '+money(p.price)+'</span><b>'+money(gross)+'</b></div><hr><div class="print-row"><span>Stawka VAT</span><b>'+p.vat+'%</b></div><div class="print-row"><span>Kwota VAT</span><b>'+money(vatFor(gross,p))+'</b></div><div class="print-row print-total"><b>SUMA PLN</b><b>'+money(gross)+'</b></div><div class="print-head">BEZ WARTOŚCI FISKALNEJ</div></div><p class="receipt-help">'+(s.type==='refund'&&s.reason==='reklamacja'?'Przy częściowym zwrocie system oblicza VAT od zwracanej kwoty, nie od całej ceny.':'Wybierz towar i wpisz kwotę brutto. System automatycznie obliczy VAT.')+'</p></aside>';
}
function paperTax(item,raw){const p=P[item],gross=parseMoney(raw);return {rate:p?p.vat+'%':'',vat:p&&Number.isSafeInteger(gross)?amount(vatFor(gross,p)):''}}
function bindPaperTax(form){const item=form.querySelector('[name="item"]'),gross=form.querySelector('[name="amount"]'),rate=form.querySelector('#paperVatRate'),vat=form.querySelector('#paperVatAmount');const refresh=()=>{const tax=paperTax(item.value,gross.value);rate.value=tax.rate;vat.value=tax.vat};form.addEventListener('input',refresh);form.addEventListener('change',refresh);refresh()}
function showPaperwork(title,body,action,callback){const p=$('#paperwork');p.hidden=false;p.innerHTML='<div class="paper-layout">'+originalReceipt(step())+'<div class="paper-document"><div class="paper-head"><span class="eyebrow">DOKUMENT NA LADZIE · EWIDENCJA ODRĘBNA</span><h2>'+esc(title)+'</h2></div><form id="paperForm"><div class="dialog-body">'+body+'</div><div class="dialog-actions"><button type="button" class="secondary" data-act="close-paper">Odłóż dokument</button><button type="submit" class="primary">'+esc(action)+'</button></div></form></div></div>';bindPaperTax($('#paperForm'));$('#paperForm').addEventListener('submit',e=>{e.preventDefault();callback(Object.fromEntries(new FormData(e.target).entries()))});p.scrollIntoView?.({behavior:'smooth',block:'start'})}
function closeModal(){if(modalClose)modalClose();modalClose=null}
function field(name,label,placeholder='',value='',mode='decimal',type='text'){return '<label>'+esc(label)+'<input name="'+name+'" type="'+type+'" inputmode="'+mode+'" placeholder="'+esc(placeholder)+'" value="'+esc(value)+'" required autocomplete="off"></label>'}
function qtyDialog(id,add=false){if(!saleGuard())return;const p=P[id];showModal(p.unit==='kg'?'Waga produktu':'Ilość produktu','<p>'+esc(p.name)+' · '+money(p.price)+'/'+p.unit+'</p>'+field('qty',p.unit==='kg'?'Masa (kg)':'Liczba sztuk',p.unit==='kg'?'0,000':'1',add?'':String(cart[id]?.qty||1).replace('.',',')),'Ustaw',d=>{const v=Number(d.qty.replace(',','.'));if(!/^\d+(?:[.,]\d{1,3})?$/.test(d.qty)||!Number.isFinite(v)||v<=0||v>100||(p.unit==='szt.'&&!Number.isInteger(v)))return wrong('Podaj poprawną ilość lub masę.');const old=cart[id]?.qty||0;cart[id]={qty:add?Math.round((old+v)*1000)/1000:v,discount:cart[id]?.discount||0};events.add('qty');events.add('edit');if(p.unit==='kg')events.add('weight');closeModal();renderCart()})}
function discountDialog(id){if(!saleGuard())return;const s=step();if(s.discount?.id!==id)return wrong('Brak autoryzacji rabatu na ten produkt.');showModal('Rabat na pozycję','<p>Rabat jest autoryzowany przez kierownika zgodnie z zadaniem.</p>'+field('pct','Rabat (%)','np. 10',cart[id].discount||''),'Zastosuj',d=>{const v=Number(d.pct);if(!Number.isInteger(v)||v<0||v>100)return wrong('Rabat musi być liczbą 0–100.');cart[id].discount=v;closeModal();renderCart()})}
function enterNip(){
 if(!saleGuard())return;
 if(pendingWeight)return keyError('Najpierw zatwierdź wagę lub anuluj C.');
 if(keyBuffer){nipMode=true;return saveNip()}
 nipMode=true;keyBuffer=nip;setKeyStatus('WPISZ 10 CYFR · NIP / SUMA ZAPISZ');
}
function saveNip(){
 const n=keyBuffer;
 if(n===''&&nip){nip='';nipMode=false;setKeyStatus('NIP USUNIĘTY');renderCart();return}
 const valid=/^\d{10}$/.test(n)&&[6,5,7,2,3,4,5,6,7].reduce((a,w,i)=>a+w*Number(n[i]),0)%11===Number(n[9]);
 if(!valid)return keyError('Nieprawidłowy NIP. Sprawdź 10 cyfr i sumę kontrolną.');
 nip=n;keyBuffer='';nipMode=false;setKeyStatus('NIP ZAPISANY: '+n);renderCart();
}
function handleNipKey(key){
 if(key==='nip'||key==='pay')return saveNip();
 if(key==='clear'){if(keyBuffer){keyBuffer='';setKeyStatus('WPISZ NIP · NIP / SUMA ZAPISZ · C WRÓĆ')}else{nipMode=false;setKeyStatus('EDYCJA NIP ANULOWANA')}return}
 if(key==='back'){keyBuffer=keyBuffer.slice(0,-1);setKeyStatus('WPISZ 10 CYFR · NIP / SUMA ZAPISZ');return}
 if(/^\d{1,2}$/.test(key)){if(keyBuffer.length+key.length>10)return keyError('NIP ma 10 cyfr. Użyj C lub cofnięcia.');keyBuffer+=key;setKeyStatus('WPISZ 10 CYFR · NIP / SUMA ZAPISZ');return}
 if(key===',')return keyError('NIP zawiera wyłącznie cyfry.');
}
function validateCart(){const s=step();const keys=Object.keys(cart);if(keys.length!==Object.keys(s.items).length||keys.some(id=>Math.abs(cart[id].qty-(s.items[id]??-1))>0.00001))return wrong('Koszyk nie zgadza się z zamówieniem. Porównaj produkty i ilości.');if(keys.some(id=>cart[id].discount!==(s.discount?.id===id?s.discount.pct:0)))return wrong('Sprawdź, czy właściwy rabat dotyczy właściwego produktu.');if(nip!==(s.nip||''))return wrong(s.nip?'Brakuje prawidłowego NIP z zadania.':'Klient nie prosił o paragon z NIP.');if((s.need||[]).some(e=>!events.has(e)))return wrong('W tym zadaniu musisz użyć wskazanej funkcji kasy.');return true}
function paymentDialog(){if(step().type!=='sale')return wrong('To zadanie nie wymaga płatności za sprzedaż.');if(!validateCart())return;const s=step(),methods=Object.keys(names),expected=s.reject&&!events.has('declined')?'card':s.method;operationFlow={title:'Forma płatności',fields:[{label:'Wybierz metodę płatności',kind:'choice',options:methods.map(k=>names[k]),value:methods.indexOf(expected)}],context:s.reject&&events.has('declined')?(s.method==='cash'?'Klient: zapłacę gotówką, mam 20 zł.':'Klient: spróbujmy jeszcze raz.'): 'Do zapłaty '+money(total()),done:()=>selectMethod(expected),index:0,input:'',choice:0};mobileTab('register');renderKeypad()}
// Monetary keypad: the mode affects payments only, never PLU codes or product weights.
const MONEY_MODE_KEY='kasa-lab-money-mode-v1';
let moneyMode='cents',cashBuffer='';
try{if(localStorage.getItem(MONEY_MODE_KEY)==='decimal')moneyMode='decimal'}catch{}
function setMoneyMode(mode){if(!['cents','decimal'].includes(mode))return;moneyMode=mode;try{localStorage.setItem(MONEY_MODE_KEY,mode)}catch{}}
function cashValue(){return cashBuffer===''?0:moneyMode==='cents'?Number(cashBuffer):parseMoney(cashBuffer.replace(/,$/,''))}
function cashKeys(){return ['7','8','9','C','4','5','6','⌫','1','2','3',',','0','00'].map(k=>'<button type="button" class="register-key '+(k==='C'||k==='⌫'?'key-clear':k===','?'key-function':'')+'" data-act="cash-key" data-key="'+k+'" '+(k===','&&moneyMode==='cents'?'disabled aria-label="Przecinek niedostępny w trybie groszy"':'')+'>'+k+'</button>').join('')}
function cashModeControls(){return '<div class="cash-mode"><span>Tryb wpisywania kwot</span><div><button type="button" class="secondary" data-act="money-mode" data-mode="cents" aria-pressed="'+(moneyMode==='cents')+'">Bez przecinka</button><button type="button" class="secondary" data-act="money-mode" data-mode="decimal" aria-pressed="'+(moneyMode==='decimal')+'">Z przecinkiem</button></div><small>'+(moneyMode==='cents'?'549 oznacza 5,49 zł. Zmiana trybu czyści bieżący wpis.':'5,49 oznacza 5,49 zł; 549 oznacza 549,00 zł.')+'</small></div>'}
function renderCash(){const display=$('#cashBuffer');if(!display)return;const value=cashValue(),due=total(),split=display.dataset.split==='1';display.textContent=moneyMode==='decimal'?(cashBuffer||'0'):money(value);$('#cashComputed').textContent=money(value);$('#cashComputed').parentElement.hidden=moneyMode==='cents';$('#cashDiffLabel').textContent=split?'DO ZAPŁATY KARTĄ':value>=due?'RESZTA DO WYDANIA':'BRAKUJE DO ZAPŁATY';$('#cashDiff').textContent=money(split?Math.max(0,due-value):Math.abs(value-due));$('#cashKeys').innerHTML=cashKeys();$('#cashMode').innerHTML=cashModeControls();}
function cashKey(k){if(!$('#cashBuffer'))return;if(k==='C')cashBuffer='';else if(k==='⌫')cashBuffer=cashBuffer.slice(0,-1);else if(k===','){if(moneyMode!=='decimal'||cashBuffer.includes(','))return;cashBuffer=(cashBuffer||'0')+','}else if(/^\d{1,2}$/.test(k)){const next=cashBuffer+k;if(next.replace(',','').length>9||(next.includes(',')&&next.split(',')[1].length>2))return;cashBuffer=next}renderCash()}
function cashDialog(method){const s=step(),split=method==='split';operationFlow={title:split?'Płatność mieszana':'Płatność gotówką',fields:[{label:split?'Część gotówkowa':'Otrzymano od klienta',kind:'money',value:s.tender}],context:'Do zapłaty '+money(total()),done:()=>{if(split)terminalSuccess(method,s.tender,0);else finalizePayment(method,s.tender,s.tender-total())},index:0,input:'',choice:0};mobileTab('register');renderKeypad()}
function selectMethod(method){const s=step();if(s.reject&&!events.has('declined')&&method==='card'){events.add('declined');showModal('Terminal: transakcja odrzucona','<div class="terminal-status fail">× ODMOWA</div><p>Terminal potwierdził odrzucenie transakcji. Nie pobrano środków.</p><p><b>Klient:</b> '+(s.method==='cash'?'Ojej, to zapłacę gotówką. Mam 20 zł.':'Możemy spróbować jeszcze raz?')+'</p>','Wybierz ponownie',()=>paymentDialog());return}if(s.reject&&!events.has('declined'))return wrong('Najpierw wykonaj próbę płatności kartą zgodnie z zadaniem.');if(method!==s.method)return wrong('Klient wybrał inną metodę płatności.');if(method==='cash'||method==='split'){cashDialog(method);return}showModal(method==='blik'?'Terminal BLIK':'Terminal karty','<div class="terminal-total"><small>TERMINAL SZKOLENIOWY</small><strong>'+money(total())+'</strong></div><p>'+(method==='blik'?'Klient zatwierdza płatność w aplikacji bankowej.':'Klient przykłada kartę do terminala.')+' Nie pobieramy żadnych rzeczywistych środków.</p>','Sprawdź wynik terminala',()=>terminalSuccess(method,0,0))}
function terminalSuccess(method,t,c){showModal('Terminal: płatność zaakceptowana','<div class="terminal-status ok">✓ ZAAKCEPTOWANO</div><p>Płatność potwierdzona. Możesz zakończyć sprzedaż.</p>','Zakończ sprzedaż',()=>finalizePayment(method,t,c));$('#modal .close').style.display='none';$('#modal .dialog-actions .secondary').style.display='none'}
function finalizePayment(method,tender,change){const gross=saleGross(),deposit=depositTotal(),due=total(),cash=method==='cash'?due:method==='split'?tender:0;payment={authorized:true,method,tender,change};ledger.cash+=cash;ledger.card+=due-cash;ledger.sales+=gross;ledger.receipts.push({gross,deposit,method,due});const receipt='<div class="printed"><div class="print-head"><b>KASA LAB · SKLEP DEMO</b><span>PARAGON TRENINGOWY / NIEFISKALNY</span><span>01.12.2026 · nr T-'+(level+1)+'-'+(stepIndex+1)+'</span></div><hr>'+Object.entries(cart).map(([id,r])=>'<div class="print-row"><span>'+esc(P[id].name)+' '+r.qty.toLocaleString('pl-PL')+' ×</span><b>'+money(lineGross(id,r))+'</b></div>').join('')+'<hr>'+[5,8,23].filter(rate=>Object.keys(cart).some(id=>P[id].vat===rate)).map(rate=>'<div class="print-row"><span>VAT '+rate+'%</span><span>'+money(sum(Object.entries(cart).filter(([id])=>P[id].vat===rate).map(([id,r])=>vatFor(lineGross(id,r),P[id]))))+'</span></div>').join('')+(deposit?'<div class="print-row"><span>Kaucja</span><b>'+money(deposit)+'</b></div>':'')+'<div class="print-row print-total"><b>DO ZAPŁATY</b><b>'+money(due)+'</b></div><div class="print-row"><span>'+names[method]+'</span><span>'+money(due)+'</span></div>'+(method==='split'?'<div class="print-row"><span>Gotówka</span><span>'+money(cash)+'</span></div><div class="print-row"><span>Karta</span><span>'+money(due-cash)+'</span></div>':'')+(method==='cash'?'<div class="print-row"><span>Otrzymano</span><span>'+money(tender)+'</span></div><div class="print-row"><span>Reszta</span><span>'+money(change)+'</span></div>':'')+(nip?'<div>NIP szkoleniowy: '+esc(nip)+'</div>':'')+'<div class="print-head">BEZ WARTOŚCI FISKALNEJ</div></div>';lastReceipt=receipt;receiptDialog()}
function receiptDialog(){showModal('Paragon gotowy',lastReceipt,'Wydaj paragon klientowi',()=>advance());$('#modal .close').style.display='none';$('#modal .dialog-actions .secondary').style.display='none'}
function expectedCash(s){return s.dynamic?ledger.opening+ledger.cash-ledger.deposit-ledger.out:s.opening+s.cash-s.out}
let operationFlow=null;
function beginOperation(s){
 const m=(label,value)=>({label,value,kind:'money'}), num=(label,value)=>({label,value,kind:'number'}), choice=(label,options,value)=>({label,options,value,kind:'choice'});
 let fields=[], context='', done=()=>advance();
 switch(s.type){
 case 'cancel':fields=[choice('Anulować cały paragon?',['Nie','Tak'],1)];break;
 case 'procedure':fields=[choice(s.question,s.options,s.correct)];break;
 case 'deposit':fields=[num('PET / puszki (szt.)',s.pet),num('Szkło (szt.)',s.glass),m('Kwota zwrotu',s.pet*50+s.glass*100)];done=()=>{ledger.deposit+=s.pet*50+s.glass*100;advance()};break;
 case 'open':fields=[m('Gotówka na start',s.amount)];done=()=>{ledger.opening=s.amount;advance()};break;
 case 'cashout':fields=[m('Kwota wypłaty',s.amount),choice('Powód wypłaty',['Przekazanie do sejfu','Zakup towaru'],0)];done=()=>{ledger.out+=s.amount;advance()};break;
 case 'paper':fields=[choice('Rolka wymieniona, pokrywa zamknięta, test wydruku poprawny?',['Nie','Tak'],1)];context='Symulacja wymiany rolki według instrukcji urządzenia.';break;
 case 'daily':case 'monthly':context=(s.type==='daily'?'01.12.2026':'11.2026')+' · Obrót '+money(s.dynamic?ledger.sales:s.total);fields=[choice('Sprzedaż w okresie zakończona?',['Nie','Tak – wykonaj raport'],1)];break;
 case 'count':{const d=s.dynamic?ledger:s,e=expectedCash(s),diff=s.actual-e;context='Start '+money(d.opening)+' · gotówka '+money(d.cash)+' · karta '+money(d.card)+' · wypłata '+money(d.out)+(d.deposit?' · kaucje '+money(d.deposit):'')+' · fizycznie '+money(s.actual);fields=[m('Stan oczekiwany',e),choice('Różnica',['Brak różnicy','Nadwyżka','Niedobór'],diff===0?0:diff>0?1:2),m('Wartość różnicy (bez znaku)',Math.abs(diff))];break;}
 default:return false;
 }
 operationFlow={title:stageLabel(s),fields,context,done,index:0,input:'',choice:0};keyBuffer='';mobileTab('register');renderKeypad();return true;
}
function renderOperation(){
 const o=operationFlow,f=o.fields[o.index],b=$('#keyBuffer');
 $('#keyMode').textContent=o.title.toUpperCase()+' · '+(o.index+1)+'/'+o.fields.length;
 b.classList?.add('menu-selection');
 b.textContent=f.kind==='choice'?(o.choice+1)+'. '+f.options[o.choice]:f.kind==='money'?(moneyMode==='cents'?money(Number(o.input||0)):o.input||'0,00 zł'):o.input||'_';
 $('#keyStatus').textContent=f.kind==='choice'?'▲ ▼ WYBIERZ · SUMA OK · C WRÓĆ':'WPISZ '+(f.kind==='money'?(moneyMode==='cents'?'GROSZE':'ZŁOTÓWKI'):'LICZBĘ')+' · SUMA OK';
 $('#keyTotal').textContent=money(total());
 const entered=f.kind==='money'?(moneyMode==='cents'?Number(o.input||0):parseMoney(o.input||'0')):0;const extra=o.title==='Płatność gotówką'&&Number.isFinite(entered)?(entered>=total()?'Reszta '+money(entered-total()):'Brakuje '+money(total()-entered)):o.title==='Płatność mieszana'&&Number.isFinite(entered)?'Kartą '+money(Math.max(0,total()-entered)):'';$('#operationContext').textContent=[f.label,o.context,extra].filter(Boolean).join(' — ');
 $('#operationContext').hidden=false;
}
function operationKey(k){
 const o=operationFlow,f=o.fields[o.index];
 if(k==='menu'||k==='clear'&&!o.input){operationFlow=null;renderKeypad();return}
 if(k==='clear')o.input='';
 else if(k==='back')o.input=o.input.slice(0,-1);
 else if(f.kind==='choice'&&(k==='prev'||k==='next'))o.choice=(o.choice+(k==='prev'?-1:1)+f.options.length)%f.options.length;
 else if(f.kind==='choice'&&/^\d$/.test(k)&&Number(k)>0&&Number(k)<=f.options.length)o.choice=Number(k)-1;
 else if(f.kind!=='choice'&&/^\d{1,2}$/.test(k)&&o.input.length+k.length<=9)o.input+=k;
 else if(f.kind==='money'&&moneyMode==='decimal'&&k===','&&!o.input.includes(','))o.input=(o.input||'0')+',';
 else if(k==='pay'||k==='PLU'){
  const v=f.kind==='choice'?o.choice:o.input===''?(f.kind==='money'?0:NaN):f.kind==='money'&&moneyMode==='decimal'?parseMoney(o.input):Number(o.input);
  if(v!==f.value){wrong('Sprawdź odpowiedź lub kwotę. Skorzystaj z podpowiedzi.');return}
  if(++o.index===o.fields.length){operationFlow=null;o.done();return}
  o.input='';o.choice=0;
 }
 renderKeypad();
}
function opDialog(op){if(menuIndex>=0){menuIndex=-1;renderKeypad()}const s=step();if(payment?.authorized)return receiptDialog();if(op==='cancel'&&s.type==='sale'){showModal('Anuluj otwartą transakcję','<p>Wszystkie pozycje zostaną usunięte z niezakończonego paragonu. Sprzedaż nie zostanie zarejestrowana.</p>','Anuluj transakcję',()=>{cart={};nip='';nipMode=false;keyBuffer='';pendingWeight=null;selectedId=null;events.add('cancel');closeModal();renderCart();wrong('Transakcja anulowana. W tym zadaniu klient nadal chce dokonać zakupu.')});return}if(op!==s.type)return wrong('Ta operacja nie odpowiada aktualnemu zadaniu.');closePaperwork();if(beginOperation(s))return;switch(op){
case 'refund':case 'mistake':{const mistake=op==='mistake',p=P[s.item];showPaperwork(mistake?'Ewidencja oczywistych pomyłek':'Ewidencja zwrotów i reklamacji','<p>To osobny dokument na ladzie, nie operacja fiskalna. Zakończony paragon pozostaje w pamięci kasy. Wypełnij ewidencję na podstawie dowodu sprzedaży.</p>'+field('receipt','Numer dowodu sprzedaży','R-000','','text')+(!mistake?field('date','Data pierwotnej sprzedaży','','','none','date'):'')+(!mistake?'<label>Data zwrotu / reklamacji<input class="auto-date" value="'+esc(todayLabel())+'" readonly aria-describedby="return-date-note"><small id="return-date-note">Dzisiejsza data · uzupełniana automatycznie</small></label>':'')+'<label>Towar<select name="item" required><option value="">Wybierz towar</option>'+PRODUCTS.map(p=>'<option value="'+p.id+'">'+esc(p.name)+'</option>').join('')+'</select></label>'+field('amount',mistake?'Pełna kwota brutto z błędnego paragonu (zł)':'Zwracana kwota brutto (zł)','0,00')+(mistake?'<p class="small muted">Wpisz całą kwotę z błędnego paragonu, a nie różnicę w cenie. Prawidłową sprzedaż zarejestrujesz w kolejnym etapie.</p>':'')+'<div class="paper-tax"><label>Stawka VAT <input id="paperVatRate" class="auto-date" placeholder="—" readonly></label><label>Kwota VAT (zł)<input id="paperVatAmount" class="auto-date" placeholder="—" readonly></label><small>VAT obliczany automatycznie na podstawie towaru i kwoty brutto.</small></div>'+(mistake?'<fieldset class="mistake-reason"><legend>Opis pomyłki – wybierz jedną odpowiedź</legend>'+s.options.map((o,i)=>'<label class="choice"><input type="radio" name="reason" value="'+i+'" required><span>'+esc(o)+'</span></label>').join('')+'</fieldset>':'<label>Przyczyna<select required name="reason"><option value="">Wybierz</option><option>zwrot</option><option>reklamacja</option></select></label>')+'<label class="choice"><input name="proof" type="checkbox" required><span>'+ (mistake?'Dołączono oryginał błędnego paragonu':'Dowód sprzedaży i protokół podpisany przez obie strony')+'</span></label>','Zapisz ewidencję',d=>{if(d.receipt.trim().toUpperCase()!==s.receipt||(!mistake&&d.date!==s.date)||d.item!==s.item||parseMoney(d.amount)!==s.amount||!d.proof||(mistake?d.reason!==String(s.correct):d.reason!==s.reason))return wrong(mistake&&d.reason!==String(s.correct)?'Wybierz przyczynę zgodną z sytuacją opisaną w zadaniu.':mistake&&parseMoney(d.amount)!==s.amount?'Wpisz pełną kwotę brutto z błędnego paragonu, nie różnicę.':'Sprawdź dane paragonu, towar, kwotę brutto i potwierdzenie dokumentacji.');advance()});break}

}}
function advance(){closePaperwork();closeModal();if(stepIndex+1<current().steps.length){stepIndex++;startStage();notify('Etap zaliczony. Przejdź do kolejnego zadania.','success');return}const result=errors===0&&hints===0?3:errors<=2&&hints===0?2:1;progress[level+1]=Math.max(best(level),result);save();page='result';$('#app').innerHTML=header()+'<main class="result"><section class="result-card"><div class="eyebrow">POZIOM '+(level+1)+' / 50 UKOŃCZONY</div><div class="result-stars">'+star(result)+'</div><h1>'+(result===3?'Perfekcyjnie!':result===2?'Dobra robota!':'Misja zaliczona!')+'</h1><p>'+esc(current().title)+'</p><div class="stats"><div><b>'+errors+'</b><span>Błędy</span></div><div><b>'+hints+'</b><span>Podpowiedzi</span></div><div><b>'+best(level)+'/3</b><span>Rekord</span></div></div><div class="lesson"><span class="eyebrow">CZEGO SIĘ NAUCZYŁEŚ</span><p>'+esc(current().lesson)+'</p></div>'+(level<49?'<button class="primary large" data-act="start" data-i="'+(level+1)+'">Następny poziom ▶</button>':'<div class="completion">🏆 Ukończyłeś wszystkie 50 poziomów!</div>')+'<div class="result-links"><button class="secondary" data-act="start" data-i="'+level+'">Powtórz poziom</button><button class="secondary" data-act="map">Mapa poziomów</button></div></section></main>';window.scrollTo(0,0)}
// The hint follows the current stage, not the overall mission title.
function hintSteps(){
 const s=step(), n=level+1;
 if(operationFlow){const o=operationFlow;return o.fields.slice(o.index).map(f=>f.kind==='choice'?'Wybierz strzałkami „'+f.options[f.value]+'” i naciśnij SUMA.':f.label+': wpisz '+(f.kind==='money'?(moneyMode==='cents'?String(f.value):amount(f.value))+' ('+money(f.value)+')':f.value)+' i naciśnij SUMA.');}
 const menu=type=>{const i=ops.findIndex(o=>o[0]===type);return 'Na kasie naciśnij MENU. Strzałkami ▲ / ▼ wybierz „'+ops[i][2]+'” (pozycja '+(i+1)+'/11), a następnie naciśnij zielony SUMA.'};
 const opMoney=v=>(moneyMode==='cents'?String(v):amount(v))+' ('+money(v)+')';
 const pay=()=>['Naciśnij SUMA, wybierz strzałkami „'+names[s.method]+'” i zatwierdź SUMA.',...(s.method==='cash'||s.method==='split'?['Na klawiaturze kasy wpisz '+(moneyMode==='cents'?String(s.tender):amount(s.tender))+' ('+money(s.tender)+'). '+(s.method==='cash'?'Sprawdź resztę i naciśnij SUMA.':'Naciśnij SUMA i autoryzuj kartę.')]:[]),...(s.method!=='cash'?['Potwierdź wynik terminala i zakończ sprzedaż.']:[]),'Naciśnij „Wydaj paragon klientowi”.'];
 if(n<30&&s.type==='sale')return [current().tip,'Płatność: SUMA → wybierz metodę strzałkami ▲ / ▼ → SUMA. Przy gotówce wpisz kwotę na klawiaturze kasy i zatwierdź SUMA.'];
 switch(s.type){
 case 'sale':{
  if(payment?.authorized)return ['Płatność jest już potwierdzona. Wydaj paragon klientowi, aby ukończyć etap.'];
  const a=[];
  if(n===31)a.push('Na otwartym paragonie wybierz chleb strzałkami ▲ / ▼. Wpisz 1 i naciśnij ILOŚĆ. Zostanie jedna sztuka.');
  else if(n===32)a.push('Strzałkami ▲ / ▼ wybierz masło (PLU 104), następnie naciśnij STORNO. Na paragonie pozostaw mleko i chleb.');
  else if(n===33)a.push('Strzałkami wybierz pomidory. Wpisz 0,820, używając przecinka na kasie, i naciśnij WAGA.');
  else if(n===36)a.push('Naciśnij NIP, następnie C, aby usunąć błędny numer. Wpisz 1234567883 i ponownie naciśnij NIP. Proszek jest już na paragonie.');
  else for(const [id,q] of Object.entries(s.items)){
   const p=P[id];
   a.push(p.unit==='kg'?'Wpisz '+id+' → PLU → '+q.toFixed(3).replace('.',',')+' → WAGA ('+p.name+').':'Wpisz '+id+' → PLU ('+p.name+').'+(q>1?' Wpisz '+q+' → ILOŚĆ, aby ustawić '+q+' szt.':''));
  }
  if(s.nip&&n!==36)a.push('Wpisz '+s.nip+' na klawiaturze kasy i naciśnij NIP. Sprawdź numer na paragonie.');
  return [...a,'Sprawdź pozycje i ilości na paragonie.',...pay()];
 }
 case 'cancel':return [menu('cancel'),'Strzałką wybierz „Tak” i naciśnij SUMA. Nie usuwaj kolejno pozycji przez STORNO i nie przechodź do płatności.'];
 case 'refund':return ['Po fiskalizacji paragonu nie można skasować ani zmienić. Zwrot lub uznaną reklamację zapisuje się w osobnej ewidencji (papierowej lub elektronicznej). W tym ćwiczeniu jest to dokument na ladzie, a nie funkcja pamięci fiskalnej.',menu('refund'),'Na dokumencie wpisz numer '+s.receipt+' i datę sprzedaży '+s.date.split('-').reverse().join('.')+'. Data zwrotu jest dzisiejsza i uzupełniona automatycznie. Oryginał paragonu znajdziesz obok dokumentu.','Wybierz towar: '+P[s.item].name+'. Odczytaj stawkę VAT z oryginalnego paragonu. W polu kwoty brutto wpisz '+amount(s.amount)+'. VAT system wyliczy automatycznie: '+amount(vatFor(s.amount,P[s.item]))+' zł (brutto × '+P[s.item].vat+' / '+(100+P[s.item].vat)+').','Wybierz przyczynę „'+s.reason+'”. Zaznacz potwierdzenie dowodu sprzedaży i podpisanego protokołu, następnie „Zapisz ewidencję”.'];
 case 'mistake':return ['Błędny paragon został już wydany, więc STORNO nie zadziała. Pomyłkę dokumentuje się oddzielnie, a prawidłową sprzedaż rejestruje na nowym paragonie.',menu('mistake'),'Wpisz '+s.receipt+', wybierz '+P[s.item].name+', podaj całą błędną kwotę '+amount(s.amount)+'. VAT zostanie obliczony automatycznie: '+amount(vatFor(s.amount,P[s.item]))+' zł.','Wybierz opis pomyłki: „'+s.options[s.correct]+'”'+' Zaznacz dołączenie oryginału paragonu i zapisz ewidencję.','Po zapisaniu przejdź do kolejnego etapu i wykonaj poprawną sprzedaż.'];
 case 'procedure':return [menu('procedure'),'Wybierz odpowiedź: „'+s.options[s.correct]+'”.','Zatwierdź SUMA. '+(n===36?'Nie wolno dopisywać NIP do wydanego paragonu.':n===43?'Najpierw sprawdź status, aby nie pobrać pieniędzy dwa razy.':n===45?'Nie rejestruj sprzedaży poza sprawną kasą.':'')];
 case 'open':return [menu('open'),'Wpisz '+opMoney(s.amount)+' i naciśnij SUMA. To gotówka na wydawanie reszty, nie sprzedaż.'];
 case 'cashout':return [menu('cashout'),'Wpisz '+opMoney(s.amount)+' i naciśnij SUMA.','Strzałkami wybierz „Przekazanie do sejfu” i zatwierdź SUMA. Nie pomniejszaj obrotu sprzedaży.'];
 case 'paper':return [menu('paper'),'W rzeczywistości otwórz pokrywę, włóż rolkę zgodnie z instrukcją urządzenia, zamknij pokrywę i sprawdź wydruk.','W symulacji wybierz „Tak” strzałkami i naciśnij SUMA.'];
 case 'daily':case 'monthly':return [menu(s.type),'Sprawdź okres raportu: '+(s.type==='daily'?'01.12.2026':'11.2026')+' i obrót '+money(s.dynamic?ledger.sales:s.total)+'.','Wybierz „Tak – wykonaj raport” i zatwierdź SUMA.'];
 case 'deposit':return [menu('deposit'),'Wpisz '+s.pet+' → SUMA (PET i puszki), następnie '+s.glass+' → SUMA (szkło).','Wpisz '+opMoney(s.pet*50+s.glass*100)+' i naciśnij SUMA (0,50 zł za PET/puszkę i 1 zł za szkło zwrotne).'];
 case 'count':{const d=s.dynamic?ledger:s,e=expectedCash(s),diff=s.actual-e;return [menu('count'),'Stan oczekiwany: '+money(d.opening)+' + '+money(d.cash)+' − '+money(d.out)+(d.deposit?' − '+money(d.deposit):'')+' = '+money(e)+'. Płatności kartą pomiń.','Wpisz '+opMoney(e)+' jako stan oczekiwany i naciśnij SUMA. Fizycznie naliczono '+money(s.actual)+'.','Wybierz „'+(diff<0?'Niedobór':diff>0?'Nadwyżka':'Brak różnicy')+'” strzałkami → SUMA. Wpisz '+opMoney(Math.abs(diff))+' jako wartość różnicy → SUMA.'];}
 default:return [current().tip];
 }
}
function hintMarkup(){return '<p class="eyebrow">POZIOM '+(level+1)+' · ETAP '+(stepIndex+1)+'/'+current().steps.length+'</p><ol class="hint-steps">'+hintSteps().map(t=>'<li>'+esc(t)+'</li>').join('')+'</ol>'}
function about(){
 if(payment?.authorized)return receiptDialog();
 showModal('O autorze i feedback','<div class="author-card"><div class="author-avatar">KF</div><div><div class="eyebrow">AUTOR PROJEKTU</div><h3>Krystian Fiedoruk</h3><span class="muted small">Twórca KASA LAB · Szczecin</span></div></div><p>Stworzyłem KASA LAB, aby każdy mógł przećwiczyć obsługę kasy fiskalnej w bezpiecznym środowisku, bez stresu i bez prawdziwych transakcji.</p><div class="feedback-intro"><h3>Masz pomysł lub uwagę?</h3><p>Napisz do mnie. Twoja opinia pomoże rozwijać symulator.</p></div><label>Temat<select name="subject" required><option>Sugestia</option><option>Błąd w grze</option><option>Pytanie</option><option>Inne</option></select></label><label>Imię (opcjonalnie)<input name="name" maxlength="80" autocomplete="given-name" placeholder="Twoje imię"></label><label>E-mail (opcjonalnie, jeśli chcesz odpowiedź)<input type="email" name="email" maxlength="254" autocomplete="email" placeholder="adres@example.com"></label><label>Wiadomość<textarea required name="message" minlength="5" maxlength="2000" placeholder="Co możemy poprawić?"></textarea></label><div class="feedback-honeypot" aria-hidden="true"><label>Strona<input name="website" tabindex="-1" autocomplete="off"></label></div><p class="feedback-note">Administratorem danych jest Krystian Fiedoruk. Dane służą obsłudze wiadomości oraz zabezpieczeniu formularza przed spamem (art. 6 ust. 1 lit. f RODO). Imię i e-mail są dobrowolne. Nie podawaj danych wrażliwych. <a href="/prywatnosc.html" target="_blank" rel="noopener">Polityka prywatności i Twoje prawa</a>.</p><div id="feedbackStatus" class="feedback-status" role="status" aria-live="polite"></div>','Wyślij wiadomość',sendFeedback)
}
let feedbackSending=false;
async function sendFeedback(data){
 if(feedbackSending)return;
 const status=$('#feedbackStatus'),btn=$('#dialogForm button[type=submit]');
 if(!status||!btn)return;
 if(location.protocol==='file:'){status.textContent='Wersja lokalna nie może wysłać wiadomości. Formularz działa po wdrożeniu na Cloudflare.';status.className='feedback-status failed';return}
 feedbackSending=true;btn.disabled=true;btn.textContent='Wysyłanie…';status.textContent='';
 try{
  const res=await fetch('/api/feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const result=await res.json().catch(()=>({ok:false}));
  if(!res.ok||!result.ok)throw new Error(result.error||'Formularz nie jest jeszcze dostępny. Spróbuj później.');
  if($('#feedbackStatus')===status){status.textContent='Dziękuję! Twoja wiadomość została zapisana.';status.className='feedback-status sent';const form=$('#dialogForm');form.reset();btn.textContent='Wysłano ✓';}
 }catch(e){if($('#feedbackStatus')===status){status.textContent=e.message||'Nie udało się wysłać wiadomości.';status.className='feedback-status failed';btn.disabled=false;btn.textContent='Wyślij wiadomość'}}
 finally{feedbackSending=false}
}
function info(){showModal('O Kasa Lab',cashModeControls()+'<p>Gra edukacyjna, nie jest certyfikowanym urządzeniem fiskalnym i nie łączy się z CRK ani terminalem bankowym. Procedury i ceny są uproszczone, interfejs nie kopiuje konkretnej marki kasy.</p><p><b>Zasady punktacji:</b> 3 gwiazdki: bez błędów i podpowiedzi; 2: maksymalnie 2 błędy bez podpowiedzi; 1: każdy zaliczony poziom z większą liczbą błędów albo podpowiedzią. Zapisujemy najlepszy wynik lokalnie.</p><p><b>Źródła (stan szkoleniowy 1.12.2026):</b></p><ul><li><a href="https://eli.sejm.gov.pl/eli/DU/2025/845/ogl/pol" target="_blank" rel="noopener">Rozporządzenie w sprawie kas rejestrujących</a></li><li><a href="https://podatki.gov.pl/poradniki-i-informatory/ewidencja-sprzedazy-z-wykorzystaniem-kas-rejestrujacych" target="_blank" rel="noopener">MF – ewidencja i obowiązki</a></li><li><a href="https://ksef.podatki.gov.pl/informacje-ogolne-ksef-20/podstawy-prawne-oraz-kluczowe-terminy/" target="_blank" rel="noopener">MF – KSeF i paragony z NIP (2026)</a></li><li><a href="https://www.gov.pl/web/klimat/system-kaucyjny-pytania-i-odpowiedzi" target="_blank" rel="noopener">MKiŚ – system kaucyjny</a></li></ul><p>W realnej pracy stosuj aktualne przepisy, instrukcję urządzenia i procedury pracodawcy.</p><button type="button" class="secondary danger" data-act="reset">Usuń wszystkie postępy</button>',null)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const act=b.dataset.act,id=b.dataset.id;switch(act){case'map':if(page==='game'&&payment?.authorized)return receiptDialog();if(page==='game'){showModal('Wrócić do mapy?','<p>Bieżąca próba poziomu nie zostanie zapisana. Najlepsze wyniki pozostają.</p>','Wróć do mapy',renderMap)}else renderMap();break;case'start':start(Number(b.dataset.i));break;case'info':info();break;case'about':about();break;case'close':closeModal();break;case'close-paper':closePaperwork();break;case'cash-key':cashKey(b.dataset.key);break;case'money-mode':if(b.dataset.mode!==moneyMode){setMoneyMode(b.dataset.mode);cashBuffer='';if($('#cashBuffer'))renderCash();else info()}break;case'mobile-tab':mobileTab(b.dataset.tab);break;case'cat':category=b.dataset.cat;renderCatalog();break;case'key':handleKey(b.dataset.key);break;case'select-line':selectedLine(id);break;case'nip':mobileTab('register');if(menuIndex>=0){menuIndex=-1;renderKeypad()}handleKey('nip');break;case'pay':if(nipMode){mobileTab('register');return keyError('Najpierw zatwierdź lub anuluj wpis NIP na kasie.')}if(menuIndex>=0){menuIndex=-1;renderKeypad()}handleKey('pay');break;case'method':selectMethod(b.dataset.method);break;case'op':opDialog(b.dataset.op);break;case'hint':hints++;updateCounter();showModal('Podpowiedź',hintMarkup()+'<p class="muted small">Użycie podpowiedzi obniża ocenę tej próby do jednej gwiazdki.</p>',null);break;case'restart':showModal('Rozpocząć poziom od nowa?','<p>Bieżąca próba i jej błędy zostaną wyzerowane.</p>','Rozpocznij od nowa',()=>start(level));break;case'reset':showModal('Usunąć cały postęp?','<p>Wszystkie gwiazdki i odblokowane poziomy zostaną trwale wyczyszczone z tej przeglądarki.</p>','Usuń postępy',()=>{progress={};save();renderMap()});break;}});
document.addEventListener('keydown',e=>{if(!$('#modal').hidden&&$('#cashBuffer')&&!e.ctrlKey&&!e.metaKey&&!e.altKey){const k=e.key;if(/^\d$/.test(k)||[',','.', 'Backspace','Escape'].includes(k)){e.preventDefault();cashKey(k==='Backspace'?'⌫':k==='Escape'?'C':k==='.'?',':k);return}if(k==='Enter'&&!e.target.matches('button')){e.preventDefault();$('#dialogForm').requestSubmit();return}}if(page!=='game'||!$('#modal').hidden||e.target.matches('input,textarea,select,[contenteditable]')||e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key;if(nipMode&&k==='Enter'){e.preventDefault();handleKey('nip');return}if(k==='F2'){e.preventDefault();handleKey('menu');return}if((menuIndex>=0||operationFlow)&&['ArrowUp','ArrowDown','Enter'].includes(k)){e.preventDefault();handleKey(k==='ArrowUp'?'prev':k==='ArrowDown'?'next':'pay');return}if(/^\d$/.test(k)){e.preventDefault();handleKey(k)}else if(k===','||k==='.'){e.preventDefault();handleKey(',')}else if(k==='Backspace'){e.preventDefault();handleKey('back')}else if(k==='Escape'){e.preventDefault();handleKey('clear')}else if(k==='Enter'&&(!e.target.matches('button')||keyBuffer)){e.preventDefault();handleKey(pendingWeight?'weight':keyBuffer.length===13?'EAN':'PLU')}});
document.addEventListener('copy',e=>{const selection=window.getSelection();if(selection?.anchorNode?.parentElement?.closest('.codebook-list'))e.preventDefault()});
renderMap();
