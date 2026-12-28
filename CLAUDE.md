# CLAUDE.md — ha-shift-ledger

Intégration Home Assistant du projet Système Domotique Résilient (SDR).

## Principe
- Le **calendrier cible** (ex. Calendrier local) est la seule source de vérité. L'intégration ne stocke que les modèles (options de l'entrée).
- Chaque événement écrit porte dans sa description le tag
  `[shift_ledger:<entry_id>:<model_id>:<AAAA-MM-JJ>]`. C'est lui qui permet de relire, remplacer et effacer
  *uniquement* les événements du planning, sans toucher au reste du calendrier.
- Ancien nom : **Shift Planner** (`shift_planner`, jusqu'à 0.7.1). Un planning repris de Shift Planner garde
  l'id de l'ancienne entrée dans `data["legacy_entry_id"]` : les tags `[shift_planner:<cet id>:…]` sont
  relus, remplacés et effacés (`coordinator.tag_ids`), les nouveaux événements portent toujours le tag
  `shift_ledger`. L'entrée Shift Planner n'est jamais modifiée.
- Un calendrier = un planning (`_async_abort_entries_match` sur le calendrier).
- Modèle `day` → `day_type` parmi rest/leave/sick/holiday/other ; modèle `work` → `work` ; jour vide → `none`.
- Jours fériés = **surcouche en lecture** (`holiday_calendar`), jamais écrits. Affectation explicite > férié > rien.
- Un jour = un modèle au plus. Appliquer un modèle remplace ce qui y était.
- Pause « plage fixe » = deux événements → l'état `on/off` du calendrier et le `binary_sensor` Au travail reflètent la vraie présence.

## Fichiers
- `model.py` : logique pure (segments, pause, validation, payloads d'événements). Pas d'objet HA.
- `calendar_io.py` : lecture/écriture du calendrier cible via l'entité (`DATA_COMPONENT`).
- `coordinator.py` : relit J-1 → J+14 chaque minute, calcule les segments de travail.
- `services.py`, `websocket.py` : écriture (sous verrou par planning) + API de la carte.
- `report.py` : relevé mensuel (pur, testé), `pdf.py` : mini-générateur PDF sans dépendance, `export.py` : rendu PDF/CSV, export fichiers, vue HTTP de téléchargement.
- `reminders.py` : rappels (logique pure) ; `notifications.py` : planification, anti-répétition (Store), alertes admin, envoi (`async_send`, à brancher sur `admin_phone.async_notify_admin`).
- `frontend/shift-ledger-card.js` : carte sans build ni dépendance, servie par l'intégration.

## Code commun SDR (ha-sdr)
- `admin_phone.py` : copie EXACTE de ha-sdr (1.3.0, SHA-256 38f74609…8ddf8), jamais modifiée ici ; vérifiée par `tests/test_sdr.py`. Ne pas la reformater (ruff format l'accepte tel quel).
- `tools/check_manifest.py` : vérificateur du manifest commun, copié de ha-sdr, appelé par les tests.
- `tools/iqs_check.py` : barème de qualité (1.1.0, SHA-256 f4039d56…4376), copie exacte, vérifiée par
  `tests/test_quality_scale.py`. Niveau argent : aucun todo en bronze ni en argent dans `quality_scale.yaml`.
- Toute évolution se fait dans ha-sdr, puis on recopie et on met à jour le SHA-256 du test.

## Standards
- Fichier `VERSION` = `manifest.json` = `const.VERSION` = `CARD_VERSION` (JS) = CHANGELOG.
- `ruff check` et `ruff format` propres (jamais sur `admin_phone.py` ni `tools/`) ; `pytest --cov` avec
  couverture ≥ 95 % (`.coveragerc`, norme SDR).
- Textes FR/EN : **pas de `strings.json`** (consigne du Marketplace) ; `translations/en.json` et
  `translations/fr.json` complets.
- `hacs.json` : `homeassistant` = plancher SDR (2026.3.0 ; 2026.11.0 à HA 2027.4 ; 2026.12.0 à HA 2027.11).
- README : Installation entre `<!-- ha-marketplace:exclude-start -->` et `<!-- ha-marketplace:exclude-end -->`,
  section « Removal ».
- Aucune dépendance Python ajoutée (`ical` n'est utilisé que par les tests via Calendrier local).
- CHANGELOG au format Keep a Changelog 1.1.0 (phrase d'en-tête commune, `## [x.y.z] - AAAA-MM-JJ`,
  rubriques Ajouté, Modifié, Obsolète, Supprimé, Corrigé, Sécurité).

## Identité Git (note 00 d'Evernote)
- Auteur ET committer : `systemedomotiqueresilient <317274367+systemedomotiqueresilient@users.noreply.github.com>`
  (`git config user.name/user.email` dans le dépôt). L'ancienne adresse sans id est interdite.
  Claude comme co-auteur est accepté. Contrôle : `git log --all --format='%an <%ae> | %cn <%ce>' | sort -u`.
- Les commits jusqu'à 3593511 portent l'ancienne adresse : réécriture prévue après la fin de la PR #16313.
- Bundles : toujours `HEAD` + `main` ; vérifier avec `git bundle verify` et `git bundle list-heads`.

## Leçons de la revue du catalogue (frenck, 2026-12-18)
- Jamais de chemin ajouté à `allowlist_external_dirs`.
- Jamais de données internes d'une autre intégration (son `hass.data`, ses signaux) : seulement ses
  événements, actions et entités publics. Shift Ledger lit encore `hass.data[DATA_COMPONENT]` de
  `calendar` : décision de Mathieu du 2026-12-18, passer à un calendrier propre à Shift Ledger (0.9.0).
- Jamais de rechargement automatique de la page ; jamais d'`innerHTML` dans la carte (`textContent`).
- Imports de `homeassistant.components.<x>` : seulement les noms de son `__all__` quand il existe.

## Liste de fin de version (obligatoire)
1. CHANGELOG et versions cohérents (VERSION, manifest, const, CARD_VERSION).
2. Fiche du site : `src/content/integrations/shift-ledger.md` dans le dépôt sdr-site (seule cette fiche).
3. Ligne « Shift Ledger » de SUIVI.md dans le dépôt sdr-suivi-integrations (commit « Shift Ledger : … »).
4. Entrée dans la note 02 d'Evernote (version, commit, points 2 et 3).
5. Bundle avec HEAD, identité Git conforme.

## Catalogue : PR hacs/default #16313 fusionnée le 2026-12-28 (gel levé)
- Après une demande de changements, la PR passe en brouillon : cliquer « Ready for review ».
- Après chaque fusion d'une autre PR, faire vérifier sur la page de la PR : pas en brouillon, pas de
  conflit dans « Merge info », contrôles au vert. Conflit : rebase de la branche dans le clone du fork
  de hacs/default, 1 fichier et 1 ligne, `push --force-with-lease`, sans commentaire.
- Pendant la revue : aucune release sauf demande du relecteur ; un commit de documentation seule est permis.
- À la prochaine version autorisée : modèles ha-sdr templates (README.md anglais + README.fr.md,
  ROADMAP sans « Fait », workflows avec build-zip et contrôle description/topics), garde de tests
  « aucun accès disque sur la boucle » d'Entity Brief.

## Contribuer
- `CONTRIBUTING.md` : copie exacte de ha-sdr templates 1.1.0 (SHA-256 b3a2985a…cf394), jamais modifiée ici.
