/**
 * Axion Regulus — contact form backend with company-email verification (OTP).
 *
 * A Cloudflare Worker. The static site (GitHub Pages) calls it from the contact
 * form; see _worker/README.md for deployment. Endpoints (all POST, JSON):
 *
 *   /send-code    {email, lang}            -> {ok}            emails a 6-digit code
 *   /verify-code  {email, code}            -> {ok, token}     token proves the email was verified
 *   /submit       {token, inquiry, fields, _honey} -> {ok}    emails the inquiry to MAIL_TO
 *                 (demo and trial requests need the token, so a verified company email;
 *                 other inquiries accept any real address, personal ones included)
 *
 * Errors come back as {ok:false, error:"<code>"} with a 4xx/5xx status. Codes:
 *   invalid_email, personal_email, disposable_email, no_mail_server, rate_limited, bad_code,
 *   too_many_attempts, code_expired, unverified, server_error
 *
 * Bindings (wrangler.toml):
 *   OTP_KV          KV namespace: pending codes and rate-limit counters
 *   RESEND_API_KEY  secret: API key of resend.com, which sends the emails
 *   TOKEN_SECRET    secret: long random string used to sign verification tokens
 *   MAIL_FROM       e.g. "Axion Regulus <verify@axionast.com>" (domain verified in Resend)
 *   MAIL_TO         where inquiries go, e.g. "info@axionast.com"
 *   ALLOWED_ORIGINS comma-separated origins allowed to call the API
 */

const CODE_TTL = 10 * 60;          // a code is valid for 10 minutes
const MAX_ATTEMPTS = 5;            // wrong guesses before a code is thrown away
const RESEND_GAP = 60;             // seconds between two codes for one address
const MAX_CODES_PER_EMAIL = 5;     // per hour
const MAX_CODES_PER_IP = 10;       // per hour
const MAX_SUBMITS_PER_IP = 10;     // per hour
const TOKEN_TTL = 60 * 60;         // a verified email can be used to submit for 1 hour
// Inquiry types (the form's data-inquiry values) that need a verified company email
const CODE_REQUIRED = new Set(['demo', 'trial']);
const CODE_LABELS = { demo: 'Demo request', trial: 'Free trial request' };

// Free / personal mailbox providers. Company email is required, so these are refused.
const PERSONAL_DOMAINS = new Set(`
gmail.com googlemail.com yahoo.com yahoo.co.uk yahoo.co.in yahoo.fr yahoo.de yahoo.es yahoo.it
yahoo.co.jp yahoo.com.br ymail.com rocketmail.com hotmail.com hotmail.co.uk hotmail.fr hotmail.de
hotmail.it hotmail.es outlook.com outlook.fr outlook.de outlook.es outlook.it live.com live.co.uk
live.fr live.de live.it msn.com passport.com aol.com aim.com icloud.com me.com mac.com
proton.me protonmail.com protonmail.ch pm.me tutanota.com tutanota.de tuta.io tutamail.com
gmx.com gmx.net gmx.de gmx.at gmx.ch gmx.fr web.de t-online.de freenet.de arcor.de
mail.com email.com usa.com post.com zoho.com zohomail.com yandex.com yandex.ru ya.ru mail.ru
inbox.ru list.ru bk.ru rambler.ru qq.com 163.com 126.com yeah.net sina.com sina.cn sohu.com
aliyun.com foxmail.com 139.com naver.com hanmail.net daum.net kakao.com nate.com
rediffmail.com orange.fr wanadoo.fr free.fr laposte.net sfr.fr libero.it virgilio.it alice.it
tiscali.it bol.com.br uol.com.br terra.com.br hey.com fastmail.com fastmail.fm hushmail.com
mailfence.com seznam.cz wp.pl o2.pl interia.pl onet.pl btinternet.com sky.com virginmedia.com
comcast.net verizon.net att.net sbcglobal.net bellsouth.net cox.net charter.net shaw.ca rogers.com
bigpond.com optusnet.com.au xtra.co.nz
`.trim().split(/\s+/));

