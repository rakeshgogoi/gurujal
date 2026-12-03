/**
 * /admin/newsletter — GuruJal's own newsletter sender. Not linked from
 * anywhere on the site and hidden from search engines; every send
 * requires the admin password (checked on the server).
 */
import type { Metadata } from "next";
import { NewsletterConsole } from "./newsletter-console";

export const metadata: Metadata = {
  title: "Newsletter — GuruJal admin",
  robots: { index: false, follow: false },
};

export default function NewsletterAdminPage() {
  return <NewsletterConsole />;
}
