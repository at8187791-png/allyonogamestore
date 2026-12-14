const SESSION_SECONDS = 12 * 60 * 60;

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers }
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
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function sign(value, secret) {
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value));
  return toBase64Url(new Uint8Array(signature));
}

async function makeSession(secret) {
  const payload = toBase64Url(new TextEncoder().encode(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS })));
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
  for (let i = 0; i < signature.length; i++) valid = valid && signature.charCodeAt(i) === expected.charCodeAt(i);
  if (!valid) return false;
  try {
    const decoded = atob(payload.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - payload.length % 4) % 4));
    return JSON.parse(decoded).exp > Math.floor(Date.now() / 1000);
  } catch { return false; }
}

function sameOrigin(request, url) {
  const origin = request.headers.get('Origin');
  return !origin || origin === url.origin;
}

function validWebUrl(value) {
  try { const url = new URL(value); return url.protocol === 'https:' || url.protocol === 'http:'; }
  catch { return false; }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === '/api/games' && request.method === 'GET') {
      try {
        const { results } = await env.DB.prepare(
          'SELECT id, name, family, category, version, image, description, download_url, sign_up_bonus, min_withdrawal, created_at FROM games'
        ).all();
        return json(results);
      } catch {
        return json({ error: 'Database is not ready. Apply schema.sql to the D1 database.' }, 500);
      }
    }

    if (path === '/api/admin/login' && request.method === 'POST') {
      if (!sameOrigin(request, url)) return json({ error: 'Invalid origin' }, 403);
      if (!env.ADMIN_PASSWORD || !env.ADMIN_SECRET) return json({ error: 'Admin secrets are not configured in Cloudflare.' }, 503);
      let body;
      try { body = await request.json(); } catch { return json({ error: 'Invalid request' }, 400); }
      if (typeof body.password !== 'string' || body.password !== env.ADMIN_PASSWORD) {
        return json({ error: 'Incorrect password' }, 401);
      }
      const token = await makeSession(env.ADMIN_SECRET);
      return json({ ok: true }, 200, {
        'Set-Cookie': `allyono_admin=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${SESSION_SECONDS}`
      });
    }

    if (path.startsWith('/api/admin/')) {
      if (!sameOrigin(request, url)) return json({ error: 'Invalid origin' }, 403);
      if (!(await isAuthenticated(request, env))) return json({ error: 'Please log in again.' }, 401);

      if (path === '/api/admin/me' && request.method === 'GET') return json({ ok: true });
      if (path === '/api/admin/logout' && request.method === 'POST') {
        return json({ ok: true }, 200, { 'Set-Cookie': 'allyono_admin=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0' });
      }

      if (path === '/api/admin/games' && request.method === 'POST') {
  let game;
  try {
    game = await request.json();
  } catch {
    return json({ error: 'Invalid request' }, 400);
  }

  const fields = ['name', 'family', 'category', 'description', 'download_url'];

  if (fields.some(key => typeof game[key] !== 'string' || !game[key].trim())) {
    return json({ error: 'Please fill in all required fields.' }, 400);
  }

  if (!['Yono', 'Diwa'].includes(game.family)) {
    return json({ error: 'Please select Yono or Diwa.' }, 400);
  }

  if (!validWebUrl(game.download_url) || (game.image && !validWebUrl(game.image))) {
    return json({ error: 'Image and download links must be valid http or https URLs.' }, 400);
  }

  try {
    const result = await env.DB.prepare(
      'INSERT INTO games (name, family, category, version, image, description, download_url, sign_up_bonus, min_withdrawal, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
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

    return json({ ok: true, id: result.meta.last_row_id }, 201);
  } catch {
    return json({ error: 'Could not save game. Check that the D1 schema is installed.' }, 500);
  }
}

      const match = path.match(/^\/api\/admin\/games\/(\d+)$/);

if (match && request.method === 'PUT') {
  let game;
  try {
    game = await request.json();
  } catch {
    return json({ error: 'Invalid request' }, 400);
  }

  const fields = ['name', 'family', 'category', 'description', 'download_url'];

  if (fields.some(key => typeof game[key] !== 'string' || !game[key].trim())) {
    return json({ error: 'Please fill in all required fields.' }, 400);
  }

  if (!['Yono', 'Diwa'].includes(game.family)) {
    return json({ error: 'Please select Yono or Diwa.' }, 400);
  }

  if (!validWebUrl(game.download_url) || (game.image && !validWebUrl(game.image))) {
    return json({ error: 'Image and download links must be valid http or https URLs.' }, 400);
  }

  try {
    await env.DB.prepare(
  'UPDATE games SET name=?, family=?, category=?, version=?, image=?, description=?, download_url=?, sign_up_bonus=?, min_withdrawal=?, updated_at=? WHERE id=?'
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
          await env.DB.prepare('DELETE FROM games WHERE id=?').bind(Number(match[1])).run();
          return json({ ok: true });
        } catch { return json({ error: 'Could not delete game.' }, 500); }
      }
      return json({ error: 'Not found' }, 404);
    }
    if (path === '/sitemap.xml' && request.method === 'GET') {
  try {
    const { results } = await env.DB.prepare(
  'SELECT id, name, created_at, updated_at FROM games ORDER BY created_at DESC'
).all();

const origin = new URL(request.url).origin;

const gameUrls = results.map(game => {
  const slug = String(game.name).toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  const timestamp = Number(game.updated_at || game.created_at);
  const lastmod = new Date(timestamp * 1000).toISOString();

  return `<url><loc>${origin}/game/${game.id}-${slug}-download</loc><lastmod>${lastmod}</lastmod></url>`;
}).join('');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>${origin}/</loc></url>
<url><loc>${origin}/all-yono-games.html</loc></url>
${gameUrls}
</urlset>`;

    return new Response(xml, {
      headers: { 'Content-Type': 'application/xml; charset=utf-8' }
    });
  } catch (error) {
    return new Response('Sitemap error', { status: 500 });
  }
    }
    const gamePageMatch = path.match(/^\/game\/(\d+)(?:-[^/]*)?\/?$/);

    if (gamePageMatch && request.method === 'GET') {
      try {
        const game = await env.DB.prepare(
          'SELECT id, name, family, category, version, image, description, download_url, sign_up_bonus, min_withdrawal FROM games WHERE id = ?'
        ).bind(Number(gamePageMatch[1])).first();

        if (!game) {
          return new Response('Game not found', { status: 404 });
        }

        const escHtml = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;'
        }[ch]));
const formatDescription = value =>
  String(value || '')
    .split(/\n\s*\n/)
    .map(paragraph => {
      const text = paragraph.trim();
      if (!text) return '';

      if (text.endsWith('?')) {
        return `<h3 class="article-question">${escHtml(text)}</h3>`;
      }

      if (text.length < 90 && !/[.!]$/.test(text)) {
        return `<h2 class="article-heading">${escHtml(text)}</h2>`;
      }

      return `<p class="article-answer">${escHtml(text).replace(/\n/g, '<br>')}</p>`;
    })
    .join('');
        const safeLink = value => {
          try {
            const link = new URL(String(value || ''));
            return ['http:', 'https:'].includes(link.protocol) ? link.href : '';
          } catch {
            return '';
          }
        };

        const title = `${game.name} Download | All Yono Games`;
        const description = game.description ||
          `Explore ${game.name}, its details, category and download information on Allyono Game Store.`;

        const slug = String(game.name || '')
  .toLowerCase()
  .trim()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '');

const canonical = new URL(request.url).origin +
  `/game/${game.id}-${slug}-download`;

        const image = safeLink(game.image);
        const download = safeLink(game.download_url);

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
.article-subheading {
  color: #14532d;
  font-size: 22px;
  font-weight: 700;
  margin: 25px 0 12px;
}
.article-heading {
  color: #111827;
  font-size: 22px;
  font-weight: 700;
  margin: 25px 0 12px;
}
.article-question {
  background: #e9f8ed;
  border-left: 5px solid #16a34a;
  padding: 12px 15px;
  border-radius: 7px;
  color: #14532d;
  font-size: 19px;
  margin: 22px 0 10px;
}
.article-answer {
  color: #333;
  font-size: 16px;
  line-height: 1.8;
  margin: 10px 0 20px;
}
body{font-family:Arial,sans-serif;max-width:850px;margin:30px auto;padding:20px;line-height:1.7;color:#222}
img{max-width:100%;max-height:320px;object-fit:contain}
a.button{display:inline-block;background:#14532d;color:white;padding:12px 22px;border-radius:7px;text-decoration:none}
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
  padding-bottom: 115px;
}
</style>
</head>
<body>
<style>
.article-header{background:radial-gradient(circle at 82% 12%,#3b548e,#1b2b50 45%,#101b35);color:#fff;padding:0 20px 28px;margin:-30px -20px 25px}
.article-topbar{max-width:1160px;margin:auto;min-height:70px;display:flex;align-items:center;justify-content:space-between;gap:15px;border-bottom:1px solid #ffffff24}
.article-brand img{width:46px;height:46px;object-fit:contain;vertical-align:middle}
.article-nav{display:flex;flex-wrap:wrap;gap:16px}
.article-nav a{color:#fff;text-decoration:none;font-size:13px;font-weight:bold}
.article-hero{max-width:1160px;margin:auto;padding:25px 0 5px}
.article-hero span{color:#ffc857;font-size:11px;font-weight:bold;letter-spacing:2px}
.article-hero h2{color:#fff;font-size:25px;margin:10px 0}
.article-content{max-width:850px;margin:25px auto;line-height:1.7}
.article-content img{max-width:100%;max-height:320px;object-fit:contain}
.article-content a.button{display:inline-block;background:#14532d;color:white;padding:12px 22px;border-radius:7px;text-decoration:none}
.random-games{max-width:1000px;margin:35px auto;padding:20px;background:#f4f6fb;border-radius:14px}
.random-games h2{text-align:center;color:#17233e}
.random-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.random-card{display:block;background:white;padding:13px;border-radius:12px;text-decoration:none;color:#17233e;border:1px solid #e5e9f1}
.random-card img{width:75px;height:75px;object-fit:cover;border-radius:12px;display:block;margin:0 auto 10px}
.random-card strong{display:block;text-align:center}
.random-card span{display:block;text-align:center;color:#68758d;font-size:12px;margin-top:5px}
.article-footer{background:#111d38;color:white;margin:35px -20px 0;padding:28px 20px;text-align:center}
.article-footer a{color:#e4eaff;text-decoration:none;margin:7px}
.sticky-bar{position:fixed;bottom:0;left:0;width:100%;background:#071525;padding:10px 15px;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;gap:8px;z-index:9999}
.sticky-telegram{background:#168de2;color:white;padding:12px 25px;border-radius:30px;text-decoration:none;font-weight:bold;width:85%;text-align:center}
.sticky-download{background:#16bd16;color:white;padding:13px;border-radius:30px;text-decoration:none;font-weight:bold;width:90%;text-align:center}
body{padding-bottom:115px}
@media(max-width:600px){
.article-header{margin:-30px -20px 20px;padding:0 15px 22px}
.article-topbar{min-height:65px}
.article-brand img{width:38px;height:38px}
.article-nav{gap:9px}
.article-nav a{font-size:11px}
.article-hero h2{font-size:21px}
.random-grid{grid-template-columns:1fr}
.random-card{display:flex;align-items:center;gap:14px}
.random-card img{margin:0;width:65px;height:65px;flex-shrink:0}
.random-card strong,.random-card span{text-align:left}
}
</style><header class="article-header">
  <div class="article-topbar">
    <a class="article-brand" href="/" aria-label="Allyono Game Store home">
      <img src="https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhATrV85V9Vnmp7nTIV7TQBtH8R4qwTea7gmUWFrbeefsd5fsCVTRNiCWvOdoh_l2VYa_wnjXFUf6eJ1vj8CIK2ZB9pnMt5rA6nn68OQoSb3Rm6pHMUpA0BKPNH7iujWaG6lmdqyip7QXdFGPteyYVGja2UHEgCnqu2vgyMHekPOR0-2I9hVUYHpT4BLHb6/s1254/1000050862.png" alt="Allyono Game Store">
    </a>
    <nav class="article-nav">
      <a href="/">Home</a>
      <a href="/#games-section">All Games</a>
      <a href="/all-yono-games.html">All Yono Games</a>
      <a href="/contact.html">Contact</a>
      <a href="https://t.me/allbetgamingstore" target="_blank" rel="noopener noreferrer">Telegram ↗</a>
    </nav>
  </div>
  <section class="article-hero">
    <span>ALLYONO GAME STORE</span>
    <h2>Yono Games &amp; Diwa Games Information</h2>
  </section>
</header><main class="article-content">
  <h1>${escHtml(game.name)} Download</h1>
  ${image ? `<img src="${escHtml(image)}" alt="${escHtml(game.name)}">` : ''}
  ${formatDescription(description)}
  <h2>${escHtml(game.name)} Game Information</h2>
  <p>Category: ${escHtml(game.category)}</p>
  <p>Version: ${escHtml(game.version)}</p>
  ${game.sign_up_bonus ? `<p>Sign Up Bonus: ${escHtml(game.sign_up_bonus)}</p>` : ''}
  ${game.min_withdrawal ? `<p>Minimum Withdrawal: ${escHtml(game.min_withdrawal)}</p>` : ''}
  ${download ? `<p><a class="button" href="${escHtml(download)}" target="_blank" rel="nofollow noopener noreferrer">Download ${escHtml(game.name)}</a></p>` : ''}
  <p><a href="/">Visit All Games</a></p>
</main>
<section style="margin:25px 0;padding:18px;background:#f1f8f3;border-radius:12px;text-align:center;">
  <h2 style="font-size:20px;color:#14532d;">Share This Article</h2>

  <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:10px;">
    <a href="https://api.whatsapp.com/send?text=${encodeURIComponent(title + ' ' + canonical)}"
       target="_blank" style="background:#16a34a;color:white;padding:11px 16px;border-radius:8px;text-decoration:none;">WhatsApp</a>

    <a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(canonical)}"
       target="_blank" style="background:#1877f2;color:white;padding:11px 16px;border-radius:8px;text-decoration:none;">Facebook</a>

    <a href="https://t.me/share/url?url=${encodeURIComponent(canonical)}&text=${encodeURIComponent(title)}"
       target="_blank" style="background:#168de2;color:white;padding:11px 16px;border-radius:8px;text-decoration:none;">Telegram</a>

    <button onclick="navigator.clipboard.writeText(location.href).then(()=>alert('Link copied!'))"
       style="background:#333;color:white;padding:11px 16px;border:0;border-radius:8px;">Copy Link</button>
  </div>
</section>
<section class="random-games">
  <h2>Explore More Games</h2>
  <div id="random-related-games" class="random-grid">
    <p>Loading games...</p>
  </div>
</section><footer class="article-footer">
  <p>Allyono Game Store</p>
  <p>Explore game listings and information in one place.</p>
  <nav>
    <a href="/contact.html">Contact Us</a>
    <a href="/privacy-policy.html">Privacy Policy</a>
    <a href="/copyright.html">Copyright</a>
    <a href="https://t.me/allbetgamingstore" target="_blank" rel="noopener noreferrer">Telegram Channel</a>
  </nav>
  <small>© Allyono Game Store. All rights reserved.</small>
</footer><div class="sticky-bar">
  <a class="sticky-telegram" href="https://t.me/allbetgamingstore" target="_blank" rel="noopener noreferrer">✈ JOIN TELEGRAM NOW</a>
  ${download ? `<a class="sticky-download" href="${escHtml(download)}" target="_blank" rel="nofollow noopener noreferrer">⬇ DOWNLOAD APP ⬇</a>` : ''}
</div><script>
(function(){
  var box = document.getElementById('random-related-games');
  fetch('/api/games')
    .then(function(response){ if(!response.ok) throw new Error('Games unavailable'); return response.json(); })
    .then(function(games){
      if(!Array.isArray(games)) throw new Error('Invalid games data');

      var latest = games.slice().sort(function(a,b){
        return Number(b.created_at || 0) - Number(a.created_at || 0);
      }).slice(0,3);

      var excluded = latest.map(function(g){ return Number(g.id); });
      var others = games.filter(function(g){ return !excluded.includes(Number(g.id)); });

      for(var i = others.length - 1; i > 0; i--){
        var j = Math.floor(Math.random() * (i + 1));
        var temp = others[i]; others[i] = others[j]; others[j] = temp;
      }

      var selected = others.slice(0,3);
      if(!selected.length){
        box.textContent = 'More games coming soon.';
        return;
      }

      function safeText(value){
        return String(value || '').replace(/[&<>"']/g,function(c){
          return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
        });
      }

      function safeImage(value){
        try{
          var u = new URL(String(value || ''), location.origin);
          return (u.protocol === 'https:' || u.protocol === 'http:') ? u.href : '';
        }catch(e){ return ''; }
      }

      box.innerHTML = selected.map(function(g){
        var slug = String(g.name || '').toLowerCase().trim()
          .replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
        var url = '/game/' + Number(g.id) + '-' + slug + '-download';
        var img = safeImage(g.image);
        return '<a class="random-card" href="' + url + '">' +
          (img ? '<img src="' + safeText(img) + '" alt="' + safeText(g.name) + '" loading="lazy">' : '') +
          '<div><strong>' + safeText(g.name) + '</strong>' +
          '<span>' + safeText(g.category || 'Game') + '</span></div></a>';
      }).join('');
    })
    .catch(function(){
      box.textContent = 'Games could not be loaded right now.';
    });
})();
</script>
</body>
</html>`;

        return new Response(html, {
          headers: { 'Content-Type': 'text/html; charset=utf-8' }
        });
      } catch (error) {
        return new Response('Unable to load game page', { status: 500 });
      }
    }
    return env.ASSETS.fetch(request);
  }
};
