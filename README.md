# NOVA — Thoughtful Everyday Goods

NOVA is a small online catalogue for useful products across tech, fashion, home, accessories, bags, and lifestyle. Phase 2 keeps the Phase 1 visual identity and connects its landing, listing, details, cart, reviews, and product management pages to a Node.js, Express, and MongoDB backend.

## Team

| Full name | Student ID | Main contribution | Department |

| Omar AlaaEldin Ahmed | 2403244510 | Cart flow and demo checkout behavior in the frontend. | AI |
| Ahmed Youssef Ahmed | 2402241785 | Landing-page layout and light/dark theme toggle. | BA | 
| Abdullah Mohamed Zohny | 23011339 | Express API routes and request validation. | AI |
| Ahmed Hesham Ali | 2403242837 | MongoDB models, seed data, and persistent product/review records. | AI |

Department:   Special  


## Things that we used 

- Frontend: HTML, CSS, browser JavaScript, Fetch API
- Backend: Node.js, Express 4, Mongoose, MongoDB
- Environment configuration: dotenv

## Requirements

- Node.js LTS (npm is included)
- MongoDB Community Server running locally

## Run locally

1. Install Node.js and MongoDB. Start the MongoDB service.
2. Open a terminal in `backend/`.
3. Copy `.env.example` to `.env` . The default local connection is `mongodb://127.0.0.1:27017/nova`.
4. Write this in the terminal

   ```powershell
   Copy-Item .env.example .env  # first run only
   npm.cmd install
   npm.cmd run seed
   npm.cmd run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000). The Express server serves both the API and the `frontend/` pages.

`npm.cmd run seed` resets the product catalogue and clears submitted reviews, then inserts the 10 products in `data.js`. Run it for the initial setup; avoid rerunning it if you want to keep catalogue edits or customer reviews.


## API routes

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Check server and MongoDB connection status |
| GET | `/api/items?category=Home&q=lamp&featured=true` | List products; filter by category, search term, and featured status |
| GET | `/api/items/:id` | Read one product |
| POST | `/api/items` | Add a product |
| PUT | `/api/items/:id` | Update a product |
| DELETE | `/api/items/:id` | Delete a product and its reviews |
| GET | `/api/reviews?productId=:id` | List reviews, optionally for one product |
| POST | `/api/reviews` | Create a product review |

Product records include name, category, price, image, description, intended use, material, badge, and featured status. Reviews include the related product, reviewer name, optional email, rating, comment, and timestamps. Both models validate required data. Invalid IDs or missing/invalid data return `400`; valid IDs without a matching record return `404`.

## Pages

- `frontend/index.html`: Phase 1 landing page with API-loaded featured products and community reviews; light and dark themes remain available.
- `frontend/products.html`: searchable, filterable product catalogue loaded from MongoDB.
- `frontend/product-details.html`: API-loaded product details, quantity controls, and a persistent review form.
- `frontend/cart.html`: shopping cart using current MongoDB product prices and browser-stored cart quantities.
- `frontend/manage.html`: add, edit, and delete product records.
- `frontend/login.html`: project-scope notice explaining that registration, sign-in, and password recovery are not included; it collects no credentials.

The management page and review form are classroom demo features without authentication. Do not expose this demo server publicly as a production store.

## Contact and social details

The landing page uses the phone number provided by the project owner: `01018048319`. The email `hello@nova.example` uses the reserved `.example` domain and is a placeholder. Suggested social names are `@nova.everyday` (Instagram), `NOVA Everyday Goods` (Facebook), and `@nova.goods` (TikTok). These are proposed display names only; the accounts have not been created or verified. Add working profile links after the team creates and confirms the accounts.


## GitHub submission checklist

- Upload the whole project folder, including `backend/` and `frontend/`, to a public GitHub repository.
- Confirm `.env`, `node_modules/`, and database credentials are not committed.
- Open the repository in a private browser window to confirm it is publicly accessible.
- Add light and dark landing-page screenshots above.
- Confirm the department and ensure every member is ready to explain their assigned code area.
- Submit the repository through the course form before its stated deadline.
