ZOUL TECH HUB WEBSITE - GITHUB UPLOAD

FILES
- index.html: complete frontend website.
- assets/zoul-logo.png: put your ZOUL TECH HUB logo image here (PNG recommended).

BEFORE PUBLISHING
1. Open index.html in VS Code.
2. Find: const WA_NUMBER = "94787256886";
   Replace with your WhatsApp number in international format, digits only.
3. The frontend calls same-origin API routes: /api/products, /api/orders,
   /api/admin/verify and the admin order/product routes. Deploy it behind your
   existing Cloudflare Worker with the ASSETS binding and /api routes.
4. Add your logo at assets/zoul-logo.png. The page has a text fallback if absent.

GITHUB
1. Create/open your repository.
2. Upload index.html, README.txt and the assets folder.
3. Commit the files.

NOTE
This package contains the frontend only. Keep your existing Cloudflare Worker
backend and D1 database configuration. GitHub Pages alone will not run the
Cloudflare Worker API; use your Cloudflare deployment for the live shop.
