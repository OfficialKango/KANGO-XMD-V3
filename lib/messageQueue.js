'use strict';

const SEND_TIMEOUT = 20000;
const SEND_SPACING_MS = 50;
const MAX_HIGH_QUEUE = 500;
const MAX_STATUS_QUEUE = 300;
const HIGH_CONCURRENCY = 2;
const STATUS_CONCURRENCY = 1;

class SessionQueue {
    constructor(sessionId) {
        this.sessionId = sessionId;
        this.high = [];
        this.status = [];
        this.activeHigh = 0;
        this.activeStatus = 0;
        this.connected = false;
        this.currentSocket = null;
        this.currentSender = null;
        this.activeJids = new Set();
        this.nextDispatchAt = 0;
        this.stats = {
            sent: 0, failed: 0, retried: 0, timedOut: 0,
            lastLatencyMs: 0, averageLatencyMs: 0, lastQueueWaitMs: 0,
            maxQueueDepth: 0, lastError: null, lastErrorAt: null
        };
    }

    attachSocket(sock, originalSendMessage) {
        this.currentSocket = sock;
        this.currentSender = originalSendMessage;
        this.connected = false;
    }

    setConnected(sock, connected) {
        if (sock && this.currentSocket !== sock) return;
        this.connected = Boolean(connected);
        if (this.connected) this._pump();
    }

    enqueue(jid, content, options, lane = 'high') {
        return new Promise((resolve, reject) => {
            const target = lane === 'status' ? this.status : this.high;
            const limit = lane === 'status' ? MAX_STATUS_QUEUE : MAX_HIGH_QUEUE;
            if (target.length >= limit) {
                this.stats.failed++;
                return reject(Object.assign(new Error('WhatsApp ' + lane + ' queue is full'), { code: 'KANGO_QUEUE_FULL' }));
            }
            target.push({ jid, content, options, resolve, reject, queuedAt: Date.now(), lane });
            this.stats.maxQueueDepth = Math.max(this.stats.maxQueueDepth, this.high.length + this.status.length);
            this._pump();
        });
    }

    _take(queue) {
        const index = queue.findIndex(item => !this.activeJids.has(item.jid));
        if (index < 0) return null;
        const [item] = queue.splice(index, 1);
        this.activeJids.add(item.jid);
        return item;
    }

    _pump() {
        if (!this.connected || !this.currentSender) return;
        while (this.activeHigh < HIGH_CONCURRENCY) {
            const item = this._take(this.high);
            if (!item) break;
            this.activeHigh++;
            void this._run(item);
        }
        while (this.activeStatus < STATUS_CONCURRENCY) {
            const item = this._take(this.status);
            if (!item) break;
            this.activeStatus++;
            void this._run(item);
        }
    }

    async _run(item) {
        const dispatchAt = Math.max(Date.now(), this.nextDispatchAt);
        this.nextDispatchAt = dispatchAt + SEND_SPACING_MS;
        const spacingWait = dispatchAt - Date.now();
        if (spacingWait > 0) await new Promise(resolve => setTimeout(resolve, spacingWait));
        const startedAt = Date.now();
        this.stats.lastQueueWaitMs = startedAt - item.queuedAt;
        try {
            if (!this.connected || !this.currentSender) {
                throw Object.assign(new Error('WhatsApp socket disconnected before send'), { code: 'KANGO_SOCKET_NOT_OPEN' });
            }
            const sender = this.currentSender;
            const operation = Promise.resolve().then(() => sender(item.jid, item.content, item.options));
            let timer;
            const timeout = new Promise((_, reject) => {
                timer = setTimeout(() => reject(Object.assign(
                    new Error('WhatsApp sendMessage did not resolve within ' + SEND_TIMEOUT + 'ms'),
                    { code: 'KANGO_SEND_TIMEOUT' }
                )), SEND_TIMEOUT);
            });
            const result = await Promise.race([operation, timeout]).finally(() => clearTimeout(timer));
            const latency = Date.now() - startedAt;
            this.stats.sent++;
            this.stats.lastLatencyMs = latency;
            this.stats.averageLatencyMs = Math.round(
                ((this.stats.averageLatencyMs * (this.stats.sent - 1)) + latency) / this.stats.sent
            );
            item.resolve(result);
        } catch (error) {
            this.stats.failed++;
            if (error?.code === 'KANGO_SEND_TIMEOUT') this.stats.timedOut++;
            this.stats.lastError = error?.message || String(error);
            this.stats.lastErrorAt = new Date().toISOString();
            // Never retry an ambiguous send: WhatsApp may have accepted it even if
            // the acknowledgement was delayed. Retrying could duplicate messages.
            item.reject(error);
        } finally {
            this.activeJids.delete(item.jid);
            if (item.lane === 'status') this.activeStatus--;
            else this.activeHigh--;
            this._pump();
        }
    }

    stats_snapshot() {
        return {
            ...this.stats,
            pending: this.high.length + this.status.length,
            highPending: this.high.length,
            statusPending: this.status.length,
            activeHigh: this.activeHigh,
            activeStatus: this.activeStatus,
            connected: this.connected,
            processing: this.activeHigh + this.activeStatus > 0,
            session: this.sessionId
        };
    }
}

const queues = new Map();
function getQueue(sessionId) {
    const key = String(sessionId || 'main');
    if (!queues.has(key)) queues.set(key, new SessionQueue(key));
    return queues.get(key);
}

function patchSocket(sock, sessionId) {
    const id = sessionId || sock._sessionNumber || 'main';
    const queue = getQueue(id);
    const originalSendMessage = sock.sendMessage.bind(sock);
    queue.attachSocket(sock, originalSendMessage);
    sock.sendMessage = (jid, content, options) => {
        if (sock.ws && sock.ws.isOpen === false) {
            return Promise.reject(Object.assign(new Error('WhatsApp socket is not open'), { code: 'KANGO_SOCKET_NOT_OPEN' }));
        }
        const lane = jid === 'status@broadcast' ? 'status' : 'high';
        return queue.enqueue(jid, content, options, lane);
    };
    sock._queueId = id;
    return sock;
}

function setSocketConnected(sock, connected, sessionId = 'main') {
    getQueue(sessionId).setConnected(sock, connected);
}

function getStats(sessionId) {
    if (sessionId) return queues.get(String(sessionId))?.stats_snapshot() || null;
    return Array.from(queues.values()).map(queue => queue.stats_snapshot());
}

module.exports = { patchSocket, setSocketConnected, getStats };
