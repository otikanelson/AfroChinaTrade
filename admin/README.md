# AfroChinaTrade admin

The web admin for the AfroChinaTrade store. Store owners use it to run everything the admin screens in the mobile app do: orders, products, catalogue, customers, messages, refunds and support, money, and promotions.

It replaces the old `admin/` folder in the monorepo. It uses the same backend and the same API, so the backend needs no changes.

## What's in it

| Section | What you can do |
|---|---|
| **Floor** (home) | See where every order is (Placed, Processing, Shipped, Delivered), which orders are stuck, what needs a decision, and money for the last 7 days |
| **Orders** | Filter by stage, search by order number or customer, move an order to the next stage, add tracking numbers, cancel |
| **Products** | Add, edit and delete products with photo upload, discounts with end dates, tags and specifications. Hide or show products, see what's low on stock |
| **Catalogue** | Categories and subcategories, rule-based collections, tags, suppliers (with verification) |
| **Customers** | Look someone up, see their orders and spend, suspend until a date, block, restore access, see account history |
| **Messages** | Two-pane inbox with unread and quote-request filters. Replies reach the customer's app. Checks for new messages every 20 s |
| **Care** | Refunds (approve, reject, mark as paid back), support tickets (reply, set status, lift suspension on appeals), reports, reviews (reply, flag, delete) |
| **Money** | Revenue against refunds over 7 days, 30 days, 90 days or 12 months, best sellers, order value by stage, refund totals, low stock |
| **Promotions** | Banner ads with placement (home, buy now, product pages, app-open splash), and announcements pushed to every customer |
| **Settings** | Your name and password, which server the site is connected to, sign out |

Press **Ctrl K** (Cmd K on Mac) anywhere to jump to a section, an order number, a product or a customer.

## Run it

Needs Node 18 or newer.

```bash
npm install
npm run dev        # http://localhost:5173
```

By default it talks to:

- `http://localhost:3001/api` in development (the backend running locally)
- `https://afro-china-trade.vercel.app/api` in a production build

To use another server, copy `.env.example` to `.env` and set `VITE_API_URL`.

### Sample data

The sign-in screen has **Explore with sample data**. It runs the whole site on realistic made-up data with no backend at all, which is useful for demos or for showing the client. A banner makes it clear the data isn't real, and changes reset when you reload.

## Deploy

It's a static site. `npm run build` puts it in `dist/`.

- **Vercel:** import the folder. `vercel.json` already sends every route to `index.html`.
- **Netlify or anything else:** serve `dist/` with all paths falling back to `index.html`.

To put it back into the monorepo, replace the contents of `admin/` with this folder.

## Colours

Every colour is in `src/theme.css`, set to match the mobile app (`mobile/theme/colors.ts`): deep red `#C41E3A`, deep green `#2D5F3F` and gold `#D4AF37`. To change the look, edit that one file. The comments say what each colour is used for. The only other place a colour appears is the logo, `public/mark.svg`.

## Backend notes

These things live in the backend, not here. Each is a small change if you ever want it.

1. **CORS.** The backend only accepts browsers from the origins in its `ALLOWED_ORIGINS` env var, and the default list doesn't include `http://localhost:5173`. Add the admin's address (local and deployed) to `ALLOWED_ORIGINS` on the server, or sign-in will fail with a network error.
2. **Paused ads disappear.** `GET /api/ads` only returns live ads, so once you pause an ad it drops out of this list. This site already asks for `?includeInactive=true`. To make paused ads stay visible, in `backend/src/controllers/adController.ts` (`getAds`), change
   `const filter: any = { isActive: true };` to
   `const filter: any = req.query.includeInactive === 'true' ? {} : { isActive: true };`
3. **Search.** The backend has no search on the admin product and customer lists, so this site loads up to 100 rows and filters them in the browser. Fine for the current store size. Order search uses the backend's `/search/orders`.
4. **Payments.** Orders are never marked paid automatically, because there's no payment gateway yet. The Money page says this, so totals aren't mistaken for money received.

## Structure

```
src/
  lib/       api client (token refresh, response shapes), auth, formatting, sample data
  ui/        shell and navigation, Jump to, drawer, dialogs, stamps, charts
  pages/     one file per section
  theme.css  every colour (matches the app)
  styles.css layout, type and components
```
