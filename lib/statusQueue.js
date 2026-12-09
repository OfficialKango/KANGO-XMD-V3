'use strict';

const MAX_PENDING = 300;

class StatusQueue {
    constructor(getSocket) {
        this.getSocket = getSocket;
        this.pending = [];
        this.processing = false;
        this.connected = false;
        this.seen = new Set();
        this.maxSeen = 2000;
        this.stats = { queued: 0, read: 0, reacted: 0, failed: 0, dropped: 0, maxDepth: 0 };
    }

    setConnected(connected) {
        this.connected = Boolean(connected);
        if (this.connected) void this._drain();
    }

    enqueue({ key, emoji, autoView, autoReact }) {
        const id = key?.id;
        const participant = key?.participant || key?.participantAlt || 'unknown';
        const dedupeKey = id ? participant + ':' + id : null;
        if (dedupeKey && this.seen.has(dedupeKey)) return false;
        if (dedupeKey) {
            this.seen.add(dedupeKey);
            if (this.seen.size > this.maxSeen) this.seen.delete(this.seen.values().next().value);
        }
        if (this.pending.length >= MAX_PENDING) {
            this.stats.dropped++;
            console.warn('[KANGO-STATUS] Background queue full; dropping oldest pending status task.');
            this.pending.shift();
        }
        this.pending.push({ key, emoji: emoji || '💚', autoView: Boolean(autoView), autoReact: Boolean(autoReact), queuedAt: Date.now() });
        this.stats.queued++;
        this.stats.maxDepth = Math.max(this.stats.maxDepth, this.pending.length);
        if (this.connected) void this._drain();
        return true;
    }

    async _drain() {
        if (this.processing || !this.connected) return;
        this.processing = true;
        try {
            while (this.connected && this.pending.length) {
                const task = this.pending.shift();
                try {
                    const socket = this.getSocket();
                    if (!socket || socket.ws?.isOpen === false) {
                        this.pending.unshift(task);
                        this.connected = false;
                        break;
                    }
                    if (task.autoView) {
                        await socket.readMessages([task.key]);
                        this.stats.read++;
                    }
                    if (task.autoReact && task.autoView) {
                        const participant = task.key.participant || task.key.participantAlt;
                        const messageId = task.key.id;
                        const botJid = await socket.decodeJid(socket.user.id);
                        if (participant && messageId && participant !== botJid) {
                            const statusJidList = [participant, task.key.participantAlt]
                                .filter((jid, index, list) => jid && list.indexOf(jid) === index);
                            await socket.sendMessage('status@broadcast', {
                                react: { text: task.emoji, key: task.key }
                            }, { statusJidList });
                            this.stats.reacted++;
                            console.log('[KANGO-STATUS] Reacted to status from ' + participant + ' with ' + task.emoji);
                        }
                    }
                } catch (error) {
                    if (!this.connected || !this.getSocket() || this.getSocket()?.ws?.isOpen === false) {
                        this.pending.unshift(task);
                        this.connected = false;
                        break;
                    }
                    this.stats.failed++;
                    console.error('[KANGO-STATUS] Background task failed:', error?.message || error);
                }
            }
        } finally {
            this.processing = false;
            if (this.connected && this.pending.length) void this._drain();
        }
    }

    snapshot() {
        return { ...this.stats, pending: this.pending.length, processing: this.processing, connected: this.connected };
    }
}

module.exports = StatusQueue;
