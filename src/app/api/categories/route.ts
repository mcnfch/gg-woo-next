import { NextRequest, NextResponse } from 'next/server';
import { getCategories } from '@/lib/woocommerce';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const parentOnly = searchParams.get('parent_only') === 'true';
    const includeEmpty = searchParams.get('includeEmpty') === 'true';

    const categories = await getCategories({
      hide_empty: !includeEmpty,
      orderby: 'name',
      order: 'asc',
    });

    // Filter by parent if requested
    let filteredCategories = categories.filter(cat => cat.slug !== 'uncategorized');

    if (parentOnly) {
      filteredCategories = filteredCategories.filter(cat => cat.parent === 0);
    }

    return NextResponse.json(filteredCategories);
  } catch (error) {
    console.error('Error fetching categories:', error);
    return NextResponse.json(
      { error: 'Failed to fetch categories' },
      { status: 500 }
    );
  }
}