// Disposable / throwaway inbox services.
const DISPOSABLE_DOMAINS = new Set(`
mailinator.com guerrillamail.com guerrillamail.net guerrillamail.org sharklasers.com grr.la
10minutemail.com 10minutemail.net temp-mail.org tempmail.com tempmail.net temp-mail.io tempmailo.com
throwawaymail.com yopmail.com yopmail.fr yopmail.net getnada.com nada.email dispostable.com
trashmail.com trashmail.de mailnesia.com maildrop.cc mintemail.com mohmal.com emailondeck.com
fakeinbox.com spamgourmet.com mailcatch.com moakt.com tempr.email discard.email burnermail.io
33mail.com anonaddy.me simplelogin.com duck.com mailpoof.com tmail.ws tmpmail.org tmpmail.net
emailfake.com fakemail.net inboxkitten.com mytemp.email spambox.us getairmail.com
`.trim().split(/\s+/));

const EMAIL_RE = /^[a-z0-9.!#$%&'*+\/=?^_`{|}~-]+@([a-z0-9-]+\.)+[a-z]{2,}$/;

// Text of the verification email, by language (English is the fallback).
const MAIL_TEXT = {
  en: ["Your Axion Regulus verification code", "Use this code to verify your email address on axionast.com:", "The code expires in 10 minutes. If you didn't request it, you can ignore this email."],
  de: ["Ihr Bestätigungscode für Axion Regulus", "Mit diesem Code bestätigen Sie Ihre E-Mail-Adresse auf axionast.com:", "Der Code ist 10 Minuten gültig. Wenn Sie ihn nicht angefordert haben, können Sie diese E-Mail ignorieren."],
  fr: ["Votre code de vérification Axion Regulus", "Utilisez ce code pour vérifier votre adresse e-mail sur axionast.com :", "Le code expire dans 10 minutes. Si vous ne l'avez pas demandé, ignorez cet e-mail."],
  es: ["Su código de verificación de Axion Regulus", "Use este código para verificar su correo electrónico en axionast.com:", "El código caduca en 10 minutos. Si no lo ha solicitado, puede ignorar este correo."],
  ru: ["Ваш код подтверждения Axion Regulus", "Используйте этот код, чтобы подтвердить адрес электронной почты на axionast.com:", "Код действителен 10 минут. Если вы его не запрашивали, просто проигнорируйте это письмо."],
  ar: ["رمز التحقق الخاص بك من Axion Regulus", "استخدم هذا الرمز للتحقق من بريدك الإلكتروني على axionast.com:", "تنتهي صلاحية الرمز خلال 10 دقائق. إذا لم تطلبه، يمكنك تجاهل هذه الرسالة."],
  it: ["Il tuo codice di verifica Axion Regulus", "Usa questo codice per verificare il tuo indirizzo email su axionast.com:", "Il codice scade tra 10 minuti. Se non l'hai richiesto, ignora questa email."],
  pt: ["O seu código de verificação Axion Regulus", "Use este código para verificar o seu e-mail em axionast.com:", "O código expira em 10 minutos. Se não o pediu, pode ignorar este e-mail."],
  zh: ["您的 Axion Regulus 验证码", "请使用此验证码在 axionast.com 上验证您的邮箱：", "验证码 10 分钟内有效。如果您没有申请，请忽略此邮件。"],
  ja: ["Axion Regulus 認証コード", "axionast.com でメールアドレスを確認するには、次のコードを入力してください：", "コードの有効期限は10分です。お心当たりがない場合は、このメールを無視してください。"],
  hi: ["आपका Axion Regulus सत्यापन कोड", "axionast.com पर अपना ईमेल सत्यापित करने के लिए इस कोड का उपयोग करें:", "यह कोड 10 मिनट में समाप्त हो जाएगा। यदि आपने इसका अनुरोध नहीं किया है, तो इस ईमेल को अनदेखा करें।"],
  ko: ["Axion Regulus 인증 코드", "axionast.com에서 이메일 주소를 인증하려면 이 코드를 입력하세요:", "코드는 10분 후 만료됩니다. 요청하지 않으셨다면 이 이메일을 무시하셔도 됩니다."],
};

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
    const cors = {
      'Access-Control-Allow-Origin': allowed.includes(origin) ? origin : (allowed[0] || ''),
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
      'Vary': 'Origin',
    };
    const reply = (body, status = 200) =>
      new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
    const fail = (error, status = 400) => reply({ ok: false, error }, status);

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return fail('not_found', 404);
    if (allowed.length && !allowed.includes(origin)) return fail('forbidden_origin', 403);

    let body;
    try { body = await request.json(); } catch { return fail('bad_request'); }
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const path = new URL(request.url).pathname.replace(/\/+$/, '');

    try {
      if (path === '/send-code') return await sendCode(body, ip, env, reply, fail);
      if (path === '/verify-code') return await verifyCode(body, env, reply, fail);
      if (path === '/submit') return await submit(body, ip, env, reply, fail);
      return fail('not_found', 404);
    } catch (err) {
      console.error(err);
      return fail('server_error', 500);
    }
  },
};

