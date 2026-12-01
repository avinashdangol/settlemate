/**
 * Site-wide configuration. Social links are empty until real accounts exist —
 * we don't render links to profiles that aren't there. Add them here when ready.
 */
export const siteConfig = {
  name: "SettleMate",
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "",
};

export const socialLinks: { label: string; href: string }[] = [
  // { label: "Instagram", href: "https://instagram.com/..." },
  // { label: "LinkedIn", href: "https://www.linkedin.com/company/..." },
];
