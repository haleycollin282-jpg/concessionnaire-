# 🚗 Bot Concessionnaire Discord

Bot Discord multi-serveur pour gérer un concessionnaire : ventes de véhicules, calcul automatique du bénéfice, commissions/salaires en pourcentage, panneau employé (boutons + formulaire), reçus de caisse automatiques, classement et rapport global.

## Fonctionnalités

- **Ventes** : un employé déclare un véhicule + prix d'achat usine + prix de vente → le bot calcule le bénéfice et la commission automatiquement.
- **Salaires en %** : le staff définit un pourcentage de commission par défaut, ou personnalisé par employé.
- **Panneau employé** (`/panel`) : un embed avec 3 boutons — Enregistrer une vente (ouvre un formulaire), Mes statistiques, Classement.
- **Reçu de caisse** : à chaque vente, un embed "reçu" est envoyé automatiquement dans le salon dédié.
- **Rapport de caisse** (`/caisse`) : vue d'ensemble pour le staff (CA, bénéfices, commissions dues, détail par employé).
- **Paiement des salaires** (`/solde payer`) : le staff marque les commissions comme versées.
- **Multi-serveur** : chaque serveur a sa propre configuration (rôles, salon, devise, %) et ses propres données, stockées dans une seule base SQLite locale.

## Installation

### 1. Prérequis
- [Node.js](https://nodejs.org/) version 18 ou supérieure.
- Une application Discord créée sur le [Discord Developer Portal](https://discord.com/developers/applications).

### 2. Créer le bot Discord
1. Sur le Developer Portal, crée une application, puis va dans l'onglet **Bot** et clique sur **Reset Token** pour récupérer le token.
2. Dans l'onglet **Bot**, active si besoin les intents nécessaires (aucun intent privilégié n'est requis ici).
3. Récupère le **Application ID** dans l'onglet **General Information** (c'est ton `CLIENT_ID`).
4. Génère un lien d'invitation via l'onglet **OAuth2 > URL Generator** :
   - Scopes : `bot` + `applications.commands`
   - Permissions bot : `Send Messages`, `Embed Links`, `Use Slash Commands`, `Read Message History` (ajoute `Manage Roles` seulement si tu veux automatiser l'attribution de rôles plus tard).
5. Invite le bot sur ton/tes serveur(s) avec ce lien.

### 3. Installer le projet
```bash
cd concessionnaire-bot
npm install
```

### 4. Configurer les variables d'environnement
Copie `.env.example` en `.env` et remplis les valeurs :
```
DISCORD_TOKEN=le_token_de_ton_bot
CLIENT_ID=l_application_id
```

### 5. Déployer les commandes slash
```bash
npm run deploy
```
Les commandes sont déployées **globalement** (elles fonctionnent sur tous les serveurs où le bot est présent), mais peuvent mettre jusqu'à 1h à apparaître partout la première fois.

### 6. Lancer le bot
```bash
npm start
```

## Configuration sur chaque serveur

Une fois le bot en ligne et invité sur un serveur, un membre avec la permission **Gérer le serveur** (ou Administrateur) doit lancer :

```
/config setup role_staff:@Staff role_employe:@Employé salon_recu:#caisse devise:$ pourcentage_defaut:10
```

Puis publier le panneau employé dans le salon souhaité :
```
/panel
```

## Liste des commandes

| Commande | Description | Accès |
|---|---|---|
| `/config setup` | Configuration initiale (rôles, salon, devise, %) | Staff |
| `/config pourcentage-defaut` | Change le % de commission par défaut | Staff |
| `/config pourcentage-employe` | Change le % d'un employé précis | Staff |
| `/config salon-recu` | Change le salon des reçus de caisse | Staff |
| `/config voir` | Affiche la configuration actuelle | Staff |
| `/panel` | Publie le panneau employé (boutons) | Staff |
| `/vente` | Enregistre une vente (alternative au bouton) | Employé |
| `/stats` | Voir ses statistiques (ou celles d'un autre en staff) | Tous / Staff |
| `/classement` | Classement des meilleurs vendeurs | Tous |
| `/caisse` | Rapport global (CA, bénéfices, commissions) | Staff |
| `/solde voir` | Voir le solde de commission d'un employé | Soi-même / Staff |
| `/solde payer` | Marquer un solde comme payé | Staff |

## Notes techniques

- Base de données : SQLite (`better-sqlite3`), fichier stocké dans `data/database.sqlite` (créé automatiquement, ignoré par git).
- Toutes les données sont isolées par `guild_id` : un même bot peut servir plusieurs concessionnaires/serveurs sans mélange de données.
- Le pourcentage de commission appliqué à une vente est celui de l'employé s'il en a un défini, sinon le pourcentage par défaut du serveur.
- Pense à sauvegarder régulièrement le dossier `data/` si tu héberges le bot en production (c'est ta seule source de données).

## Hébergement

Ce bot doit tourner en continu (VPS, Raspberry Pi, service type Railway/Render/PebbleHost, etc.). Assure-toi que Node.js et les dépendances natives (`better-sqlite3` compile un module natif) sont supportés par ton hébergeur.
