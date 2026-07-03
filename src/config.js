require('dotenv').config();

module.exports = {
  // Nom du bot et de son concepteur (visibles dans les réponses de l'IA)
  BOT_NAME: process.env.BOT_NAME || 'EGO AI',
  CREATOR_NAME: process.env.CREATOR_NAME || 'EGO ATLAS',

  // Numéro WhatsApp du bot (format international, SANS le + et sans espaces)
  // Utilisé uniquement pour la connexion par "pairing code" (sans QR code)
  BOT_PHONE_NUMBER: process.env.BOT_PHONE_NUMBER || '22361872227',

  // Faut-il se connecter avec un code de jumelage (pairing code) plutôt qu'un QR code ?
  USE_PAIRING_CODE: (process.env.USE_PAIRING_CODE || 'true').toLowerCase() === 'true',

  // --- Fournisseur IA ---
  // 'anthropic'  -> API Claude directe (api.anthropic.com)
  // 'openrouter' -> API OpenRouter (openrouter.ai), compatible OpenAI, accès à de nombreux modèles
  AI_PROVIDER: (process.env.AI_PROVIDER || 'openrouter').toLowerCase(),

  // --- API Anthropic (si AI_PROVIDER=anthropic) ---
  ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
  ANTHROPIC_MODEL: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5',

  // --- API OpenRouter (si AI_PROVIDER=openrouter) ---
  OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY,
  // Exemples de modèles dispo sur OpenRouter : 'anthropic/claude-sonnet-5',
  // 'openai/gpt-4.1', 'meta-llama/llama-3.3-70b-instruct', 'google/gemini-2.5-flash', etc.
  OPENROUTER_MODEL: process.env.OPENROUTER_MODEL || 'anthropic/claude-sonnet-5',
  // Optionnels mais recommandés par OpenRouter pour le classement dans leurs stats
  OPENROUTER_SITE_URL: process.env.OPENROUTER_SITE_URL || 'https://render.com',
  OPENROUTER_APP_NAME: process.env.OPENROUTER_APP_NAME || 'EGO AI',

  AI_MAX_TOKENS: parseInt(process.env.AI_MAX_TOKENS || '800', 10),

  // Nombre de messages (user+assistant) conservés en mémoire par conversation
  HISTORY_LIMIT: parseInt(process.env.HISTORY_LIMIT || '20', 10),

  // Dossier où sont stockées les sessions WhatsApp (auth) et l'historique
  AUTH_FOLDER: process.env.AUTH_FOLDER || './auth_info',
  HISTORY_FILE: process.env.HISTORY_FILE || './data/history.json',

  // Préfixe de commande admin optionnel (ex: /reset pour vider l'historique)
  RESET_COMMAND: '/reset',
};
