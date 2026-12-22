function pageStyle() {
  return `
  <style>
    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      font-family: Arial, sans-serif;
      background: #f5f8f6;
      color: #26352b;
      line-height: 1.6;
    }

    a {
      color: inherit;
    }

    .header {
      background: #fff;
      border-bottom: 1px solid #e4ebe6;
      padding: 12px 18px;
      position: sticky;
      top: 0;
      z-index: 10;
    }

    .header-inner {
      max-width: 1050px;
      margin: auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 15px;
    }

    .brand {
      color: #13763b;
      font-size: 19px;
      font-weight: 800;
      text-decoration: none;
    }

    .nav a {
      margin-left: 15px;
      color: #31543d;
      font-size: 14px;
      font-weight: 600;
      text-decoration: none;
    }

    .container {
      max-width: 850px;
      margin: 25px auto;
      padding: 15px;
    }

    .game-card {
      background: #fff;
      padding: 25px;
      border: 1px solid #e4ebe6;
      border-radius: 18px;
      box-shadow: 0 4px 18px rgba(0,0,0,.04);
    }

    .app-header {
      display: flex;
      align-items: center;
      gap: 20px;
      padding-bottom: 22px;
      border-bottom: 1px solid #edf0ed;
    }

    .app-logo {
      width: 115px;
      height: 115px;
      flex-shrink: 0;
      object-fit: contain;
      border-radius: 20px;
      background: #f5f8f5;
      border: 1px solid #edf0ed;
      padding: 5px;
    }

    .app-title {
      min-width: 0;
    }

    h1 {
      color: #173d27;
      font-size: 27px;
      line-height: 1.3;
      margin: 0 0 8px;
    }

    .app-category {
      color: #64746a;
      font-size: 14px;
      margin: 0;
    }

    .app-badge {
      display: inline-block;
      background: #e8f6ec;
      color: #13763b;
      padding: 5px 11px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: bold;
      margin-top: 10px;
    }

    .app-stats {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
      padding: 22px 0;
      border-bottom: 1px solid #edf0ed;
    }

    .stat {
      text-align: center;
      padding: 12px 5px;
      background: #f7faf8;
      border-radius: 12px;
      border: 1px solid #edf1ed;
    }

    .stat strong {
      display: block;
      color: #245b37;
      font-size: 14px;
      margin-bottom: 4px;
    }

    .stat span {
      color: #748078;
      font-size: 12px;
    }

    .bonus {
      background: #fff8e9;
      border-color: #f4e5bb;
    }

    .withdrawal {
      background: #edf6ff;
      border-color: #d6e9fb;
    }

    .download {
      display: block;
      width: 100%;
      text-align: center;
      background: #16803d;
      color: white;
      padding: 16px;
      border-radius: 12px;
      text-decoration: none;
      font-size: 17px;
      font-weight: bold;
      margin: 22px 0;
      box-shadow: 0 4px 12px rgba(22,128,61,.18);
    }

    .download:hover {
      background: #11632e;
    }

    .download-note {
      text-align: center;
      color: #78847c;
      font-size: 12px;
      margin-top: -12px;
    }

    .section {
      margin-top: 28px;
    }

    .section h2 {
      color: #173d27;
      font-size: 20px;
      margin-bottom: 12px;
      padding-left: 12px;
      border-left: 4px solid #20a052;
    }

    .description {
      color: #526057;
      font-size: 15px;
      line-height: 1.8;
      white-space: normal;
      overflow-wrap: anywhere;
    }

    .notice {
      background: #fff9e9;
      border: 1px solid #f1e4bd;
      border-radius: 12px;
      padding: 14px;
      margin-top: 22px;
      color: #68572e;
      font-size: 13px;
    }

    .related-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 12px;
    }

    .related-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px;
      background: #f8faf8;
      border: 1px solid #e8eee9;
      border-radius: 12px;
      text-decoration: none;
      min-width: 0;
    }

    .related-item img {
      width: 52px;
      height: 52px;
      object-fit: contain;
      border-radius: 10px;
      background: #fff;
      flex-shrink: 0;
    }

    .related-item strong {
      font-size: 14px;
      color: #294c35;
      overflow-wrap: anywhere;
    }

    .telegram {
      text-align: center;
      background: #eef8f1;
      border: 1px solid #d5eadb;
      border-radius: 15px;
      padding: 22px 15px;
      margin-top: 30px;
    }

    .telegram h3 {
      color: #175c32;
      margin: 0 0 5px;
    }

    .telegram p {
      color: #66766b;
      font-size: 14px;
    }

    .telegram a {
      display: inline-block;
      background: #168de2;
      color: white;
      text-decoration: none;
      padding: 12px 26px;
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

    .footer h3 {
      color: #fff;
    }

    .footer p {
      color: #d9e9de;
    }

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
      .header-inner {
        align-items: flex-start;
        flex-direction: column;
      }

      .nav a {
        margin: 0 12px 0 0;
      }

      .container {
        padding: 10px;
        margin: 15px auto;
      }

      .game-card {
        padding: 17px;
      }

      .app-logo {
        width: 90px;
        height: 90px;
      }

      h1 {
        font-size: 21px;
      }

      .app-stats {
        grid-template-columns: repeat(2, 1fr);
      }

      .footer-grid {
        grid-template-columns: 1fr 1fr;
      }
    }

    @media(max-width:380px) {
      .app-header {
        gap: 12px;
      }

      .app-logo {
        width: 75px;
        height: 75px;
      }

      .related-grid {
        grid-template-columns: 1fr;
      }
    }
  </style>`;
}
function gameHtml(game, url, allGames = []) {
  const name = esc(game.name);
  const family = esc(game.family || 'Game');
  const category = esc(game.category || 'Online Game');
  const image = safeLink(game.image);
  const download = safeLink(game.download_url);
  const canonical = url.origin + gamePath(game);

  const savedDescription = shortText(game.description, 260);

  const englishDescription = savedDescription ||
    `${game.name} is listed in the ${game.family || 'Game'} games collection on ${SITE_NAME}. Find game information, category details and the available download link on this page.`;

  const title = `${game.name} Download | ${game.family || 'Game'} Game | ${SITE_NAME}`;

  const metaDescription =
    `Explore ${game.name} ${game.family || 'Game'} download, ${game.category || 'Online Game'} details and game information at ${SITE_NAME}.`
      .slice(0, 158);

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
              ? `<img src="${esc(safeLink(item.image))}"
                   alt="${esc(item.name)}"
                   loading="lazy">`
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

  <link rel="canonical" href="${esc(canonical)}">

  <meta name="robots" content="index,follow">

  <script type="application/ld+json">
    ${JSON.stringify(schema)}
  </script>

  ${pageStyle()}
</head>

<body>

<header class="header">
  <div class="header-inner">

    <a href="/" class="brand">
      🎮 ${SITE_NAME}
    </a>

    <nav class="nav">
      <a href="/">Home</a>
      <a href="/all-yono-games.html">All Games</a>
      <a href="${TELEGRAM_URL}"
         target="_blank"
         rel="noopener noreferrer">Telegram</a>
    </nav>

  </div>
</header>

<main class="container">

  <article class="game-card">

    <div class="app-header">

      ${image
        ? `<img class="app-logo"
             src="${esc(image)}"
             alt="${name} game logo"
             loading="eager">`
        : `<div class="app-logo"
             style="display:flex;align-items:center;justify-content:center;font-size:45px">
             🎮
           </div>`}

      <div class="app-title">

        <h1>${name}</h1>

        <p class="app-category">
          ${family} Games · ${category}
        </p>

        <span class="app-badge">
          Game Details
        </span>

      </div>

    </div>

    <div class="app-stats">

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

    ${download
      ? `
        <a class="download"
           href="${esc(download)}"
           target="_blank"
           rel="nofollow noopener noreferrer">
           ⬇ Download ${name}
        </a>

        <p class="download-note">
          Check the app details and terms before downloading.
        </p>
      `
      : `
        <p class="notice">
          Download link is currently not available.
        </p>
      `}

    <section class="section">

      <h2>About This Game</h2>

      <p class="description">
        ${esc(englishDescription)}
      </p>

    </section>

    <section class="section">

      <h2>Game Information</h2>

      <p class="description">
        Game Name: ${name}<br>
        Game Type: ${family}<br>
        Category: ${category}<br>
        Version: ${esc(game.version || 'Information not provided')}
      </p>

    </section>

    <div class="notice">
      डाउनलोड करने से पहले गेम की शर्तें और नियम जरूर पढ़ें।
      किसी भी गेम में पैसे लगाने से पहले जोखिम समझें।
    </div>

    ${relatedHtml}

    <div class="telegram">

      <h3>Join Our Telegram Channel</h3>

      <p>
        Get game information and updates.
      </p>

      <a href="${TELEGRAM_URL}"
         target="_blank"
         rel="noopener noreferrer">
         Join Telegram
      </a>

    </div>

  </article>

</main>

${footer(url.origin)}

</body>
</html>`;
}
