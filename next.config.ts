import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "atlantaworld.in",
      },
      {
        protocol: "https",
        hostname: "www.atlantaworld.in",
      },
    ],
  },
  async redirects() {
    return [
      // Testimonials page was removed; send old links to the Clients page.
      { source: "/testimonials", destination: "/clients", permanent: true },
      { source: "/testimonial", destination: "/clients", permanent: true },
      // Office & Institutional sub-categories merged into Office Furniture.
      ...["office-institutional", "institutional-furniture"].flatMap((base) => [
        {
          source: `/${base}/student-benches`,
          destination: "/office-furniture/student-desk",
          permanent: true,
        },
        {
          source: `/${base}/student-desk`,
          destination: "/office-furniture/student-desk",
          permanent: true,
        },
        {
          source: `/${base}/storage`,
          destination: "/office-furniture/wardrobes",
          permanent: true,
        },
        {
          source: `/${base}/visitor-chair`,
          destination: "/office-furniture/visitor-chairs",
          permanent: true,
        },
      ]),
      // Plastic Furniture merges: cabinets+shoe racks, dining/stools → others.
      {
        source: "/plastic-furniture/shoe-racks",
        destination: "/plastic-furniture/cabinets",
        permanent: true,
      },
      {
        source: "/plastic-furniture/dining-tables",
        destination: "/plastic-furniture/others",
        permanent: true,
      },
      {
        source: "/plastic-furniture/stools",
        destination: "/plastic-furniture/others",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/admin/products/:file",
        destination: "/api/media/:file",
      },
    ];
  },
};

export default nextConfig;
