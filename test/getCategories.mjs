import "dotenv/config";
import crypto from "crypto";
import OAuth from "oauth-1.0a";
import fetch from "node-fetch";

const BASE_URL = "http://woo.groovygallerydesigns.com:8080/index.php";

const consumerKey = process.env.NEXT_PUBLIC_WOOCOMMERCE_KEY;
const consumerSecret = process.env.NEXT_PUBLIC_WOOCOMMERCE_SECRET;

if (!consumerKey || !consumerSecret) {
  throw new Error("Missing WooCommerce environment variables");
}

// The REST route we want (product categories)
const restRoute = "/wc/v3/products/categories";

// Any extra query params (optional)
const extraParams = {
  per_page: "100",
};

const oauth = new OAuth({
  consumer: { key: consumerKey, secret: consumerSecret },
  signature_method: "HMAC-SHA1",
  hash_function(baseString, key) {
    return crypto.createHmac("sha1", key).update(baseString).digest("base64");
  },
});

// IMPORTANT: URL has NO querystring here.
// We sign all params (including rest_route) via `data`.
const requestData = {
  url: BASE_URL,
  method: "GET",
  data: {
    rest_route: restRoute,
    ...extraParams,
  },
};

const oauthParams = oauth.authorize(requestData);

// Build final query string: include rest_route + extra params + oauth params
const qs = new URLSearchParams({
  rest_route: restRoute,
  ...extraParams,
  ...oauthParams,
}).toString();

const finalUrl = `${BASE_URL}?${qs}`;

const res = await fetch(finalUrl);
const text = await res.text();

console.log("URL:", finalUrl);
console.log("STATUS:", res.status);
console.log(text);
