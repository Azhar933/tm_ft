import { useContext, useEffect, useState, useRef } from "react";
import { ArrowRight } from "lucide-react";
import ShopContext from '../context/ShopContextInstance';

const LatestCollection = () => {
  const { products, productPagination, loadNextProductsPage } = useContext(ShopContext);
  const [latestProducts, setLatestProducts] = useState([]);
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef(null);

  const storyContent = {
    badge: "NEW ARRIVALS 2025",
    title: "Latest Collection",
    description:
      "Discover the season's must-have pieces and individual style. The newest arrivals blend minimalism and comfort in every detail.",
    lifestyleImage:
      "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200&h=1600&fit=crop",
    accentImage:
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=700&h=900&fit=crop",
    instagram: "Tiny Million #portfolio",
  };

  useEffect(() => {
    const latest = products.slice(0, 10);
    setLatestProducts(latest);
  }, [products]);

  useEffect(() => {
    if (!productPagination?.hasMore) return;
    if (products.length >= 10) return;
    loadNextProductsPage();
  }, [products.length, productPagination?.hasMore, loadNextProductsPage]);

  // Intersection Observer for scroll animation
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
          }
        });
      },
      { threshold: 0.2 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => {
      if (sectionRef.current) {
        observer.unobserve(sectionRef.current);
      }
    };
  }, []);

  return (
    <section
      className="relative bg-white overflow-hidden"
      aria-labelledby="latest-collection-heading"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-16 sm:py-20 lg:py-32">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          
          {/* LEFT SIDE: Content */}
          <div className="relative order-2 lg:order-1 z-10">
            <div className="max-w-xl lg:pr-8">
              {/* Instagram Badge */}
              <div className="flex items-center gap-2 mb-4">
                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-purple-600 via-pink-500 to-orange-400 flex items-center justify-center">
                  <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                  </svg>
                </div>
                <span className="text-sm font-medium text-gray-700">{storyContent.instagram}</span>
              </div>

              {/* Title with SVG underline */}
              <h2
                id="latest-collection-heading"
                className="text-5xl sm:text-6xl lg:text-7xl font-bold text-gray-900 mb-2 leading-none tracking-tight"
                style={{ fontFamily: 'Georgia, serif' }}
              >
                {storyContent.title}
              </h2>

              {/* SVG Underline */}
              <svg className="w-64 h-6 mb-6" viewBox="0 0 250 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M2 10C50 5, 100 15, 150 10C200 5, 230 12, 248 10" stroke="#111111" strokeWidth="2" strokeLinecap="round" fill="none"/>
              </svg>

              {/* Badge */}
              <span className="inline-block mb-4 text-xs uppercase tracking-widest text-neutral-500 font-semibold">
                {storyContent.badge}
              </span>

              {/* Description */}
              <p className="text-base text-gray-600 leading-relaxed mb-8 max-w-md">
                {storyContent.description}
              </p>

              {/* CTA Button */}
              <a
                href="/collection"
                className="inline-flex items-center gap-2 px-8 py-4 bg-gray-900 text-white font-medium text-sm uppercase tracking-wider transition-all duration-300 hover:bg-gray-800 hover:gap-3 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:ring-offset-2"
              >
                <span>Shop Collection</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* RIGHT SIDE: Images (Large + Small Overlapping) */}
          <div className="relative order-1 lg:order-2 flex justify-center lg:justify-end">
            <div className="relative">
              {/* Main Large Image - NO RADIUS */}
              <div
                className="relative overflow-hidden shadow-2xl"
                style={{
                  width: "450px",
                  height: "600px",
                }}
              >
                <img
                  src={storyContent.lifestyleImage}
                  alt="Model in latest editorial collection"
                  className="w-full h-full object-cover"
                  draggable={false}
                />
              </div>

              {/* Small Floating Image - Overlapping from Left-Top - NO RADIUS, WIDER */}
              <div
                className="absolute -left-32 top-16 z-20 shadow-2xl overflow-hidden animate-float"
                style={{
                  width: "350px",
                  height: "450px",
                }}
              >
                <img
                  src={storyContent.accentImage}
                  alt="Editorial fashion highlight"
                  className="w-full h-full object-cover"
                  draggable={false}
                />
              </div>

              {/* Decorative Element Behind - NO RADIUS */}
              <div className="absolute -bottom-6 -right-6 w-full h-full bg-gray-100 -z-10" />
            </div>
          </div>

        </div>

        {/* Bottom Decorative Divider */}
        <div className="mt-20 flex justify-center">
          <div className="h-px w-48 bg-gradient-to-r from-transparent via-gray-300 to-transparent" />
        </div>
      </div>

      {/* CSS Animation for floating effect */}
      <style>{`
        @keyframes float {
          0%, 100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-16px);
          }
        }
        
        .animate-float {
          animation: float 4s ease-in-out infinite;
        }
      `}</style>
    </section>
  );
};

export default LatestCollection;