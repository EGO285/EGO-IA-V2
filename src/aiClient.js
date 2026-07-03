const {
  AI_PROVIDER,
  ANTHROPIC_API_KEY,
  ANTHROPIC_MODEL,
  OPENROUTER_API_KEY,
  OPENROUTER_MODEL,
  OPENROUTER_SITE_URL,
  OPENROUTER_APP_NAME,
  AI_MAX_TOKENS,
  BOT_NAME,
  CREATOR_NAME,
} = require('./config');

const SYSTEM_PROMPT = `Tu es ${BOT_NAME}, un assistant IA conversationnel qui répond sur WhatsApp.
Tu as été conçu par ${CREATOR_NAME}. Si on te demande qui t'a créé/développé/conçu, réponds que c'est ${CREATOR_NAME}.
Réponds toujours en français sauf si l'utilisateur t'écrit dans une autre langue, auquel cas tu réponds dans sa langue.
Sois naturel, chaleureux et concis (adapté à des messages WhatsApp, évite les pavés inutiles).
Tu peux utiliser des emojis avec modération si c'est approprié.`;

/**
 * Appelle l'API Claude (Anthropic) directement.
 */
async function askAnthropic(messages) {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: ANTHROPIC_MODEL,
      max_tokens: AI_MAX_TOKENS,
      system: SYSTEM_PROMPT,
      messages,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error('[aiClient/anthropic] Erreur API:', response.status, errText);
    throw new Error('anthropic_api_error');
  }

  const data = await response.json();
  const textBlock = (data.content || []).find((b) => b.type === 'text');
  return textBlock ? textBlock.text.trim() : "Je n'ai pas pu générer de réponse.";
}

/**
 * Appelle l'API OpenRouter (compatible OpenAI - endpoint /chat/completions).
 */
async function askOpenRouter(messages) {
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${OPENROUTER_API_KEY}`,
      // Ces deux en-têtes sont optionnels mais recommandés par OpenRouter
      'HTTP-Referer': OPENROUTER_SITE_URL,
      'X-Title': OPENROUTER_APP_NAME,
    },
    body: JSON.stringify({
      model: OPENROUTER_MODEL,
      max_tokens: AI_MAX_TOKENS,
      messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...messages],
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error('[aiClient/openrouter] Erreur API:', response.status, errText);
    throw new Error('openrouter_api_error');
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  return content ? content.trim() : "Je n'ai pas pu générer de réponse.";
}

/**
 * Appelle l'API IA configurée (Anthropic ou OpenRouter) avec l'historique de la conversation.
 * @param {Array<{role: 'user'|'assistant', content: string}>} messages
 * @returns {Promise<string>}
 */
async function askAI(messages) {
  try {
    if (AI_PROVIDER === 'openrouter') {
      if (!OPENROUTER_API_KEY) {
        return "⚠️ Aucune clé API OpenRouter configurée. Ajoute OPENROUTER_API_KEY dans les variables d'environnement.";
      }
      return await askOpenRouter(messages);
    }

    if (!ANTHROPIC_API_KEY) {
      return "⚠️ Aucune clé API Anthropic configurée. Ajoute ANTHROPIC_API_KEY dans les variables d'environnement.";
    }
    return await askAnthropic(messages);
  } catch (err) {
    console.error('[aiClient] Exception:', err.message);
    return "Désolé, je rencontre un souci technique pour te répondre là 😕 (réessaie dans un instant).";
  }
}

module.exports = { askAI, SYSTEM_PROMPT };
