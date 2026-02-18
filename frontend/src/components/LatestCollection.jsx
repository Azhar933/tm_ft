import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import ShopContext from '../context/ShopContextInstance';
import { getProductImageArray } from '../utils/productImages';

const MostPurchasedItem = ({ id, image, name, price, category }) => {
  const { currency } = useContext(ShopContext);

  const normalizedImages = useMemo(
    () => getProductImageArray({ images: image, image }),
    [image]
  );

  const imgSrc = normalizedImages.length > 0 ? normalizedImages[0] : '';

  return (
    <Link
      onClick={() => window.scrollTo(0, 0)}
      to={`/product/${id}`}
      className="group/card relative min-w-[50%] snap-start border border-[#e1e1e1] bg-white text-gray-700 -ml-px first:ml-0 transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-lg md:min-w-[25%]"
    >
      {/* IMAGE AREA */}
      <div className="relative flex items-center justify-center overflow-hidden bg-white px-6 py-8">
        {imgSrc ? (
          <img
            src={imgSrc}
            alt={name || 'Product'}
            loading="lazy"
            decoding="async"
            className="h-64 w-full object-contain"
          />
        ) : (
          <div className="flex h-64 w-full items-center justify-center text-sm text-gray-400">
            No image
          </div>
        )}

        {/* QUICK SHOP (sirf isi card pe hover par) */}
        <div className="absolute left-4 right-4 bottom-4 flex justify-center opacity-0 translate-y-2 transition-all duration-200 ease-out group-hover/card:opacity-100 group-hover/card:translate-y-0">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              console.log('Quick shop:', id);
            }}
            className="pointer-events-auto flex w-full items-center justify-center gap-2 rounded-sm bg-black/95 px-6 py-3 text-[13px] font-medium text-white transition-colors duration-200 hover:bg-black"
          >
            <span aria-hidden="true">👁</span> Quick shop
          </button>
        </div>
      </div>

      {/* DETAILS */}
      <div className="border-t border-[#e1e1e1] px-6 pb-2 pt-4 text-center">
        <p className="text-[12px] uppercase tracking-wide text-[#777777]">
          {category || 'Accessories'}
        </p>
        <p className="mt-2 text-[15.96px] font-medium text-[#111111]">
          {name || 'Product'}
        </p>
        <p className="mt-1 text-[15px] font-normal text-[#777777]">
          {currency}
          {price ?? ''}
        </p>

        <div className="mt-3 flex justify-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full border border-gray-300 bg-gray-200" />
          <span className="h-2.5 w-2.5 rounded-full border border-gray-300 bg-gray-400" />
          <span className="h-2.5 w-2.5 rounded-full border border-gray-300 bg-gray-600" />
          <span className="text-xs text-gray-400">+3</span>
        </div>

        <div className="mt-3 flex justify-center gap-2 text-[11px] text-gray-500">
          {['L', 'M', 'S', 'XL'].map((size) => (
            <span
              key={size}
              className="flex h-6 w-6 items-center justify-center border border-gray-300 uppercase"
            >
              {size}
            </span>
          ))}
          <span className="flex h-6 w-6 items-center justify-center border border-gray-200 text-gray-400">
            +1
          </span>
        </div>
      </div>
    </Link>
  );
};

const LatestCollection = () => {
  const { products, productPagination, loadNextProductsPage } = useContext(ShopContext);
  const [latestProducts, setLatestProducts] = useState([]);
  const carouselRef = useRef(null);

  useEffect(() => {
    setLatestProducts(products.slice(0, 10));
  }, [products]);

  useEffect(() => {
    if (!productPagination?.hasMore) return;
    if (products.length >= 10) return;
    loadNextProductsPage();
  }, [products.length, productPagination?.hasMore, loadNextProductsPage]);

  const scrollCarousel = useCallback((direction) => {
    if (!carouselRef.current) return;
    const itemWidth = carouselRef.current.firstElementChild?.clientWidth || 0;
    const scrollAmount = itemWidth || 300;
    carouselRef.current.scrollBy({ left: direction * scrollAmount, behavior: 'smooth' });
  }, []);

  return (
    <section className="my-16 font-jost">
      <div className="text-center">
        <h2 className="text-[34px] font-medium leading-[40.8px] text-[#111111]">
          <span className="relative inline-block px-1">
            Most
            <svg
              className="absolute left-0 top-1/2 h-full w-full -translate-y-1/2"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 500 150"
              preserveAspectRatio="none"
            >
              <path
                d="M385.6 48.191C347.6 37.191 298.601 33.0304 250.929 32.1983C115.64 29.8368 5.59529 49.1857 5.13745 75.4152C4.67962 101.645 112.811 117.829 248.1 120.191C383.389 122.552 494.605 110.196 495.063 83.9669C495.063 61.691 416.806 41.878 361.1 32.1983"
                fill="none"
                stroke="#111111"
                strokeWidth="4"
              />
            </svg>
          </span>
          <span className="ml-2">Purchased</span>
        </h2>

        <p className="mx-auto mt-4 max-w-2xl text-sm text-[#777777]">
          We know how hard it is to get the size, color and even the garment right in fashion demo.
        </p>
      </div>

      {/* ✅ Named group for carousel hover (sirf arrows) */}
      <div className="group/carousel relative mt-10">
        {/* LEFT ARROW */}
        <button
          type="button"
          aria-label="Previous products"
          onClick={() => scrollCarousel(-1)}
          className="absolute left-0 top-1/2 z-10 hidden h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-gray-200 bg-white/80 text-gray-500 opacity-0 shadow-sm transition-all duration-200 hover:scale-105 hover:bg-black hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 group-hover/carousel:opacity-100 group-hover/carousel:pointer-events-auto pointer-events-none md:flex"
        >
          <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M10 19l-7-7 7-7" />
          <path d="M3 12h18" />
        </svg>

        </button>

        {/* SCROLL AREA */}
        <div
        ref={carouselRef}
        className="relative flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
          {latestProducts.slice(0, 8).map((item) => (
            <MostPurchasedItem
              key={item._id}
              id={item._id}
              image={getProductImageArray(item)}
              name={item.name}
              price={item.price}
              category={item.category}
            />
          ))}
        </div>

        {/* RIGHT ARROW */}
        <button
          type="button"
          aria-label="Next products"
          onClick={() => scrollCarousel(1)}
          className="absolute right-0 top-1/2 z-10 hidden h-10 w-10 translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-gray-200 bg-white/80 text-gray-500 opacity-0 shadow-sm transition-all duration-200 hover:scale-105 hover:bg-black hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 group-hover/carousel:opacity-100 group-hover/carousel:pointer-events-auto pointer-events-none md:flex"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          > 
            <path d="M14 5l7 7-7 7" />
            <path d="M21 12H3" />
          </svg>
        </button>
      </div>

      <div className="mt-10 flex justify-center">
        <button className="flex items-center gap-3 bg-[#3c3c3c] px-10 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-white">
          Go To Store <span aria-hidden="true">→</span>
        </button>
      </div>
    </section>
  );
};

export default LatestCollection;
