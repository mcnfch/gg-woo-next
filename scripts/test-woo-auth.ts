
import CryptoJS from 'crypto-js';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const config = {
  url: process.env.WOOCOMMERCE_URL || process.env.NEXT_PUBLIC_WOOCOMMERCE_URL,
  key: process.env.WOOCOMMERCE_KEY || process.env.NEXT_PUBLIC_WOOCOMMERCE_KEY,
  secret: process.env.WOOCOMMERCE_SECRET || process.env.NEXT_PUBLIC_WOOCOMMERCE_SECRET,
};

function generateOAuthSignature(
  method: string,
  url: string,
  params: Record<string, string>,
  consumerSecret: string
): string {
  const baseString = [
    method.toUpperCase(),
    encodeURIComponent(url),
    encodeURIComponent(
      Object.keys(params)
        .sort()
        .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`)
        .join('&')
    ),
  ].join('&');

  const signingKey = `${encodeURIComponent(consumerSecret)}&`;
  return CryptoJS.HmacSHA256(baseString, signingKey).toString(CryptoJS.enc.Base64);
}

async function testFetch() {
  const baseUrl = config.url.replace(/\/$/, '');
  const signatureUrl = `${baseUrl}/index.php`;
  
  const params: Record<string, string> = {
    rest_route: '/wc/v3/products/categories',
    per_page: '1',
    oauth_consumer_key: config.key,
    oauth_nonce: Math.random().toString(36).substring(2, 15),
    oauth_signature_method: 'HMAC-SHA256',
    oauth_timestamp: Math.floor(Date.now() / 1000).toString(),
  };

  const signature = generateOAuthSignature('GET', signatureUrl, params, config.secret);
  params.oauth_signature = signature;

  const finalSearchParams = new URLSearchParams();
  Object.keys(params).forEach(key => finalSearchParams.set(key, params[key]));
  const url = `${signatureUrl}?${finalSearchParams.toString()}`;

  console.log('Testing URL:', url.replace(config.secret, '***'));
  
  try {
    const response = await fetch(url);
    const body = await response.text();
    console.log('Status:', response.status);
    console.log('Response Body:', body.slice(0, 500));
  } catch (error) {
    console.error('Fetch error:', error);
  }
}

testFetch();
