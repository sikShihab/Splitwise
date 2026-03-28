"use client";

import { useState } from "react";
import { CountryCode } from "@/types/domain";
import { cn } from "@/lib/utils";

export type SpendBrand = {
  id: string;
  name: string;
  domain: string;
  logoLabel: string;
  category: string;
  className: string;
  logoClassName?: string;
};

const brandMap: Record<CountryCode, SpendBrand[]> = {
  BD: [
    { id: "daraz", name: "Daraz", domain: "daraz.com.bd", logoLabel: "daraz", category: "Shopping", className: "bg-[#FF6A00] text-white" },
    { id: "chaldal", name: "Chaldal", domain: "chaldal.com", logoLabel: "chaldal", category: "Groceries", className: "bg-[#0F9D58] text-white", logoClassName: "text-[10px]" },
    { id: "foodpanda", name: "foodpanda", domain: "foodpanda.com.bd", logoLabel: "foodpanda", category: "Food", className: "bg-[#D70F64] text-white", logoClassName: "text-[9px]" },
  ],
  AU: [
    { id: "woolworths", name: "Woolworths", domain: "woolworths.com.au", logoLabel: "Woolies", category: "Groceries", className: "bg-[#2FBF71] text-white", logoClassName: "text-[9px]" },
    { id: "coles", name: "Coles", domain: "coles.com.au", logoLabel: "Coles", category: "Groceries", className: "bg-[#E1251B] text-white" },
    { id: "kmart", name: "Kmart", domain: "kmart.com.au", logoLabel: "Kmart", category: "Shopping", className: "bg-[#E53935] text-white", logoClassName: "text-[10px]" },
  ],
  US: [
    { id: "amazon", name: "Amazon", domain: "amazon.com", logoLabel: "amazon", category: "Shopping", className: "bg-[#111827] text-white", logoClassName: "text-[10px]" },
    { id: "walmart", name: "Walmart", domain: "walmart.com", logoLabel: "Walmart", category: "Groceries", className: "bg-[#0071CE] text-white", logoClassName: "text-[9px]" },
    { id: "target", name: "Target", domain: "target.com", logoLabel: "Target", category: "Shopping", className: "bg-[#CC0000] text-white" },
  ],
  GB: [
    { id: "tesco", name: "Tesco", domain: "tesco.com", logoLabel: "Tesco", category: "Groceries", className: "bg-[#00539F] text-white" },
    { id: "asos", name: "ASOS", domain: "asos.com", logoLabel: "ASOS", category: "Shopping", className: "bg-black text-white" },
    { id: "amazon-uk", name: "Amazon UK", domain: "amazon.co.uk", logoLabel: "amazon", category: "Shopping", className: "bg-[#111827] text-white", logoClassName: "text-[10px]" },
  ],
  CA: [
    { id: "costco", name: "Costco", domain: "costco.ca", logoLabel: "Costco", category: "Groceries", className: "bg-[#D32F2F] text-white" },
    { id: "walmart-ca", name: "Walmart", domain: "walmart.ca", logoLabel: "Walmart", category: "Groceries", className: "bg-[#0071CE] text-white", logoClassName: "text-[9px]" },
    { id: "amazon-ca", name: "Amazon", domain: "amazon.ca", logoLabel: "amazon", category: "Shopping", className: "bg-[#111827] text-white", logoClassName: "text-[10px]" },
  ],
  EU: [
    { id: "zalando", name: "Zalando", domain: "zalando.com", logoLabel: "Zalando", category: "Shopping", className: "bg-[#FF6900] text-white", logoClassName: "text-[9px]" },
    { id: "carrefour", name: "Carrefour", domain: "carrefour.com", logoLabel: "Carrefour", category: "Groceries", className: "bg-[#004E9F] text-white", logoClassName: "text-[8px]" },
    { id: "ikea", name: "IKEA", domain: "ikea.com", logoLabel: "IKEA", category: "Home", className: "bg-[#0058A3] text-[#FBD914]" },
  ],
  IN: [
    { id: "flipkart", name: "Flipkart", domain: "flipkart.com", logoLabel: "Flipkart", category: "Shopping", className: "bg-[#2874F0] text-white", logoClassName: "text-[9px]" },
    { id: "myntra", name: "Myntra", domain: "myntra.com", logoLabel: "Myntra", category: "Shopping", className: "bg-[#FF3F6C] text-white", logoClassName: "text-[10px]" },
    { id: "zomato", name: "Zomato", domain: "zomato.com", logoLabel: "zomato", category: "Food", className: "bg-[#E23744] text-white", logoClassName: "text-[10px]" },
  ],
  SG: [
    { id: "lazada", name: "Lazada", domain: "lazada.sg", logoLabel: "Lazada", category: "Shopping", className: "bg-[#4C2CFF] text-white", logoClassName: "text-[10px]" },
    { id: "shopee", name: "Shopee", domain: "shopee.sg", logoLabel: "Shopee", category: "Shopping", className: "bg-[#EE4D2D] text-white", logoClassName: "text-[10px]" },
    { id: "fairprice", name: "FairPrice", domain: "fairprice.com.sg", logoLabel: "FairPrice", category: "Groceries", className: "bg-[#0F9D58] text-white", logoClassName: "text-[8px]" },
  ],
  GLOBAL: [
    { id: "amazon-global", name: "Amazon", domain: "amazon.com", logoLabel: "amazon", category: "Shopping", className: "bg-[#111827] text-white", logoClassName: "text-[10px]" },
    { id: "ikea-global", name: "IKEA", domain: "ikea.com", logoLabel: "IKEA", category: "Home", className: "bg-[#0058A3] text-[#FBD914]" },
    { id: "uber", name: "Uber", domain: "uber.com", logoLabel: "Uber", category: "Travel", className: "bg-black text-white" },
  ],
};

