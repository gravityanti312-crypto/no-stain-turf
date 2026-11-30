// Shared by api/quote.js and api/referral.js (the leading _ means Vercel
// doesn't make this file a page of its own).
//
// Sends through Resend from the TurfGlow domain. If Resend refuses that sender
// (domain not verified yet, or verification lost), it sends once more from
// Resend's shared address, so a lead email is never dropped.

const FROM = 'TurfGlow Cleaning <quotes@turfglowcleaning.com>';
const BACKUP_FROM = 'TurfGlow Cleaning <onboarding@resend.dev>';

async function sendResend(payload, key) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  const post = (from) => fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify(Object.assign({}, payload, { from: from })),
    signal: controller.signal
  });
  try {
    let r = await post(FROM);
    if (r.status === 403) {
      console.error('Resend refused ' + FROM + ', using the backup sender:', (await r.text()).slice(0, 300));
      r = await post(BACKUP_FROM);
    }
    if (!r.ok) console.error('Resend send failed:', r.status, (await r.text()).slice(0, 300));
    return r.ok;
  } catch (e) {
    console.error('Resend send failed:', String((e && e.message) || e));
    return false;
  } finally { clearTimeout(timer); }
}

module.exports = { sendResend };