async function sendCode(body, ip, env, reply, fail) {
  const email = normalizeEmail(body.email);
  const check = await checkEmail(email);
  if (check) return fail(check);

  if (!(await underLimit(env, `rl:ip:${ip}`, MAX_CODES_PER_IP))) return fail('rate_limited', 429);
  if (!(await underLimit(env, `rl:email:${email}`, MAX_CODES_PER_EMAIL))) return fail('rate_limited', 429);
  const pending = await env.OTP_KV.get(`otp:${email}`, 'json');
  if (pending && Date.now() / 1000 - pending.sent < RESEND_GAP) return fail('rate_limited', 429);

  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
  await env.OTP_KV.put(`otp:${email}`,
    JSON.stringify({ hash: await sha256(`${email}:${code}`), attempts: 0, sent: Math.floor(Date.now() / 1000) }),
    { expirationTtl: CODE_TTL });

  const [subject, line1, line2] = MAIL_TEXT[body.lang] || MAIL_TEXT.en;
  const sent = await sendMail(env, {
    to: email,
    subject: `${code} — ${subject}`,
    text: `${line1}\n\n${code}\n\n${line2}`,
    html: `<div style="font-family:Arial,sans-serif;color:#0b1d36;max-width:480px">
      <p>${line1}</p>
      <p style="font-size:30px;font-weight:700;letter-spacing:6px;margin:24px 0">${code}</p>
      <p style="color:#5b6b80;font-size:13px">${line2}</p></div>`,
  });
  if (!sent) return fail('server_error', 502);
  return reply({ ok: true });
}

async function verifyCode(body, env, reply, fail) {
  const email = normalizeEmail(body.email);
  const code = String(body.code || '').replace(/\D/g, '');
  if (!EMAIL_RE.test(email) || code.length !== 6) return fail('bad_code');

  const key = `otp:${email}`;
  const pending = await env.OTP_KV.get(key, 'json');
  if (!pending) return fail('code_expired');
  if (pending.attempts >= MAX_ATTEMPTS) {
    await env.OTP_KV.delete(key);
    return fail('too_many_attempts', 429);
  }
  if (!timingSafeEqual(await sha256(`${email}:${code}`), pending.hash)) {
    pending.attempts += 1;
    const left = CODE_TTL - (Math.floor(Date.now() / 1000) - pending.sent);
    if (pending.attempts >= MAX_ATTEMPTS || left < 60) await env.OTP_KV.delete(key);
    else await env.OTP_KV.put(key, JSON.stringify(pending), { expirationTtl: left });
    return fail(pending.attempts >= MAX_ATTEMPTS ? 'too_many_attempts' : 'bad_code');
  }
  await env.OTP_KV.delete(key);
  const payload = b64url(JSON.stringify({ email, exp: Math.floor(Date.now() / 1000) + TOKEN_TTL }));
  return reply({ ok: true, token: `${payload}.${await hmac(env.TOKEN_SECRET, payload)}` });
}

