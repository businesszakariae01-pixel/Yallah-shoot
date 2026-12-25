========================================
Mini-Ligue — Projet VS Code
========================================

Structure du dossier :
- index.html  : Page principale (Spectateurs + bouton Admin)
- admin.html  : Raccourci direct vers le Mode Admin (?admin=1)
- style.css   : Styles et design mobile responsive
- script.js   : Logique live, scores, VAR, cartons, classement & sync
- images/     : Logos des 6 équipes (Dream Team, IORI'S, Golden Fang FC, Blaugrana, The Eagles, Wolfset)

Comment ouvrir dans Visual Studio Code :
1. Décompressez ce fichier ZIP (Extraire tout).
2. Ouvrez Visual Studio Code.
3. Cliquez sur File -> Open Folder... et choisissez le dossier "mini-ligue-dossier".
4. Installez l'extension "Live Server" (Ritwick Dey) si ce n'est pas déjà fait.
5. Clic droit sur index.html -> "Open with Live Server".

Code PIN Admin par défaut : 2027
(Modifiable dans l'onglet Plus -> Changer le code PIN)

Installer l'application sur un téléphone :
- Publiez le dossier sur une adresse HTTPS.
- Android : ouvrez le site dans Chrome, puis Menu -> Installer l'application (ou Ajouter à l'écran d'accueil).
- iPhone : ouvrez le site dans Safari, touchez Partager -> Sur l'écran d'accueil.
- Lancez ensuite Mini-Ligue depuis son icône pour l'ouvrir sans l'interface du navigateur.

Synchronisation en direct entre plusieurs téléphones sur le même Wi-Fi :
1. Sur l'ordinateur qui contrôle les scores, ouvrez PowerShell dans le dossier du projet.
2. Lancez : powershell -ExecutionPolicy Bypass -File .\serve.ps1
3. Ouvrez sur chaque téléphone l'adresse réseau affichée par le serveur (http://IP-DE-L-ORDINATEUR:8000).
4. Laissez l'ordinateur allumé et la fenêtre PowerShell ouverte pendant le match.

Synchronisation en direct depuis GitHub Pages ou entre différents réseaux :
- La base Firebase Realtime Database du projet est utilisée automatiquement.
- Les données partagées sont enregistrées sous /state.
- Le mode test Firebase est temporaire (30 jours) et autorise l'accès public. Configurez des règles sécurisées avant toute utilisation durable.
