# Glow & Bloom — Backend API

## Endpoints

### Auth
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/login` | ❌ | Admin login (email + password) |
| GET  | `/api/auth/me` | ✅ Admin | Current admin profile |

### Products
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET  | `/api/products` | ❌ | List published products (query: `category`, `search`, `sort`, `featured`, `limit`) |
| GET  | `/api/products/:id` | ❌ | Single product detail |
| GET  | `/api/products/admin` | ✅ Admin | List all products, including drafts |
| GET  | `/api/products/admin/:id` | ✅ Admin | Single product detail, including drafts |
| POST | `/api/products` | ✅ Admin | Create product |
| PUT  | `/api/products/:id` | ✅ Admin | Update product |
| DELETE | `/api/products/:id` | ✅ Admin | Delete product |
| POST | `/api/products/:id/images` | ✅ Admin | Upload image (multipart `image`) |
| DELETE | `/api/products/images/:imageId` | ✅ Admin | Delete image |

### Categories
| Method | Path | Auth |
|--------|------|------|
| GET | `/api/categories` | ❌ |
| POST | `/api/categories` | ✅ Admin |
| PUT | `/api/categories/:id` | ✅ Admin |
| DELETE | `/api/categories/:id` | ✅ Admin |

### Orders
| Method | Path | Auth |
|--------|------|------|
| POST | `/api/orders` | ❌ |
| POST | `/api/orders/track` | ❌ |
| GET | `/api/orders` | ✅ Admin |
| GET | `/api/orders/stats/overview` | ✅ Admin |
| GET | `/api/orders/:id` | ✅ Admin |
| PUT | `/api/orders/:id/status` | ✅ Admin |

### Payments
| Method | Path | Auth |
|--------|------|------|
| POST | `/api/payments/:orderId/upload` | ❌ (multipart `receipt`) |
| GET | `/api/payments/:proofId/signed-url` | ✅ Admin |

### Settings
| Method | Path | Auth |
|--------|------|------|
| GET | `/api/settings` | ❌ |
| PUT | `/api/settings` | ✅ Admin |

### Newsletter
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/newsletter` | ❌ | Save a subscriber email (duplicate submissions are safe) |

---

## Deploy the complete project

Deploy the repository root containing `frontend/`, `admin/`, `backend/`, and `database/` as a Node.js web service. Set the build command to `npm --prefix backend install --omit=dev` and the start command to `node backend/server.js`. The backend serves the storefront at `/` and the admin panel at `/admin/`, so the API is same-origin by default. Keep the project root as the service root; deploying only the `backend/` directory omits the static pages.

Add these variables under the service's **Variables**:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `SUPABASE_ANON_KEY`
   - `FRONTEND_URL` and `ADMIN_URL` only if you host either page on a separate origin.

After deployment, check `https://<your-domain>/api/health`; it should return `{"ok":true}`. The storefront should load at `https://<your-domain>/` and the admin panel at `https://<your-domain>/admin/`.

The Supabase project must already have the database tables and policies used by this API. Create a public `product-images` Storage bucket and a private `payment-proofs` bucket. Keep `SUPABASE_SERVICE_ROLE_KEY` secret; never put it in frontend code. If using separate frontend origins, set `FRONTEND_URL` and `ADMIN_URL` exactly, without trailing slashes.

---

## Local Dev

```bash
cd backend
npm install
npm run dev
```

For local development, define the Supabase variables in `backend/.env`. The frontend and admin are served from the same origin when running the backend.# glow
