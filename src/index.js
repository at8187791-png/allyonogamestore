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
* {
  box-sizing: border-box;
}

body {
  margin: 0;
  padding: 0;
  background: #f5f7f6;
  color: #202b26;
  font-family: Arial, sans-serif;
  line-height: 1.6;
}

a {
  text-decoration: none;
}

.site-header {
position: sticky;
top: 0;
z-index: 9999;
  background: #ffffff;
  color: #25352c;
  padding: 14px 25px;
  border-bottom: 1px solid #e8eeee;
}

.site-header a {
  color: #25352c;
  text-decoration: none;
}

.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 21px;
  font-weight: 700;
}

.brand img {
  width: 64px;
  height: 64px;
  object-fit: contain;
}

.brand b {
  display: block;
  font-size: 15px;
  letter-spacing: 2px;
  color: #68756e;
}

.main-nav {
  display: flex;
  align-items: center;
  gap: 22px;
}

.main-nav a:last-child {
  background: #087b45;
  color: #fff;
  padding: 14px 18px;
  border-radius: 12px;
  font-weight: 700;
}

@media (max-width: 600px) {
  .site-header {
    padding: 12px;
  }

  .brand {
    font-size: 17px;
  }

  .brand img {
    width: 48px;
    height: 48px;
  }

  .brand b {
    font-size: 11px;
    letter-spacing: 1px;
  }

  .main-nav {
    gap: 10px;
    font-size: 12px;
  }

  .main-nav a:last-child {
    padding: 10px;
  }
}

.container {
  width: 100%;
  max-width: 1050px;
  margin: auto;
  padding: 16px;
}

.game-hero {
  display: flex;
  align-items: center;
  gap: 15px;
  background: #fff;
  padding: 16px;
  border-radius: 14px;
  margin-bottom: 12px;
  box-shadow: 0 2px 10px rgba(0,0,0,.05);
}

.game-logo {
  width: 82px;
  height: 82px;
  border-radius: 16px;
  object-fit: cover;
  flex-shrink: 0;
}

.game-title {
  font-size: 23px;
  font-weight: 700;
  margin: 0;
}

.game-subtitle {
  color: #68756e;
  font-size: 13px;
}

.game-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 7px;
  margin: 10px 0;
}

.stat-card {
  background: #fff;
  border: 1px solid #e5eee9;
  border-radius: 9px;
  padding: 10px 3px;
  min-height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
}

.stat-card strong {
  display: block;
  font-size: 12px;
  color: #087b45;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.stat-card span {
  display: none;
}

.game-tagline {
  color: #68756e;
  font-size: 12px;
  line-height: 1.55;
  margin: 5px 0 0;
}

.notice-box {
  background: #fffaf0;
  border: 1px solid #f0dfb6;
  border-left: 4px solid #b7791f;
  border-radius: 10px;
  padding: 14px;
  color: #55452b;
  font-size: 12px;
  line-height: 1.7;
}

.notice-box h2 {
  color: #8a4b12;
  font-size: 16px;
  margin: 0 0 7px;
}

.faq-item {
  border-bottom: 1px solid #e9eee9;
  padding: 11px 0;
}

.faq-item:last-child { border-bottom: 0; }
.faq-item summary {
  cursor: pointer;
  color: #26352c;
  font-size: 13px;
  font-weight: 700;
}
.faq-item p {
  color: #68756e;
  font-size: 12px;
  margin: 8px 0 0;
}

.download-button {
  display: block;
  width: 100%;
  background: #078b4b;
  color: #fff !important;
  text-align: center;
  padding: 14px;
  border-radius: 11px;
  font-size: 17px;
  font-weight: 700;
  margin: 15px 0;
  box-shadow: 0 4px 10px rgba(0,120,65,.18);
}

.download-button:hover {
  background: #066e3d;
}

.content-section {
  background: #fff;
  border-radius: 13px;
  padding: 17px;
  margin: 15px 0;
  border: 1px solid #edf0ed;
  box-shadow: 0 2px 9px rgba(0,0,0,.035);
}

.section-title {
  font-size: 19px;
  font-weight: 700;
  color: #087b45;
  margin: 0 0 13px;
  padding-bottom: 9px;
  border-bottom: 1px solid #e9eee9;
}

.more-games-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.more-game-card {
  display: flex;
  align-items: center;
  gap: 9px;
  background: #f7faf8;
  border: 1px solid #e8eee9;
  border-radius: 10px;
  padding: 9px;
  color: #26352c;
  font-size: 13px;
  font-weight: 600;
}

