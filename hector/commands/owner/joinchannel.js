const { resolveNewsletterInvite, followNewsletter } = require('../../../lib/newsletterRaw');

module.exports = [{
    command: ['joinchannel'],
    alias: ['followchannel'],
    operate: async ({ Kango, m, reply, isCreator, mess, args, text }) => {
        if (!isCreator) return reply(mess.owner);

        const input = String(args?.[0] || text || '').trim();
        if (!input) {
            return reply('Usage: .joinchannel <WhatsApp Channel link or invite code>\nExample: .joinchannel https://whatsapp.com/channel/0029VbEZrbFBlHpm2PoSPl41');
        }

        const match = input.match(/(?:https?:\/\/)?(?:www\.)?whatsapp\.com\/channel\/([A-Za-z0-9_-]+)/i);
        const inviteCode = match ? match[1] : input;
        try {
            const channelJid = await resolveNewsletterInvite(Kango, inviteCode);
            const result = await followNewsletter(Kango, channelJid);
            return reply(`✅ Follow confirmed for channel: ${channelJid}\nStatus: ${result.state}`);
        } catch (error) {
            console.error('[JOINCHANNEL] Failed:', error);
            return reply('❌ Could not confirm channel follow: ' + (error?.message || String(error)));
        }
    }
}];
