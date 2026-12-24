import { redirect } from "next/navigation";

export default function LegacyStockCountRedirect() {
  redirect("/inventory/control");
}