.more-game-card img {
  width: 43px;
  height: 43px;
  border-radius: 9px;
  object-fit: cover;
}

.game-information {
  display: grid;
  gap: 0;
}

.info-row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid #edf0ed;
  font-size: 13px;
}

.info-row:last-child {
  border-bottom: 0;
}

.info-row span:first-child {
  color: #68756e;
}

.info-row span:last-child {
  color: #26352c;
  font-weight: 600;
  text-align: right;
}

.screenshot-gallery {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.screenshot-gallery img {
  width: 100%;
  border-radius: 10px;
  border: 1px solid #e8eee9;
  object-fit: cover;
  background: #f2f5f3;
}

.article-content {
  color: #39463e;
  font-size: 14px;
  line-height: 1.8;
  overflow-wrap: anywhere;
}

.article-content h2 {
  color: #087b45;
  font-size: 20px;
  margin: 22px 0 9px;
  line-height: 1.4;
}

.article-content h3 {
  color: #087b45;
  font-size: 17px;
  font-weight: 800;
  margin: 18px 0 7px;
}

.article-content p {
  margin: 0 0 14px;
}

.article-content ul,
.article-content ol {
  padding-left: 22px;
  margin: 8px 0 16px;
}

.article-content li {
  margin-bottom: 7px;
}

.telegram-box {
  background: #eaf7ef;
  border: 1px solid #ccebd7;
  border-radius: 12px;
  padding: 17px;
  text-align: center;
  margin: 18px 0;
}

.telegram-button {
  display: inline-block;
  background: #087b45;
  color: #fff !important;
  padding: 10px 22px;
  border-radius: 8px;
  font-weight: 700;
  margin-top: 8px;
}

.site-footer {
  background: #15251c;
  color: #dce8df;
  padding: 25px 16px;
  margin-top: 25px;
}

.site-footer a {
  color: #dce8df;
}

.review-card {
  background: #f7faf8;
  padding: 12px;
  border-radius: 10px;
  margin: 10px 0;
}

@media (min-width: 700px) {
  .game-stats {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .more-games-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .screenshot-gallery {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 380px) {
  .game-title {
    font-size: 19px;
  }
    .game-logo {
    width: 68px;
    height: 68px;
  }

  .content-section {
    padding: 13px;
  }
}

/* Dark section headings */
.section-title {
  color: #087b45 !important;
  font-weight: 800;
}

/* Footer design */
.footer {
  background: #123d2a;
  color: #eaf5ee;
  padding: 28px 16px;
  margin-top: 30px;
}

.footer-grid {
  max-width: 1100px;
  margin: auto;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 24px;
}

.footer h3 {
  color: #ffffff;
}

.footer p,
.footer a {
  color: #eaf5ee;
}

.footer a {
  display: block;
  margin: 8px 0;
}

.copyright {
  text-align: center;
  border-top: 1px solid #47604e;
  padding-top: 15px;
  margin-top: 20px;
}

/* Reviews */
.review-summary {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}

.review-stars {
  color: #e5a400;
  letter-spacing: 2px;
  font-size: 20px;
}

.review-form {
  display: grid;
  gap: 10px;
}

.review-form input,
.review-form textarea,
.review-form select {
  width: 100%;
  padding: 12px;
  border: 1px solid #d5e2da;
  border-radius: 9px;
  font: inherit;
}

.review-form button {
  border: 0;
  border-radius: 9px;
  padding: 12px 18px;
  background: #087b45;
  color: #fff;
  font-weight: 700;
}

.review-item {
  border-top: 1px solid #e6eee9;
  padding: 13px 0;
}

.review-item strong {
  color: #173b2b;
}

/* Categories */
.category-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.category-card {
  display: block;
  background: #eff8f2;
  border: 1px solid #d8ecdf;
  border-radius: 10px;
  padding: 13px;
  color: #087b45;
  font-weight: 700;
}

@media (min-width: 650px) {
  .category-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

@media (max-width: 650px) {
  .footer-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

</style>
`;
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

  // Show only values supplied by the game record; do not invent statistics.
  const apkSize = String(game.apk_size || 'Not provided');
  const downloadCount = game.downloads !== undefined && game.downloads !== null && String(game.downloads).trim() !== ''
    ? String(game.downloads)
    : 'Not tracked';
  const supportPlatform = String(game.support_platform || game.category || 'Android');
  const paymentMethod = String(game.payment_method || 'Please check in the app');
  const gameSummary = shortText(description.replace(/#{1,6}\s*/g, '').replace(/\s+/g, ' ').trim(), 145);

  const relatedGames = allGames
    .filter(item => Number(item.id) !== Number(game.id))
    .slice(0, 8);

  const relatedHtml = relatedGames.length ? `
    <section class="content-section">
      <h2 class="section-title">More Games</h2>
      <div class="more-games-grid">
        ${relatedGames.map(item => `
          <a href="${gamePath(item)}" class="more-game-card">
            ${safeLink(item.image)
              ? `<img src="${esc(safeLink(item.image))}" alt="${esc(item.name)}" loading="lazy">`
              : '<span style="font-size:30px">🎮</span>'}
            <strong>${esc(item.name)}</strong>
          </a>
        `).join('')}
      </div>
    </section>
  ` : '';

  function formatArticle(value) {
    const lines = String(value || '').split(/\r?\n/);
    let output = '';
    let paragraph = [];
    let listItems = [];

    function closeParagraph() {
      if (paragraph.length) {
        output += `<p>${paragraph.map(esc).join('<br>')}</p>`;
        paragraph = [];
      }
    }

    function closeList() {
      if (listItems.length) {
        output += `<ul>${listItems.map(item => `<li>${esc(item)}</li>`).join('')}</ul>`;
        listItems = [];
      }
    }

    for (const rawLine of lines) {
      const line = rawLine.trim();

      if (!line) {
        closeParagraph();
        closeList();
        continue;
      }

      if (line.startsWith('### ')) {
        closeParagraph();
        closeList();
        output += `<h3>${esc(line.slice(4))}</h3>`;
      } else if (line.startsWith('## ')) {
        closeParagraph();
        closeList();
        output += `<h2>${esc(line.slice(3))}</h2>`;
      } else if (/^[-*]\s+/.test(line)) {
        closeParagraph();
        listItems.push(line.replace(/^[-*]\s+/, ''));
      } else {
        closeList();
        paragraph.push(line);
      }
    }

    closeParagraph();
    closeList();

    return output || '<p>Game information is currently being updated.</p>';
  }

  const articleHtml = formatArticle(description);

  const informationHtml = `
    <section class="content-section">
      <h2 class="section-title">Game Information</h2>
      <div class="game-information">
        <div class="info-row"><span>Game Name</span><span>${name}</span></div>
        <div class="info-row"><span>Game Type</span><span>${family}</span></div>
        <div class="info-row"><span>Category</span><span>${category}</span></div>
        <div class="info-row"><span>Version</span><span>${esc(game.version || 'Not provided')}</span></div>
        <div class="info-row"><span>Signup Bonus</span><span>${esc(game.sign_up_bonus || 'Not provided')}</span></div>
        <div class="info-row"><span>Minimum Withdrawal</span><span>${esc(game.min_withdrawal || 'Not provided')}</span></div>
        <div class="info-row"><span>APK Size</span><span>${esc(apkSize)}</span></div>
        <div class="info-row"><span>Support Platform</span><span>${esc(supportPlatform)}</span></div>
        <div class="info-row"><span>Payment Method</span><span>${esc(paymentMethod)}</span></div>
      </div>
      <p style="font-size:11px;color:#68756e;margin:10px 0 0;">APK size and payment options depend on the app publisher and may change.</p>
    </section>
  `;

  const screenshotHtml = screenshots.length ? `
    <section class="content-section">
      <h2 class="section-title">Game Screenshots</h2>
      <div class="screenshot-gallery">
        ${screenshots.map((src, index) => `
          <img
            src="${esc(src)}"
            alt="${name} screenshot ${index + 1}"
            loading="lazy">
        `).join('')}
      </div>
    </section>
  ` : '';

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
    },
    mainEntity: {
      '@type': 'SoftwareApplication',
      name: game.name,
      operatingSystem: 'Android',
      applicationCategory: game.category || 'Game',
      description: metaDescription,
      image: image,
      url: canonical
}
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="icon" type="image/svg+xml" href="/allyono-logo.svg">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(metaDescription)}">
  <link rel="canonical" href="${esc(canonical)}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(metaDescription)}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${esc(canonical)}">
  ${image ? `<meta property="og:image" content="${esc(image)}">` : ''}
  <meta property="og:site_name" content="Allyono Game Store 4U">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(metaDescription)}">
${image ? `<meta name="twitter:image" content="${esc(image)}">` : ''}
  <script type="application/ld+json">${JSON.stringify(schema)}</script>

  <script type="application/ld+json">${JSON.stringify({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    {"@type":"ListItem","position":1,"name":"Home","item":"https://allyonogamestore4u.com/"},
    {"@type":"ListItem","position":2,"name":family+" Games","item":"https://allyonogamestore4u.com/category/"+String(family).toLowerCase()+"-games"},
    {"@type":"ListItem","position":3,"name":name,"item":canonical}
  ]
})}</script>

  ${pageStyle()}
</head>
<body>

<header class="site-header">
  <div class="topbar">
    <a href="/" class="brand">
      <img
        src="/allyono-logo.svg"
        alt="Allyono Game Store 4U Logo"
      >
      <span>
        Allyono
        <b>GAME STORE 4U</b>
      </span>
    </a>

    <nav class="main-nav">
      <a href="/">Home</a>
      <a href="/all-yono-games.html">All Games</a>
      <a href="${TELEGRAM_URL}" target="_blank" rel="noopener">
        Telegram ↗
      </a>
    </nav>
  </div>
</header>

<main class="container">
<nav aria-label="Breadcrumb" style="font-size:13px;margin:0 0 15px;color:#68756e;">
  <a href="/" style="color:#008b55;text-decoration:none;">Home</a>
  <a href="${String(family).toLowerCase() === 'diwa' ? '/category/diwa-games' : '/category/yono-games'}" style="color:#68756e;text-decoration:none;">${family} Games</a> › <span style="color:#333;">${name}</span>
</nav>
  <section class="game-hero">
    ${image
      ? `<img class="game-logo" src="${esc(image)}" alt="${name}">`
      : '<div class="game-logo">🎮</div>'}
    <div>
      <h1 class="game-title">${name}</h1>
      <div class="game-subtitle">${family} Games · ${category}</div>
      <p class="game-tagline">${esc(game.seo_title || (name + ' APK Download – Online Rummy Game for Android'))}</p>
    </div>
  </section>

    <div class="game-stats">
    <div class="stat-card"><strong>${esc(game.version || 'Not provided')}</strong><span>Version</span></div>
    <div class="stat-card"><strong>🤖 Android</strong><span>Platform</span></div>
    <div class="stat-card"><strong>🎁 ${esc(game.sign_up_bonus || 'Not provided')}</strong><span>Signup Bonus</span></div>
    <div class="stat-card"><strong>💰 ${esc(game.min_withdrawal || 'Not provided')}</strong><span>Minimum Withdrawal</span></div>
    <div class="stat-card"><strong>${esc(apkSize)}</strong><span>APK Size</span></div>
    <div class="stat-card"><strong>⬇ ${esc(downloadCount)}</strong><span>Downloads</span></div>
    <div class="stat-card"><strong>⭐ 4.5</strong><span>Rating</span></div>
    <div class="stat-card"><strong>🔞 13+</strong><span>Age Rating</span></div>
  </div>

  ${download ? `
    <a class="download-button"
   href="/download/${Number(game.id)}"
   rel="nofollow">
   ⬇ Download ${name}
</a>
    <p style="text-align:center;font-size:12px;color:#68756e;">
      Please review the app details and terms before downloading.
    </p>
  ` : `
    <div class="content-section">
      Download link is currently not available.
    </div>
  `}
<div style="display:flex;justify-content:center;gap:25px;margin:10px 0;">
<button onclick="navigator.share({title:document.title,url:location.href})"
style="border:0;background:none;color:#0088cc;font-size:14px;">🔗 Share</button>
<a href="${TELEGRAM_URL}" target="_blank"
style="color:#0088cc;text-decoration:none;font-size:14px;">✈ Join Telegram</a>
</div>
  ${informationHtml}
  <section class="content-section">
    <h2 class="section-title">About This Game</h2>
    <div class="article-content">
      ${articleHtml}
    </div>
  </section>
<section class="content-section">
<h2 class="section-title">${esc(name)} APK Download, Login & Registration Guide</h2>

<h3>How to Download ${esc(name)} APK</h3>
<p>1. Tap the Download button on this page.</p>
<p>2. Download the APK from the available download page.</p>
<p>3. Allow installation from this source if required.</p>
<p>4. Open the APK and tap Install.</p>
<p>5. Launch ${esc(name)} after installation.</p>

<hr>

<h3>How to Register on ${esc(name)}</h3>
<p>1. Open the app and select Login/Register.</p>
<p>2. Enter your mobile number and request OTP.</p>
<p>3. Enter the OTP received on your mobile.</p>
<p>4. Create your account password.</p>
<p>5. Enter your real full name.</p>
<p>6. Tap Save or Register to complete the process.</p>
</section>

  ${screenshotHtml}
  
<section class="content-section">
  <h2 class="section-title">🛡️ App Privacy & Safety Information</h2>
  <div class="game-information">
    <div class="info-row">
      <span>🎮 Platform</span>
      <span>${family} Games</span>
    </div>
    <div class="info-row">
      <span>🏢 Developer</span>
      <span>Third-party Publisher</span>
    </div>
    <div class="info-row">
      <span>🔐 Data Collection</span>
      <span>Check Privacy Policy</span>
    </div>
    <div class="info-row">
      <span>🤝 Data Sharing</span>
      <span>Not Independently Verified</span>
    </div>
    <div class="info-row">
      <span>📱 App Permissions</span>
      <span>Review Before Installation</span>
    </div>
    <div class="info-row">
      <span>🗑️ Data Deletion</span>
      <span>Contact App Publisher</span>
    </div>
  </div>
  <p style="font-size:11px;color:#68756e;margin-top:10px;">
    Allyono Game Store 4U is an independent informational website.
    We do not develop or operate these applications. Privacy and
    data practices are managed by their respective app publishers.
  </p>
</section>

  <section class="content-section">
    <h2 class="section-title">Frequently Asked Questions</h2>
    <details class="faq-item"><summary>What is ${name}?</summary><p>${name} is listed as a ${family} game on ${SITE_NAME}. Check the app publisher and details before installing.</p></details>
    <details class="faq-item"><summary>Which platform does this game support?</summary><p>Listed platform: ${esc(supportPlatform)}. Confirm compatibility with your device before downloading.</p></details>
    <details class="faq-item"><summary>How can I check the bonus and withdrawal rules?</summary><p>Review the current offer, eligibility, payment and withdrawal terms inside the official app. Offers can change.</p></details>
    <details class="faq-item"><summary>Is the game safe and legal to use?</summary><p>We do not operate or verify third-party apps. Check the publisher, app permissions and the laws that apply in your state before using any app.</p></details>
  </section>

  ${relatedHtml}

  <section class="content-section notice-box">
    <h2>⚠ Important Notice</h2>
    <p><strong>English:</strong> ${SITE_NAME} is an informational listing website. We do not develop, own or operate the third-party apps listed here, and we do not handle deposits, withdrawals or player funds. App offers and payment methods are provided by the respective operators and may change. Download and use apps at your own risk. Never invest money you cannot afford to lose.</p>
    <p><strong>Hindi:</strong> यह वेबसाइट केवल गेम और ऐप की जानकारी देती है। हम यहाँ दिए गए किसी भी थर्ड-पार्टी ऐप को नहीं बनाते या चलाते हैं और न ही किसी खिलाड़ी का पैसा, जमा या निकासी संभालते हैं। बोनस, भुगतान और निकासी के नियम ऐप के अनुसार बदल सकते हैं। ऐप डाउनलोड करने से पहले उसकी शर्तें, सुरक्षा और अपने राज्य के लागू कानून जाँच लें। पैसे का जोखिम हो सकता है—समझदारी से निर्णय लें।</p>
    <p>Read our full <a href="/disclaimer.html" style="color:#087b45;font-weight:700;text-decoration:underline;">Disclaimer</a> before proceeding.</p>
    <p style="font-size:11px;margin-bottom:0;">Download figures are shown only when supplied in the game record; otherwise they are marked as not tracked.</p>
  </section>

  <section class="content-section" id="ratings-reviews">
    <h2 class="section-title">Ratings &amp; Reviews</h2>
    <div class="review-summary">
      <strong id="review-average">No ratings yet</strong>
      <span class="review-stars" id="review-stars">☆☆☆☆☆</span>
      <span id="review-count">0 reviews</span>
    </div>

    <form class="review-form" id="review-form">
      <input name="reviewer_name" maxlength="50" placeholder="Your name" required>
      <select name="rating" required aria-label="Choose a star rating">
        <option value="">Select rating</option>
        <option value="5">5 - Excellent</option>
        <option value="4">4 - Very good</option>
        <option value="3">3 - Good</option>
        <option value="2">2 - Fair</option>
        <option value="1">1 - Poor</option>
      </select>
      <textarea name="review_text" rows="4" maxlength="800" placeholder="Write your review" required></textarea>
      <button type="submit">Submit Review</button>
      <p id="review-message" aria-live="polite"></p>
    </form>

    <div id="review-list"><p>Loading reviews...</p></div>
  </section>

  <section class="content-section">
    <h2 class="section-title">Game Categories</h2>
    <div class="category-grid">
      <a class="category-card" href="/category/yono-games">Yono Games</a>
      <a class="category-card" href="/category/diwa-games">Diwa Games</a>
      <a class="category-card" href="/category/highest-reward-games">Highest Reward Games</a>
      <a class="category-card" href="/category/highest-bonus-games">Highest Bonus Games</a>
    </div>
  </section>

  <script>
  (() => {
    const gameId = ${Number(game.id)};
    const form = document.getElementById('review-form');
    const message = document.getElementById('review-message');
    const list = document.getElementById('review-list');
    const stars = value => '★'.repeat(Math.round(value)) + '☆'.repeat(5 - Math.round(value));

    async function loadReviews() {
      try {
        const response = await fetch('/api/reviews?game_id=' + gameId);
        const data = await response.json();

        if (!response.ok) throw new Error(data.error || 'Could not load reviews');

        document.getElementById('review-average').textContent =
          data.count ? data.average.toFixed(1) + ' / 5' : 'No ratings yet';

        document.getElementById('review-stars').textContent =
          data.count ? stars(data.average) : '☆☆☆☆☆';

        document.getElementById('review-count').textContent =
          data.count + (data.count === 1 ? ' review' : ' reviews');

        list.replaceChildren();

        if (!data.reviews.length) {
          list.textContent = 'Be the first to review this game.';
          return;
        }

        data.reviews.forEach(review => {
          const item = document.createElement('div');
          item.className = 'review-item';

          const heading = document.createElement('strong');
          heading.textContent = review.reviewer_name + ' · ' + stars(review.rating);

          const body = document.createElement('p');
          body.textContent = review.review_text;

          const date = document.createElement('small');
          date.textContent = new Date(review.created_at * 1000).toLocaleDateString();

          item.append(heading, body, date);
          list.append(item);
        });
      } catch (error) {
        list.textContent = error.message;
      }
    }

    form.addEventListener('submit', async event => {
      event.preventDefault();
      message.textContent = 'Submitting...';

      const values = Object.fromEntries(new FormData(form).entries());
      values.game_id = gameId;

      try {
        const response = await fetch('/api/reviews', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(values)
        });

        const data = await response.json();

        if (!response.ok) throw new Error(data.error || 'Could not submit review');

        form.reset();
        message.textContent = 'Thank you! Your review has been submitted.';
        await loadReviews();
      } catch (error) {
        message.textContent = error.message;
      }
    });

    loadReviews();
  })();
  </script>

  <div class="telegram-box">
    <h3>Join Our Telegram Channel</h3>
    <p>Get game information and updates.</p>
    <a class="telegram-button"
       href="${TELEGRAM_URL}"
       target="_blank"
       rel="noopener noreferrer">
       Join Telegram
    </a>
  </div>

  <section class="content-section">
    <p style="font-size:13px;color:#68756e;">
      डाउनलोड करने से पहले गेम के नियम और शर्तें जरूर पढ़ें।
      किसी भी गेम में पैसे लगाने से पहले जोखिम समझें।
    </p>
  </section>
<section class="content-section">
  <h2 class="section-title">Why Choose AllyonoGameStore4U?</h2>

  <p>
    Welcome to AllyonoGameStore4U, your destination to explore
    All Yono Games, All Diwa Games and New Game Apps in one place.
    Find information about new and old Yono and Diwa games with
    available APK download options.
  </p>

  <p>
    Looking for New Yono Game Download or New Diwa Game Download?
    Explore our latest game listings to find individual game
    information, available versions, APK size, screenshots,
    features and Android compatibility details.
  </p>

  <p>
    Our website brings different Yono Games and Diwa Games together
    in organised categories. Visitors can browse the All Yono Games
    List, All Diwa Games List and discover newly added games without
    searching through multiple websites.
  </p>

  <p>
    Each individual game page provides useful information about
    the listed application along with its available download link.
    Where an official publisher download link is available, it is
    provided for visitors to check the relevant app source.
  </p>

  <p>
    Whether you are searching for Yono Game APK, Diwa Game APK,
    Latest Yono Games, Latest Diwa Games or a specific game name,
    AllyonoGameStore4U helps you find relevant game information
    and available download details in one place.
  </p>

  <p>
    We are an independent informational website and do not develop
    or operate the third-party applications listed here. Always
    check the publisher, app permissions and applicable terms
    before downloading or installing an application.
  </p>
</section>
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
          sign_up_bonus, min_withdrawal, downloads, created_at
          FROM games ORDER BY id DESC`
        ).all();

        return json(results);
      } catch {
        return json({ error: 'Unable to load games.' }, 500);
      }
    }
// TRACK GAME DOWNLOADS
const downloadRouteMatch = path.match(/^\/download\/(\d+)\/?$/);

if (downloadRouteMatch && request.method === 'GET') {
  const gameId = Number(downloadRouteMatch[1]);

  if (!Number.isSafeInteger(gameId) || gameId < 1) {
    return new Response('Invalid game', { status: 400 });
  }

  try {
    const game = await env.DB.prepare(
      'SELECT download_url FROM games WHERE id = ?'
    ).bind(gameId).first();

    if (!game || !validWebUrl(game.download_url)) {
      return new Response('Download link is unavailable', { status: 404 });
    }

    await env.DB.prepare(
      'UPDATE games SET downloads = COALESCE(downloads, 0) + 1 WHERE id = ?'
    ).bind(gameId).run();

    return Response.redirect(game.download_url, 302);
  } catch {
    return new Response('Unable to process download', { status: 500 });
  }
}
    // PUBLIC GAME REVIEWS
    if (path === '/api/reviews' && request.method === 'GET') {
      const gameId = Number(url.searchParams.get('game_id'));

      if (!Number.isSafeInteger(gameId) || gameId < 1) {
        return json({ error: 'Invalid game ID' }, 400);
      }

      try {
        const { results = [] } = await env.DB.prepare(
          `SELECT reviewer_name, rating, review_text, created_at
           FROM game_reviews
           WHERE game_id = ?
           ORDER BY created_at DESC
           LIMIT 100`
        ).bind(gameId).all();

        const count = results.length;
        const average = count
          ? results.reduce((sum, item) => sum + Number(item.rating), 0) / count
          : 0;

        return json({ count, average, reviews: results });
      } catch {
        return json({ error: 'Unable to load reviews.' }, 500);
      }
    }

    if (path === '/api/reviews' && request.method === 'POST') {
      if (!sameOrigin(request, url)) {
        return json({ error: 'Invalid origin' }, 403);
      }

      let body;

      try {
        body = await request.json();
      } catch {
        return json({ error: 'Invalid request' }, 400);
      }

      const gameId = Number(body.game_id);
      const reviewerName = String(body.reviewer_name || '').trim();
      const reviewText = String(body.review_text || '').trim();
      const rating = Number(body.rating);

      if (
        !Number.isSafeInteger(gameId) ||
        gameId < 1 ||
        reviewerName.length < 2 ||
        reviewerName.length > 50 ||
        reviewText.length < 5 ||
        reviewText.length > 800 ||
        !Number.isInteger(rating) ||
        rating < 1 ||
        rating > 5
      ) {
        return json({
          error: 'Enter a name, choose 1–5 stars, and write a review of 5–800 characters.'
        }, 400);
      }

      try {
        const game = await env.DB.prepare(
          'SELECT id FROM games WHERE id = ?'
        ).bind(gameId).first();

        if (!game) {
          return json({ error: 'Game not found.' }, 404);
        }

        const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
        const agent = request.headers.get('User-Agent') || '';

        const bytes = await crypto.subtle.digest(
          'SHA-256',
          new TextEncoder().encode(ip + '|' + agent)
        );

        const reviewerKey = Array.from(new Uint8Array(bytes))
          .map(byte => byte.toString(16).padStart(2, '0'))
          .join('');

        await env.DB.prepare(
          `INSERT INTO game_reviews
          (game_id, reviewer_name, rating, review_text, reviewer_key)
          VALUES (?, ?, ?, ?, ?)`
        ).bind(
          gameId,
          reviewerName,
          rating,
          reviewText,
          reviewerKey
        ).run();

        return json({ ok: true }, 201);

      } catch (error) {
        if (
          String(error && error.message || '')
            .toLowerCase()
            .includes('unique')
        ) {
          return json({
            error: 'A review from this device/network has already been submitted for this game.'
          }, 409);
        }

        return json({ error: 'Could not save your review.' }, 500);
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
            min_withdrawal, apk_size, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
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
            (game.apk_size || '').trim(),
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
            sign_up_bonus=?, min_withdrawal=?, apk_size=?, updated_at=?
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
(game.apk_size || '').trim(),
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
          '/privacy.html',
          '/category/yono-games',
          '/category/diwa-games',
          '/category/highest-reward-games',
          '/category/highest-bonus-games'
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

    
    // GAME CATEGORY PAGES
    const categoryMatch = path.match(
      /^\/category\/(yono-games|diwa-games|highest-reward-games|highest-bonus-games)\/?$/
    );

    if (categoryMatch && request.method === 'GET') {
      try {
        const { results = [] } = await env.DB.prepare(
          `SELECT id, name, family, category, image, sign_up_bonus, description
           FROM games ORDER BY id DESC`
        ).all();

        const slug = categoryMatch[1];

        const amount = value => {
          const nums = String(value || '').match(/\d+(?:\.\d+)?/g) || [];
          return nums.length ? Math.max(...nums.map(Number)) : 0;
        };

        let heading = '';
        let games = results;

        if (slug === 'yono-games') {
          heading = 'Yono Games';
          games = results.filter(g =>
            String(g.family).toLowerCase() === 'yono'
          );
        }

        if (slug === 'diwa-games') {
          heading = 'Diwa Games';
          games = results.filter(g =>
            String(g.family).toLowerCase() === 'diwa'
          );
        }

        if (slug === 'highest-bonus-games') {
          heading = 'Highest Bonus Games';
          games = results
            .filter(g => amount(g.sign_up_bonus) > 0)
            .sort((a, b) => amount(b.sign_up_bonus) - amount(a.sign_up_bonus));
        }

        if (slug === 'highest-reward-games') {
          heading = 'Highest Reward Games';
          games = results.filter(g =>
            /reward/i.test(String(g.description || ''))
          );
        }

        const cards = games.map(g => `
          <a class="more-game-card" href="${gamePath(g)}">
            ${safeLink(g.image)
              ? `<img src="${esc(safeLink(g.image))}" alt="${esc(g.name)}" loading="lazy">`
              : '🎮'}
            <strong>${esc(g.name)}</strong>
            <span>${esc(g.sign_up_bonus || '')}</span>
          </a>
        `).join('');

        const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${heading} | ${SITE_NAME}</title>
  <meta name="description" content="Browse ${heading} with game details and download information.">
  <link rel="canonical" href="${url.origin}${path}">
  ${pageStyle()}
</head>
<body>
<header class="site-header">
  <div class="topbar">
    <a href="/" class="brand">
      <img src="/allyono-logo.svg" alt="Allyono Game Store 4U Logo">
      <span>Allyono <b>GAME STORE 4U</b></span>
    </a>
    <nav class="main-nav">
      <a href="/">Home</a>
      <a href="/all-yono-games.html">All Games</a>
      <a href="${TELEGRAM_URL}" target="_blank">Telegram ↗</a>
    </nav>
  </div>
</header>

  <main class="container">
    <section class="content-section">
      <h1 class="section-title">${heading}</h1>
      <div class="more-games-grid">
        ${cards || '<p>No games are currently listed in this category.</p>'}
      </div>
    </section>

    <div class="telegram-box">
      <a class="telegram-button" href="${TELEGRAM_URL}">Join Telegram</a>
    </div>
  </main>

  ${footer(url.origin)}
</body>
</html>`;

        return new Response(html, {
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'public, max-age=300'
          }
        });

      } catch {
        return new Response('Unable to load category', { status: 500 });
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
// HOMEPAGE DYNAMIC SEO KEYWORD SECTION
if (path === '/' && request.method === 'GET') {
  const assetResponse = await env.ASSETS.fetch(request);
  if (!assetResponse.ok) return assetResponse;

  try {
    const { results = [] } = await env.DB.prepare(
      'SELECT id, name, family FROM games ORDER BY id DESC'
    ).all();

    
const seoSection = `
<section style="max-width:1100px;margin:25px auto;padding:20px;background:#f5fff5;border:1px solid #d8ecd8;border-radius:12px;">
<h2>Yono & Diwa Games – Related Search Keywords</h2>

<h3>Yono Game Keywords</h3>
<p>
All Yono Games · All Yono Game · Yono All Game ·
Yono Games APK · Yono All APK · Yono New Game ·
New Yono Games · All Yono Games List APK · Yono Game Google
</p>

<h3>Diwa Game Keywords</h3>
<p>
All Diwa Games · Diwa All · Diwa Games ·
New Diwa Game · Diwa Joy
</p>

<a href="/category/yono-games">Explore All Yono Games</a> |
<a href="/category/diwa-games">Explore All Diwa Games</a>
</section>
`;


    const html = await assetResponse.text();

const updatedHtml = html.replace(
  /<footer\b/i,
  `${seoSection}<footer`
);

    return new Response(updatedHtml, {
      headers: assetResponse.headers
    });

  } catch {
    return assetResponse;
  }
}
    // OTHER WEBSITE FILES
    return env.ASSETS.fetch(request);
  }
};
    
