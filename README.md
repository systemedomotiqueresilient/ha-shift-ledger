# Shift Ledger

*Planning de travail dans Home Assistant : des modèles d'horaires, un toucher par jour.*
*Work roster in Home Assistant: shift templates, one tap per day.*

🇫🇷 [Français](#français) · 🇬🇧 [English](#english)

---

## Français

Remplissez votre planning comme dans une app de tableau de service : créez vos modèles
(Journée, Matin, Nuit, Repos…), choisissez-en un, touchez les jours. Les postes sont écrits
dans **un calendrier Home Assistant de votre choix** (un *Calendrier local* convient très bien),
qui reste la seule source de vérité. Rien ne sort de votre installation.

### Les modèles
- **Poste de travail** : début, fin (un poste de nuit peut finir le lendemain), sigle, couleur.
- **Journée entière** : repos, congé, maladie… (événement sur toute la journée, pas compté comme présence au travail).
- **Pause**, au choix :
  - *Aucune* ;
  - *Durée seule* (ex. 1h30) : un seul événement, la durée est déduite du temps de travail ;
  - *Plage horaire* (ex. 12:00 → 13:30) : le poste est découpé en **deux événements**,
    Home Assistant sait donc que la personne n'est pas au travail pendant la pause.

### Entités créées (par planning)
| Entité | Rôle |
|---|---|
| `binary_sensor.<planning>_au_travail` | `on` pendant un poste, `off` pendant une pause fixe et hors poste |
| `sensor.<planning>_poste_du_jour` | Nom du modèle du jour (`-` si rien) + sigle, type, heures effectives |
| `sensor.<planning>_poste_de_demain` | Idem pour demain (pratique pour un réveil) |
| `sensor.<planning>_prochaine_prise_de_poste` | Horodatage du prochain début de travail (y compris retour de pause) |

<!-- ha-marketplace:exclude-start -->
### Installation
Prérequis : Home Assistant 2026.3 ou plus récent.

[![Ouvrir dans le Marketplace ou HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=systemedomotiqueresilient&repository=ha-shift-ledger&category=integration)

Ce bouton ouvre le dépôt dans le Marketplace (HA 2026.11 et plus) ou dans HACS (versions précédentes).

**Marketplace (Home Assistant 2026.11 et plus)**
1. *Paramètres → Marketplace* → rechercher « Shift Ledger ». Tant qu'elle n'est pas au catalogue :
   « Ajouter grâce à un lien » (en haut à droite), avec un compte GitHub connecté, puis
   `https://github.com/systemedomotiqueresilient/ha-shift-ledger`.
2. *Installer* → choisir la version → *Installer*, puis redémarrer si une réparation le demande.
3. Les mises à jour apparaissent dans *Paramètres → Mises à jour*. Seules les versions stables sont
   proposées ; pour les préversions, activer l'entité « Pre-release » du dépôt
   (*Paramètres → Appareils et services → Marketplace*).

**HACS (Home Assistant 2026.3 à 2026.10)**
1. HACS → ⋮ → *Dépôts personnalisés* → `https://github.com/systemedomotiqueresilient/ha-shift-ledger`,
   catégorie *Intégration* → télécharger → redémarrer.

<!-- ha-marketplace:exclude-end -->

**Ensuite, dans les deux cas**
1. Créez un calendrier : *Paramètres → Appareils et services → Ajouter → Calendrier local*
   (un calendrier de test pendant les essais, c'est l'idéal).
2. Ajoutez *Shift Ledger*, donnez un nom (ex. votre prénom), choisissez le calendrier et, si vous
   voulez recevoir les alertes d'échec, le *téléphone admin* (prérempli s'il est déjà choisi dans une
   autre intégration SDR).
   Deux modèles de départ sont créés (Journée 08:00–17:00 avec pause 12:00–13:30, et Repos).
3. Gérez les modèles dans **Configurer** sur l'intégration.

### Vous utilisiez Shift Planner ?
Shift Ledger est le nouveau nom de Shift Planner (le domaine `shift_planner` était déjà pris par
d'autres intégrations, ce qui bloquait l'entrée au catalogue officiel).
1. Installez Shift Ledger à côté de Shift Planner, puis ajoutez l'intégration : choisissez
   **Reprendre un planning Shift Planner**. Le calendrier, les modèles, les rappels et les réglages
   sont recopiés ; les jours déjà remplis restent dans le calendrier et font partie du planning
   (ils sont relus, remplacés et effacés comme les nouveaux). Shift Planner n'est pas modifié.
2. Remplacez dans vos tableaux de bord la carte `custom:shift-planner-card` par
   `custom:shift-ledger-card`, et dans vos automatisations les entités, actions
   (`shift_planner.*` → `shift_ledger.*`) et événements (`shift_planner_reminder` →
   `shift_ledger_reminder`, `shift_planner_alert` → `shift_ledger_alert`).
3. Supprimez Shift Planner (intégration puis dépôt dans HACS ou le Marketplace).

### Carte
La carte est chargée automatiquement par l'intégration. Après l'installation et le redémarrage,
**rechargez la page du navigateur (ou fermez et rouvrez l'app)** : sans cela, la carte n'apparaît
pas encore dans la liste « Ajouter une carte ».
```yaml
type: custom:shift-ledger-card
entry_id: Alex      # facultatif : titre ou identifiant du planning (sinon le premier)
first_day: 1           # facultatif : 1 = lundi, 0 = dimanche
```
**Jour par jour** : choisissez un modèle en haut, touchez les jours. Toucher à nouveau un jour avec le même modèle l'efface ;
la *gomme* efface aussi. Le total d'heures effectives du mois s'affiche en bas.

**Cycle** : touchez les modèles dans l'ordre de votre rotation (« Vide » pour un jour sans poste),
choisissez la période, appuyez sur *Appliquer le cycle* puis confirmez. Avec la case *Le cycle commence
un lundi* (cochée par défaut), le 1er élément tombe toujours sur un lundi : un cycle « lundi → dimanche »
reste à sa place même si la période commence un mardi. Décochez-la pour une rotation qui ne suit pas
la semaine (4 on / 4 off…). Idéal pour les rotations
2-2-3, 4 on / 4 off, 8 jours / 6 jours…

### Congés, RTT, maladie : le type de journée
Chaque modèle « journée entière » a un **type** : repos, congé (CA, RTT, récupération), arrêt maladie,
jour férié ou autre absence. Les capteurs `sensor.<planning>_type_de_journee` et
`sensor.<planning>_type_de_journee_demain` valent `work`, `rest`, `leave`, `sick`, `holiday`, `other`
ou `none` (rien de prévu). Le nom exact du modèle (« RTT », « CA »…) reste dans l'attribut `model`.

Bloquer le réveil un jour de congé :
```yaml
conditions:
  - condition: state
    entity_id: sensor.alex_type_de_journee
    state: work
```
Lancer une automatisation *uniquement* un jour de RTT ou de CA :
```yaml
conditions:
  - condition: state
    entity_id: sensor.alex_type_de_journee
    state: leave
```

### Jours fériés
Indiquez un **calendrier des jours fériés** (par exemple celui de l'intégration *Jours fériés* de
Home Assistant) à la création du planning ou dans *Configurer → Calendrier et personne*.
- Les fériés sont **affichés, pas écrits** dans votre calendrier : pas de doublon, rien à synchroniser.
- Un férié sans poste → Type de journée `holiday`, Poste du jour = nom du férié, case en pointillés sur la carte.
- **Férié travaillé** : posez simplement un modèle de travail sur le jour. Il l'emporte (`work`) et le nom
  du férié reste dans l'attribut `holiday`. Effacer le jour le ramène à « férié ».

### Relevé d'heures (PDF / CSV)
Un relevé mensuel à comparer avec votre bulletin de salaire : heures effectives par jour (pause
déduite), heures de nuit (21 h – 6 h), du dimanche, des jours fériés travaillés, total par semaine
avec le dépassement de 35 h, jours travaillés, absences par modèle (RTT, CA, Repos…).
Les chiffres viennent des événements réellement présents dans le calendrier.
*Document indicatif : nuit, heures supplémentaires et majorations dépendent de la convention collective.*

- **Depuis la carte** : bouton *Relevé PDF* (mois affiché).
- **Par service**, idéal en automatisation :
```yaml
action: shift_ledger.export_month
data:
  config_entry_id: <id du planning>
  formats: [pdf, csv]          # month/year facultatifs : par défaut le mois précédent
  folder: /media/shift_ledger # par défaut ; doit être autorisé (allowlist_external_dirs)
response_variable: releve      # releve.pdf, releve.csv, releve.worked ("151h30")
```

**Dossier réseau (NAS, LAN) ou cloud** : montez le partage dans *Paramètres → Système → Stockage →
Ajouter un stockage réseau* (usage *Média* de préférence), puis exportez dans `/media/<nom>`, autorisé
par défaut. `/share/<nom>` fonctionne aussi s'il est ajouté à `allowlist_external_dirs`. Pour un drive cloud, pointez vers le dossier synchronisé par votre NAS.

**Envoi automatique par mail le 1er du mois** (intégration SMTP) :
```yaml
alias: Relevé d'heures mensuel
triggers:
  - trigger: time
    at: "07:00:00"
conditions:
  - condition: template
    value_template: "{{ now().day == 1 }}"
actions:
  - action: shift_ledger.export_month
    data:
      config_entry_id: <id du planning>
    response_variable: releve
  - action: notify.mail_perso
    data:
      title: "Relevé d'heures — {{ (now() - timedelta(days=1)).strftime('%m/%Y') }}"
      message: "Total du mois : {{ releve.worked }} sur {{ releve.days_worked }} jours."
      data:
        images:
          - "{{ releve.pdf }}"
```
Le dossier d'export doit figurer dans `allowlist_external_dirs` pour que SMTP joigne le fichier
(`/media` l'est par défaut).

### Rappels et notifications
Dans *Configurer → Rappels et notifications* :
- **Rappel de la veille**, à l'heure choisie (19:00 par défaut) : « 📅 Demain : Nuit — Nuit 21:30 – 07:00
  (aujourd'hui : Journée 08:00 – 17:00) ». Au choix : seulement si les horaires changent (ou à la
  reprise après un jour sans travail), chaque veille de jour travaillé, ou jamais.
- **Compte à rebours avant un congé** : « 🌴 RTT dans 5 jours — lundi 7 décembre, jusqu'au mercredi
  9 décembre (3 jours) ». Jours de rappel réglables (7,5,3,1 par défaut) ; modèles concernés : par défaut
  tous les modèles « journée entière » de type Congé.
- **Destinataire** : service ou entité notify propre au planning ; vide = le téléphone admin.
- **Alertes administrateur** (téléphone admin) : échec d'écriture dans le calendrier ou du relevé.

Chaque rappel n'est envoyé qu'une fois (mémorisé, même après un redémarrage). L'action
`shift_ledger.send_reminders` les envoie tout de suite pour tester. Les événements
`shift_ledger_reminder` et `shift_ledger_alert` permettent d'autres usages (Telegram, annonce vocale…).

### Services
```yaml
action: shift_ledger.apply_model
data:
  config_entry_id: <id du planning>
  model: Journée            # nom, sigle ou identifiant
  start_date: 2026-12-01
  end_date: 2026-12-05      # ou dates: [2026-12-01, 2026-12-03]
---
action: shift_ledger.apply_cycle
data:
  config_entry_id: <id du planning>
  pattern: [Matin, Matin, Soir, Soir, "-", "-"]   # "-" = jour vide
  start_date: 2026-12-01
  end_date: 2027-02-28
---
action: shift_ledger.clear_days
data:
  config_entry_id: <id du planning>
  dates: [2026-12-24]
```
Seuls les événements créés par le planning sont touchés : vos autres événements restent en place.

### Exemple d'automatisation
```yaml
triggers:
  - trigger: state
    entity_id: binary_sensor.alex_au_travail
    to: "off"
conditions:
  - condition: state
    entity_id: person.alex
    state: not_home
actions:
  - action: climate.set_preset_mode
    target: { entity_id: climate.sejour }
    data: { preset_mode: comfort }
```

---

### Suppression
1. *Paramètres → Appareils et services → Shift Ledger* → ⋮ → *Supprimer* (pour chaque planning).
   Les postes déjà écrits restent dans le calendrier : effacez-les avant avec l'action
   `shift_ledger.clear_days` si vous ne voulez pas les garder.
2. Retirez la carte de vos tableaux de bord.
3. Désinstallez Shift Ledger dans le Marketplace ou HACS, puis redémarrez.

## English

Fill your roster like in a shift-calendar app: create templates (Day, Early, Night, Off…),
pick one, tap the days. Shifts are written into **a Home Assistant calendar of your choice**
(a *Local calendar* works great), which stays the single source of truth. Nothing leaves your home.

- **Work shift** templates with start/end (night shifts may end the next day), or **all-day** templates (off, leave, sick).
- **Break**: none, *duration only* (one event), or *fixed hours* (the shift is split in two events, so Home Assistant knows you are away during the break).
- Entities: *At work* binary sensor, *Today's shift*, *Tomorrow's shift*, *Next shift start*.
- Services `apply_model`, `apply_cycle`, `clear_days` (only the planning's own events are touched).
- Card `custom:shift-ledger-card` (auto-loaded): pick a template, tap days, monthly worked hours.

<!-- ha-marketplace:exclude-start -->
Installation (Home Assistant 2026.3 or newer):

[![Open in the Marketplace or HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=systemedomotiqueresilient&repository=ha-shift-ledger&category=integration)

- **Marketplace (HA 2026.11+)**: *Settings → Marketplace* → search "Shift Ledger", or, until it is in
  the catalog, "Add from link" (top right, with a GitHub account connected) with
  `https://github.com/systemedomotiqueresilient/ha-shift-ledger` → *Install*. Only stable releases are
  offered; enable the repository's "Pre-release" entity to get pre-releases.
- **HACS (HA 2026.3 to 2026.10)**: HACS → ⋮ → *Custom repositories* → the same address, category
  *Integration* → download → restart.

<!-- ha-marketplace:exclude-end -->

Coming from **Shift Planner**? Shift Ledger is its new name. Add Shift Ledger and choose
**Take over a Shift Planner planning**: calendar, templates, reminders and settings are copied, and
the days already filled stay part of the planning. Then replace the card
(`custom:shift-ledger-card`), entities, actions and events (`shift_ledger_*`) in your dashboards and
automations, and remove Shift Planner.

Then create a Local calendar, add *Shift Ledger* and pick the calendar. Manage templates with
**Configure**.

## Removal
1. *Settings → Devices & services → Shift Ledger* → ⋮ → *Delete* (for each planning). Shifts already
   written stay in the calendar: clear them first with the `shift_ledger.clear_days` action if you
   do not want to keep them.
2. Remove the card from your dashboards.
3. Uninstall Shift Ledger from the Marketplace or HACS, then restart.

## Développement / Development
```
pip install -r requirements_test.txt
pytest --cov
ruff check . && ruff format --check .
python tools/check_manifest.py custom_components/shift_ledger/manifest.json VERSION && python tools/iqs_check.py custom_components/shift_ledger
```

## Contribuer / Contributing

Les issues sont bienvenues. Les pull requests seulement après l'accord explicite du mainteneur dans une issue : voir [CONTRIBUTING.md](CONTRIBUTING.md).

Issues are welcome. Pull requests only after the maintainer's explicit approval in an issue: see [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence / License

MIT — voir [LICENSE](LICENSE).
