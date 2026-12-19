const SESSION_SECONDS = 12 * 60 * 60;

const SITE_NAME = 'Allyono Game Store 4U';
const TELEGRAM_URL = 'https://t.me/allbetgamingstore';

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

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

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
    new TextEncoder().encode(JSON.stringify({
      exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS
    }))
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

    return JSON.parse(decoded).exp > Math.floor(Date.now() / 1000);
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

function makeSlug(name) {
  return String(name || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'game';
}

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[ch]));
}

function safeLink(value) {
  try {
    const link = new URL(String(value || ''));

    return ['http:', 'https:'].includes(link.protocol)
      ? link.href
      : '';
  } catch {
    return '';
  }
}

function gamePath(game) {
  return `/game/${Number(game.id)}-${makeSlug(game.name)}`;
}

function formatDescription(value) {
  return String(value || '')
    .split(/\r?\n/)
    .map(line => {
      const text = line.trim();

      if (!text) return '';

      if (text.startsWith('### ')) {
        return `<h3>${esc(text.slice(4))}</h3>`;
      }

      if (text.startsWith('## ')) {
        return `<h2>${esc(text.slice(3))}</h2>`;
      }

      return `<p>${esc(text)}</p>`;
    })
    .join('');
}

function footer(origin) {
  return `
  <footer class="footer">
    <div class="footer-grid">

      <div>
        <h3>${SITE_NAME}</h3>
        <p>
          Explore Yono Games, Diwa Games, game information,
          categories and available download details.
        </p>
      </div>

      <div>
        <h3>Explore</h3>
        <a href="/">Home</a>
        <a href="/all-yono-games.html">All Yono Games</a>
        <a href="/#games-section">All Games</a>
      </div>

      <div>
        <h3>Information</h3>
        <a href="/contact.html">Contact Us</a>
        <a href="/copyright.html">Copyright</a>
        <a href="/privacy.html">Privacy Policy</a>
      </div>

      <div>
        <h3>Connect</h3>
        <a href="${TELEGRAM_URL}" target="_blank"
           rel="noopener noreferrer">Telegram Channel</a>
      </div>

    </div>

    <div class="copyright">
      © ${new Date().getFullYear()} ${SITE_NAME}. All rights reserved.
    </div>
  </footer>`;
}

function pageStyle() {
  return `
  <style>
    * { box-sizing: border-box; }

    body {
      margin: 0;
      font-family: Arial, sans-serif;
      background: #f6fbf7;
      color: #24352a;
      line-height: 1.7;
    }

    a { color: #16803d; }

    .header {
      background: #fff;
      border-bottom: 1px solid #e2eee5;
      padding: 13px 18px;
    }

    .header-inner {
      max-width: 1100px;
      margin: auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 15px;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
      color: #14532d;
      font-weight: 800;
      text-decoration: none;
    }

    .brand img {
      width: 44px;
      height: 44px;
      object-fit: contain;
    }

    .nav a {
      margin-left: 15px;
      color: #245337;
      font-weight: 600;
      text-decoration: none;
    }

    .container {
      max-width: 900px;
      margin: 25px auto;
      padding: 20px;
    }

    .game-card {
      background: white;
      padding: 22px;
      border: 1px solid #dceee1;
      border-radius: 15px;
      box-shadow: 0 5px 18px rgba(0,0,0,.04);
    }

    h1 { color: #14532d; line-height: 1.35; }

    h2 {
      color: #166534;
      border-left: 4px solid #22a34a;
      padding-left: 12px;
      margin-top: 30px;
    }

    h3 { color: #166534; }

    .game-image {
      display: block;
      width: 100%;
      max-width: 420px;
      max-height: 330px;
      object-fit: contain;
      margin: 20px auto;
      border-radius: 12px;
    }

    .info-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 12px;
      margin: 20px 0;
    }

    .info-box {
      padding: 14px;
      border-radius: 10px;
      background: #effaf1;
      border: 1px solid #c7ebce;
    }

    .bonus {
      background: #fff8e6;
      border-color: #f6dfa0;
    }

    .withdrawal {
      background: #edf6ff;
      border-color: #c6e1fa;
    }

    .info-box strong {
      display: block;
      margin-bottom: 4px;
    }

    .download {
      display: block;
      text-align: center;
      background: #16803d;
      color: white;
      padding: 15px;
      border-radius: 9px;
      text-decoration: none;
      font-weight: bold;
      margin: 22px 0;
    }

    .download:hover { background: #11632e; }

    .telegram {
      text-align: center;
      background: #eaf7ef;
      border: 1px solid #ccebd5;
      border-radius: 12px;
      padding: 20px;
      margin-top: 30px;
    }

    .telegram a {
      display: inline-block;
      background: #168de2;
      color: white;
      text-decoration: none;
      padding: 12px 25px;
      border-radius: 25px;
      font-weight: bold;
    }

    .footer {
      background: #103b25;
      color: #fff;
      padding: 35px 20px 15px;
      margin-top: 35px;
    }

    .footer-grid {
      max-width: 1100px;
      margin: auto;
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 25px;
    }

    .footer h3 { color: #fff; }

    .footer p { color: #d9e9de; }

    .footer a {
      display: block;
      color: #e2f5e7;
      text-decoration: none;
      margin: 8px 0;
    }

    .copyright {
      max-width: 1100px;
      margin: 25px auto 0;
      padding-top: 15px;
      border-top: 1px solid #37644a;
      text-align: center;
      color: #d9e9de;
    }

    @media(max-width:650px) {
      .header-inner { align-items: flex-start; flex-direction: column; }
      .nav a { margin: 0 12px 0 0; }
      .container { padding: 13px; }
      .info-grid { grid-template-columns: 1fr 1fr; }
      .footer-grid { grid-template-columns: 1fr 1fr; }
    }

    @media(max-width:380px) {
      .info-grid, .footer-grid { grid-template-columns: 1fr; }
    }
  </style>`;
}

