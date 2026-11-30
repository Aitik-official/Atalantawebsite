"use client";

import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import Reveal from "./Reveal";
import { mediaUrl } from "@/lib/media";
import { useCatalog } from "./CatalogProvider";

const solutions = [
  {
    categorySlug: "plastic-furniture",
    title: "Plastic Furniture",
    description:
      "Discover plastic chairs, dining tables and stools for homes, events, cafeterias and gathering spaces. Choose from a range of styles for everyday use and larger seating requirements.",
    button: "Explore Plastic Furniture",
    href: "/plastic-furniture",
  },
  {
    categorySlug: "office-furniture",
    title: "Office Furniture & Institutional Furniture",
    description:
      "Create a comfortable, organised workspace with executive and director chairs, visitor seating, office desks and steel wardrobes. Find furniture for workstations, meeting rooms, reception areas and staff spaces. Atlanta World offers furniture solutions for schools, colleges and institutions.",
    button: "Office Furniture & Institutions",
    href: "/office-furniture",
  },
  {
    categorySlug: "waste-management",
    title: "Commercial Dustbins",
    description:
      "Support cleaner, more organised spaces with wheeled dustbins for commercial and community settings. Explore bin sizes suited to offices, facilities and larger waste collection needs.",
    button: "View Dustbins",
    href: "/waste-management",
  },
];

export default function HomeSolutions() {
  const { categories } = useCatalog();

  return (
    <section className="py-16 lg:py-24 bg-gradient-to-b from-slate-50 via-white to-slate-50 text-slate-900 relative overflow-hidden border-b border-slate-200">
      <div className="absolute top-1/2 left-0 w-96 h-96 bg-sky-200/20 rounded-full blur-3xl pointer-events-none -translate-y-1/2" />
      <div className="absolute top-1/2 right-0 w-96 h-96 bg-rose-200/15 rounded-full blur-3xl pointer-events-none -translate-y-1/2" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal variant="up" delay={50}>
          <div className="mb-12">
            <div className="inline-flex items-center gap-2 rounded-full bg-sky-50 border border-[#0090d0]/30 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#0090d0] mb-3 shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-[#0090d0]" />
              Our Products
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900">
              Furniture Solutions for <span className="gold-gradient-text">Every Space</span>
            </h2>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 items-stretch">
          {solutions.map((item, idx) => {
            const category = categories.find((c) => c.slug === item.categorySlug);
            const image = mediaUrl(category?.image) || "/admin/products/17164641970.png";
            return (
              <Reveal key={item.title} variant="up" delay={idx * 100} className="h-full">
                <div className="group relative flex flex-col h-full rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm hover:shadow-2xl hover:shadow-sky-900/10 transition-all duration-500 hover:-translate-y-2 hover:border-[#0090d0]/50 overflow-hidden">
                  <div className="relative z-10 aspect-[4/3] w-full rounded-2xl bg-gradient-to-b from-slate-50 via-slate-50/50 to-slate-100/60 p-4 flex items-center justify-center mb-5 border border-slate-100 group-hover:border-sky-200/60 transition-all shadow-inner">
                    <img
                      src={image}
                      alt={item.title}
                      className="h-full w-full object-contain drop-shadow-md group-hover:drop-shadow-xl transition-all duration-500 ease-out group-hover:scale-110"
                    />
                  </div>

                  <h3 className="relative z-10 text-lg sm:text-xl font-extrabold text-slate-900 group-hover:text-[#0090d0] transition-colors mb-2">
                    {item.title}
                  </h3>
                  <p className="relative z-10 text-sm text-slate-600 leading-relaxed mb-6">
                    {item.description}
                  </p>

                  <Link
                    href={item.href}
                    className="relative z-10 mt-auto inline-flex items-center justify-between gap-2 rounded-2xl bg-[#0090d0] hover:bg-[#0073ab] px-5 py-3 text-xs sm:text-sm font-bold uppercase tracking-wider text-white shadow-sm transition"
                  >
                    <span>{item.button}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </Reveal>
            );
          })}
        </div>

        <Reveal variant="up" delay={100}>
          <div className="mt-14 max-w-3xl mx-auto text-center">
            <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-3">
              Find the Right Furniture for Your Needs
            </h3>
            <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
              Whether you are furnishing one room or planning a larger order, Atlanta World offers furniture for a range of spaces and uses. Browse the product range or contact the team to discuss your requirements, product details and bulk enquiries.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