const fallbackCategories = ["Food", "Groceries", "Shopping", "Travel", "Bills"];
const brandfetchClientId = process.env.NEXT_PUBLIC_BRANDFETCH_CLIENT_ID;

export function getSpendBrands(country: CountryCode) {
  return brandMap[country] ?? brandMap.GLOBAL;
}

export function getSuggestedCategories(country: CountryCode) {
  const categories = Array.from(new Set([...getSpendBrands(country).map((brand) => brand.category), ...fallbackCategories]));
  return categories.slice(0, 5);
}

export function SpendBrandSuggestions({ country, onSelect }: { country: CountryCode; onSelect?: (brand: SpendBrand) => void }) {
  const brands = getSpendBrands(country);

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {brands.map((brand) => {
        const content = (
          <>
            <BrandLogo brand={brand} />
            <span className="truncate text-sm font-medium text-[color:var(--foreground)]">{brand.name}</span>
          </>
        );

        if (!onSelect) {
          return (
            <div key={brand.id} className="flex items-center gap-3 rounded-[24px] border border-[color:var(--border)] bg-[color:var(--card)] px-4 py-4 shadow-[0_12px_32px_rgba(28,25,43,0.05)]">
              {content}
            </div>
          );
        }

        return (
          <button
            key={brand.id}
            type="button"
            onClick={() => onSelect(brand)}
            className="flex items-center gap-3 rounded-[24px] border border-[color:var(--border)] bg-[color:var(--card)] px-4 py-4 text-left shadow-[0_12px_32px_rgba(28,25,43,0.05)] transition hover:-translate-y-0.5 hover:border-[color:var(--primary)]"
          >
            {content}
          </button>
        );
      })}
    </div>
  );
}

function BrandLogo({ brand }: { brand: SpendBrand }) {
  const [failed, setFailed] = useState(false);
  const logoSrc = brandfetchClientId
    ? `https://cdn.brandfetch.io/${brand.domain}/theme/light/logo?c=${brandfetchClientId}`
    : null;

  if (logoSrc && !failed) {
    return (
      <div className="flex h-11 min-w-[5.75rem] items-center justify-center overflow-hidden rounded-2xl bg-white px-2 shadow-sm dark:bg-slate-950/70">
        <img
          src={logoSrc}
          alt={`${brand.name} logo`}
          className="max-h-6 w-auto object-contain"
          loading="lazy"
          onError={() => setFailed(true)}
        />
      </div>
    );
  }

  return (
    <div className={cn("grid h-11 min-w-[5.75rem] shrink-0 place-items-center rounded-2xl px-2 text-center shadow-sm", brand.className)}>
      <span className={cn("font-semibold uppercase tracking-tight", brand.logoClassName ?? "text-[11px]")}>{brand.logoLabel}</span>
    </div>
  );
}