function gameHtml(game, url) {
  const name = esc(game.name);
  const image = safeLink(game.image);
  const download = safeLink(game.download_url);
  const canonical = url.origin + gamePath(game);

  const description = String(game.description || '').trim() ||
    `Explore ${game.name}, its category, version and available game information on ${SITE_NAME}.`;

  const title = `${game.name} Download – Game Information | ${SITE_NAME}`;
  const metaDescription =
    `${game.name} game information, category, version and download details. Explore ${game.name} on ${SITE_NAME}.`
      .slice(0, 160);

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: title,
    description: metaDescription,
    url: canonical,
    isPartOf: {
      '@type': 'WebSite',
      name: SITE_NAME,
      url: url.origin
    }
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(metaDescription)}">
<meta name="robots" content="index,follow">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(metaDescription)}">
<meta property="og:url" content="${esc(canonical)}">
${image ? `<meta property="og:image" content="${esc(image)}">` : ''}
<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>
${pageStyle()}
</head>
<body>

<header class="header">
  <div class="header-inner">
    <a class="brand" href="/">
      <img src="/allyono-logo.svg" alt="${SITE_NAME}">
      <span>${SITE_NAME}</span>
    </a>
    <nav class="nav">
      <a href="/">Home</a>
      <a href="/all-yono-games.html">All Games</a>
      <a href="${TELEGRAM_URL}" target="_blank" rel="noopener">Telegram</a>
    </nav>
  </div>
</header>

<main class="container">
  <article class="game-card">

    <h1>${name} Download</h1>

    ${image ? `<img class="game-image" src="${esc(image)}" alt="${name} game logo" loading="eager">` : ''}

    <h2>${name} Game Information</h2>

    <div class="info-grid">
      <div class="info-box">
        <strong>Category</strong>
        ${esc(game.family)} – ${esc(game.category)}
      </div>

      <div class="info-box">
        <strong>Version</strong>
        ${esc(game.version || 'Information not provided')}
      </div>

      ${game.sign_up_bonus ? `
      <div class="info-box bonus">
        <strong>Signup Bonus</strong>
        ${esc(game.sign_up_bonus)}
      </div>` : ''}

      ${game.min_withdrawal ? `
      <div class="info-box withdrawal">
        <strong>Minimum Withdrawal</strong>
        ${esc(game.min_withdrawal)}
      </div>` : ''}
    </div>

    ${download ? `
      <a class="download" href="${esc(download)}"
         target="_blank"
         rel="nofollow noopener noreferrer">
        ⬇ Download ${name}
      </a>` : ''}

    <h2>About ${name}</h2>

    ${formatDescription(description)}

    <div class="telegram">
      <p>Join our Telegram channel for game information and updates.</p>
      <a href="${TELEGRAM_URL}" target="_blank" rel="noopener noreferrer">
        Join Telegram Channel
      </a>
    </div>

    <p><a href="/">← Explore All Games</a></p>

  </article>
</main>

${footer(url.origin)}

