import express from "express";
import compression from "compression";
import { execSync } from "child_process";
import path from "path";
import session from "express-session";
import passport from "passport";
import cors from "cors";
import MongoStore from "connect-mongo";
import userRoute from "./routes/userRoutes.js";
import adminRoute from "./routes/adminRoutes.js";
import authRoute from "./routes/authRoutes.js";
import orderRoute from "./routes/orderRoutes.js";
import adminOrderRoute from "./routes/adminOrderRoutes.js";
import productRoute from "./routes/productRoutes.js";
import categoryRoute from "./routes/categoryRoutes.js";
import cartRoute from "./routes/cartRoutes.js";
import wishlistRoute from "./routes/wishlistRoutes.js";
import profileRoute from "./routes/profileRoutes.js";
import walletRoute from "./routes/walletRoutes.js";
import reviewRoute from "./routes/reviewRoutes.js";
import adminReviewRoute from "./routes/adminReviewRoutes.js";
import offerRoute from "./routes/offerRoutes.js";
import "dotenv/config";
import "./passport-setup.js";
import connectDB from "./config/db.js";
import { fileURLToPath } from 'url';
import logger from "./middleware/logger.js";
import errorHandler from "./middleware/errorHandler.js";
import HTTP_STATUS from "./Constants/httpStatus.js";
import MESSAGES from "./Constants/messages.js";
import { cdnImg } from "./utils/imageUrl.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Behind Nginx: trust X-Forwarded-* so the relative Google callback URL resolves to https
app.set("trust proxy", 1);

connectDB();

app.set("view engine", "ejs");
app.locals.cdnImg = cdnImg; // resized Cloudinary images in views (utils/imageUrl.js)
// Version added to CSS/JS links (?v=...) so each deploy busts browser caches
app.locals.assetV = (() => {
  try {
    return execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return Date.now().toString(36);
  }
})();
app.set("views", path.join(process.cwd(), "views"));

app.use(logger);

// gzip/deflate for HTML, CSS, JS and JSON (images are already compressed)
app.use(compression());

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
// Static files.
// - Images and fonts: cached 30 days.
// - CSS/JS: every link carries ?v=<assetV> (the current git commit, set above),
//   so in production they're cached 30 days and a deploy changes the URL.
//   Without a version, or in development, browsers re-check every time (cheap 304s),
//   so local CSS edits show up on refresh.
const THIRTY_DAYS = 30 * 24 * 60 * 60;
const isProduction = process.env.NODE_ENV === "production";
app.use(express.static(path.join(process.cwd(), "public"), {
  setHeaders(res, filePath) {
    if (/\.(png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf)$/i.test(filePath)) {
      res.setHeader("Cache-Control", `public, max-age=${THIRTY_DAYS}`);
    } else if (isProduction && res.req && res.req.query && res.req.query.v) {
      res.setHeader("Cache-Control", `public, max-age=${THIRTY_DAYS}, immutable`);
    } else {
      res.setHeader("Cache-Control", "no-cache");
    }
  }
}));

app.use(cors());

app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      mongoUrl: process.env.MONGO_URL,
      collectionName: "sessions",
    }),
    cookie: {
      secure: false,
      maxAge: 1000 * 60 * 60 * 24,
    },
  })
);

app.use((req, res, next) => {
  if (
    !req.url.startsWith("/styles") &&
    !req.url.startsWith("/scripts") &&
    !req.url.startsWith("/images") &&
    !req.url.startsWith("/favicon")
  ) {
    res.setHeader("Cache-Control", "no-store");
  }
  next();
});

app.use(passport.initialize());
app.use(passport.session());

app.get("/", (req, res) => {
  res.redirect("/user/home");
});

app.use("/auth", authRoute);
app.use("/user", userRoute);
app.use("/cart", cartRoute);
app.use("/wishlist", wishlistRoute);
app.use("/profile", profileRoute);
app.use("/wallet", walletRoute);
app.use("/reviews", reviewRoute);
app.use("/orders", orderRoute);
app.use("/admin", adminRoute);
app.use("/admin/orders", adminOrderRoute);
app.use("/admin/products", productRoute);
app.use("/admin/categories", categoryRoute);
app.use("/admin/offers", offerRoute);
app.use("/admin/reviews", adminReviewRoute);

app.use((req, res, next) => {
  const error = new Error(MESSAGES.GENERAL.PAGE_NOT_FOUND);
  error.statusCode = HTTP_STATUS.NOT_FOUND;
  next(error);
});

app.use(errorHandler);

const PORT = process.env.PORT || 3000;

app.listen(PORT);

export default app;
