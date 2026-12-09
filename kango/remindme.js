'use strict';

const sharedStore = require('../lib/database');
const { parseTime } = require('./timeparser');

let reminders = [];
let initPromise = null;

async function initReminders() {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    const saved = await sharedStore.get('reminders:all');
    reminders = Array.isArray(saved) ? saved.filter(item => item && typeof item === 'object') : [];
    const now = Date.now();
    reminders = reminders.filter(reminder => Number(reminder.time) > now);
    await saveReminders();
    restoreReminders();
    console.log(`[KANGO-REMINDERS] Loaded ${reminders.length} pending reminder(s) from ${sharedStore.selectedType()}.`);
  })().catch(error => {
    initPromise = null;
    throw error;
  });
  return initPromise;
}

async function saveReminders() {
  await sharedStore.set('reminders:all', reminders);
}

async function addReminder(chatId, message, time, sendCallback) {
  await initReminders();
  const reminder = { id: Date.now(), chat: chatId, message, time };
  reminders.push(reminder);
  await saveReminders();
  scheduleReminder(reminder, sendCallback);
  return reminder;
}

async function getReminders(chatId) {
  await initReminders();
  return reminders.filter(reminder => reminder.chat === chatId);
}

function scheduleReminder(reminder, sendCallback) {
  const delay = Number(reminder.time) - Date.now();
  if (delay <= 0) return;

  const fire = async () => {
    try {
      await sendCallback(reminder);
      await removeReminder(reminder.id);
    } catch (error) {
      console.error('[KANGO-REMINDERS] Delivery failed; retaining reminder for retry:', error.message);
      const retry = setTimeout(() => void fire(), 60 * 1000);
      retry.unref?.();
    }
  };

  if (delay > 2147483647) {
    const interval = setInterval(() => {
      if (Number(reminder.time) <= Date.now()) {
        clearInterval(interval);
        void fire();
      }
    }, 2147483647);
    interval.unref?.();
  } else {
    const timeout = setTimeout(() => void fire(), delay);
    timeout.unref?.();
  }
}

function restoreReminders() {
  for (const reminder of reminders) {
    scheduleReminder(reminder, async item => {
      if (!global.Kango?.sendMessage) throw new Error('WhatsApp connection is not ready.');
      await global.Kango.sendMessage(item.chat, { text: `⏰ Reminder:\n${item.message}` });
    });
  }
}

async function removeReminder(id) {
  await initReminders();
  reminders = reminders.filter(reminder => reminder.id !== id);
  await saveReminders();
}

module.exports = { initReminders, addReminder, getReminders, removeReminder, parseTime };
