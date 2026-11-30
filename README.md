# Ninimum web shop

The customer shop at **https://ninimum.uz**. It's the web version of the Ninimum customer app, using the same backend, accounts, cart and orders.

Stack: React 19, TypeScript, Vite 8, react-router 7, and Leaflet for the address map. Same stack as the web admin, but without MUI.

## Run and build
```
export PATH=~/.nvm/versions/node/v22.23.2/bin:$PATH   # system Node 20.9 can't run Vite 8
npm install
npm run dev        # http://localhost:5180, API calls go to https://ninimum.uz (proxy in vite.config.ts)
npm run typecheck
npm run build      # dist/
```
`.env.local` (not in git) holds `VITE_YANDEX_KEY`, the same Yandex geocoder key the app uses (from `NinimumNative/local.properties`).

## Rules shared with the app
- Sign-in: phone + password. A new browser needs an SMS code once, then the server's device key goes into `localStorage`.
- The sign-in token lasts 365 days. It stays until the customer presses "Chiqish", or the server rejects it (blocked, deleted).
- Signing in on the web doesn't sign the customer out of the phone app (customer sessions aren't exclusive).
- Guests can browse, search and open products. The cart, favourites, checkout and orders need sign-in.
- Cart ticks start empty and are kept for the browser tab (`sessionStorage`). Quantities change only on this page until checkout, like the app.
- Checkout steps match the app:
  1. Server quote
  2. Price check
  3. Stock check
  4. Shahrisabz area check
  5. `order/createOrder`
  6. Payme with `return_to: "web"`, so Payme sends the customer back to `/payment/order/<id>`
- Texts come from `src/i18n/app.json` (exported from the Android app's strings, uz/ru/en) plus web-only texts in `src/i18n/index.tsx`.

## Server
nginx serves `dist/` from `/srv/ninimum/shop`. These paths still go to the backend:
- `/ninimum/...`
- `/uploads/`
- Swagger
- `/actuator`

`/admin/`, `/privacy`, `/delete-account` and `/site/` are unchanged. See `NinimumWorkspace/tools/shop-20261130/run.sh`.
