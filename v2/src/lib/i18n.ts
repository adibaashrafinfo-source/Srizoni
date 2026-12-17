export type Lang = "en" | "bn";

/** Storefront chrome strings. Product and seller content stays as the seller wrote it. */
const BN = {
  "Free shipping": "ফ্রি শিপিং",
  "on orders over ৳1,500": "১,৫০০ টাকার বেশি অর্ডারে",
  "Price adjustment": "প্রাইস অ্যাডজাস্টমেন্ট",
  "within 30 days": "৩০ দিনের মধ্যে",
  "Get the Srizoni App": "শ্রীজনি অ্যাপ নিন",
  "Sell on Srizoni": "শ্রীজনিতে বিক্রি করুন",
  "Join Now": "যোগ দিন",
  "Why choose Srizoni?": "কেন শ্রীজনি?",
  "Secure privacy": "নিরাপদ গোপনীয়তা",
  "Safe payments": "নিরাপদ পেমেন্ট",
  "Delivery guarantee": "ডেলিভারি নিশ্চয়তা",
  "Best Selling Items": "সেরা বিক্রিত পণ্য",
  "5 Star Rated": "৫ স্টার রেটেড",
  "Categories": "ক্যাটাগরি",
  "Search for anything…": "যেকোনো কিছু খুঁজুন…",
  "Sign in": "সাইন ইন",
  "Register": "রেজিস্টার",
  "Support": "সাপোর্ট",
  "My account": "আমার অ্যাকাউন্ট",
  "Sign out": "সাইন আউট",
  "Wishlist": "উইশলিস্ট",
  "Recently viewed": "সম্প্রতি দেখা",
  "Company info": "কোম্পানি তথ্য",
  "Customer service": "কাস্টমার সার্ভিস",
  "Help": "সাহায্য",
  "Connect with us": "আমাদের সাথে থাকুন",
  "Download the Srizoni App": "শ্রীজনি অ্যাপ ডাউনলোড করুন",
  "All rights reserved.": "সর্বস্বত্ব সংরক্ষিত।",
  "Add to Cart": "কার্টে যোগ করুন",
  "Buy Now": "এখনই কিনুন",
  "Home": "হোম",
  "Cart": "কার্ট",
} as const;

export type Key = keyof typeof BN;

export function translate(lang: Lang, key: string): string {
  return lang === "bn" ? (BN as Record<string, string>)[key] ?? key : key;
}
