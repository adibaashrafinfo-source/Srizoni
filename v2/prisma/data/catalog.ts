// Demo catalogue for the seed (PRD section 7). Prices are BDT. Names are realistic marketplace listings.
export type CatDef = { name: string; slug: string; icon: string; subs: string[] };

export const CATEGORIES: CatDef[] = [
  { name: "Electronics", slug: "electronics", icon: "smartphone", subs: ["Phones & Tablets", "Audio & Headphones", "Wearables"] },
  { name: "Fashion", slug: "fashion", icon: "shirt", subs: ["Men's Clothing", "Women's Clothing", "Bags & Accessories"] },
  { name: "Home & Garden", slug: "home-garden", icon: "home", subs: ["Home Decor", "Lighting", "Storage & Organisers"] },
  { name: "Beauty", slug: "beauty", icon: "sparkles", subs: ["Skin Care", "Hair Care", "Makeup"] },
  { name: "Sports", slug: "sports", icon: "dumbbell", subs: ["Fitness Equipment", "Outdoor & Camping", "Sportswear"] },
  { name: "Kids", slug: "kids", icon: "baby", subs: ["Baby Clothing", "Toys & Games", "School Supplies"] },
  { name: "Kitchen", slug: "kitchen", icon: "utensils", subs: ["Cookware", "Appliances", "Dining & Serveware"] },
  { name: "Automotive", slug: "automotive", icon: "car", subs: ["Car Accessories", "Bike Accessories", "Tools & Care"] },
  { name: "Pets", slug: "pets", icon: "paw", subs: ["Dog Supplies", "Cat Supplies", "Pet Care"] },
  { name: "Office", slug: "office", icon: "briefcase", subs: ["Stationery", "Desk Accessories", "Printers & Ink"] },
];

export type SellerDef = { shop: string; slug: string; name: string; email: string; category: string };
export const SELLERS: SellerDef[] = [
  { shop: "Dhaka Gadget House", slug: "dhaka-gadget-house", name: "Rahim Uddin", email: "rahim@seller.srizoni.test", category: "Electronics" },
  { shop: "Rongdhonu Fashion", slug: "rongdhonu-fashion", name: "Fatema Akter", email: "fatema@seller.srizoni.test", category: "Fashion" },
  { shop: "Ghor Sajano Home", slug: "ghor-sajano-home", name: "Karim Hossain", email: "karim@seller.srizoni.test", category: "Home & Garden" },
  { shop: "Glow Care BD", slug: "glow-care-bd", name: "Nusrat Jahan", email: "nusrat@seller.srizoni.test", category: "Beauty" },
  { shop: "Active Life Store", slug: "active-life-store", name: "Tanvir Ahmed", email: "tanvir@seller.srizoni.test", category: "Sports" },
];

export type ProductDef = {
  title: string;
  cat: string; // category slug
  sub?: number; // sub category index
  price: number;
  was: number;
  seller: number; // index into SELLERS
  badge?: "Best Seller" | "New" | "Hot" | "Almost Gone";
  sold: number;
  colors?: string[];
  sizes?: string[];
  specs?: [string, string][];
};

const P = (title: string, cat: string, price: number, was: number, seller: number, extra: Partial<ProductDef> = {}): ProductDef => ({
  title, cat, price, was, seller, sold: 120 + ((title.length * 137 + price) % 9000), ...extra,
});

