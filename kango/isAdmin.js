"use strict";

function normalizeJid(value) {
    if (!value || typeof value !== "string") return null;
    const raw = value.trim();
    if (!raw) return null;
    const at = raw.indexOf("@");
    if (at < 0) return /^\d+$/.test(raw) ? `${raw}@s.whatsapp.net` : raw;
    const user = raw.slice(0, at).split(":")[0];
    const server = raw.slice(at + 1);
    return user && server ? `${user}@${server}` : raw;
}

// Keep only real identifier forms. A LID's numeric-looking local part is
// unrelated to a phone number and must never be converted by string shape.
function addJidVariants(target, value) {
    const normalized = normalizeJid(value);
    if (!normalized) return;
    target.add(String(value).trim());
    target.add(normalized);
}

async function addMappedJidVariants(sock, target, value) {
    addJidVariants(target, value);
    const normalized = normalizeJid(value);
    if (!normalized || !normalized.includes("@")) return;

    const mapping = sock?.signalRepository?.lidMapping;
    try {
        if (normalized.endsWith("@lid") && typeof mapping?.getPNForLID === "function") {
            const pn = await mapping.getPNForLID(normalized);
            addJidVariants(target, pn);
        } else if (
            normalized.endsWith("@s.whatsapp.net") &&
            typeof mapping?.getLIDForPN === "function"
        ) {
            const lid = await mapping.getLIDForPN(normalized);
            addJidVariants(target, lid);
        }
    } catch (error) {
        console.warn(`[KANGO-XMD] LID/PN mapping lookup failed safely: ${error.message}`);
    }
}


async function resolvePNJid(sock, value) {
    const normalized = normalizeJid(value);
    if (!normalized || !normalized.endsWith("@lid")) return normalized;
    const mapping = sock?.signalRepository?.lidMapping;
    if (typeof mapping?.getPNForLID !== "function") return null;
    try {
        const pn = await mapping.getPNForLID(normalized);
        const resolved = normalizeJid(pn);
        return resolved && resolved.endsWith("@s.whatsapp.net") ? resolved : null;
    } catch (error) {
        console.warn(`[KANGO-XMD] Could not resolve PN for LID: ${error.message}`);
        return null;
    }
}

async function getIdentityDisplay(sock, value, participant = {}) {
    const raw = normalizeJid(value || participant?.id || participant?.jid || participant?.lid);
    const explicitPhone = normalizeJid(participant?.phoneNumber || participant?.phone);
    const phoneJid = explicitPhone?.endsWith("@s.whatsapp.net")
        ? explicitPhone
        : (raw?.endsWith("@s.whatsapp.net") ? raw : await resolvePNJid(sock, raw));
    const contacts = sock?.store?.contacts || {};
    const contact = contacts[raw] || (phoneJid ? contacts[phoneJid] : null) ||
        Object.values(contacts).find(item => item && (item.id === raw || item.lid === raw ||
            (phoneJid && (item.id === phoneJid || item.phoneNumber === phoneJid)))) || {};
    const username = participant?.username || contact.username || participant?.verifiedName || contact.verifiedName || '';
    const savedName = contact.name || contact.notify || participant?.name || participant?.notify || '';
    const digits = phoneJid?.endsWith("@s.whatsapp.net")
        ? phoneJid.split('@')[0].split(':')[0].replace(/[^0-9]/g, '')
        : '';

    // WhatsApp turns an @number token into its native green, tappable mention
    // when the matching PN JID is included in contextInfo. A bare @username is
    // only text and is not a reliable WhatsApp mention token.
    if (digits && phoneJid) {
        const mentionText = `@${digits}`;
        return {
            label: mentionText,
            text: mentionText,
            mentionJid: phoneJid,
            phoneJid,
            username: username ? `@${String(username).replace(/^@/, '')}` : null,
            savedName: savedName || null,
            available: true,
        };
    }

    // Preserve a LID internally for mention routing if no phone number is
    // exposed, but never show the LID itself in the message text.
    if (raw?.endsWith('@lid') && username) {
        const visibleUsername = `@${String(username).replace(/^@/, '')}`;
        return { label: visibleUsername, text: visibleUsername, mentionJid: raw, phoneJid: null, username: visibleUsername, savedName: savedName || null, available: true };
    }

    return {
        label: 'Phone number unavailable (WhatsApp privacy)',
        text: 'Phone number unavailable (WhatsApp privacy)',
        mentionJid: null,
        phoneJid: null,
        username: username ? `@${String(username).replace(/^@/, '')}` : null,
        savedName: savedName || null,
        available: false,
    };
}

function jidMatches(left, right) {
    const leftVariants = new Set();
    const rightVariants = new Set();
    addJidVariants(leftVariants, left);
    addJidVariants(rightVariants, right);
    return [...leftVariants].some(value => rightVariants.has(value));
}

function participantMatches(participant, candidates) {
    return [
        participant?.id,
        participant?.jid,
        participant?.lid,
        participant?.phoneNumber,
        participant?.phone,
    ].some(value => {
        const variants = new Set();
        addJidVariants(variants, value);
        return [...variants].some(candidate => candidates.has(candidate));
    });
}

async function isAdmin(sock, chatId, senderId, message = null) {
    try {
        const groupMetadata = await sock.groupMetadata(chatId);
        const participants = Array.isArray(groupMetadata?.participants)
            ? groupMetadata.participants
            : [];

        const senderCandidates = new Set();
        const senderValues = [
            senderId,
            message?.key?.participant,
            message?.key?.participantAlt,
            message?.key?.participantPn,
            message?.key?.senderPn,
            message?.participant,
            message?.participantAlt,
            message?.participantPn,
            message?.senderPn,
        ];
        for (const value of senderValues) {
            await addMappedJidVariants(sock, senderCandidates, value);
        }

        const botCandidates = new Set();
        const botValues = [
            sock.user?.id,
            sock.user?.lid,
            sock.user?.jid,
            sock.user?.phoneNumber,
        ];
        for (const value of botValues) {
            await addMappedJidVariants(sock, botCandidates, value);
        }

        const isAdminRole = participant => participant && (
            participant.admin === "admin" || participant.admin === "superadmin"
        );
        const sender = participants.find(participant => participantMatches(participant, senderCandidates));
        const bot = participants.find(participant => participantMatches(participant, botCandidates));

        return {
            isSenderAdmin: Boolean(isAdminRole(sender)),
            isBotAdmin: Boolean(isAdminRole(bot)),
        };
    } catch (error) {
        console.error(`[KANGO-XMD] Admin lookup failed: ${error.message}`);
        return { isSenderAdmin: false, isBotAdmin: false };
    }
}

module.exports = isAdmin;
module.exports.addJidVariants = addJidVariants;
module.exports.jidMatches = jidMatches;
module.exports.participantMatches = participantMatches;
module.exports.addMappedJidVariants = addMappedJidVariants;
module.exports.resolvePNJid = resolvePNJid;

module.exports.getIdentityDisplay = getIdentityDisplay;
