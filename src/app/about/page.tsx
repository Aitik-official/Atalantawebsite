import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: "About Atlanta World | Furniture Supplier in India" },
  description:
    "Atlanta World provides practical furniture solutions for homes, offices, schools and commercial spaces. Based in Vasai, Maharashtra, Atlanta World serves customers across India.",
};

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#faf9f6] text-stone-900">
      {/* Header Banner */}
      <section className="relative py-20 lg:py-24 bg-[#faf8f5] text-stone-900 border-b border-stone-200 overflow-hidden">
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 mb-6">
              About <span className="brand-gradient-text">Atlanta World</span>
            </h1>
            <p className="text-slate-600 text-base sm:text-lg leading-relaxed">
              Atlanta World provides practical furniture solutions for homes, offices, schools and commercial spaces. Our product range includes plastic chairs and tables, ergonomic office chairs, school desks, institutional furniture, steel storage and commercial dustbins.
            </p>
          </div>
        </div>
      </section>

      {/* Company Overview */}
      <section className="py-16 lg:py-24 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl space-y-5">
          <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
            We focus on dependable quality, functional design and products suited to everyday use. Our team supports customers with product guidance and responsive service, from choosing the right furniture to coordinating larger orders.
          </p>
          <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
            For offices, educational institutions and commercial facilities, we can discuss customized solutions based on your space, product requirements and order quantity. Based in Vasai, Maharashtra, Atlanta World serves customers across India.
          </p>
        </div>
      </section>
    </div>
  );
}
