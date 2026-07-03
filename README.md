# EGO AI — Bot WhatsApp propulsé par Claude

Bot WhatsApp qui :
- 💬 Répond automatiquement à **tous** les messages privés.
- 👥 Dans les **groupes**, ne répond que si on le **@mentionne**.
- 🧠 Garde un **historique de conversation** par utilisateur (mémoire de contexte).
- 🤖 Se présente comme **EGO AI**, conçu par **EGO ATLAS**.
- ☁️ Prévu pour être déployé sur **Render**.

Basé sur [Baileys](https://github.com/WhiskeySockets/Baileys) (pas de Chrome/Puppeteer nécessaire, donc léger et adapté à Render).

**Fournisseur IA au choix** :
- 🔀 **OpenRouter** (par défaut) — une seule clé, accès à des dizaines de modèles (Claude, GPT, Gemini, Llama...). Clé sur https://openrouter.ai/keys
- 🅰️ **Anthropic direct** — API Claude en direct. Clé sur https://console.anthropic.com/

Le choix se fait via la variable `AI_PROVIDER` (`openrouter` ou `anthropic`).

---

## 1. Installation en local

```bash
npm install
cp .env.example .env
# puis édite .env : garde AI_PROVIDER=openrouter et ajoute ta clé OPENROUTER_API_KEY
# (ou passe AI_PROVIDER=anthropic + ANTHROPIC_API_KEY si tu préfères l'API Claude directe)
npm start
```

Au premier démarrage, un **code de jumelage** (pairing code) s'affiche dans le terminal :

```
=========================================
 CODE DE JUMELAGE : ABCD-1234
 Ouvre WhatsApp > Paramètres > Appareils liés
 > Lier un appareil > Lier avec un numéro
=========================================
```

Sur le téléphone qui possède le numéro **22361872227** :
`WhatsApp > Paramètres > Appareils liés > Lier un appareil > Lier avec un numéro de téléphone` puis entre le code affiché.

> Si tu préfères scanner un QR code classique plutôt qu'un pairing code, mets `USE_PAIRING_CODE=false` dans `.env`.

Une fois connecté, la session est sauvegardée dans le dossier `auth_info/` — plus besoin de se reconnecter tant que ce dossier existe et que WhatsApp ne déconnecte pas l'appareil.

---

## 2. Déploiement sur Render

### Étape 1 — Pousser le code sur GitHub
Crée un repo GitHub et pousse-y ce dossier.

### Étape 2 — Créer le service sur Render
1. Sur [render.com](https://render.com), clique **New > Background Worker** (pas "Web Service", car ce bot n'écoute aucun port HTTP).
2. Connecte ton repo GitHub.
3. Render détectera `render.yaml`, ou configure manuellement :
   - **Build command** : `npm install`
   - **Start command** : `npm start`
4. Ajoute la variable d'environnement **`OPENROUTER_API_KEY`** (secrète, ne pas la mettre dans le code) dans l'onglet *Environment*.
5. Vérifie/ajuste les autres variables (`BOT_NAME`, `CREATOR_NAME`, `BOT_PHONE_NUMBER`, `OPENROUTER_MODEL`, etc.) — voir `.env.example`.

### Étape 3 — Récupérer le pairing code depuis les logs Render
Une fois déployé, va dans l'onglet **Logs** du service Render : le code de jumelage y apparaîtra comme en local. Entre-le sur le téléphone lié au numéro **22361872227** pour connecter le bot.

### ⚠️ Important : persistance de la session
Le plan **gratuit** de Render **n'a pas de disque persistant** : à chaque redéploiement/redémarrage, le dossier `auth_info/` sera perdu et il faudra se reconnecter (nouveau pairing code).
Pour éviter ça :
- Passe sur un plan payant Render avec un **disque persistant** (`render.yaml` inclut déjà la config `disk:` — décommente/adapte-la, un disque payant est requis), **ou**
- Accepte de refaire le pairing après chaque redéploiement (acceptable si tu ne redéploies pas souvent).

---

## 3. Fonctionnement

- **Message privé** → le bot répond toujours.
- **Message de groupe** → le bot ne répond **que** si tu le tagues avec `@` (mention WhatsApp classique du numéro du bot).
- **Historique** : chaque utilisateur (et chaque utilisateur *au sein d'un groupe*) a son propre historique, limité aux `HISTORY_LIMIT` derniers échanges (20 par défaut) pour rester rapide et peu coûteux en tokens.
- **Commande `/reset`** : tape `/reset` (en privé, ou en mentionnant le bot dans un groupe) pour vider l'historique de la conversation en cours.
- **Identité** : si on demande "qui t'a créé ?", le bot répond systématiquement **EGO ATLAS**.

---

## 4. Structure du projet

```
ego-ai-bot/
├── index.js              # Point d'entrée, connexion WhatsApp + routage des messages
├── src/
│   ├── config.js          # Toutes les variables de configuration
│   ├── aiClient.js        # Appel à l'API Claude (Anthropic)
│   └── history.js         # Gestion de l'historique par conversation
├── data/history.json      # Historique persistant (créé automatiquement)
├── auth_info/              # Session WhatsApp (créé automatiquement, NE PAS versionner)
├── render.yaml             # Config de déploiement Render
├── .env.example
└── package.json
```

---

## 5. Personnalisation rapide

- **Changer le modèle IA (OpenRouter)** : variable `OPENROUTER_MODEL`, ex : `openai/gpt-4.1`, `google/gemini-2.5-flash`, `meta-llama/llama-3.3-70b-instruct` — liste complète sur https://openrouter.ai/models
- **Changer le ton/personnalité** : édite le `SYSTEM_PROMPT` dans `src/aiClient.js`.
- **Changer la longueur de mémoire** : variable `HISTORY_LIMIT`.
- **Repasser sur Claude en direct** : mets `AI_PROVIDER=anthropic` + `ANTHROPIC_API_KEY`.

---

## 6. Dépannage

- **"Aucune clé API n'est configurée"** → vérifie que `ANTHROPIC_API_KEY` est bien définie dans les variables d'environnement Render (ou `.env` en local).
- **Le bot ne répond pas dans un groupe** → assure-toi de bien le **mentionner (@)** dans le message, pas juste de citer/répondre à un de ses messages.
- **Déconnexions fréquentes** → WhatsApp peut déconnecter un appareil lié après une longue période d'inactivité ou plusieurs connexions simultanées ; il suffit de relancer le pairing.
