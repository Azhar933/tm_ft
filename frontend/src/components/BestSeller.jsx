import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import ShopContext from '../context/ShopContextInstance';
import Title from './Title';
import { getPrimaryProductImage } from '../utils/productImages';

const BestSellerItem = ({ id, image, name, price, category }) => {
  const { currency } = useContext(ShopContext);

  return (
    <Link
      onClick={() => window.scrollTo(0, 0)}
      to={`/product/${id}`}
      className="group/card relative min-w-[50%] snap-start border border-[#e1e1e1] bg-white text-gray-700 -ml-px first:ml-0 transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-lg md:min-w-[25%]"
    >
      {/* IMAGE AREA */}
      <div className="relative aspect-square flex items-center justify-center overflow-hidden bg-white">
        {image ? (
          <img
            src={image}
            alt={name || 'Product'}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm text-gray-400">
            No image
          </div>
        )}

        {/* QUICK SHOP */}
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

        {/* COLORS */}
        <div className="mt-3 flex justify-center gap-2 items-center">
          <span className="h-4 w-4 rounded-full border-2 border-gray-300 bg-white shadow-sm cursor-pointer transition-all duration-200 hover:scale-125 hover:border-black hover:shadow-md" />
          <span className="h-4 w-4 rounded-full border-2 border-gray-300 bg-gray-400 shadow-sm cursor-pointer transition-all duration-200 hover:scale-125 hover:border-black hover:shadow-md" />
          <span className="h-4 w-4 rounded-full border-2 border-gray-300 bg-gray-700 shadow-sm cursor-pointer transition-all duration-200 hover:scale-125 hover:border-black hover:shadow-md" />
          <span className="text-xs text-gray-400 ml-0.5">+3</span>
        </div>

        {/* SIZES */}
        <div className="mt-3 flex justify-center gap-2 text-[11px] text-gray-500">
          {['L', 'M', 'S', 'XL'].map((size) => (
            <span
              key={size}
              className="flex h-6 w-6 items-center justify-center border border-gray-300 uppercase transition-all duration-200 hover:border-black hover:-translate-y-0.5 hover:shadow-sm cursor-pointer"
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

const BestSeller = () => {
  const { products, productPagination, loadNextProductsPage } = useContext(ShopContext);
  const [bestSeller, setBestSeller] = useState([]);
  const carouselRef = useRef(null);

  useEffect(() => {
    const bestProduct = products.filter((item) => item.bestseller);
    setBestSeller(bestProduct.slice(0, 8));
  }, [products]);

  useEffect(() => {
    if (!productPagination?.hasMore) return;
    if (bestSeller.length >= 8) return;
    loadNextProductsPage();
  }, [bestSeller.length, productPagination?.hasMore, loadNextProductsPage]);

  const scrollCarousel = useCallback((direction) => {
    if (!carouselRef.current) return;
    const itemWidth = carouselRef.current.firstElementChild?.clientWidth || 0;
    const scrollAmount = itemWidth || 300;
    carouselRef.current.scrollBy({ left: direction * scrollAmount, behavior: 'smooth' });
  }, []);

  return (
    <div className="my-16 font-jost">
      <div className="text-center text-3xl py-8">
        <Title text1={'BEST'} text2={'SELLERS'} />
        <p className="w-3/4 m-auto text-xs sm:text-sm md:text-base text-gray-600">
          Discover the newest styles and trends curated by TinyMillion - where fashion meets individuality.
        </p>
      </div>

      {/* Carousel Container */}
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
          {bestSeller.map((item, index) => {
            const firstImg = getPrimaryProductImage(item);
            return (
              <BestSellerItem
                key={index}
                id={item._id}
                name={item.name}
                image={firstImg}
                price={item.price}
                category={item.category}
              />
            );
          })}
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
    </div>
  );
};

export default BestSeller;