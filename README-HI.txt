ALLYONOGAMESTORE ADMIN PANEL (LINK-BASED)

Is package mein:
- Public game listing website
- /admin.html par password-protected admin panel
- Add / Edit / Delete game
- External HTTPS download link
- Optional game image URL
- D1 database storage (visitors ko updated game listing dikhegi)
- Aapki Green & White theme aur legal pages

IMPORTANT:
Yeh existing static upload ko replace karne ke liye Cloudflare Worker project hai.
Isme ZIP ko dobara static upload na karein. Worker ko Wrangler se deploy karna hoga.

Setup:
1) Cloudflare Dashboard > Workers & Pages > D1 SQL Database > Create database.
   Database name: allyonogamestore-db
2) D1 database ke Console/Query area mein schema.sql ka SQL run karein.
3) D1 database ka ID copy karke wrangler.toml mein REPLACE_WITH_YOUR_D1_DATABASE_ID ki jagah paste karein.
4) Computer par Node.js install karke terminal mein:
   npm install -g wrangler
   wrangler login
   is project folder mein jaakar:
   wrangler secret put ADMIN_PASSWORD
   (apna strong password terminal prompt par type karein; chat mein share na karein)
   wrangler secret put AUTH_SECRET
   (ek lambi random secret string set karein; ise bhi private rakhein)
   wrangler deploy
5) Deploy ke baad https://YOUR-WORKER-DOMAIN/admin.html open karein.
6) Login karke game details aur official/authorized HTTPS download URL add karein.

Phone-only note:
Cloudflare Dashboard se D1 database banaya ja sakta hai, lekin is complete Worker project ka first deployment Wrangler/terminal se sabse aasaan hota hai. Agar aap sirf phone use kar rahe hain, pehle batayein; hum GitHub-based deployment steps karenge.

Security:
- Password hardcoded nahi hai; Cloudflare Worker Secret mein rakhein.
- Admin token 8 ghante baad expire hota hai.
- Admin page ko robots se index na karne ke liye noindex diya gaya hai.
- Sirf games ke authorized/official download links add karein.
- Kisi copyrighted APK ko permission ke bina host ya redistribute na karein.

SEO:
Google ranking guaranteed nahi hoti. Har game ke liye unique detail page add karna next improvement hoga. Abhi game cards homepage par show hote hain.
