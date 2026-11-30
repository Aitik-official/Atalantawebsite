import { Metadata } from "next";
import CategoryView from "@/components/CategoryView";

export const metadata: Metadata = {
  title: "Office & Institutional Furniture | Atlanta Furniture",
  description: "Heavy-duty CRCA computer tables, corporate office desks, institutional visitor chairs, and hostel beds.",
};

export default function OfficeInstitutionalPage() {
  return <CategoryView categorySlug="office-institutional" />;
}
