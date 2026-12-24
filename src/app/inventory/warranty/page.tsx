import { redirect } from "next/navigation";

export default function LegacyWarrantyRedirect() {
  redirect("/inventory/control");
}
