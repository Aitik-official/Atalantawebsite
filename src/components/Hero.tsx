"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowRight,
  MessageSquare,
  Sparkles,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { hero } from "@/data/site";
import type { HeroSlide } from "@/lib/catalog-types";
import { mediaUrl } from "@/lib/media";
import Reveal from "./Reveal";
import fallbackSlidesJson from "../../data/hero-slides.json";

const fallbackHeroCategories = (fallbackSlidesJson as HeroSlide[]).map((slide) => ({
  ...slide,
  bgImage: mediaUrl(slide.bgImage) || slide.bgImage,
  subcategories: (slide.subcategories || []).map((sub) => ({
    ...sub,
    image: mediaUrl(sub.image) || sub.image,
  })),
}));

export default function Hero() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [activeSubIndex, setActiveSubIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [heroCategories, setHeroCategories] = useState(fallbackHeroCategories);

  const fallbackProductImage =
    "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=800&q=80";
  const fallbackBgImage =
    "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=2000&q=85";

  useEffect(() => {
    let cancelled = false;
    fetch("/api/hero", { cache: "no-store" })
      .then((response) => response.json())
      .then((data) => {
        if (cancelled || !data?.ok || !Array.isArray(data.slides) || data.slides.length === 0) {
          return;
        }
        const next = (data.slides as HeroSlide[]).map((slide) => ({
          ...slide,
          bgImage: mediaUrl(slide.bgImage) || slide.bgImage,
          subcategories: (slide.subcategories || []).map((sub) => ({
            ...sub,
            image: mediaUrl(sub.image) || sub.image,
          })),
        }));
        setHeroCategories(next);
        setCurrentSlide(0);
        setActiveSubIndex(0);
      })
      .catch(() => {
        // Keep JSON fallbacks if the API is unavailable.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isAutoPlaying || heroCategories.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => {
        const next = (prev + 1) % heroCategories.length;
        setActiveSubIndex(0);
        return next;
      });
    }, 3000);
    return () => clearInterval(timer);
  }, [isAutoPlaying, heroCategories.length]);

  useEffect(() => {
    if (currentSlide >= heroCategories.length) setCurrentSlide(0);
  }, [heroCategories.length, currentSlide]);

  const activeCategory = heroCategories[currentSlide] || heroCategories[0];
  const activeSubcategory =
    activeCategory?.subcategories?.[activeSubIndex] ||
    activeCategory?.subcategories?.[0];

  const handleSlideChange = (newIndex: number) => {
    setCurrentSlide(newIndex);
    setActiveSubIndex(0);
  };

  if (!activeCategory || !activeSubcategory) return null;

  return (
    <section
      className="relative min-h-[620px] lg:min-h-[720px] text-white overflow-hidden flex items-center justify-center py-14 lg:py-20"
      onMouseEnter={() => setIsAutoPlaying(false)}
      onMouseLeave={() => setIsAutoPlaying(true)}
    >
      <div className="absolute inset-0 z-0 overflow-hidden">
        {heroCategories.map((slide, idx) => (
          <div
            key={slide.id || idx}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              currentSlide === idx
                ? "opacity-100 scale-100"
                : "opacity-0 scale-105 pointer-events-none"
            }`}
          >
            <img
              src={slide.bgImage || fallbackBgImage}
              alt={slide.title}
              className="h-full w-full object-cover object-center"
              onError={(e) => {
                e.currentTarget.src = fallbackBgImage;
              }}
            />
          </div>
        ))}

        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/55 to-slate-950/30" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-slate-950/40" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 flex flex-col justify-center">
            <Reveal variant="up" delay={50}>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#0090d0]/50 bg-[#0090d0]/15 px-4 py-1.5 backdrop-blur-md mb-5 shadow-lg shadow-sky-950/20">
                <Sparkles
                  className="h-3.5 w-3.5 text-[#0090d0] animate-spin"
                  style={{ animationDuration: "8s" }}
                />
                <span className="text-xs font-bold uppercase tracking-widest text-sky-300">
                  {hero.eyebrow}
                </span>
              </div>
            </Reveal>

            <Reveal variant="up" delay={150}>
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1] text-white mb-5 drop-shadow-md">
                Furniture for Work, Learning and{" "}
                <span className="block text-transparent bg-clip-text bg-gradient-to-r from-[#0090d0] via-sky-300 to-[#e31e24]">
                  Everyday Living
                </span>
              </h1>
            </Reveal>

            <Reveal variant="up" delay={250}>
              <p className="text-base sm:text-lg text-slate-200 leading-relaxed mb-8 max-w-xl font-normal drop-shadow">
                Find practical furniture and facility solutions for homes, offices, schools and commercial spaces with Atlanta World. Explore plastic chairs and tables, ergonomic office seating, classroom desks, institutional furniture, steel storage and commercial dustbins—all designed to meet the needs of busy, everyday environments.
              </p>
            </Reveal>

            <Reveal variant="up" delay={350}>
              <div className="flex flex-wrap items-center gap-4 mb-8">
                <Link
                  href="/products"
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#0090d0] px-7 py-4 text-sm sm:text-base font-bold uppercase tracking-wider text-white shadow-xl shadow-sky-950/40 hover:bg-[#0073ab] hover:shadow-2xl hover:scale-105 transition-all duration-300 group"
                >
                  <span>Explore Products</span>
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Link>

                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-950/60 backdrop-blur-md px-6 py-4 text-sm sm:text-base font-bold text-emerald-300 hover:bg-emerald-900/80 shadow-lg transition duration-300 hover:scale-105"
                >
                  <MessageSquare className="h-4 w-4 text-emerald-400" />
                  <span>Request a Quote</span>
                </Link>
              </div>
            </Reveal>

            <Reveal variant="up" delay={450}>
              <div className="grid grid-cols-2 gap-3 pt-6 border-t border-white/15 text-xs sm:text-sm text-slate-200 font-semibold">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#0090d0] shrink-0" />
                  <span>100% Virgin Polymer</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#0090d0] shrink-0" />
                  <span>Pan-India Supply</span>
                </div>
              </div>
            </Reveal>
          </div>

          <div className="lg:col-span-5 relative">
            <Reveal variant="scale" delay={200}>
              <div className="relative rounded-3xl overflow-hidden shadow-2xl border border-white/20 bg-slate-900/90 backdrop-blur-2xl p-5 group transition-all">
                <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <span className="text-xs sm:text-sm font-extrabold text-sky-300 uppercase tracking-wider">
                      {activeCategory.categoryName}
                    </span>
                    <Link
                      href={activeCategory.categoryLink}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#e31e24] hover:text-red-400 underline underline-offset-2 ml-1"
                    >
                      View All &rarr;
                    </Link>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-block h-2 w-2 rounded-full bg-[#0090d0] animate-ping" />
                    <span className="text-xs font-extrabold text-slate-400">
                      0{currentSlide + 1} / 0{heroCategories.length}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 mb-3">
                  {activeCategory.subcategories.map((sub, sIdx) => (
                    <Link
                      key={`${sub.href}-${sIdx}`}
                      href={sub.href}
                      onMouseEnter={() => setActiveSubIndex(sIdx)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase transition-all ${
                        activeSubIndex === sIdx
                          ? "bg-[#0090d0] text-white shadow-sm font-extrabold scale-105"
                          : "bg-white/10 text-slate-300 hover:bg-white/20 hover:text-white border border-white/10"
                      }`}
                    >
                      {sub.name}
                    </Link>
                  ))}
                </div>

                <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-white shadow-inner mb-3 flex items-center justify-center p-3">
                  <img
                    key={activeSubcategory.image}
                    src={activeSubcategory.image || fallbackProductImage}
                    alt={activeSubcategory.productTitle}
                    className="h-full w-full object-contain transition-all duration-500 group-hover:scale-105"
                    onError={(e) => {
                      e.currentTarget.src = fallbackProductImage;
                    }}
                  />
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#0090d0] block">
                      {activeSubcategory.name}
                    </span>
                    <h4 className="text-sm sm:text-base font-extrabold text-white line-clamp-1">
                      {activeSubcategory.productTitle}
                    </h4>
                    <span className="text-xs text-slate-300 font-medium">
                      {activeSubcategory.price}
                    </span>
                  </div>

                  <Link
                    href={activeSubcategory.href}
                    className="rounded-xl bg-[#e31e24] hover:bg-[#c5161b] text-white px-4 py-2 text-xs font-bold transition shrink-0 shadow-lg"
                  >
                    View Models &rarr;
                  </Link>
                </div>

                <button
                  onClick={() =>
                    handleSlideChange(
                      (currentSlide - 1 + heroCategories.length) % heroCategories.length,
                    )
                  }
                  className="absolute left-2 top-[48%] -translate-y-1/2 z-30 h-8 w-8 rounded-full bg-black/70 backdrop-blur-md text-white hover:bg-[#0090d0] shadow-lg flex items-center justify-center transition hover:scale-110 border border-white/20"
                  aria-label="Previous slide"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={() =>
                    handleSlideChange((currentSlide + 1) % heroCategories.length)
                  }
                  className="absolute right-2 top-[48%] -translate-y-1/2 z-30 h-8 w-8 rounded-full bg-black/70 backdrop-blur-md text-white hover:bg-[#0090d0] shadow-lg flex items-center justify-center transition hover:scale-110 border border-white/20"
                  aria-label="Next slide"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
