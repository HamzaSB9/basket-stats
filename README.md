# Stats basket

Web-app (PWA) pour compter et historiser les statistiques d'un joueur de basket pendant ses matchs, depuis la tribune. Fonctionne hors ligne ; les données restent sur le téléphone (localStorage), avec export JSON/CSV.

## Fonctionnalités (V1)

- Saisie en direct, un tap = une action : 2 pts, 3 pts, LF (réussi/raté), rebonds off./déf., passes déc., interceptions, contres, balles perdues, fautes.
- Bouton Annuler + journal des actions modifiable ; chaque tap est sauvegardé immédiatement.
- Fin de quart-temps : saisie des minutes jouées (durée du QT réglable). Prolongations gérées.
- Historique : liste des matchs, fiche match par quart-temps, vue saison (moyennes, adresse, meilleur match, courbes).
- Export / restauration d'une sauvegarde, export CSV pour tableur.

## Développement

```sh
npm install
npm run dev        # serveur de dev
npm test           # tests unitaires des calculs
npm run build      # build statique dans dist/
```

Le build est un site statique (`dist/`) à servir en HTTPS (obligatoire pour l'installation et le mode hors ligne).

## Installer sur le téléphone

- iPhone : ouvrir le lien dans Safari → Partager → « Sur l'écran d'accueil ».
- Android : ouvrir le lien dans Chrome → « Installer l'application ».
