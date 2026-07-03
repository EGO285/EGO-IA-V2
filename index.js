const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
} = require('@whiskeysockets/baileys');
const { Boom } = require('@hapi/boom');
const pino = require('pino');
const readline = require('readline');
const qrcode = require('qrcode-terminal');

const {
  BOT_NAME,
  AUTH_FOLDER,
  USE_PAIRING_CODE,
  BOT_PHONE_NUMBER,
  RESET_COMMAND,
} = require('./src/config');
const { getHistory, addTurn, resetHistory } = require('./src/history');
const { askAI } = require('./src/aiClient');

const logger = pino({ level: 'warn' });

function question(text) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => rl.question(text, (ans) => { rl.close(); resolve(ans); }));
}

async function extractText(msg) {
  const m = msg.message;
  if (!m) return '';
  return (
    m.conversation ||
    m.extendedTextMessage?.text ||
    m.imageMessage?.caption ||
    m.videoMessage?.caption ||
    ''
  );
}

function isGroupJid(jid) {
  return jid.endsWith('@g.us');
}

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState(AUTH_FOLDER);
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    logger,
    printQRInTerminal: !USE_PAIRING_CODE,
    auth: state,
    browser: [BOT_NAME, 'Chrome', '1.0.0'],
  });

  // --- Connexion par code de jumelage (pas besoin de scanner un QR) ---
  if (USE_PAIRING_CODE && !sock.authState.creds.registered) {
    const phone = BOT_PHONE_NUMBER.replace(/[^0-9]/g, '');
    console.log(`\n[${BOT_NAME}] Demande d'un code de jumelage pour le numéro +${phone}...`);
    setTimeout(async () => {
      try {
        const code = await sock.requestPairingCode(phone);
        console.log(`\n=========================================`);
        console.log(` CODE DE JUMELAGE : ${code}`);
        console.log(` Ouvre WhatsApp > Paramètres > Appareils liés`);
        console.log(` > Lier un appareil > Lier avec un numéro`);
        console.log(`=========================================\n`);
      } catch (err) {
        console.error('Erreur lors de la génération du pairing code:', err);
      }
    }, 3000);
  }

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr && !USE_PAIRING_CODE) {
      qrcode.generate(qr, { small: true });
    }

    if (connection === 'close') {
      const statusCode = new Boom(lastDisconnect?.error)?.output?.statusCode;
      const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
      console.log('[connexion] Fermée. Reconnexion :', shouldReconnect);
      if (shouldReconnect) startBot();
    } else if (connection === 'open') {
      console.log(`✅ [${BOT_NAME}] Connecté à WhatsApp avec succès !`);
    }
  });

  sock.ev.on('creds.update', saveCreds);

  // --- Réception des messages ---
  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;

    for (const msg of messages) {
      try {
        await handleMessage(sock, msg);
      } catch (err) {
        console.error('[handleMessage] Erreur:', err);
      }
    }
  });

  return sock;
}

async function handleMessage(sock, msg) {
  if (!msg.message) return;
  if (msg.key.fromMe) return; // on ignore les messages envoyés par le bot lui-même

  const chatId = msg.key.remoteJid;
  if (!chatId || chatId === 'status@broadcast') return;

  const text = (await extractText(msg)).trim();
  if (!text) return;

  const group = isGroupJid(chatId);
  const botJid = sock.user.id.split(':')[0] + '@s.whatsapp.net';

  // --- Dans un groupe : on ne répond que si le bot est mentionné (@) ---
  if (group) {
    const contextInfo =
      msg.message.extendedTextMessage?.contextInfo ||
      msg.message.imageMessage?.contextInfo ||
      msg.message.videoMessage?.contextInfo;
    const mentionedJids = contextInfo?.mentionedJid || [];

    const botNumber = sock.user.id.split(':')[0];
    const isMentioned = mentionedJids.some((jid) => jid.startsWith(botNumber));

    if (!isMentioned) return; // pas taggé -> on ignore le message
  }

  // Identifiant utilisé pour l'historique : par personne en privé,
  // et par personne au sein d'un même groupe (pour ne pas mélanger les conversations)
  const senderId = msg.key.participant || msg.key.remoteJid;
  const historyKey = group ? `${chatId}::${senderId}` : chatId;

  // --- Commande de reset de l'historique ---
  if (text.toLowerCase().startsWith(RESET_COMMAND)) {
    resetHistory(historyKey);
    await sock.sendMessage(chatId, { text: `🔄 Historique réinitialisé.`, mentions: group ? [senderId] : undefined }, { quoted: msg });
    return;
  }

  // On nettoie le texte des mentions "@numéro" pour ne pas polluer le prompt
  const cleanText = text.replace(/@\d+/g, '').trim();
  if (!cleanText) return;

  await sock.sendPresenceUpdate('composing', chatId);

  const history = getHistory(historyKey);
  const messages = [...history, { role: 'user', content: cleanText }];

  const reply = await askAI(messages);

  addTurn(historyKey, 'user', cleanText);
  addTurn(historyKey, 'assistant', reply);

  await sock.sendMessage(
    chatId,
    { text: reply, mentions: group ? [senderId] : undefined },
    { quoted: msg }
  );
  await sock.sendPresenceUpdate('paused', chatId);
}

startBot().catch((err) => console.error('Erreur au démarrage:', err));
