import { NextRequest, NextResponse } from 'next/server';

// Microsoft Graph OAuth configuration
const CLIENT_ID = process.env.MS_GRAPH_CLIENT_ID || '';
const CLIENT_SECRET = process.env.MS_GRAPH_CLIENT_SECRET || '';
const TENANT_ID = process.env.MS_GRAPH_TENANT_ID || '';
const RECIPIENT_EMAIL = process.env.CONTACT_FORM_RECIPIENT || 'me@matt.forbush.biz';

// Load tokens from environment
function getTokens() {
  if (process.env.MS_GRAPH_REFRESH_TOKEN) {
    return {
      access_token: process.env.MS_GRAPH_ACCESS_TOKEN || '',
      refresh_token: process.env.MS_GRAPH_REFRESH_TOKEN,
    };
  }
  return null;
}

async function refreshAccessToken(): Promise<string> {
  const tokens = getTokens();
  if (!tokens?.refresh_token) {
    throw new Error('No refresh token available. Set MS_GRAPH_REFRESH_TOKEN in .env');
  }

  const response = await fetch(
    `https://login.microsoftonline.com/${TENANT_ID}/oauth2/v2.0/token`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        refresh_token: tokens.refresh_token,
        grant_type: 'refresh_token',
        scope: 'Mail.Send Mail.ReadWrite User.Read offline_access',
      }),
    }
  );

  if (!response.ok) {
    const error = await response.text();
    console.error('Token refresh failed:', error);
    throw new Error('Failed to refresh access token');
  }

  const data = await response.json();
  return data.access_token;
}

async function sendEmail(
  name: string,
  email: string,
  subject: string,
  message: string
): Promise<void> {
  const accessToken = await refreshAccessToken();

  const emailBody = {
    message: {
      subject: `Contact Form: ${subject}`,
      body: {
        contentType: 'HTML',
        content: `
          <h2>New Contact Form Submission</h2>
          <p><strong>From:</strong> ${name} (${email})</p>
          <p><strong>Subject:</strong> ${subject}</p>
          <hr>
          <p>${message.replace(/\n/g, '<br>')}</p>
        `,
      },
      toRecipients: [
        { emailAddress: { address: RECIPIENT_EMAIL } },
      ],
      replyTo: [
        { emailAddress: { address: email, name: name } },
      ],
    },
    saveToSentItems: true,
  };

  const response = await fetch('https://graph.microsoft.com/v1.0/me/sendMail', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(emailBody),
  });

  if (!response.ok && response.status !== 202) {
    const error = await response.text();
    throw new Error(`Failed to send email: ${error}`);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, email, subject, message } = body;

    // Validation
    if (!name || !email || !subject || !message) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'Invalid email address' },
        { status: 400 }
      );
    }

    await sendEmail(name, email, subject, message);

    return NextResponse.json({ success: true, message: 'Email sent successfully' });
  } catch (error) {
    console.error('Contact form error:', error);
    return NextResponse.json(
      { error: 'Failed to send message. Please try again.' },
      { status: 500 }
    );
  }
}

// Check token status
export async function GET() {
  const tokens = getTokens();
  if (tokens?.refresh_token) {
    return NextResponse.json({ status: 'Tokens configured' });
  }
  return NextResponse.json({ 
    status: 'No tokens configured. Visit /api/contact/auth to authenticate.',
    authUrl: `/api/contact/auth`
  }, { status: 500 });
}
