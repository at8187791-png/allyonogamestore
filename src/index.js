const SESSION_SECONDS = 12 * 60 * 60;

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...headers
    }
  });
}

function getCookie(request, name) {
  const raw = request.headers.get('Cookie') || '';
  for (const part of raw.split(';')) {
    const [key, ...value] = part.trim().split('=');
    if (key === name) return value.join('=');
  }
  return '';
}

function toBase64Url(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

async function sign(value, secret) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(value)
  );

  return toBase64Url(new Uint8Array(signature));
}

async function makeSession(secret) {
  const payload = toBase64Url(
    new TextEncoder().encode(
      JSON.stringify({
        exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS
      })
    )
  );

  return `${payload}.${await sign(payload, secret)}`;
}

async function isAuthenticated(request, env) {
  if (!env.ADMIN_SECRET) return false;

  const token = getCookie(request, 'allyono_admin');
  const [payload, signature] = token.split('.');

  if (!payload || !signature) return false;

  const expected = await sign(payload, env.ADMIN_SECRET);

  if (signature.length !== expected.length) return false;

  let valid = true;

  for (let i = 0; i < signature.length; i++) {
    valid = valid &&
      signature.charCodeAt(i) === expected.charCodeAt(i);
  }

  if (!valid) return false;

  try {
    const decoded = atob(
      payload.replace(/-/g, '+').replace(/_/g, '/') +
      '='.repeat((4 - payload.length % 4) % 4)
    );

    return JSON.parse(decoded).exp >
      Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

function sameOrigin(request, url) {
  const origin = request.headers.get('Origin');
  return !origin || origin === url.origin;
}

function validWebUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

// SEO FRIENDLY SLUG
function makeSlug(name) {
  return String(name || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export default {
  async fetch(request, env) {

    const url = new URL(request.url);
    const path = url.pathname;

    // PUBLIC GAMES API

    if (path === '/api/games' && request.method === 'GET') {
      try {
        const { results } = await env.DB.prepare(
          `SELECT id, name, family, category, version,
          image, description, download_url,
          sign_up_bonus, min_withdrawal, created_at
          FROM games`
        ).all();

        return json(results);

      } catch {
        return json({
          error: 'Database is not ready. Apply schema.sql to the D1 database.'
        }, 500);
      }
    }

    // ADMIN LOGIN

    if (path === '/api/admin/login' && request.method === 'POST') {

      if (!sameOrigin(request, url)) {
        return json({ error: 'Invalid origin' }, 403);
      }

      if (!env.ADMIN_PASSWORD || !env.ADMIN_SECRET) {
        return json({
          error: 'Admin secrets are not configured in Cloudflare.'
        }, 503);
      }

      let body;

      try {
        body = await request.json();
      } catch {
        return json({ error: 'Invalid request' }, 400);
      }

      if (
        typeof body.password !== 'string' ||
        body.password !== env.ADMIN_PASSWORD
      ) {
        return json({ error: 'Incorrect password' }, 401);
      }

      const token = await makeSession(env.ADMIN_SECRET);

      return json({ ok: true }, 200, {
        'Set-Cookie':
          `allyono_admin=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${SESSION_SECONDS}`
      });
    }

    // ADMIN ROUTES

    if (path.startsWith('/api/admin/')) {

      if (!sameOrigin(request, url)) {
        return json({ error: 'Invalid origin' }, 403);
      }

      if (!(await isAuthenticated(request, env))) {
        return json({ error: 'Please log in again.' }, 401);
      }

      if (path === '/api/admin/me' && request.method === 'GET') {
        return json({ ok: true });
      }

      if (path === '/api/admin/logout' && request.method === 'POST') {
        return json({ ok: true }, 200, {
          'Set-Cookie':
            'allyono_admin=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0'
        });
      }

      // ADD GAME

      if (path === '/api/admin/games' && request.method === 'POST') {

        let game;

        try {
          game = await request.json();
        } catch {
          return json({ error: 'Invalid request' }, 400);
        }

        const fields = [
          'name',
          'family',
          'category',
          'description',
          'download_url'
        ];

        if (
          fields.some(key =>
            typeof game[key] !== 'string' || !game[key].trim()
          )
        ) {
          return json({
            error: 'Please fill in all required fields.'
          }, 400);
        }

        if (!['Yono', 'Diwa'].includes(game.family)) {
          return json({
            error: 'Please select Yono or Diwa.'
          }, 400);
        }

        if (
          !validWebUrl(game.download_url) ||
          (game.image && !validWebUrl(game.image))
        ) {
          return json({
            error: 'Image and download links must be valid http or https URLs.'
          }, 400);
        }

        try {

          const result = await env.DB.prepare(
            `INSERT INTO games
            (name, family, category, version, image,
            description, download_url, sign_up_bonus,
            min_withdrawal, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).bind(
            game.name.trim(),
            game.family.trim(),
            game.category.trim(),
            (game.version || '').trim(),
            (game.image || '').trim(),
            game.description.trim(),
            game.download_url.trim(),
            (game.sign_up_bonus || '').trim(),
            (game.min_withdrawal || '').trim(),
            Math.floor(Date.now() / 1000),
            Math.floor(Date.now() / 1000)
          ).run();

          return json({
            ok: true,
            id: result.meta.last_row_id
          }, 201);

        } catch {
          return json({
            error: 'Could not save game. Check that the D1 schema is installed.'
          }, 500);
        }
      }

      // EDIT AND DELETE GAME

      const match = path.match(/^\/api\/admin\/games\/(\d+)$/);

      if (match && request.method === 'PUT') {

        let game;

        try {
          game = await request.json();
        } catch {
          return json({ error: 'Invalid request' }, 400);
        }

        const fields = [
          'name',
          'family',
          'category',
          'description',
          'download_url'
        ];

        if (
          fields.some(key =>
            typeof game[key] !== 'string' || !game[key].trim()
          )
        ) {
          return json({
            error: 'Please fill in all required fields.'
          }, 400);
        }

        if (!['Yono', 'Diwa'].includes(game.family)) {
          return json({
            error: 'Please select Yono or Diwa.'
          }, 400);
        }

        if (
          !validWebUrl(game.download_url) ||
          (game.image && !validWebUrl(game.image))
        ) {
          return json({
            error: 'Image and download links must be valid http or https URLs.'
          }, 400);
        }

        try {

          await env.DB.prepare(
            `UPDATE games SET
            name=?, family=?, category=?, version=?,
            image=?, description=?, download_url=?,
            sign_up_bonus=?, min_withdrawal=?, updated_at=?
            WHERE id=?`
          ).bind(
            game.name.trim(),
            game.family.trim(),
            game.category.trim(),
            (game.version || '').trim(),
            (game.image || '').trim(),
            game.description.trim(),
            game.download_url.trim(),
            (game.sign_up_bonus || '').trim(),
            (game.min_withdrawal || '').trim(),
            Math.floor(Date.now() / 1000),
            Number(match[1])
          ).run();

          return json({ ok: true });

        } catch {
          return json({
            error: 'Could not update game.'
          }, 500);
        }
      }

      if (match && request.method === 'DELETE') {

        try {
          await env.DB.prepare(
            'DELETE FROM games WHERE id=?'
          ).bind(Number(match[1])).run();

          return json({ ok: true });

        } catch {
          return json({
            error: 'Could not delete game.'
          }, 500);
        }
      }

      return json({ error: 'Not found' }, 404);
    }

    // SEO SITEMAP

    if (path === '/sitemap.xml' && request.method === 'GET') {

      try {

        const { results } = await env.DB.prepare(
          `SELECT id, name, created_at, updated_at
          FROM games ORDER BY created_at DESC`
        ).all();

        const origin = url.origin;

        const gameUrls = results.map(game => {

          const slug = makeSlug(game.name);

          const timestamp = Number(
            game.updated_at || game.created_at
          );

          const lastmod = new Date(
            timestamp * 1000
          ).toISOString();

          return `
          <url>
            <loc>${origin}/game/${slug}-download</loc>
            <lastmod>${lastmod}</lastmod>
          </url>`;

        }).join('');

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
        <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
        <url>
          <loc>${origin}/</loc>
        </url>
        <url>
          <loc>${origin}/all-yono-games.html</loc>
        </url>
        ${gameUrls}
        </urlset>`;

        return new Response(xml, {
          headers: {
            'Content-Type': 'application/xml; charset=utf-8'
          }
        });

      } catch {
        return new Response('Sitemap error', {
          status: 500
        });
      }
    }

    // GAME PAGE ROUTING

    const oldGamePageMatch = path.match(
      /^\/game\/(\d+)(?:-[^/]*)?\/?$/
    );

    const newGamePageMatch = path.match(
      /^\/game\/([a-z0-9-]+)\/?$/i
    );

    if (
      (oldGamePageMatch || newGamePageMatch) &&
      request.method === 'GET'
    ) {

      try {

        let game;

        // OLD URL REDIRECT

        if (oldGamePageMatch) {

          game = await env.DB.prepare(
            `SELECT id, name, family, category, version,
            image, description, download_url,
            sign_up_bonus, min_withdrawal
            FROM games WHERE id = ?`
          ).bind(Number(oldGamePageMatch[1])).first();

          if (!game) {
            return new Response('Game not found', {
              status: 404
            });
          }

          const newSlug = makeSlug(game.name) + '-download';

          return Response.redirect(
            new URL('/game/' + newSlug, url.origin).toString(),
            301
          );
        }

        // NEW SLUG URL

        const requestedSlug = newGamePageMatch[1].toLowerCase();

        const { results } = await env.DB.prepare(
          `SELECT id, name, family, category, version,
          image, description, download_url,
          sign_up_bonus, min_withdrawal
          FROM games`
        ).all();

        game = results.find(item =>
          makeSlug(item.name) + '-download' === requestedSlug
        );

        if (!game) {
          return new Response('Game not found', {
            status: 404
          });
        }

        // HTML HELPERS

        const escHtml = value =>
          String(value ?? '').replace(/[&<>"']/g, ch => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
          }[ch]));

        // PROFESSIONAL ARTICLE FORMATTER

        const formatDescription = value => {

          return String(value || '')
            .split(/\r?\n/)
            .map(line => {

              const text = line.trim();

              if (!text) return '';

              // H3 HEADING
              if (text.startsWith('### ')) {
                return `<h3>${escHtml(text.slice(4))}</h3>`;
              }

              // H2 HEADING
              if (text.startsWith('## ')) {
                return `<h2>${escHtml(text.slice(3))}</h2>`;
              }

              // NORMAL PARAGRAPH
              return `<p>${escHtml(text)}</p>`;

            })
            .join('');
        };

        const safeLink = value => {
          try {
            const link = new URL(String(value || ''));

            return ['http:', 'https:'].includes(link.protocol)
              ? link.href
              : '';

          } catch {
            return '';
          }
        };

        const title = `${game.name} Download | All Yono Games`;

        const description = game.description ||
          `Explore ${game.name}, its details, category and download information on Allyono Game Store.`;

        const slug = makeSlug(game.name);

        const canonical =
          url.origin + `/game/${slug}-download`;

        const image = safeLink(game.image);
        const download = safeLink(game.download_url);

        // HTML PAGE

        const html = `<!DOCTYPE html>
<html lang="en">
<head>

<meta charset="UTF-8">

<meta name="viewport" content="width=device-width, initial-scale=1">

<title>${escHtml(title)}</title>

<meta name="description" content="${escHtml(description)}">

<meta name="robots" content="index,follow">

<link rel="canonical" href="${escHtml(canonical)}">

<meta property="og:type" content="website">

<meta property="og:title" content="${escHtml(title)}">

<meta property="og:description" content="${escHtml(description)}">

<meta property="og:url" content="${escHtml(canonical)}">

${image ? `<meta property="og:image" content="${escHtml(image)}">` : ''}

<style>

* {
  box-sizing: border-box;
}

body {
  font-family: Arial, sans-serif;
  max-width: 850px;
  margin: 25px auto;
  padding: 20px;
  line-height: 1.8;
  color: #333333;
  background: #ffffff;
  font-size: 16px;
}

/* MAIN HEADING */

h1 {
  color: #123d27;
  font-size: 29px;
  line-height: 1.35;
  margin: 22px 0;
  font-weight: 800;
}

/* H2 HEADING */

h2 {
  color: #14532d;
  font-size: 23px;
  line-height: 1.4;
  font-weight: 750;
  margin-top: 32px;
  margin-bottom: 13px;
  padding-left: 12px;
  border-left: 5px solid #16a34a;
}

/* H3 HEADING */

h3 {
  color: #15803d;
  font-size: 19px;
  line-height: 1.5;
  margin-top: 23px;
  margin-bottom: 10px;
  font-weight: 700;
}

/* PARAGRAPH */

p {
  color: #333333;
  font-size: 16px;
  line-height: 1.85;
  margin: 0 0 18px;
}

/* GAME IMAGE */

img {
  max-width: 100%;
  max-height: 320px;
  object-fit: contain;
  display: block;
  margin: 20px auto;
  border-radius: 10px;
}

/* DOWNLOAD BUTTON */

a.button {
  display: inline-block;
  background: #15803d;
  color: white;
  padding: 13px 24px;
  border-radius: 8px;
  text-decoration: none;
  font-weight: bold;
  margin: 12px 0;
}

a.button:hover {
  background: #14532d;
}

/* ARTICLE HIGHLIGHT */

.article-info {
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  border-left: 5px solid #16a34a;
  padding: 15px;
  border-radius: 8px;
  margin: 20px 0;
}

/* STICKY BAR */

.sticky-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  width: 100%;
  background: #071525;
  padding: 10px 15px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  z-index: 9999;
}

.sticky-telegram {
  background: #168de2;
  color: white;
  padding: 12px 25px;
  border-radius: 30px;
  text-decoration: none;
  font-weight: bold;
  width: 85%;
  text-align: center;
}

.sticky-download {
  background: #16bd16;
  color: white;
  padding: 13px;
  border-radius: 30px;
  text-decoration: none;
  font-weight: bold;
  width: 90%;
  text-align: center;
}

body {
  padding-bottom: 125px;
}

/* MOBILE RESPONSIVE */

@media (max-width: 600px) {

  body {
    padding: 15px;
    padding-bottom: 125px;
    margin: 10px auto;
  }

  h1 {
    font-size: 25px;
  }

  h2 {
    font-size: 21px;
    margin-top: 27px;
  }

  h3 {
    font-size: 18px;
  }

  p {
    font-size: 16px;
    line-height: 1.8;
  }

}

</style>

</head>

<body>

<a href="/">Allyono Game Store</a>

<h1>${escHtml(game.name)} Download</h1>

${image ? `<img src="${escHtml(image)}" alt="${escHtml(game.name)}">` : ''}

${formatDescription(description)}

<h2>${escHtml(game.name)} Game Information</h2>

<div class="article-info">

<p>Category: ${escHtml(game.category)}</p>

<p>Version: ${escHtml(game.version)}</p>

${game.sign_up_bonus ? `<p>Sign Up Bonus: ${escHtml(game.sign_up_bonus)}</p>` : ''}

${game.min_withdrawal ? `<p>Minimum Withdrawal: ${escHtml(game.min_withdrawal)}</p>` : ''}

</div>

${download ? `
<p>
<a class="button"
href="${escHtml(download)}"
target="_blank"
rel="nofollow noopener noreferrer">
Download ${escHtml(game.name)}
</a>
</p>
` : ''}

<p><a href="/">Visit All Games</a></p>

<div class="sticky-bar">

<a class="sticky-telegram"
href="https://t.me/allbetgamingstore"
target="_blank"
rel="noopener noreferrer">
✈ JOIN TELEGRAM NOW
</a>

${download ? `
<a class="sticky-download"
href="${escHtml(download)}"
target="_blank"
rel="nofollow noopener noreferrer">
⬇ DOWNLOAD APP ⬇
</a>
` : ''}

</div>

</body>
</html>`;

        return new Response(html, {
          headers: {
            'Content-Type': 'text/html; charset=utf-8'
          }
        });

      } catch (error) {

        return new Response('Unable to load game page', {
          status: 500
        });
      }
    }

    return env.ASSETS.fetch(request);
  }
};
