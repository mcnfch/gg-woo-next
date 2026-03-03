import { NextRequest, NextResponse } from 'next/server';
import { getBlogPosts } from '@/lib/wordpress/blog-client';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '1', 10);
    const per_page = parseInt(searchParams.get('per_page') || '10', 10);
    const search = searchParams.get('search') || undefined;

    const posts = await getBlogPosts({
      page,
      per_page,
      search,
    });

    return NextResponse.json({ posts });
  } catch (error) {
    console.error('Error fetching blog posts:', error);
    return NextResponse.json(
      { error: 'Failed to fetch blog posts' },
      { status: 500 }
    );
  }
}
