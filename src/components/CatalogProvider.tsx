"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  categoriesToNavItems,
  filterProductsForCategory,
  findCategoryBySlug,
  findSubcategoryBySlug,
} from "@/lib/catalog-helpers";
import type { ProductItem, StoredCategory } from "@/lib/catalog-types";

const CATALOG_CACHE_KEY = "atlanta-catalog-v1";

type CatalogContextValue = {
  products: ProductItem[];
  categories: StoredCategory[];
  ready: boolean;
  navItems: ReturnType<typeof categoriesToNavItems>;
  findCategory: (slug: string) => StoredCategory | null;
  findSubcategory: (
    categorySlug: string,
    subSlug: string,
  ) => ReturnType<typeof findSubcategoryBySlug>;
  productsFor: (categorySlug: string, subcategorySlug?: string) => ProductItem[];
  refreshCatalog: () => Promise<void>;
};

const CatalogContext = createContext<CatalogContextValue | null>(null);

function writeCachedCatalog(products: ProductItem[], categories: StoredCategory[]) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(
      CATALOG_CACHE_KEY,
      JSON.stringify({ products, categories, savedAt: Date.now() }),
    );
  } catch {
    // ignore quota / private mode
  }
}

async function fetchCatalog() {
  const response = await fetch("/api/catalog", { cache: "no-store" });
  const data = (await response.json()) as {
    ok?: boolean;
    products?: ProductItem[];
    categories?: StoredCategory[];
  };
  if (!response.ok || !data?.ok) {
    throw new Error("Could not load catalog.");
  }
  return {
    products: Array.isArray(data.products) ? data.products : [],
    categories: Array.isArray(data.categories) ? data.categories : [],
  };
}

export function CatalogProvider({ children }: { children: ReactNode }) {
  // Never seed from the bundled atlanta-furniture.json — that stale copy was
  // overwriting admin/Mongo edits after every refresh.
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<StoredCategory[]>([]);
  const [ready, setReady] = useState(false);

  const applyCatalog = useCallback((next: {
    products: ProductItem[];
    categories: StoredCategory[];
  }) => {
    setProducts(next.products);
    setCategories(next.categories);
    writeCachedCatalog(next.products, next.categories);
  }, []);

  const refreshCatalog = useCallback(async () => {
    const next = await fetchCatalog();
    applyCatalog(next);
    setReady(true);
  }, [applyCatalog]);

  useEffect(() => {
    let cancelled = false;
    // Fetch live Mongo catalog on every mount; never keep the old bundled seed.
    void fetchCatalog()
      .then((next) => {
        if (!cancelled) applyCatalog(next);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [applyCatalog]);

  const value = useMemo<CatalogContextValue>(
    () => ({
      products,
      categories,
      ready,
      navItems: categoriesToNavItems(categories),
      findCategory: (slug) => findCategoryBySlug(categories, slug),
      findSubcategory: (categorySlug, subSlug) =>
        findSubcategoryBySlug(categories, categorySlug, subSlug),
      productsFor: (categorySlug, subcategorySlug) =>
        filterProductsForCategory(products, categories, categorySlug, subcategorySlug),
      refreshCatalog,
    }),
    [products, categories, ready, refreshCatalog],
  );

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const value = useContext(CatalogContext);
  if (!value) {
    throw new Error("useCatalog must be used within CatalogProvider");
  }
  return value;
}
