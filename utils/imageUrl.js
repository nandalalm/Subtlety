/*
 * Smaller, faster images from Cloudinary.
 *
 * Product and category photos are uploaded at full size (often 800px+).
 * Cloudinary can resize and re-encode on the fly from the URL alone, so
 * cdnImg(url, 600) asks for a copy at most 600px wide (c_limit never
 * upscales), in the best format the browser supports (f_auto: AVIF/WebP)
 * at automatic quality (q_auto). The original upload is untouched.
 *
 * Non-Cloudinary URLs (local files, other hosts) are returned unchanged.
 * Registered as app.locals.cdnImg, so every EJS view can call it.
 */
export function cdnImg(url, width) {
  if (!url || typeof url !== "string") return url || "";
  if (!url.includes("res.cloudinary.com") || !url.includes("/upload/")) return url;

  // Already transformed (contains a transformation segment right after /upload/)
  const after = url.split("/upload/")[1] || "";
  if (/^(?:[a-z]{1,3}_[^/]+,?)+\//.test(after) && !/^v\d+\//.test(after)) return url;

  const transform = ["f_auto", "q_auto", "c_limit", width ? `w_${Math.round(width)}` : null]
    .filter(Boolean)
    .join(",");
  return url.replace("/upload/", `/upload/${transform}/`);
}
