// Owner onboarding state + shared routing helpers.
//
// NOTE: there is no backend endpoint for partner profiles / plans yet, so the
// onboarding data is kept in localStorage, scoped per user. When the API exists,
// swap loadOwnerSetup / saveOwnerSetup for real calls; the pages don't need to change.

const storageKey = (user) => `fd.ownerSetup.${user?.id ?? user?._id ?? "anon"}`;

export function loadOwnerSetup(user) {
  try {
    return JSON.parse(localStorage.getItem(storageKey(user))) || {};
  } catch {
    return {};
  }
}

export function saveOwnerSetup(user, patch) {
  const next = { ...loadOwnerSetup(user), ...patch };
  try {
    localStorage.setItem(storageKey(user), JSON.stringify(next));
  } catch {
    /* storage unavailable (private mode): the flow still works for this session */
  }
  return next;
}

// Where to send someone right after they sign in.
//  - customer -> Home
//  - owner    -> setup (step 2) the first time, Owner Hub afterwards
export function postLoginPath(user) {
  if (user?.role === "owner") {
    return loadOwnerSetup(user).seen ? "/owner/hub" : "/owner/setup/profile";
  }
  return "/";
}

// CTA targets used on Home / Partner Network.
export const listWorkspacePath = (user) =>
  user?.role === "owner" ? postLoginPath(user) : "/get-started?type=owner";

export const comparePlansPath = (user) =>
  user?.role === "owner" ? "/owner/setup/plan" : "/get-started?type=owner";

export const formatEGP = (n) => Number(n).toLocaleString("en-US");

export const ANNUAL_DISCOUNT = 0.2;

export const PLANS = [
  {
    id: "starter",
    name: "Starter Host",
    badge: "Free · 30d",
    badgeTone: "green",
    price: 0,
    period: "/ 30 days",
    summary: "12% booking fee · 1 space listing (up to 10 desks).",
    fee: "12%",
    features: ["Free 30-day listing period", "QR check-in & walk-in folios", "Weekly EGP payouts"],
    note: "No card required. Upgrade anytime.",
  },
  {
    id: "growth",
    name: "Growth Studio",
    badge: "Popular",
    badgeTone: "yellow",
    price: 1900,
    period: "/ month",
    summary: "7% booking fee · Up to 5 spaces & unlimited seats.",
    fee: "7%",
    features: ["Live café & kitchen order tickets", "Up to 5 staff accounts", "Priority search placement"],
    note: "Includes 14-day free trial before your first monthly charge. Cancel anytime.",
  },
  {
    id: "enterprise",
    name: "Enterprise",
    badge: "Multi-branch",
    badgeTone: "gray",
    price: 4800,
    period: "/ month",
    summary: "4% booking fee · Unlimited branches & acoustic pods.",
    fee: "4%",
    features: ["IoT turnstile & smart lock sync", "Daily payouts & VAT invoicing", "Dedicated partner manager"],
    note: "Includes 14-day free trial before your first monthly charge. Cancel anytime.",
  },
];

export const planById = (id) => PLANS.find((p) => p.id === id) || PLANS[1];

// Monthly price shown for a plan under the chosen billing cycle.
export const planPrice = (plan, billing) =>
  billing === "annual" ? Math.round(plan.price * (1 - ANNUAL_DISCOUNT)) : plan.price;
