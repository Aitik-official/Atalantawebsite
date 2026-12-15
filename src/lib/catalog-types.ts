import type { ProductColor, ProductItem } from "@/data/site";

export type { ProductColor, ProductItem };

export type StoredSubcategory = {
  id: string;
  name: string;
  slug: string;
  filterKey: string;
  desc: string;
  href: string;
  /** When false, hidden from navbar and category filter pills. Default true. */
  visible?: boolean;
  /** Lower numbers appear first in the navbar dropdown. */
  displayOrder?: number;
};

export type StoredCategory = {
  id: string;
  name: string;
  navLabel: string;
  shortName: string;
  slug: string;
  href: string;
  categoryKey: string;
  description: string;
  image: string;
  badge: string;
  /** When false, hidden from the main navbar. Default true. */
  visible?: boolean;
  /** Lower numbers appear first in the navbar. */
  displayOrder?: number;
  subcategories: StoredSubcategory[];
};

export type EnquiryStatus = "new" | "read" | "closed";

export type Enquiry = {
  id: string;
  name: string;
  email: string;
  phone: string;
  category: string;
  quantity: string;
  organization: string;
  message: string;
  productTitle?: string;
  status: EnquiryStatus;
  createdAt: string;
};

export type Testimonial = {
  id: string;
  quote: string;
  author: string;
  role: string;
  company: string;
  rating: number;
  visible?: boolean;
  displayOrder?: number;
  createdAt: string;
  updatedAt?: string;
};

export type TestimonialInput = {
  quote: string;
  author: string;
  role?: string;
  company?: string;
  rating?: number;
  visible?: boolean;
  displayOrder?: number;
};

export type HeroSlideSubcategory = {
  name: string;
  href: string;
  productTitle: string;
  price: string;
  image: string;
};

export type HeroSlide = {
  id: string;
  title: string;
  highlight: string;
  subtitle: string;
  bgImage: string;
  categoryName: string;
  categoryLink: string;
  tabLabel: string;
  displayOrder?: number;
  visible?: boolean;
  subcategories: HeroSlideSubcategory[];
  updatedAt?: string;
};

export type HeroSlideInput = {
  title: string;
  highlight?: string;
  subtitle?: string;
  bgImage?: string;
  categoryName: string;
  categoryLink?: string;
  tabLabel?: string;
  displayOrder?: number;
  visible?: boolean;
  subcategories?: HeroSlideSubcategory[];
};

export type ProductInput = {
  title: string;
  category: string;
  subcategory?: string;
  slug?: string;
  tags?: string[];
  price?: string;
  priceNumber?: number;
  mrp?: string;
  image?: string;
  gallery?: string[];
  inStock?: boolean;
  rating?: string;
  reviewsCount?: number;
  warranty?: string;
  material?: string;
  description?: string;
  specifications?: Record<string, string>;
  colors?: ProductColor[];
};

export type CategoryInput = {
  name: string;
  shortName?: string;
  navLabel?: string;
  slug?: string;
  href?: string;
  categoryKey?: string;
  description?: string;
  image?: string;
  badge?: string;
  visible?: boolean;
  displayOrder?: number;
  subcategories?: Array<{
    id?: string;
    name: string;
    slug?: string;
    filterKey?: string;
    desc?: string;
    href?: string;
    visible?: boolean;
    displayOrder?: number;
  }>;
};
