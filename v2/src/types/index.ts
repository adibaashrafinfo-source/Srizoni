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
  description: string | null;
  images: string[];
  variants: VariantData[];
  specs: { key: string; value: string }[];
  stock: number;
  category: { name: string; slug: string; parent?: { name: string; slug: string } | null };
  seller: { id: number; shopName: string; rating: number | null; totalSales: number };
  ratingBreakdown: Record<1 | 2 | 3 | 4 | 5, number>;
  deal: { dealPrice: number; endTime: string; remaining: number } | null;
}
