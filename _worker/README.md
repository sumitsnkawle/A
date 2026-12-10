# Contact form backend (company-email verification)

The contact form on the website treats inquiries in two ways:

| Inquiry type | Email accepted | One-time code |
|---|---|---|
| Demo request, Free trial | Company address only | Required |
| Industry setup, partnership, investor, general | Any real address, personal ones included | Not needed |

Throwaway inboxes (Mailinator, 10 Minute Mail …) and domains that cannot receive
email are refused for every type. Inquiries from personal addresses (Gmail,
Outlook …) arrive with "(personal email)" in the subject so they are easy to sort.

For a demo or free trial request:

1. They enter their work email and click **Send code**. Personal addresses
   (Gmail, Outlook, Yahoo, iCloud, Proton …) are refused.
2. A 6-digit code is emailed to them (valid 10 minutes, 5 tries).
3. They enter the code and click **Verify**. Only then can the request be sent.
4. The inquiry is emailed to `info@axionast.com`, with the verified address as
   Reply-To.

The site is static (GitHub Pages), so this runs as a small
[Cloudflare Worker](https://developers.cloudflare.com/workers/) (`otp-worker.js`).
The code is generated, stored and checked only on the server, and the worker
refuses any demo or trial request without a valid verification token, so bots can't skip
the check by posting to the endpoint directly. It also rate-limits by address and by IP.

Emails are sent with [Resend](https://resend.com) (free tier: 3,000 emails/month).

## Deploy (one time, ~15 minutes)

1. **Resend**: create an account, add the domain `axionast.com`, add the DNS
   records it shows, and create an API key.
2. **Cloudflare**: install Wrangler and log in:
   ```sh
   cd _worker
   npx wrangler login
   npx wrangler kv namespace create OTP_KV   # paste the printed id into wrangler.toml
   npx wrangler secret put RESEND_API_KEY     # the Resend API key
   npx wrangler secret put TOKEN_SECRET       # any long random string, e.g. `openssl rand -hex 32`
   npx wrangler deploy
   ```
3. **Address**: `wrangler.toml` serves the worker at `https://api.axionast.com`,
   which needs the `axionast.com` DNS to be on Cloudflare. If it isn't, delete
   the `[[routes]]` block, deploy, and put the `https://axion-contact.<you>.workers.dev`
   address it prints into `CONTACT_API` near the contact-form script in
   `_source/index.html`, then run `python3 tools/build_pages.py`.
4. Check `MAIL_FROM` in `wrangler.toml` uses the domain you verified in Resend.

To test locally: `npx wrangler dev` and add `http://localhost:8000` to
`ALLOWED_ORIGINS` while testing.

Lists of refused domains are at the top of `otp-worker.js` (`PERSONAL_DOMAINS`,
`DISPOSABLE_DOMAINS`); the website keeps a shorter copy for instant feedback
(`PERSONAL_EMAIL_DOMAINS` and `DISPOSABLE_EMAIL_DOMAINS` in `_source/index.html`).
Which inquiry types need the code is set in `CODE_REQUIRED` (worker) and
`CODE_INQUIRIES` (page); keep the two the same. The server list is the one
that counts.
