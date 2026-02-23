import { useContext, useEffect, useState } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import ShopContext from "../context/ShopContextInstance";
import { getPrimaryProductImage } from "../utils/productImages";
import { assets } from "../assets/assets";
import { Undo, Redo, Heart, ShoppingBag } from "lucide-react";

const SelectDesign = () => {
    const { productId } = useParams();
    const location = useLocation();
    const navigate = useNavigate();
    const { productMap, currency, addToCart } = useContext(ShopContext);

    const [productData, setProductData] = useState(null);
    const [selectedCategory, setSelectedCategory] = useState("Material"); // Material, Colors, Logo, Text
    const [selectedOption, setSelectedOption] = useState(null);
    const [image, setImage] = useState("");

    const { size, category, image: passedImage } = location.state || {};

    useEffect(() => {
        if (productId && productMap) {
            const product = productMap.get(productId);
            if (product) {
                setProductData(product);
                setImage(passedImage || getPrimaryProductImage(product));
            }
        }
    }, [productId, productMap, passedImage]);

    if (!productData) {
        return <div className="p-10 text-center">Loading or Product Not Found...</div>;
    }

    const handleBuy = async () => {
        // In a real app, we'd save the custom design here.
        // For now, we proceed with the base product + size.
        try {
            await addToCart(productData._id, size, productData.category); // Pass size and category!
            navigate("/cart");
        } catch (error) {
            console.error("Failed to add to cart:", error);
            alert("Failed to add to cart. Please try again.");
        }
    };

    const categories = [
        { id: "Material", label: "Material", icon: "🧵" },
        { id: "Colors", label: "Colors", icon: "🎨" },
        { id: "Logo", label: "Logo", icon: "🔱" },
        { id: "Text", label: "Text", icon: "T" },
    ];

    const options = {
        Material: [
            { name: "Suede", color: "#8b5a2b" },
            { name: "Leather", color: "#d2b48c" },
            { name: "Cotton", color: "#f5f5dc" },
            { name: "Corduroy", color: "#2f4f4f" },
            { name: "Jeans", color: "#4682b4" },
        ],
        Colors: [
            { name: "Black", color: "#000000" },
            { name: "White", color: "#ffffff" },
            { name: "Red", color: "#ff0000" },
            { name: "Blue", color: "#0000ff" },
        ],
        Logo: [
            { name: "Logo 1", color: "#333" },
            { name: "Logo 2", color: "#555" }
        ],
        Text: [
            { name: "Font 1", color: "#000" },
            { name: "Font 2", color: "#222" }
        ]
    };

    return (
        <div className="min-h-screen bg-white text-gray-800 font-sans">
            {/* Main Content Grid */}
            <div className="flex flex-col md:flex-row h-full max-w-7xl mx-auto py-10 px-4 relative">

                {/* Left Sidebar - Categories */}
                <div className="w-full md:w-1/4 flex flex-col items-center md:items-start gap-8 z-10">
                    {categories.map((cat) => (
                        <div
                            key={cat.id}
                            className={`flex flex-col items-center cursor-pointer transition-all group ${selectedCategory === cat.id ? 'opacity-100' : 'opacity-60 hover:opacity-100'}`}
                            onClick={() => setSelectedCategory(cat.id)}
                        >
                            <div className="text-sm uppercase tracking-widest mb-2 font-medium">{cat.label}</div>
                            <div className={`w-12 h-12 rounded-full border border-gray-300 flex items-center justify-center text-xl bg-white shadow-sm group-hover:shadow-md transition-shadow ${selectedCategory === cat.id ? 'ring-2 ring-gray-800' : ''}`}>
                                {cat.icon}
                            </div>
                            {/* Connector Line Logic (Visual only) */}
                            {cat.id !== "Text" && (
                                <div className="hidden md:block w-px h-8 bg-gray-200 mt-2"></div>
                            )}
                        </div>
                    ))}
                </div>

                {/* Center - Product Preview */}
                <div className="w-full md:w-2/4 flex flex-col items-center justify-center relative mt-10 md:mt-0">
                    <h2 className="text-sm md:text-md uppercase tracking-[0.2em] font-bold mb-8 text-gray-900">Choose Your {selectedCategory}</h2>

                    <div className="relative w-full max-w-md aspect-square flex items-center justify-center">
                        {/* Product Image */}
                        <img
                            src={image}
                            alt={productData.name}
                            className="w-full h-full object-contain drop-shadow-2xl"
                        />

                        {/* Action Buttons (Undo/Redo) - Positioned below image */}
                        <div className="absolute -bottom-12 flex gap-8 text-gray-500">
                            <button className="flex flex-col items-center gap-1 hover:text-gray-900 transition-colors">
                                <Undo size={20} strokeWidth={1.5} />
                                <span className="text-[10px] uppercase font-bold tracking-wider">Undo</span>
                            </button>
                            <button className="flex flex-col items-center gap-1 hover:text-gray-900 transition-colors">
                                <Redo size={20} strokeWidth={1.5} />
                                <span className="text-[10px] uppercase font-bold tracking-wider">Redo</span>
                            </button>
                        </div>
                    </div>


                    {/* Bottom Bar Elements within Center Column for mobile/tablet flows, or absolute on desktop */}
                    <div className="flex flex-col items-center mt-20 md:mt-16 w-full">
                        <div className="text-3xl font-medium mb-6">
                            {currency}{productData.price}
                        </div>
                        <button
                            onClick={handleBuy}
                            className="bg-black text-white px-12 py-4 text-sm font-bold uppercase tracking-[0.2em] hover:bg-gray-800 transition-colors shadow-lg"
                        >
                            Buy
                        </button>
                    </div>
                </div>

                {/* Right Sidebar - Options */}
                <div className="w-full md:w-1/4 flex flex-col items-center md:items-end gap-6 mt-10 md:mt-20 z-10">
                    {/* Top Right Actions */}
                    <div className="absolute top-0 right-4 flex gap-6 text-xs uppercase font-bold tracking-widest text-gray-500">
                        {/* Placeholders for header actions if needed exclusively here, but they are in Navbar */}
                    </div>

                    {/* Dynamic Options List */}
                    {options[selectedCategory] && options[selectedCategory].map((opt, idx) => (
                        <div
                            key={idx}
                            className="flex flex-row-reverse md:flex-row items-center gap-4 cursor-pointer group"
                            onClick={() => setSelectedOption(opt)}
                        >
                            <span className="text-xs uppercase tracking-wide font-medium text-gray-600 group-hover:text-black transition-colors">{opt.name}</span>
                            <div
                                className="w-10 h-10 rounded-full border border-gray-200 shadow-sm relative transition-transform group-hover:scale-110"
                                style={{ backgroundColor: opt.color }}
                            >
                                {/* Selection Indicator */}
                                {selectedOption === opt && (
                                    <div className="absolute inset-0 border-2 border-white rounded-full ring-1 ring-gray-900"></div>
                                )}
                            </div>
                        </div>
                    ))}
                    {/* Decorative curved line (Canvas or SVG could be used for exact match, simplifying for now) */}
                </div>

                {/* Bottom Left - Save for Later */}
                <div className="absolute bottom-10 left-10 hidden md:flex items-center gap-2 text-gray-600 hover:text-pink-600 cursor-pointer transition-colors group">
                    <Heart size={20} className="group-hover:fill-current" />
                    <span className="text-xs uppercase font-bold tracking-widest">Save for later</span>
                </div>

            </div>
        </div>
    );
};

export default SelectDesign;
