
import crypto from 'crypto';

const BOT_JID = '867051314767696@bot';

export function buildRichHtmlMessage(html, { title = '' } = {}) {
  const id = crypto.randomUUID();
  const payload = { response_id: id, sections: [{ view_model: {
    primitive: { __typename: 'GenAIaeacdsnwHtmlPrimitive', payload: html, trusted_sources: [] },
    __typename: 'GenAISingleLayoutViewModel' } }] };
  return { messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2,
      botMetadata: { messageDisclaimerText: '', botResponseId: id } },
    botForwardedMessage: { message: { richResponseMessage: {
      messageType: 1,
      submessages: title ? [{ messageType: 2, messageText: title }] : [],
      contextInfo: { forwardingScore: 1, isForwarded: true,
        forwardedAiBotMessageInfo: { botJid: BOT_JID }, forwardOrigin: 4 },
      unifiedResponse: { data: Buffer.from(JSON.stringify(payload)).toString('base64') },
    } } } };
}

export async function senderRichHtml(hc, jid, html, opts = {}) {
  await hc.relayMessage(jid, buildRichHtmlMessage(html, { title: opts.title }), {});
}
