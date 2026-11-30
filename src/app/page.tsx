import type { Metadata } from "next";
import Link from "next/link";
import Hero from "@/components/Hero";
import HomeSolutions from "@/components/HomeSolutions";
import FeaturedPlasticSection from "@/components/FeaturedPlasticSection";
import HomeCategoryShowcases from "@/components/HomeCategoryShowcases";
import WhyChooseUs from "@/components/WhyChooseUs";
import ClientReviews from "@/components/ClientReviews";
import { ArrowRight, MessageSquare, Factory } from "lucide-react";
import { site } from "@/data/site";

export const metadata: Metadata = {
  title: { absolute: "Atlanta Furniture & Institutional Solutions | Atlanta World" },
  description:
    "Shop plastic chairs, ergonomic office furniture, school desks, steel storage and commercial dustbins from Atlanta World. Explore furniture for homes, offices, schools and commercial spaces across India.",
  keywords: [
    "Plastic furniture in India",
    "Office furniture supplier",
    "Executive and director chairs",
    "School furniture and student desks",
    "Institutional furniture",
    "Commercial dustbins with wheels",
    "Steel office wardrobes",
    "Furniture supplier in Mumbai",
  ],
};

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-900">
      {/* 1. Luxury Hero Section */}
      <Hero />

      {/* 2. Furniture Solutions for Every Space */}
      <HomeSolutions />

      {/* 3. Modern Featured Atlanta Plastic Furniture Showcase */}
      <FeaturedPlasticSection />

      {/* 4. Distinct Category Showcase Sections (Office, Institutional, Waste Management) */}
      <HomeCategoryShowcases />

      {/* 5. The Atlanta Quality Standard & Manufacturing Pillars */}
      <WhyChooseUs />

      {/* 6. Client Feedback & Testimonials */}
      <ClientReviews />

      {/* 8. Bottom Direct Factory CTA */}
      <section className="py-16 bg-slate-50 text-slate-900 border-t border-slate-200 relative overflow-hidden">
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center max-w-4xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-sky-50 border border-[#0090d0]/40 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-[#0090d0] mb-4">
            <Factory className="h-4 w-4 text-[#e31e24]" />
            Direct Factory Sourcing
          </div>

          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 mb-5 leading-tight">
            Get a Quote from Atlanta World
          </h2>

          <p className="text-slate-600 text-sm sm:text-base leading-relaxed mb-8 max-w-2xl mx-auto">
            Looking for office furniture, classroom desks, plastic seating or commercial dustbins? Contact Atlanta World to enquire about products and bulk orders.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-2xl bg-[#0090d0] hover:bg-[#0073ab] px-8 py-4 text-sm font-bold uppercase tracking-wider text-white shadow-lg transition"
            >
              <span>Request a Quote</span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <a
              href={site.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-2xl border border-emerald-600/30 bg-emerald-50 px-7 py-4 text-sm font-bold text-emerald-800 hover:bg-emerald-100 shadow-sm transition"
            >
              <MessageSquare className="h-4 w-4 text-emerald-600" />
              <span>Contact Us</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