</body>
</html>`;
}

function xmlEscape(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&apos;'
  }[ch]));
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
          FROM games ORDER BY id DESC`
        ).all();

        return json(results);
      } catch {
        return json({ error: 'Unable to load games.' }, 500);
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
          'name', 'family', 'category', 'description', 'download_url'
        ];

        if (fields.some(key =>
          typeof game[key] !== 'string' || !game[key].trim()
        )) {
          return json({
            error: 'Please fill in all required fields.'
          }, 400);
        }

        if (!['Yono', 'Diwa'].includes(game.family)) {
          return json({ error: 'Please select Yono or Diwa.' }, 400);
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
          const now = Math.floor(Date.now() / 1000);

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
            now,
            now
          ).run();

          return json({
            ok: true,
            id: result.meta.last_row_id
          }, 201);
        } catch {
          return json({ error: 'Could not save game.' }, 500);
        }
      }

      // EDIT AND DELETE

      const match = path.match(/^\/api\/admin\/games\/(\d+)$/);

      if (match && request.method === 'PUT') {
        let game;

        try {
          game = await request.json();
        } catch {
          return json({ error: 'Invalid request' }, 400);
        }

        const fields = [
          'name', 'family', 'category', 'description', 'download_url'
        ];

        if (fields.some(key =>
          typeof game[key] !== 'string' || !game[key].trim()
        )) {
          return json({
            error: 'Please fill in all required fields.'
          }, 400);
        }

        if (!['Yono', 'Diwa'].includes(game.family)) {
          return json({ error: 'Please select Yono or Diwa.' }, 400);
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
          return json({ error: 'Could not update game.' }, 500);
        }
      }

      if (match && request.method === 'DELETE') {
        try {
          await env.DB.prepare(
            'DELETE FROM games WHERE id=?'
          ).bind(Number(match[1])).run();

          return json({ ok: true });
        } catch {
          return json({ error: 'Could not delete game.' }, 500);
        }
      }

      return json({ error: 'Not found' }, 404);
    }

    // ROBOTS.TXT

    if (path === '/robots.txt' && request.method === 'GET') {
      return new Response(
        `User-agent: *\nAllow: /\nDisallow: /admin.html\nDisallow: /api/\nSitemap: ${url.origin}/sitemap.xml\n`,
        {
          headers: {
            'Content-Type': 'text/plain; charset=utf-8'
          }
        }
      );
    }

    // DYNAMIC SITEMAP

    if (path === '/sitemap.xml' && request.method === 'GET') {
      try {
        const { results } = await env.DB.prepare(
          `SELECT id, name, created_at, updated_at
           FROM games ORDER BY id DESC`
        ).all();

        const staticPaths = [
          '/',
          '/all-yono-games.html',
          '/contact.html',
          '/copyright.html',
          '/privacy.html'
        ];

        const staticUrls = staticPaths.map(item => `
          <url>
            <loc>${xmlEscape(url.origin + item)}</loc>
          </url>
        `).join('');

        const gameUrls = results.map(game => {
          const timestamp = Number(
            game.updated_at || game.created_at
          );

          const lastmod = Number.isFinite(timestamp) && timestamp > 0
            ? `<lastmod>${new Date(timestamp * 1000).toISOString()}</lastmod>`
            : '';

          return `
            <url>
              <loc>${xmlEscape(url.origin + gamePath(game))}</loc>
              ${lastmod}
            </url>
          `;
        }).join('');

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
        <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
        ${staticUrls}
        ${gameUrls}
        </urlset>`;

        return new Response(xml, {
          headers: {
            'Content-Type': 'application/xml; charset=utf-8',
            'Cache-Control': 'public, max-age=300'
          }
        });

      } catch {
        return new Response('Sitemap error', { status: 500 });
      }
    }

    // GAME PAGE ROUTING

    // Accept both the new clean URL and the previous -download URL.
    // Previous URLs are permanently redirected to the clean canonical URL.

    const oldIdMatch = path.match(
      /^\/game\/(\d+)-([a-z0-9-]+)-download\/?$/i
    );

    const idMatch = oldIdMatch || path.match(
      /^\/game\/(\d+)-([a-z0-9-]+)\/?$/i
    );

    const oldSlugMatch = path.match(
      /^\/game\/([a-z0-9-]+)\/?$/i
    );

    if (
      (idMatch || oldSlugMatch) &&
      request.method === 'GET'
    ) {
      try {
        let game;

        if (idMatch) {
          const { results = [] } = await env.DB.prepare(
            `SELECT id, name, family, category, version,
             image, description, download_url,
             sign_up_bonus, min_withdrawal
             FROM games`
          ).all();

          game = results.find(
            item => Number(item.id) === Number(idMatch[1])
          );

          if (!game) {
            return new Response('Game not found', { status: 404 });
          }

          const correctPath = gamePath(game);

          if (path !== correctPath) {
            return Response.redirect(
              new URL(correctPath, url.origin).toString(),
              301
            );
          }

        } else {
          const requestedSlug = oldSlugMatch[1].toLowerCase();
          const nameSlug = requestedSlug.replace(/-download$/, '');

          const { results } = await env.DB.prepare(
            `SELECT id, name FROM games`
          ).all();

          const matches = results.filter(item =>
            makeSlug(item.name) === nameSlug
          );

          if (matches.length !== 1) {
            return new Response('Game not found', { status: 404 });
          }

          game = matches[0];

          return Response.redirect(
            new URL(gamePath(game), url.origin).toString(),
            301
          );
        }

        const html = gameHtml(game, url);

        return new Response(html, {
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'public, max-age=300'
          }
        });

      } catch {
        return new Response('Unable to load game page', {
          status: 500
        });
      }
    }

    // OTHER WEBSITE FILES

    return env.ASSETS.fetch(request);
  }
};
