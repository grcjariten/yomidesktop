# Ricostruzione

Il progetto non usa dipendenze npm. Il motore Yomitan completo è nella cartella `extension/`.

1. Compilare `native/TextProbe.cs`, `native/AccessibleTextReader.cs` e `native/ModernTextReader.cs` con `build.ps1`: usa il compilatore .NET Framework di Windows, Accessibility.dll e il manifesto DPI incluso. Il secondo lettore usa le interfacce COM IAccessible2 per testo e rettangoli originali dei caratteri.
2. Modulo VLC, `vlc-plugin/yomidesktop.c`, un file per architettura: `vlc-plugin/x86/` e `vlc-plugin/x64/` (`libyomidesktop_plugin.dll`). La versione a 32 bit è compilata con Zig 0.14.1 per `x86-windows-gnu`; quella a 64 bit con GCC MinGW-w64 (MSYS2 `mingw64`): `gcc -shared -O2 -std=gnu11 -I<vlc-3.0.24>/include -D__PLUGIN__ -DMODULE_STRING='"yomidesktop"' -D_WIN32_WINNT=0x0601 -o libyomidesktop_plugin.dll yomidesktop.c -L. -lvlccore -lws2_32 -static-libgcc`. Gli header sono quelli di `include/` del sorgente ufficiale `vlc-3.0.24.tar.xz`; `libvlccore.dll.a` si genera con `objdump -p` + `dlltool` dalle esportazioni di `libvlccore.dll` della stessa architettura. Il modulo usa esplicitamente l’allocatore msvcrt per le stringhe di proprietà VLC. All’avvio `vlc-setup.cjs` riconosce l’architettura di `vlc.exe`, mette la cartella giusta in `VLC_PLUGIN_PATH` dell’utente e attiva `sub-filter=yomidesktop` con il token in `vlcrc`.
3. Copiare `engine/*` in `extension/desktop/`; `popup.html` è quello originale, con lo script iniziale sostituito da `/desktop/popup.js`. Disattivare la registrazione della pagina browser di benvenuto in `js/background/backend.js`.
4. Eseguire `node --test tests/core.test.cjs`.
5. Avviare la cartella con Electron 45.2.3. `--self-test` esegue le verifiche sul database e sul popup. Con `YOMIDESKTOP_POPUP_REGRESSION=1` verifica anche una ricerca dopo 75 secondi a finestra nascosta, richieste concorrenti e una nuova ricerca durante la creazione delle voci precedenti. Impostando `YOMIDESKTOP_VIDEO_FIXTURE` a un video sintetico con sottotitoli testuali affiancati si include la prova con VLC reale. Queste prove non creano note in Anki.

Il motore e il popup devono mantenere `backgroundThrottling: false`: il popup viene mostrato solo dopo aver completato il rendering. Con il valore predefinito, dopo inattività i timer tra le voci rallentano e la ricerca può scadere prima che la finestra diventi visibile.

Il popup è creato con `focusable:false` (WS_EX_NOACTIVATE): i clic sul popup non attivano la finestra, così i giochi a schermo intero non perdono il primo piano e non si riducono a icona. Il popup non riceve la tastiera (Esc e Shift passano dall’hook nativo).

Il popup deve chiamare `moveTop()` dopo `showInactive()`, anche quando si ripete la stessa ricerca. `YOMIDESKTOP_ZORDER_REGRESSION=1` verifica la posizione sopra un'altra finestra sempre in primo piano e l'assenza di acquisizione del focus. Il lettore nativo usa un hook per Shift ed Esc, mantenendo il polling come ripiego; non registra altri tasti o contenuti digitati.

Telegram Desktop 7.4.1 espone i messaggi tramite celle di accessibilità senza TextInterface e con il rettangolo dell'intera riga. Il lettore TextPattern non può recuperare il carattere originale: la build 1.2 usa il fallback OCR locale sul testo visibile.

Il pacchetto Windows mette il codice in `resources/app` e avvia direttamente `YomiDesktop.exe`: è `electron.exe` dell’archivio verificato con icona e nome di YomiDesktop (`native/build-app-exe.ps1 -Electron <electron.exe> -Out YomiDesktop.exe`). Niente avviatore intermedio: un piccolo exe che lancia un altro exe veniva segnalato dagli antivirus. Le librerie del runtime e i dizionari sono necessari al funzionamento offline del motore. Il file `data/dictionary-import.json` riporta i conteggi verificati della migrazione. La cartella `data/profile` è dedicata all’applicazione e non coincide con il profilo del browser.

