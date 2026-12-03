// The CV-distribution service's catalogue.
//
// **The service is closed** (3 December 2026, the owner's decision): the
// /cv-distribution page, its links and its copy were removed, and
// `api/service-request` answers 410. The catalogue stays for two readers only:
// the payment webhook, which must still recognise these Buy Me a Coffee extras
// (a late payment or a refund for an order already taken, and telling our
// products from the Română app's), and `/admin/service-requests`, the record of
// the orders that came in. Hide the extras in Buy Me a Coffee rather than
// deleting a line here.
//
// Prices are the ones agreed with the partner who runs the mailing, already
// carrying the agreed markup (+10% on the expensive packages, +20% on the cheap
// ones), converted at 1 € = 52 ₴ and 1 $ = 45 ₴ and rounded. Whole units only —
// nobody prices a mailing at $23.60.
//
// **The page quotes `usd`, and only `usd`** — the checkout charges in dollars,
// and a price the reader is shown must be the price they are charged. `eur` is
// kept because `/admin/service-requests` records and reports both, and because
// the day a euro provider is used it is the number to quote.

import type { Lang } from "@/lib/langs";

export type PackageGroup = "fleet" | "general" | "monthly" | "extra";

export type BlastPackage = {
  code: string;
  /** Product names that read the same in every language stay here; the rest are
   *  looked up per language in `CvBlastCopy.packages`. */
  name?: string;
  group: PackageGroup;
  eur: number;
  usd: number;
  /** Size of the address base. Null for items that are not a mailing. */
  addresses: number | null;
  /** How many times the CV goes out to that base. */
  sends: number;
  /** Whether the price is one-off or monthly. */
  recurring?: boolean;
  /** Fleet tags, English throughout the site (vessel types are stored in English). */
  tags: string;
  /**
   * The checkout link for this package — a Stripe Payment Link or whatever the
   * provider gives. Paste it here and the page changes behaviour on its own:
   * the "nothing is on sale yet" banner disappears and the form's success panel
   * turns into a pay step. While every package is empty the page stays a request
   * collector, which is what it was built as.
   *
   * The request is saved *before* the reader is sent to pay, on purpose: someone
   * who abandons the checkout is still a lead, and their CV is already in hand.
   * Match a payment to its request by the email address.
   */
  payUrl?: string;
};

/** The checkout for every monthly package — they cost the same. */
const MONTHLY_PAY_URL = "https://buymeacoffee.com/seajobs.pro/e/588425";

export const BLAST_PACKAGES: BlastPackage[] = [
  // Narrow bases: fewer addresses, but every one of them hires this fleet.
  { code: "offshore",   name: "Offshore MAX",                      group: "fleet", eur: 30, usd: 35, addresses: 5400, sends: 1, tags: "Offshore · Merchant", payUrl: "https://buymeacoffee.com/Seajobs.pro/e/577095" },
  { code: "offshore2",  name: "Offshore MAX ×2",                   group: "fleet", eur: 43, usd: 50, addresses: 4900, sends: 2, tags: "Offshore · Merchant", payUrl: "https://buymeacoffee.com/seajobs.pro/e/577118" },
  { code: "tanker_gas", name: "Tanker + GAS Fleet",                group: "fleet", eur: 34, usd: 40, addresses: 2400, sends: 3, tags: "Tanker · GAS · Merchant", payUrl: "https://buymeacoffee.com/seajobs.pro/e/580665" },
  { code: "bulk",       name: "Bulk Carrier MAX",                  group: "fleet", eur: 26, usd: 30, addresses: 1060, sends: 3, tags: "Bulker · Merchant", payUrl: "https://buymeacoffee.com/seajobs.pro/e/580668" },
  { code: "container",  name: "Container MAX",                     group: "fleet", eur: 22, usd: 25, addresses: 740,  sends: 3, tags: "Container · Merchant", payUrl: "https://buymeacoffee.com/seajobs.pro/e/580670" },
  { code: "roro",       name: "RO-RO · Ferry · Passenger · Yacht", group: "fleet", eur: 26, usd: 30, addresses: 810,  sends: 3, tags: "RO-RO · Merchant", payUrl: "https://buymeacoffee.com/seajobs.pro/e/580673" },

  { code: "gen_max_ua", group: "general", eur: 43, usd: 50, addresses: 14000, sends: 1, tags: "all fleets", payUrl: "https://buymeacoffee.com/seajobs.pro/e/580677" },
  { code: "gen_mid",    group: "general", eur: 37, usd: 43, addresses: 11000, sends: 1, tags: "all fleets", payUrl: "https://buymeacoffee.com/seajobs.pro/e/580679" },
  { code: "gen_std",    group: "general", eur: 31, usd: 36, addresses: 9600,  sends: 1, tags: "all fleets", payUrl: "https://buymeacoffee.com/seajobs.pro/e/580675" },
  { code: "gen_eco",    group: "general", eur: 26, usd: 30, addresses: 7100,  sends: 1, tags: "all fleets", payUrl: "https://buymeacoffee.com/seajobs.pro/e/580674" },
  { code: "ua_crewing", group: "general", eur: 22, usd: 25, addresses: 700,   sends: 3, tags: "all fleets", payUrl: "https://buymeacoffee.com/seajobs.pro/e/580681" },
  { code: "crew_sites", group: "general", eur: 26, usd: 30, addresses: 1600,  sends: 3, tags: "Maritime Zone · Crewell · Crewdate · Ukrcrewing", payUrl: "https://buymeacoffee.com/seajobs.pro/e/580682" },

  // One price, different cadence: the narrower the base, the more often it can
  // be mailed without burning it out. One price also means one checkout: the
  // five share MONTHLY_PAY_URL, and which package was bought comes from the
  // request the payment is matched to by e-mail, not from the product.
  { code: "full_offshore",  name: "Full Offshore",  group: "monthly", eur: 99, usd: 115, addresses: null, sends: 5,  recurring: true, tags: "Offshore · Merchant", payUrl: MONTHLY_PAY_URL },
  { code: "full_tanker",    name: "Full Tanker",    group: "monthly", eur: 99, usd: 115, addresses: null, sends: 11, recurring: true, tags: "Tanker · Merchant", payUrl: MONTHLY_PAY_URL },
  { code: "full_bulk",      name: "Full Bulk",      group: "monthly", eur: 99, usd: 115, addresses: null, sends: 16, recurring: true, tags: "Bulker · Merchant", payUrl: MONTHLY_PAY_URL },
  { code: "full_container", name: "Full Container", group: "monthly", eur: 99, usd: 115, addresses: null, sends: 16, recurring: true, tags: "Container · Merchant", payUrl: MONTHLY_PAY_URL },
  { code: "full_general",   name: "Full General",   group: "monthly", eur: 99, usd: 115, addresses: null, sends: 4,  recurring: true, tags: "all fleets", payUrl: MONTHLY_PAY_URL },

  { code: "application_form", group: "extra", eur: 17, usd: 20, addresses: null, sends: 0, tags: "PDF · Word" },
];
