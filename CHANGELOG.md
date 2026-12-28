# Changelog

Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/), versions selon [SemVer](https://semver.org/lang/fr/).

Shift Ledger s'appelait **Shift Planner** (domaine `shift_planner`, dépôt
`systemedomotiqueresilient/ha-shift-planner`) jusqu'à la 0.7.1 : les entrées ci-dessous jusqu'à la
0.7.1 utilisent l'ancien nom.

## [0.8.2] - 2026-12-28

### Corrigé
- Options, écran « Calendrier, personne et téléphone admin » : changer seulement le téléphone admin
  recharge maintenant l'intégration ; avant, l'ancienne cible restait utilisée jusqu'au redémarrage
  (`OptionsFlowWithReload` ne recharge que si les options changent). Remarque de la revue du
  catalogue (PR hacs/default #16313).

### Modifié
- README : Shift Ledger est au catalogue officiel (Marketplace et HACS) depuis le 28 décembre 2026 ;
  plus d'ajout par lien ni de dépôt personnalisé.

## [0.8.1] - 2026-12-18

### Sécurité
- Carte : le contenu est construit élément par élément (`textContent`), plus jamais par `innerHTML`.
  Les noms et sigles des modèles, le titre et les noms des jours fériés (lus dans un calendrier)
  ainsi que le texte des erreurs s'affichent comme du texte, sans pouvoir injecter de HTML ni sortir
  d'un attribut. Les couleurs qui ne sont pas au format `#rrggbb` sont remplacées par la couleur par
  défaut. Demandé par la revue du catalogue (PR hacs/default #16313).

### Ajouté
- Tests : la carte n'utilise ni `innerHTML` ni rechargement automatique de la page ; textes hostiles
  vérifiés dans le test de la carte (jsdom).

### Modifié
- CHANGELOG au format Keep a Changelog.

## [0.8.0] - 2026-12-13

### Modifié
- **Nouveau nom : Shift Ledger** (domaine `shift_ledger`, dépôt `ha-shift-ledger`). Le domaine
  `shift_planner` était déjà utilisé par deux intégrations plus anciennes, ce qui empêchait l'entrée
  au catalogue officiel. Carte `custom:shift-ledger-card`, actions `shift_ledger.*`, événements
  `shift_ledger_reminder` / `shift_ledger_alert`, tag `[shift_ledger:…]`.
- Version minimale de Home Assistant : **2026.3.0** (plancher commun SDR).
- Un même calendrier ne peut servir qu'à un seul planning.

### Ajouté
- **Reprise d'un planning Shift Planner** à l'ajout de l'intégration : calendrier, modèles, rappels
  et réglages recopiés ; les jours déjà écrits par Shift Planner (tag `[shift_planner:<id>:…]`)
  restent lus, remplacés et effacés comme les nouveaux. Shift Planner n'est jamais modifié.
- Barème de qualité de HA, niveau argent (`quality_scale.yaml`, vérifié par `tools/iqs_check.py`
  1.1.0 de ha-sdr), couverture de test ≥ 95 % (`.coveragerc`), `PARALLEL_UPDATES` dans chaque
  plateforme, section « Removal » du README.

### Supprimé
- `strings.json` (les textes sont dans `translations/en.json` et `fr.json`, consigne du Marketplace).

## [0.7.1] - 2026-11-29

### Modifié
- Consignes communes SDR :
  - `export_month` réservée aux administrateurs (elle écrit des fichiers) ; les automatisations restent autorisées.
  - Calendrier des fériés indisponible journalisé en INFO (cas attendu au démarrage, consigne Bug Beacon).
  - `after_dependencies` : `holiday` et `local_calendar`, pour que les calendriers soient prêts avant le planning.
  - README : installation par le Marketplace (HA 2026.11+) puis par HACS (2026.2 à 2026.10), bouton my.home-assistant.io, préversions.

## [0.7.0] - 2026-11-25

### Ajouté
- **Rappels** à la personne du planning, chaque jour à une heure réglable (19:00 par défaut) :
  - veille : « Demain : Nuit 21:30 – 07:00 (aujourd'hui : Journée 08:00 – 17:00) », quand les horaires de demain diffèrent (ou à la reprise), ou chaque veille de jour travaillé, ou jamais ;
  - compte à rebours avant un congé (RTT, CA…) : J-7, J-5, J-3, veille par défaut, sur le premier jour du bloc, avec sa durée.
- Destinataire des rappels propre au planning (vide = téléphone admin).
- **Alertes administrateur** : échec d'écriture dans le calendrier, échec du relevé (`export_month`), une fois par heure au plus.
- Anti-répétition mémorisée (survit aux redémarrages), événements `shift_planner_reminder` et `shift_planner_alert`, action `shift_planner.send_reminders` (test, ignore l'anti-répétition).
- Options : écran « Rappels et notifications ».
- **Téléphone admin** (convention commune des intégrations SDR) : module `admin_phone.py` 1.3.0 copié tel quel depuis ha-sdr (SHA-256 vérifié par un test), capteur diagnostic « Téléphone admin » (`<entry_id>_admin_notify_target`, attribut `notify_service` et marqueur `admin_phone_convention`), valeur dans `entry.data`, préremplie avec celle des intégrations sœurs. Les envois passent par `async_notify_admin` (image, tag et lien conservés vers l'app mobile).
- Manifest conforme au modèle commun de ha-sdr (`check_manifest.py` dans les tests), catégorie Marketplace `productivity_information.calendars_todos`.

### Ajouté (publication)
- Préparation GitHub : workflows (hassfest, HACS, tests, zip de release), icônes dans `brand/`, `hacs.json` avec `zip_release`.
- Exemples du dépôt anonymisés (prénom fictif « Alex »).

## [0.6.0] - 2026-11-24

### Ajouté
- Cycle **calé sur le lundi** (case cochée par défaut dans la carte) : le 1er élément du cycle tombe sur le lundi de la semaine de départ. Un cycle lundi → dimanche garde ses jours même si la période commence un mardi ou un samedi ; les jours avant la date de début ne sont pas écrits.
- Carte : jour de la semaine affiché sous chaque élément du cycle.
- Service `apply_cycle` : options `align_monday` et `anchor_date` (date qui reçoit le 1er élément) ; WebSocket : champ `anchor`.

## [0.5.1] - 2026-11-24

### Corrigé
- Écran du modèle : le bouton devient « Suivant » et l'aide indique que la durée ou les heures de la pause se saisissent à l'écran suivant (Home Assistant ne sait pas afficher un champ selon un choix fait dans le même écran).

## [0.5.0] - 2026-11-24

### Ajouté
- **Relevé d'heures mensuel** à comparer au bulletin de salaire : heures effectives par jour (pause déduite), heures de nuit (21 h – 6 h), du dimanche, des jours fériés, totaux par semaine complète avec dépassement de 35 h, jours travaillés, absences par modèle (RTT, CA, Repos…).
- Calcul à partir des événements réellement présents dans le calendrier.
- Rendu **PDF** (générateur intégré, aucune dépendance) et **CSV** (`;`, UTF-8, pour tableur).
- Service `shift_planner.export_month` (par défaut : mois précédent, dans `/media/shift_planner`) qui **renvoie les chemins** des fichiers : utilisable pour un envoi par mail (SMTP) ou une copie vers un partage réseau monté.
- Téléchargement authentifié `/api/shift_planner/export/<planning>/<AAAA-MM>.pdf|csv` et bouton **Relevé PDF** sur la carte.

## [0.4.0] - 2026-11-24

### Ajouté
- Carte : onglet **Cycle**. On touche les modèles dans l'ordre (« Vide » = jour sans poste), on choisit la période, puis on confirme (le bouton indique le nombre de jours remplacés).
- Commande websocket `shift_planner/apply_cycle` ; le service `apply_cycle` partage la même logique.
- Test de fumée de la carte (`tests/frontend`, jsdom).
- ROADMAP réorganisée par thèmes, sans objectif de version.

## [0.3.0] - 2026-11-24

### Ajouté
- **Jours fériés** : calendrier des fériés facultatif (ex. intégration « Jours fériés » de HA), à la création ou dans *Calendrier et personne*.
- Les fériés sont **superposés**, pas écrits : un férié sans poste donne `holiday` au capteur Type de journée, et le Poste du jour affiche son nom.
- Poser un modèle sur un férié le **déclare travaillé** : l'affectation explicite l'emporte (`work`), le nom du férié reste en attribut `holiday`. Effacer le jour le ramène à férié.
- Carte : fériés en pointillés rouges (sigle F), nom au survol.

## [0.2.0] - 2026-11-24

### Ajouté
- **Type de journée** pour les modèles « journée entière » : repos, congé (CA, RTT, récupération), arrêt maladie, jour férié, autre absence.
- Capteurs `Type de journée` et `Type de journée demain` (énumération : `work`, `rest`, `leave`, `sick`, `holiday`, `other`, `none`) pour conditionner les automatisations journalières.
- Attribut `day_type` sur les capteurs Poste du jour / de demain, et ligne `day_type: …` dans la description des événements (utilisable avec un déclencheur calendrier).

## [0.1.0] - 2026-11-24

### Ajouté
- Plannings par personne : chaque planning écrit dans un calendrier choisi (Calendrier local conseillé), qui reste la seule source de vérité.
- Modèles d'horaires (nom, sigle, couleur) : poste de travail avec horaires, ou journée entière (repos, congé, maladie).
- Pause au choix : aucune, durée seule (ex. 1h30), ou plage fixe (ex. 12:00 → 13:30) qui découpe le poste en deux événements.
- Postes de nuit à cheval sur minuit, pause fixe après minuit comprise.
- Entités : `binary_sensor` Au travail (éteint pendant une pause fixe), capteurs Poste du jour, Poste de demain, Prochaine prise de poste.
- Services `apply_model`, `clear_days`, `apply_cycle`.
- Carte Lovelace `custom:shift-planner-card` : choisir un modèle, toucher les jours, total d'heures du mois.
- Textes FR/EN.