Per la migrazione Firefox, durante questa installazione sono stati decodificati solo i due database dell’origine Yomitan. I record sono stati trasferiti in blocchi con checksum SHA-256 e scritture idempotenti. Conteggi, contenuti strutturati, immagini dei dizionari e impostazioni sono stati verificati prima di segnare l’importazione come completa.


## Lettore moderno e chiusura

`build-modern.ps1 -Compiler <percorso-zig>` compila `native/ModernTextReader.cpp` in `native/TextProbeModern.exe` con Zig 0.14.1, per x86_64-windows-gnu. Usa solo le API Windows per testo, coordinate e COM; il processo separato inizializza COM in MTA, gestisce il ridimensionamento del monitor e limita la durata delle richieste. Non usa OCR, appunti, selezioni simulate o accesso ai database delle chat.

`popup-session.cjs` segue il cursore anche a Shift rilasciato, concede 180 ms per attraversare lo spazio verso il popup e invalida i risultati arrivati dopo una chiusura. Ogni pressione di Shift ha un identificatore; una seconda pressione chiude senza riaprire con risultati della stessa pressione.

`node --test tests/core.test.cjs tests/popup-session.test.cjs` esegue dodici controlli. `YOMIDESKTOP_INTERACTION_REGRESSION=1` verifica la chiusura della finestra reale e il campo Significato vuoto. `YOMIDESKTOP_MODERN_REGRESSION=1` verifica dieci punti giapponesi tramite UIA3, inclusi caratteri supplementari Unicode, e la ricerca sulla posizione reale a schermo.

Le impostazioni delle carte Anki sono copiate da Yomitan su Firefox in `firefox-anki.json` e applicate una volta al profilo desktop (preferenza `cardsVersion`); unica differenza: il campo Notes contiene frequenza e fonte. Il programma non crea né modifica tipi di nota e non modifica le note già salvate in Anki.


## Puntatore per i giochi (2.6)

TextProbe considera «preso dal gioco» il mouse quando il cursore è bloccato in un’area (GetClipCursor) oppure nascosto sopra una finestra senza barra del titolo che copre tutto il monitor. Solo allora, alla pressione del tasto (modalità 1 tieni premuto, 2 premi/ripremi, 0 spento: `gameMode`), l’hook WH_MOUSE_LL trattiene movimenti, clic e rotella e muove un punto virtuale limitato al monitor del gioco; il blocco del cursore viene tolto e poi ripristinato, il cursore reale viene allontanato dai bordi e rimesso al suo posto. Il punto virtuale sostituisce il cursore in scansione, controllo dei risultati e `pointer-move` (`game:true`); clic sinistro e rotella arrivano come `game-click`/`game-wheel` e `main.cjs` li gira al popup con `sendInputEvent`. Esc viene trattenuto finché il puntatore è prestato. Il puntatore arancione è una finestra Electron trasparente che ignora il mouse ed è esclusa dalle catture (`setContentProtection`), così l’OCR non la legge; la punta è spostata di un pixel.

Un hook non può trattenere il Raw Input, che i giochi 3D leggono direttamente. Per questo il modo Forte (`gameStrong`, predefinito) dà il primo piano alla finestra del puntatore (`shield`, AttachThreadInput + SetForegroundWindow) e lo restituisce al gioco all’uscita; con un gioco a schermo intero esclusivo (SHQueryUserNotificationState = 3) il primo piano non viene mai tolto. Il modo Leggero lascia sempre il primo piano al gioco.

## Riquadro a mano (Ctrl+Shift)

Con Ctrl e Shift premuti insieme (indipendenti dal tasto di ricerca, solo con l’OCR attivo) TextProbe sospende la scansione e manda `region-start`/`region-move`; il riquadro va dal punto in cui erano premuti entrambi a quello attuale (punto virtuale se il puntatore dei giochi è prestato). Al rilascio, se è largo e alto almeno 6 px, invia `region-read` con un nuovo gesto e accoda il lavoro: ScreenOcr cattura lo schermo (al massimo 1600×1600) e il worker (`op: region`) legge il riquadro intero come una riga o colonna e, a parte, ogni riga trovata dai due rilevatori, in ordine di lettura (colonne verticali da destra a sinistra). Con due o più righe vincono le righe, con una sola la lettura su cui concordano più lettori. La ricerca parte dalla prima lettera. Esc annulla. Il riquadro arancione è una finestra Electron trasparente, esclusa dalle catture, con il bordo appena fuori dall’area letta; il popup resta aperto come dopo il puntatore dei giochi (Esc, tasto o clic fuori).

## OCR locale (1.4)

`NeuralOcrWorker.py` riceve l’immagine e la posizione del puntatore e legge solo il testo sotto il puntatore:

