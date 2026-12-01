/*
 * The demo account (DEMO_USER_EMAIL, used by "Try the demo account" on the
 * login page) is shared by everyone. Its reviews are hidden from shoppers and
 * it cannot post new ones, so visitors can't leave public reviews through it.
 */
import User from "../model/user.js";

export function getDemoEmail() {
  return process.env.DEMO_USER_EMAIL || "demoUser@gmail.com";
}

export function isDemoEmail(email) {
  return Boolean(email) && String(email).trim().toLowerCase() === getDemoEmail().trim().toLowerCase();
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// IDs of the demo account(s); emails are compared without case.
// Cached for 10 minutes so pages don't pay an extra database trip each time.
let demoIdsCache = null;
let demoIdsCachedAt = 0;
const DEMO_CACHE_MS = 10 * 60 * 1000;

export async function getDemoUserIds() {
  if (demoIdsCache && Date.now() - demoIdsCachedAt < DEMO_CACHE_MS) return demoIdsCache;
  const pattern = "^" + escapeRegex(getDemoEmail().trim()) + "$";
  const users = await User.find({ email: { $regex: pattern, $options: "i" } }, { _id: 1 }).lean();
  demoIdsCache = users.map((u) => u._id);
  demoIdsCachedAt = Date.now();
  return demoIdsCache;
}

// Mongo condition that leaves out reviews written by the demo account
export async function excludeDemoReviews() {
  const ids = await getDemoUserIds();
  return ids.length ? { userId: { $nin: ids } } : {};
}
