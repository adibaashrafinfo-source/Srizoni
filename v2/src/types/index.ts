export interface ProductCardData {
  id: number;
  title: string;
  slug: string;
  image: string;
  price: number;
  originalPrice: number;
  discount: number;
  rating: number;
  reviewCount: number;
  badge?: string | null;
  soldCount?: number;
  starStore?: boolean;
}

export interface DealData extends ProductCardData {
  dealPrice: number;
  endTime: string; // ISO
  totalStock: number;
  soldStock: number;
}

export interface CategoryData {
  id: number;
  name: string;
  slug: string;
  icon: string | null;
}

export interface VariantData {
  id: number;
  type: string; // Color, Size, Storage
  value: string;
  priceAdjustment: number;
  stock: number;
}

export interface ReviewData {
  id: number;
  rating: number;
  comment: string | null;
  helpfulCount: number;
  createdAt: string;
  userName: string;
}

export interface ProductDetail extends ProductCardData {
  /** Sold to Dhaka city addresses only. */
  dhakaOnly?: boolean;
  description: string | null;
  images: string[];
  variants: VariantData[];
  specs: { key: string; value: string }[];
  stock: number;
  category: { name: string; slug: string; parent?: { name: string; slug: string } | null };
  seller: { id: number; shopName: string; slug: string; rating: number | null; totalSales: number; itemCount: number };
  /** Position among the best sellers of its category (only set when in the top 10). */
  rank: { position: number; categoryName: string } | null;
  ratingBreakdown: Record<1 | 2 | 3 | 4 | 5, number>;
  deal: { dealPrice: number; endTime: string; remaining: number } | null;
}
