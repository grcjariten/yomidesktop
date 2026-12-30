# Popup che resta aperto — 30 dicembre 2026

Nuova scelta nel pannello, spenta di base, chiesta nella segnalazione [#2](https://github.com/grcjariten/yomidesktop/issues/2): **Tieni aperto il popup finché non clicco altrove**, come fa Yomitan nel browser. Da spenta tutto funziona come prima.

| Prova (`tests/pointer-sim.py`, mouse finto) con la scelta accesa | Risultato |
| --- | --- |
| Mouse portato lontano: resta aperto; clic altrove o Esc: si chiude | 6/6 |
| Clic dentro il popup: resta aperto | 3/3 |
| Tasto su un’altra parola: cerca quella | 6/6 |
| Tasto tenuto su una parola senza risultati e poi sul vuoto: resta la parola di prima | 3/3 |
| Scelta spenta di nuovo: il mouse lontano lo chiude | 3/3 |
| Tutte le prove, comprese quelle di prima con la scelta spenta | 178/178 |
| Prove automatiche | 28/28 |
| Pannello vero: parte spenta, si salva, resta dopo la ricarica, testo in inglese e italiano | ok |

Togliendo apposta il codice nuovo le stesse prove falliscono (0/21). Non provato a mano con il mouse vero.

# Pulsanti del popup sordi dopo la prima ricerca — 29 dicembre 2026

Segnalazione [#2](https://github.com/grcjariten/yomidesktop/issues/2) su GitHub: dopo la prima ricerca i pulsanti del popup non rispondevano più e il testo non si poteva selezionare. Causa: il popup chiuso viene parcheggiato fuori dallo schermo; Chromium lo crede coperto, spegne la parte che riceve i clic e, con `focusable:false` e `backgroundThrottling:false`, non la riaccende più ([electron#56379](https://github.com/electron/electron/issues/56379)). Con lo schermo al 125% il difetto non si vedeva: l'arrotondamento delle misure ridimensionava il popup di un pixel e lo risvegliava per caso. Ora YomiDesktop spegne quel controllo di Chromium (`CalculateNativeWinOcclusion`).

| Prova nel programma vero (`YOMIDESKTOP_POPUP_CLICKS=1`: clic veri del mouse, dizionario finto) | Prima | Dopo |
| --- | --- | --- |
| Schermo al 100%: clic alla prima apertura | arriva | arriva |
| Schermo al 100%: clic dopo averlo chiuso e riaperto (0,4, 2,5 e 1 s) | 0/3 | **3/3** |
| Schermo al 100%: testo selezionato con il mouse dopo tre riaperture | no | **sì** |
| Schermo al 125%: clic dopo averlo chiuso e riaperto, testo selezionato | — | 3/3, sì |

Il 100% è simulato su questo PC con `--force-device-scale-factor=1`. Non provato sul PC di chi ha fatto la segnalazione.

# Ricerca persa dopo il clic — 26 dicembre 2026

Con un clic veloce la ricerca spariva se la mano si muoveva appena: parte una sola lettura (~0,15 s) e veniva buttata se nel frattempo il puntatore si spostava di oltre 6 pixel, senza rifarla perché il tasto era già stato lasciato. Dopo una ricerca persa spesso andava a vuoto anche il clic successivo, speso per «chiudere» un popup mai comparso. Con il popup aperto, il clic su una parola vicina lo chiudeva e basta. Ora un clic cerca sempre il punto in cui è stato premuto (regole in `source/BUILD.md`).

| Prova (`tests/pointer-sim.py`: mouse, schermo e dizionario finti, letture da 60, 150 e 220 ms) | Prima | Dopo |
| --- | --- | --- |
| Clic a mouse fermo | 6/6 | 6/6 |
| Clic mentre il mouse si sposta di 5–80 px | 22/72 | **72/72** |
| Mouse spostato di 8–40 px subito dopo il clic | 10/36 | **36/36** |
| Secondo clic dopo uno andato a vuoto | 2/6 | **6/6** |
| Popup aperto, clic su un’altra parola vicina | 0/12 | **12/12** |
| Popup aperto, clic sulla stessa parola: lo chiude | 6/6 | 6/6 |
| Tasto tenuto e mouse in movimento lento | 0/3 | **3/3** |
| Totale (con altri 5 casi) | 58/157 | **157/157** |
| Prove automatiche | 22/22 | 26/26 |

Con letture da 220 ms e tasto tenuto, durante il movimento il popup compare di rado: conta la parola finale. Non verificato: prova a mano nel gioco (la fa Giuseppe).

# Tragitto verso la finestrella — 20 dicembre 2026

Andando con il mouse dalla parola alla finestrella per cliccarci dentro, spesso la finestrella spariva: fuori dalla parola e fuori dalla finestrella c'erano solo 0,18 s. Ora, finché il puntatore resta nella zona fra la parola e la finestrella (con 16 DIP di margine) e non c'è ancora entrato, la finestrella resta aperta senza limite di tempo. Se il puntatore va altrove, o esce dopo esserci entrato, si chiude come prima.

| Prova | Risultato |
| --- | --- |
| Prove automatiche (tragitto lento e in curva, uscita dal tragitto, ritorno dopo essere entrati) | 22/22 |

Non verificato: prova a mano nel gioco.

# Tolleranza ai piccoli movimenti del puntatore — 20 dicembre 2026

Nel gioco 銀色、遥か il riquadro a volte non si apriva finché il mouse non era perfettamente fermo. Una lettura dura circa 0,15 s e veniva buttata (e ricominciata) se nel frattempo il puntatore si spostava di più di 2 pixel. Ora la soglia è 6 pixel fisici (`Steady` in TextProbe): un tremolio della mano non avvia una nuova lettura e non cancella quella in corso.

| Prova | Risultato |
| --- | --- |
| Zona utile attorno alla riga «ぽんぽんと雪» (foto reale, OCR) | legge fino a ~13 px sopra e sotto le lettere: non serve allargarla |
| Compilazione e sostituzione nell'app installata | ok, riavvio automatico, lettore pronto |

Non verificato: prova a mano nel gioco (la fa Giuseppe).

# Verifica tasti laterali del mouse — 20 dicembre 2026

Scegliendo Mouse 5 come tasto, il clic sinistro smetteva di funzionare in tutto Windows finché YomiDesktop restava aperto. Causa: il tasto veniva premuto prima di diventare il tasto di ricerca, poi YomiDesktop tratteneva il rilascio; Windows lo credeva ancora premuto e mandava ogni clic alla finestra di YomiDesktop. Ora si trattiene il rilascio solo dei tasti di cui si è trattenuta la pressione. Nuova scelta **Mouse 4 + 5**: entrambi i tasti laterali avviano la ricerca.

| Prova (TextProbe da solo, mouse simulato sopra una finestra di prova) | Prima | Dopo |
| --- | --- | --- |
| Premuto con Shift, diventa Mouse 5, rilasciato | Mouse 5 resta «premuto» per Windows | Rilascio arrivato, clic sinistro ok |
| Mouse 4 + 5: entrambi avviano la ricerca, nessuno arriva alle finestre | — | 2 ricerche, clic sinistro ok |
| Solo Mouse 5: Mouse 4 arriva normalmente alle finestre | — | ok |
| Lettura spenta mentre il tasto è premuto | — | Rilascio trattenuto, nessun tasto incastrato |

Non provato a mano con un mouse vero nell’app completa.

# Verifica cattura dei giochi ingranditi da Windows — 20 dicembre 2026

Con lo schermo al 125%, in 銀色、遥か (1280×720, ingrandito da Windows a 1600×900) il puntatore su 続きから mostrava × (ばつ). La foto della finestra arrivava alla misura del gioco e il punto letto era 1,25 volte più lontano dall’angolo: la «x» di Extra. Ora la foto è ingrandita come sullo schermo (dettagli in `source/BUILD.md`).

| Prova (foto della finestra) | Prima | Dopo |
| --- | --- | --- |
| Gioco reale, menu del titolo, 17 punti su 5 voci | 0/17 (2 parole sbagliate, le altre vuote) | **17/17** |
| Finestra di prova ingrandita da Windows, 2 modi × 12 punti | 0/24 | **24/24** |
| Schermate da visual novel ingrandite: dialoghi 10, scelte 9, registro 24 punti | 0/43 (6 parole sbagliate) | **43/43** |
| Finestre che gestiscono la scala, 2 modi × 12 punti | 24/24 | 24/24, foto identiche pixel per pixel |
| Tempo di una foto della finestra ingrandita, mediana | 18,3 ms | 20,6 ms |

«Prima» conta solo la foto della finestra: quando era vuota il programma ripiegava sulla foto dello schermo, che leggeva giusto ma con una seconda lettura. Le schermate da visual novel sono disegnate per la prova (Yu Gothic 26 px). Non provati: il gioco a schermo intero e la prova con Shift nel gioco reale (la finestra era coperta durante la prova).

# Verifica YomiDesktop 1.4 — 19 novembre 2026

L’OCR combina due rilevatori e tre lettori e vota il risultato (dettagli in `source/BUILD.md`). La prova misura la riga sotto il puntatore letta in modo esatto.

| Prova | 1.3 | 1.4 con GPU | 1.4 senza GPU |
| --- | --- | --- | --- |
| Scritte reali da manga, a mano ed effetti sonori, dentro pagine 1000×320 (150) | 6% | **63%** | 62% |
| Righe difficili da app: kanji fitti, foto, contorno, inclinazione, 10–24 px (160) | 89% | **97%** | 96% |
| Tempo per immagine nuova, mediana | 0,32–0,45 s | **0,09–0,10 s** | 0,27–0,28 s |
| Immagini dell’utente: 8 pagine (manga moderni e d’epoca, cinese, titoli stilizzati, 4-koma a mano), 66 scritte × 3 punti | — | **92%** | — |

Le scritte da manga sono 400 ritagli reali di JMangaBench_Hard (CC BY-NC-SA 4.0, solo valutazione: non sono incluse). Le righe da app sono sintetiche. Con il riquadro già noto i lettori ottengono: PP-OCRv6 small 11%, medium 17%, PP-OCRv6_manga 69%, charspot 75%, voto 76%. Sulle immagini il limite principale resta trovare la scritta.

A schermo, su una finestra reale con cattura della finestra e dello schermo, sono state lette correttamente una riga da 18 px, una riga con contorno e una colonna verticale (醤油ラーメン da ogni carattere). Controlli automatici: 54 del worker con GPU e senza GPU, 15 C# sulla geometria, 15 JavaScript. La scheda video usata è la RX 9070 XT; senza GPU adatta il programma usa solo il processore.

Sulle immagini dell’utente, ritagliate come fa il programma, sbagliano ancora: il kanji raro 杢 letto 本 (tutti i lettori), un titolo molto stilizzato, una colonna scritta a mano di 4-koma e due colonne attaccate. Con le stesse immagini ingrandite ×2 la cattura alta 480 pixel ottiene 88% contro 69% con 320.

Limiti: scritte molto deformate, minuscole o su sfondi confusi possono ancora non essere trovate o lette. Le prove a mano reali riguardano manga; non ci sono prove su appunti scritti a mano fotografati. Risultati in `verifica/ocr-riconoscimento-1.4.json`.

# Verifica YomiDesktop 1.3 — 7 novembre 2026

Il motore Windows OCR della build 1.2 è sostituito da **PP-OCRv6-small**, eseguito localmente tramite RapidOCR e ONNX Runtime. Il testo originale conserva la precedenza.

| Controllo | Risultato |
| --- | --- |
| Screenshot fornito dall’utente | Riprodotto il vecchio errore 経営 → 土呂; il nuovo motore legge correttamente 経営 |
| Precisione su immagini di prova | 49 parole riconosciute correttamente: screenshot reale più sei parole giapponesi in otto combinazioni di dimensione e sfondo |
| Dimensioni delle prove | 14, 16, 24 e 48 pixel, testo scuro su bianco e testo grigio chiaro su sfondo scuro |
| LINE reale | Verificate dal gesto cursore + Shift fino al popup le parole 日本, 仕事 e 日曜日; nessun messaggio inviato e nessuna nota Anki aggiunta |
| Coordinate a schermo | Dodici punti su canvas privo di testo accessibile, font 14 e 32 pixel, sfondi chiari e scuri, Windows al 125% |
| Cattura della finestra | Verificata nei dodici punti tramite il campo capture=window |
| Ripiego sulla cattura dello schermo | Verificato separatamente su un punto con caratteri piccoli, capture=screen |
| Popup stabile | Verificato per un secondo anche con rettangolo OCR decentrato e scansione successiva vuota vicino alla sorgente |
| Chiusura voluta | Uscita del cursore, seconda pressione di Shift e rifiuto delle risposte tardive |
| Primo piano | Sopra un’altra finestra sempre in primo piano, senza sottrarre focus |
| Anki | Generazione reale della carta con Significato vuoto per scrivere l’italiano a mano; nessuna nota di prova aggiunta |
| Lettura diretta | Dieci punti giapponesi UIA3, carattere Unicode supplementare, percorso completo LibreOffice tramite IAccessible2 |
| VLC | SRT e ASS reali verificati separatamente fino al dizionario |
| Controlli automatici | Quindici verifiche JavaScript e quindici verifiche C# su geometria OCR, offset, Unicode, bassa confidenza e stabilità |
| Dizionari | Otto dizionari personali, 1.096.281 voci e 2.320.013 metadati di parole |

Il nuovo OCR restituisce anche coordinate e confidenza dei caratteri: i punti con confidenza inferiore alla soglia vengono scartati. Le coordinate provengono dall’allineamento del modello; non sono coordinate tipografiche originali. Non vengono inventate correzioni in base alle parole presenti nel dizionario.

La prova su LINE riguarda i tre casi elencati, non tutto il testo dell’applicazione. Le vecchie prove fallite sono conservate in `verifica/line-verifica-1.2.json`. Caratteri poco nitidi, stilizzati, animati o finestre protette possono ancora impedire una lettura corretta. La geometria verticale e ruotata ha test sintetici; l’integrazione reale documentata qui usa testo orizzontale.

Le immagini elaborate restano in memoria e non vengono inviate online. Il runtime OCR e i modelli sono inclusi. La cattura della finestra avviene in un processo separato con limite d’attesa; se il rendering non fornisce un risultato utilizzabile, viene provata la cattura dello schermo.

I tempi del modello nelle nove immagini di prova sono circa 0,2–0,3 secondi con processo già avviato. Le prove native a schermo includono invece l’avvio da zero di tutti i processi a ogni punto: questi tempi non rappresentano la latenza del normale processo persistente.

Risultati: `verifica/integrazione-1.3.json`, `verifica/ocr-riconoscimento-1.3.json`, `verifica/line-verifica.json`. Impronte della build e dei modelli: `verifica/verifiche.json` e `ocr-runtime/manifest.json`.
