import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import ShopContext from "../context/ShopContextInstance";
import Title from "../components/Title";
import api, { fetchParentOrderById, fetchParentOrders } from "../lib/api";
import usePageMetadata from "../hooks/usePageMetadata";
import { getPrimaryProductImage } from "../utils/productImages";

const Orders = () => {
  const { isAuthenticated, currency, ensureProductLoaded, productMap } = useContext(ShopContext);
  const [parentOrders, setParentOrders] = useState([]);
  const [orderDetails, setOrderDetails] = useState({});
  const [legacyItems, setLegacyItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resolvedImages, setResolvedImages] = useState({});
  const [expandedTimelines, setExpandedTimelines] = useState({});
  
  const normaliseParentOrder = (record = {}) => ({
    ...record,
    storeOrders: Array.isArray(record.storeOrders) ? record.storeOrders : [],
  });
  
  const formatParentStatus = (status = "") => {
    switch ((status || "").toLowerCase()) {
      case "completed":
        return "Delivered";
      case "partially_shipped":
        return "Shipped";
      case "cancelled":
        return "Cancelled";
      case "processing":
      default:
        return "Processing";
    }
  };

  const formatTimelineStatus = (value = "") => {
    const safe = String(value || "").trim();
    if (!safe) return "Update";
    return safe
      .replace(/_/g, " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());
  };

  const parentPillClass = (statusLabel) => {
    if (statusLabel === "Delivered") return "bg-green-100 text-green-700";
    if (statusLabel === "Cancelled") return "bg-red-100 text-red-700";
    if (statusLabel === "Shipped") return "bg-blue-100 text-blue-700";
    return "bg-yellow-100 text-yellow-700";
  };

  const toggleTimeline = (storeOrderId) => {
    setExpandedTimelines((prev) => ({
      ...prev,
      [storeOrderId]: !prev[storeOrderId],
    }));
  };

  const loadLegacyOrders = useCallback(async () => {
    try {
      const { data } = await api.post("/api/order/userorders");
      if (data.success) {
        const allItems = [];
        (data.orders || []).forEach((order) => {
          const items = Array.isArray(order.cartItems) && order.cartItems.length ? order.cartItems : order.items || [];
          items.forEach((item) => {
            const storeName = order?.miniStoreId?.displayName || item?.storeId?.displayName || "";
            allItems.push({
              ...item,
              status: order.status,
              payment: order.payment,
              paymentMethod: order.paymentMethod,
              date: order.date,
              trackingId: order.trackingId,
              trackingProvider: order.trackingProvider,
              shippedAt: order.shippedAt,
              deliveredAt: order.deliveredAt,
              storeName,
            });
          });
        });
        setLegacyItems(allItems.reverse());
      }
    } catch (err) {
      console.error("loadLegacyOrders failed", err);
    }
  }, []);

  const loadParentOrders = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError("");
    try {
      const { data } = await fetchParentOrders();
      const orders = data?.orders || data?.data?.orders || [];
      setParentOrders(orders.map(normaliseParentOrder));
      if (!orders.length) {
        await loadLegacyOrders();
      }
    } catch (err) {
      console.error("loadParentOrders failed", err);
      setError("Unable to load your orders right now.");
      await loadLegacyOrders();
    } finally {
      setLoading(false);
    }
  }, [loadLegacyOrders, isAuthenticated]);

  const loadParentOrderDetail = useCallback(
    async (parentOrderId) => {
      try {
        const { data } = await fetchParentOrderById(parentOrderId);
        const order = data?.order || data?.data?.order;
        if (order?._id) {
          setOrderDetails((prev) => ({ ...prev, [order._id]: normaliseParentOrder(order) }));
        }
      } catch (err) {
        console.error("loadParentOrderDetail failed", err);
      }
    },
    []
  );

  useEffect(() => {
    loadParentOrders();
  }, [loadParentOrders]);

  const aggregatedItems = useMemo(() => {
    const items = [];
    if (parentOrders.length) {
      parentOrders.forEach((parent) => {
        const detail = orderDetails[parent._id] || parent;
        (detail.storeOrders || []).forEach((storeOrder) => {
          (storeOrder.items || []).forEach((item) => {
            items.push({
              ...item,
              parentStatus: detail.status,
              parentCreatedAt: detail.createdAt || detail.date,
              storeStatus: storeOrder.status,
              trackingId: storeOrder.trackingId,
              trackingProvider: storeOrder.trackingProvider,
              shippedAt: storeOrder.shippedAt,
              deliveredAt: storeOrder.deliveredAt,
              storeName: storeOrder?.miniStoreId?.displayName || "",
            });
          });
        });
      });
    } else {
      return legacyItems;
    }
    return items;
  }, [legacyItems, orderDetails, parentOrders]);
  
  useEffect(() => {
    const missing = new Set();
    const updates = {};
    let hasImmediateUpdates = false;

    aggregatedItems.forEach((item) => {
      const pid = String(item.product || item.productId || item._id || "");
      if (!pid) return;

      const storedImage = typeof item.image === "string" && item.image.trim();
      if (storedImage) {
        if (resolvedImages[pid] !== storedImage) {
          updates[pid] = storedImage;
          hasImmediateUpdates = true;
        }
        return;
      }

      const cachedProduct = productMap.get(pid);
      const cachedImage = getPrimaryProductImage(cachedProduct);
      if (cachedImage) {
        if (resolvedImages[pid] !== cachedImage) {
          updates[pid] = cachedImage;
          hasImmediateUpdates = true;
        }
        return;
      }

      if (!resolvedImages[pid]) {
        missing.add(pid);
      }
    });

    if (hasImmediateUpdates) {
      setResolvedImages((prev) => ({ ...prev, ...updates }));
    }

    if (!missing.size) return;

    let cancelled = false;
    (async () => {
      const results = await Promise.all(
        Array.from(missing).map(async (pid) => {
          try {
            const product = await ensureProductLoaded(pid);
            return [pid, getPrimaryProductImage(product)];
          } catch (error) {
            console.error("Failed to load product for order", pid, error);
            return [pid, null];
          }
        })
      );
      if (cancelled) return;
      setResolvedImages((prev) => {
        let changed = false;
        const next = { ...prev };
        results.forEach(([pid, image]) => {
          if (pid && image && next[pid] !== image) {
            next[pid] = image;
            changed = true;
          }
        });
        return changed ? next : prev;
      });
    })();

    return () => {
      cancelled = true;
    };
  }, [aggregatedItems, ensureProductLoaded, productMap, resolvedImages]);

  const ordersStructuredData = useMemo(
    () =>
      ({ absoluteCanonical, baseTitle, pageDescription }) => [
        {
          '@context': 'https://schema.org',
          '@type': 'ProfilePage',
          '@id': `${absoluteCanonical}#orders`,
          url: absoluteCanonical,
          name: baseTitle,
          description: pageDescription,
          mainEntity: {
            '@type': 'ItemList',
            numberOfItems: aggregatedItems.length,
          },
        },
      ],
    [aggregatedItems.length]
  );

  usePageMetadata({
    title: 'Your TinyMillion Orders',
    description: 'Track TinyMillion purchases, check fulfilment statuses, and revisit past order details in one place.',
    keywords: 'TinyMillion orders, track shipment, order history',
    canonical: '/orders',
    robots: 'noindex, nofollow',
    structuredData: ordersStructuredData,
  });
  
  const renderTracking = (storeOrder = {}) => {
    if (!storeOrder.trackingId && !storeOrder.trackingProvider) {
      return <p className="text-sm text-gray-500 italic">Tracking: Not available yet</p>;
    }
    const trackingLabel = `Tracking: ${storeOrder.trackingId || "Pending"}${storeOrder.trackingProvider ? ` (${storeOrder.trackingProvider})` : ""}`;
    const trackingLink = storeOrder.trackingLink || storeOrder.trackingUrl;
    return (
      <div className="text-sm text-gray-700 flex flex-wrap items-center gap-2">
        <span>{trackingLabel || "Tracking pending"}</span>
        {trackingLink && (
          <a
            href={trackingLink}
            target="_blank"
            rel="noreferrer"
            className="text-blue-600 hover:text-blue-700 underline underline-offset-2"
          >
            Track package
          </a>
        )}
      </div>
    );
  };

  const renderStoreOrder = (storeOrder) => {
    const timelineItems = Array.isArray(storeOrder.statusHistory) ? storeOrder.statusHistory : [];
    const isExpanded = !!expandedTimelines[storeOrder._id];
    return (
    <div key={storeOrder._id} className="border border-gray-100 rounded-xl p-4 space-y-3 bg-white shadow-sm">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="space-y-1">
          <p className="text-base font-semibold text-gray-900">{storeOrder?.miniStoreId?.displayName || "Store order"}</p>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="px-3 py-1 rounded-full bg-gray-100 text-gray-700 font-medium uppercase">
            {String(storeOrder.status || "").replace(/_/g, " ").toUpperCase()}
          </span>
          <div className="text-right">
            <p className="text-xs text-gray-500 leading-none">Store total</p>
            <p className="text-gray-900 font-semibold">
              {currency}{storeOrder.storeTotal || 0}
            </p>
          </div>
        </div>
      </div>
      {renderTracking(storeOrder)}
      <div className="flex flex-wrap gap-3 text-xs text-gray-500">
        {storeOrder.shippedAt && (
          <span>Shipped: {new Date(storeOrder.shippedAt).toLocaleString()}</span>
        )}
        {storeOrder.deliveredAt && (
          <span>Delivered on {new Date(storeOrder.deliveredAt).toLocaleString()}</span>
        )}
      </div>
      <div className="flex justify-end text-sm">
        <button
          type="button"
          onClick={() => toggleTimeline(storeOrder._id)}
          className="text-blue-600 hover:text-blue-700 font-medium"
        >
          {isExpanded ? "Hide tracking timeline" : "View tracking timeline"}
        </button>
      </div>
      {isExpanded && (
        <div className="border rounded-lg bg-white p-3 text-sm space-y-2">
          {timelineItems.length ? (
            timelineItems.map((entry, index) => (
              <div key={`${storeOrder._id}-history-${index}`} className="flex items-start justify-between gap-3 border-b last:border-b-0 border-gray-100 pb-2 last:pb-0">
                <div>
                  <p className="font-medium text-gray-800">{formatTimelineStatus(entry.status)}</p>
                  {entry.note && <p className="text-xs text-gray-500">{entry.note}</p>}
                </div>
                <p className="text-xs text-gray-500">
                  {entry.changedAt ? new Date(entry.changedAt).toLocaleString() : "—"}
                </p>
              </div>
            ))
          ) : (
            <p className="text-xs text-gray-500">No tracking updates yet.</p>
          )}
        </div>
      )}
      <div className="divide-y divide-gray-100 text-sm">
        {(storeOrder.items || []).map((item, idx) => {
          const pid = String(item.product || item.productId || item._id || idx);
          const storedImage = typeof item.image === "string" && item.image.trim();
          const fallbackImage = resolvedImages[pid] || getPrimaryProductImage(productMap.get(pid));
          const imageSrc = storedImage || fallbackImage || null;
          const sizeLabel = Array.isArray(item.sizes) && item.sizes.length
            ? `Sizes ${item.sizes.join(", ")}`
            : item.size
              ? `Size: ${item.size}`
              : "";
          return (
            <div key={`${pid}-${idx}`} className="flex gap-3 py-3 items-start">
              {imageSrc ? (
                <img
                  className="w-14 h-14 object-cover rounded"
                  src={imageSrc}
                  alt={item.name || "Product"}
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                <div className="w-14 h-14 bg-gray-100 flex items-center justify-center text-[10px] text-gray-500 rounded">
                  No image
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900 truncate max-w-[220px] sm:max-w-sm">{item.name}</p>
                <p className="text-gray-500">
                  Qty: {item.quantity}
                  {sizeLabel ? ` · ${sizeLabel}` : ""}
                </p>
              </div>
              <p className="text-gray-900 font-semibold text-right min-w-[72px]">{currency}{item.price}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
  };

  const renderParentOrder = (parent) => {
    const detail = orderDetails[parent._id] || parent;
    const storeOrders = detail.storeOrders || [];
    const createdAt = detail.createdAt || detail.date;
    const parentStatus = formatParentStatus(detail.status);
    return (
      <div key={parent._id} className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="space-y-2">
            <p className="text-sm text-gray-500">Order no {detail.parentOrderId || parent.parentOrderId || parent._id}</p>
            <div className="space-y-1 text-sm text-gray-600">
              <p>Placed on {createdAt ? new Date(createdAt).toLocaleString() : "N/A"}</p>
              <p>Payment: {detail.paymentMethod || ""}</p>
              {detail.totalAmount !== undefined && (
                <p className="text-gray-900 font-semibold">Total: {currency}{detail.totalAmount}</p>
              )}
            </div>
          </div>
          <span className={`self-start inline-flex items-center rounded-full px-4 py-1 text-xs font-semibold uppercase ${parentPillClass(parentStatus)}`}>
            {parentStatus.toUpperCase()}
          </span>
        </div>
        <div className="space-y-4">
          {storeOrders.length ? storeOrders.map((storeOrder) => renderStoreOrder(storeOrder)) : (
            <p className="text-sm text-gray-600">No store-level details available yet.</p>
          )}
        </div>
      </div>
    );
  };

  const renderLegacy = () => (
    <div className="space-y-4">
      {legacyItems.map((item, index) => {
        const pid = String(item.product || item.productId || item._id || index);
        const storedImage = typeof item.image === "string" && item.image.trim();
        const fallbackImage = resolvedImages[pid] || getPrimaryProductImage(productMap.get(pid));
        const imageSrc = storedImage || fallbackImage || null;
        return (
          <div
            key={`${item._id || index}-${index}`}
            className="py-4 border rounded-md text-gray-700 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
          >
            <div className="flex items-start gap-6 text-sm">
              {imageSrc ? (
                <img
                  className="w-16 sm:w-20 object-cover"
                  src={imageSrc}
                  alt={item.name || "Ordered product"}
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                <div className="w-16 sm:w-20 bg-gray-100 flex items-center justify-center text-xs">No image</div>
              )}
              <div>
                <p className="sm:text-base font-medium">{item.name}</p>
                <div className="flex items-center gap-3 mt-1 text-base text-gray-700">
                  <p>
                    {currency}
                    {item.price}
                  </p>
                  <p>Quantity: {item.quantity}</p>
                  <p>Size: {item.size}</p>
                  </div>
               {item.storeName && <p className="text-sm text-gray-600 mt-1">Store: {item.storeName}</p>}
                {item.trackingId && (
                  <p className="text-sm text-gray-700 mt-1">
                    Tracking: {item.trackingId} {item.trackingProvider ? `(${item.trackingProvider})` : ""}
                  </p>
                )}
                {item.shippedAt && <p className="text-xs text-gray-500">Shipped: {new Date(item.shippedAt).toLocaleString()}</p>}
                {item.deliveredAt && <p className="text-xs text-gray-500">Delivered: {new Date(item.deliveredAt).toLocaleString()}</p>}
                <p className="mt-1">
                  Date: <span className=" text-gray-400">{new Date(item.date).toDateString()}</span>
                </p>
                <p className="mt-1">
                  Payment: <span className=" text-gray-400">{item.paymentMethod}</span>
                </p>
              </div>
            </div>
            <div className="md:w-1/2 flex justify-between">
              <div className="flex items-center gap-2">
                <p className="min-w-2 h-2 rounded-full bg-green-500" />
                <p className="text-sm md:text-base">{item.status}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="border-t bg-gray-100 pt-10 pb-16">
      <div className="max-w-5xl mx-auto px-4 space-y-6">
        <div className="text-2xl">
          <Title text1={"MY"} text2={"ORDERS"} />
        </div>

        {loading && <p className="text-sm text-gray-600">Loading your orders…</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}

      {parentOrders.length ? (
          <div className="space-y-6">
            {parentOrders.map((parent) => renderParentOrder(parent))}
          </div>
        ) : legacyItems.length ? (
          <div className="space-y-2">
            <p className="text-sm text-gray-600">Showing legacy orders.</p>
            {renderLegacy()}
          </div>
        ) : (
          <p className="text-sm text-gray-600">No orders found.</p>
        )}
      </div>
    </div>
  );
};

export default Orders;