export const PRODUCTS: ProductDef[] = [
  // Electronics
  P("Wireless Bluetooth Earbuds TWS with Charging Case", "electronics", 899, 1599, 0, { sub: 1, badge: "Best Seller", colors: ["White", "Black", "Blue"], specs: [["Brand", "SoundMax"], ["Battery", "6h + 24h case"], ["Bluetooth", "5.3"], ["Water resistance", "IPX5"]] }),
  P("Smart Watch Fitness Tracker AMOLED Display", "electronics", 1499, 2999, 0, { sub: 2, badge: "Hot", colors: ["Black", "Silver", "Rose Gold"], specs: [["Display", "1.69 inch AMOLED"], ["Battery", "7 days"], ["Water resistance", "5 ATM"], ["Sensors", "Heart rate, SpO2"]] }),
  P("LED Desk Lamp USB Rechargeable Touch Dimmer", "electronics", 699, 1299, 0, { sub: 0, specs: [["Power", "5W LED"], ["Modes", "3 colour temperatures"], ["Battery", "2000 mAh"]] }),
  P("Power Bank 20000mAh Fast Charging Dual USB", "electronics", 1650, 2800, 0, { sub: 0, badge: "Best Seller", colors: ["Black", "White"], specs: [["Capacity", "20000 mAh"], ["Output", "22.5W"], ["Ports", "2 USB + Type-C"]] }),
  P("65W GaN Fast Charger 3 Port Wall Adapter", "electronics", 1890, 2600, 0, { sub: 0, specs: [["Power", "65W"], ["Ports", "2 Type-C + 1 USB-A"]] }),
  P("Bluetooth Party Speaker 20W RGB Lights", "electronics", 2450, 3200, 0, { sub: 1, badge: "Hot", colors: ["Black", "Blue"], specs: [["Output", "20W"], ["Battery", "8 hours"], ["Lights", "RGB"]] }),
  P("USB-C to Lightning Braided Cable 2m", "electronics", 390, 600, 0, { sub: 0, colors: ["White", "Black"] }),
  P("Tempered Glass Screen Protector 9H", "electronics", 250, 400, 0, { sub: 0 }),
  P("Magnetic Car Phone Mount Dashboard Holder", "electronics", 550, 800, 0, { sub: 0, badge: "New" }),
  P("Gaming Wired Headphones with Microphone", "electronics", 1250, 2100, 0, { sub: 1, colors: ["Black", "Red"] }),
  // Fashion
  P("Men's Casual Cotton T-Shirt Round Neck", "fashion", 449, 799, 1, { sub: 0, badge: "Best Seller", colors: ["Navy", "White", "Olive", "Grey"], sizes: ["S", "M", "L", "XL"], specs: [["Material", "100% cotton"], ["Fit", "Regular"], ["Care", "Machine wash"]] }),
  P("Cotton Panjabi Slim Fit Eid Collection", "fashion", 1450, 1990, 1, { sub: 0, sizes: ["M", "L", "XL"], colors: ["Cream", "Sky Blue"] }),
  P("Women's Printed Cotton Kurti Set", "fashion", 1650, 2300, 1, { sub: 1, badge: "Hot", sizes: ["S", "M", "L"], colors: ["Mustard", "Teal", "Maroon"] }),
  P("Women's Leather Crossbody Bag", "fashion", 1299, 2499, 1, { sub: 2, badge: "Best Seller", colors: ["Black", "Tan", "Wine"], specs: [["Material", "PU leather"], ["Closure", "Zip"], ["Strap", "Adjustable"]] }),
  P("Denim Jacket Washed Blue Unisex", "fashion", 2200, 3200, 1, { sub: 0, sizes: ["M", "L", "XL"] }),
  P("Leather Belt Handmade Formal", "fashion", 850, 1200, 1, { sub: 2, colors: ["Black", "Brown"] }),
  P("Women's Floral Georgette Saree", "fashion", 2850, 4200, 1, { sub: 1, badge: "New", colors: ["Red", "Green", "Blue"] }),
  P("Canvas Sneakers Lace-up Casual Shoes", "fashion", 1750, 2600, 1, { sub: 0, sizes: ["39", "40", "41", "42", "43"], colors: ["White", "Black"] }),
  P("Polarised Sunglasses UV400 Unisex", "fashion", 650, 1100, 1, { sub: 2 }),
  // Home & Garden
  P("Stainless Steel Water Bottle 1L Insulated", "home-garden", 349, 599, 2, { sub: 2, badge: "Best Seller", colors: ["Silver", "Black", "Blue"], specs: [["Capacity", "1 litre"], ["Keeps cold", "24 hours"], ["Keeps hot", "12 hours"]] }),
  P("Ceramic Dinner Set 18 Pieces", "home-garden", 3200, 4200, 2, { sub: 0 }),
  P("Memory Foam Pillow Pack of 2", "home-garden", 1990, 2600, 2, { sub: 0, badge: "Hot" }),
  P("LED String Lights 10m Warm White", "home-garden", 420, 750, 2, { sub: 1, badge: "New" }),
  P("Wall Mounted Floating Shelf Set of 3", "home-garden", 1150, 1800, 2, { sub: 2, colors: ["Walnut", "White"] }),
  P("Artificial Indoor Plant with Ceramic Pot", "home-garden", 780, 1200, 2, { sub: 0 }),
  P("Bedsheet King Size Cotton with 2 Pillow Covers", "home-garden", 1850, 2900, 2, { sub: 0, colors: ["Grey", "Blue", "Pink"] }),
  // Beauty
  P("Vitamin C Face Serum 30ml Brightening", "beauty", 599, 999, 3, { sub: 0, badge: "Best Seller", specs: [["Volume", "30 ml"], ["Skin type", "All"], ["Key ingredient", "10% Vitamin C"]] }),
  P("Sunscreen SPF50 PA+++ Lightweight", "beauty", 720, 1000, 3, { sub: 0 }),
  P("Argan Hair Oil Cold Pressed 100ml", "beauty", 650, 900, 3, { sub: 1, badge: "Hot" }),
  P("Matte Lipstick Set of 6 Shades", "beauty", 890, 1500, 3, { sub: 2, badge: "New" }),
  P("Aloe Vera Gel Soothing 250ml", "beauty", 380, 550, 3, { sub: 0 }),
  P("Electric Hair Dryer 2000W Foldable", "beauty", 1750, 2800, 3, { sub: 1 }),
  // Sports
  P("Resistance Bands Set 5 Pack", "sports", 499, 899, 4, { sub: 0, badge: "Best Seller", specs: [["Pieces", "5 bands"], ["Material", "Natural latex"], ["Levels", "10-50 lb"]] }),
  P("Yoga Mat 6mm Anti-Slip with Strap", "sports", 990, 1400, 4, { sub: 0, colors: ["Purple", "Green", "Black"] }),
  P("Adjustable Dumbbell Set 20kg", "sports", 4500, 5800, 4, { sub: 0, badge: "Hot" }),
  P("Skipping Rope Speed Jump Adjustable", "sports", 290, 500, 4, { sub: 0 }),
  P("Camping Tent 4 Person Waterproof", "sports", 5200, 7500, 4, { sub: 1, badge: "Almost Gone" }),
  P("Men's Quick Dry Gym Shorts", "sports", 520, 850, 4, { sub: 2, sizes: ["M", "L", "XL"] }),
  // Kids
  P("Baby Soft Cotton Romper 3 Pack", "kids", 399, 699, 1, { sub: 0, badge: "New", sizes: ["0-3m", "3-6m", "6-12m"] }),
  P("Remote Control Racing Car Rechargeable", "kids", 1450, 2200, 4, { sub: 1, badge: "Hot" }),
  P("Building Blocks Set 500 Pieces", "kids", 1250, 1900, 4, { sub: 1 }),
  P("School Backpack Waterproof Cartoon Print", "kids", 890, 1400, 1, { sub: 2, colors: ["Blue", "Pink", "Green"] }),
  P("Colouring Book and Crayon Set", "kids", 260, 420, 4, { sub: 2 }),
  // Kitchen
  P("Non-Stick Cookware Set 5pcs", "kitchen", 1899, 3499, 2, { sub: 0, badge: "Best Seller", specs: [["Pieces", "5"], ["Coating", "Non-stick"], ["Induction", "Yes"]] }),
  P("Electric Kettle 1.8L Stainless Steel", "kitchen", 1350, 1700, 2, { sub: 1 }),
  P("Non-Stick Frying Pan 24cm", "kitchen", 1100, 1450, 2, { sub: 0 }),
  P("Premium Basmati Rice 5kg", "kitchen", 980, 1200, 2, { sub: 2 }),
  P("Glass Food Storage Containers Set of 6", "kitchen", 1450, 2100, 2, { sub: 2 }),
  P("Blender Juicer 600W 2 Jars", "kitchen", 2650, 3900, 2, { sub: 1, badge: "Hot" }),
  // Automotive
  P("Car Vacuum Cleaner 120W Portable", "automotive", 1650, 2500, 0, { sub: 0 }),
  P("Motorcycle Helmet Full Face ISI", "automotive", 2850, 3800, 0, { sub: 1, badge: "Best Seller", sizes: ["M", "L", "XL"] }),
  P("Car Seat Cover Universal 5 Seater", "automotive", 3200, 4800, 0, { sub: 0 }),
  P("Tyre Pressure Gauge Digital", "automotive", 480, 800, 0, { sub: 2 }),
  // Pets
  P("Dog Chew Toy Set Durable 5 Pack", "pets", 450, 750, 3, { sub: 0 }),
  P("Cat Scratching Post with Toy Ball", "pets", 1350, 1900, 3, { sub: 1, badge: "New" }),
  P("Automatic Pet Water Fountain 2L", "pets", 2100, 3200, 3, { sub: 2 }),
  P("Pet Grooming Brush Self Cleaning", "pets", 380, 650, 3, { sub: 2 }),
  // Office
  P("Wireless Keyboard and Mouse Combo", "office", 1450, 2200, 0, { sub: 1, badge: "Best Seller" }),
  P("A4 Notebook Hardcover 200 Pages Pack of 3", "office", 420, 650, 4, { sub: 0 }),
  P("Ergonomic Office Chair Mesh Back", "office", 12500, 18900, 2, { sub: 1, badge: "Almost Gone" }),
  P("Laptop Stand Aluminium Adjustable", "office", 1650, 2500, 0, { sub: 1 }),
  P("Gel Pens 20 Colours with Refills", "office", 350, 550, 4, { sub: 0 }),
  P("Laptop Backpack 15.6 inch Anti-Theft", "office", 1850, 2800, 1, { sub: 1, colors: ["Black", "Grey"] }),
  P("Premium Smartphone 128GB Dual SIM 6.6 inch Display", "electronics", 25999, 32999, 0, { sub: 0, badge: "Hot", colors: ["Black", "Blue"], specs: [["Storage", "128 GB"], ["RAM", "8 GB"], ["Display", "6.6 inch AMOLED"], ["Battery", "5000 mAh"]] }),
];

export const BD_REVIEWERS = ["Rahim", "Karim", "Fatema", "Nusrat", "Sadia", "Tanvir", "Arif", "Shanta", "Mizanur", "Rina", "Sabbir", "Tania", "Jahid", "Farhana", "Imran", "Mim", "Shuvo", "Lamia"];
export const REVIEW_TEXTS = [
  "Product quality is very good, exactly as shown. Delivery was fast too.",
  "Value for money. Packaging was neat and the seller replied quickly.",
  "Bought for my family and everyone liked it. Will order again.",
  "Good product but delivery took one extra day. Overall satisfied.",
  "Colour and size matched the pictures. Highly recommended.",
  "Authentic item, cash on delivery made it easy to trust.",
  "Works perfectly. The price was lower than the shops near me.",
  "Decent quality for the price. Would be nice with a better box.",
];
