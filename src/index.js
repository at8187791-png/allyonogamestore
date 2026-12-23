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
  return `/game/${makeSlug(game.name)}`;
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
    body { margin:0; font-family:Arial,sans-serif; background:#f4f8f5; color:#26352b; line-height:1.65; }
    a { color:inherit; }
    .header { background:#fff; border-bottom:1px solid #e2eee5; padding:12px 18px; position:sticky; top:0; z-index:10; }
    .header-inner { max-width:1100px; margin:auto; display:flex; align-items:center; justify-content:space-between; gap:15px; }
    .brand { display:flex; align-items:center; gap:9px; color:#14532d; font-size:19px; font-weight:800; text-decoration:none; }
    .nav a { margin-left:15px; color:#245337; font-weight:600; text-decoration:none; }
    .container { max-width:900px; margin:24px auto; padding:14px; }
    .game-card { background:#fff; padding:24px; border:1px solid #dceee1; border-radius:18px; box-shadow:0 5px 22px rgba(0,0,0,.045); }
    .app-header { display:flex; align-items:center; gap:20px; padding-bottom:22px; border-bottom:1px solid #edf1ed; }
    .app-logo { width:112px; height:112px; flex:0 0 112px; object-fit:contain; border-radius:20px; background:#f6faf7; border:1px solid #e7eee8; padding:5px; }
    .app-title { min-width:0; }
    h1 { color:#14532d; font-size:27px; line-height:1.3; margin:0 0 7px; overflow-wrap:anywhere; }
    .app-category { color:#66756b; font-size:14px; margin:0; }
    .app-badge { display:inline-block; margin-top:9px; padding:4px 11px; border-radius:20px; background:#e8f6ec; color:#13763b; font-size:12px; font-weight:700; }
    .stats-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:11px; padding:20px 0 4px; }
    .stat { min-width:0; padding:13px; text-align:center; border:1px solid #e5eee7; border-radius:12px; background:#f7faf8; overflow-wrap:anywhere; }
    .stat strong { display:block; color:#245b37; font-size:15px; margin-bottom:3px; }
    .stat span { color:#748078; font-size:12px; }
    .bonus { background:#fff8e9; border-color:#f2e3ba; }
    .withdrawal { background:#edf6ff; border-color:#d7e9fa; }
    .download { display:block; width:100%; text-align:center; background:#16803d; color:#fff; padding:15px; border-radius:12px; text-decoration:none; font-size:17px; font-weight:700; margin:22px 0 8px; box-shadow:0 4px 12px rgba(22,128,61,.18); }
    .download:hover { background:#11632e; }
    .download-note { text-align:center; color:#7a867d; font-size:12px; margin:0 0 8px; }
    .section { margin-top:27px; }
    .section h2 { color:#166534; font-size:20px; border-left:4px solid #22a34a; padding-left:12px; margin:0 0 12px; }
    .screenshots-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; }
    .screenshots-grid img { display:block; width:100%; max-height:520px; object-fit:contain; border:1px solid #e5eee7; border-radius:12px; background:#f8faf8; }
    .description { color:#526057; font-size:15px; line-height:1.8; white-space:pre-line; overflow-wrap:anywhere; }
    .notice { background:#fff9e9; border:1px solid #f1e4bd; border-radius:12px; padding:13px; margin-top:22px; color:#68572e; font-size:13px; }
    .related-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; }
    .related-item { display:flex; align-items:center; gap:11px; min-width:0; padding:11px; background:#f8faf8; border:1px solid #e8eee9; border-radius:12px; text-decoration:none; }
    .related-item img { width:54px; height:54px; object-fit:contain; border-radius:10px; background:#fff; flex:0 0 54px; }
    .related-item strong { color:#294c35; font-size:14px; overflow-wrap:anywhere; }
    .telegram { text-align:center; background:#eaf7ef; border:1px solid #ccebd5; border-radius:14px; padding:21px 15px; margin-top:28px; }
    .telegram h3 { color:#166534; margin:0 0 5px; }
    .telegram p { color:#66766b; font-size:14px; }
    .telegram a { display:inline-block; background:#168de2; color:#fff; text-decoration:none; padding:12px 25px; border-radius:25px; font-weight:700; }
    .footer { background:#103b25; color:#fff; padding:35px 20px 15px; margin-top:35px; }
    .footer-grid { max-width:1100px; margin:auto; display:grid; grid-template-columns:repeat(4,1fr); gap:25px; }
    .footer h3 { color:#fff; }
    .footer p { color:#d9e9de; }
    .footer a { display:block; color:#e2f5e7; text-decoration:none; margin:8px 0; }
    .copyright { max-width:1100px; margin:25px auto 0; padding-top:15px; border-top:1px solid #37644a; text-align:center; color:#d9e9de; }
    @media(max-width:650px) {
      .header-inner { align-items:flex-start; flex-direction:column; }
      .nav a { margin:0 13px 0 0; }
      .container { padding:10px; margin:15px auto; }
      .game-card { padding:17px; }
      .app-logo { width:88px; height:88px; flex-basis:88px; }
      h1 { font-size:21px; }
      .footer-grid { grid-template-columns:1fr 1fr; }
    }
    @media(max-width:380px) {
      .app-header { gap:12px; }
      .app-logo { width:75px; height:75px; flex-basis:75px; }
      .related-grid { grid-template-columns:1fr; }
    }
  </style>`;
}

function shortText(value, max = 260) {
  const clean = String(value || '').replace(/\s+/g, ' ').trim();

  if (!clean) return '';

  if (clean.length <= max) return clean;

  const cut = clean.slice(0, max);
  const lastSpace = cut.lastIndexOf(' ');

  return (lastSpace > 150 ? cut.slice(0, lastSpace) : cut)
    .replace(/[.,;:!?-]+$/, '') + '...';
}

function gameHtml(game, url, allGames = []) {
  const name = esc(game.name);
  const family = esc(game.family || 'Game');
  const category = esc(game.category || 'Online Game');
  const image = safeLink(game.image);
  const download = safeLink(game.download_url);
  const screenshots = [game.screenshot1, game.screenshot2]
    .map(safeLink)
    .filter(Boolean);
  const canonical = url.origin + gamePath(game);

  const description = String(game.description || '').trim() ||
    `${game.name} is listed in the ${game.family || 'Game'} games collection on ${SITE_NAME}. Explore game information and download details.`;

  const title = String(game.seo_title || '').trim() ||
    `${game.name} Download | ${game.family || 'Game'} Game | ${SITE_NAME}`;

  const metaDescription = String(game.meta_description || '').trim() ||
    shortText(
      description.replace(/#{1,6}\s*/g, '').replace(/\s+/g, ' ').trim(),
      155
    );

  const relatedGames = allGames
    .filter(item => Number(item.id) !== Number(game.id))
    .slice(0, 8);

  const relatedHtml = relatedGames.length ? `
    <section class="section">
      <h2>More Games</h2>
      <div class="related-grid">
        ${relatedGames.map(item => `
          <a href="${gamePath(item)}" class="related-item">
            ${safeLink(item.image)
              ? `<img src="${esc(safeLink(item.image))}" alt="${esc(item.name)}" loading="lazy">`
              : '<span style="font-size:30px">🎮</span>'}
            <strong>${esc(item.name)}</strong>
          </a>
        `).join('')}
      </div>
    </section>
  ` : '';

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: title,
    description: metaDescription,
    url: canonical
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

${image ? `
<meta property="og:image" content="${esc(image)}">
<meta property="og:image:alt" content="${name} Game Logo">
` : ''}

<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(metaDescription)}">
${image ? `<meta name="twitter:image" content="${esc(image)}">` : ''}

  <script type="application/ld+json">
    ${JSON.stringify(schema)}
  </script>

  ${pageStyle()}
</head>

<body>

<header class="header">
  <div class="header-inner">
    <a href="/" class="brand">🎮 ${SITE_NAME}</a>

    <nav class="nav">
      <a href="/">Home</a>
      <a href="/all-yono-games.html">All Games</a>
      <a href="${TELEGRAM_URL}" target="_blank" rel="noopener noreferrer">Telegram</a>
    </nav>
  </div>
</header>

<main class="container">
  <article class="game-card">

    <div class="app-header">
      ${image
        ? `<img class="app-logo" src="${esc(image)}" alt="${name} game logo">`
        : `<div class="app-logo">🎮</div>`}

      <div class="app-title">
        <h1>${name}</h1>
        <p class="app-category">${family} Games · ${category}</p>
        <span class="app-badge">Game Details</span>
      </div>
    </div>

    <div class="stats-grid">

      <div class="stat">
        <strong>${esc(game.version || 'Not provided')}</strong>
        <span>Version</span>
      </div>

      <div class="stat">
        <strong>${category}</strong>
        <span>Category</span>
      </div>

      ${game.sign_up_bonus ? `
        <div class="stat bonus">
          <strong>${esc(game.sign_up_bonus)}</strong>
          <span>Signup Bonus</span>
        </div>
      ` : ''}

      ${game.min_withdrawal ? `
        <div class="stat withdrawal">
          <strong>${esc(game.min_withdrawal)}</strong>
          <span>Minimum Withdrawal</span>
        </div>
      ` : ''}

    </div>

    ${download ? `
      <a class="download"
         href="${esc(download)}"
         target="_blank"
         rel="nofollow noopener noreferrer">
        ⬇ Download ${name}
      </a>
      <p class="download-note">Check the app details before downloading.</p>
    ` : `
      <div class="notice">Download link is currently not available.</div>
    `}

    <section class="section">
      <h2>About This Game</h2>
      <p class="description">${esc(description)}</p>
    </section>

    ${screenshots.length ? `
      <section class="section">
        <h2>Game Screenshots</h2>
        <div class="screenshots-grid">
          ${screenshots.map((src, index) => `
            <img src="${esc(src)}" alt="${name} screenshot ${index + 1}" loading="lazy">
          `).join('')}
        </div>
      </section>
    ` : ''}

    <section class="section">
      <h2>Game Information</h2>
      <p class="description">
        Game Name: ${name}<br>
        Game Type: ${family}<br>
        Category: ${category}<br>
        Version: ${esc(game.version || 'Not provided')}
      </p>
    </section>

    <div class="notice">
      डाउनलोड करने से पहले गेम के नियम और शर्तें जरूर पढ़ें।
      पैसे लगाने से पहले जोखिम समझें।
    </div>

    ${relatedHtml}

    <div class="telegram">
      <h3>Join Our Telegram Channel</h3>
      <p>Get game information and updates.</p>
      <a href="${TELEGRAM_URL}"
         target="_blank"
         rel="noopener noreferrer">Join Telegram</a>
    </div>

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
          image, screenshot1, screenshot2, description, download_url,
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

      // SEO MASTER TOOL - GET SEO DATA
      if (path === '/api/admin/seo' && request.method === 'GET') {
        const gameId = Number(url.searchParams.get('game_id'));

        if (!gameId) {
          return json({ error: 'Invalid game ID' }, 400);
        }

        try {
          const seo = await env.DB.prepare(
            'SELECT * FROM game_seo WHERE game_id = ?'
          ).bind(gameId).first();

          return json(seo || {
            game_id: gameId,
            seo_title: '',
            meta_description: '',
            focus_keyword: '',
            related_keywords: ''
          });
        } catch {
          return json({ error: 'Unable to load SEO data' }, 500);
        }
      }

      // SEO MASTER TOOL - SAVE SEO DATA
      if (path === '/api/admin/seo' && request.method === 'POST') {
        let body;

        try {
          body = await request.json();
        } catch {
          return json({ error: 'Invalid request' }, 400);
        }

        const gameId = Number(body.game_id);

        if (!gameId) {
          return json({ error: 'Invalid game ID' }, 400);
        }

        try {
          const game = await env.DB.prepare(
            'SELECT id FROM games WHERE id = ?'
          ).bind(gameId).first();

          if (!game) {
            return json({ error: 'Game not found' }, 404);
          }

          await env.DB.prepare(`
            INSERT INTO game_seo
            (game_id, seo_title, meta_description,
             focus_keyword, related_keywords, updated_at)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(game_id) DO UPDATE SET
              seo_title = excluded.seo_title,
              meta_description = excluded.meta_description,
              focus_keyword = excluded.focus_keyword,
              related_keywords = excluded.related_keywords,
              updated_at = excluded.updated_at
          `).bind(
            gameId,
            String(body.seo_title || '').trim(),
            String(body.meta_description || '').trim(),
            String(body.focus_keyword || '').trim(),
            String(body.related_keywords || '').trim(),
            Math.floor(Date.now() / 1000)
          ).run();

          return json({ ok: true });
        } catch {
          return json({ error: 'Unable to save SEO data' }, 500);
        }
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
          (game.image && !validWebUrl(game.image)) ||
          (game.screenshot1 && !validWebUrl(game.screenshot1)) ||
          (game.screenshot2 && !validWebUrl(game.screenshot2))
        ) {
          return json({
            error: 'Image and download links must be valid http or https URLs.'
          }, 400);
        }

        try {
          const now = Math.floor(Date.now() / 1000);

          const result = await env.DB.prepare(
            `INSERT INTO games
            (name, family, category, version, image, screenshot1, screenshot2,
            description, download_url, sign_up_bonus,
            min_withdrawal, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).bind(
            game.name.trim(),
            game.family.trim(),
            game.category.trim(),
            (game.version || '').trim(),
            (game.image || '').trim(),
            (game.screenshot1 || '').trim(),
            (game.screenshot2 || '').trim(),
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

      // EDIT GAME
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
          (game.image && !validWebUrl(game.image)) ||
          (game.screenshot1 && !validWebUrl(game.screenshot1)) ||
          (game.screenshot2 && !validWebUrl(game.screenshot2))
        ) {
          return json({
            error: 'Image and download links must be valid http or https URLs.'
          }, 400);
        }

        try {
          await env.DB.prepare(
            `UPDATE games SET
            name=?, family=?, category=?, version=?,
            image=?, screenshot1=?, screenshot2=?, description=?, download_url=?,
            sign_up_bonus=?, min_withdrawal=?, updated_at=?
            WHERE id=?`
          ).bind(
            game.name.trim(),
            game.family.trim(),
            game.category.trim(),
            (game.version || '').trim(),
            (game.image || '').trim(),
            (game.screenshot1 || '').trim(),
            (game.screenshot2 || '').trim(),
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

      // DELETE GAME
      if (match && request.method === 'DELETE') {
        try {
          await env.DB.prepare(
            'DELETE FROM game_seo WHERE game_id=?'
          ).bind(Number(match[1])).run();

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
        `User-agent: *
Allow: /
Disallow: /admin.html
Disallow: /api/
Sitemap: ${url.origin}/sitemap.xml
`,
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

          const lastmod =
            Number.isFinite(timestamp) && timestamp > 0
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

    // GAME PAGES
    const gameRouteMatch = path.match(/^\/game\/([a-z0-9-]+)\/?$/i);

    if (gameRouteMatch && request.method === 'GET') {
      try {
        const { results = [] } = await env.DB.prepare(
          `SELECT games.*,
          game_seo.seo_title,
          game_seo.meta_description,
          game_seo.focus_keyword,
          game_seo.related_keywords
          FROM games
          LEFT JOIN game_seo ON games.id = game_seo.game_id
          ORDER BY games.id DESC`
        ).all();

        const requestedPart = gameRouteMatch[1].toLowerCase();

        const legacyIdMatch = requestedPart.match(
          /^(\d+)-(.+?)(?:-download)?$/i
        );

        let game = null;

        if (legacyIdMatch) {
          game = results.find(
            item => Number(item.id) === Number(legacyIdMatch[1])
          );

          if (game) {
            return Response.redirect(
              new URL(gamePath(game), url.origin).toString(),
              301
            );
          }
        }

        const cleanRequestedSlug = requestedPart.replace(/-download$/, '');

        const matches = results.filter(
          item => makeSlug(item.name) === cleanRequestedSlug
        );

        if (matches.length !== 1) {
          return new Response(
            matches.length > 1
              ? 'Duplicate game slug. Please rename one game in Admin Panel.'
              : 'Game not found',
            { status: 404 }
          );
        }

        game = matches[0];

        const canonicalPath = gamePath(game);

        if (path !== canonicalPath) {
          return Response.redirect(
            new URL(canonicalPath, url.origin).toString(),
            301
          );
        }

        const html = gameHtml(game, url, results);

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