1. due rilevatori cercano i riquadri di testo: PP-OCRv6 medium (schermate, interfacce) e PP-OCRv6_manga (illustrazioni, manga, scrittura a mano). ScreenOcr fotografa al massimo 1000×480 pixel intorno al puntatore (480 di altezza tiene intere le colonne verticali lunghe: sulle immagini reali 92% contro 86% con 320). Le immagini più piccole sono completate fino a 1000×480 e ingrandite come in RapidOCR (lato corto 736): una sola forma, compilata una volta sulla GPU. Dalla 2.6.1 la sessione DirectML di ciascun rilevatore ha questa forma fissata in anticipo (`add_free_dimension_override_by_name`): DirectML pianifica tutta la rete in una volta, con uscita identica bit per bit, ~15% più veloce e 0,94 GB di memoria video invece di 1,64 (con forme libere fino a 3,3 GB dopo un riquadro a mano 1600×1600, mai restituiti). I riquadri a mano più grandi di 1000×480 usano una sessione a forma libera creata per quell’immagine e chiusa subito dopo: ~0,45 s in più, memoria mai trattenuta. Le due esecuzioni DirectML restano in sequenza: in parallelo causano un accesso non valido.
2. tre lettori leggono in parallelo, su CPU, il riquadro sotto il puntatore: PP-OCRv6 medium, PP-OCRv6_manga e manga-ocr-charspot-small (solo per riquadri con rapporto lati ≤ 6, dove è affidabile).
3. vince la lettura su cui concordano più lettori (tilde e trattini scritti con codici diversi contano come uguali); fra quelle concordi la più lunga (la parola o colonna intera, non un pezzo tagliato dall’altro rilevatore). Senza accordo vince la lettura più vicina a tutte le altre (distanza di modifica); la confidenza decide solo i pareggi. Se il puntatore cade in due riquadri che si toccano, vale quello in cui è più vicino alla linea centrale.
4. il segno di vocale lunga letto come trattino, o come 一 nelle colonne verticali ruotate, torna ー secondo una regola di scrittura (solo tra katakana per 一). Non ci sono correzioni basate sul dizionario.

La GPU è scelta all’avvio misurando ogni scheda DirectML: su questo PC la RX 9070 XT è il dispositivo 0, la grafica integrata il dispositivo 1. Senza una GPU abbastanza veloce, o con `YOMIDESKTOP_OCR_CPU=1`, il rilevatore generale diventa PP-OCRv6-small su CPU. Senza la cartella `ocr-runtime/models` il worker torna alla sola pipeline PP-OCRv6-small. I lettori usano solo i file ONNX e i vocabolari: il codice Python dei pacchetti originali non viene eseguito. La pre-elaborazione di charspot è reimplementata.

Il worker ricorda i rilevamenti dell’ultima immagine; ScreenOcr riusa la risposta finché copre il puntatore e altrimenti chiede di nuovo. La prima risposta del worker, con caricamento dei modelli e scelta della GPU, può richiedere circa 7 secondi: NeuralOcrReader e OcrReader attendono fino a 60/65 secondi solo per la prima risposta di ogni processo.

Dopo un singhiozzo della GPU le sessioni DirectML possono restare rotte (errore a ogni lettura, oppure nessun riquadro trovato): il 17/12/2026 l’OCR è rimasto muto per ore finché il worker non è stato riavviato a mano. Ora, se una lettura fallisce, o se non trova testo e il rilevatore non trova più nemmeno la scritta di riscaldamento (controllo al massimo ogni 10 s), il worker scrive il motivo in `data/ocr-worker.log` e si chiude: ScreenOcr ne avvia uno nuovo alla lettura successiva (le prime una o due letture dopo il guasto restano vuote).

`ocr-runtime/packages-gpu` contiene onnxruntime-directml 1.24.4 e ha la precedenza sul pacchetto CPU. Modelli aggiuntivi, fonti, licenze e SHA-256 sono in `ocr-runtime/manifest.json`. I pesi di charspot sono CC BY-NC-SA 4.0: solo uso non commerciale.

`ocr-runtime/python.exe -X utf8 tests/neural-ocr.test.py` verifica la lettura dell’intera immagine, la riga sotto il puntatore con il carattere giusto, una colonna verticale e un’area vuota.

## OCR locale (1.3)

`build-ocr.ps1` compila `ScreenOcr.cs`, `NeuralOcrReader.cs` e `OcrLayout.cs` con .NET Framework x64 e System.Drawing. Non usa più Windows.Media.Ocr né il language pack di Windows. `build.ps1` compila anche il ponte OcrReader nel lettore principale.

