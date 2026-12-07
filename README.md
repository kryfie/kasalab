# KASA LAB — Akademia Kasjera (2.6)

Autor: Krystian Fiedoruk. 50 poziomów, 150 gwiazdek, symulator sprzedaży w PLN.
Postępy są zapisywane lokalnie (localStorage, klucz kasa-lab-pl-v1).
Formularz kontaktowy służy wyłącznie do przesyłania opinii do autora.

## Postacie i dialogi (1.3)
- 12 różnych awatarów klientów i kierowników.
- Rozmówca i dymek zmieniają się zależnie od zadania i etapu.
- Zachowano mechanikę kasy, postępy i formularz feedbacku.

## Nowy panel kasy (1.2)
- Ściągawka PLU jest wyłącznie do odczytu. Kliknięcie towaru nie dodaje go do paragonu.
- Wpisz cyfry na klawiaturze kasy i zatwierdź PLU; pełny kod kreskowy zatwierdź EAN.
- Dla produktów ważonych: PLU, wpisanie masy w kg, WAGA.
- Wybierz pozycję na paragonie, wpisz nową ilość lub procent i użyj ILOŚĆ / RABAT.
- STORNO usuwa wybraną pozycję otwartego paragonu; C i cofnięcie znaku korygują wpis.
- SUMA uruchamia płatność. Obsługiwane są też klawisze fizyczne, nie wklejanie kodów.
- Zachowano wszystkie 50 poziomów, 150 gwiazdek, dotychczasowe postępy i feedback.
- To autorski, ogólny panel edukacyjny, nie kopia konkretnego modelu kasy.

## GitHub
Rozpakuj ZIP i dodaj całą zawartość do głównego katalogu repozytorium.
Zachowaj strukturę public/, functions/, migrations/. Repozytorium może być publiczne
lub prywatne. Nie umieszczaj sekretów w GitHubie.

## Cloudflare Pages
Workers & Pages → Create application → Pages → Import an existing Git repository.
Wybierz repozytorium i ustaw:
- Production branch: main
- Framework preset: None
- Build command: puste
- Build output directory: public
- Root directory: puste

## Formularz feedbacku – jednorazowa konfiguracja D1
1. W Cloudflare otwórz Storage & databases → D1 SQL Database. Utwórz bazę kasa-lab-feedback.
2. Otwórz Console tej bazy i uruchom zawartość migrations/0001_feedback.sql.
3. W projekcie Pages: Settings → Bindings → Add → D1 database. Variable name: FEEDBACK_DB.
   Wybierz utworzoną bazę. Ustaw dla Production.
4. W Settings → Variables and Secrets dodaj sekret FEEDBACK_RATE_SECRET
   (długi losowy ciąg). Nie zapisuj go w repozytorium.
5. Wdróż projekt ponownie. Formularz działa dopiero po skonfigurowaniu bazy.
6. Wyślij próbne zgłoszenie z gry i sprawdź wiadomości w konsoli D1:
   SELECT id, created_at, name, email, subject, message FROM feedback ORDER BY id DESC;

Formularz waliduje dane, ogranicza liczbę zgłoszeń z jednego adresu do 5 dziennie
i korzysta z przygotowanych zapytań SQL. Nie przechowuje surowego IP. Wiadomości
nie są dostępne publicznie i nie są automatycznie wysyłane e-mailem. Autor widzi
je w konsoli D1. Przed publicznym uruchomieniem uzupełnij informację o prywatności
o swój kontakt, okres retencji i zasady przetwarzania danych zgodnie z rzeczywistą praktyką.
Do usuwania starych wiadomości można użyć SQL po ustaleniu okresu retencji.

## Test lokalny
Otwórz public/index.html. Gra działa bez serwera; formularz wymaga Pages Functions.
Nie zmieniaj klucza localStorage ani domeny, jeśli chcesz zachować wyniki graczy.
Wyniki są przypisane do przeglądarki/urządzenia i adresu strony, nie do konta.

## Granice symulacji
Tryb edukacyjny, nie jest certyfikowaną kasą fiskalną. Fikcyjne ceny, kody i paragony.
Nie łączy się z CRK ani bankiem. Procedury uproszczone według stanu 01.12.2026.
Stosuj aktualne przepisy, instrukcje urządzenia i procedury pracodawcy.

## Źródła
- https://eli.sejm.gov.pl/eli/DU/2025/845/ogl/pol
- https://podatki.gov.pl/poradniki-i-informatory/ewidencja-sprzedazy-z-wykorzystaniem-kas-rejestrujacych
- https://ksef.podatki.gov.pl/informacje-ogolne-ksef-20/podstawy-prawne-oraz-kluczowe-terminy/
- https://www.gov.pl/web/klimat/system-kaucyjny-pytania-i-odpowiedzi

