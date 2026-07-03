const fs = require('fs');
const path = require('path');
const { HISTORY_FILE, HISTORY_LIMIT } = require('./config');

// Structure en mémoire : { [chatId]: [ {role: 'user'|'assistant', content: '...'}, ... ] }
let store = {};

function ensureDir() {
  const dir = path.dirname(HISTORY_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function load() {
  try {
    ensureDir();
    if (fs.existsSync(HISTORY_FILE)) {
      store = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf-8'));
    }
  } catch (err) {
    console.error('[history] Erreur de chargement, on repart de zéro:', err.message);
    store = {};
  }
}

function persist() {
  try {
    ensureDir();
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(store, null, 2));
  } catch (err) {
    console.error('[history] Erreur de sauvegarde:', err.message);
  }
}

function getHistory(chatId) {
  return store[chatId] || [];
}

function addTurn(chatId, role, content) {
  if (!store[chatId]) store[chatId] = [];
  store[chatId].push({ role, content });

  // On garde seulement les N derniers messages pour ne pas exploser le contexte
  if (store[chatId].length > HISTORY_LIMIT) {
    store[chatId] = store[chatId].slice(-HISTORY_LIMIT);
  }
  persist();
}

function resetHistory(chatId) {
  store[chatId] = [];
  persist();
}

load();

module.exports = { getHistory, addTurn, resetHistory };
