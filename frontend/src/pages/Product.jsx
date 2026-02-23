import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ShopContext from '../context/ShopContextInstance';
import { getProductImageArray, getPrimaryProductImage } from "../utils/productImages";
import usePageMetadata from "../hooks/usePageMetadata";
import { assets } from '../assets/assets';
import { Heart, Tag, Truck, CreditCard, ArrowRight } from 'lucide-react';

const Product = () => {
  const { productId } = useParams();
  const { productMap, ensureProductLoaded, currency, addToCart } = useContext(ShopContext);
  const navigate = useNavigate();

  const [productData, setProductData] = useState(() =>
    (productId && productMap?.get(String(productId))) || null
  );
  const [image, setImage] = useState("");
  const [size, setSize] = useState("");
  const [loading, setLoading] = useState(!productData);
  const [error, setError] = useState(null);
  const [activeAccordion, setActiveAccordion] = useState(null);

  const pendingRequestRef = useRef(null);

  useEffect(() => {
    setSize("");
  }, [productId]);

  useEffect(() => {
    if (!productId) {
      setProductData(null);
      setImage("");
      setLoading(false);
      setError("Invalid product");
      return;
    }

    const id = String(productId);
    const cached = productMap?.get(id);
    if (cached) {
      setProductData(cached);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    const loadProduct = async () => {
      try {
        if (pendingRequestRef.current) {
          await pendingRequestRef.current;
          return;
        }
        const promise = ensureProductLoaded(id);
        pendingRequestRef.current = promise;
        const result = await promise;
        if (!result) {
          setError("Product not found.");
          setProductData(null);
          return;
        }
        setProductData(result);
        setError(null);
      } catch (err) {
        console.error("Failed to load product", err);
        setError(err?.message || "Failed to load product.");
        setProductData(null);
      } finally {
        pendingRequestRef.current = null;
        setLoading(false);
      }
    };

    loadProduct();
  }, [productId, productMap, ensureProductLoaded]);

  useEffect(() => {
    if (!productData) {
      setImage("");
      return;
    }
    const imgs = getProductImageArray(productData);
    setImage((prev) => {
      if (prev && imgs.includes(prev)) {
        return prev;
      }
      return imgs[0] || "";
    });
  }, [productData]);

  const categoryName = useMemo(
    () => String(productData?.category || "").trim().toLowerCase(),
    [productData?.category]
  );
  const isJewellery = useMemo(
    () => ["jewellery", "jewelry", "jewelery"].includes(categoryName),
    [categoryName]
  );

  const images = useMemo(() => getProductImageArray(productData), [productData]);
  const selectedImage = image || getPrimaryProductImage(productData);
  const availableSizes = useMemo(() => {
    if (!Array.isArray(productData?.sizes)) return [];
    return productData.sizes.filter((s) => typeof s === "string" && s.trim().length > 0);
  }, [productData?.sizes]);

  const metaDescription = useMemo(() => {
    if (productData?.description) {
      return productData.description;
    }
    if (productData?.name) {
      return `Shop ${productData.name} online from TinyMillion.`;
    }
    return "Explore product details from TinyMillion.";
  }, [productData]);

  const productStructuredData = useMemo(() => {
    if (!productData) return undefined;
    const price = Number(productData.price);
    const offer = Number.isFinite(price)
      ? {
        '@type': 'Offer',
        priceCurrency: 'INR',
        price,
        availability: 'https://schema.org/InStock',
      }
      : undefined;

    return ({ absoluteCanonical, pageDescription, absoluteImage }) => [
      {
        '@context': 'https://schema.org',
        '@type': 'Product',
        '@id': `${absoluteCanonical}#product`,
        url: absoluteCanonical,
        name: productData.name || 'TinyMillion Product',
        description: pageDescription,
        image: absoluteImage,
        category: productData.category,
        brand: 'TinyMillion',
        offers: offer,
      },
    ];
  }, [productData]);

  usePageMetadata({
    title: productData?.name || "Product Details",
    description: metaDescription,
    keywords: `${productData?.name || "TinyMillion product"}, TinyMillion product details, buy online`,
    canonical: `/product/${productId}`,
    image: selectedImage,
    structuredData: productStructuredData,
  });

  const toggleAccordion = (key) => {
    setActiveAccordion(prev => prev === key ? null : key);
  };

  if (loading) {
    return <div className="p-8 text-center text-gray-500">Loading...</div>;
  }

  if (error) {
    return (
      <div className="p-8 text-center">
        <p className="text-red-500 mb-4">{error}</p>
        <button
          type="button"
          onClick={() => navigate("/collection")}
          className="uppercase tracking-wide underline text-sm hover:text-gray-700"
        >
          View Collection
        </button>
      </div>
    );
  }

  if (!productData) {
    return <div className="p-8 text-center">Product unavailable.</div>;
  }

  const handleAddToCart = () => {
    if (!isJewellery && !size) {
      alert("Please select a size before adding to cart");
      return;
    }
    const sizeToSend = isJewellery ? undefined : size;
    navigate(`/select-design/${productData?._id}`, { state: { size: sizeToSend, category: productData?.category, image: selectedImage } });
  };

  return (
    <div className="border-t border-gray-200 pt-10 transition-opacity ease-in duration-500 opacity-100">
      {/* Container - Max Width specifically for this refined look */}
      <div className="flex flex-col gap-12 sm:gap-12 sm:flex-row max-w-7xl mx-auto px-4 sm:px-0">

        {/* --- LEFT COLUMN: IMAGES --- */}
        <div className="flex-1 flex flex-col-reverse sm:flex-row gap-3">
          {/* Thumbnails */}
          <div className="flex sm:flex-col overflow-x-auto sm:overflow-y-auto justify-between sm:justify-start sm:w-[15%] w-full gap-2 py-2 sm:py-0 scrollbar-hide">
            {images.map((img, idx) => (
              <img
                key={idx}
                src={img}
                onClick={() => setImage(img)}
                alt="thumbnail"
                className={`w-[24%] sm:w-full sm:h-auto h-24 object-cover cursor-pointer border ${img === selectedImage ? 'border-gray-500' : 'border-transparent'} hover:opacity-80 transition-all duration-200`}
              />
            ))}
          </div>

          {/* Main Image */}
          <div className="w-full sm:w-[85%] relative group">
            <img
              src={selectedImage}
              alt={productData.name}
              className="w-full h-auto object-cover bg-gray-50"
            />
            {/* Complete The Look Overlay Button */}
            <button className="absolute bottom-6 left-6 bg-white/90 backdrop-blur-sm px-6 py-3 rounded-full shadow-lg flex items-center gap-3 transition-transform hover:scale-105 active:scale-95 z-10 group-hover:opacity-100 transition-opacity duration-300">
              <span className="text-[10px] font-bold tracking-[0.2em] text-gray-900 uppercase">Complete the look</span>
              <img src={assets.dropdown_icon} className="h-3 w-3 -rotate-90 opacity-60" alt="" />
            </button>
          </div>
        </div>


        {/* --- RIGHT COLUMN: DETAILS --- */}
        <div className="flex-1 sm:max-w-md mt-2 sm:mt-0 sm:pr-8">

          {/* Breadcrumb / Category */}
          <div className="text-xs text-gray-500 tracking-widest uppercase mb-4">
            MEN / CLOTHING / {productData?.subCategory || productData?.category} / {productData?.name}
          </div>

          {/* Title and Wishlist */}
          <div className="flex justify-between items-start mb-2">
            <h1 className="text-3xl sm:text-4xl text-gray-900 prata-regular leading-tight flex-1 pr-4">
              {productData?.name}
            </h1>
            <button className="p-2 hover:bg-gray-100 rounded-full transition-colors group">
              <Heart size={24} className="text-gray-900 group-hover:scale-110 transition-transform" strokeWidth={1.5} />
            </button>
          </div>

          {/* Brand / Subtitle */}
          <p className="text-sm text-gray-500 mb-6 font-medium tracking-wide">
            TinyMillion Exclusive
          </p>

          {/* Price */}
          <div className="mb-8">
            <p className="text-[10px] font-bold text-gray-600 uppercase tracking-widest mb-1">MRP, incl. of all taxes</p>
            <p className="text-xl font-medium text-gray-900">
              ₹ {productData?.price}{Number.isInteger(Number(productData?.price)) ? '.00' : ''}
            </p>
          </div>

          {/* Color - Static for now or deduced from product data if available */}
          <div className="mb-6">
            <p className="text-xs font-bold uppercase tracking-widest text-gray-700 mb-2">Color</p>
            {/* Fallback color circle since we might not have dynamic colors yet */}
            <div className="w-8 h-8 rounded-full border border-gray-300 bg-gray-200" title="Default"></div>
          </div>

          {/* Size Selector */}
          {!isJewellery && (
            <div className="mb-8">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-4">
                  <span className="text-sm font-bold text-[#001f3f] tracking-wide">SIZE:</span>
                  <button className="text-sm text-gray-500 hover:text-gray-800 flex items-center gap-1 transition-colors">
                    {/* Placeholder for ruler icon if not available in assets, standard unicode or just text */}
                    <span className="text-xs opacity-70">📏</span>
                    Size Chart
                  </button>
                </div>
              </div>

              <div className="flex gap-4">
                {['XS', 'S', 'M', 'L', 'XL', 'XXL'].map((s) => (
                  <button
                    key={s}
                    onClick={() => setSize(s)}
                    className={`w-16 h-10 rounded-md flex items-center justify-center text-sm font-medium transition-all duration-200 uppercase border
                          ${s === size
                        ? 'bg-white border-[#001f3f] text-[#001f3f] ring-1 ring-[#001f3f]'
                        : 'bg-white border-gray-300 text-gray-700 hover:border-gray-400'
                      }
                        `}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Add to Bag Button */}
          <button
            onClick={handleAddToCart}
            className="w-full bg-[#001f3f] text-white py-4 text-xs font-bold uppercase tracking-[0.2em] hover:bg-gray-800 transition-colors duration-300 mb-6"
          >
            Add To Bag
          </button>

          <div className="mb-10 text-[10px] uppercase tracking-widest font-bold text-gray-700 flex items-center gap-2">
            <span className="w-4 h-4 rounded-full border border-gray-400 flex items-center justify-center text-[8px]">🚚</span>
            Free Standard Delivery on All Orders
          </div>

          {/* Description */}
          <div className="text-sm text-gray-700 leading-relaxed mb-8 font-light">
            {productData?.description}
          </div>

          {/* Accordions */}
          <div className="border-t border-gray-200">
            {/* Product Details Section */}
            <div className="border-b border-gray-200">
              <button
                onClick={() => toggleAccordion('details')}
                className="w-full py-4 flex justify-between items-center text-xs font-bold uppercase tracking-widest text-gray-600 hover:text-black group"
              >
                <div className="flex items-center gap-3">
                  <Tag size={16} className="text-gray-400 group-hover:text-black transition-colors" />
                  Product Details
                </div>
                <ArrowRight
                  size={16}
                  className={`text-gray-400 transition-transform duration-300 ${activeAccordion === 'details' ? 'rotate-90' : ''}`}
                />
              </button>
              {activeAccordion === 'details' && (
                <div className="pb-4 pl-7 text-xs text-gray-600 leading-relaxed">
                  <ul className="list-disc pl-5 space-y-1">
                    <li>Material: Premium Cotton Blend</li>
                    <li>Fit: Regular Fit</li>
                    <li>Style: Casual / luxury</li>
                    <li>Machine washable</li>
                  </ul>
                </div>
              )}
            </div>

            {/* Delivery Section */}
            <div className="border-b border-gray-200">
              <button
                onClick={() => toggleAccordion('delivery')}
                className="w-full py-4 flex justify-between items-center text-xs font-bold uppercase tracking-widest text-gray-600 hover:text-black group"
              >
                <div className="flex items-center gap-3">
                  <Truck size={16} className="text-gray-400 group-hover:text-black transition-colors" />
                  Delivery & Returns
                </div>
                <ArrowRight
                  size={16}
                  className={`text-gray-400 transition-transform duration-300 ${activeAccordion === 'delivery' ? 'rotate-90' : ''}`}
                />
              </button>
              {activeAccordion === 'delivery' && (
                <div className="pb-4 pl-7 text-xs text-gray-600 leading-relaxed">
                  <p className="mb-2">Free standard delivery on all orders.</p>
                  <p>Returns accepted within 30 days of purchase. Items must be in original condition with tags attached.</p>
                </div>
              )}
            </div>

            {/* Payment Options Section */}
            <div className="border-b border-gray-200">
              <button
                onClick={() => toggleAccordion('payment')}
                className="w-full py-4 flex justify-between items-center text-xs font-bold uppercase tracking-widest text-gray-600 hover:text-black group"
              >
                <div className="flex items-center gap-3">
                  <CreditCard size={16} className="text-gray-400 group-hover:text-black transition-colors" />
                  Payment Options
                </div>
                <ArrowRight
                  size={16}
                  className={`text-gray-400 transition-transform duration-300 ${activeAccordion === 'payment' ? 'rotate-90' : ''}`}
                />
              </button>
              {activeAccordion === 'payment' && (
                <div className="pb-4 pl-7 text-xs text-gray-600 leading-relaxed">
                  <div className="flex gap-4 items-center flex-wrap pt-2">
                    <img src={assets.razorpay_logo} alt="Razorpay" className="h-6 object-contain" />
                    <img src={assets.stripe_logo} alt="Stripe" className="h-6 object-contain" />
                  </div>
                  <p className="mt-2 text-gray-500">Cash on Delivery available.</p>
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default Product;