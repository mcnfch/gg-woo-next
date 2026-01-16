import { NextRequest, NextResponse } from "next/server";

interface RegistrationData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
  marketingOptIn?: boolean;
}

export async function POST(request: NextRequest) {
  try {
    const data: RegistrationData = await request.json();

    // Validate required fields
    if (!data.email || !data.password || !data.firstName || !data.lastName) {
      return NextResponse.json(
        { error: "Email, password, first name, and last name are required" },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(data.email)) {
      return NextResponse.json(
        { error: "Invalid email format" },
        { status: 400 }
      );
    }

    // Validate password strength
    if (data.password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters long" },
        { status: 400 }
      );
    }

    // Prepare WordPress user data
    const userData = {
      username: data.email.toLowerCase(),
      email: data.email.toLowerCase(),
      password: data.password,
      first_name: data.firstName.trim(),
      last_name: data.lastName.trim(),
      email_marketing_optin: data.marketingOptIn || false,
      // Store address information as user meta
      meta: {
        phone: data.phone?.trim() || "",
        billing_address_1: data.addressLine1?.trim() || "",
        billing_address_2: data.addressLine2?.trim() || "",
        billing_city: data.city?.trim() || "",
        billing_state: data.state?.trim() || "",
        billing_postcode: data.zipCode?.trim() || "",
        billing_country: data.country?.trim() || "US",
        // Copy billing to shipping by default
        shipping_address_1: data.addressLine1?.trim() || "",
        shipping_address_2: data.addressLine2?.trim() || "",
        shipping_city: data.city?.trim() || "",
        shipping_state: data.state?.trim() || "",
        shipping_postcode: data.zipCode?.trim() || "",
        shipping_country: data.country?.trim() || "US"
      }
    };

    // Create user in WordPress
    const wpResponse = await fetch(`${process.env.NEXT_PUBLIC_WOOCOMMERCE_URL}/wp-json/wp/v2/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Basic ' + Buffer.from(
          `${process.env.NEXT_PUBLIC_WOOCOMMERCE_KEY}:${process.env.NEXT_PUBLIC_WOOCOMMERCE_SECRET}`
        ).toString('base64')
      },
      body: JSON.stringify(userData)
    });

    if (!wpResponse.ok) {
      const errorData = await wpResponse.json();
      console.error("WordPress registration error:", errorData);

      if (errorData.code === 'existing_user_login' || errorData.code === 'existing_user_email') {
        return NextResponse.json(
          { error: "An account with this email already exists" },
          { status: 409 }
        );
      }

      throw new Error(errorData.message || 'Registration failed');
    }

    const wpUser = await wpResponse.json();

    // Log successful registration (without sensitive data)
    console.log(`New user registered in WordPress: ${wpUser.email} (ID: ${wpUser.id})`);

    return NextResponse.json(
      {
        message: "Account created successfully",
        user: {
          id: wpUser.id,
          email: wpUser.email,
          firstName: wpUser.first_name,
          lastName: wpUser.last_name,
          emailMarketingOptin: wpUser.email_marketing_optin
        }
      },
      { status: 201 }
    );

  } catch (error) {
    console.error("Registration error:", error);

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create account. Please try again." },
      { status: 500 }
    );
  }
}
