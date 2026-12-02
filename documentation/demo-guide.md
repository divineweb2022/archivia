# Parcours de démonstration ARCHIVIA (10–15 minutes)

Les organisations, filiales, adresses et données d’exemple sont situées en République centrafricaine. Les libellés de navigation restent communs à toutes les organisations; les modules métiers et les données s’adaptent à l’organisation sélectionnée.

## Préparation

1. Ouvrir le site local ou son URL Vercel.
2. Choisir **Mode démonstration locale** et le profil fictif à présenter.
3. Vérifier le bandeau **MODE DÉMONSTRATION LOCAL**. Toutes les données d’exemple et modifications restent dans le navigateur.
4. Au besoin, cliquer sur **Réinitialiser les données** pour rétablir les données de l’organisation active.
5. Aucun compte externe, service cloud ou identifiant n’est requis.

## Déroulé suggéré

1. **Tableau de bord (2 min)** — présenter les indicateurs calculés à partir des données locales.
2. **Dossiers (2 min)** — consulter un dossier, en créer un, modifier ses métadonnées ou le clôturer.
3. **Documents (2 min)** — rechercher un document fictif, consulter ses métadonnées puis importer un PDF ou une image de démonstration. Le fichier est temporaire dans l’onglet.
4. **Numérisation (1 min)** — sélectionner plusieurs PDF, les fusionner dans l’ordre choisi, puis indexer et soumettre le document fusionné.
5. **Validations (1 min)** — approuver un document d’exemple ou demander une correction; le statut change dans les données locales.
6. **Archives physiques (1 min)** — parcourir les casiers, leur capacité et les documents associés. Avec un profil administrateur, responsable des archives ou superadministrateur, créer un casier; dans le formulaire d’import ou de modification d’un document, choisir un casier facultatif. Un casier occupé ne peut pas être supprimé.
7. **Prêts & retours (1 min)** — créer une demande, l’approuver et enregistrer un retour.
8. **Recherche (1 min)** — rechercher par titre, référence, catégorie ou service.
9. **Audit, profils, organisations et rapports (2 min)** — montrer l’activité locale, les profils fictifs et les indicateurs exportables en CSV. Dans **Organisations**, sélectionner l’organisation active, consulter ses filiales, ajouter une fiche et archiver une pièce avec sa référence et son journal de consultation.
10. **Personnalisation** — dans **Paramètres**, choisir l’apparence Apple/Finder, Windows ou Linux, réordonner les panneaux du tableau de bord par glisser-déposer, créer/modifier/supprimer des raccourcis de menu et, avec un profil administrateur, ajouter des services et catégories disponibles dans les formulaires. Ces préférences sont conservées séparément par espace dans le navigateur.
11. **Espaces métiers** — ouvrir les espaces Santé, Mairie, Éducation ou Finances pour découvrir leurs modules de présentation. Dans l’espace Mairie, la carte foncière est une maquette interactive de parcelles.
12. **Espace nominatif** — avec un profil administrateur d’organisation, responsable des archives ou superadministrateur, créer un dossier individuel, archiver une pièce et consulter son journal distinct.

## Réinitialisation

- Utiliser **Réinitialiser les données** dans le bandeau; cela restaure uniquement l’organisation active.
- Pour repartir entièrement de zéro, effacer les données du site dans les paramètres du navigateur ou supprimer les clés `archivia-demo-*` du `localStorage`.
- Pas de commande serveur ni de base à réinitialiser.

## Limites à annoncer

- Les profils de présentation ne sont pas des comptes; leur sélection ne fournit ni authentification ni permissions sécurisées.
- Les données sont locales au navigateur et ne sont ni partagées entre visiteurs, ni sauvegardées côté serveur.
- Les documents d’exemple sont des métadonnées fictives sans fichier binaire; les imports sont temporaires à l’onglet.
- Les activités affichées sont un journal de démonstration local, pas une piste d’audit sécurisée.
- Les données initiales des emplacements, politiques de conservation et statistiques sont fictives. Les casiers ajoutés et les liens physiques des documents sont enregistrés localement dans l’espace actif. Aucun OCR, IA, certificat de destruction ou service cloud n’est inclus.
- Les boutons de synchronisation cloud et de recherche de mise à jour signalent que les services Archivia ne sont pas connectés; ils ne transfèrent ni ne téléchargent de données.
- Les modules métiers et le répertoire sanitaire sont des présentations à partir de données fictives. La carte communale n’utilise ni PostGIS ni MapLibre.
- Les pièces des filiales et de l’espace nominatif sont stockées localement dans IndexedDB, avec leurs métadonnées et traces dans le navigateur. Ce stockage n’est ni chiffré par l’application ni protégé par des permissions serveur; ne pas y mettre de données personnelles réelles. Une mise en production exige authentification, autorisations et journalisation côté serveur, chiffrement, séparation effective des données et politique de conservation validée.