async function submit(body, ip, env, reply, fail) {
  if (body._honey) return reply({ ok: true });  // a bot filled the hidden field: pretend it worked
  const fields = body.fields && typeof body.fields === 'object' ? body.fields : {};
  // Demo and trial requests need a company email verified with a code. Other inquiries
  // accept any real address (personal ones included), but not throwaway inboxes.
  const kind = String(body.inquiry || '');
  const verified = await readToken(env, body.token);
  if (CODE_REQUIRED.has(kind) && !verified) return fail('unverified', 401);
  const email = verified || normalizeEmail(fields.Email);
  if (!verified) {
    const check = await checkEmail(email, { allowPersonal: true });
    if (check) return fail(check);
  }
  if (!(await underLimit(env, `rl:submit:${ip}`, MAX_SUBMITS_PER_IP))) return fail('rate_limited', 429);

  const rows = [[verified ? 'Email (verified)' : 'Email (not verified)', email]];
  for (const [name, value] of Object.entries(fields).slice(0, 20)) {
    if (/email/i.test(name)) continue;  // only the verified address is trusted
    rows.push([String(name).slice(0, 80), String(value ?? '').slice(0, 5000)]);
  }
  const personal = PERSONAL_DOMAINS.has(email.split('@')[1]);
  const inquiry = CODE_LABELS[kind] && verified ? `${CODE_LABELS[kind]} (verified company email)`
    : String(fields['Inquiry Type'] || 'Inquiry').slice(0, 80) + (personal ? ' (personal email)' : '');
  const sent = await sendMail(env, {
    to: env.MAIL_TO,
    reply_to: email,
    subject: `New inquiry from Axion Regulus website — ${inquiry}`,
    text: rows.map(([k, v]) => `${k}: ${v}`).join('\n'),
    html: `<table cellpadding="8" style="font-family:Arial,sans-serif;border-collapse:collapse">${rows.map(([k, v]) =>
      `<tr><th align="left" valign="top" style="border-bottom:1px solid #e2e8f0">${esc(k)}</th>` +
      `<td style="border-bottom:1px solid #e2e8f0;white-space:pre-wrap">${esc(v)}</td></tr>`).join('')}</table>`,
  });
  if (!sent) return fail('server_error', 502);
  return reply({ ok: true });
}

/* ---------- helpers ---------- */

function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase().slice(0, 254);
}

// Returns an error code, or null when the address may be used. Personal addresses
// are refused unless allowPersonal; throwaway inboxes always are.
async function checkEmail(email, { allowPersonal = false } = {}) {
  if (!EMAIL_RE.test(email)) return 'invalid_email';
  const domain = email.split('@')[1];
  if (DISPOSABLE_DOMAINS.has(domain)) return allowPersonal ? 'disposable_email' : 'personal_email';
  if (!allowPersonal && PERSONAL_DOMAINS.has(domain)) return 'personal_email';
  if (!(await hasMailServer(domain))) return 'no_mail_server';
  return null;
}

// The domain must be able to receive email (MX record, or an A record as fallback).
async function hasMailServer(domain) {
  for (const type of ['MX', 'A']) {
    try {
      const res = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=${type}`,
        { headers: { Accept: 'application/dns-json' } });
      const data = await res.json();
      if (data.Status === 0 && Array.isArray(data.Answer) && data.Answer.length) return true;
    } catch {
      return true;  // DNS lookup failed: don't block a real customer over it
    }
  }
  return false;
}

// Fixed one-hour window counter in KV. Returns false once the limit is reached.
async function underLimit(env, key, limit) {
  const count = parseInt((await env.OTP_KV.get(key)) || '0', 10);
  if (count >= limit) return false;
  await env.OTP_KV.put(key, String(count + 1), { expirationTtl: 3600 });
  return true;
}

async function sendMail(env, { to, subject, text, html, reply_to }) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.MAIL_FROM, to: [to], subject, text, html, ...(reply_to ? { reply_to } : {}) }),
  });
  if (!res.ok) console.error('Resend error', res.status, await res.text());
  return res.ok;
}

async function readToken(env, token) {
  const [payload, sig] = String(token || '').split('.');
  if (!payload || !sig || !timingSafeEqual(sig, await hmac(env.TOKEN_SECRET, payload))) return null;
  try {
    const { email, exp } = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    return exp > Date.now() / 1000 ? email : null;
  } catch { return null; }
}

async function sha256(text) {
  return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
}

async function hmac(secret, text) {
  if (!secret) throw new Error('TOKEN_SECRET is not set');
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text)));
}

function hex(buf) {
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

function b64url(text) {
  return btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
