/** "Nyt i appen" – nyeste først. `id` stiger (dato + løbenummer); nye punkter vises én gang efter en opdatering. */
export const CHANGELOG: { id: string; date: string; title: string; items: string[] }[] = [
  { id: "2027-01-08-2", date: "2027-01-08", title: "Find bedste køb nu", items: [
    "Ny knap øverst på Aktier: appen scanner aktierne, lader AI'en lave den fulde analyse på de 3 stærkeste og viser den, der står stærkest lige nu – med købszone og begrundelse. Er der ingen klare køb, siger den det.",
  ] },
  { id: "2027-01-08-1", date: "2027-01-08", title: "Grundigere aktieanalyse", items: [
    "Investeringscasen: AI'en skriver nu tesen bag vurderingen, tre kursscenarier om 12 måneder (dårligt, basis, godt) med sandsynlighed, hvad der kan flytte kursen, og hvad der ville ændre vurderingen.",
    "Regnskab har fået Kvalitet og aktionærafkast (bruttomargin, ROIC, ROE, udbytte, tilbagekøb og Piotroski F-score) og \"Er aktien dyr?\" med P/E og P/S mod aktiens eget leje og et omvendt DCF, der viser hvilken vækst kursen forudsætter.",
    "Teknisk har fået Risiko og afkast over tid: udsving, største fald, beta og afkast mod C25/S&P 500 samt årligt afkast over 3, 5 og 10 år.",
    "Rettet: omsætningen fra Yahoo var forkert for enkelte aktier (fx Novo Nordisk), så P/S og marginer nu er retvisende.",
  ] },
  { id: "2027-01-07-1", date: "2027-01-07", title: "Krypto under Aktier", items: [
    "Aktier har fået et Krypto-afsnit med Bitcoin, Ethereum, Solana, XRP, BNB og Dogecoin – med graf, mønstre og score som aktierne.",
    "Søg efter en kryptovaluta (fx \"bitcoin\") og markér den som Ejer, Watchlist eller Stjerne – kursalarmer virker også.",
    "\"Find aktier\" har en Krypto-liste med de ca. 35 største, og den fulde analyse forstår, at krypto ikke har regnskab (\"Om projektet\" i stedet for \"Om virksomheden\").",
  ] },
  { id: "2027-01-06-1", date: "2027-01-06", title: "Pris pr. m² og kommuner", items: [
    "Boligpriser viser nu også pris pr. m² (Finans Danmark) – både i kortene og som graf, når du trykker på et.",
    "Du kan nu vælge din egen kommune under \"Tilføj område eller boligtype\" og følge m²-prisen og stigningen dér.",
  ] },
  { id: "2027-01-05-1", date: "2027-01-05", title: "Samfundsøkonomi og nyt ikon", items: [
    "Tryk på et nøgletal øverst på Samfundsøkonomi for at se en stor graf (1, 3 eller 5 år), laveste/højeste værdi, om tallet er ekstraordinært højt eller lavt – og hvad du skal være obs på.",
    "Boligpriser rundt i landet: gennemsnitspris og stigning for huse, ejerlejligheder og sommerhuse i alle landsdele og regioner. Tilføj dine egne og sammenlign dem i én graf.",
    "Nyt, glødende app-ikon – og tryk på \"BudgetBunkeren\" i hjørnet for at komme tilbage til forsiden.",
  ] },
  { id: "2027-01-04-1", date: "2027-01-04", title: "Ejer, Watchlist og Stjerne", items: [
    "Markér aktier på tre måder: Ejer (dine egne aktier), Watchlist (kursalarmer) og Stjerne (står øverst i dit overblik). Knapperne findes i aktiens vindue og på analysen.",
    "Ejede aktier får hver lørdag en kort AI-rapport om, hvorvidt noget kritisk er på vej. Er det kritisk, får du besked. Rapporten kan slås fra pr. aktie.",
    "Aktieanalysen har fået \"Om virksomheden\": hvad de laver, hvad de gør godt, deres USP'er og konkurrenter.",
    "Søgning: tryk på en aktie for at se graf og info, og markér den direkte med Ejer, Watchlist eller Stjerne.",
    "Watchlist hedder nu \"Mine aktier\" med filtre for Ejede, Watchlist, Stjerne og Kritisk.",
  ] },
  { id: "2027-01-03-1", date: "2027-01-03", title: "Lettere at finde rundt", items: [
    "Overblik: \"Til rådighed\" står nu næsten øverst. Månedens tjek og Kom godt i gang fylder kun én linje og viser kun dit næste trin. Advarsler, lønningsdag og kommende regninger kommer før graferne.",
    "Periodevælgeren fylder én linje i stedet for to.",
    "Chatknappen gemmer sig, når du ruller ned, så den ikke dækker indhold – og kommer igen, når du ruller op.",
    "Aktier: søg og dine egne aktier står først, og \"Hold øje med\" viser de 8 vigtigste med \"Vis alle\".",
  ] },
  { id: "2027-01-02-2", date: "2027-01-02", title: "Ny opbygning af aktieanalysen", items: [
    "Analysen har faner: Overblik, Teknisk, Regnskab og Nyheder. Overblik viser vurderingen øverst – samlet score, anbefaling, konklusion og muligt købspunkt – og en knap til ny vurdering.",
    "Foreslåede alarmer vises nu altid som kort: købsniveau, RSI, MACD, kursmål og stop-loss med ét tryk for at aktivere. Har AI'en egne forslag, bruges de.",
    "Resten af vurderingen (risici, kort og lang sigt m.m.) er foldet sammen under \"Hele vurderingen\".",
  ] },
  { id: "2027-01-02-1", date: "2027-01-02", title: "Nyt, blødere design", items: [
    "Mere dybde og lys: svag grøn glød i baggrunden, kort der løfter sig, og \"Til rådighed\" har fået farveovergang som sidens blikfang.",
    "Bevægelse: sider og kort glider blødt ind, tal tæller op, og bjælker, søjler og cirkler vokser ind. Slået fra, hvis din telefon er sat til \"reducer bevægelse\".",
    "Bundmenuen har en glidende markering, beskeder popper op, tomme skærme er venligere, og ved login kan du vise adgangskoden.",
  ] },
  { id: "2026-12-31-3", date: "2026-12-31", title: "Rådgiveren finder aktier", items: [
    "Spørg rådgiveren fx \"Find aktier med teknisk score over 85 og en købsanbefaling\". Den gennemgår nattens scanning af ca. 700 aktier og dine AI-vurderinger.",
    "Mangler de bedste en frisk AI-vurdering, kan du lave den direkte i chatten med én knap – derefter svarer rådgiveren igen. Det er grundlag for at kigge nærmere, ikke personlig rådgivning.",
  ] },
  { id: "2026-12-31-2", date: "2026-12-31", title: "Aktier i hovedmenuen", items: [
    "Aktier har fået Planlægs plads i bundmenuen. Planlæg finder du nu under \"Mere\".",
  ] },
  { id: "2026-12-31-1", date: "2026-12-31", title: "Find aktier: natlig scanning af 700 aktier + volumen", items: [
    "Hver hverdagsaften scanner serveren ca. 700 aktier – hele S&P 500, Danmark, Norden og Europa – så Find aktier viser dem med det samme. Dagen efter henter den kun de nye kurser.",
    "Nyt filter: \"Høj volumen\" – aktier, der blev handlet mindst 1,5 gange så meget som normalt. Ofte et tegn på, at der sker noget.",
    "Volumen indgår også i den fulde analyse. Kræver en databaseopdatering (opdater.html); indtil da søger appen selv som før.",
  ] },
  { id: "2026-12-30-1", date: "2026-12-30", title: "Find aktier: flere aktier og bedre filtre", items: [
    "Find aktier gennemgår nu over 300 aktier – også danske mellemstore, flere nordiske, europæiske og amerikanske – plus Yahoos skiftende lister som \"Dagens vindere\" og \"Små vækstselskaber\".",
    "Filtrene viser antal, så du kan se, hvor mange der har fx 70+ eller er i optrend, før du vælger. Giver et filter ingen, står der hvorfor.",
    "\"Søg igen med nye kurser\" henter friske kurser, \"Vis flere\" viser flere resultater, og du kan skjule dem, du allerede følger.",
    "Du kan nu se, at der arbejdes: drejende ikon, når du søger, og trin og tid, mens AI laver den samlede vurdering.",
  ] },
  { id: "2026-12-29-2", date: "2026-12-29", title: "AI foreslår alarmer", items: [
    "Efter en fuld analyse foreslår AI 3-5 alarmer ud fra analysens niveauer og signaler – med begrundelse, formål og hvad alarmen ikke fanger.",
    "Ret tallene, aktivér dem én ad gangen eller \"Aktivér alle anbefalede alarmer\". Intet slås til af sig selv.",
    "Laver du en ny analyse af en aktie med alarmer, foreslår AI at beholde, justere eller fjerne dem – du godkender hver ændring. Du ser også, hvordan scoren har flyttet sig siden sidst.",
  ] },
  { id: "2026-12-29-1", date: "2026-12-29", title: "Watchlist med alarmer", items: [
    "Aktier → \"Watchlist og alarmer\": de aktier, du følger, med status (interessant, afventer køb, ejer), note, købspris, kursmål og stop-loss.",
    "Lav alarmer på kurs, RSI, MACD, glidende gennemsnit, Bollinger, trend, teknisk score og nyheder – også kombineret (OG/ELLER/mindst N), dagligt eller ugentligt, én gang eller hver gang.",
    "Serveren tjekker alarmerne efter børsernes lukning og sender en kort besked. Den holder også øje med store ændringer i den tekniske score, vigtige nyheder og nye regnskaber.",
    "Kræver en databaseopdatering (opdater.html). Beskederne slås til/fra under Notifikationer → Aktiealarmer.",
  ] },
  { id: "2026-12-28-1", date: "2026-12-28", title: "Score på aktielisten + Find aktier", items: [
    "Ny screener: Aktier → \"Find aktier\" gennemgår over 100 aktier i Danmark, Norden, Europa og USA (+ Yahoos lister som \"undervurderet vækst\") og viser dem med de højeste scorer – emner at kigge nærmere på.",
    "Hver aktie viser nu sin score i listen: samlet score, hvis du har lavet en fuld analyse – ellers den tekniske score ud fra kursen.",
    "Vælg \"Højeste score\" øverst under Aktier for at rangere dem med den bedste score først.",
  ] },
  { id: "2026-12-27-1", date: "2026-12-27", title: "Fuld aktieanalyse", items: [
    "Tryk på en aktie under Aktier → \"Fuld analyse\": teknisk analyse med SMA 50/200, EMA 20, RSI, MACD og Bollinger Bands – med grafer og point.",
    "Regnskab (omsætning, overskud, EBIT/EBITDA, cash flow, gæld), værdiansættelse (P/E, EV/EBITDA m.fl.) og de seneste nyheder med dato.",
    "\"Lav samlet vurdering\": AI giver point (0-100), anbefaling, kort/lang sigt, tre største risici, muligt købspunkt og hvor sikker den er – og advarer, hvis fx en stærk virksomhed er blevet for dyr.",
    "Dine analyser gemmes under Aktier, sorteret efter point, så du kan sammenligne. Det er beslutningsstøtte – ikke personlig rådgivning.",
  ] },
  { id: "2026-12-26-1", date: "2026-12-26", title: "Aktier – hold øje med", items: [
    "Mere → Aktier (eller fra Samfundsøkonomi): C25, store amerikanske og europæiske aktier med kurser fra Yahoo Finance.",
    "\"Hold øje med\" viser aktier, der lige nu gør noget usædvanligt – fx tæt på årets bund, stort fald fra toppen eller krydser 200-dages snittet. De nyeste øverst.",
    "Tryk på en aktie for graf, nøgletal og forklaring. Følg dine egne aktier med stjernen. Det er kursmønstre – ikke købsanbefalinger.",
  ] },
  { id: "2026-12-25-1", date: "2026-12-25", title: "Prognosen: rettet og forklaret", items: [
    "Fejl rettet: kategorier, du selv har gjort til faste udgifter, blev også talt med i \"variabelt forbrug\" – nu tæller de kun én gang.",
    "En første måned med halve data springes over i prognosen.",
    "Tryk på \"Variabelt forbrug\" i prognosen for at se, hvorfor tallet er som det er – med knapper til at rette årsagerne (engangskøb, fast udgift, manglende kategori) og mulighed for at bruge median i stedet for snit.",
  ] },
  { id: "2026-12-24-1", date: "2026-12-24", title: "Scan dine kvitteringer", items: [
    "Værktøjer → Kvitteringer: tag et billede af en kvittering, så læser AI varerne og fordeler dem på dine kategorier.",
    "Bankposteringen deles automatisk op – fx 137 kr. dagligvarer og 50 kr. husholdning fra samme Netto-tur.",
    "\"Hvad går pengene til\" viser dine indkøb pr. varegruppe: kød, slik, husholdning, personlig pleje og så videre.",
  ] },
  { id: "2026-12-23-1", date: "2026-12-23", title: "Rådgiveren altid ved hånden", items: [
    "Tryk på den runde chatknap nederst til venstre – så åbner rådgiveren i et lille vindue oven på den side, du står på.",
    "Samtalen er den samme som på Rådgiver-siden, og du kan åbne den i fuld størrelse med pilene øverst.",
  ] },
  { id: "2026-12-22-1", date: "2026-12-22", title: "Nye ikoner til kategorierne", items: [
    "Alle kategorier har fået appens egne, enkle ikoner i kategoriens farve – de vælges automatisk ud fra navnet.",
    "Vil du have et andet ikon, så tryk på blyanten ved kategorien under Budget og vælg et nyt.",
  ] },
  { id: "2026-12-21-1", date: "2026-12-21", title: "Mere AI, hvor det giver mening", items: [
    "Rådgiveren kender nu de nyeste renter, inflation og boligpriser – spørg fx \"Skal jeg binde renten på mit boliglån?\".",
    "Samfundsøkonomi: \"Forklar mig sammenhængen\" – AI skriver kort, hvordan tallene hænger sammen lige nu. Svaret gemmes, til der kommer nye tal.",
    "Værktøjer → Butikker → \"Pænere navne\": AI rydder op i kryptiske banktekster (fx \"DK NETS*WOLT 4471\" → \"Wolt\"). Du vælger selv, hvilke der gemmes.",
  ] },
  { id: "2026-12-20-1", date: "2026-12-20", title: "Samfundsøkonomi: ECB, USA og aktier", items: [
    "Nyt første led i kæden: ECB's rente og euro-inflationen ved siden af Nationalbanken og Danmark – plus Fed-renten og inflationen i USA.",
    "Nyt led \"Finansmarkederne\": tyske og amerikanske statsrenter, danske og amerikanske aktier, dollarkursen og om Fed strammer (QT) eller lemper (QE).",
    "\"Sådan går det\" øverst: en kort samlet vurdering af økonomien (grøn/gul/rød pr. område) med forklaring – lavet ud fra faste pejlemærker, ikke AI.",
    "Graferne er lettere at læse: årstal, hjælpelinjer med værdier og seneste tal under hver graf. Hold fingeren på en graf for at se tallene.",
  ] },
  { id: "2026-12-19-1", date: "2026-12-19", title: "Ny side: Samfundsøkonomi", items: [
    "Under Mere: renten, inflationen, boligpriserne i København, ledigheden m.m. – hentet direkte fra Danmarks Statistik og Nationalbanken.",
    "\"Hvad betyder det for dig\": din løn mod priserne, hvad +1 procentpoint i rente koster dig, og hvad inflationen tager af din opsparing.",
    "\"Kæden\" forklarer, hvordan renten breder sig fra Nationalbanken ud til lån, boliger, forbrug og job – med grafer for de seneste 5 år.",
  ] },
  { id: "2026-12-18-1", date: "2026-12-18", title: "Posteringer i nyt design", items: [
    "Posteringerne er delt op i dage med dagens sum – og ser mere ud som i en bank-app.",
    "\"Rediger\" er væk: tryk på ikonet for at skifte kategori, tryk på posteringen for detaljer (note, del op, slet), og hold fingeren på en postering for at vælge flere.",
    "Mangler kategori, Ryd op og regelforslag er samlet i én lille liste øverst – \"Til at ordne\".",
  ] },
  { id: "2026-12-17-1", date: "2026-12-17", title: "Hurtigt kontantkøb og vagt over regninger", items: [
    "Tryk på + øverst på Overblik for at taste et kontantkøb – dine mest brugte kategorier står klar som knapper.",
    "Ny besked (kan slås fra under Notifikationer): når en fast regning stiger, ikke kommer som den plejer, eller et nyt fast træk dukker op.",
    "Når du går tilbage i månederne, kan Indtægter, Udgifter, Sat til side og Engangskøb i \"Periodens resultat\" foldes ud – så kan du se, hvor pengene gik hen.",
    "Budget → Samlet viser nu periodens udgifter i alt, faste og variable.",
  ] },
  { id: "2026-12-16-1", date: "2026-12-16", title: "Budgetkonto og oprydning", items: [
    "Appen foreslår selv regninger, der kommer hvert kvartal, halve år eller år – ét tryk på \"Fordel\", så fordeles de over månederne.",
    "Budgetkonto (under Budget): hvor meget du skal overføre hver måned til de store regninger, og hvor meget der bør stå nu.",
    "Ryd op (under Posteringer): find dubletter og returvarer, og træk pengene tilbage fra købet med ét tryk.",
  ] },
  { id: "2026-12-15-1", date: "2026-12-15", title: "Regninger fordeles over hele året", items: [
    "Kvartals-, halvårs- og årsregninger fordeles nu jævnt over månederne i hele appen – budget, overblik, til rådighed, nøgletal og grafer. Kun listen under Posteringer viser den rigtige betaling.",
    "Rettet: ældre markeringer blev ikke altid genkendt, og \"Median faste udgifter\" kunne vise 0 kr.",
    "Forbrug gennem perioden: vælg \"Kun variable\" eller \"Alt forbrug\" øverst på kortet.",
  ] },
  { id: "2026-12-14-1", date: "2026-12-14", title: "Bestem selv dine faste udgifter", items: [
    "Nøgletal → Faste udgifter → \"Tilpas faste udgifter\": sæt flueben ved fx Husleje, så tæller hele kategorien altid med – også når bankteksten skifter.",
    "Fjern fluebenet ved betalinger, appen fejlagtigt har set som faste.",
    "Tryk på tallene i \"Til rådighed\" for at se, hvad de består af. Nøgletal viser nu også beløb.",
  ] },
  { id: "2026-12-13-1", date: "2026-12-13", title: "Nemmere at holde styr på det hele", items: [
    "Posteringer: stryg til venstre for at vælge kategori, til højre for engangskøb. Butiksnavne er gjort pænere – og kan rettes i detaljerne.",
    "Budget: forslag til beløb ud fra dit forbrug, \"Foreslå budgetter\" for alle på én gang, overfør det du ikke brugte til næste måned, samt skjul og slå kategorier sammen.",
    "Budgetgrupper: saml fx Mad, Café og Takeaway under \"Mad i alt\" (knappen Grupper under Budget).",
    "Kommende regninger: se hvad der trækkes de næste 30 dage – på Overblik og under Budget.",
    "Månedens tjek: i starten af hver måned guider appen dig igennem sidste måned på et minut.",
    "Dine indstillinger (forside, navne, grupper) følger nu med på alle dine enheder.",
  ] },
  { id: "2026-12-12-3", date: "2026-12-12", title: "Løn efter skat med dine fradrag", items: [
    "Skriv dine fradrag (kørsel, fagforening, renter …) i Løn efter skat – så kan du se, hvor meget de giver om måneden.",
    "Eller vælg \"Fra mit skattekort\" og skriv trækprocent og fradrag pr. måned – så regner appen som din arbejdsgiver.",
  ] },
  { id: "2026-12-12-2", date: "2026-12-12", title: "Flyt posteringer mellem budgetposter", items: [
    "Under Budget: tryk på en post, tryk på en postering, og vælg hvilken budgetpost den skal flyttes til. Sæt flueben for at flytte alle fra samme sted.",
    "Blyanten retter nu hele kategorien: navn, ikon, budget (måned/uge/år) – eller slet den.",
  ] },
  { id: "2026-12-12-1", date: "2026-12-12", title: "Få styr på kategorierne", items: [
    "Øverst under Posteringer vises de posteringer, der mangler kategori – én ad gangen med forslag. Ét tryk, så er den sorteret.",
    "Sæt flueben, så får lignende posteringer (og nye fremover) samme kategori.",
    "Overblik: tryk på gitter-knappen og træk kortene rundt direkte på siden. På computeren kan du også gøre kort bredere eller smallere (↔).",
  ] },
  { id: "2026-12-11-2", date: "2026-12-11", title: "Indret din forside", items: [
    "Tryk på gitter-knappen øverst på Overblik (eller \"Tilpas forsiden\" nederst) og træk kortene i den rækkefølge, du vil have dem.",
    "Skjul de kort, du ikke bruger, med øjet. Huslejen tæller nu også med under faste udgifter, når den trækkes før den 1.",
    "Årsbudget: tryk på blyanten ved fx Rejser og vælg \"År\" – så ser du hele årets forbrug mod ét årsbeløb.",
  ] },
  { id: "2026-12-11-1", date: "2026-12-11", title: "Se posteringerne bag tallene", items: [
    "Tryk på en kategori i Nøgletal, Udgifter pr. kategori, Budget, Advarsler eller Mod danskerne for at se posteringerne bag tallet.",
    "Indtægter og udgifter kan nu vises for 6 eller 12 måneder, i år, sidste år eller det hele.",
    "Fremhæv de vigtigste budgetposter med ☆ – de lægger sig øverst under Budget.",
  ] },
  { id: "2026-11-18-5", date: "2026-11-18", title: "Lås op med Face ID", items: [
    "Slå Face ID (eller Touch ID/fingeraftryk) til under Indstillinger → Login og sikkerhed – så åbner appen, når du kigger på telefonen.",
    "Koden virker stadig som reserve.",
  ] },
  { id: "2026-11-18-4", date: "2026-11-18", title: "Penge tilbage fra Skat", items: [
    "Nyt værktøj finder fradrag i dine posteringer: service, håndværker, fitness og musik (nyt i 2026), fagforening, gaver m.m.",
    "Beregner til kørselsfradrag med de forhøjede satser for 2026.",
    "Påmindelse den 24. november og i marts, når forskuds- og årsopgørelsen er klar.",
  ] },
  { id: "2026-11-18-3", date: "2026-11-18", title: "Mere gennemført", items: [
    "Hjælp og ofte stillede spørgsmål under Indstillinger.",
    "Hent en kopi af alle dine data – eller slet din konto – under Indstillinger → Data.",
    "\"Fortryd\" efter ændret kategori, engangskøb og ændringer på flere posteringer.",
    "Hurtigere start og grå pladsholdere, mens data hentes.",
    "Træk ned for at opdatere på Overblik og Posteringer.",
  ] },
  { id: "2026-11-18-2", date: "2026-11-18", title: "Velkommen og varsler", items: [
    "Ny login-side med logo, og nyt app-ikon.",
    "\"Kom godt i gang\"-guide på Overblik.",
    "Besked 14 dage før bankadgangen udløber.",
    "Notifikationer: løn, budget passeret, ukendte trækninger og forbrugsoversigt kl. 12.",
  ] },
  { id: "2026-11-18-1", date: "2026-11-18", title: "Nye værktøjer", items: [
    "Ny menu med \"Mere\", Planlæg med faner og Værktøjer som gitter.",
    "Året der gik, Butikker, Gebyr-jæger, #Projekter og Sammenlign med danskere.",
    "Forbrugskalender og \"Frem til lønningsdag\" på Overblik.",
    "Skjul beløb med øjet i toppen, demotilstand og kvitteringer på posteringer.",
  ] },
];
export const LATEST_NEWS = CHANGELOG[0]!.id;
