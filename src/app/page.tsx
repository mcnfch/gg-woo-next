import Link from "next/link";
import Image from "next/image";
import { getFrontPageCategories } from '@/lib/woocommerce';
import CSSStarRating from '@/components/CSSStarRating';

// Enable ISR with 5-minute revalidation
export const revalidate = 300;

// Define the order of categories for the front page grid
const FRONT_PAGE_CATEGORY_ORDER = [
  'new-arrivals',
  'accessories',
  'women',
  'men',
  'groovy-gear',
  // 'custom-designs' is handled separately as the 6th card
];

export default async function Home() {
  const allCategories = await getFrontPageCategories();
  
  // Sort categories according to the defined order
  const categories = FRONT_PAGE_CATEGORY_ORDER
    .map(slug => allCategories.find(cat => cat.slug === slug))
    .filter((cat): cat is NonNullable<typeof cat> => cat !== undefined);

  return (
    <div className="min-h-screen bg-[var(--background)]">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-purple-900 via-blue-900 to-pink-900 py-12 md:py-16 overflow-hidden">
        {/* Background Image */}
        <div
          className="absolute inset-0 bg-cover bg-bottom bg-no-repeat opacity-30"
          style={{
            backgroundImage: 'url(/images/hero-lasers.png)'
          }}
        ></div>
        <div className="absolute inset-0 bg-black/40"></div>
        <div className="relative container mx-auto px-4">

          {/* Mobile Layout - Centered */}
          <div className="block lg:hidden max-w-4xl mx-auto text-center">
            {/* Mobile Video Frame */}
            <div className="mb-8">
              <div className="max-w-lg mx-auto bg-gradient-to-br from-pink-500 via-purple-500 to-blue-500 rounded-3xl p-1">
                <div className="w-full bg-gray-900 rounded-[22px] relative overflow-hidden" style={{ aspectRatio: '944/821' }}>
                  <video
                    className="absolute inset-0 w-full h-full object-cover object-top"
                    src="/video/gg-hero-vid.mp4"
                    poster="/images/hero-lasers.png"
                    autoPlay
                    loop
                    muted
                    playsInline
                    aria-hidden="true"
                  />
                </div>
              </div>
            </div>

            <p className="text-3xl md:text-4xl font-bold text-white mb-4">
              Main Character Energy.
            </p>
            <p className="text-lg md:text-xl text-gray-200 mb-4 max-w-2xl mx-auto">
              Outfits that eat and leave no crumbs.
            </p>

            {/* Mobile Key Metrics */}
            <div className="flex justify-center gap-4 mb-8 text-center">
              <div>
                <div className="text-2xl font-bold text-white">5K+</div>
                <div className="text-sm text-gray-300">Customers</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-white">200+</div>
                <div className="text-sm text-gray-300">Designs</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-white">100%</div>
                <div className="text-sm text-gray-300">Designed by Ravers</div>
              </div>
            </div>

            {/* Mobile CTA Button */}
            <div className="mb-8">
              <Link href="/shop" className="inline-block bg-purple-600 hover:bg-purple-500 text-white px-8 py-4 rounded-xl transition-all font-semibold text-lg shadow-[0_0_20px_rgba(147,51,234,0.5)] hover:shadow-[0_0_30px_rgba(147,51,234,0.7)]">
                Shop Now
              </Link>
            </div>

            {/* Mobile Social Proof */}
            <div className="flex items-center justify-center mb-4">
              <CSSStarRating
                rating={3.98}
                outOf={4}
                size={24}
                gap={2}
                filledColor="#F5C518"
                emptyColor="#3A3F46"
                showNumber={true}
                className="text-white"
              />
              <span className="text-gray-300 text-sm ml-2">8,477 total</span>
            </div>
          </div>

          {/* Desktop Layout - Classic Hero */}
          <div className="hidden lg:grid grid-cols-2 gap-8 items-center max-w-6xl mx-auto">

            {/* Left Content */}
            <div className="text-left">
              <h1 className="text-4xl lg:text-5xl font-bold text-white mb-4 bg-gradient-to-r from-pink-400 via-purple-400 to-blue-400 bg-clip-text text-transparent">
                Main Character Energy.
              </h1>
              <p className="text-xl text-gray-200 mb-4">
                Outfits that eat and leave no crumbs.
              </p>

              {/* Desktop Key Metrics */}
              <div className="flex gap-4 mb-6">
                <div>
                  <div className="text-2xl font-bold text-white">5K+</div>
                  <div className="text-sm text-gray-300">Customers</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-white">200+</div>
                  <div className="text-sm text-gray-300">Designs</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-white">100%</div>
                  <div className="text-sm text-gray-300">Designed by Ravers</div>
                </div>
              </div>

              {/* Desktop CTA Button */}
              <div className="mb-6">
                <Link href="/shop" className="inline-block bg-purple-600 hover:bg-purple-500 text-white px-8 py-4 rounded-xl transition-all font-semibold text-lg shadow-[0_0_20px_rgba(147,51,234,0.5)] hover:shadow-[0_0_30px_rgba(147,51,234,0.7)]">
                  Shop Now
                </Link>
              </div>

              {/* Desktop Social Proof */}
              <div className="flex items-center mb-4">
                <CSSStarRating
                  rating={3.98}
                  outOf={4}
                  size={24}
                  gap={2}
                  filledColor="#F5C518"
                  emptyColor="#3A3F46"
                  showNumber={true}
                  className="text-white"
                />
                <span className="text-gray-300 text-sm ml-2">8,477 total</span>
              </div>

              {/* Value Props */}
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="flex items-center text-gray-200">
                  <span className="text-green-400 mr-2">✓</span>
                  <span>Free Shipping</span>
                </div>
                <div className="flex items-center text-gray-200">
                  <span className="text-green-400 mr-2">✓</span>
                  <span>Custom Designs</span>
                </div>
                <div className="flex items-center text-gray-200">
                  <span className="text-green-400 mr-2">✓</span>
                  <span>Festival Ready</span>
                </div>
                <div className="flex items-center text-gray-200">
                  <span className="text-green-400 mr-2">✓</span>
                  <span>Premium Quality</span>
                </div>
              </div>
            </div>

            {/* Right Video Frame */}
            <div className="relative">
              <div className="max-w-md mx-auto bg-gradient-to-br from-pink-500 via-purple-500 to-blue-500 rounded-3xl p-1" style={{ aspectRatio: '944/821' }}>
                <div className="w-full h-full bg-gray-900 rounded-[22px] relative overflow-hidden">
                  <video
                    className="absolute inset-0 w-full h-full object-cover object-top"
                    src="/video/gg-hero-vid.mp4"
                    poster="/images/hero-lasers.png"
                    autoPlay
                    loop
                    muted
                    playsInline
                    aria-hidden="true"
                  />
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Decorative elements */}
        <div className="absolute top-8 left-8 w-16 h-16 bg-pink-500/20 rounded-full blur-xl"></div>
        <div className="absolute bottom-8 right-8 w-20 h-20 bg-blue-500/20 rounded-full blur-xl"></div>
      </section>

      {/* Shop by Category Section */}
      <section className="py-12 md:py-16 bg-[var(--background)]">
        <div className="container mx-auto px-4">
          <h2 className="text-4xl font-bold mb-12 text-left bg-gradient-to-r from-purple-600 via-pink-500 to-blue-500 bg-clip-text text-transparent dark:from-purple-400 dark:via-pink-400 dark:to-blue-400">
            Shop by Category
          </h2>

          <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {categories.length > 0 ? (
              categories.map((category) => (
                <Link key={category.id} href={`/category/${category.slug}`} className="group block">
                  <div className="bg-white dark:bg-gray-800 rounded-xl overflow-hidden hover:scale-[1.03] transition-all duration-300 shadow-md hover:shadow-xl dark:shadow-none border border-gray-200 dark:border-gray-700 h-full flex flex-col">
                    <div className="flex-shrink-0 aspect-[4/3] bg-gradient-to-br from-purple-500 via-pink-500 to-blue-500 relative overflow-hidden">
                      {category.image?.src ? (
                        <Image
                          src={category.image.src}
                          alt={category.name}
                          fill
                          sizes="(max-width: 1024px) 50vw, 33vw"
                          className="object-cover"
                          priority={false}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <div className="text-4xl opacity-75 text-white">
                            {category.name === 'New Arrivals' && '✨'}
                            {category.name === 'Accessories' && '👜'}
                            {category.name === 'Women' && '👗'}
                            {category.name === 'Men' && '👕'}
                            {category.name === 'Groovy Gear' && '🎸'}
                            {category.name === 'Custom Designs' && '🎯'}
                            {!['New Arrivals', 'Accessories', 'Women', 'Men', 'Groovy Gear', 'Custom Designs'].includes(category.name) && '🛍️'}
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="p-3 flex-1 flex flex-col">
                      <div className="flex-1">
                        <p className="text-base font-bold mb-2 text-gray-900 dark:text-white line-clamp-1">
                          {category.name}
                        </p>
                        <p className="text-xs mb-3 line-clamp-2 text-gray-600 dark:text-gray-300">
                          {category.description ?
                            category.description.replace(/<[^>]*>/g, '') :
                            `Discover our ${category.name.toLowerCase()} collection. From premium quality to unique designs, find everything you need to enhance your festival experience.`
                          }
                        </p>
                      </div>
                      <button className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium text-xs w-full">
                        Shop Now
                      </button>
                    </div>
                  </div>
                </Link>
              ))
            ) : (
              // Fallback categories if API returns empty
              <>
                {[
                  { href: '/category/new-arrivals', name: 'New Arrivals', emoji: '✨', gradient: 'from-purple-500 via-pink-500 to-blue-500', desc: 'Be the first to shop our newest festival fashion arrivals. Discover the latest trends in rave wear and festival essentials.' },
                  { href: '/category/accessories', name: 'Accessories', emoji: '👜', gradient: 'from-blue-500 via-purple-500 to-pink-500', desc: 'Complete your festival look with our range of accessories. From practical bags to stylish pieces.' },
                  { href: '/category/women', name: 'Women', emoji: '👗', gradient: 'from-pink-500 via-purple-500 to-blue-500', desc: "Explore our women's festival fashion collection. Stunning rave wear and essential accessories." },
                  { href: '/category/men', name: 'Men', emoji: '👕', gradient: 'from-green-500 via-blue-500 to-purple-500', desc: "Discover our men's festival fashion selection. Comfortable rave wear and practical gear." },
                  { href: '/category/groovy-gear', name: 'Groovy Gear', emoji: '🎸', gradient: 'from-yellow-500 via-orange-500 to-red-500', desc: 'Level up your festival look with our collection of groovy outerwear, jackets, and hoodies.' },
                ].map((cat) => (
                  <Link key={cat.href} href={cat.href} className="group block">
                    <div className="bg-white dark:bg-gray-800 rounded-xl overflow-hidden hover:scale-[1.03] transition-all duration-300 shadow-md hover:shadow-xl dark:shadow-none border border-gray-200 dark:border-gray-700 h-full flex flex-col">
                      <div className={`aspect-[4/3] bg-gradient-to-br ${cat.gradient} relative overflow-hidden`}>
                        <div className="w-full h-full flex items-center justify-center">
                          <div className="text-6xl opacity-50">{cat.emoji}</div>
                        </div>
                      </div>
                      <div className="p-3 flex-1 flex flex-col">
                        <div className="flex-1">
                          <p className="text-base font-bold mb-2 text-gray-900 dark:text-white">{cat.name}</p>
                          <p className="text-xs mb-3 line-clamp-2 text-gray-600 dark:text-gray-300">{cat.desc}</p>
                        </div>
                        <button className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium text-xs w-full">
                          Shop Now
                        </button>
                      </div>
                    </div>
                  </Link>
                ))}
              </>
            )}

            {/* Custom Designs Card - Always shown as 6th card */}
            <Link href="/category/custom-designs" className="group block">
              <div className="bg-white dark:bg-gray-800 rounded-xl overflow-hidden hover:scale-[1.03] transition-all duration-300 shadow-md hover:shadow-xl dark:shadow-none border border-gray-200 dark:border-gray-700 h-full flex flex-col">
                <div className="flex-shrink-0 aspect-[4/3] bg-gradient-to-br from-cyan-500 via-blue-500 to-purple-500 relative overflow-hidden">
                  <Image
                    src="/images/custom.png"
                    alt="Custom Designs"
                    fill
                    sizes="(max-width: 1024px) 50vw, 33vw"
                    className="object-cover"
                    priority={false}
                  />
                </div>
                <div className="p-3 flex-1 flex flex-col">
                  <div className="flex-1">
                    <p className="text-base font-bold mb-2 text-gray-900 dark:text-white line-clamp-1">
                      Custom Designs
                    </p>
                    <p className="text-xs mb-3 line-clamp-2 text-gray-600 dark:text-gray-300">
                      Create your own unique piece with our custom design service. Express yourself with personalized festival fashion.
                    </p>
                  </div>
                  <button className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium text-xs w-full">
                    Start Creating
                  </button>
                </div>
              </div>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

