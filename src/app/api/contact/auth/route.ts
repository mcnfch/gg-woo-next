import { NextRequest, NextResponse } from 'next/server';

const CLIENT_ID = process.env.MS_GRAPH_CLIENT_ID || '';
const CLIENT_SECRET = process.env.MS_GRAPH_CLIENT_SECRET || '';
const TENANT_ID = process.env.MS_GRAPH_TENANT_ID || '';
const REDIRECT_URI = process.env.MS_GRAPH_REDIRECT_URI || 'http://localhost:4322/api/contact/auth/callback';

// Start OAuth flow
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  
  // If we have a code, exchange it for tokens
  const code = searchParams.get('code');
  if (code) {
    return handleCallback(code);
  }

  // Otherwise, redirect to Microsoft login
  const authUrl = new URL(`https://login.microsoftonline.com/${TENANT_ID}/oauth2/v2.0/authorize`);
  authUrl.searchParams.set('client_id', CLIENT_ID);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('redirect_uri', REDIRECT_URI);
  authUrl.searchParams.set('scope', 'Mail.Send Mail.ReadWrite User.Read offline_access');
  authUrl.searchParams.set('response_mode', 'query');

  return NextResponse.redirect(authUrl.toString());
}

async function handleCallback(code: string) {
  const tokenResponse = await fetch(
    `https://login.microsoftonline.com/${TENANT_ID}/oauth2/v2.0/token`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        code: code,
        redirect_uri: REDIRECT_URI,
        grant_type: 'authorization_code',
      }),
    }
  );

  if (!tokenResponse.ok) {
    const error = await tokenResponse.text();
    return NextResponse.json({ error: 'Token exchange failed', details: error }, { status: 500 });
  }

  const tokens = await tokenResponse.json();

  // Return the tokens - user needs to add these to .env
  return new NextResponse(`
    <!DOCTYPE html>
    <html>
    <head><title>OAuth Success</title></head>
    <body style="font-family: sans-serif; padding: 40px; max-width: 800px; margin: 0 auto;">
      <h1>✅ OAuth Authentication Successful!</h1>
      <p>Add these to your <code>.env</code> file:</p>
      <pre style="background: #f4f4f4; padding: 20px; border-radius: 8px; overflow-x: auto;">
MS_GRAPH_ACCESS_TOKEN=${tokens.access_token}

MS_GRAPH_REFRESH_TOKEN=${tokens.refresh_token}
      </pre>
      <p><strong>Important:</strong> The refresh token is what matters - it will be used to get new access tokens automatically.</p>
      <p>After adding to .env, restart your app and the contact form will work.</p>
    </body>
    </html>
  `, {
    headers: { 'Content-Type': 'text/html' },
  });
}