La cartella `ocr-runtime` accanto all’eseguibile contiene Python embedded 3.13.15, i pacchetti RapidOCR 3.10.0 e ONNX Runtime 1.31.1 e i modelli PP-OCRv6-small inclusi nel pacchetto ufficiale RapidOCR. `python313._pth` isola gli import dai pacchetti del sistema. Le versioni, gli URL di origine e gli SHA-256 sono nel manifest del runtime; le licenze di tutte le dipendenze restano nei rispettivi dist-info.

ScreenOcr avvia `NeuralOcrWorker.py` usando il Python incluso e lo mantiene attivo. PNG in memoria codificate base64 e risultati JSON passano solo tramite pipe locali. Tutti i percorsi dei modelli sono espliciti: se un modello manca il worker segnala indisponibilità senza scaricarlo. L’inferenza usa CPU con due thread per sessione.

La cattura prova PrintWindow sulla finestra sorgente, poi i pixel dello schermo se non trova un risultato utilizzabile. Windows ingrandisce i programmi che non gestiscono la scala dello schermo (molti giochi vecchi: 銀色、遥か disegna 1280×720 e appare 1600×900 con lo schermo al 125%), ma PrintWindow li restituisce alla loro misura. Dal 20/12/2026 ScreenOcr legge la misura propria della finestra (`GetWindowRect` nel contesto DPI della finestra, da `GetWindowDpiAwarenessContext`), fotografa a quella misura e ingrandisce il ritaglio come sullo schermo (bilineare di qualità); le finestre non ingrandite seguono il percorso di prima, con pixel identici. Prima il puntatore leggeva il testo 1,25 volte più lontano dall’angolo della finestra (続きから → «xtra» di Extra → ×) oppure niente, e solo il ripiego sullo schermo leggeva giusto. L’immagine OCR resta limitata alla regione del monitor e della finestra intorno al puntatore (massimo 1000×480 pixel). Immagini e frasi non vengono scritte nei log. Il processo principale rifiuta risultati di gesti e sequenze scaduti.

`ScreenOcr.exe --status` controlla il worker; `--point X Y` prova il percorso normale; `--screen-point X Y` prova esplicitamente il ripiego sui pixel dello schermo; `--image FILE X Y` prova un’immagine locale. Unità delle coordinate: pixel fisici. I risultati indicano `capture` e `confidence`.

`YOMIDESKTOP_OCR_REGRESSION=1` verifica dodici punti su raster non accessibile in font 14 e 32 pixel, due sfondi, e un punto sul ripiego schermo. Il self-test verifica anche indicatore OCR, voce 日本語 e campo Anki Significato vuoto, senza aggiungere note. I test C# in `tests/OcrLayoutTests.cs` coprono quindici casi. I controlli JavaScript su core e popup sono quindici. Eseguire la suite Electron a programma normale chiuso per non condividere contemporaneamente il database.

## Installazione e configurazione guidata

`installer/build-setup.ps1` compila `YomiDesktop-Setup.exe` con il compilatore C# di Windows. Il setup scarica `YomiDesktop-Windows-x64.zip` dall'ultima release (oppure usa lo ZIP nella stessa cartella), installa per l'utente corrente senza diritti di amministratore, crea i collegamenti e la voce in App di Windows, e conserva la cartella `data` negli aggiornamenti. Nella cartella installata il setup si copia come `Uninstall.exe` (doppio clic = disinstalla, c'è anche "Disinstalla YomiDesktop" nel menu Start); `/uninstall "<cartella>"` fa lo stesso.

Al primo avvio senza preferenze si apre `ui/setup.html`: tasto di ricerca (Shift, Ctrl o Alt, passato a `TextProbe.exe` come `scanKey`; dal pannello anche altri tasti, clic centrale 0x04, Mouse 4 0x05, Mouse 5 0x06 o entrambi i laterali 0x07. L’hook del mouse trattiene il rilascio di un tasto solo se ne ha trattenuto la pressione: altrimenti Windows lo crederebbe ancora premuto e darebbe tutti i clic a una sola finestra), dizionari consigliati scaricati dalle fonti ufficiali (`setup.cjs`, import tramite `importUrl` nel motore) e collegamento Anki. Se il tipo di nota di Firefox manca, la configurazione crea il tipo "YomiDesktop" con gli stessi campi. Prova completa su un profilo vuoto: `YOMIDESKTOP_SETUP_TEST=1` e `YOMIDESKTOP_DATA=<cartella vuota>` con `--self-test` (scarica davvero gli otto dizionari).
