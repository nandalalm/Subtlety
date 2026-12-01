# 🧢 Subtlety – Anime Merchandise E-commerce Platform

Subtlety is a full-stack anime merchandise **e-commerce platform** with a polished, mobile-first storefront and a complete admin panel. It's built with **Node.js, Express, MongoDB** and server-rendered **EJS**, and lets shoppers browse, filter and buy anime-themed products while admins manage inventory, users, offers and orders.

**Live:** [subtlety.sytes.net](https://subtlety.sytes.net) · Use **Try the demo account** on the login page to look around without signing up.

---

## 🛍️ Key Features

### 👥 Storefront
- OTP-based **email sign-up/login**, **Google login** (Passport.js OAuth), forgot-password with OTP
- **Home page**: hero product mosaic, scrolling category marquee, new arrivals, best sellers, customer reviews and a "How returns work" guide
- **Shop**: always-available navbar search, category chips, sorting, and **Load more** with progress
- **Product page**: image gallery with zoom and full-screen viewer, offers and coupon chips, related products, reviews
- **Product cards**: Add to cart on hover, quantity stepper, discount badge and wishlist heart, all updating instantly (AJAX)
- **Cart and checkout**: free-delivery progress bar, saved addresses as tappable cards, payment via **Cash on Delivery**, **Razorpay** or **Wallet**
- **Account area**: profile, address book, orders (with order tracker, invoice download, returns and reviews), wishlist, and wallet with a ₹600 referral reward
- **Ratings and reviews** for verified (delivered) purchases
- **Demo account rules**: the shared demo account can't post reviews, and its old reviews are hidden from shoppers

### 🛠️ Admin
- User and category management with **soft delete**
- Product management with **multi-image upload**
- Full **order management**: status updates, cancellations, return requests and invoices
- **Review moderation**: list or unlist reviews
- **Coupons and offers** for discounts and campaigns
- **Sales reports** with Excel and PDF downloads (ExcelJS, PDFKit)

---

## 🎨 UI and Experience

- Shared **design tokens** (`public/styles/tokens.css`) for colours, type, radii and motion, with base styles in `base.css`
- **Smooth scrolling** ([Lenis](https://github.com/darkroomengineering/lenis)) and subtle scroll-in reveals ([Motion](https://motion.dev)), both switched off when the visitor prefers reduced motion
- **Navbar** hides on scroll down and returns on scroll up; on the home page, section links scroll in place and highlight the section you're viewing
- **Page transitions**: store pages crossfade in supporting browsers, with the navbar and account sidebar held in place
- **Mobile**: two-column product grids, slide-out account menu, compact navbar down to 320px screens

---

## ⚡ Performance

- **Faster home page**: database queries run in parallel and ratings/offers are looked up once (server response ~0.76s → ~0.19s)
- **Resized images**: product and category photos are served from Cloudinary at the size they're shown, as WebP/AVIF (`utils/imageUrl.js`), cutting home page image weight by about 60%
- **gzip compression** for HTML, CSS, JS and JSON (home page HTML 74KB → 9KB)
- **Browser caching**: images and fonts for 30 days, CSS/JS for 1 hour
- **Lazy-loaded images** below the fold, with the first visible images loaded first

---

## ⚙️ Tech Stack

| Layer         | Technology                                   |
|---------------|----------------------------------------------|
| Backend       | Node.js, Express.js                          |
| Frontend      | EJS (server-rendered), Bootstrap 4, jQuery   |
| Motion        | Lenis (smooth scroll), Motion (animations)   |
| Database      | MongoDB with Mongoose                        |
| Auth          | Email OTP, Passport.js (Google OAuth)        |
| Images        | Cloudinary (uploads via multer-storage-cloudinary, on-the-fly resizing) |
| Payments      | Razorpay, Wallet, Cash on Delivery           |
| Reports       | PDFKit, ExcelJS                              |
| Hosting       | Google Cloud VM, Nginx, PM2                  |

---

## 📁 Folder Structure

```bash
Subtlety/
├── api/                # Legacy serverless entrypoint (Vercel)
├── config/             # Database and Cloudinary configuration
├── Constants/          # HTTP status codes and messages
├── controller/         # Route handlers (admin, user, orders, etc.)
├── deploy/             # VM setup, deploy script, PM2 and Nginx config
├── middleware/         # Authentication, error handling, logging
├── model/              # Mongoose schemas
├── repositories/       # Database access layer
├── services/           # Business logic
├── utils/              # Helpers (offers, ratings, image URLs, demo account, reports)
├── public/
│   ├── js/             # Cart controls, AJAX tables, site motion
│   └── styles/         # tokens.css, base.css, user/ and admin/ styles
├── routes/             # Express route definitions
├── views/              # EJS templates (user, admin, partials)
├── app.js              # Express app setup
├── passport-setup.js   # Google OAuth setup
├── vercel.json         # Legacy Vercel configuration
└── package.json
```

---

## 🚀 Getting Started

### 1. Clone the repository
```bash
git clone https://github.com/nandalalm/Subtlety.git
cd Subtlety
```

### 2. Install dependencies
```bash
npm install
```

### 3. Create a `.env` file
```env
PORT=3000
MONGO_URL=your_mongodb_connection_string
SESSION_SECRET=a_long_random_string

# Email (OTP)
EMAIL=your_email_here
EMAIL_PASSWORD=your_email_app_password

# Google login
CLIENT_ID=your_google_client_id
CLIENT_SECRET=your_google_client_secret
GOOGLE_CALLBACK_URL=/auth/google/callback

# Referral links
CLIENT_URL_FOR_REFFERAL=your_site_url

# Cloudinary (image uploads)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Razorpay
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret

# Demo account used by "Try the demo account"
DEMO_USER_EMAIL=demo_account_email
DEMO_USER_PASSWORD=demo_account_password
```

### 4. Start the app
```bash
npm run dev
```
Then open [http://localhost:3000](http://localhost:3000).

---

## ☁️ Deployment (Google Cloud VM)

The `deploy/` folder has everything for an Ubuntu VM with Nginx, Certbot and PM2.

**First time** (on a fresh VM, after uploading `.env` to `~/Subtlety`):
```bash
bash setup.sh your-domain.com
```

**Every update** (after pushing to GitHub):
```bash
bash ~/Subtlety/deploy/deploy.sh
```
This pulls the latest code, installs dependencies and reloads the app with PM2.

Check it's running:
```bash
pm2 status subtlety
pm2 logs subtlety --lines 30 --nostream
```
