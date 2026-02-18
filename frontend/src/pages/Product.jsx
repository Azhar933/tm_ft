import {useContext, useEffect, useMemo, useRef, useState} from "react";
import { useNavigate, useParams } from "react-router-dom";
import ShopContext from '../context/ShopContextInstance';
import { getProductImageArray, getPrimaryProductImage } from "../utils/productImages";
import usePageMetadata from "../hooks/usePageMetadata";
import RelatedProducts from "../components/RelatedProducts";

const DEFAULT_DELIVERY_RETURNS =
  "Delivery timelines and charges are shown at checkout.\n" +
  "Easy returns or exchange are available as per the store policy\n" +
  "(generally within 7 days of delivery).\n" +
  "For damaged or incorrect items, please raise a request within\n" +
  "24 hours with an unboxing video.";

const DEFAULT_PAYMENT_OPTIONS =
  "We support UPI, Debit/Credit Cards, Net Banking and Wallets.\n" +
  "Cash on Delivery is available on selected products and locations.\n" +
  "All payments are secure. Refunds, if applicable, are processed\n" +
  "to the original payment method.";

const NO_SIZE_CATEGORIES = new Set([
  "jewellery",
  "phone-cases",
  "mobile-cover",
  "accessories",
  "home-plastic",
]);

const Product = () => {
  const { productId } = useParams();
  const { productMap, ensureProductLoaded, currency, addToCart } = useContext(ShopContext);
  const navigate = useNavigate();

  const [productData, setProductData] = useState(() =>
    (productId && productMap?.get?.(String(productId))) || null
  );
  const [image, setImage] = useState("");
  const [size, setSize] = useState("");
  const [loading, setLoading] = useState(!productData);
  const [error, setError] = useState(null);
  const [showNotifyModal, setShowNotifyModal] = useState(false);
  const [notifyContact, setNotifyContact] = useState("");
  const [openAccordion, setOpenAccordion] = useState(null);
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
    const cached = productMap?.get?.(id);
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
  const isSizeRequired = useMemo(
    () => !NO_SIZE_CATEGORIES.has(categoryName),
    [categoryName]
  );

  const images = useMemo(() => getProductImageArray(productData), [productData]);
  const selectedImage = image || getPrimaryProductImage(productData);
  const availableSizes = useMemo(() => {
    const rawSizes = Array.isArray(productData?.sizes) ? productData.sizes : [];
    return rawSizes
      .map((s) => String(s).trim())
      .filter((s) => s.length > 0)
      .filter((s) => s.toLowerCase() !== "nosize");
  }, [productData?.sizes]);

  const effectiveSale = useMemo(() => {
    if (!productData) return undefined;
    const sale = productData.salePrice ?? productData.price;
    const saleNumber = Number(sale);
    return Number.isFinite(saleNumber) ? saleNumber : undefined;
  }, [productData]);
  const mrp = useMemo(() => {
    if (!productData) return undefined;
    const value = Number(productData.mrp);
    return Number.isFinite(value) ? value : undefined;
  }, [productData]);
  const hasDiscount = useMemo(() => {
    if (!Number.isFinite(mrp) || !Number.isFinite(effectiveSale)) return false;
    return mrp > effectiveSale;
  }, [mrp, effectiveSale]);
  const discountPercent = useMemo(() => {
    if (!hasDiscount || !Number.isFinite(mrp) || !Number.isFinite(effectiveSale)) return null;
    const percentage = Math.round(((mrp - effectiveSale) / mrp) * 100);
    return Number.isFinite(percentage) ? `${percentage}% OFF` : null;
  }, [hasDiscount, mrp, effectiveSale]);
  const showTaxInclusive = productData?.taxInclusive !== false;
  const isProductUnavailable = useMemo(() => {
    if (!productData) return false;
    const inactive = productData.isActive === false;
    const outOfStock = productData.status === "out_of_stock";
    const stockNumber = Number(productData.stock ?? productData.inventory);
    const noStock = Number.isFinite(stockNumber) && stockNumber <= 0;
    return inactive || outOfStock || noStock;
  }, [productData]);

  const completeTheLookIds = useMemo(() => {
    const list = Array.isArray(productData?.completeTheLook)
      ? productData.completeTheLook
      : [];
    const uniqueIds = new Set();
    list.forEach((entry) => {
      const lookId = String(entry?.productId?._id || entry?.productId || "").trim();
      if (lookId) uniqueIds.add(lookId);
    });
    return Array.from(uniqueIds);
  }, [productData?.completeTheLook]);

  useEffect(() => {
    if (completeTheLookIds.length === 0) return;
    const missing = completeTheLookIds.filter((id) => !productMap?.has?.(id));
    if (missing.length === 0) return;
    Promise.all(missing.map((id) => ensureProductLoaded(id))).catch((error) => {
      console.error("Failed to load complete-the-look products", error);
    });
  }, [completeTheLookIds, ensureProductLoaded, productMap]);

  const completeTheLookItems = useMemo(() => {
    if (completeTheLookIds.length === 0) return [];
    return completeTheLookIds
      .map((id) => ({
        id,
        product: productMap?.get?.(id) || null,
      }))
      .filter((entry) => entry.product);
  }, [completeTheLookIds, productMap]);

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
    const availability = isProductUnavailable
      ? 'https://schema.org/OutOfStock'
      : 'https://schema.org/InStock';
    const offer = Number.isFinite(price)
      ? {
          '@type': 'Offer',
          priceCurrency: 'INR',
          price,
          availability,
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
  }, [productData, isProductUnavailable]);

  usePageMetadata({
    title: productData?.name || "Product Details",
    description: metaDescription,
    keywords: `${productData?.name || "TinyMillion product"}, TinyMillion product details, buy online`,
    canonical: `/product/${productId}`,
    image: selectedImage,
    structuredData: productStructuredData,
  });

  const productDetailsText = productData?.description || "Product details will be updated soon.";
  const deliveryReturnsText = productData?.deliveryReturns || DEFAULT_DELIVERY_RETURNS;
  const paymentOptionsText = productData?.paymentOptions || DEFAULT_PAYMENT_OPTIONS;

  const toggleAccordion = (key) => {
    setOpenAccordion((prev) => (prev === key ? null : key));
  };

  if (loading) {
    return <div className="p-8">Loading product details...</div>;
  }

  if (error) {
    return (
      <div className="p-8">
        <p className="text-red-500 mb-4">{error}</p>
        <button
          type="button"
          onClick={() => navigate("/collection")}
          className="underline text-sm"
        >
          Browse other products
        </button>
      </div>
    );
  }

  if (!productData) {
    return <div className="p-8">Product unavailable.</div>;
  }

  const handleAddToCart = async () => {
    if (isSizeRequired && !size) {
      alert("Please select a size before adding to cart");
      return;
    }
    const sizeToSend = isSizeRequired ? size : undefined;
    try {
      await addToCart(productData?._id, sizeToSend, productData?.category);
      navigate("/cart");
    } catch (error) {
      console.error("Failed to add item to cart", error);
    }
  };

  const handleNotifySubmit = (event) => {
    event.preventDefault();
    const contact = notifyContact.trim();
    if (!contact) return;
    console.log({
      productId: productData?._id,
      selectedSize: size || null,
      contact,
    });
    setShowNotifyModal(false);
    setNotifyContact("");
  };

  return (
    <>
    <div className="border-t-2 pt-10">
        <div className="max-w-6xl mx-auto px-4">
          {/* Desktop: 2 columns; Mobile: stacked */}
          <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:gap-12">

        {/* LEFT: Thumbnails + main image */}
            <div className="w-full sm:w-1/2 flex gap-4">
              {/* Mobile: horizontal scroll; Desktop: vertical list */}
              <div className="flex gap-3 overflow-x-auto sm:flex-col sm:overflow-y-auto sm:max-h-[520px] pr-1 sm:w-24 w-20 flex-none">
                {images.map((img, idx) => (
                  <img
                    key={idx}
                    src={img}
                    onClick={() => setImage(img)}
                    alt={`${productData?.name || "Product"} thumbnail ${idx + 1}`}
                    loading="lazy"
                    decoding="async"
                    className="h-20 w-20 sm:h-24 sm:w-24 object-cover rounded cursor-pointer flex-none border"
                  />
                ))}
              </div>

          {selectedImage && (
                <div className="flex-1 overflow-hidden rounded">
                  <img
                    src={selectedImage}
                    alt={productData?.name || "Product"}
                    loading="eager"
                    decoding="async"
                    className="w-full aspect-[3/4] object-cover"
                  />
                </div>
              )}
            </div>

          {/* RIGHT: Info */}
            <div className="w-full sm:w-1/2">
              {/* Info */}
              <h1 className="font-medium text-2xl mt-2">{productData?.name || 'Product'}</h1>
              {hasDiscount && Number.isFinite(effectiveSale) ? (
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <p className="text-3xl font-medium">
                    {currency}
                    {effectiveSale}
                  </p>
                  {Number.isFinite(mrp) && (
                    <p className="text-base text-gray-500 line-through">
                      {currency}
                      {mrp}
                    </p>
                  )}
                  {discountPercent && (
                    <span className="text-sm font-medium text-green-600">
                      {discountPercent}
                    </span>
                  )}
                  {showTaxInclusive && (
                    <span className="text-sm text-gray-500">Inclusive of all taxes</span>
                  )}
                </div>
              ) : (
                <p className="mt-5 text-3xl font-medium">
                  {currency}
                  {productData?.price ?? ''}
                </p>
              )}

              {/* Sizes (hidden for no-size categories) */}
              {isSizeRequired && !isProductUnavailable && (
                <div className="flex flex-col gap-4 my-8">
                  <p>Select Size</p>
                  {availableSizes.length > 0 ? (
                    <div className="flex gap-2">
                      {availableSizes.map((s, i) => (
                        <button
                          key={i}
                          onClick={() => setSize(s)}
                          className={`border py-2 px-4 bg-gray-100 ${s === size ? "border-orange-500" : ""}`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500">Size options unavailable.</p>
                  )}
                </div>
              )}
              {isProductUnavailable && (
                <div className="mt-6 flex flex-col gap-2">
                  <p className="text-sm text-gray-600">This product is currently unavailable</p>
                  <button
                    type="button"
                    onClick={() => setShowNotifyModal(true)}
                    className="text-sm text-blue-600 underline w-fit"
                  >
                    Notify me when product is back in stock
                  </button>
                </div>
              )}

              <button
                onClick={handleAddToCart}
                disabled={isProductUnavailable}
                className="bg-black text-white px-8 py-3 text-sm active:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                ADD TO CART
              </button>

              <div className="mt-8 sm:w-4/5 border-t">
                <button
                  type="button"
                  onClick={() => toggleAccordion("details")}
                  className="w-full flex items-center justify-between py-4 text-sm font-medium"
                >
                  <span>Product Details</span>
                  <span>{openAccordion === "details" ? "▼" : "▶"}</span>
                </button>
                {openAccordion === "details" && (
                  <p className="text-sm text-gray-500 pb-4 whitespace-pre-line">
                    {productDetailsText}
                  </p>
                )}
              </div>

              <div className="sm:w-4/5 border-t">
                <button
                  type="button"
                  onClick={() => toggleAccordion("delivery")}
                  className="w-full flex items-center justify-between py-4 text-sm font-medium"
                >
                  <span>Delivery & Returns</span>
                  <span>{openAccordion === "delivery" ? "▼" : "▶"}</span>
                </button>
                {openAccordion === "delivery" && (
                  <p className="text-sm text-gray-500 pb-4 whitespace-pre-line">
                    {deliveryReturnsText}
                  </p>
                )}
              </div>

              <div className="sm:w-4/5 border-t border-b">
                <button
                  type="button"
                  onClick={() => toggleAccordion("payment")}
                  className="w-full flex items-center justify-between py-4 text-sm font-medium"
                >
                  <span>Payment Options</span>
                  <span>{openAccordion === "payment" ? "▼" : "▶"}</span>
                </button>
                {openAccordion === "payment" && (
                  <p className="text-sm text-gray-500 pb-4 whitespace-pre-line">
                    {paymentOptionsText}
                  </p>
                )}
              </div>
            </div>

          </div>
        </div>

      </div>
      {completeTheLookItems.length > 0 && (
        <div className="max-w-6xl mx-auto px-4 mt-12">
          <h2 className="text-xl font-medium mb-4">Complete the Look</h2>
          <div className="flex gap-4 overflow-x-auto pb-4">
            {completeTheLookItems.map(({ id, product }) => {
              const itemImage = getPrimaryProductImage(product) || getProductImageArray(product)[0];
              const itemPrice = product?.salePrice ?? product?.price;
              return (
                <div
                  key={id}
                  className="min-w-[200px] border rounded p-3 flex flex-col gap-2"
                >
                  {itemImage ? (
                    <img
                      src={itemImage}
                      alt={product?.name || "Product"}
                      className="w-full aspect-[3/4] object-cover rounded"
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <div className="w-full aspect-[3/4] bg-gray-100 flex items-center justify-center text-sm text-gray-500">
                      No image
                    </div>
                  )}
                  <p className="text-sm font-medium">{product?.name || "Product"}</p>
                  <p className="text-sm text-gray-700">
                    {currency}
                    {itemPrice ?? ""}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      navigate(`/product/${id}`);
                      window.scrollTo(0, 0);
                    }}
                    className="text-sm text-blue-600 underline w-fit"
                  >
                    View Product
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {showNotifyModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-medium">Notify me when available</h2>
              <button
                type="button"
                onClick={() => setShowNotifyModal(false)}
                className="text-sm text-gray-500"
              >
                Close
              </button>
            </div>
            <form onSubmit={handleNotifySubmit} className="flex flex-col gap-4">
              <label className="text-sm text-gray-600">
                Phone or Email
                <input
                  type="text"
                  value={notifyContact}
                  onChange={(event) => setNotifyContact(event.target.value)}
                  className="mt-2 w-full border rounded px-3 py-2"
                  placeholder="Enter phone or email"
                />
              </label>
              <button
                type="submit"
                className="bg-black text-white px-4 py-2 text-sm"
              >
                Submit
              </button>
            </form>
          </div>
        </div>
      )}
    <RelatedProducts
        category={productData?.category}
        subCategory={productData?.subCategory}
        currentProductId={productData?._id}
      />
    </>
  );
};

export default Product;
