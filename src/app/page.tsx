import Link from "next/link";
import Image from "next/image";
import { getNavCategories } from '@/lib/woocommerce';
import CSSStarRating from '@/components/CSSStarRating';

// Enable ISR with 5-minute revalidation
export const revalidate = 300;

export default async function Home() {
  const allCategories = await getNavCategories();
  // Take first 6 categories for the grid
  const categories = allCategories.slice(0, 6);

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

            <h1 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Main Character Energy.
            </h1>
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
              <Link href="/shop" className="inline-block bg-purple-600 hover:bg-purple-700 text-white px-8 py-4 rounded-xl transition-colors font-semibold text-lg shadow-lg hover:shadow-xl">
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
                <Link href="/shop" className="inline-block bg-purple-600 hover:bg-purple-700 text-white px-8 py-4 rounded-xl transition-colors font-semibold text-lg shadow-lg hover:shadow-xl">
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
          <h2 className="text-4xl font-bold mb-12 text-left">
            Shop by Category
          </h2>

          <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {categories.length > 0 ? (
              categories.map((category) => (
                <Link key={category.id} href={`/category/${category.slug}`} className="group h-[280px] md:h-auto block">
                  <div className="bg-white dark:bg-gray-800 rounded-lg overflow-hidden hover:transform hover:scale-105 transition-all duration-300 shadow-lg dark:shadow-none border border-gray-200 dark:border-gray-700 h-full flex flex-col">
                    <div className="flex-shrink-0 aspect-square bg-gradient-to-br from-purple-500 via-pink-500 to-blue-500 relative overflow-hidden">
                      <div className="w-full h-full flex items-center justify-center">
                        <div className="text-4xl opacity-75 text-white">
                          {category.name === 'New Arrivals' && '✨'}
                          {category.name === 'Accessories' && '👜'}
                          {category.name === 'Women' && '👗'}
                          {category.name === 'Men' && '👕'}
                          {category.name === 'Groovy Gear' && '🎨'}
                          {category.name === 'Custom Designs' && '🎯'}
                          {!['New Arrivals', 'Accessories', 'Women', 'Men', 'Groovy Gear', 'Custom Designs'].includes(category.name) && '🛍️'}
                        </div>
                      </div>
                      {category.image?.src && (
                        <Image
                          src={category.image.src}
                          alt={category.name}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          className="object-cover"
                          priority={false}
                        />
                      )}
                    </div>
                    <div className="p-3 flex-1 flex flex-col">
                      <div className="flex-1">
                        <h3 className="text-base font-bold mb-2 text-gray-900 dark:text-white line-clamp-1">
                          {category.name}
                        </h3>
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
                <Link href="/category/new-arrivals" className="group h-[280px] md:h-auto block">
                  <div className="bg-white dark:bg-gray-800 rounded-lg overflow-hidden hover:transform hover:scale-105 transition-all duration-300 shadow-lg dark:shadow-none border border-gray-200 dark:border-gray-700 h-full flex flex-col">
                    <div className="flex-shrink-0 aspect-square bg-gradient-to-br from-purple-500 via-pink-500 to-blue-500 relative overflow-hidden">
                      <div className="w-full h-full flex items-center justify-center">
                        <div className="text-6xl opacity-50">✨</div>
                      </div>
                    </div>
                    <div className="p-6 flex-1 flex flex-col justify-between">
                      <h3 className="text-xl font-bold mb-3 text-gray-900 dark:text-white">New Arrivals</h3>
                      <p className="text-sm mb-4 text-gray-600 dark:text-gray-300">
                        New Festival Fashion | Latest Rave Wear Be the first to shop our newest festival fashion arrivals. Discover the latest trends in rave wear, festival essentials.
                      </p>
                      <button className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-2 rounded-lg transition-colors duration-200 font-medium text-sm">
                        Shop Now
                      </button>
                    </div>
                  </div>
                </Link>

                <Link href="/category/accessories" className="group h-[280px] md:h-auto block">
                  <div className="bg-white dark:bg-gray-800 rounded-lg overflow-hidden hover:transform hover:scale-105 transition-all duration-300 shadow-lg dark:shadow-none border border-gray-200 dark:border-gray-700 h-full flex flex-col">
                    <div className="aspect-[4/3] bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 relative overflow-hidden">
                      <div className="w-full h-full flex items-center justify-center">
                        <div className="text-6xl opacity-50">👜</div>
                      </div>
                    </div>
                    <div className="p-6 flex-1 flex flex-col justify-between">
                      <h3 className="text-xl font-bold mb-3 text-gray-900 dark:text-white">Accessories</h3>
                      <p className="text-sm mb-4 text-gray-600 dark:text-gray-300">
                        Festival Accessories | Essential Rave Gear Complete your festival look with our range of accessories. From practical bags to stylish accessories, we&apos;ve got your festival accessories.
                      </p>
                      <button className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-2 rounded-lg transition-colors duration-200 font-medium text-sm">
                        Shop Now
                      </button>
                    </div>
                  </div>
                </Link>

                <Link href="/category/women" className="group h-[280px] md:h-auto block">
                  <div className="bg-white dark:bg-gray-800 rounded-lg overflow-hidden hover:transform hover:scale-105 transition-all duration-300 shadow-lg dark:shadow-none border border-gray-200 dark:border-gray-700 h-full flex flex-col">
                    <div className="aspect-[4/3] bg-gradient-to-br from-pink-500 via-purple-500 to-blue-500 relative overflow-hidden">
                      <div className="w-full h-full flex items-center justify-center">
                        <div className="text-6xl opacity-50">👗</div>
                      </div>
                    </div>
                    <div className="p-6 flex-1 flex flex-col justify-between">
                      <h3 className="text-xl font-bold mb-3 text-gray-900 dark:text-white">Women</h3>
                      <p className="text-sm mb-4 text-gray-600 dark:text-gray-300">
                        Women&apos;s Festival Fashion | Rave Wear &amp; Accessories Explore our women&apos;s festival fashion collection. From stunning rave wear to essential accessories, find everything you need for your next festival.
                      </p>
                      <button className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-2 rounded-lg transition-colors duration-200 font-medium text-sm">
                        Shop Now
                      </button>
                    </div>
                  </div>
                </Link>

                <Link href="/category/men" className="group h-[280px] md:h-auto block">
                  <div className="bg-white dark:bg-gray-800 rounded-lg overflow-hidden hover:transform hover:scale-105 transition-all duration-300 shadow-lg dark:shadow-none border border-gray-200 dark:border-gray-700 h-full flex flex-col">
                    <div className="aspect-[4/3] bg-gradient-to-br from-green-500 via-blue-500 to-purple-500 relative overflow-hidden">
                      <div className="w-full h-full flex items-center justify-center">
                        <div className="text-6xl opacity-50">👕</div>
                      </div>
                    </div>
                    <div className="p-6 flex-1 flex flex-col justify-between">
                      <h3 className="text-xl font-bold mb-3 text-gray-900 dark:text-white">Men</h3>
                      <p className="text-sm mb-4 text-gray-600 dark:text-gray-300">
                        Men&apos;s Festival Fashion | Rave Wear &amp; Essentials Discover our men&apos;s festival fashion selection. From comfortable rave wear to practical accessories, gear up for your next festival experience.
                      </p>
                      <button className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-2 rounded-lg transition-colors duration-200 font-medium text-sm">
                        Shop Now
                      </button>
                    </div>
                  </div>
                </Link>

                <Link href="/category/groovy-gear" className="group h-[280px] md:h-auto block">
                  <div className="bg-white dark:bg-gray-800 rounded-lg overflow-hidden hover:transform hover:scale-105 transition-all duration-300 shadow-lg dark:shadow-none border border-gray-200 dark:border-gray-700 h-full flex flex-col">
                    <div className="aspect-[4/3] bg-gradient-to-br from-yellow-500 via-orange-500 to-red-500 relative overflow-hidden">
                      <div className="w-full h-full flex items-center justify-center">
                        <div className="text-6xl opacity-50">🎨</div>
                      </div>
                    </div>
                    <div className="p-6 flex-1 flex flex-col justify-between">
                      <h3 className="text-xl font-bold mb-3 text-gray-900 dark:text-white">Groovy Gear</h3>
                      <p className="text-sm mb-4 text-gray-600 dark:text-gray-300">
                        Groovy Gear | Psychedelic Festival Essentials Elevate your festival experience with our groovy gear collection. From psychedelic accessories to unique festival essentials.
                      </p>
                      <button className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-2 rounded-lg transition-colors duration-200 font-medium text-sm">
                        Shop Now
                      </button>
                    </div>
                  </div>
                </Link>

                <Link href="/category/custom-designs" className="group h-[280px] md:h-auto block">
                  <div className="bg-white dark:bg-gray-800 rounded-lg overflow-hidden hover:transform hover:scale-105 transition-all duration-300 shadow-lg dark:shadow-none border border-gray-200 dark:border-gray-700 h-full flex flex-col">
                    <div className="aspect-[4/3] bg-gradient-to-br from-cyan-500 via-blue-500 to-purple-500 relative overflow-hidden">
                      <div className="w-full h-full flex items-center justify-center">
                        <div className="text-6xl opacity-50">🎯</div>
                      </div>
                    </div>
                    <div className="p-6 flex-1 flex flex-col justify-between">
                      <h3 className="text-xl font-bold mb-3 text-gray-900 dark:text-white">Custom Designs</h3>
                      <p className="text-sm mb-4 text-gray-600 dark:text-gray-300">
                        Create your own unique piece with our custom design service.
                      </p>
                      <button className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-2 rounded-lg transition-colors duration-200 font-medium text-sm">
                        Start Creating
                      </button>
                    </div>
                  </div>
                </Link>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
