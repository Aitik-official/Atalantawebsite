"use client";

import { useState, useEffect } from "react";
import { Star, Quote, Building2, CheckCircle, ShieldCheck } from "lucide-react";
import type { Testimonial } from "@/lib/catalog-types";
import { testimonials as fallbackTestimonials } from "@/data/site";
import Reveal from "./Reveal";

type ReviewCard = Pick<Testimonial, "quote" | "author" | "role" | "company" | "rating">;

const fallbackReviews: ReviewCard[] = fallbackTestimonials.map((item) => ({
  quote: item.quote,
  author: item.author,
  role: item.role,
  company: item.company,
  rating: item.rating,
}));

export default function ClientReviews() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [allReviews, setAllReviews] = useState<ReviewCard[]>(fallbackReviews);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/testimonials", { cache: "no-store" })
      .then((response) => response.json())
      .then((data) => {
        if (cancelled || !data?.ok || !Array.isArray(data.testimonials)) return;
        const next = (data.testimonials as Testimonial[])
          .filter((item) => item.visible !== false && item.quote?.trim() && item.author?.trim())
          .map((item) => ({
            quote: item.quote,
            author: item.author,
            role: item.role || "",
            company: item.company || "",
            rating: item.rating || 5,
          }));
        if (next.length > 0) setAllReviews(next);
      })
      .catch(() => {
        // Keep bundled fallbacks if the API is unavailable.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (isHovered || allReviews.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % allReviews.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [isHovered, allReviews.length]);

  useEffect(() => {
    if (currentIndex >= allReviews.length) setCurrentIndex(0);
  }, [allReviews.length, currentIndex]);

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev === 0 ? allReviews.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % allReviews.length);
  };

  if (allReviews.length === 0) return null;

  return (
    <section className="py-20 lg:py-28 bg-slate-50 text-slate-900 relative border-t border-slate-200 overflow-hidden">
      <div className="absolute top-1/2 left-0 w-72 h-72 bg-sky-200/20 rounded-full blur-3xl pointer-events-none -translate-y-1/2" />
      <div className="absolute top-1/2 right-0 w-72 h-72 bg-[#0090d0]/10 rounded-full blur-3xl pointer-events-none -translate-y-1/2" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal variant="up" delay={50}>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-sky-50 border border-[#0090d0]/30 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#0090d0] mb-3 shadow-xs">
                <Building2 className="h-3.5 w-3.5 text-[#0090d0]" />
                Verified Client Feedback
              </div>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900">
                Trusted by Leaders <span className="gold-gradient-text">Across India</span>
              </h2>
              <p className="text-slate-600 text-sm sm:text-base mt-2 max-w-2xl">
                Read how educational institutions, corporate offices, banquet chains, and municipal bodies evaluate Atlanta’s commercial durability.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className="text-xs font-bold text-slate-500 mr-2">
                {currentIndex + 1} / {allReviews.length}
              </span>
              <button
                onClick={handlePrev}
                aria-label="Previous review"
                className="h-10 w-10 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-[#0090d0] hover:text-white transition shadow-sm hover:scale-105"
              >
                ←
              </button>
              <button
                onClick={handleNext}
                aria-label="Next review"
                className="h-10 w-10 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-[#0090d0] hover:text-white transition shadow-sm hover:scale-105"
              >
                →
              </button>
            </div>
          </div>
        </Reveal>

        <div
          className="relative overflow-hidden w-full py-4"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          <div className="absolute left-0 top-0 bottom-0 w-12 md:w-24 bg-gradient-to-r from-slate-50 to-transparent z-10 pointer-events-none" />
          <div className="absolute right-0 top-0 bottom-0 w-12 md:w-24 bg-gradient-to-l from-slate-50 to-transparent z-10 pointer-events-none" />

          <div
            className="flex gap-6 transition-transform duration-500 ease-in-out"
            style={{
              transform: `translateX(-${currentIndex * 360}px)`,
            }}
          >
            {allReviews.concat(allReviews).map((item, idx) => (
              <div
                key={`${item.author}-${idx}`}
                className="w-[320px] sm:w-[380px] lg:w-[420px] shrink-0 transition-transform duration-300 hover:scale-[1.02] flex flex-col"
              >
                <div className="relative h-full flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-7 sm:p-8 shadow-sm hover:shadow-xl hover:border-[#0090d0]/40 transition duration-300">
                  <div>
                    <div className="flex items-center justify-between gap-4 mb-5">
                      <div className="h-10 w-10 rounded-2xl bg-sky-50 border border-[#0090d0]/30 flex items-center justify-center text-[#0090d0]">
                        <Quote className="h-5 w-5" />
                      </div>
                      <div className="flex items-center gap-1 text-amber-500 bg-sky-50/70 border border-sky-200/60 px-2.5 py-1 rounded-full text-xs font-bold">
                        {[...Array(item.rating)].map((_, i) => (
                          <Star key={i} className="h-3.5 w-3.5 fill-current" />
                        ))}
                        <span className="ml-1 text-slate-800 text-[11px]">
                          {(item.rating || 5).toFixed(1)}
                        </span>
                      </div>
                    </div>

                    <p className="text-slate-700 text-sm sm:text-base leading-relaxed mb-6 font-medium italic">
                      "{item.quote}"
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <h4 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-1.5">
                        {item.author}
                        <CheckCircle className="h-4 w-4 text-[#0090d0]" />
                      </h4>
                      {item.role ? (
                        <p className="text-xs text-[#0090d0] font-bold mt-0.5">{item.role}</p>
                      ) : null}
                      {item.company ? (
                        <p className="text-xs text-slate-500 font-medium">{item.company}</p>
                      ) : null}
                    </div>

                    <div
                      className="h-8 w-8 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0"
                      title="Verified Institutional Buyer"
                    >
                      <ShieldCheck className="h-4 w-4" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between mt-8 pt-4 border-t border-slate-200 text-xs text-slate-500 font-medium">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Auto-rotating feedback loop · Hover to pause</span>
          </div>

          <div className="flex items-center gap-1.5">
            {allReviews.map((_, dotIdx) => (
              <button
                key={dotIdx}
                onClick={() => setCurrentIndex(dotIdx)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  currentIndex === dotIdx
                    ? "w-7 bg-[#0090d0]"
                    : "w-2 bg-slate-300 hover:bg-slate-400"
                }`}
                aria-label={`Go to review ${dotIdx + 1}`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
