// Interface language (de / en / es / it). The app is written in German; this layer translates the rendered
// interface: text nodes and placeholder / aria-label / title attributes, live as pages change.
// Entries: "Deutsch|English|Español|Italiano". Data people type (names, notes, exercises) is left alone.
(function () {
  'use strict';

  const LANGS = ['de', 'en', 'es', 'it'];
  const LOCALES = { de: 'de-DE', en: 'en-GB', es: 'es-ES', it: 'it-IT' };

  const RAW = `
Tracker|Tracker|Tracker|Tracker
Training|Training|Entreno|Allenamento
Ernährung|Nutrition|Nutrición|Alimentazione
Nachrichten|Messages|Mensajes|Messaggi
Einstellungen|Settings|Ajustes|Impostazioni
Klienten|Clients|Clientes|Clienti
Check-in|Check-in|Check-in|Check-in
Admin|Admin|Admin|Admin
Konto|Account|Cuenta|Account
Abmelden|Log out|Cerrar sesión|Esci
Profil|Profile|Perfil|Profilo
Hall of Fame|Hall of Fame|Salón de la fama|Hall of Fame
Medaillen|Medals|Medallas|Medaglie
Kühlschrank|Fridge|Nevera|Frigo
Shop|Shop|Tienda|Negozio
Konto-Menü|Account menu|Menú de cuenta|Menu account
Hauptnavigation|Main navigation|Navegación principal|Navigazione principale
Lädt|Loading|Cargando|Caricamento
Lade…|Loading…|Cargando…|Caricamento…
StayOnTrack lädt|StayOnTrack is loading|StayOnTrack se está cargando|StayOnTrack si sta caricando
Anmelden|Log in|Iniciar sesión|Accedi
Benutzername|Username|Usuario|Nome utente
Passwort|Password|Contraseña|Password
Gewicht, Schritte, Schlaf und Ernährung an einem Ort. Dein Coach sieht mit – du bleibst dran.|Weight, steps, sleep and nutrition in one place. Your coach follows along – you stay on track.|Peso, pasos, sueño y nutrición en un solo lugar. Tu coach lo ve contigo – tú sigues en marcha.|Peso, passi, sonno e alimentazione in un unico posto. Il tuo coach segue con te – tu resti in carreggiata.
StayOnTrack · Coaching|StayOnTrack · Coaching|StayOnTrack · Coaching|StayOnTrack · Coaching
Guten Morgen|Good morning|Buenos días|Buongiorno
Guten Mittag|Good afternoon|Buenas tardes|Buon pomeriggio
Schönen Nachmittag|Good afternoon|Buenas tardes|Buon pomeriggio
Guten Abend|Good evening|Buenas noches|Buonasera
Gute Nacht|Good night|Buenas noches|Buonanotte
Heute|Today|Hoy|Oggi
Tag eintragen|Log today|Registrar el día|Registra la giornata
Eintrag ergänzen|Complete entry|Completar registro|Completa la registrazione
offen|open|pendiente|aperto
Gewicht|Weight|Peso|Peso
Schritte|Steps|Pasos|Passi
Schlaf|Sleep|Sueño|Sonno
Kalorien|Calories|Calorías|Calorie
eingehalten|on plan|cumplidas|rispettate
nicht eingehalten|not on plan|no cumplidas|non rispettate
Ja|Yes|Sí|Sì
Nein|No|No|No
Verlauf|History|Historial|Andamento
Alle Einträge|All entries|Todos los registros|Tutte le registrazioni
Anzeigen|Show|Mostrar|Mostra
Ausblenden|Hide|Ocultar|Nascondi
Tageseintrag|Daily entry|Registro diario|Registrazione giornaliera
noch offen|still open|pendiente|ancora aperto
gespeichert|saved|guardado|salvato
Schließen|Close|Cerrar|Chiudi
Datum|Date|Fecha|Data
Schlaf (letzte Nacht)|Sleep (last night)|Sueño (anoche)|Sonno (stanotte)
Std.|h|h|h
Min.|min|min|min
Trainingstag?|Training day?|¿Día de entreno?|Giorno di allenamento?
Kalorien laut Plan eingehalten?|Calories on plan?|¿Calorías según el plan?|Calorie secondo il piano?
Wie viel hast du gegessen?|How much did you eat?|¿Cuánto has comido?|Quanto hai mangiato?
Notiz|Note|Nota|Nota
(optional)|(optional)|(opcional)|(facoltativo)
Wie lief der Tag? Training, Ernährung, Befinden…|How was your day? Training, food, how you feel…|¿Qué tal el día? Entreno, comida, cómo te sientes…|Com'è andata la giornata? Allenamento, cibo, come stai…
Speichern|Save|Guardar|Salva
Gespeichert|Saved|Guardado|Salvato
Du kannst jeden Wert auch später am Tag ergänzen – bereits gespeicherte Werte bleiben erhalten.|You can add any value later in the day – values you saved stay.|Puedes completar cualquier valor más tarde – lo guardado se mantiene.|Puoi aggiungere ogni valore più tardi – quelli salvati restano.
z. B. 82,4|e.g. 82.4|p. ej. 82,4|es. 82,4
z. B. 8500|e.g. 8500|p. ej. 8500|es. 8500
z. B. 2650|e.g. 2650|p. ej. 2650|es. 2650
Tage in Folge eingetragen|days logged in a row|días seguidos registrados|giorni di fila registrati
Gewicht – 14 Tage|Weight – 14 days|Peso – 14 días|Peso – 14 giorni
Schritte pro Tag|Steps per day|Pasos por día|Passi al giorno
Schlaf pro Nacht|Sleep per night|Sueño por noche|Sonno per notte
Tageswert|Daily value|Valor diario|Valore giornaliero
Ø 7 Tage|7-day avg|Media 7 días|Media 7 giorni
Mittelwert|Average|Media|Media
Range|Range|Rango|Intervallo
Ziel erreicht|Goal reached|Objetivo alcanzado|Obiettivo raggiunto
Training|Training|Entreno|Allenamento
× in 7 Tagen|× in 7 days|× en 7 días|× in 7 giorni
Keine Einträge in diesem Zeitraum.|No entries in this period.|No hay registros en este periodo.|Nessuna registrazione in questo periodo.
Bearbeiten|Edit|Editar|Modifica
Löschen|Delete|Eliminar|Elimina
Eintrag gelöscht|Entry deleted|Registro eliminado|Registrazione eliminata
Zeitraum der Diagramme|Chart period|Periodo de los gráficos|Periodo dei grafici
Alle|All|Todo|Tutto
Noch kein Wert|No value yet|Aún sin valor|Ancora nessun valore
Vorgabe|Target|Objetivo|Obiettivo
Keine Vorgabe|No target|Sin objetivo|Nessun obiettivo
📋 Check-in von deinem Coach|📋 Check-in from your coach|📋 Check-in de tu coach|📋 Check-in dal tuo coach
Vorgeschlagene Anpassungen für deinen Plan|Suggested changes to your plan|Cambios propuestos para tu plan|Modifiche proposte al tuo piano
✓ Anpassungen annehmen|✓ Accept changes|✓ Aceptar cambios|✓ Accetta modifiche
Antworten|Reply|Responder|Rispondi
Deine Antwort an den Coach…|Your reply to your coach…|Tu respuesta al coach…|La tua risposta al coach…
Antwort senden|Send reply|Enviar respuesta|Invia risposta
Anpassungen angenommen – dein Plan ist aktualisiert ✓|Changes accepted – your plan is updated ✓|Cambios aceptados – tu plan está actualizado ✓|Modifiche accettate – il tuo piano è aggiornato ✓
Highlights deiner Woche|Highlights of your week|Lo mejor de tu semana|I momenti migliori della settimana
🔔 Erinnerungen & Nachrichten von deinem Coach aufs Handy?|🔔 Reminders & messages from your coach on your phone?|🔔 ¿Recordatorios y mensajes de tu coach en el móvil?|🔔 Promemoria e messaggi del coach sul telefono?
Ja, aktivieren|Yes, turn on|Sí, activar|Sì, attiva
Später|Later|Más tarde|Più tardi
Nein danke|No thanks|No, gracias|No grazie
Push-Benachrichtigungen|Push notifications|Notificaciones push|Notifiche push
Erinnerungen deines Coaches und neue Chat-Nachrichten direkt aufs Handy.|Your coach's reminders and new chat messages straight to your phone.|Recordatorios de tu coach y nuevos mensajes directamente en tu móvil.|Promemoria del coach e nuovi messaggi direttamente sul telefono.
Benachrichtigungen aktivieren|Turn on notifications|Activar notificaciones|Attiva notifiche
Benachrichtigungen aktiviert ✓|Notifications on ✓|Notificaciones activadas ✓|Notifiche attivate ✓
Deaktivieren|Turn off|Desactivar|Disattiva
Test senden|Send test|Enviar prueba|Invia prova
Aktiv auf diesem Gerät|Active on this device|Activo en este dispositivo|Attivo su questo dispositivo
Von diesem Browser nicht unterstützt|Not supported by this browser|No compatible con este navegador|Non supportato da questo browser
Erst zum Home-Bildschirm hinzufügen|Add to home screen first|Primero añádelo a la pantalla de inicio|Prima aggiungi alla schermata Home
Darstellung|Appearance|Apariencia|Aspetto
Gilt für dein Konto auf allen Geräten.|Applies to your account on all devices.|Se aplica a tu cuenta en todos los dispositivos.|Vale per il tuo account su tutti i dispositivi.
Sprache|Language|Idioma|Lingua
Erscheinungsbild|Theme|Tema|Tema
System|System|Sistema|Sistema
Hell|Light|Claro|Chiaro
Dunkel|Dark|Oscuro|Scuro
Liquid Glass|Liquid Glass|Liquid Glass|Liquid Glass
Gläserne, durchscheinende Leisten und Menüs – angelehnt an das aktuelle iOS-Design.|Glassy, translucent bars and menus – inspired by the latest iOS design.|Barras y menús de cristal translúcido – inspirado en el diseño actual de iOS.|Barre e menu in vetro traslucido – ispirati all'attuale design di iOS.
An|On|Sí|On
Aus|Off|No|Off
Dein Profil|Your profile|Tu perfil|Il tuo profilo
Coach|Coach|Coach|Coach
Profilbild|Profile picture|Foto de perfil|Foto profilo
Bild wählen|Choose picture|Elegir imagen|Scegli immagine
Entfernen|Remove|Quitar|Rimuovi
Sieht nur dein Coach.|Only your coach sees it.|Solo la ve tu coach.|La vede solo il tuo coach.
Name|Name|Nombre|Nome
Damit meldest du dich an. 3–32 Zeichen: Buchstaben, Ziffern, . _ -|You log in with this. 3–32 characters: letters, digits, . _ -|Con esto inicias sesión. 3–32 caracteres: letras, números, . _ -|Serve per accedere. 3–32 caratteri: lettere, cifre, . _ -
Ändere dein Passwort regelmäßig und nutze es nirgendwo sonst.|Change your password regularly and don't use it anywhere else.|Cambia tu contraseña con regularidad y no la uses en otro sitio.|Cambia la password regolarmente e non usarla altrove.
Passwort ändern|Change password|Cambiar contraseña|Cambia password
Aktuelles Passwort|Current password|Contraseña actual|Password attuale
Neues Passwort|New password|Nueva contraseña|Nuova password
Mindestens 8 Zeichen|At least 8 characters|Mínimo 8 caracteres|Almeno 8 caratteri
Passwort geändert|Password changed|Contraseña cambiada|Password cambiata
Profilbild gespeichert|Profile picture saved|Foto de perfil guardada|Foto profilo salvata
Profilbild entfernt|Profile picture removed|Foto de perfil eliminada|Foto profilo rimossa
Abbrechen|Cancel|Cancelar|Annulla
Nachricht schreiben…|Write a message…|Escribe un mensaje…|Scrivi un messaggio…
Senden|Send|Enviar|Invia
Noch keine Nachrichten|No messages yet|Aún no hay mensajes|Ancora nessun messaggio
Du:|You:|Tú:|Tu:
Ernährungsplan|Nutrition plan|Plan de nutrición|Piano alimentare
Von deinem Coach|From your coach|De tu coach|Dal tuo coach
Du kannst einzelne Lebensmittel oder ganze Mahlzeiten zum Tausch anfragen – dein Coach entscheidet.|You can request swaps for single foods or whole meals – your coach decides.|Puedes pedir cambiar alimentos o comidas enteras – tu coach decide.|Puoi chiedere di sostituire singoli alimenti o pasti interi – decide il coach.
⇄ Tauschen|⇄ Swap|⇄ Cambiar|⇄ Sostituisci
Tausch angefragt|Swap requested|Cambio solicitado|Sostituzione richiesta
Ganze Mahlzeit tauschen anfragen|Request swapping the whole meal|Pedir cambiar la comida entera|Chiedi di sostituire l'intero pasto
Tausch der ganzen Mahlzeit angefragt|Whole-meal swap requested|Cambio de la comida entera solicitado|Sostituzione dell'intero pasto richiesta
Meine Tauschwünsche|My swap requests|Mis solicitudes de cambio|Le mie richieste
Dein Coach erstellt gerade deinen Ernährungsplan.|Your coach is creating your nutrition plan.|Tu coach está creando tu plan de nutrición.|Il tuo coach sta creando il tuo piano alimentare.
Wogegen möchtest du tauschen?|What would you like instead?|¿Por qué quieres cambiarlo?|Con cosa vuoi sostituirlo?
Was möchtest du stattdessen essen?|What would you rather eat?|¿Qué prefieres comer en su lugar?|Cosa preferiresti mangiare?
Anfrage senden|Send request|Enviar solicitud|Invia richiesta
Zurückziehen|Withdraw|Retirar|Ritira
✓ Angenommen|✓ Accepted|✓ Aceptado|✓ Accettato
✗ Abgelehnt|✗ Declined|✗ Rechazado|✗ Rifiutato
Lebensmittel suchen|Search foods|Buscar alimentos|Cerca alimenti
Keine Treffer.|No results.|Sin resultados.|Nessun risultato.
Dein Trainingsplan|Your training plan|Tu plan de entreno|Il tuo piano di allenamento
Trainingsplan|Training plan|Plan de entreno|Piano di allenamento
Neu|New|Nuevo|Nuovo
Noch kein Plan. In zwei Schritten zu deinem Standardplan – danach kannst du alles anpassen.|No plan yet. Two steps to your standard plan – then you can adjust everything.|Aún no hay plan. Dos pasos hasta tu plan estándar – luego puedes ajustarlo todo.|Ancora nessun piano. Due passi per il tuo piano standard – poi puoi modificare tutto.
Wie oft pro Woche trainieren?|How often per week?|¿Cuántas veces por semana?|Quante volte a settimana?
Welcher Split?|Which split?|¿Qué split?|Quale split?
Tage|days|días|giorni
Passt|Fits|Encaja|Adatto
Frei|Free|Libre|Libero
Eigener Split|Custom split|Split propio|Split personalizzato
Ganzkörper|Full body|Cuerpo completo|Total body
Arnold-Split|Arnold split|Split Arnold|Split Arnold
Bro-Split|Bro split|Bro split|Bro split
Jede Muskelgruppe in jedem Training – ideal für Einsteiger und wenig Zeit.|Every muscle group every session – ideal for beginners and busy weeks.|Todos los grupos musculares en cada sesión – ideal para principiantes y poco tiempo.|Ogni gruppo muscolare in ogni seduta – ideale per principianti e poco tempo.
Oberkörper und Unterkörper im Wechsel, jede Muskelgruppe 2× pro Woche.|Upper and lower body alternate, each muscle group 2× per week.|Tren superior e inferior alternos, cada grupo 2× por semana.|Parte alta e bassa alternate, ogni gruppo 2× a settimana.
Drücken, Ziehen, Beine. Mit 6 Tagen jede Muskelgruppe 2× pro Woche.|Push, pull, legs. With 6 days every muscle group 2× per week.|Empuje, tirón, piernas. Con 6 días cada grupo 2× por semana.|Spinta, trazione, gambe. Con 6 giorni ogni gruppo 2× a settimana.
Rumpf (Brust, Rücken, Bauch) und Extremitäten (Beine, Arme, Seitliche Schulter).|Torso (chest, back, abs) and limbs (legs, arms, side delts).|Torso (pecho, espalda, abdomen) y extremidades (piernas, brazos, deltoides laterales).|Busto (petto, schiena, addome) e arti (gambe, braccia, deltoidi laterali).
Hybrid für 5 Tage: Upper, Lower, dann Push, Pull, Legs.|5-day hybrid: upper, lower, then push, pull, legs.|Híbrido de 5 días: superior, inferior, luego empuje, tirón, piernas.|Ibrido da 5 giorni: alta, bassa, poi spinta, trazione, gambe.
Brust & Rücken, Schultern & Arme, Beine – klassisch mit 6 Tagen.|Chest & back, shoulders & arms, legs – classically 6 days.|Pecho y espalda, hombros y brazos, piernas – clásico con 6 días.|Petto e schiena, spalle e braccia, gambe – classico con 6 giorni.
Ein Muskel pro Tag: Brust, Rücken, Schultern, Beine, Arme.|One muscle per day: chest, back, shoulders, legs, arms.|Un músculo por día: pecho, espalda, hombros, piernas, brazos.|Un muscolo al giorno: petto, schiena, spalle, gambe, braccia.
Tage selbst benennen und Übungen frei zusammenstellen.|Name your days and pick exercises freely.|Nombra tus días y elige los ejercicios libremente.|Dai un nome ai giorni e scegli liberamente gli esercizi.
Plan bearbeiten|Edit plan|Editar plan|Modifica piano
Benenne die Tage, passe Übungen an und füge mit + neue hinzu. Gespeichert wird unten.|Name the days, adjust exercises and add new ones with +. Save at the bottom.|Nombra los días, ajusta ejercicios y añade nuevos con +. Se guarda abajo.|Dai un nome ai giorni, modifica gli esercizi e aggiungine con +. Si salva in basso.
Split wechseln|Change split|Cambiar split|Cambia split
Übung|Exercise|Ejercicio|Esercizio
Sätze|Sets|Series|Serie
Wdh.|Reps|Reps|Rip.
Übung hinzufügen|Add exercise|Añadir ejercicio|Aggiungi esercizio
+ Trainingstag hinzufügen|+ Add training day|+ Añadir día de entreno|+ Aggiungi giorno
Plan speichern|Save plan|Guardar plan|Salva piano
Noch keine Übungen.|No exercises yet.|Aún no hay ejercicios.|Ancora nessun esercizio.
Training starten|Start workout|Empezar entreno|Inizia allenamento
Noch kein Training gespeichert.|No workout saved yet.|Aún no hay entrenos guardados.|Nessun allenamento salvato.
Letztes Training:|Last workout:|Último entreno:|Ultimo allenamento:
Trainingshistorie|Training history|Historial de entreno|Storico allenamenti
← Trainingsplan|← Training plan|← Plan de entreno|← Piano di allenamento
Satz|Set|Serie|Serie
Gewicht|Weight|Peso|Peso
Training speichern|Save workout|Guardar entreno|Salva allenamento
Training gespeichert|Workout saved|Entreno guardado|Allenamento salvato
Erstes Mal – trag dein Startgewicht ein.|First time – enter your starting weight.|Primera vez – introduce tu peso inicial.|Prima volta – inserisci il peso iniziale.
Die Werte vom letzten Mal sind schon eingetragen – passe an, was du heute geschafft hast.|Last time's values are already filled in – adjust to what you did today.|Los valores de la última vez ya están – ajusta lo que hiciste hoy.|I valori dell'ultima volta sono già inseriti – adatta a ciò che hai fatto oggi.
Trag pro Satz Gewicht und Wiederholungen ein. Beim nächsten Mal stehen diese Werte schon hier.|Enter weight and reps per set. Next time these values will already be here.|Introduce peso y repeticiones por serie. La próxima vez ya estarán aquí.|Inserisci peso e ripetizioni per serie. La prossima volta saranno già qui.
Schwerster Satz pro Training – so siehst du, wie sich deine Gewichte entwickeln.|Heaviest set per workout – see how your weights develop.|Serie más pesada por entreno – así ves cómo evolucionan tus pesos.|Serie più pesante per allenamento – così vedi come crescono i carichi.
Bestwert|Best|Mejor marca|Record
zuletzt|last|último|ultimo
Noch keine Trainings gespeichert. Starte im Trainingsplan ein Training – danach siehst du hier für jede Übung deinen Verlauf.|No workouts saved yet. Start one in your training plan – then you'll see each exercise's progress here.|Aún no hay entrenos. Empieza uno en tu plan – luego verás aquí la evolución de cada ejercicio.|Ancora nessun allenamento. Avviane uno dal piano – poi qui vedrai l'andamento di ogni esercizio.
Deine Erfolge|Your achievements|Tus logros|I tuoi traguardi
Erfolge|Achievements|Logros|Traguardi
Jede Medaille steht für etwas, das du durchgezogen hast. Ausgegraute zeigen, was als Nächstes kommt.|Every medal stands for something you pulled through. Greyed-out ones show what's next.|Cada medalla representa algo que lograste. Las grises muestran lo que viene.|Ogni medaglia è qualcosa che hai portato a termine. Quelle grigie mostrano cosa viene dopo.
von 30 Medaillen|of 30 medals|de 30 medallas|di 30 medaglie
Fast geschafft|Almost there|Casi lo tienes|Quasi fatto
Bronze|Bronze|Bronce|Bronzo
Silber|Silver|Plata|Argento
Gold|Gold|Oro|Oro
Alle Stufen 🎉|All tiers 🎉|Todos los niveles 🎉|Tutti i livelli 🎉
Neu freigeschaltet:|Newly unlocked:|Recién desbloqueado:|Appena sbloccato:
Dranbleiber|Stay-on-tracker|Constante|Costante
Kilometerfresser|Mile muncher|Devorakilómetros|Macinachilometri
Zielläufer|Goal walker|Caminante con meta|Camminatore da obiettivo
Schlafprofi|Sleep pro|Experto en sueño|Professionista del sonno
Waagen-Routine|Scale routine|Rutina de báscula|Routine della bilancia
Plantreue|Plan keeper|Fiel al plan|Fedele al piano
Eisenfreund|Iron friend|Amigo del hierro|Amico del ferro
Tonnenstemmer|Tonnage lifter|Levantatoneladas|Sollevatore di tonnellate
Rekordjäger|Record hunter|Cazarrécords|Cacciatore di record
Teamplayer|Team player|Jugador de equipo|Gioco di squadra
Was sich dein Klient mit seinen Medaillen gegönnt hat.|What your client treated themselves to with medals.|Lo que tu cliente se ha dado con sus medallas.|Cosa si è concesso il tuo cliente con le medaglie.
Dein Kühlschrank – gefüllt mit dem, was du dir mit Medaillen verdient hast.|Your fridge – filled with what you earned with medals.|Tu nevera – llena de lo que te has ganado con medallas.|Il tuo frigo – pieno di ciò che hai guadagnato con le medaglie.
Inhalt des Kühlschranks|Fridge contents|Contenido de la nevera|Contenuto del frigo
↻ Nochmal reingleiten|↻ Glide in again|↻ Entrar otra vez|↻ Entra di nuovo
Noch leer. Im|Still empty. In the|Aún vacía. En la|Ancora vuoto. Nel
tauschst du Medaillen gegen Dosen.|you trade medals for cans.|cambias medallas por latas.|scambi medaglie con lattine.
Noch leer – dein Klient hat sich noch nichts gegönnt.|Still empty – your client hasn't treated themselves yet.|Aún vacía – tu cliente todavía no se ha dado ningún capricho.|Ancora vuoto – il tuo cliente non si è ancora concesso nulla.
Tausche deine Medaillen gegen eine kalte Dose für deinen Kühlschrank.|Trade your medals for a cold can for your fridge.|Cambia tus medallas por una lata fría para tu nevera.|Scambia le medaglie con una lattina fresca per il tuo frigo.
Medaille verfügbar|medal available|medalla disponible|medaglia disponibile
Medaillen verfügbar|medals available|medallas disponibles|medaglie disponibili
Zum Kühlschrank →|To the fridge →|A la nevera →|Al frigo →
Kaufen|Buy|Comprar|Compra
Ab in den Kühlschrank|Into the fridge|A la nevera|Nel frigo
Das ist neu: StayOnTrack|What's new: StayOnTrack|Novedades: StayOnTrack|Novità: StayOnTrack
Verstanden|Got it|Entendido|Ho capito
Zum Trainingsplan|To the training plan|Al plan de entreno|Al piano di allenamento
Zum Shop|To the shop|A la tienda|Al negozio
Neuer Name: StayOnTrack|New name: StayOnTrack|Nuevo nombre: StayOnTrack|Nuovo nome: StayOnTrack
Mit neuem, schlichtem Logo.|With a new, minimal logo.|Con un logo nuevo y minimalista.|Con un nuovo logo minimalista.
Sprache & Erscheinungsbild|Language & theme|Idioma y tema|Lingua e tema
In den Einstellungen: Deutsch, Englisch, Spanisch oder Italienisch – und Hell, Dunkel oder wie das System.|In Settings: German, English, Spanish or Italian – and light, dark or like your system.|En Ajustes: alemán, inglés, español o italiano – y claro, oscuro o como el sistema.|Nelle impostazioni: tedesco, inglese, spagnolo o italiano – e chiaro, scuro o come il sistema.
Optional in den Einstellungen: gläserne Leisten und Menüs wie im aktuellen iOS.|Optional in Settings: glass bars and menus like the latest iOS.|Opcional en Ajustes: barras y menús de cristal como en el iOS actual.|Facoltativo nelle impostazioni: barre e menu in vetro come nell'iOS attuale.
Kühlschrank & Shop|Fridge & shop|Nevera y tienda|Frigo e negozio
Hall of Fame jetzt unter Konto. Tausche Medaillen im Shop gegen Dosen für deinen Kühlschrank.|Hall of Fame now lives under Account. Trade medals in the shop for cans for your fridge.|El Salón de la fama está ahora en Cuenta. Cambia medallas en la tienda por latas para tu nevera.|La Hall of Fame ora è in Account. Scambia medaglie nel negozio con lattine per il tuo frigo.
Unter Konto: Deutsch, Englisch, Spanisch oder Italienisch – und Hell, Dunkel oder wie das System.|Under Account: German, English, Spanish or Italian – and light, dark or like your system.|En Cuenta: alemán, inglés, español o italiano – y claro, oscuro o como el sistema.|In Account: tedesco, inglese, spagnolo o italiano – e chiaro, scuro o come il sistema.
Optional unter Konto: gläserne Leisten und Menüs wie im aktuellen iOS.|Optional under Account: glass bars and menus like the latest iOS.|Opcional en Cuenta: barras y menús de cristal como en el iOS actual.|Facoltativo in Account: barre e menu in vetro come nell'iOS attuale.
In der Hall of Fame deiner Klienten siehst du, was sie sich mit Medaillen gegönnt haben.|In your clients' Hall of Fame you see what they treated themselves to with medals.|En el Salón de la fama de tus clientes ves lo que se han dado con medallas.|Nella Hall of Fame dei tuoi clienti vedi cosa si sono concessi con le medaglie.
Apple Health|Apple Health|Apple Health|Apple Health
Apple Health ist vorerst deaktiviert.|Apple Health is switched off for now.|Apple Health está desactivado por ahora.|Apple Health è disattivato per ora.
Übersicht|Overview|Resumen|Panoramica
Meine Klienten|My clients|Mis clientes|I miei clienti
Zu erledigen|To do|Pendiente|Da fare
Alle Klienten|All clients|Todos los clientes|Tutti i clienti
← Alle Klienten|← All clients|← Todos los clientes|← Tutti i clienti
Alles erledigt.|All done.|Todo hecho.|Tutto fatto.
Gerade wartet nichts auf dich.|Nothing is waiting for you right now.|Ahora mismo no hay nada pendiente.|Al momento non c'è nulla in attesa.
Check-ins ab Samstag|Check-ins from Saturday|Check-ins desde el sábado|Check-in da sabato
Klient|Client|Cliente|Cliente
CSV exportieren|Export CSV|Exportar CSV|Esporta CSV
+ Neuer Klient|+ New client|+ Nuevo cliente|+ Nuovo cliente
Ungelesene Nachrichten|Unread messages|Mensajes sin leer|Messaggi non letti
Gewicht heute offen|Weight still open today|Peso pendiente hoy|Peso ancora da inserire oggi
Plananpassungen offen|Plan changes open|Cambios de plan pendientes|Modifiche al piano aperte
Ohne Eintrag seit 2+ Tagen|No entry for 2+ days|Sin registro desde hace 2+ días|Nessuna registrazione da 2+ giorni
Tauschwünsche|Swap requests|Solicitudes de cambio|Richieste di sostituzione
Push-Benachrichtigungen|Push notifications|Notificaciones push|Notifiche push
Ziele ändern|Change goals|Cambiar objetivos|Modifica obiettivi
Kategorie|Category|Categoría|Categoria
Plan & Ziele|Plan & goals|Plan y objetivos|Piano e obiettivi
Zielgewicht|Target weight|Peso objetivo|Peso obiettivo
Zielkalorien pro Tag|Daily calorie target|Calorías objetivo por día|Calorie obiettivo al giorno
nur für dich sichtbar|only visible to you|solo visible para ti|visibile solo a te
Alle Chats|All chats|Todos los chats|Tutte le chat
Chats|Chats|Chats|Chat
Zuletzt|Last|Último|Ultimo
zuletzt geändert von dir|last changed by you|último cambio tuyo|ultima modifica tua
zuletzt geändert von deinem Coach|last changed by your coach|último cambio de tu coach|ultima modifica del tuo coach
Tage eingetragen|days logged|días registrados|giorni registrati
30 T|30 d|30 d|30 g
90 T|90 d|90 d|90 g
1 J|1 y|1 a|1 a
Medaille|medal|medalla|medaglia
Auf dem iPhone funktionieren Push-Nachrichten nur, wenn StayOnTrack auf dem Home-Bildschirm liegt: In Safari unten auf das Teilen-Symbol tippen → „Zum Home-Bildschirm“ → danach StayOnTrack über das neue App-Symbol öffnen und hier aktivieren.|On iPhone, push notifications only work when StayOnTrack is on your home screen: in Safari tap the Share icon → “Add to Home Screen” → then open StayOnTrack from the new app icon and turn them on here.|En iPhone, las notificaciones solo funcionan si StayOnTrack está en la pantalla de inicio: en Safari toca Compartir → “Añadir a pantalla de inicio” → abre StayOnTrack desde el nuevo icono y actívalas aquí.|Su iPhone le notifiche funzionano solo se StayOnTrack è nella schermata Home: in Safari tocca Condividi → “Aggiungi alla schermata Home” → poi apri StayOnTrack dalla nuova icona e attivale qui.
Gewöhnlich|Common|Común|Comune
Selten|Rare|Rara|Rara
Episch|Epic|Épica|Epica
Legendär|Legendary|Legendaria|Leggendaria
Zielmuskeln|Target muscles|Músculos trabajados|Muscoli target
Tipp:|Tip:|Consejo:|Consiglio:
Start|Start|Inicio|Inizio
Ende|End|Final|Fine
Anleitung|How to|Cómo se hace|Come si fa
Ernährungsplan anfragen|Request a nutrition plan|Pedir un plan de nutrición|Richiedi un piano alimentare
Plan beim Coach anfragen|Ask your coach for a plan|Pedir el plan a tu coach|Chiedi il piano al tuo coach
Noch kein Ernährungsplan|No nutrition plan yet|Aún no hay plan de nutrición|Ancora nessun piano alimentare
Erzähl deinem Coach kurz, was du magst und was nicht – daraus stellt er dir deinen Plan zusammen.|Tell your coach briefly what you like and what you don't – they'll build your plan from it.|Cuéntale a tu coach qué te gusta y qué no – con eso preparará tu plan.|Racconta al tuo coach cosa ti piace e cosa no – così preparerà il tuo piano.
Ein paar Fragen, damit dein Coach den Plan auf dich zuschneiden kann. Dauert etwa eine Minute.|A few questions so your coach can tailor the plan to you. Takes about a minute.|Unas preguntas para que tu coach adapte el plan a ti. Lleva un minuto.|Qualche domanda per adattare il piano a te. Ci vuole un minuto.
Anfrage gesendet ✓|Request sent ✓|Solicitud enviada ✓|Richiesta inviata ✓
Anfrage gesendet|Request sent|Solicitud enviada|Richiesta inviata
Dein Coach meldet sich|Your coach will get back to you|Tu coach te responderá|Il tuo coach ti risponderà
Dein Coach stellt dir anhand deiner Antworten einen Plan zusammen. Du bekommst Bescheid, sobald er da ist.|Your coach is building a plan from your answers. You'll be notified when it's ready.|Tu coach prepara un plan con tus respuestas. Te avisaremos cuando esté listo.|Il tuo coach prepara un piano dalle tue risposte. Ti avviseremo quando è pronto.
Dein Coach arbeitet an deinem Plan.|Your coach is working on your plan.|Tu coach está trabajando en tu plan.|Il tuo coach sta lavorando al tuo piano.
Antworten ändern|Change answers|Cambiar respuestas|Modifica risposte
Antworten speichern|Save answers|Guardar respuestas|Salva risposte
Noch etwas?|Anything else?|¿Algo más?|Altro?
Anmerkung|Note|Nota|Nota
Wie ernährst du dich?|How do you eat?|¿Cómo te alimentas?|Come ti alimenti?
Ich esse alles|I eat everything|Como de todo|Mangio di tutto
Pescetarisch|Pescatarian|Pescetariano|Pescetariano
Vegetarisch|Vegetarian|Vegetariano|Vegetariano
Vegan|Vegan|Vegano|Vegano
Was geht nicht?|What's a no-go?|¿Qué no puede ser?|Cosa non va?
Allergien, Unverträglichkeiten oder einfach „mag ich nicht“|Allergies, intolerances or simply “don't like it”|Alergias, intolerancias o simplemente “no me gusta”|Allergie, intolleranze o semplicemente “non mi piace”
Laktose|Lactose|Lactosa|Lattosio
Gluten|Gluten|Gluten|Glutine
Nüsse|Nuts|Frutos secos|Frutta secca
Eier|Eggs|Huevos|Uova
Fisch & Meeresfrüchte|Fish & seafood|Pescado y marisco|Pesce e frutti di mare
Schweinefleisch|Pork|Cerdo|Maiale
Soja|Soy|Soja|Soia
Scharfes|Spicy food|Picante|Piccante
Welche Proteinquellen magst du am liebsten?|Which protein sources do you like best?|¿Qué fuentes de proteína prefieres?|Quali fonti proteiche preferisci?
Mehrere möglich|Pick several|Puedes elegir varias|Più risposte possibili
Rind|Beef|Ternera|Manzo
Hähnchen|Chicken|Pollo|Pollo
Pute|Turkey|Pavo|Tacchino
Schwein|Pork|Cerdo|Maiale
Fisch|Fish|Pescado|Pesce
Skyr, Quark & Co.|Skyr, quark & co.|Skyr, queso fresco y similares|Skyr, quark e simili
Hülsenfrüchte|Legumes|Legumbres|Legumi
Tofu & Tempeh|Tofu & tempeh|Tofu y tempeh|Tofu e tempeh
Proteinshake|Protein shake|Batido de proteína|Frullato proteico
Wie viele Mahlzeiten am Tag passen in deinen Alltag?|How many meals a day fit your routine?|¿Cuántas comidas al día encajan en tu rutina?|Quanti pasti al giorno si adattano alla tua routine?
5 oder mehr|5 or more|5 o más|5 o più
Soll auf das Budget geachtet werden?|Should we watch the budget?|¿Hay que cuidar el presupuesto?|Bisogna badare al budget?
Ja, möglichst günstig|Yes, as cheap as possible|Sí, lo más barato posible|Sì, il più economico possibile
Normal|Normal|Normal|Normale
Egal – Qualität zählt|Doesn't matter – quality counts|Da igual – cuenta la calidad|Non importa – conta la qualità
Wie viel Zeit hast du zum Kochen?|How much time do you have to cook?|¿Cuánto tiempo tienes para cocinar?|Quanto tempo hai per cucinare?
Schnell & einfach (max. 15 Min.)|Quick & easy (max. 15 min)|Rápido y fácil (máx. 15 min)|Veloce e semplice (max 15 min)
Normal (ca. 30 Min.)|Normal (about 30 min)|Normal (unos 30 min)|Normale (circa 30 min)
Ich koche gerne|I like cooking|Me gusta cocinar|Mi piace cucinare
Vorkochen (Meal Prep)?|Cook ahead (meal prep)?|¿Cocinar con antelación (meal prep)?|Cucinare in anticipo (meal prep)?
Ja, gerne|Yes, happy to|Sí, encantado|Sì, volentieri
Manchmal|Sometimes|A veces|A volte
Lieber nicht|Rather not|Mejor no|Meglio di no
Sonstiges, z. B. Pilze|Other, e.g. mushrooms|Otro, p. ej. setas|Altro, es. funghi
z. B. Mittags esse ich in der Kantine|e.g. I eat lunch at the canteen|p. ej. Al mediodía como en el comedor|es. A pranzo mangio in mensa
Dein Coach stellt dir einen Plan zusammen, der zu dir passt.|Your coach puts together a plan that suits you.|Tu coach te prepara un plan a tu medida.|Il tuo coach ti prepara un piano su misura.
Ernährungsplan angefragt|Nutrition plan requested|Plan de nutrición solicitado|Piano alimentare richiesto
Plan-Anfragen|Plan requests|Solicitudes de plan|Richieste di piano
Wünsche für den Ernährungsplan|Wishes for the nutrition plan|Preferencias para el plan|Preferenze per il piano
Als erledigt markieren|Mark as done|Marcar como hecho|Segna come fatto
Das ist neu|What's new|Novedades|Novità
Medaillen sind jetzt Token wert|Medals are now worth tokens|Las medallas ahora valen tokens|Le medaglie ora valgono token
Bronze 1, Silber 2, Gold 3 Token – im Shop tauschst du sie gegen Dosen.|Bronze 1, silver 2, gold 3 tokens – trade them for cans in the shop.|Bronce 1, plata 2, oro 3 tokens – cámbialos por latas en la tienda.|Bronzo 1, argento 2, oro 3 token – scambiali con lattine nel negozio.
Noch kein Plan? Unter „Ernährung“ beantwortest du ein paar Fragen und dein Coach erstellt deinen Plan.|No plan yet? Answer a few questions under “Nutrition” and your coach builds your plan.|¿Sin plan? Responde unas preguntas en “Nutrición” y tu coach crea tu plan.|Nessun piano? Rispondi a qualche domanda in “Alimentazione” e il coach crea il tuo piano.
Übungen erklärt|Exercises explained|Ejercicios explicados|Esercizi spiegati
Tippe im Trainingsplan auf „i“ neben einer Übung: Fotos, Ausführung und Tipp.|Tap “i” next to an exercise in your plan: photos, how-to and a tip.|Toca la “i” junto a un ejercicio: fotos, ejecución y consejo.|Tocca la “i” accanto a un esercizio: foto, esecuzione e consiglio.
Seltene Dosen|Rare cans|Latas raras|Lattine rare
Dosen haben jetzt Seltenheiten – die seltensten stehen im Kühlschrank ganz oben.|Cans now have rarities – the rarest sit at the top of your fridge.|Las latas tienen rareza – las más raras van arriba en la nevera.|Le lattine hanno una rarità – le più rare stanno in cima al frigo.
Hall of Fame jetzt unter Konto, mit Kühlschrank und Shop.|Hall of Fame now under Account, with fridge and shop.|Salón de la fama ahora en Cuenta, con nevera y tienda.|Hall of Fame ora in Account, con frigo e negozio.
Trainingsplan|Training plan|Plan de entreno|Piano di allenamento
Neuer Tab „Training“: Split wählen, Übungen anpassen und Gewichte tracken.|New “Training” tab: pick a split, adjust exercises and track weights.|Nueva pestaña “Entreno”: elige split, ajusta ejercicios y registra pesos.|Nuova scheda “Allenamento”: scegli lo split, modifica esercizi e registra i carichi.
Medaillen in Bronze, Silber und Gold für deine Erfolge.|Bronze, silver and gold medals for your achievements.|Medallas de bronce, plata y oro por tus logros.|Medaglie di bronzo, argento e oro per i tuoi traguardi.
Token verfügbar|tokens available|tokens disponibles|token disponibili
Kaufen|Buy|Comprar|Compra
Jede Medaille ist Token wert – Bronze 1, Silber 2, Gold 3. Tausch sie gegen eine kalte Dose für deinen Kühlschrank.|Every medal is worth tokens – bronze 1, silver 2, gold 3. Trade them for a cold can for your fridge.|Cada medalla vale tokens – bronce 1, plata 2, oro 3. Cámbialos por una lata fría.|Ogni medaglia vale token – bronzo 1, argento 2, oro 3. Scambiali con una lattina fresca.
Dein Kühlschrank – gefüllt mit dem, was du dir mit deinen Token gegönnt hast.|Your fridge – filled with what you treated yourself to with your tokens.|Tu nevera – llena de lo que te has dado con tus tokens.|Il tuo frigo – pieno di ciò che ti sei concesso con i token.
tauschst du Token gegen Dosen.|you trade tokens for cans.|cambias tokens por latas.|scambi token con lattine.
KI-Vorgaben für Ernährungspläne|AI rules for nutrition plans|Reglas de IA para planes de nutrición|Regole IA per i piani alimentari
Daran hält sich die KI bei jedem Entwurf – z. B. was zum Frühstück passt und was nicht. Eine Regel pro Zeile, in deinen eigenen Worten.|The AI follows these for every draft – e.g. what fits breakfast and what doesn't. One rule per line, in your own words.|La IA las sigue en cada borrador – p. ej. qué encaja en el desayuno. Una regla por línea.|L'IA le segue in ogni bozza – es. cosa va bene a colazione. Una regola per riga.
Vorgaben speichern|Save rules|Guardar reglas|Salva regole
Standard wiederherstellen|Restore default|Restaurar estándar|Ripristina predefinito
angepasst|customised|personalizado|personalizzato
Standard|Default|Estándar|Predefinito
Gilt nur für den nächsten Entwurf. Dauerhafte Regeln stellst du im|Applies to the next draft only. Set permanent rules in the|Solo para el próximo borrador. Las reglas fijas se configuran en|Vale solo per la prossima bozza. Le regole fisse si impostano in
KI-Vorgaben|AI rules|Reglas de IA|Regole IA
Im Admin-Tool legst du fest, was die KI in welche Mahlzeit packt – z. B. kein warmes Hauptgericht zum Frühstück. Beim Entwurf kannst du zusätzlich einen einmaligen Hinweis mitgeben.|In the admin tool you decide what the AI puts into which meal – e.g. no hot main course at breakfast. You can also add a one-off note per draft.|En el panel de administración decides qué pone la IA en cada comida – p. ej. nada de plato caliente en el desayuno. También puedes añadir una nota puntual por borrador.|Nello strumento admin decidi cosa mette l'IA in ogni pasto – es. niente piatto caldo a colazione. Puoi anche aggiungere una nota per singola bozza.
Mehr Sicherheit|More security|Más seguridad|Più sicurezza
Besserer Schutz gegen Passwort-Raten beim Login. Automatische KI-Entwürfe und Push-Nachrichten bei Plan-Anfragen sind begrenzt, damit niemand dein KI-Guthaben aufbrauchen kann.|Better protection against password guessing at login. Automatic AI drafts and push messages for plan requests are limited so nobody can use up your AI credit.|Mejor protección contra adivinar contraseñas al iniciar sesión. Los borradores automáticos de IA y los avisos por solicitudes de plan están limitados para que nadie agote tu saldo de IA.|Migliore protezione contro i tentativi di indovinare la password. Bozze IA automatiche e notifiche per richieste di piano sono limitate, così nessuno può esaurire il tuo credito IA.
Dein eigener Kühlschrank|Your own fridge|Tu propia nevera|Il tuo frigo personale
Auf der Tür deines Kühlschranks steht jetzt dein Name – in Pixel-Schrift.|Your fridge door now shows your name – in pixel letters.|La puerta de tu nevera ahora lleva tu nombre – en letras pixeladas.|Sulla porta del tuo frigo ora c'è il tuo nome – in lettere pixel.
Kühlschrank mit Namen|Fridge with name|Nevera con nombre|Frigo con nome
Mythisch|Mythic|Mítica|Mitica
Neu im Shop|New in the shop|Nuevo en la tienda|Novità nel negozio
Jede Medaille ist Token wert – Bronze 1, Silber 2, Gold 3. Tausch sie gegen etwas für deinen Kühlschrank.|Every medal is worth tokens – bronze 1, silver 2, gold 3. Trade them for something for your fridge.|Cada medalla vale tokens – bronce 1, plata 2, oro 3. Cámbialos por algo para tu nevera.|Ogni medaglia vale token – bronzo 1, argento 2, oro 3. Scambiali con qualcosa per il tuo frigo.
Ab in deinen Kühlschrank|Into your fridge|A tu nevera|Nel tuo frigo
Tippen zum Schließen|Tap to close|Toca para cerrar|Tocca per chiudere
Große Kaufanimation|Big purchase animation|Gran animación de compra|Grande animazione d'acquisto
Jeder Kauf im Shop wird gefeiert – je seltener das Getränk, desto spektakulärer.|Every purchase in the shop is celebrated – the rarer the drink, the more spectacular.|Cada compra en la tienda se celebra – cuanto más raro, más espectacular.|Ogni acquisto nel negozio viene festeggiato – più è raro, più è spettacolare.
Faire Token|Fair tokens|Tokens justos|Token equi
Fällt eine Medaille durch eine Korrektur weg, verschwindet auch das, was du mit ihren Token gekauft hast.|If a correction removes a medal, whatever you bought with its tokens goes too.|Si una corrección elimina una medalla, también desaparece lo que compraste con sus tokens.|Se una correzione toglie una medaglia, sparisce anche ciò che hai comprato con i suoi token.
Test-Kühlschrank|Test fridge|Nevera de prueba|Frigo di prova
Nur für dich als Coach|Only for you as a coach|Solo para ti como coach|Solo per te come coach
Alles gratis – zum Ausprobieren von Kühlschrank, Seltenheiten und Kaufanimationen. Deine Klienten sehen davon nichts.|Everything free – to try out the fridge, rarities and purchase animations. Your clients see none of this.|Todo gratis – para probar la nevera, las rarezas y las animaciones de compra. Tus clientes no ven nada de esto.|Tutto gratis – per provare frigo, rarità e animazioni d'acquisto. I tuoi clienti non vedono nulla.
Testmodus – alles gratis|Test mode – everything free|Modo de prueba – todo gratis|Modalità prova – tutto gratis
Kühlschrank leeren|Empty fridge|Vaciar nevera|Svuota frigo
Gratis holen|Get for free|Coger gratis|Prendi gratis
Gratis|Free|Gratis|Gratis
Dein Test-Kühlschrank|Your test fridge|Tu nevera de prueba|Il tuo frigo di prova
Unter Konto → Test-Kühlschrank: Kühlschrank und Shop nur für dich, alles gratis. Probier Seltenheiten und Kaufanimationen aus und leere ihn jederzeit wieder.|Under Account → Test fridge: fridge and shop just for you, everything free. Try rarities and purchase animations and empty it any time.|En Cuenta → Nevera de prueba: nevera y tienda solo para ti, todo gratis. Prueba rarezas y animaciones y vacíala cuando quieras.|In Account → Frigo di prova: frigo e negozio solo per te, tutto gratis. Prova rarità e animazioni e svuotalo quando vuoi.
Sold out|Sold out|Agotado|Esaurito
Jedes Getränk gibt es einmal: Nach dem Kauf ist es im Shop ausverkauft.|Every drink exists once: after buying it, it is sold out in the shop.|Cada bebida existe una vez: tras comprarla, se agota en la tienda.|Ogni bevanda esiste una volta: dopo l'acquisto è esaurita nel negozio.
Sanftere Übergänge|Smoother transitions|Transiciones más suaves|Transizioni più fluide
Seiten, Fenster und Fortschrittsanzeigen gleiten jetzt ruhig ins Bild.|Pages, windows and progress indicators now glide in calmly.|Páginas, ventanas e indicadores de progreso aparecen ahora con suavidad.|Pagine, finestre e indicatori di avanzamento ora entrano con calma.
Sold out im Shop|Sold out in the shop|Agotado en la tienda|Esaurito nel negozio
Jedes Getränk kann ein Klient nur einmal kaufen – im Test-Kühlschrank kannst du es durch Leeren zurückholen.|Clients can buy each drink only once – in your test fridge, emptying it brings drinks back.|Cada cliente puede comprar cada bebida una sola vez – en tu nevera de prueba, al vaciarla vuelven.|Ogni cliente può comprare ogni bevanda una sola volta – nel frigo di prova svuotandolo tornano disponibili.
Tagebuch|Diary|Diario|Diario
Plan|Plan|Plan|Piano
Was du isst|What you eat|Lo que comes|Cosa mangi
Ernährungstagebuch|Food diary|Diario de comidas|Diario alimentare
Frühstück|Breakfast|Desayuno|Colazione
Mittagessen|Lunch|Almuerzo|Pranzo
Abendessen|Dinner|Cena|Cena
Snacks|Snacks|Snacks|Spuntini
+ Lebensmittel|+ Food|+ Alimento|+ Alimento
Scannen|Scan|Escanear|Scansiona
Gestern|Yesterday|Ayer|Ieri
Vorheriger Tag|Previous day|Día anterior|Giorno precedente
Nächster Tag|Next day|Día siguiente|Giorno successivo
Noch nichts eingetragen.|Nothing logged yet.|Aún no hay nada.|Ancora niente.
Nichts eingetragen.|Nothing logged.|Nada registrado.|Niente registrato.
Noch kein Kalorienziel|No calorie target yet|Aún sin objetivo de calorías|Ancora nessun obiettivo calorico
Eiweiß|Protein|Proteína|Proteine
Kohlenhydrate|Carbs|Carbohidratos|Carboidrati
Kohlenh.|Carbs|Carbohidr.|Carboidr.
Fett|Fat|Grasa|Grassi
Makroziele pro Tag|Daily macro targets|Objetivos de macros diarios|Obiettivi macro giornalieri
Makroziele speichern|Save macro targets|Guardar objetivos de macros|Salva obiettivi macro
Makroziele gespeichert|Macro targets saved|Objetivos de macros guardados|Obiettivi macro salvati
E · K · F (g)|P · C · F (g)|P · C · G (g)|P · C · G (g)
Lebensmittel suchen…|Search foods…|Buscar alimentos…|Cerca alimenti…
Zuletzt gegessen|Recently eaten|Comido recientemente|Mangiato di recente
Nicht dabei? Selbst eintragen|Not listed? Enter it yourself|¿No está? Introdúcelo tú|Non c'è? Inseriscilo tu
Selbst eintragen|Enter manually|Introducir a mano|Inserisci a mano
Menge|Amount|Cantidad|Quantità
Mahlzeit|Meal|Comida|Pasto
Marke|Brand|Marca|Marca
Weiter|Continue|Continuar|Continua
Eingetragen|Logged|Registrado|Registrato
Barcode scannen|Scan barcode|Escanear código de barras|Scansiona codice a barre
Scanner schließen|Close scanner|Cerrar escáner|Chiudi scanner
Kamera wird gestartet…|Starting camera…|Iniciando cámara…|Avvio fotocamera…
Barcode in den Rahmen halten|Hold the barcode inside the frame|Coloca el código dentro del marco|Tieni il codice nel riquadro
oder Nummer unter dem Barcode eintippen|or type the number below the barcode|o escribe el número bajo el código|o digita il numero sotto il codice
Barcode-Nummer|Barcode number|Número del código|Numero del codice
Ein Barcode hat 8 bis 14 Ziffern.|A barcode has 8 to 14 digits.|Un código tiene de 8 a 14 dígitos.|Un codice ha da 8 a 14 cifre.
Keine Kamera verfügbar – tipp die Nummer unter dem Barcode ein.|No camera available – type the number below the barcode.|No hay cámara – escribe el número bajo el código.|Nessuna fotocamera – digita il numero sotto il codice.
Kein Kamerazugriff. Erlaube die Kamera in den Browser-Einstellungen oder tipp die Nummer ein.|No camera access. Allow the camera in your browser settings or type the number.|Sin acceso a la cámara. Permítela en el navegador o escribe el número.|Nessun accesso alla fotocamera. Consentila nel browser o digita il numero.
Scanner konnte nicht geladen werden – tipp die Nummer ein.|The scanner could not be loaded – type the number.|No se pudo cargar el escáner – escribe el número.|Impossibile caricare lo scanner – digita il numero.
Produkt nicht gefunden – trag die Werte von der Packung ein.|Product not found – enter the values from the package.|Producto no encontrado – introduce los valores del envase.|Prodotto non trovato – inserisci i valori della confezione.
Die Kalorien des Tages landen automatisch im Tracker. Produktdaten beim Scannen: Open Food Facts.|The day's calories go into the tracker automatically. Product data when scanning: Open Food Facts.|Las calorías del día pasan solas al tracker. Datos de productos al escanear: Open Food Facts.|Le calorie del giorno finiscono da sole nel tracker. Dati prodotto alla scansione: Open Food Facts.
Die Werte pro 100 g stehen auf der Packung (Nährwerttabelle).|The values per 100 g are on the package (nutrition table).|Los valores por 100 g están en el envase (tabla nutricional).|I valori per 100 g sono sulla confezione (tabella nutrizionale).
Nicht für alle Lebensmittel sind Makros hinterlegt.|Not all foods have macros.|No todos los alimentos tienen macros.|Non tutti gli alimenti hanno i macro.
Bitte eine Menge angeben.|Please enter an amount.|Introduce una cantidad.|Inserisci una quantità.
Tipp los, z. B. „Skyr“ – oder scann einen Barcode.|Start typing, e.g. "skyr" – or scan a barcode.|Empieza a escribir, p. ej. «skyr» – o escanea un código.|Inizia a scrivere, ad es. «skyr» – o scansiona un codice.
Nichts gefunden. Scann die Packung oder trag es selbst ein.|Nothing found. Scan the package or enter it yourself.|Nada encontrado. Escanea el envase o introdúcelo tú.|Niente trovato. Scansiona la confezione o inseriscilo tu.
Markenprodukte|Branded products|Productos de marca|Prodotti di marca
Lebensmittel|Foods|Alimentos|Alimenti
Lebensmittel oder Marke suchen…|Search foods or brands…|Buscar alimentos o marcas…|Cerca alimenti o marchi…
Lebensmittel oder Marke suchen|Search foods or brands|Buscar alimentos o marcas|Cerca alimenti o marchi
Tipp los, z. B. „Skyr“ oder „Barebells“ – oder scann einen Barcode.|Start typing, e.g. "skyr" or "Barebells" – or scan a barcode.|Empieza a escribir, p. ej. «skyr» o «Barebells» – o escanea un código.|Inizia a scrivere, ad es. «skyr» o «Barebells» – o scansiona un codice.
Die Produktdatenbank ist gerade nicht erreichbar – trag die Werte von der Packung ein.|The product database can't be reached right now – enter the values from the package.|La base de datos de productos no está disponible – introduce los valores del envase.|Il database prodotti non è raggiungibile – inserisci i valori della confezione.
Fitness & Sporternährung|Fitness & sports nutrition|Fitness y nutrición deportiva|Fitness e nutrizione sportiva
Benutzername oder E-Mail|Username or email|Usuario o correo|Nome utente o e-mail
Passwort vergessen?|Forgot password?|¿Olvidaste la contraseña?|Password dimenticata?
E-Mail oder Benutzername|Email or username|Correo o usuario|E-mail o nome utente
Link senden|Send link|Enviar enlace|Invia link
Schau in dein Postfach|Check your inbox|Revisa tu bandeja de entrada|Controlla la tua casella
Neues Passwort festlegen|Set a new password|Establecer nueva contraseña|Imposta una nuova password
Wiederholen|Repeat|Repetir|Ripeti
Passwort speichern|Save password|Guardar contraseña|Salva password
Zur Anmeldung|Back to login|Ir al inicio de sesión|Vai all'accesso
Zur App|Go to the app|Ir a la app|Vai all'app
E-Mail-Adresse bestätigt|Email address confirmed|Correo confirmado|Indirizzo e-mail confermato
Das hat nicht geklappt|That didn't work|No ha funcionado|Non ha funzionato
E-Mail-Adresse|Email address|Correo electrónico|Indirizzo e-mail
bestätigt|confirmed|confirmado|confermato
nicht bestätigt|not confirmed|no confirmado|non confermato
Noch keine hinterlegt.|None added yet.|Aún no hay ninguno.|Ancora nessuno.
E-Mail hinzufügen|Add email|Añadir correo|Aggiungi e-mail
Ändern|Change|Cambiar|Modifica
Bestätigung erneut senden|Resend confirmation|Reenviar confirmación|Invia di nuovo la conferma
E-Mail-Adresse ändern|Change email address|Cambiar correo|Modifica indirizzo e-mail
E-Mail-Adresse hinzufügen|Add email address|Añadir correo|Aggiungi indirizzo e-mail
Dein Passwort|Your password|Tu contraseña|La tua password
E-Mail-Adresse entfernt|Email address removed|Correo eliminado|Indirizzo e-mail rimosso
E-Mail ändern|Change email|Cambiar correo|Modifica e-mail
E-Mail hinterlegen|Add email|Añadir correo|Aggiungi e-mail
Head2Head|Head2Head|Head2Head|Head2Head
Head2Head einschalten|Turn on Head2Head|Activar Head2Head|Attiva Head2Head
Head2Head ausschalten|Turn off Head2Head|Desactivar Head2Head|Disattiva Head2Head
Head2Head ausgeschaltet|Head2Head turned off|Head2Head desactivado|Head2Head disattivato
Herausfordern|Challenge|Desafiar|Sfida
⚔️ Herausfordern|⚔️ Challenge|⚔️ Desafiar|⚔️ Sfida
Herausforderung senden|Send challenge|Enviar desafío|Invia sfida
Herausforderung gesendet|Challenge sent|Desafío enviado|Sfida inviata
Gegner|Opponent|Rival|Avversario
Disziplin|Discipline|Disciplina|Disciplina
Dauer|Duration|Duración|Durata
1 Woche|1 week|1 semana|1 settimana
2 Wochen|2 weeks|2 semanas|2 settimane
4 Wochen|4 weeks|4 semanas|4 settimane
Für dich|For you|Para ti|Per te
Laufend|Running|En curso|In corso
Beendet|Finished|Terminados|Concluse
Wer macht mit|Who's playing|Quién participa|Chi partecipa
Annehmen|Accept|Aceptar|Accetta
Ablehnen|Decline|Rechazar|Rifiuta
Angenommen|Accepted|Aceptado|Accettata
Abgelehnt|Declined|Rechazado|Rifiutata
Zurückgezogen|Withdrawn|Retirado|Ritirata
Verlauf ansehen|View progress|Ver evolución|Vedi andamento
← Alle Duelle|← All duels|← Todos los duelos|← Tutti i duelli
Alle Duelle →|All duels →|Todos los duelos →|Tutti i duelli →
Du|You|Tú|Tu
Du führst|You're ahead|Vas ganando|Sei in vantaggio
Gleichstand|Tied|Empate|Parità
🏆 Gewonnen|🏆 Won|🏆 Ganado|🏆 Vinto
Verloren|Lost|Perdido|Perso
Unentschieden|Draw|Empate|Pareggio
Siege|wins|victorias|vittorie
Niederlagen|losses|derrotas|sconfitte
Offen|Open|Abierto|Aperta
Trainingstage|Training days|Días de entrenamiento|Giorni di allenamento
Bewegtes Gewicht|Weight moved|Peso movido|Peso sollevato
Dranbleiben|Consistency|Constancia|Costanza
Gewicht verlieren|Lose weight|Perder peso|Perdere peso
Schlafziel|Sleep goal|Objetivo de sueño|Obiettivo sonno
Kalorienziel|Calorie target|Objetivo de calorías|Obiettivo calorico
Wer geht mehr Schritte?|Who walks more steps?|¿Quién camina más pasos?|Chi fa più passi?
Wer trainiert an mehr Tagen?|Who trains on more days?|¿Quién entrena más días?|Chi si allena più giorni?
Gewicht × Wiederholungen aus dem Trainingsplan|Weight × reps from the training plan|Peso × repeticiones del plan|Peso × ripetizioni dal piano
Wer trägt an mehr Tagen etwas ein?|Who logs something on more days?|¿Quién registra más días?|Chi registra più giorni?
Prozent vom Startgewicht – Kilos sieht niemand|Percent of starting weight – nobody sees kilos|Porcentaje del peso inicial – nadie ve los kilos|Percentuale del peso iniziale – nessuno vede i chili
Nächte, in denen du dein Schlafziel erreichst|Nights you reach your sleep goal|Noches en que alcanzas tu objetivo de sueño|Notti in cui raggiungi l'obiettivo di sonno
Tage, an denen du im Kalorienziel bleibst|Days you stay within your calorie target|Días dentro de tu objetivo de calorías|Giorni entro l'obiettivo calorico
Kampfansage|Trash talk|Provocación|Provocazione
Startet, sobald die Herausforderung angenommen wird. Unbeantwortet verfällt sie nach 7 Tagen.|Starts as soon as the challenge is accepted. Unanswered, it expires after 7 days.|Empieza en cuanto se acepta. Sin respuesta caduca a los 7 días.|Inizia appena viene accettata. Senza risposta scade dopo 7 giorni.
Nicht beantwortet – abgelaufen|Not answered – expired|Sin respuesta – caducado|Senza risposta – scaduta
Sehen dein Coach und – weil Head2Head an ist – andere Head2Head-Spieler.|Seen by your coach and – since Head2Head is on – other Head2Head players.|Lo ven tu coach y – al tener Head2Head activo – otros jugadores.|Lo vedono il coach e – con Head2Head attivo – gli altri giocatori.
Code senden|Send code|Enviar código|Invia codice
Code eingeben|Enter code|Introducir código|Inserisci codice
Code aus der E-Mail|Code from the email|Código del correo|Codice dall'e-mail
Neues Passwort wiederholen|Repeat new password|Repetir nueva contraseña|Ripeti nuova password
Keinen Code bekommen? Neuen senden|No code? Send a new one|¿No llegó? Enviar otro|Nessun codice? Invia di nuovo
Neuer Code ist unterwegs.|A new code is on its way.|Un nuevo código está en camino.|Un nuovo codice è in arrivo.
Der Code hat 6 Ziffern.|The code has 6 digits.|El código tiene 6 dígitos.|Il codice ha 6 cifre.
Du bist angemeldet|You're logged in|Has iniciado sesión|Hai effettuato l'accesso
+1 Token|+1 token|+1 token|+1 token
Gib deine E-Mail-Adresse oder deinen Benutzernamen ein. Du bekommst einen 6-stelligen Code an deine bestätigte E-Mail-Adresse.|Enter your email or username. You'll get a 6-digit code at your confirmed email address.|Introduce tu correo o usuario. Recibirás un código de 6 dígitos en tu correo confirmado.|Inserisci e-mail o nome utente. Riceverai un codice di 6 cifre all'indirizzo confermato.
Vorbei – bis morgen könnt ihr den letzten Tag noch nachtragen, dann steht der Endstand fest.|Over – you can still log the last day until tomorrow, then the final score is set.|Terminado – podéis registrar el último día hasta mañana; luego el resultado es definitivo.|Finito – potete registrare l'ultimo giorno fino a domani, poi il risultato è definitivo.
E-Mail-Versand|Email sending|Envío de correo|Invio e-mail
Test-Mail senden|Send test email|Enviar correo de prueba|Invia e-mail di prova
Dienst|Service|Servicio|Servizio
Absender|Sender|Remitente|Mittente
Links auf|Links to|Enlaces a|Link a
prüfen|check|revisar|controllare
aktiv|active|activo|attivo
Wird gesendet…|Sending…|Enviando…|Invio…
Berichte per E-Mail|Reports by email|Informes por correo|Report via e-mail
Als PDF|As PDF|En PDF|Come PDF
Plan als PDF|Plan as PDF|Plan en PDF|Piano in PDF
PDF herunterladen|Download PDF|Descargar PDF|Scarica PDF
Plan gesendet|Plan sent|Plan enviado|Piano inviato
Wochen-Check-in und Ernährungsplan als PDF an deine bestätigte E-Mail-Adresse.|Weekly check-in and nutrition plan as PDF to your confirmed email address.|Check-in semanal y plan de nutrición en PDF a tu correo confirmado.|Check-in settimanale e piano alimentare in PDF al tuo indirizzo confermato.
Google Health|Google Health|Google Health|Google Health
Verbunden|Connected|Conectado|Collegato
Nicht verbunden|Not connected|No conectado|Non collegato
Zugriff entzogen|Access revoked|Acceso revocado|Accesso revocato
Mit Google Health verbinden|Connect Google Health|Conectar Google Health|Collega Google Health
Neu verbinden|Reconnect|Volver a conectar|Ricollega
Jetzt abgleichen|Sync now|Sincronizar ahora|Sincronizza ora
Gleiche ab…|Syncing…|Sincronizando…|Sincronizzazione…
Trennen|Disconnect|Desconectar|Scollega
Was wird übertragen?|What is shared?|¿Qué se transfiere?|Cosa viene condiviso?
Freigabe erweitern|Extend access|Ampliar acceso|Estendi l'accesso
(nicht freigegeben)|(not shared)|(no compartido)|(non condiviso)
Google Health verbunden|Google Health connected|Google Health conectado|Google Health collegato
Google Health getrennt|Google Health disconnected|Google Health desconectado|Google Health scollegato
Abgeglichen|Synced|Sincronizado|Sincronizzato
Teilweise verbunden|Partly connected|Conectado en parte|Collegato in parte
Schritte und Schlaf kommen jetzt automatisch|Steps and sleep now arrive automatically|Pasos y sueño llegan ahora automáticamente|Passi e sonno arrivano ora automaticamente
Nicht alle Daten sind freigegeben|Not all data is shared|No se comparten todos los datos|Non tutti i dati sono condivisi
Schritte und Schlaf kommen automatisch in deinen Tracker – von deinem Fitbit, deiner Pixel Watch oder aus Apps, die mit Google Health bzw. Health Connect verbunden sind.|Steps and sleep arrive in your tracker automatically – from your Fitbit, Pixel Watch or apps connected to Google Health or Health Connect.|Pasos y sueño llegan solos a tu tracker – desde tu Fitbit, Pixel Watch o apps conectadas a Google Health o Health Connect.|Passi e sonno arrivano da soli nel tracker – da Fitbit, Pixel Watch o app collegate a Google Health o Health Connect.
Ungewöhnlich|Uncommon|Poco común|Non comune
Kosmisch|Cosmic|Cósmico|Cosmico
Deine Vitrine|Your showcase|Tu vitrina|La tua vetrina
Vitrine|Showcase|Vitrina|Vetrina
Vitrine ändern|Edit showcase|Cambiar vitrina|Modifica vetrina
Medaillen auswählen|Choose medals|Elegir medallas|Scegli medaglie
☆ In die Vitrine|☆ Add to showcase|☆ A la vitrina|☆ In vetrina
★ In der Vitrine|★ In showcase|★ En la vitrina|★ In vetrina
Tipp unten eine erreichte Medaille an|Tap an earned medal below|Toca abajo una medalla conseguida|Tocca sotto una medaglia ottenuta
Leer|Empty|Vacío|Vuoto
Noch leer. Wähle in der Hall of Fame bis zu drei erreichte Medaillen – deine Head2Head-Gegner sehen sie.|Still empty. Pick up to three earned medals in the Hall of Fame – your Head2Head opponents see them.|Aún vacía. Elige hasta tres medallas en el Salón de la Fama – tus rivales de Head2Head las verán.|Ancora vuota. Scegli fino a tre medaglie nella Hall of Fame – i tuoi avversari Head2Head le vedranno.
Diese Medaillen zeigt der Klient in seinem Profil.|The client shows these medals on their profile.|El cliente muestra estas medallas en su perfil.|Il cliente mostra queste medaglie nel profilo.
Datensicherung|Backups|Copias de seguridad|Backup
Jetzt sichern|Back up now|Copiar ahora|Esegui backup
Sichere…|Backing up…|Copiando…|Backup in corso…
Neueste herunterladen|Download latest|Descargar la última|Scarica l'ultimo
Gesichert|Backed up|Copiado|Salvato
Letzte|Last|Última|Ultimo
Automatisch|Automatic|Automático|Automatico
Verschlüsselt|Encrypted|Cifrado|Cifrato
Neuer Klient|New client|Nuevo cliente|Nuovo cliente
Per Link einladen|Invite by link|Invitar por enlace|Invita con link
Zugang selbst anlegen|Create login yourself|Crear acceso tú mismo|Crea l'accesso tu
Einladen|Invite|Invitar|Invita
Anlegen|Create|Crear|Crea
Einladungslink|Invitation link|Enlace de invitación|Link di invito
Link kopieren|Copy link|Copiar enlace|Copia link
Link kopiert|Link copied|Enlace copiado|Link copiato
Teilen|Share|Compartir|Condividi
Fertig|Done|Listo|Fatto
Offene Einladungen|Open invitations|Invitaciones abiertas|Inviti aperti
Neuer Link|New link|Nuevo enlace|Nuovo link
Einladung zurückgezogen|Invitation withdrawn|Invitación retirada|Invito ritirato
Einladung nicht gültig|Invitation not valid|Invitación no válida|Invito non valido
Konto anlegen|Create account|Crear cuenta|Crea account
Leg dein eigenes Passwort fest|Set your own password|Elige tu propia contraseña|Imposta la tua password
Überspringen|Skip|Omitir|Salta
Los geht's|Let's go|Vamos|Andiamo
Mitteilungen erlauben|Allow notifications|Permitir notificaciones|Consenti notifiche
Alles bereit!|All set!|¡Todo listo!|Tutto pronto!
Ersten Eintrag machen|Make your first entry|Haz tu primer registro|Fai la prima registrazione
Deine E-Mail-Adresse|Your email address|Tu correo|Il tuo indirizzo e-mail
Erinnerungen & Nachrichten|Reminders & messages|Recordatorios y mensajes|Promemoria e messaggi
Schritte & Schlaf automatisch|Steps & sleep automatically|Pasos y sueño automáticos|Passi e sonno automatici
Als App auf den Home-Bildschirm|Add the app to your home screen|Añade la app a la pantalla de inicio|Aggiungi l'app alla schermata Home
Braucht Aufmerksamkeit|Needs attention|Necesita atención|Richiede attenzione
Dringend|Urgent|Urgente|Urgente
Bald|Soon|Pronto|Presto
Im Blick|Watch|Vigilar|Da tenere d'occhio
Alle im grünen Bereich.|All on track.|Todos en buen camino.|Tutti in linea.
Weniger anzeigen|Show less|Mostrar menos|Mostra meno
Konto & Daten|Account & data|Cuenta y datos|Account e dati
Meine Daten herunterladen|Download my data|Descargar mis datos|Scarica i miei dati
Konto löschen beantragen|Request account deletion|Solicitar eliminación de la cuenta|Richiedi l'eliminazione dell'account
Löschung beantragen|Request deletion|Solicitar eliminación|Richiedi eliminazione
Löschung beantragt|Deletion requested|Eliminación solicitada|Eliminazione richiesta
Antrag zurückziehen|Withdraw request|Retirar solicitud|Ritira richiesta
Antrag zurückgezogen|Request withdrawn|Solicitud retirada|Richiesta ritirata
Konto endgültig löschen|Delete account permanently|Eliminar cuenta definitivamente|Elimina account definitivamente
Konto gelöscht|Account deleted|Cuenta eliminada|Account eliminato
✓ Deine Eingaben werden auf diesem Gerät zwischengespeichert – auch wenn du die App kurz verlässt.|✓ Your input is kept on this device – even if you briefly leave the app.|✓ Tus datos se guardan en este dispositivo, aunque salgas un momento de la app.|✓ I tuoi dati restano salvati su questo dispositivo, anche se esci un attimo dall'app.
Angefangenes Training verwerfen? Deine Eingaben gehen verloren.|Discard the workout in progress? Your input will be lost.|¿Descartar el entrenamiento empezado? Se perderán tus datos.|Scartare l'allenamento iniziato? I dati inseriti andranno persi.
Deine Eingaben sind gesichert – tipp hier, um weiterzumachen.|Your input is safe – tap here to carry on.|Tus datos están a salvo: toca aquí para continuar.|I tuoi dati sono al sicuro: tocca qui per continuare.
Pausierte Klienten bekommen keine Erinnerungen und tauchen nicht in „Braucht Aufmerksamkeit“ und bei den Check-ins auf. Mit Enddatum sind sie an dem Tag automatisch zurück.|Paused clients get no reminders and don't show up in “Needs attention” or check-ins. With an end date they are back automatically on that day.|Los clientes en pausa no reciben recordatorios ni aparecen en «Necesita atención» ni en los check-ins. Con fecha de fin vuelven automáticamente ese día.|I clienti in pausa non ricevono promemoria e non compaiono in «Ha bisogno di attenzione» né nei check-in. Con una data di fine tornano automaticamente quel giorno.
Reaktivieren|Reactivate|Reactivar|Riattiva
Pausieren|Pause|Pausar|Metti in pausa
Klient ist wieder aktiv|Client is active again|El cliente vuelve a estar activo|Il cliente è di nuovo attivo
Archiv|Archive|Archivo|Archivio
1 Monat|1 month|1 mes|1 mese
Zurück am|Back on|Vuelve el|Torna il
Mit Datum ist der Klient an dem Tag automatisch wieder aktiv und du bekommst Bescheid.|With a date, the client is active again automatically on that day and you get notified.|Con fecha, el cliente vuelve a estar activo automáticamente ese día y se te avisa.|Con una data, il cliente torna attivo automaticamente quel giorno e ricevi un avviso.
Notiz für dich|Note for you|Nota para ti|Nota per te
Klient löschen|Delete client|Eliminar cliente|Elimina cliente
Nur eine Pause? Dann lieber pausieren – da bleibt alles erhalten. Brauchst du Unterlagen, lade vorher den CSV-Export herunter.|Just a break? Then pause instead – everything is kept. Need records? Download the CSV export first.|¿Solo una pausa? Mejor pausar: se conserva todo. Si necesitas registros, descarga antes la exportación CSV.|Solo una pausa? Meglio metterlo in pausa: si conserva tutto. Se ti servono i dati, scarica prima l'esportazione CSV.
Endgültig löschen|Delete permanently|Eliminar definitivamente|Elimina definitivamente
Der Name stimmt nicht überein|The name doesn't match|El nombre no coincide|Il nome non corrisponde
Alle Klienten sind gerade pausiert.|All clients are paused right now.|Todos los clientes están en pausa.|Tutti i clienti sono in pausa.
Erinnerungen sind solange aus. Du kannst weiter eintragen und deinem Coach schreiben.|Reminders are off until then. You can keep logging and messaging your coach.|Los recordatorios están desactivados mientras tanto. Puedes seguir registrando y escribir a tu coach.|I promemoria sono disattivati fino ad allora. Puoi continuare a registrare e scrivere al tuo coach.
Coaching pausiert|Coaching paused|Coaching en pausa|Coaching in pausa
Mit Telegram verbinden|Connect Telegram|Conectar Telegram|Collega Telegram
verbunden|connected|conectado|collegato
nicht verbunden|not connected|no conectado|non collegato
Assistent|Assistant|Asistente|Assistente
Testnachricht gesendet|Test message sent|Mensaje de prueba enviado|Messaggio di prova inviato
Telegram verbunden|Telegram connected|Telegram conectado|Telegram collegato
Tippe in Telegram auf „Starten“ – diese Seite merkt es von selbst.|Tap “Start” in Telegram – this page notices by itself.|Toca «Iniciar» en Telegram: esta página lo detecta sola.|Tocca «Avvia» in Telegram: questa pagina se ne accorge da sola.
Telegram trennen? Du bekommst dort keine Benachrichtigungen mehr.|Disconnect Telegram? You will no longer get notifications there.|¿Desconectar Telegram? Ya no recibirás notificaciones allí.|Scollegare Telegram? Non riceverai più notifiche lì.
aktiv (Claude Haiku) – Klientennamen gehen nicht an die KI|active (Claude Haiku) – client names are never sent to the AI|activo (Claude Haiku): los nombres de los clientes no se envían a la IA|attivo (Claude Haiku): i nomi dei clienti non vengono inviati all'IA
aus – ANTHROPIC_API_KEY fehlt|off – ANTHROPIC_API_KEY missing|desactivado: falta ANTHROPIC_API_KEY|disattivato: manca ANTHROPIC_API_KEY
Training geschafft! 💪|Workout done! 💪|¡Entrenamiento completado! 💪|Allenamento completato! 💪
Stark gemacht! 💪|Strong work! 💪|¡Muy bien hecho! 💪|Ottimo lavoro! 💪
Erledigt – stark! 🔥|Done – strong! 🔥|¡Hecho, genial! 🔥|Fatto, grande! 🔥
Neue Bestleistung! 🏆|New personal best! 🏆|¡Nuevo récord personal! 🏆|Nuovo record personale! 🏆
Minuten|minutes|minutos|minuti
Minute|minute|minuto|minuto
kg bewegt|kg moved|kg movidos|kg sollevati
Wiederholungen|reps|repeticiones|ripetizioni
Bestleistung|Personal best|Récord personal|Record personale
TRAINING|WORKOUT|ENTRENAMIENTO|ALLENAMENTO
Halte den Moment fest – Formcheck, Pump oder Gym-Selfie. Das Bild mit deinen Zahlen entsteht nur auf deinem Gerät.|Capture the moment – form check, pump or gym selfie. The picture with your numbers is made only on your device.|Captura el momento: revisión de técnica, pump o selfie en el gym. La imagen con tus datos se crea solo en tu dispositivo.|Cattura il momento: controllo della tecnica, pump o selfie in palestra. L'immagine con i tuoi dati viene creata solo sul tuo dispositivo.
📸 Foto aufnehmen|📸 Take photo|📸 Hacer foto|📸 Scatta foto
🖼 Aus Galerie|🖼 From gallery|🖼 De la galería|🖼 Dalla galleria
Ohne Foto teilen|Share without photo|Compartir sin foto|Condividi senza foto
Alle Zahlen|All numbers|Todos los datos|Tutti i dati
Dezent|Subtle|Discreto|Discreto
← Zurück|← Back|← Atrás|← Indietro
Bild gespeichert – teile es aus deinen Fotos.|Picture saved – share it from your photos.|Imagen guardada: compártela desde tus fotos.|Immagine salvata: condividila dalle tue foto.
Dieses Bild konnte nicht geöffnet werden|This picture could not be opened|No se pudo abrir esta imagen|Impossibile aprire questa immagine
Genauso viel wie beim letzten Mal – konstant stark.|Exactly as much as last time – consistently strong.|Igual que la última vez: constancia pura.|Esattamente come l'ultima volta: costanza pura.
📈 Deutlich mehr Gewicht bewegt als beim letzten Mal|📈 Much more weight moved than last time|📈 Mucho más peso movido que la última vez|📈 Molto più peso sollevato dell'ultima volta
ein Golden Retriever|a golden retriever|un golden retriever|un golden retriever
Golden Retriever|golden retrievers|golden retrievers|golden retriever
ein Motorroller|a scooter|una moto|uno scooter
Motorroller|scooters|motos|scooter
ein Braunbär|a brown bear|un oso pardo|un orso bruno
Braunbären|brown bears|osos pardos|orsi bruni
ein Konzertflügel|a grand piano|un piano de cola|un pianoforte a coda
Konzertflügel|grand pianos|pianos de cola|pianoforti a coda
eine Kuh|a cow|una vaca|una mucca
Kühe|cows|vacas|mucche
ein Kleinwagen|a small car|un coche pequeño|un'utilitaria
Kleinwagen|small cars|coches pequeños|utilitarie
ein Nashorn|a rhino|un rinoceronte|un rinoceronte
Nashörner|rhinos|rinocerontes|rinoceronti
ein Elefant|an elephant|un elefante|un elefante
Elefanten|elephants|elefantes|elefanti
ein T-Rex|a T. rex|un T-Rex|un T-Rex
T-Rex|T. rexes|T-Rex|T-Rex
ein Linienbus|a city bus|un autobús|un autobus
Linienbusse|city buses|autobuses|autobus
ein Pottwal|a sperm whale|un cachalote|un capodoglio
Pottwale|sperm whales|cachalotes|capodogli
Pause starten|Start rest|Iniciar descanso|Avvia pausa
Pause vorbei – nächster Satz!|Rest over – next set!|¡Descanso terminado, siguiente serie!|Pausa finita – prossima serie!
nach jedem Satz automatisch|automatically after every set|automático tras cada serie|automatico dopo ogni serie
Pause|Rest|Descanso|Pausa
Monatsrückblick|Monthly recap|Resumen mensual|Riepilogo mensile
Dein Monat bisher|Your month so far|Tu mes hasta ahora|Il tuo mese finora
Dein Monatsrückblick|Your monthly recap|Tu resumen mensual|Il tuo riepilogo mensile
Tippe rechts für weiter, links für zurück.|Tap right to continue, left to go back.|Toca a la derecha para seguir, a la izquierda para volver.|Tocca a destra per continuare, a sinistra per tornare.
Du hast|You worked out|Has entrenado|Ti sei allenato
trainiert|this month|este mes|questo mese
Insgesamt bewegt|Moved in total|Movido en total|Sollevato in totale
Deine Lieblingsübung|Your favourite exercise|Tu ejercicio favorito|Il tuo esercizio preferito
neue Bestleistung|new personal best|nuevo récord personal|nuovo record personale
neue Bestleistungen|new personal bests|nuevos récords personales|nuovi record personali
Deine Schritte|Your steps|Tus pasos|I tuoi passi
im Schnitt pro Nacht 😴|per night on average 😴|de media por noche 😴|in media a notte 😴
Tage aktiv|days active|días activos|giorni attivi
Trainings|Workouts|Entrenamientos|Allenamenti
Bestleistungen|Personal bests|Récords|Record
Ø Schritte|Avg. steps|Pasos medios|Passi medi
Ø Schlaf (h)|Avg. sleep (h)|Sueño medio (h)|Sonno medio (h)
aktive Tage|active days|días activos|giorni attivi
Andere Monate|Other months|Otros meses|Altri mesi
Noch keine Daten für einen Rückblick.|No data for a recap yet.|Aún no hay datos para un resumen.|Ancora nessun dato per un riepilogo.
Trainings, Bestleistungen, Schritte – und welcher Typ du warst.|Workouts, personal bests, steps – and what type you were.|Entrenamientos, récords, pasos… y qué tipo fuiste.|Allenamenti, record, passi – e che tipo sei stato.
MEIN MONAT|MY MONTH|MI MES|IL MIO MESE
MEIN MONAT BISHER|MY MONTH SO FAR|MI MES HASTA AHORA|IL MIO MESE FINORA
MEIN TYP|MY TYPE|MI TIPO|IL MIO TIPO
Lieblingsübung|Favourite exercise|Ejercicio favorito|Esercizio preferito
Januar|January|Enero|Gennaio
Februar|February|Febrero|Febbraio
März|March|Marzo|Marzo
April|April|Abril|Aprile
Mai|May|Mayo|Maggio
Juni|June|Junio|Giugno
Juli|July|Julio|Luglio
August|August|Agosto|Agosto
September|September|Septiembre|Settembre
Oktober|October|Octubre|Ottobre
November|November|Noviembre|Novembre
Dezember|December|Diciembre|Dicembre
Montag|Monday|Lunes|Lunedì
Dienstag|Tuesday|Martes|Martedì
Mittwoch|Wednesday|Miércoles|Mercoledì
Donnerstag|Thursday|Jueves|Giovedì
Freitag|Friday|Viernes|Venerdì
Samstag|Saturday|Sábado|Sabato
Sonntag|Sunday|Domingo|Domenica
Der Rekordjäger|The Record Hunter|El cazarrécords|Il cacciatore di record
Die Maschine|The Machine|La máquina|La macchina
Der Frühaufsteher|The Early Bird|El madrugador|Il mattiniero
Die Nachteule|The Night Owl|El búho nocturno|Il nottambulo
Der Dauerläufer|The Walker|El caminante|Il camminatore
Die Konstante|The Constant|El constante|Il costante
Der Regenerationsprofi|The Recovery Pro|El experto en recuperación|Il re del recupero
Der Schwerlastkran|The Heavy Lifter|La grúa|La gru
Der Durchstarter|The Starter|El que arranca|Lo starter
Dashboard|Dashboard|Inicio|Dashboard
Strategie|Strategy|Estrategia|Strategia
Mehr|More|Más|Altro
Kalorien heute|Calories today|Calorías hoy|Calorie oggi
kcal frei|kcal left|kcal libres|kcal libere
kcal drüber|kcal over|kcal de más|kcal in più
＋ Essen eintragen|＋ Log food|＋ Registrar comida|＋ Registra cibo
Essen eintragen|Log food|Registrar comida|Registra cibo
Ziele|Goals|Objetivos|Obiettivi
Dein Plan|Your plan|Tu plan|Il tuo piano
Alles Weitere|Everything else|Todo lo demás|Tutto il resto
Chat mit deinem Coach|Chat with your coach|Chat con tu coach|Chat con il tuo coach
Was du heute gegessen hast|What you ate today|Lo que has comido hoy|Cosa hai mangiato oggi
Deine Gewichte im Verlauf|Your weights over time|Tus pesos a lo largo del tiempo|I tuoi pesi nel tempo
Dein Monat als Story|Your month as a story|Tu mes como historia|Il tuo mese come storia
Medaillen und Kühlschrank|Medals and fridge|Medallas y nevera|Medaglie e frigo
Fordere andere heraus|Challenge others|Desafía a otros|Sfida gli altri
Konto & Profil|Account & profile|Cuenta y perfil|Account e profilo
Name, Bild, E-Mail, Passwort|Name, picture, e-mail, password|Nombre, foto, correo, contraseña|Nome, foto, e-mail, password
Mitteilungen, Google Health, Darstellung, Daten|Notifications, Google Health, appearance, data|Notificaciones, Google Health, apariencia, datos|Notifiche, Google Health, aspetto, dati
Noch keine Ziele.|No goals yet.|Aún no hay objetivos.|Ancora nessun obiettivo.
Dein Coach legt sie beim nächsten Check-in mit dir fest.|Your coach sets them with you at the next check-in.|Tu coach los fijará contigo en el próximo check-in.|Il tuo coach li definirà con te al prossimo check-in.
pro Tag|per day|al día|al giorno
pro Nacht|per night|por noche|a notte
pro Woche|per week|por semana|a settimana
Essen eintragen – suchen oder scannen|Log food – search or scan|Registrar comida: buscar o escanear|Registra cibo – cerca o scansiona
✓ Gelesen|✓ Read|✓ Leído|✓ Letto
✓ Verstanden|✓ Got it|✓ Entendido|✓ Capito
Coach schreiben|Message coach|Escribir al coach|Scrivi al coach
⏭ Diese Woche kein Check-in|⏭ No check-in this week|⏭ Sin check-in esta semana|⏭ Nessun check-in questa settimana
Kühlschrank-Ton|Fridge sound|Sonido de la nevera|Suono del frigo
Nur an Klienten, die heute noch nichts eingetragen haben|Only to clients who haven't logged anything today|Solo a clientes que hoy aún no han registrado nada|Solo ai clienti che oggi non hanno ancora registrato nulla
Ideal für Erinnerungen: Wer schon Gewicht, Training, Essen o. Ä. eingetragen hat, bekommt sie nicht. Werte, die Google Health automatisch überträgt, zählen nicht als Eintrag.|Ideal for reminders: anyone who already logged weight, training, food etc. won't get it. Values synced by Google Health don't count as an entry.|Ideal para recordatorios: quien ya registró peso, entrenamiento, comida, etc. no lo recibe. Los valores que sincroniza Google Health no cuentan.|Ideale per i promemoria: chi ha già registrato peso, allenamento, cibo ecc. non lo riceve. I valori sincronizzati da Google Health non contano.
nur wer noch nicht eingetragen hat|only who hasn't logged yet|solo quien aún no registró|solo chi non ha ancora registrato
Geht wieder an alle|Goes to everyone again|Vuelve a ir a todos|Va di nuovo a tutti
Geht jetzt nur an Klienten, die noch nichts eingetragen haben|Now only goes to clients who haven't logged anything|Ahora solo va a clientes que aún no registraron nada|Ora va solo ai clienti che non hanno ancora registrato nulla
✗ nicht eingehalten|✗ not on plan|✗ no cumplidas|✗ non rispettate
Du möchtest dein Konto und alle Daten löschen lassen? Dein Coach bekommt Bescheid und löscht es.|Want your account and all data deleted? Your coach is notified and deletes it.|¿Quieres que se elimine tu cuenta y todos tus datos? Tu coach recibe un aviso y la elimina.|Vuoi che il tuo account e tutti i dati vengano eliminati? Il tuo coach viene avvisato e lo elimina.
Wochen-Check-in und Ernährungsplan als PDF an deine bestätigte E-Mail-Adresse. Hinterlege dafür unter Konto deine E-Mail-Adresse.|Weekly check-in and nutrition plan as PDF to your confirmed e-mail address. Add your e-mail address under Account.|Check-in semanal y plan de nutrición en PDF a tu correo confirmado. Añade tu correo en Cuenta.|Check-in settimanale e piano alimentare in PDF al tuo indirizzo e-mail confermato. Aggiungi la tua e-mail in Account.
Die Ziele legt dein Coach mit dir fest.|Your coach sets the goals with you.|Tu coach fija los objetivos contigo.|Il tuo coach definisce gli obiettivi con te.
Ohne Wunsch weiter|Continue without a wish|Seguir sin deseo|Continua senza desiderio
Absenden|Send|Enviar|Invia
Wunsch oder Idee senden|Send a wish or idea|Enviar deseo o idea|Invia un desiderio o un'idea
Was fehlt dir, was wäre cool?|What's missing, what would be cool?|¿Qué te falta, qué molaría?|Cosa ti manca, cosa sarebbe bello?
Geht direkt an deinen Coach. Jede Idee wird gelesen.|Goes straight to your coach. Every idea is read.|Va directo a tu coach. Se lee cada idea.|Va direttamente al tuo coach. Ogni idea viene letta.
Ihr nutzt StayOnTrack richtig fleißig – das freut uns riesig. Jeder Eintrag, jedes Training und jede Nachricht hilft, dass das Coaching für dich wirklich funktioniert.|You use StayOnTrack really diligently – we love that. Every entry, workout and message helps make the coaching really work for you.|Usáis StayOnTrack con muchas ganas, ¡nos encanta! Cada registro, entrenamiento y mensaje ayuda a que el coaching funcione de verdad para ti.|Usate StayOnTrack con grande impegno – ci fa davvero piacere. Ogni registrazione, allenamento e messaggio aiuta il coaching a funzionare davvero per te.
Dieses Passwort ist zu leicht zu erraten – bitte ein anderes wählen|This password is too easy to guess – please choose another one|Esta contraseña es demasiado fácil de adivinar; elige otra|Questa password è troppo facile da indovinare – scegline un'altra
Wünsche & Ideen|Wishes & ideas|Deseos e ideas|Desideri e idee
alles erledigt|all done|todo hecho|tutto fatto
Antworten →|Reply →|Responder →|Rispondi →
🔐 Zwei-Faktor-Anmeldung|🔐 Two-factor sign-in|🔐 Verificación en dos pasos|🔐 Accesso a due fattori
Zwei-Faktor-Anmeldung einrichten|Set up two-factor sign-in|Configurar verificación en dos pasos|Configura l'accesso a due fattori
Einrichten|Set up|Configurar|Configura
Ausschalten|Switch off|Desactivar|Disattiva
Aktivieren|Activate|Activar|Attiva
Bestätigen|Confirm|Confirmar|Conferma
Neue Wiederherstellungscodes|New recovery codes|Nuevos códigos de recuperación|Nuovi codici di recupero
🔐 Bestätigungscode|🔐 Verification code|🔐 Código de verificación|🔐 Codice di verifica
Öffne deine Authenticator-App (z. B. Authy) und gib den 6-stelligen Code für StayOnTrack ein.|Open your authenticator app (e.g. Authy) and enter the 6-digit code for StayOnTrack.|Abre tu app de autenticación (p. ej. Authy) e introduce el código de 6 dígitos de StayOnTrack.|Apri la tua app di autenticazione (es. Authy) e inserisci il codice a 6 cifre di StayOnTrack.
Kein Zugriff auf die App? Wiederherstellungscode nutzen|No access to the app? Use a recovery code|¿Sin acceso a la app? Usa un código de recuperación|Nessun accesso all'app? Usa un codice di recupero
← Zurück zur Anmeldung|← Back to sign-in|← Volver al inicio de sesión|← Torna all'accesso
Wiederherstellungscode|Recovery code|Código de recuperación|Codice di recupero
Ich habe die Codes sicher gespeichert|I have stored the codes safely|He guardado los códigos de forma segura|Ho salvato i codici in modo sicuro
Kopieren|Copy|Copiar|Copia
Als Datei speichern|Save as file|Guardar como archivo|Salva come file
Mit Authy verbinden|Connect with Authy|Conectar con Authy|Collega con Authy
Code aus der App|Code from the app|Código de la app|Codice dall'app
Schütze dein Coach-Konto mit Zwei-Faktor-Anmeldung|Protect your coach account with two-factor sign-in|Protege tu cuenta de coach con verificación en dos pasos|Proteggi il tuo account coach con l'accesso a due fattori
Der Code stimmt nicht|The code is wrong|El código no es correcto|Il codice non è corretto
Einträge sind nur für die letzten 31 Tage möglich|Entries are only possible for the last 31 days|Solo se pueden hacer registros de los últimos 31 días|Le registrazioni sono possibili solo per gli ultimi 31 giorni
Das ist kein gültiges Bild (JPG, PNG oder WebP)|This is not a valid picture (JPG, PNG or WebP)|No es una imagen válida (JPG, PNG o WebP)|Non è un'immagine valida (JPG, PNG o WebP)
Keine Internetverbindung – bitte versuch es gleich nochmal.|No internet connection – please try again in a moment.|Sin conexión a internet: vuelve a intentarlo en un momento.|Nessuna connessione a internet – riprova tra poco.
Wird gespeichert, sobald du wieder Netz hast – danach kannst du es ändern.|Will be saved once you're back online – you can change it after that.|Se guardará en cuanto vuelvas a tener conexión; después podrás cambiarlo.|Verrà salvato appena torni online – poi potrai modificarlo.
📶 Offline gespeichert – geht automatisch raus, sobald du Netz hast. Bestleistungen prüfen wir dann.|📶 Saved offline – sent automatically once you're online. We'll check personal bests then.|📶 Guardado sin conexión: se envía automáticamente cuando vuelvas a tener red. Entonces comprobamos los récords.|📶 Salvato offline – inviato automaticamente appena torni online. Allora controlliamo i record.
⏳ wartet auf Netz|⏳ waiting for network|⏳ esperando conexión|⏳ in attesa di rete
Abstimmung|Vote|Votación|Votazione
Welches Design soll bleiben?|Which design should stay?|¿Qué diseño se queda?|Quale design deve restare?
Design wählen|Choose design|Elegir diseño|Scegli il design
Neues Design|New design|Diseño nuevo|Nuovo design
Bisheriges Design|Current design|Diseño actual|Design attuale
Soft Blue, Navy und Coral|Soft blue, navy and coral|Azul suave, navy y coral|Azzurro, navy e corallo
Navy, Studio-Beige und Haptik|Navy, studio beige and haptics|Navy, beige del estudio y háptica|Navy, beige dello studio e aptica
Tipp auf ein Design, um es sofort anzusehen. Dann stimm ab – deine Stimme kannst du jederzeit ändern.|Tap a design to see it right away. Then vote – you can change your vote any time.|Toca un diseño para verlo al instante. Luego vota – puedes cambiar tu voto cuando quieras.|Tocca un design per vederlo subito. Poi vota – puoi cambiare il voto quando vuoi.
Deine Klienten stimmen gerade ab. Das Ergebnis siehst du in deiner Übersicht.|Your clients are voting right now. You'll see the result in your overview.|Tus clientes están votando. Verás el resultado en tu resumen.|I tuoi clienti stanno votando. Vedrai il risultato nella tua panoramica.
Deine Stimme|Your vote|Tu voto|Il tuo voto
Was gefällt dir, was fehlt?|What do you like, what's missing?|¿Qué te gusta, qué falta?|Cosa ti piace, cosa manca?
Noch nicht abgestimmt|Not voted yet|Aún no has votado|Non hai ancora votato
Stimme aktualisieren|Update vote|Actualizar voto|Aggiorna voto
Danke für deine Stimme!|Thanks for your vote!|¡Gracias por tu voto!|Grazie per il tuo voto!
Design-Abstimmung|Design vote|Votación de diseño|Voto sul design
Neues Design vorn|New design ahead|Diseño nuevo por delante|Nuovo design in testa
Bisheriges Design vorn|Current design ahead|Diseño actual por delante|Design attuale in testa
Gleichstand|Tie|Empate|Parità
Noch keine Stimmen|No votes yet|Aún no hay votos|Ancora nessun voto
Kommentar|comment|comentario|commento
Kommentare|comments|comentarios|commenti
StayOnTrack hat ein neues Design|StayOnTrack has a new design|StayOnTrack tiene un diseño nuevo|StayOnTrack ha un nuovo design
Tiefes Navy, Beige aus dem Studio und ein kurzes Vibrieren, wenn du einen Satz abhakst oder etwas speicherst. Alles ist an seinem gewohnten Platz.|Deep navy, beige from the studio and a short vibration when you tick off a set or save something. Everything is where it always was.|Navy profundo, beige del estudio y una breve vibración al marcar una serie o guardar algo. Todo sigue en su sitio.|Navy profondo, beige dello studio e una breve vibrazione quando spunti una serie o salvi qualcosa. Tutto è al solito posto.
Du entscheidest mit:|You get a say:|Tú decides también:|Decidi anche tu:
Deine Klienten entscheiden mit:|Your clients get a say:|Tus clientes deciden también:|I tuoi clienti decidono con te:
Unter Einstellungen kannst du beide Designs ausprobieren und abstimmen, welches bleiben soll. Das bisherige Design gibt es weiterhin.|In Settings you can try both designs and vote for the one that should stay. The current design is still available.|En Ajustes puedes probar ambos diseños y votar cuál se queda. El diseño actual sigue disponible.|In Impostazioni puoi provare entrambi i design e votare quale resta. Il design attuale resta disponibile.
Sie stimmen unter Einstellungen ab. Das Ergebnis und die Kommentare siehst du in deiner Übersicht. Das bisherige Design bleibt wählbar.|They vote in Settings. You'll see the result and comments in your overview. The current design stays available.|Votan en Ajustes. Verás el resultado y los comentarios en tu resumen. El diseño actual sigue disponible.|Votano in Impostazioni. Risultato e commenti li vedi nella tua panoramica. Il design attuale resta disponibile.
Jetzt abstimmen|Vote now|Votar ahora|Vota ora
Zum Design-Schalter|Go to design switch|Ir al selector de diseño|Vai al selettore del design
Haptisches Feedback|Haptic feedback|Respuesta háptica|Feedback aptico
Kurzes Vibrieren beim Abhaken eines Satzes, Speichern und wenn der Pausen-Timer abläuft.|A short vibration when you tick off a set, save, and when the rest timer ends.|Una breve vibración al marcar una serie, guardar y cuando termina el temporizador de descanso.|Una breve vibrazione quando spunti una serie, salvi e quando finisce il timer di recupero.
Auf dem iPhone ist es in der Web-App ein leichtes Tippen.|On iPhone the web app gives a light tap.|En iPhone la web app da un toque ligero.|Su iPhone la web app dà un leggero tocco.
Mitglied|Member|Miembro|Membro
seit|since|desde|da
kcal gegessen|kcal eaten|kcal comidas|kcal mangiate
noch kein Ziel|no target yet|aún sin objetivo|ancora nessun obiettivo
Dein Coach|Your coach|Tu coach|Il tuo coach
Ziel|Target|Objetivo|Obiettivo
Das neue Design ist dunkel gedacht. „Hell“ zeigt die Variante in Studio-Beige.|The new design is meant to be dark. “Light” shows the studio-beige variant.|El diseño nuevo está pensado en oscuro. «Claro» muestra la variante en beige del estudio.|Il nuovo design è pensato scuro. «Chiaro» mostra la variante beige dello studio.
✓ Laut Plan gegessen|✓ Eaten as planned|✓ Comido según el plan|✓ Mangiato secondo il piano
Aus deinem Tageseintrag|From your daily entry|De tu registro diario|Dal tuo inserimento giornaliero
In Grau steht, was du letztes Mal geschafft hast – trag einfach die heutigen Werte ein. Gleich wie letztes Mal? Tipp auf ✓, dann wird es übernommen.|Grey shows what you did last time – just enter today's values. Same as last time? Tap ✓ to take it over.|En gris ves lo que hiciste la última vez – escribe los valores de hoy. ¿Igual que la última vez? Toca ✓ y se copia.|In grigio vedi cosa hai fatto l'ultima volta – inserisci i valori di oggi. Come l'ultima volta? Tocca ✓ per riprenderlo.
In Grau steht, was du letztes Mal geschafft hast – trag einfach die heutigen Werte ein.|Grey shows what you did last time – just enter today's values.|En gris ves lo que hiciste la última vez – escribe los valores de hoy.|In grigio vedi cosa hai fatto l'ultima volta – inserisci i valori di oggi.
Trag pro Satz Gewicht und Wiederholungen ein. Beim nächsten Mal siehst du diese Werte hier in Grau.|Enter weight and reps for each set. Next time you'll see these values here in grey.|Anota peso y repeticiones por serie. La próxima vez verás estos valores aquí en gris.|Inserisci peso e ripetizioni per serie. La prossima volta vedrai questi valori qui in grigio.
Navy & Beige|Navy & beige|Azul marino y beige|Blu navy e beige
Klassisch|Classic|Clásico|Classico
Design|Design|Diseño|Design
Abstimmung beendet|Vote closed|Votación cerrada|Votazione chiusa
Navigationsleiste bleibt unten|Tab bar stays at the bottom|La barra de navegación se queda abajo|La barra di navigazione resta in basso
Design jetzt unter Darstellung|Design now under Appearance|Diseño ahora en Apariencia|Design ora in Aspetto
Danke fürs Abstimmen! Die Abstimmung ist beendet, das neue Design bleibt. Wer lieber das bisherige mag, stellt es unter Einstellungen › Darstellung um.|Thanks for voting! The vote is closed and the new design stays. If you prefer the previous one, switch under Settings › Appearance.|¡Gracias por votar! La votación ha terminado y el nuevo diseño se queda. Si prefieres el anterior, cámbialo en Ajustes › Apariencia.|Grazie per aver votato! La votazione è chiusa e il nuovo design resta. Se preferisci quello precedente, cambialo in Impostazioni › Aspetto.
Die Leiste unten blieb auf dem iPhone beim Scrollen manchmal mitten auf dem Bildschirm hängen. Sie sitzt jetzt fest am unteren Rand.|On iPhone the bar at the bottom sometimes got stuck mid-screen while scrolling. It now stays firmly at the bottom.|En el iPhone la barra inferior a veces se quedaba en medio de la pantalla al desplazarse. Ahora se queda fija abajo.|Su iPhone la barra in basso a volte restava bloccata a metà schermo durante lo scorrimento. Ora resta ferma in basso.
Die Abstimmung ist beendet und aus den Einstellungen verschwunden. Die Auswahl zwischen neuem und bisherigem Design gibt es weiter als Zeile in der Darstellung.|The vote is closed and removed from the settings. Choosing between the new and the previous design remains as a row under Appearance.|La votación ha terminado y se ha quitado de los ajustes. La elección entre el diseño nuevo y el anterior sigue como una fila en Apariencia.|La votazione è chiusa ed è stata rimossa dalle impostazioni. La scelta tra il nuovo e il precedente design resta come riga in Aspetto.
Wunschbox geschlossen|Wish box closed|Buzón de deseos cerrado|Casella dei desideri chiusa
Klienten können keine neuen Wünsche mehr senden. Offene Wünsche siehst du weiter in deiner Übersicht und kannst sie abhaken.|Clients can no longer send new wishes. You still see open wishes in your overview and can tick them off.|Los clientes ya no pueden enviar nuevos deseos. Sigues viendo los deseos abiertos en tu resumen y puedes marcarlos.|I clienti non possono più inviare nuovi desideri. Continui a vedere i desideri aperti nella tua panoramica e puoi spuntarli.
Auf iPhones blieb die schwebende Leiste beim Scrollen teils mitten auf dem Bildschirm hängen. Sie sitzt jetzt auf Handys außerhalb der Kopfzeile und bleibt unten.|On iPhones the floating bar sometimes got stuck mid-screen while scrolling. On phones it now sits outside the header and stays at the bottom.|En los iPhone la barra flotante a veces se quedaba en medio de la pantalla al desplazarse. En móviles ahora está fuera de la cabecera y se queda abajo.|Su iPhone la barra fluttuante a volte restava a metà schermo durante lo scorrimento. Sui telefoni ora sta fuori dall'intestazione e resta in basso.
Meine Mahlzeiten|My meals|Mis comidas|I miei pasti
Favoriten|Favourites|Favoritos|Preferiti
Favorit|Favourite|Favorito|Preferito
★ Favorit|★ Favourite|★ Favorito|★ Preferito
☆ Als Favorit merken|☆ Save as favourite|☆ Guardar como favorito|☆ Salva come preferito
☆ Als Mahlzeit speichern|☆ Save as meal|☆ Guardar como comida|☆ Salva come pasto
Als Mahlzeit speichern|Save as meal|Guardar como comida|Salva come pasto
Du findest sie dann beim Hinzufügen unter „Meine Mahlzeiten“ und trägst alles mit einem Tipp ein.|You'll find it under “My meals” when adding food and can log everything with one tap.|La encontrarás en «Mis comidas» al añadir y lo registras todo con un toque.|La trovi in «I miei pasti» quando aggiungi e registri tutto con un tocco.
Bitte gib der Mahlzeit einen Namen.|Please give the meal a name.|Ponle un nombre a la comida.|Dai un nome al pasto.
Wie gestern|Same as yesterday|Como ayer|Come ieri
Wie am Vortag|Same as the day before|Como el día anterior|Come il giorno prima
Ganzen Tag wie gestern|Whole day like yesterday|Todo el día como ayer|Tutto il giorno come ieri
Ganzen Tag wie am Vortag|Whole day like the day before|Todo el día como el día anterior|Tutto il giorno come il giorno prima
Übernommen|Copied|Copiado|Copiato
ganzer Tag|whole day|todo el día|tutto il giorno
Du hast schon 60 Favoriten. Entferne erst einen.|You already have 60 favourites. Remove one first.|Ya tienes 60 favoritos. Quita uno primero.|Hai già 60 preferiti. Rimuovine prima uno.
Du hast schon 30 eigene Mahlzeiten. Entferne erst eine.|You already have 30 own meals. Remove one first.|Ya tienes 30 comidas propias. Quita una primero.|Hai già 30 pasti tuoi. Rimuovine prima uno.
In dieser Mahlzeit ist noch nichts eingetragen.|Nothing has been logged in this meal yet.|Aún no hay nada registrado en esta comida.|In questo pasto non c'è ancora niente.
Da ist nichts zum Übernehmen.|There's nothing to copy.|No hay nada que copiar.|Non c'è niente da copiare.
Mahlzeit nicht gefunden|Meal not found|Comida no encontrada|Pasto non trovato
Das ist derselbe Tag|That's the same day|Es el mismo día|È lo stesso giorno
Was soll übernommen werden?|What should be copied?|¿Qué se debe copiar?|Cosa va copiato?
Tipp beim Eintragen oder beim Bearbeiten auf „☆ Als Favorit merken“. Deine Favoriten stehen beim Hinzufügen ganz oben, mit deiner üblichen Menge.|Tap “☆ Save as favourite” when logging or editing. Your favourites appear at the top when adding food, with your usual amount.|Toca «☆ Guardar como favorito» al registrar o editar. Tus favoritos aparecen arriba al añadir, con tu cantidad habitual.|Tocca «☆ Salva come preferito» quando registri o modifichi. I tuoi preferiti compaiono in alto quando aggiungi, con la tua quantità abituale.
Eigene Mahlzeiten|Own meals|Comidas propias|Pasti tuoi
Unter jeder Mahlzeit im Tagebuch: „Als Mahlzeit speichern“. Danach trägst du z. B. dein Standard-Frühstück mit einem Tipp komplett ein.|Under every meal in the diary: “Save as meal”. Then you log e.g. your usual breakfast completely with one tap.|Debajo de cada comida del diario: «Guardar como comida». Después registras, p. ej., tu desayuno habitual completo con un toque.|Sotto ogni pasto del diario: «Salva come pasto». Poi registri ad es. la tua colazione abituale con un tocco.
Ist eine Mahlzeit noch leer, übernimmst du sie mit einem Tipp vom Vortag – oder gleich den ganzen Tag.|If a meal is still empty, copy it from the day before with one tap – or the whole day.|Si una comida aún está vacía, cópiala del día anterior con un toque, o el día entero.|Se un pasto è ancora vuoto, copialo dal giorno prima con un tocco, o l'intera giornata.
Trainingstag automatisch|Training day automatically|Día de entrenamiento automático|Giorno di allenamento automatico
Hast du an einem Tag Gewichte im Training eingetragen und die Frage „Training?“ noch offen gelassen, steht dort jetzt automatisch „Ja“. Ein bewusstes „Nein“ bleibt.|If you logged weights in a workout and left the “Training?” question open, it now says “Yes” automatically. A deliberate “No” stays.|Si registraste pesos en un entrenamiento y dejaste abierta la pregunta «¿Entrenamiento?», ahora pone «Sí» automáticamente. Un «No» consciente se mantiene.|Se hai registrato pesi in un allenamento e lasciato aperta la domanda «Allenamento?», ora c'è «Sì» automaticamente. Un «No» consapevole resta.
Schneller eintragen für Klienten|Faster logging for clients|Registro más rápido para clientes|Registrazione più veloce per i clienti
Klienten haben jetzt Favoriten, eigene Mahlzeiten und „Wie gestern“ im Ernährungstagebuch. Das spart Tipparbeit für alle, die nicht nach Plan essen.|Clients now have favourites, own meals and “Same as yesterday” in the food diary. That saves typing for everyone who doesn't eat by the plan.|Los clientes ahora tienen favoritos, comidas propias y «Como ayer» en el diario. Ahorra escribir a quienes no comen según el plan.|I clienti ora hanno preferiti, pasti propri e «Come ieri» nel diario. Risparmia digitazione a chi non mangia secondo il piano.
Ein gespeichertes Training mit Gewichten setzt beim Klienten „Training: Ja“, wenn der Tag noch offen war. Ein bewusstes „Nein“ des Klienten bleibt.|A saved workout with weights sets “Training: yes” for the client if the day was still open. A deliberate “No” from the client stays.|Un entrenamiento guardado con pesos marca «Entrenamiento: sí» si el día seguía abierto. Un «No» consciente del cliente se mantiene.|Un allenamento salvato con pesi imposta «Allenamento: sì» se la giornata era ancora aperta. Un «No» consapevole del cliente resta.
Adventskalender|Advent calendar|Calendario de Adviento|Calendario dell'Avvento
Advent im Studio|Advent at the studio|Adviento en el estudio|Avvento in palestra
Zwischen den Jahren|Between the years|Entre años|Tra un anno e l'altro
nachholen|catch up|recuperar|recupera
Nur im Kalender|Calendar only|Solo en el calendario|Solo nel calendario
Geschenk|Gift|Regalo|Regalo
Rezept|Recipe|Receta|Ricetta
Tipp|Tip|Consejo|Consiglio
Schön|Lovely|Genial|Bello
Zum Kühlschrank|To the fridge|A la nevera|Al frigo
für den Kühlschrank-Shop|for the fridge shop|para la tienda de la nevera|per il negozio del frigo
Nur im Adventskalender · steht jetzt in deinem Kühlschrank|Advent calendar only · now in your fridge|Solo en el calendario de Adviento · ya está en tu nevera|Solo nel calendario dell'Avvento · ora è nel tuo frigo
Der Adventskalender ist gerade nicht da.|The advent calendar isn't here right now.|El calendario de Adviento no está disponible ahora.|Il calendario dell'Avvento al momento non c'è.
Er steht vom 1. bis 27. Dezember auf deiner Startseite.|It's on your home screen from 1 to 27 December.|Está en tu inicio del 1 al 27 de diciembre.|È nella tua home dal 1 al 27 dicembre.
Zur Startseite|To the home screen|Al inicio|Alla home
Adventsstart|Advent begins|Empieza el Adviento|Inizia l'Avvento
Schön, dass du dabei bist. Ab heute wartet jeden Tag eine Tür auf dich, verpasste kannst du bis zum 27. nachholen.|Great to have you. From today a door waits for you every day; you can catch up on missed ones until the 27th.|Qué bien que estés. Desde hoy te espera una puerta cada día; las que te pierdas puedes recuperarlas hasta el 27.|Bello averti qui. Da oggi ogni giorno ti aspetta una porta; quelle perse puoi recuperarle fino al 27.
Weihnachtsmarkt-Kompass|Christmas market compass|Brújula del mercado navideño|Bussola del mercatino di Natale
Richtwerte: Glühwein ca. 200 kcal, Bratwurst im Brötchen ca. 350 kcal, 100 g gebrannte Mandeln ca. 500 kcal. Plan sie ein, statt sie zu bereuen.|Rough values: mulled wine about 200 kcal, bratwurst in a roll about 350 kcal, 100 g roasted almonds about 500 kcal. Plan them in instead of regretting them.|Valores orientativos: vino caliente unas 200 kcal, salchicha en pan unas 350 kcal, 100 g de almendras garrapiñadas unas 500 kcal. Planéalas en vez de arrepentirte.|Valori indicativi: vin brulé circa 200 kcal, würstel nel panino circa 350 kcal, 100 g di mandorle caramellate circa 500 kcal. Mettile in conto invece di pentirtene.
Drei helle Tage|Three bright days|Tres días luminosos|Tre giorni luminosi
Schaffe heute, morgen und übermorgen jeweils mindestens 8.000 Schritte.|Reach at least 8,000 steps today, tomorrow and the day after.|Haz al menos 8.000 pasos hoy, mañana y pasado mañana.|Fai almeno 8.000 passi oggi, domani e dopodomani.
Lebkuchen-Overnight-Oats|Gingerbread overnight oats|Overnight oats de pan de especias|Overnight oats al pan di zenzero
50 g Haferflocken, 200 g Skyr, 100 ml Milch, ½ TL Lebkuchengewürz, ein geriebener Apfel. Über Nacht kalt stellen. Rund 400 kcal und 35 g Eiweiß.|50 g oats, 200 g skyr, 100 ml milk, ½ tsp gingerbread spice, one grated apple. Chill overnight. About 400 kcal and 35 g protein.|50 g de avena, 200 g de skyr, 100 ml de leche, ½ cdta de especias de pan de jengibre, una manzana rallada. Dejar en frío toda la noche. Unas 400 kcal y 35 g de proteína.|50 g di fiocchi d'avena, 200 g di skyr, 100 ml di latte, ½ cucchiaino di spezie per pan di zenzero, una mela grattugiata. In frigo per la notte. Circa 400 kcal e 35 g di proteine.
Dunkle Morgen|Dark mornings|Mañanas oscuras|Mattine buie
Im Dezember hilft Licht am Morgen beim Wachwerden: zehn Minuten draußen oder am Fenster, bevor das Handy dran ist.|In December, morning light helps you wake up: ten minutes outside or at the window before you pick up your phone.|En diciembre, la luz de la mañana ayuda a despertar: diez minutos fuera o junto a la ventana antes de mirar el móvil.|A dicembre la luce del mattino aiuta a svegliarsi: dieci minuti fuori o alla finestra prima di prendere il telefono.
Nikolaus|St Nicholas|San Nicolás|San Nicola
Die Ultra Nikolaus gibt es in keinem Shop, nur hinter dieser Tür. Und dazu ein Joker: eine Mahlzeit diese Woche ohne Rechnen.|The Ultra Nikolaus isn't in any shop, only behind this door. And a joker on top: one meal this week without counting.|La Ultra Nikolaus no está en ninguna tienda, solo detrás de esta puerta. Y además un comodín: una comida esta semana sin contar.|La Ultra Nikolaus non è in nessun negozio, solo dietro questa porta. E in più un jolly: un pasto questa settimana senza contare.
Plank-Leiter|Plank ladder|Escalera de plancha|Scala del plank
Heute 30 Sekunden Plank, jeden weiteren Tag 10 Sekunden mehr. Am 24. sind es 3:10 Minuten.|30 seconds of plank today, 10 seconds more every day after. On the 24th it's 3:10 minutes.|Hoy 30 segundos de plancha y cada día 10 segundos más. El 24 serán 3:10 minutos.|Oggi 30 secondi di plank, ogni giorno 10 secondi in più. Il 24 saranno 3:10 minuti.
Feiertage ohne Stress|Holidays without stress|Fiestas sin estrés|Feste senza stress
Ein, zwei Festessen machen keinen Fortschritt kaputt. Entscheidend sind die Tage dazwischen: normal essen, bewegen, schlafen.|One or two festive meals won't ruin your progress. What counts are the days in between: eat normally, move, sleep.|Una o dos comidas festivas no arruinan tu progreso. Lo que cuenta son los días entre medias: comer normal, moverse, dormir.|Uno o due pranzi delle feste non rovinano i progressi. Contano i giorni in mezzo: mangiare normale, muoversi, dormire.
Protein-Zimtsterne|Protein cinnamon stars|Estrellas de canela proteicas|Stelle alla cannella proteiche
150 g gemahlene Mandeln, 30 g Vanille-Whey, 1 Eiweiß, 1 TL Zimt, Süße nach Geschmack. Ausstechen, 10 Minuten bei 150 °C. Ca. 45 kcal pro Stern.|150 g ground almonds, 30 g vanilla whey, 1 egg white, 1 tsp cinnamon, sweetener to taste. Cut out, 10 minutes at 150 °C. About 45 kcal per star.|150 g de almendra molida, 30 g de whey de vainilla, 1 clara, 1 cdta de canela, endulzante al gusto. Cortar, 10 minutos a 150 °C. Unas 45 kcal por estrella.|150 g di mandorle macinate, 30 g di whey alla vaniglia, 1 albume, 1 cucchiaino di cannella, dolcificante a piacere. Ritagliare, 10 minuti a 150 °C. Circa 45 kcal a stella.
Wichtel-Duell|Secret Santa duel|Duelo de amigo invisible|Duello Babbo Natale segreto
Fordere jemanden aus dem Studio im Head2Head heraus. Ein gewonnenes Duell bringt dir einen Token extra.|Challenge someone from the studio in Head2Head. A won duel earns you an extra token.|Reta a alguien del estudio en Head2Head. Un duelo ganado te da un token extra.|Sfida qualcuno della palestra in Head2Head. Un duello vinto ti dà un token in più.
Alkohol und Fortschritt|Alcohol and progress|Alcohol y progreso|Alcol e progressi
Alkohol stört den Tiefschlaf und damit die Erholung. Wenn, dann eher früh am Abend, mit Wasser dazwischen und nicht am Tag vor dem Beintraining.|Alcohol disturbs deep sleep and with it recovery. If you drink, do it early in the evening, with water in between and not the day before leg day.|El alcohol altera el sueño profundo y con ello la recuperación. Si bebes, mejor temprano, con agua entre medias y no el día antes de piernas.|L'alcol disturba il sonno profondo e quindi il recupero. Se bevi, meglio presto la sera, con acqua in mezzo e non il giorno prima delle gambe.
Zimtstern-Riegel|Cinnamon star bar|Barrita estrella de canela|Barretta stella alla cannella
Ein Riegel für deinen Kühlschrank, den es nur im Adventskalender gibt.|A bar for your fridge that only exists in the advent calendar.|Una barrita para tu nevera que solo existe en el calendario de Adviento.|Una barretta per il tuo frigo che esiste solo nel calendario dell'Avvento.
Dritter Advent|Third Sunday of Advent|Tercer domingo de Adviento|Terza domenica d'Avvento
Zwei Token für deinen Sonntag. Gönn dir was Schönes aus dem Kühlschrank.|Two tokens for your Sunday. Treat yourself to something nice from the fridge.|Dos tokens para tu domingo. Date un capricho de la nevera.|Due token per la tua domenica. Concediti qualcosa di bello dal frigo.
Drei Liter|Three litres|Tres litros|Tre litri
Trink heute drei Liter Wasser oder Tee. Heizungsluft trocknet mehr aus, als man denkt.|Drink three litres of water or tea today. Heated air dries you out more than you think.|Bebe hoy tres litros de agua o té. La calefacción reseca más de lo que crees.|Bevi oggi tre litri di acqua o tè. Il riscaldamento secca più di quanto pensi.
Bratapfel mit Skyr|Baked apple with skyr|Manzana asada con skyr|Mela al forno con skyr
Apfel aushöhlen, mit Haferflocken, Zimt und ein paar Nüssen füllen, 25 Minuten bei 180 °C. Mit 150 g Vanille-Skyr servieren. Ca. 300 kcal.|Core an apple, fill with oats, cinnamon and a few nuts, 25 minutes at 180 °C. Serve with 150 g vanilla skyr. About 300 kcal.|Vacía una manzana, rellénala con avena, canela y unos frutos secos, 25 minutos a 180 °C. Sirve con 150 g de skyr de vainilla. Unas 300 kcal.|Svuota una mela, riempila con avena, cannella e qualche noce, 25 minuti a 180 °C. Servi con 150 g di skyr alla vaniglia. Circa 300 kcal.
Training auf Reisen|Training while travelling|Entrenar de viaje|Allenarsi in viaggio
20 Minuten reichen: Kniebeugen, Liegestütze, Ausfallschritte, Plank. Vier Runden, je 40 Sekunden Arbeit und 20 Sekunden Pause.|20 minutes is enough: squats, push-ups, lunges, plank. Four rounds, 40 seconds of work and 20 seconds of rest each.|Bastan 20 minutos: sentadillas, flexiones, zancadas, plancha. Cuatro rondas, 40 segundos de trabajo y 20 de pausa.|Bastano 20 minuti: squat, piegamenti, affondi, plank. Quattro giri, 40 secondi di lavoro e 20 di pausa.
12 Days Workout|12 Days workout|Entrenamiento 12 días|Allenamento 12 giorni
Eine Übung in Runde 1, zwei in Runde 2, bis zwölf. Ohne Geräte, ungefähr 25 Minuten.|One exercise in round 1, two in round 2, up to twelve. No equipment, about 25 minutes.|Un ejercicio en la ronda 1, dos en la ronda 2, hasta doce. Sin material, unos 25 minutos.|Un esercizio nel giro 1, due nel giro 2, fino a dodici. Senza attrezzi, circa 25 minuti.
Lebkuchen-Whey|Gingerbread whey|Whey de pan de especias|Whey al pan di zenzero
Die Weihnachtssorte für deinen Kühlschrank. Gibt es nur hier und nur einmal.|The Christmas flavour for your fridge. Only here and only once.|El sabor navideño para tu nevera. Solo aquí y solo una vez.|Il gusto natalizio per il tuo frigo. Solo qui e solo una volta.
Der Festtags-Teller|The festive plate|El plato de fiesta|Il piatto delle feste
Erst Gemüse und Eiweiß auf den Teller, dann die Beilagen. Langsam essen und vor dem Nachschlag zehn Minuten warten.|Vegetables and protein on the plate first, then the sides. Eat slowly and wait ten minutes before a second helping.|Primero verduras y proteína en el plato, luego las guarniciones. Come despacio y espera diez minutos antes de repetir.|Prima verdure e proteine nel piatto, poi i contorni. Mangia lentamente e aspetta dieci minuti prima del bis.
Vierter Advent|Fourth Sunday of Advent|Cuarto domingo de Adviento|Quarta domenica d'Avvento
Ein Kinderpunsch-Becher für den Kühlschrank und zwei Token dazu.|A children's punch mug for the fridge and two tokens on top.|Una taza de ponche infantil para la nevera y dos tokens más.|Una tazza di punch analcolico per il frigo e due token in più.
Kürzester Tag|Shortest day|El día más corto|Il giorno più corto
Heute ist Wintersonnenwende. Geh mindestens 30 Minuten raus, solange es hell ist.|Today is the winter solstice. Go outside for at least 30 minutes while it's light.|Hoy es el solsticio de invierno. Sal al menos 30 minutos mientras haya luz.|Oggi è il solstizio d'inverno. Esci almeno 30 minuti finché c'è luce.
Protein-Eierpunsch|Protein eggnog|Ponche de huevo proteico|Zabaione proteico
300 ml Milch, 1 Ei, 20 g Vanille-Whey, Zimt und Muskat. Unter Rühren erwärmen, nicht kochen. Ca. 280 kcal und 30 g Eiweiß.|300 ml milk, 1 egg, 20 g vanilla whey, cinnamon and nutmeg. Warm while stirring, don't boil. About 280 kcal and 30 g protein.|300 ml de leche, 1 huevo, 20 g de whey de vainilla, canela y nuez moscada. Calentar removiendo, sin hervir. Unas 280 kcal y 30 g de proteína.|300 ml di latte, 1 uovo, 20 g di whey alla vaniglia, cannella e noce moscata. Scaldare mescolando, senza bollire. Circa 280 kcal e 30 g di proteine.
Dein Jahr|Your year|Tu año|Il tuo anno
Schau dir unter Mehr deinen Monatsrückblick an und schreib deinem Coach, worauf du dieses Jahr stolz bist.|Look at your monthly recap under More and tell your coach what you're proud of this year.|Mira tu resumen mensual en Más y cuéntale a tu coach de qué estás orgulloso este año.|Guarda il tuo riepilogo mensile in Altro e scrivi al tuo coach di cosa sei orgoglioso quest'anno.
Heiligabend|Christmas Eve|Nochebuena|Vigilia di Natale
Frohe Weihnachten! Der Christkind-Shaker ist das seltenste Stück im Kalender. Heute wird nicht gezählt, genieß den Abend.|Merry Christmas! The Christkind shaker is the rarest piece in the calendar. No counting today, enjoy the evening.|¡Feliz Navidad! El shaker Christkind es la pieza más rara del calendario. Hoy no se cuenta, disfruta la noche.|Buon Natale! Lo shaker Christkind è il pezzo più raro del calendario. Oggi non si conta, goditi la serata.
Reste-Bowl|Leftover bowl|Bowl de sobras|Bowl degli avanzi
Was vom Festessen übrig ist, mit Salat, Reis oder Kartoffeln und einem Joghurt-Dressing als leichte Bowl.|What's left from the feast, with salad, rice or potatoes and a yoghurt dressing as a light bowl.|Lo que sobró del festín, con ensalada, arroz o patatas y un aliño de yogur, como bowl ligero.|Gli avanzi del pranzo, con insalata, riso o patate e una salsa allo yogurt, come bowl leggera.
Verdauungsspaziergang|Digestive walk|Paseo digestivo|Passeggiata digestiva
10.000 Schritte am zweiten Feiertag, gern mit der Familie.|10,000 steps on Boxing Day, ideally with the family.|10.000 pasos el 26 de diciembre, mejor en familia.|10.000 passi a Santo Stefano, magari con la famiglia.
Ziele für Januar|Goals for January|Objetivos para enero|Obiettivi per gennaio
Schreib dir ein Ziel für Januar auf und schick es deinem Coach. Letzte Tür, danach verschwindet der Kalender.|Write down a goal for January and send it to your coach. Last door, then the calendar disappears.|Apunta un objetivo para enero y envíaselo a tu coach. Última puerta, después el calendario desaparece.|Scrivi un obiettivo per gennaio e mandalo al tuo coach. Ultima porta, poi il calendario sparisce.
Ultra Nikolaus|Ultra Nikolaus|Ultra Nikolaus|Ultra Nikolaus
Kinderpunsch-Becher|Children's punch mug|Taza de ponche infantil|Tazza di punch analcolico
Christkind-Shaker|Christkind shaker|Shaker Christkind|Shaker Christkind
Klienten haben bis zum 27. Dezember einen Adventskalender auf der Startseite: Token für den Shop, Tipps, Rezepte, Challenges und fünf exklusive Kühlschrank-Gegenstände. Du kannst ihn auf deiner Startseite selbst ausprobieren, die Gegenstände landen dann in deinem Test-Kühlschrank.|Until 27 December clients have an advent calendar on their home screen: tokens for the shop, tips, recipes, challenges and five exclusive fridge items. You can try it yourself on your home screen; the items then go into your test fridge.|Hasta el 27 de diciembre los clientes tienen un calendario de Adviento en su inicio: tokens para la tienda, consejos, recetas, retos y cinco objetos exclusivos para la nevera. Puedes probarlo en tu inicio; los objetos irán a tu nevera de prueba.|Fino al 27 dicembre i clienti hanno un calendario dell'Avvento nella home: token per il negozio, consigli, ricette, sfide e cinque oggetti esclusivi per il frigo. Puoi provarlo nella tua home; gli oggetti finiscono nel tuo frigo di prova.
Bis zum 27. Dezember steht oben auf deiner Startseite ein Adventskalender. Jeden Tag geht eine Tür auf, mit Token für den Kühlschrank-Shop, Tipps, Rezepten und kleinen Challenges.|Until 27 December there's an advent calendar at the top of your home screen. A door opens every day, with tokens for the fridge shop, tips, recipes and small challenges.|Hasta el 27 de diciembre hay un calendario de Adviento arriba en tu inicio. Cada día se abre una puerta, con tokens para la tienda de la nevera, consejos, recetas y pequeños retos.|Fino al 27 dicembre in cima alla tua home c'è un calendario dell'Avvento. Ogni giorno si apre una porta, con token per il negozio del frigo, consigli, ricette e piccole sfide.
An einigen Tagen steckt ein Gegenstand für deinen Kühlschrank hinter der Tür, den man nirgends kaufen kann. Verpasste Türen kannst du bis zum 27. nachholen.|On some days there's an item for your fridge behind the door that you can't buy anywhere. You can catch up on missed doors until the 27th.|Algunos días detrás de la puerta hay un objeto para tu nevera que no se puede comprar en ningún sitio. Las puertas perdidas puedes recuperarlas hasta el 27.|In alcuni giorni dietro la porta c'è un oggetto per il tuo frigo che non si può comprare da nessuna parte. Le porte perse puoi recuperarle fino al 27.
Energy Drink|Energy drink|Bebida energética|Energy drink
Pulver|Powder|Polvo|Polvere
Shaker|Shaker|Shaker|Shaker
Riegel|Bar|Barrita|Barretta
Getränk|Drink|Bebida|Bevanda
Becher|Cup|Vaso|Bicchiere
Sammlerstück|Collectible|Objeto de colección|Pezzo da collezione
Koffein-Schub|Caffeine kick|Subidón de cafeína|Carica di caffeina
Gönn-Faktor|Treat factor|Factor capricho|Fattore sfizio
Seltenheit|Rarity|Rareza|Rarità
Herkunft|Origin|Origen|Origine
Im Kühlschrank seit|In the fridge since|En la nevera desde|Nel frigo dal
Spielwerte, keine Nährwertangaben.|Game values, not nutrition facts.|Valores de juego, no información nutricional.|Valori di gioco, non valori nutrizionali.
Nur im Adventskalender 2026|Advent calendar 2026 only|Solo en el calendario de Adviento 2026|Solo nel calendario dell'Avvento 2026
Der Klassiker: leicht zitronig und zuckerfrei. Passt immer.|The classic: lightly citrusy and sugar-free. Always fits.|El clásico: ligeramente cítrico y sin azúcar. Siempre encaja.|Il classico: leggermente agrumato e senza zucchero. Va sempre bene.
Grapefruit mit einem Hauch Beere.|Grapefruit with a hint of berry.|Pomelo con un toque de frutos rojos.|Pompelmo con un tocco di frutti di bosco.
Frisch und leicht säuerlich.|Fresh and slightly tart.|Fresco y ligeramente ácido.|Fresco e leggermente aspro.
Beerig und süß, der Liebling im Studio.|Berry and sweet, the studio favourite.|Afrutado y dulce, el favorito del estudio.|Ai frutti di bosco e dolce, il preferito in palestra.
Kiwi, Limette und Gurke. Sehr frisch.|Kiwi, lime and cucumber. Very fresh.|Kiwi, lima y pepino. Muy fresco.|Kiwi, lime e cetriolo. Freschissimo.
Mango mit Urlaubsgefühl.|Mango with a holiday feeling.|Mango con sabor a vacaciones.|Mango con aria di vacanza.
Traubig und ein bisschen exotisch.|Grapey and a little exotic.|Sabor a uva y algo exótico.|All'uva e un po' esotico.
Orange, etwas sanfter im Schub.|Orange, a slightly gentler kick.|Naranja, con un subidón algo más suave.|Arancia, con una carica un po' più dolce.
Wassermelone, süß und sommerlich.|Watermelon, sweet and summery.|Sandía, dulce y veraniega.|Anguria, dolce ed estiva.
Pfirsich mit Eistee-Charakter.|Peach with an iced-tea touch.|Melocotón con aire de té helado.|Pesca con un tocco di tè freddo.
Ananas in Gold. Nicht jeder hat sie.|Pineapple in gold. Not everyone has it.|Piña en oro. No todos la tienen.|Ananas in oro. Non ce l'hanno tutti.
Dunkle Beeren, kräftig im Geschmack.|Dark berries, bold in taste.|Frutos oscuros, sabor intenso.|Frutti scuri, gusto deciso.
Ein Becher vom Cheat Day. Gehört dazu.|A cup from cheat day. Part of the deal.|Un vaso del cheat day. Forma parte.|Un bicchiere del cheat day. Fa parte del gioco.
Reines Sammlerstück für die Vitrine.|Purely a collectible for the showcase.|Puro objeto de colección para la vitrina.|Puro pezzo da collezione per la vetrina.
Unspektakulär, aber jeden Tag dabei.|Unspectacular, but there every day.|Nada espectacular, pero presente cada día.|Niente di speciale, ma presente ogni giorno.
Der Shaker, der immer in der Sporttasche liegt.|The shaker that's always in the gym bag.|El shaker que siempre está en la bolsa de deporte.|Lo shaker che è sempre nella borsa della palestra.
Eiweißriegel für unterwegs.|Protein bar for on the go.|Barrita de proteína para llevar.|Barretta proteica da portare in giro.
Klares Whey: erfrischend statt cremig.|Clear whey: refreshing instead of creamy.|Whey transparente: refrescante en vez de cremoso.|Whey trasparente: rinfrescante invece che cremoso.
Sirup ohne Zucker, macht aus Wasser ein Getränk.|Sugar-free syrup that turns water into a drink.|Sirope sin azúcar que convierte el agua en bebida.|Sciroppo senza zucchero che trasforma l'acqua in una bevanda.
Kaffee und Eiweiß in einem, für den Morgen.|Coffee and protein in one, for the morning.|Café y proteína en uno, para la mañana.|Caffè e proteine in uno, per il mattino.
Fertig gemischtes Clear Whey, eiskalt.|Ready-mixed clear whey, ice cold.|Whey transparente ya mezclado, bien frío.|Whey trasparente già pronto, ghiacciato.
Cremiges Whey, der Studio-Standard.|Creamy whey, the studio standard.|Whey cremoso, el estándar del estudio.|Whey cremoso, lo standard della palestra.
Pre-Workout für die harten Einheiten.|Pre-workout for the tough sessions.|Pre-entreno para las sesiones duras.|Pre-workout per gli allenamenti duri.
Matcha: ein sanfterer Schub.|Matcha: a gentler kick.|Matcha: un subidón más suave.|Matcha: una carica più dolce.
Ein Shaker aus Gold. Reine Angeberei.|A shaker made of gold. Pure showing off.|Un shaker de oro. Pura fanfarronería.|Uno shaker d'oro. Pura ostentazione.
Aus einer anderen Galaxie. Kaum jemand hat sie.|From another galaxy. Hardly anyone has it.|De otra galaxia. Casi nadie la tiene.|Da un'altra galassia. Quasi nessuno ce l'ha.
Das seltenste Zubehör im ganzen Shop.|The rarest accessory in the whole shop.|El accesorio más raro de toda la tienda.|L'accessorio più raro di tutto il negozio.
Gab es nur hinter Tür 6 im Adventskalender.|Only came from door 6 of the advent calendar.|Solo estaba detrás de la puerta 6 del calendario de Adviento.|C'era solo dietro la porta 6 del calendario dell'Avvento.
Zimtstern als Riegel, nur zur Weihnachtszeit.|A cinnamon star as a bar, only at Christmas.|Estrella de canela en barrita, solo en Navidad.|Stella alla cannella in barretta, solo a Natale.
Whey mit Lebkuchen-Geschmack.|Whey with gingerbread flavour.|Whey con sabor a pan de especias.|Whey al gusto di pan di zenzero.
Warm, würzig und ohne Alkohol.|Warm, spiced and alcohol-free.|Caliente, especiado y sin alcohol.|Caldo, speziato e analcolico.
Das seltenste Stück im Adventskalender.|The rarest piece in the advent calendar.|La pieza más rara del calendario de Adviento.|Il pezzo più raro del calendario dell'Avvento.
Kühlschrank-Info|Fridge info|Info de la nevera|Info del frigo
Tipp auf einen Gegenstand im Kühlschrank zeigt eine kurze Übersicht: Seltenheit, Koffein-Schub, Eiweiß, Gönn-Faktor und woher er stammt.|Tap an item in the fridge for a short overview: rarity, caffeine kick, protein, treat factor and where it came from.|Toca un objeto de la nevera para ver un resumen: rareza, subidón de cafeína, proteína, factor capricho y de dónde viene.|Tocca un oggetto nel frigo per una breve scheda: rarità, carica di caffeina, proteine, fattore sfizio e da dove viene.
Fingerabdruck|fingerprint|huella dactilar|impronta digitale
Biometrie|biometrics|biometría|biometria
Gerät|Device|Dispositivo|Dispositivo
Android-Handy|Android phone|Móvil Android|Telefono Android
Windows-PC|Windows PC|PC con Windows|PC Windows
Abgebrochen.|Cancelled.|Cancelado.|Annullato.
Entfernt|Removed|Eliminado|Rimosso
Dieses Gerät ist schon eingerichtet.|This device is already set up.|Este dispositivo ya está configurado.|Questo dispositivo è già configurato.
Melde dich ohne Passwort an: Dein Gerät prüft Gesicht, Fingerabdruck oder Geräte-Code. Dein Gesicht oder Fingerabdruck verlässt dabei nie das Gerät, StayOnTrack bekommt nur einen digitalen Schlüssel.|Sign in without a password: your device checks your face, fingerprint or device passcode. Your face or fingerprint never leaves the device; StayOnTrack only gets a digital key.|Inicia sesión sin contraseña: tu dispositivo comprueba tu cara, huella o código. Tu cara o huella nunca salen del dispositivo; StayOnTrack solo recibe una clave digital.|Accedi senza password: il dispositivo verifica volto, impronta o codice. Volto e impronta non lasciano mai il dispositivo; StayOnTrack riceve solo una chiave digitale.
Weiteres Gerät einrichten|Set up another device|Configurar otro dispositivo|Configura un altro dispositivo
Dieses Gerät einrichten|Set up this device|Configurar este dispositivo|Configura questo dispositivo
Auf diesem Gerät oder in diesem Browser nicht verfügbar. Richte es am besten direkt auf deinem Handy ein.|Not available on this device or in this browser. Best set it up directly on your phone.|No disponible en este dispositivo o navegador. Configúralo directamente en tu móvil.|Non disponibile su questo dispositivo o browser. Configuralo direttamente sul telefono.
Name für dieses Gerät|Name for this device|Nombre de este dispositivo|Nome di questo dispositivo
Die Anmeldung mit Biometrie hat nicht geklappt. Melde dich mit deinem Passwort an.|Signing in with biometrics didn't work. Sign in with your password.|El inicio de sesión biométrico no funcionó. Inicia sesión con tu contraseña.|L'accesso biometrico non è riuscito. Accedi con la password.
Du hast schon 10 Geräte eingerichtet. Entferne zuerst eines.|You've already set up 10 devices. Remove one first.|Ya has configurado 10 dispositivos. Elimina uno primero.|Hai già configurato 10 dispositivi. Rimuovine prima uno.
Das Gerät konnte nicht eingerichtet werden. Bitte noch einmal versuchen.|The device couldn't be set up. Please try again.|No se pudo configurar el dispositivo. Inténtalo de nuevo.|Non è stato possibile configurare il dispositivo. Riprova.
Anmeldung nicht möglich|Sign-in not possible|No es posible iniciar sesión|Accesso non possibile
Anmelden mit Biometrie|Biometric sign-in|Inicio de sesión biométrico|Accesso biometrico
Melde dich mit Face ID, Touch ID oder Fingerabdruck an statt mit Passwort. Einrichten unter Konto, direkt auf deinem Handy.|Sign in with Face ID, Touch ID or your fingerprint instead of a password. Set it up under Account, right on your phone.|Inicia sesión con Face ID, Touch ID o tu huella en lugar de la contraseña. Configúralo en Cuenta, directamente en tu móvil.|Accedi con Face ID, Touch ID o impronta invece della password. Configuralo in Account, direttamente sul telefono.
Neuer Startbildschirm|New start screen|Nueva pantalla de inicio|Nuova schermata iniziale
Beim Öffnen der App läuft der Punkt im Logo eine Runde auf seiner Bahn, dann öffnet sich die App kreisförmig aus dem Logo. Auf dem iPhone gibt es dafür jetzt auch ein passendes Startbild statt einer leeren Fläche.|When the app opens, the dot in the logo runs a lap on its track, then the app opens in a circle out of the logo. On the iPhone there's now a matching launch image instead of a blank screen.|Al abrir la app, el punto del logo da una vuelta a su pista y luego la app se abre en círculo desde el logo. En el iPhone ahora hay una imagen de inicio a juego en lugar de una pantalla vacía.|All'apertura dell'app il punto del logo fa un giro sulla sua pista, poi l'app si apre a cerchio dal logo. Su iPhone ora c'è un'immagine di avvio coordinata invece di una schermata vuota.
Zugestellt|Delivered|Entregado|Consegnato
Gesehen|Seen|Visto|Visualizzato
Gesehen im Chat|Seen in chat|Visto en el chat|Visualizzato in chat
Unter deiner letzten Nachricht siehst du jetzt „Zugestellt“ und, sobald dein Coach sie gelesen hat, „Gesehen“. Die Coach-Nachricht auf der Startseite verschwindet, sobald du den Chat geöffnet hast.|Under your latest message you now see "Delivered" and, once your coach has read it, "Seen". The coach's message on your home screen disappears once you've opened the chat.|Bajo tu último mensaje ahora ves "Entregado" y, cuando tu coach lo haya leído, "Visto". El mensaje del coach en tu inicio desaparece al abrir el chat.|Sotto il tuo ultimo messaggio ora vedi "Consegnato" e, quando il tuo coach l'ha letto, "Visualizzato". Il messaggio del coach nella home sparisce dopo aver aperto la chat.
Unter deiner letzten Nachricht an einen Klienten steht „Zugestellt“ bzw. „Gesehen“, sobald er den Chat geöffnet hat.|Under your latest message to a client it says "Delivered", or "Seen" once they've opened the chat.|Bajo tu último mensaje a un cliente aparece "Entregado", o "Visto" cuando haya abierto el chat.|Sotto il tuo ultimo messaggio a un cliente compare "Consegnato", oppure "Visualizzato" quando ha aperto la chat.
heute|today|hoy|oggi
gestern|yesterday|ayer|ieri
noch nie|never|nunca|mai
`;

  const DICT = new Map();
  for (const line of RAW.split('\n')) {
    const parts = line.split('|');
    if (parts.length !== 4) continue;
    DICT.set(parts[0].trim(), { en: parts[1].trim(), es: parts[2].trim(), it: parts[3].trim() });
  }

  // Units inside dynamic texts (lower case, differ from the stand-alone labels above)
  const UNITS = {
    Schritte: { en: 'steps', es: 'pasos', it: 'passi' },
    Tage: { en: 'days', es: 'días', it: 'giorni' },
    Nächte: { en: 'nights', es: 'noches', it: 'notti' },
    Trainings: { en: 'workouts', es: 'entrenos', it: 'allenamenti' },
    'kg bewegt': { en: 'kg moved', es: 'kg movidos', it: 'kg sollevati' },
    Bestleistungen: { en: 'personal bests', es: 'marcas personales', it: 'record personali' },
    'Check-ins': { en: 'check-ins', es: 'check-ins', it: 'check-in' },
    'Tage in Folge': { en: 'days in a row', es: 'días seguidos', it: 'giorni di fila' },
  };
  const W = (de, en, es, it) => ({ de, en, es, it });
  // names of the biometric check (sign-in with passkeys)
  const BIO = {
    en: { Fingerabdruck: 'fingerprint', Biometrie: 'biometrics' },
    es: { Fingerabdruck: 'huella dactilar', Biometrie: 'biometría' },
    it: { Fingerabdruck: 'impronta digitale', Biometrie: 'biometria' },
  };
  const word = (lang, key) => (lang === 'de' ? key : (UNITS[key] || DICT.get(key) || {})[lang] || key);
  // (translate() is hoisted below and also handles patterns for longer parts)
  // Dynamic texts: [pattern, { en, es, it } as functions of the match]
  const PATTERNS = [
    [/^(\d+) von (\d+) eingetragen$/, W(0, (m) => `${m[1]} of ${m[2]} logged`, (m) => `${m[1]} de ${m[2]} registrados`, (m) => `${m[1]} di ${m[2]} registrati`)],
    [/^vor (\d+) Tagen$/, W(0, (m) => `${m[1]} days ago`, (m) => `hace ${m[1]} días`, (m) => `${m[1]} giorni fa`)],
    [/^(\d+) Tage in Folge eingetragen$/, W(0, (m) => `${m[1]} days logged in a row`, (m) => `${m[1]} días seguidos registrados`, (m) => `${m[1]} giorni di fila registrati`)],
    [/^Tag (\d+)$/, W(0, (m) => `Day ${m[1]}`, (m) => `Día ${m[1]}`, (m) => `Giorno ${m[1]}`)],
    [/^(\d+) Übungen$/, W(0, (m) => `${m[1]} exercises`, (m) => `${m[1]} ejercicios`, (m) => `${m[1]} esercizi`)],
    [/^Anleitung: (.+)$/, W(0, (m) => `How to: ${m[1]}`, (m) => `Cómo se hace: ${m[1]}`, (m) => `Come si fa: ${m[1]}`)],
    [/^Bitte beantworten: (.+)$/, W(0, (m, l) => `Please answer: ${translate(m[1])}`, (m) => `Responde, por favor: ${translate(m[1])}`, (m) => `Rispondi, per favore: ${translate(m[1])}`)],
    [/^Ziel ([^·]+)$/, W(0, (m) => `Target ${m[1]}`, (m) => `Objetivo ${m[1]}`, (m) => `Obiettivo ${m[1]}`)],
    [/^Ideal: (.+) Tage$/, W(0, (m) => `Ideal: ${m[1].replace('oder', 'or')} days`, (m) => `Ideal: ${m[1].replace('oder', 'o')} días`, (m) => `Ideale: ${m[1].replace('oder', 'o')} giorni`)],
    [/^Ein Split mit „Passt“ ist für (\d+) Trainingstage gedacht\. (.*)$/, W(0, (m) => `A split marked “Fits” is made for ${m[1]} training days. You get a standard plan with exercises, sets and reps.`, (m) => `Un split con “Encaja” está pensado para ${m[1]} días. Recibes un plan estándar con ejercicios, series y repeticiones.`, (m) => `Uno split con “Adatto” è pensato per ${m[1]} giorni. Ricevi un piano standard con esercizi, serie e ripetizioni.`)],
    [/^(.+?) Insgesamt ([\d.]+) Schritte gehen$/, null],
    [/^([\d.,]+(?: t)?) von ([\d.,]+(?: t)?) (.+)$/, W(0, (m, l) => `${m[1]} of ${m[2]} ${word(l, m[3])}`, (m, l) => `${m[1]} de ${m[2]} ${word(l, m[3])}`, (m, l) => `${m[1]} di ${m[2]} ${word(l, m[3])}`)],
    [/^✓ Erreicht am (.+)$/, W(0, (m) => `✓ Reached on ${m[1]}`, (m) => `✓ Logrado el ${m[1]}`, (m) => `✓ Raggiunto il ${m[1]}`)],
    [/^(\d+) Tage in Folge etwas eintragen$/, W(0, (m) => `Log something ${m[1]} days in a row`, (m) => `Registra algo ${m[1]} días seguidos`, (m) => `Registra qualcosa ${m[1]} giorni di fila`)],
    [/^Insgesamt ([\d.]+) Schritte gehen$/, W(0, (m) => `Walk ${m[1]} steps in total`, (m) => `Camina ${m[1]} pasos en total`, (m) => `Cammina ${m[1]} passi in totale`)],
    [/^An (\d+) Tagen dein Schrittziel \((.+)\) schaffen$/, W(0, (m) => `Hit your step goal (${m[2]}) on ${m[1]} days`, (m) => `Cumple tu objetivo de pasos (${m[2]}) ${m[1]} días`, (m) => `Raggiungi l'obiettivo passi (${m[2]}) per ${m[1]} giorni`)],
    [/^In (\d+) Nächten dein Schlafziel \((.+)\) erreichen$/, W(0, (m) => `Reach your sleep goal (${m[2]}) on ${m[1]} nights`, (m) => `Alcanza tu objetivo de sueño (${m[2]}) ${m[1]} noches`, (m) => `Raggiungi l'obiettivo di sonno (${m[2]}) per ${m[1]} notti`)],
    [/^An (\d+) Tagen dein Gewicht eintragen$/, W(0, (m) => `Log your weight on ${m[1]} days`, (m) => `Registra tu peso ${m[1]} días`, (m) => `Registra il peso per ${m[1]} giorni`)],
    [/^An (\d+) Tagen deine Kalorien einhalten$/, W(0, (m) => `Stay on your calories on ${m[1]} days`, (m) => `Cumple tus calorías ${m[1]} días`, (m) => `Rispetta le calorie per ${m[1]} giorni`)],
    [/^(\d+) Trainings absolvieren$/, W(0, (m) => `Complete ${m[1]} workouts`, (m) => `Completa ${m[1]} entrenos`, (m) => `Completa ${m[1]} allenamenti`)],
    [/^Insgesamt ([\d.,]+) Tonnen bewegen \(Gewicht × Wiederholungen\)$/, W(0, (m) => `Move ${m[1]} tonnes in total (weight × reps)`, (m) => `Mueve ${m[1]} toneladas en total (peso × reps)`, (m) => `Solleva ${m[1]} tonnellate in totale (peso × rip.)`)],
    [/^(\d+)× eine neue Bestleistung bei einer Übung aufstellen$/, W(0, (m) => `Set a new personal best ${m[1]} times`, (m) => `Logra una nueva marca personal ${m[1]} veces`, (m) => `Stabilisci un nuovo record ${m[1]} volte`)],
    [/^(\d+) Check-ins deines Coaches annehmen$/, W(0, (m) => `Accept ${m[1]} check-ins from your coach`, (m) => `Acepta ${m[1]} check-ins de tu coach`, (m) => `Accetta ${m[1]} check-in del coach`)],
    [/^Gerade (\d+) Tage? in Folge$/, W(0, (m) => `${m[1]} in a row right now`, (m) => `${m[1]} seguidos ahora mismo`, (m) => `${m[1]} di fila ora`)],
    [/^([\d.,]+(?: t)?) (Tage in Folge|Schritte|Tage|Nächte|Trainings|kg bewegt|Bestleistungen|Check-ins)( \(Rekord\))?$/, W(0, (m, l) => `${m[1]} ${word(l, m[2])}${m[3] ? ({ en: ' (record)', es: ' (récord)', it: ' (record)' })[l] : ''}`, (m, l) => `${m[1]} ${word(l, m[2])}${m[3] ? ' (récord)' : ''}`, (m, l) => `${m[1]} ${word(l, m[2])}${m[3] ? ' (record)' : ''}`)],
    [/^Aus deinem Kühlschrank genommen: (.+) – die Medaille dafür ist durch die Korrektur weggefallen\.$/, W(0, (m) => `Taken out of your fridge: ${m[1]} – the medal for it was lost through the correction.`, (m) => `Retirado de tu nevera: ${m[1]} – la medalla se perdió con la corrección.`, (m) => `Tolto dal tuo frigo: ${m[1]} – la medaglia è venuta meno con la correzione.`)],
    [/^(\d+) Getränke? · Testmodus: alles gratis$/, W(0, (m) => `${m[1]} drink${m[1] === '1' ? '' : 's'} · test mode: everything free`, (m) => `${m[1]} bebida${m[1] === '1' ? '' : 's'} · modo de prueba: todo gratis`, (m) => `${m[1]} bevand${m[1] === '1' ? 'a' : 'e'} · modalità prova: tutto gratis`)],
    [/^(\d+) Getränke? im Test-Kühlschrank$/, W(0, (m) => `${m[1]} drink${m[1] === '1' ? '' : 's'} in the test fridge`, (m) => `${m[1]} bebida${m[1] === '1' ? '' : 's'} en la nevera de prueba`, (m) => `${m[1]} bevand${m[1] === '1' ? 'a' : 'e'} nel frigo di prova`)],
    [/^(.+) ist ausverkauft – steht schon in deinem Kühlschrank\.$/, W(0, (m) => `${m[1]} is sold out – it is already in your fridge.`, (m) => `${m[1]} está agotado – ya está en tu nevera.`, (m) => `${m[1]} è esaurito – è già nel tuo frigo.`)],
    [/^Noch ([\d.,]+) kcal$/, W(0, (m) => `${m[1]} kcal left`, (m) => `Quedan ${m[1]} kcal`, (m) => `Ancora ${m[1]} kcal`)],
    [/^([\d.,]+) kcal drüber$/, W(0, (m) => `${m[1]} kcal over`, (m) => `${m[1]} kcal de más`, (m) => `${m[1]} kcal in più`)],
    [/^Zu (Frühstück|Mittagessen|Abendessen|Snacks) hinzufügen$/, W(0, (m, l) => `Add to ${word(l, m[1]).toLowerCase()}`, (m, l) => `Añadir a ${word(l, m[1]).toLowerCase()}`, (m, l) => `Aggiungi a ${word(l, m[1]).toLowerCase()}`)],
    [/^Ergibt ([\d.,]+) kcal – Zielkalorien (.+)\.$/, W(0, (m) => `Adds up to ${m[1]} kcal – calorie target ${m[2]}.`, (m) => `Suma ${m[1]} kcal – objetivo ${m[2]}.`, (m) => `Fa ${m[1]} kcal – obiettivo ${m[2]}.`)],
    [/^Tag (\d+) von (\d+) · noch (\d+) Tage?$/, W(0, (m) => `Day ${m[1]} of ${m[2]} · ${m[3]} left`, (m) => `Día ${m[1]} de ${m[2]} · quedan ${m[3]}`, (m) => `Giorno ${m[1]} di ${m[2]} · ne mancano ${m[3]}`)],
    [/^Tag (\d+) von (\d+) · letzter Tag$/, W(0, (m) => `Day ${m[1]} of ${m[2]} · last day`, (m) => `Día ${m[1]} de ${m[2]} · último día`, (m) => `Giorno ${m[1]} di ${m[2]} · ultimo giorno`)],
    [/^(.+) führt$/, W(0, (m) => `${m[1]} is ahead`, (m) => `${m[1]} va ganando`, (m) => `${m[1]} è in vantaggio`)],
    [/^(.+) · (\d) Wochen?$/, null],
    [/^(\d+) Head2Head-Siege?$/, W(0, (m) => `${m[1]} Head2Head win${m[1] === '1' ? '' : 's'}`, (m) => `${m[1]} victoria${m[1] === '1' ? '' : 's'} Head2Head`, (m) => `${m[1]} vittori${m[1] === '1' ? 'a' : 'e'} Head2Head`)],
    [/^Der Code ist falsch oder abgelaufen\. Noch (\d) Versuche?\.$/, W(0, (m) => `The code is wrong or expired. ${m[1]} tries left.`, (m) => `Código incorrecto o caducado. Quedan ${m[1]} intentos.`, (m) => `Codice errato o scaduto. Ancora ${m[1]} tentativi.`)],
    [/^Per E-Mail an (.+)$/, W(0, (m) => `Email to ${m[1]}`, (m) => `Enviar a ${m[1]}`, (m) => `Invia a ${m[1]}`)],
    [/^(\d+) Tage Schritte · (\d+) Nächte Schlaf$/, W(0, (m) => `${m[1]} days of steps · ${m[2]} nights of sleep`, (m) => `${m[1]} días de pasos · ${m[2]} noches de sueño`, (m) => `${m[1]} giorni di passi · ${m[2]} notti di sonno`)],
    [/^Bis zu (\d) Medaillen für dein Profil – deine Head2Head-Gegner sehen sie\.$/, W(0, (m) => `Up to ${m[1]} medals for your profile – your Head2Head opponents see them.`, (m) => `Hasta ${m[1]} medallas para tu perfil – tus rivales de Head2Head las ven.`, (m) => `Fino a ${m[1]} medaglie per il profilo – i tuoi avversari Head2Head le vedono.`)],
    [/^Willkommen, (.+)!$/, W(0, (m) => `Welcome, ${m[1]}!`, (m) => `¡Bienvenido/a, ${m[1]}!`, (m) => `Benvenuto/a, ${m[1]}!`)],
    [/^Einladung von (.+)$/, W(0, (m) => `Invitation from ${m[1]}`, (m) => `Invitación de ${m[1]}`, (m) => `Invito da ${m[1]}`)],
    [/^Einladung für (.+)$/, W(0, (m) => `Invitation for ${m[1]}`, (m) => `Invitación para ${m[1]}`, (m) => `Invito per ${m[1]}`)],
    [/^(\d+) von (\d+) im grünen Bereich$/, W(0, (m) => `${m[1]} of ${m[2]} on track`, (m) => `${m[1]} de ${m[2]} en buen camino`, (m) => `${m[1]} di ${m[2]} in linea`)],
    [/^Alle (\d+) anzeigen$/, W(0, (m) => `Show all ${m[1]}`, (m) => `Mostrar los ${m[1]}`, (m) => `Mostra tutti i ${m[1]}`)],
    [/^Training läuft noch: (.+)$/, W(0, (m) => `Workout in progress: ${m[1]}`, (m) => `Entrenamiento en curso: ${m[1]}`, (m) => `Allenamento in corso: ${m[1]}`)],
    [/^Dein angefangenes Training „(.+)“ ist wieder da\.$/, W(0, (m) => `Your workout “${m[1]}” is back where you left it.`, (m) => `Tu entrenamiento «${m[1]}» está de vuelta.`, (m) => `Il tuo allenamento «${m[1]}» è di nuovo qui.`)],
    [/^(.+) pausieren$/, W(0, (m) => `Pause ${m[1]}`, (m) => `Pausar a ${m[1]}`, (m) => `Metti in pausa ${m[1]}`)],
    [/^(.+) ist pausiert$/, W(0, (m) => `${m[1]} is paused`, (m) => `${m[1]} está en pausa`, (m) => `${m[1]} è in pausa`)],
    [/^(.+) wurde gelöscht$/, W(0, (m) => `${m[1]} was deleted`, (m) => `${m[1]} ha sido eliminado`, (m) => `${m[1]} è stato eliminato`)],
    [/^· (\d+) pausiert$/, W(0, (m) => `· ${m[1]} paused`, (m) => `· ${m[1]} en pausa`, (m) => `· ${m[1]} in pausa`)],
    [/^Coaching pausiert bis (.+)$/, W(0, (m) => `Coaching paused until ${m[1]}`, (m) => `Coaching en pausa hasta ${m[1]}`, (m) => `Coaching in pausa fino al ${m[1]}`)],
    [/^Zum Bestätigen den Namen eintippen: (.+)$/, W(0, (m) => `Type the name to confirm: ${m[1]}`, (m) => `Escribe el nombre para confirmar: ${m[1]}`, (m) => `Digita il nome per confermare: ${m[1]}`)],
    [/^📈 (\d+) % mehr Gewicht bewegt als beim letzten Mal$/, W(0, (m) => `📈 ${m[1]} % more weight moved than last time`, (m) => `📈 ${m[1]} % más peso movido que la última vez`, (m) => `📈 ${m[1]} % di peso in più rispetto all'ultima volta`)],
    [/^(\d+) % weniger als beim letzten Mal – jeder Tag zählt\.$/, W(0, (m) => `${m[1]} % less than last time – every day counts.`, (m) => `${m[1]} % menos que la última vez: cada día cuenta.`, (m) => `${m[1]} % in meno dell'ultima volta: ogni giorno conta.`)],
    [/^Training #(\d+) · (.+)$/, W(0, (m) => `Workout #${m[1]} · ${m[2]}`, (m) => `Entrenamiento #${m[1]} · ${m[2]}`, (m) => `Allenamento #${m[1]} · ${m[2]}`)],
    [/^Dein (.+)-Rückblick ist da$/, W(0, (m) => `Your ${m[1]} recap is here`, (m) => `Tu resumen de ${m[1]} ya está aquí`, (m) => `Il tuo riepilogo di ${m[1]} è pronto`)],
    [/^Dein Typ im (.+)$/, W(0, (m) => `Your type in ${m[1]}`, (m) => `Tu tipo en ${m[1]}`, (m) => `Il tuo tipo a ${m[1]}`)],
    [/^(\d[\d.]*) gegessen · Ziel (.+)$/, W(0, (m) => `${m[1]} eaten · goal ${m[2]}`, (m) => `${m[1]} comidas · objetivo ${m[2]}`, (m) => `${m[1]} mangiate · obiettivo ${m[2]}`)],
    [/^Ø 7 Tage: (.+)$/, W(0, (m) => `7-day avg: ${m[1]}`, (m) => `Media 7 días: ${m[1]}`, (m) => `Media 7 giorni: ${m[1]}`)],
    [/^Aktuell (.+) kg · noch (.+) kg$/, W(0, (m) => `Now ${m[1]} kg · ${m[2]} kg to go`, (m) => `Ahora ${m[1]} kg · faltan ${m[2]} kg`, (m) => `Ora ${m[1]} kg · mancano ${m[2]} kg`)],
    [/^Die Ziele legt dein Coach mit dir fest – zuletzt angepasst am (.+)\.$/, W(0, (m) => `Your coach sets the goals with you – last changed on ${m[1]}.`, (m) => `Tu coach fija los objetivos contigo; último cambio el ${m[1]}.`, (m) => `Il tuo coach definisce gli obiettivi con te – ultima modifica il ${m[1]}.`)],
    [/^Gewicht im Wochenschnitt ([+−])(.+) kg \(([+−])(.+) %\) – genau in Richtung Ziel$/, W(0, (m) => `Weekly average weight ${m[1]}${m[2]} kg (${m[3]}${m[4]} %) – right on track`, (m) => `Peso medio semanal ${m[1]}${m[2]} kg (${m[3]}${m[4]} %): justo hacia tu objetivo`, (m) => `Peso medio settimanale ${m[1]}${m[2]} kg (${m[3]}${m[4]} %) – proprio verso l'obiettivo`)],
    [/^Schrittziel an (\d+) von 7 Tagen erreicht$/, W(0, (m) => `Step goal reached on ${m[1]} of 7 days`, (m) => `Objetivo de pasos alcanzado ${m[1]} de 7 días`, (m) => `Obiettivo passi raggiunto ${m[1]} giorni su 7`)],
    [/^Schlafziel in (\d+) von 7 Nächten erreicht$/, W(0, (m) => `Sleep goal reached ${m[1]} of 7 nights`, (m) => `Objetivo de sueño alcanzado ${m[1]} de 7 noches`, (m) => `Obiettivo sonno raggiunto ${m[1]} notti su 7`)],
    [/^Danke, (.+)!$/, W(0, (m) => `Thank you, ${m[1]}!`, (m) => `¡Gracias, ${m[1]}!`, (m) => `Grazie, ${m[1]}!`)],
    [/^Der Code stimmt nicht\. Noch (\d+) (Versuch|Versuche)\.$/, W(0, (m) => `Wrong code. ${m[1]} ${m[1] === '1' ? 'try' : 'tries'} left.`, (m) => `Código incorrecto. Quedan ${m[1]} intentos.`, (m) => `Codice errato. Ancora ${m[1]} tentativi.`)],
    [/^📴 Offline(?: · Stand (\d{1,2}:\d{2}))?(?: · (\d+) (?:Eintrag wartet|Einträge warten) auf Netz)?$/, W(0, (m) => `📴 Offline${m[1] ? ` · as of ${m[1]}` : ''}${m[2] ? ` · ${m[2]} waiting for network` : ''}`, (m) => `📴 Sin conexión${m[1] ? ` · datos de las ${m[1]}` : ''}${m[2] ? ` · ${m[2]} pendientes` : ''}`, (m) => `📴 Offline${m[1] ? ` · dati delle ${m[1]}` : ''}${m[2] ? ` · ${m[2]} in attesa` : ''}`)],
    [/^✓ (\d+) Offline-Einträge? gespeichert$/, W(0, (m) => `✓ ${m[1]} offline ${m[1] === '1' ? 'entry' : 'entries'} saved`, (m) => `✓ ${m[1]} registros sin conexión guardados`, (m) => `✓ ${m[1]} voci offline salvate`)],
    [/^✓ Du hast für „(.+)“ gestimmt$/, W(0, (m) => `✓ You voted for “${m[1]}”`, (m) => `✓ Votaste por «${m[1]}»`, (m) => `✓ Hai votato per «${m[1]}»`)],
    [/^Für „(.+)“ stimmen$/, W(0, (m) => `Vote for “${m[1]}”`, (m) => `Votar por «${m[1]}»`, (m) => `Vota per «${m[1]}»`)],
    [/^(\d+) von (\d+) haben abgestimmt$/, W(0, (m) => `${m[1]} of ${m[2]} have voted`, (m) => `${m[1]} de ${m[2]} han votado`, (m) => `${m[1]} di ${m[2]} hanno votato`)],
    [/^(\d+) Lebensmittel · (.+) kcal übernehmen$/, W(0, (m) => `Copy ${m[1]} foods · ${m[2]} kcal`, (m) => `Copiar ${m[1]} alimentos · ${m[2]} kcal`, (m) => `Copia ${m[1]} alimenti · ${m[2]} kcal`)],
    [/^(\d+) Lebensmittel · (.+)$/, W(0, (m) => `${m[1]} foods · ${m[2]}`, (m) => `${m[1]} alimentos · ${m[2]}`, (m) => `${m[1]} alimenti · ${m[2]}`)],
    [/^Tür (\d+) wartet auf dich$/, W(0, (m) => `Door ${m[1]} is waiting for you`, (m) => `La puerta ${m[1]} te espera`, (m) => `La porta ${m[1]} ti aspetta`)],
    [/^(\d+) (Tür|Türen) zum Nachholen$/, W(0, (m) => `${m[1]} ${m[1] === '1' ? 'door' : 'doors'} to catch up`, (m) => `${m[1]} ${m[1] === '1' ? 'puerta' : 'puertas'} por recuperar`, (m) => `${m[1]} ${m[1] === '1' ? 'porta' : 'porte'} da recuperare`)],
    [/^(\d+) von (\d+) Türen offen$/, W(0, (m) => `${m[1]} of ${m[2]} doors open`, (m) => `${m[1]} de ${m[2]} puertas abiertas`, (m) => `${m[1]} di ${m[2]} porte aperte`)],
    [/^(\d+) von (\d+) Türen offen · (\d+) Token gesammelt$/, W(0, (m) => `${m[1]} of ${m[2]} doors open · ${m[3]} tokens collected`, (m) => `${m[1]} de ${m[2]} puertas abiertas · ${m[3]} tokens reunidos`, (m) => `${m[1]} di ${m[2]} porte aperte · ${m[3]} token raccolti`)],
    [/^Tür (\d+) · (.+)$/, W(0, (m) => `Door ${m[1]} · ${m[2]}`, (m) => `Puerta ${m[1]} · ${m[2]}`, (m) => `Porta ${m[1]} · ${m[2]}`)],
    [/^Noch (\d+) (Tag|Tage) bis Tür (\d+)\.$/, W(0, (m) => `${m[1]} more ${m[1] === '1' ? 'day' : 'days'} until door ${m[3]}.`, (m) => `Faltan ${m[1]} ${m[1] === '1' ? 'día' : 'días'} para la puerta ${m[3]}.`, (m) => `Ancora ${m[1]} ${m[1] === '1' ? 'giorno' : 'giorni'} alla porta ${m[3]}.`)],
    [/^\+(\d+) Token$/, W(0, (m) => `+${m[1]} tokens`, (m) => `+${m[1]} tokens`, (m) => `+${m[1]} token`)],
    [/^Stufe (\d+) von (\d+)$/, W(0, (m) => `Level ${m[1]} of ${m[2]}`, (m) => `Nivel ${m[1]} de ${m[2]}`, (m) => `Livello ${m[1]} di ${m[2]}`)],
    [/^Im Shop für (\d+) Token$/, W(0, (m) => `In the shop for ${m[1]} tokens`, (m) => `En la tienda por ${m[1]} tokens`, (m) => `Nel negozio per ${m[1]} token`)],
    [/^(\d) von 5$/, W(0, (m) => `${m[1]} of 5`, (m) => `${m[1]} de 5`, (m) => `${m[1]} su 5`)],
    [/^Mit (Face ID|Touch ID|Fingerabdruck|Windows Hello|Biometrie) anmelden$/, W(0, (m) => `Sign in with ${BIO.en[m[1]] || m[1]}`, (m) => `Entrar con ${BIO.es[m[1]] || m[1]}`, (m) => `Accedi con ${BIO.it[m[1]] || m[1]}`)],
    [/^👆 Anmelden mit (.+)$/, W(0, (m) => `👆 Sign in with ${BIO.en[m[1]] || m[1]}`, (m) => `👆 Entrar con ${BIO.es[m[1]] || m[1]}`, (m) => `👆 Accedi con ${BIO.it[m[1]] || m[1]}`)],
    [/^Anmelden mit (Face ID|Touch ID|Fingerabdruck|Windows Hello|Biometrie)$/, W(0, (m) => `Sign in with ${BIO.en[m[1]] || m[1]}`, (m) => `Entrar con ${BIO.es[m[1]] || m[1]}`, (m) => `Accedi con ${BIO.it[m[1]] || m[1]}`)],
    [/^Zur Sicherheit noch einmal dein Passwort\. Danach fragt dein Gerät nach (.+)\.$/, W(0, (m) => `For security, your password once more. Then your device asks for ${BIO.en[m[1]] || m[1]}.`, (m) => `Por seguridad, tu contraseña otra vez. Después tu dispositivo pedirá ${BIO.es[m[1]] || m[1]}.`, (m) => `Per sicurezza, ancora la password. Poi il dispositivo chiederà ${BIO.it[m[1]] || m[1]}.`)],
    [/^Fertig: Ab jetzt meldest du dich mit (.+) an\.$/, W(0, (m) => `Done: from now on you sign in with ${BIO.en[m[1]] || m[1]}.`, (m) => `Listo: a partir de ahora entras con ${BIO.es[m[1]] || m[1]}.`, (m) => `Fatto: d'ora in poi accedi con ${BIO.it[m[1]] || m[1]}.`)],
    [/^(.+) hat gerade nicht geklappt\. Bitte noch einmal versuchen\.$/, W(0, (m) => `${BIO.en[m[1]] || m[1]} didn't work just now. Please try again.`, (m) => `${BIO.es[m[1]] || m[1]} no ha funcionado. Inténtalo de nuevo.`, (m) => `${BIO.it[m[1]] || m[1]} non ha funzionato. Riprova.`)],
    [/^Eingerichtet am ([\d.]+)( · zuletzt genutzt am ([\d.]+))?$/, W(0, (m) => `Set up on ${m[1]}${m[3] ? ` · last used on ${m[3]}` : ''}`, (m) => `Configurado el ${m[1]}${m[3] ? ` · último uso el ${m[3]}` : ''}`, (m) => `Configurato il ${m[1]}${m[3] ? ` · ultimo uso il ${m[3]}` : ''}`)],
    [/^Gesehen vor (\d+) Min\.$/, W(0, (m) => `Seen ${m[1]} min ago`, (m) => `Visto hace ${m[1]} min`, (m) => `Visualizzato ${m[1]} min fa`)],
    [/^Gesehen um (.+)$/, W(0, (m) => `Seen at ${m[1]}`, (m) => `Visto a las ${m[1]}`, (m) => `Visualizzato alle ${m[1]}`)],
    [/^Gesehen gestern um (.+)$/, W(0, (m) => `Seen yesterday at ${m[1]}`, (m) => `Visto ayer a las ${m[1]}`, (m) => `Visualizzato ieri alle ${m[1]}`)],
    [/^Gesehen am (.+)$/, W(0, (m) => `Seen on ${m[1]}`, (m) => `Visto el ${m[1]}`, (m) => `Visualizzato il ${m[1]}`)],
    [/^Noch (\d+) Token$/, W(0, (m) => `${m[1]} more tokens`, (m) => `Faltan ${m[1]} tokens`, (m) => `Ancora ${m[1]} token`)],
    [/^(\d+) Token verdient$/, W(0, (m) => `${m[1]} tokens earned`, (m) => `${m[1]} tokens ganados`, (m) => `${m[1]} token guadagnati`)],
    [/^\(je (\d) Token\)$/, W(0, (m) => `(${m[1]} token${m[1] === '1' ? '' : 's'} each)`, (m) => `(${m[1]} token${m[1] === '1' ? '' : 's'} c/u)`, (m) => `(${m[1]} token l'una)`)],
    [/^(\d+) Updates seit deinem letzten Besuch$/, W(0, (m) => `${m[1]} updates since your last visit`, (m) => `${m[1]} actualizaciones desde tu última visita`, (m) => `${m[1]} aggiornamenti dalla tua ultima visita`)],
    [/^(\d+) (Dosen?) · (\d+) Token übrig$/, W(0, (m) => `${m[1]} can${m[1] === '1' ? '' : 's'} · ${m[3]} tokens left`, (m) => `${m[1]} lata${m[1] === '1' ? '' : 's'} · quedan ${m[3]} tokens`, (m) => `${m[1]} lattin${m[1] === '1' ? 'a' : 'e'} · ${m[3]} token rimasti`)],
    [/^Noch (\d+) Medaillen?$/, W(0, (m) => `${m[1]} more medal${m[1] === '1' ? '' : 's'}`, (m) => `Faltan ${m[1]} medalla${m[1] === '1' ? '' : 's'}`, (m) => `Ancora ${m[1]} medagli${m[1] === '1' ? 'a' : 'e'}`)],
    [/^(\d+) verdient · (\d+) ausgegeben$/, W(0, (m) => `${m[1]} earned · ${m[2]} spent`, (m) => `${m[1]} ganadas · ${m[2]} gastadas`, (m) => `${m[1]} guadagnate · ${m[2]} spese`)],
    [/^(\d+) (Dosen?) · (\d+) (Medaillen?) übrig$/, W(0, (m) => `${m[1]} can${m[1] === '1' ? '' : 's'} · ${m[3]} medal${m[3] === '1' ? '' : 's'} left`, (m) => `${m[1]} lata${m[1] === '1' ? '' : 's'} · quedan ${m[3]} medalla${m[3] === '1' ? '' : 's'}`, (m) => `${m[1]} lattin${m[1] === '1' ? 'a' : 'e'} · ${m[3]} medagli${m[3] === '1' ? 'a' : 'e'} rimast${m[3] === '1' ? 'a' : 'e'}`)],
    [/^(Bronze|Silber|Gold): (.+) – (erreicht|(\d+) % geschafft)$/, null],
    [/^(\d+) (Gold|Silber|Bronze)$/, W(0, (m, l) => `${m[1]} ${word(l, m[2])}`, (m, l) => `${m[1]} ${word(l, m[2])}`, (m, l) => `${m[1]} ${word(l, m[2])}`)],
    [/^(.+) (Bronze|Silber|Gold)$/, W(0, (m, l) => `${word(l, m[1])} ${word(l, m[2])}`, (m, l) => `${word(l, m[1])} ${word(l, m[2])}`, (m, l) => `${word(l, m[1])} ${word(l, m[2])}`)],
    [/^noch ([\d.,]+(?: t)?) (.+)$/, W(0, (m, l) => `${m[1]} ${word(l, m[2])} to go`, (m, l) => `faltan ${m[1]} ${word(l, m[2])}`, (m, l) => `mancano ${m[1]} ${word(l, m[2])}`)],
    [/^(\d+) Tage pro Woche$/, W(0, (m) => `${m[1]} days per week`, (m) => `${m[1]} días por semana`, (m) => `${m[1]} giorni a settimana`)],
    [/^zuletzt ([^·]+)$/, W(0, (m, l) => `last ${word(l, m[1])}`, (m, l) => `último ${word(l, m[1])}`, (m, l) => `ultimo ${word(l, m[1])}`)],
    [/^letzter Eintrag (.+)$/, W(0, (m, l) => `last entry ${word(l, m[1])}`, (m, l) => `último registro ${word(l, m[1])}`, (m, l) => `ultima registrazione ${word(l, m[1])}`)],
    [/^in (\d+) Tagen$/, W(0, (m) => `in ${m[1]} days`, (m) => `en ${m[1]} días`, (m) => `in ${m[1]} giorni`)],
    [/^noch ([^·]+) bis ([^·]+)$/, W(0, (m) => `${m[1]} to go to ${m[2]}`, (m) => `faltan ${m[1]} hasta ${m[2]}`, (m) => `mancano ${m[1]} a ${m[2]}`)],
    [/^Ziel (.+) · (.+)$/, null],
  ];

  let lang = 'de';
  const origText = new WeakMap();
  const origAttr = new WeakMap();
  const ATTRS = ['placeholder', 'aria-label', 'title'];
  let busy = false;

  function translate(text) {
    if (lang === 'de') return text;
    const key = text.replace(/\s+/g, ' ').trim();
    if (!key || !/[A-Za-zÄÖÜäöüß]/.test(key)) return text;
    let out = DICT.has(key) ? DICT.get(key)[lang] : null;
    if (out === null) {
      for (const [re, fns] of PATTERNS) {
        if (!fns) continue;
        const m = key.match(re);
        if (m) {
          out = fns[lang](m, lang);
          break;
        }
      }
    }
    if ((out === null || out === undefined) && key.startsWith('· ')) {
      const rest = translate(key.slice(2));
      if (rest !== key.slice(2)) out = `· ${rest}`;
    }
    if ((out === null || out === undefined) && key.includes(' · ')) {
      // composed texts: translate each "·"-separated part on its own
      const parts = key.split(' · ').map((part) => translate(part));
      if (parts.join(' · ') !== key) out = parts.join(' · ');
    }
    if (out === null || out === undefined) return text;
    const lead = text.match(/^\s*/)[0];
    const trail = text.match(/\s*$/)[0];
    return lead + out + trail;
  }

  const skip = (el) => el && el.closest && el.closest('script, style, [data-no-i18n], textarea, .chat-log, [contenteditable]');

  function doText(node) {
    if (skip(node.parentElement)) return;
    if (!origText.has(node)) origText.set(node, node.nodeValue);
    const want = translate(origText.get(node));
    if (node.nodeValue !== want) node.nodeValue = want;
  }
  function doEl(el) {
    if (skip(el)) return;
    let o = origAttr.get(el);
    for (const a of ATTRS) {
      if (!el.hasAttribute(a)) continue;
      if (!o) { o = {}; origAttr.set(el, o); }
      if (!(a in o)) o[a] = el.getAttribute(a);
      const want = translate(o[a]);
      if (el.getAttribute(a) !== want) el.setAttribute(a, want);
    }
  }
  function walk(root) {
    if (root.nodeType === 3) return doText(root);
    if (root.nodeType !== 1) return;
    doEl(root);
    const it = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n;
    while ((n = it.nextNode())) n.nodeType === 3 ? doText(n) : doEl(n);
  }
  let observer = null;
  function run(fn) {
    busy = true;
    try {
      fn();
    } finally {
      if (observer) observer.takeRecords(); // drop the mutations we just made ourselves
      busy = false;
    }
  }

  observer = new MutationObserver((list) => {
    if (busy) return;
    run(() => {
      for (const m of list) {
        if (m.type === 'characterData') {
          origText.set(m.target, m.target.nodeValue); // the app changed this text: it is the new original
          doText(m.target);
        } else if (m.type === 'attributes') {
          const o = origAttr.get(m.target);
          if (o) o[m.attributeName] = m.target.getAttribute(m.attributeName);
          doEl(m.target);
        } else {
          m.addedNodes.forEach(walk);
        }
      }
    });
  });

  function setLang(l) {
    lang = LANGS.includes(l) ? l : 'de';
    document.documentElement.lang = lang;
    run(() => walk(document.body));
  }

  function start() {
    observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    if (lang !== 'de') run(() => walk(document.body));
  }

  window.I18N = {
    setLang,
    t: translate,
    get lang() { return lang; },
    get locale() { return LOCALES[lang]; },
  };
  try {
    const p = JSON.parse(localStorage.getItem('sot-prefs') || '{}');
    if (LANGS.includes(p.lang)) lang = p.lang;
  } catch { /* ignore */ }
  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start);
})();
