import type { Metadata } from "next";
import { AccountView } from "@/components/account/account-view";

export const metadata: Metadata = { title: "Account", description: "Optional sign-in for short links and a bio page of your own." };

export default function AccountPage() {
  return <AccountView />;
}