## 1.4 — Skrzynka autora i prywatność
- W istniejącym projekcie Pages dodaj **Secret** `ADMIN_PASSWORD` (losowe min. 10 znaków), środowisko Production. Nie używaj hasła FEEDBACK_RATE_SECRET; nie umieszczaj żadnego sekretu w GitHub.
- Wdróż repozytorium i otwórz https://kasalab.pages.dev/admin/. Hasło jest trzymane tylko w pamięci otwartej strony, a API sprawdza je po stronie serwera. Nie ma publicznego odczytu wiadomości.
- Wymagane są istniejące tabele feedback i feedback_rate. Tabela feedback_read powstaje automatycznie po pierwszym poprawnym logowaniu. Nie trzeba wykonywać nowej migracji.
- Przed publikacją zweryfikuj dane kontaktowe, podstawę prawną i okres retencji w public/prywatnosc.html, ustawienia analityki/cookies Cloudflare, umowę DPA oraz regionalizację/transfery danych. Formularz kontaktowy jest podanym kanałem kontaktu administratora; można dodać dedykowany e-mail.
- Włączono czyszczenie rekordów starszych niż 12 miesięcy przy poprawnym zgłoszeniu lub otwarciu skrzynki. Jeśli nikt nie używa formularza ani panelu, czyszczenie nie nastąpi automatycznie. Aby wymusić codzienne sprzątanie: utwórz osobny Cloudflare Worker, wklej maintenance/cleanup.js, powiąż tę samą bazę D1 pod FEEDBACK_DB, dodaj Cron Trigger `0 3 * * *` (UTC). Paczka Pages nie uruchamia tego Workera samodzielnie.
- Nie zmieniaj domeny ani localStorage. Nie usuwaj istniejącej bazy.

## 1.5 — Telefon
Na telefonie trzy widoki: Kasa, Kody PLU i Paragon. Operacje znajdują się w MENU kasy. Wpisz kod i zatwierdź przyciskiem PLU na ekranie. Klawiatura fizyczna jest opcjonalna. Widok komputera pozostaje trójkolumnowy.

## 1.6 — Płatności
Gotówkę i gotówkową część płatności mieszanej wprowadza się klawiaturą ekranową. Domyślnie wpisujemy grosze (549 = 5,49 zł), opcjonalnie złote z przecinkiem. Wybór zapisywany lokalnie. Kasa oblicza resztę lub pozostałą część do zapłaty kartą. Tryb nie wpływa na kody PLU, ilości ani masy.

## 1.7 — Logowanie autora
Hasło minimum 10 znaków. Zalecane długie losowe hasło. Po 5 nieudanych próbach z tego samego adresu IP blokada przez 15 minut. Panel wylogowuje po 30 minutach bezczynności. Tabela admin_attempts powstaje automatycznie, nie wymaga migracji.

## 1.8 — Kaucje (poziomy 26–27)
- Naturalny dialog klienta i pytanie po wydaniu paragonu.
- Rozpoznawanie kaucji za poszczególne opakowania, w tym kartonu bez kaucji.
- Kaucja nadal naliczana automatycznie; postępy i pozostałe poziomy bez zmian.

## 1.9 — Przegląd wszystkich poziomów
- Naturalne wypowiedzi klientów; techniczne informacje osobno, jako dane stanowiska.
- Odmowa karty: klient reaguje dopiero po komunikacie terminala.
- Odczyty wagi, informacje o rabatach, oznaczenia opakowań i dokumenty podane w kontekście.
- Korekty po fiskalizacji: rozliczenie błędnej płatności wykonuje kierownik przed ponowną sprzedażą.

## 2.0 — MENU kasy
- MENU na klawiaturze kasy, operacje wybierane strzałkami, zatwierdzane SUMA, powrót C.
- Na telefonie wszystkie etapy zaczynają się w widoku kasy.
- Zachowano skróty w panelu paragonu i operacji oraz postępy.

## 2.1 — NIP na klawiaturze
- Wpisz 10 cyfr i naciśnij NIP, albo naciśnij NIP przed wpisywaniem.
- Poziom 36 ma dodatkowy etap korekty błędnego NIP na otwartym paragonie.
- Nadal 50 poziomów i 150 gwiazdek; zachowano numerację i postępy.

## 2.2 — praca na kasie i instrukcje krok po kroku

- Podpowiedzi dla poziomów 30–50 rozpisane według bieżącego etapu, z kodami, kwotami, sekwencją klawiszy i objaśnieniem VAT.
- Wybór płatności, gotówka, operacje zmiany, kaucje, rozliczenie szuflady i raporty obsługiwane klawiaturą urządzenia (SUMA zatwierdza, strzałki wybierają).
- Zwroty/reklamacje i oczywiste pomyłki po sprzedaży prowadzą do osobnego dokumentu na ladzie, nie zmieniają pamięci fiskalnej.
- Zlikwidowane przyciski skrótów operacji i płatności oraz mobilna zakładka Operacje.
- Terminal i wydanie paragonu zachowują osobne ekrany szkoleniowe. Ustawienie formatu kwot dotyczy również operacji kasowych.
- Test silnika: `node maintenance/test-keypad.cjs` (50 poziomów, 150 gwiazdek).

## 2.3 — dowody sprzedaży przy ewidencji

- Poziomy 37–40 mają oryginalny paragon szkoleniowy obok dokumentu (nad nim na telefonie), z datą, nazwą, ilością, ceną, stawką i kwotą VAT.
- Przy reklamacji częściowej paragon pokazuje pełną pierwotną sprzedaż, a instrukcja wyjaśnia obliczenie VAT od zwrotu.
- Data zwrotu jest odczytywana z lokalnego zegara przeglądarki, wyświetlana jako wyszarzone pole tylko do odczytu.

## 2.4 — automatyczny VAT i favicon

- Wszystkie ćwiczenia ewidencji zwrotów, reklamacji i pomyłek automatycznie wyliczają VAT po wybraniu towaru i wpisaniu kwoty brutto.
- Zaktualizowano podpowiedzi i dodano ikonę karty przeglądarki.

## 2.5 — jednoznaczna ewidencja pomyłek

- Poziomy 39–40: pełna kwota błędnego paragonu i trzy opisy przyczyny do wyboru, z walidacją właściwego opisu.

## 2.6 — potwierdzanie zerowej kwoty

- SUMA akceptuje wyświetlane 0,00 zł bez ponownego wpisywania zera, gdy poprawna kwota wynosi zero (również w egzaminie).
