/**
 * Product boundaries for the native app. These pure functions decide UI actions;
 * they do not validate receipts or replace authorization on a content API.
 * A backend must validate payment/provider events before issuing an entitlement and
 * authorize every protected media/content request independently.
 */
export type DigitalKind =
  "article" | "video" | "audio" | "ebook" | "course" | "atlas" | "neuro";

type ProductBase = {
  id: string;
  title: string;
};

export type FreeContent = ProductBase & {
  fulfillment: "digital";
  kind: DigitalKind;
  access: "free";
  externalCheckout?: never;
};

export type PaidContent = ProductBase & {
  fulfillment: "digital";
  kind: DigitalKind;
  access: "purchase" | "subscription";
  storeProducts?: { ios?: string; android?: string };
  externalCheckout?: never;
};

export type PhysicalProduct = ProductBase & {
  fulfillment: "physical";
  kind: "clothing" | "paper-book" | "accessory";
  /** Exact checkout URL for the physical item; never a digital paywall. */
  externalCheckout?: string;
};

export type Product = FreeContent | PaidContent | PhysicalProduct;

export type Viewer =
  { status: "guest" } | { status: "authenticated"; userId: string };

/** Transport contract from the trusted entitlement service, not local storage. */
export type VerifiedEntitlement = {
  userId: string;
  contentId: string;
  verification: "server-verified";
  status: "active" | "revoked";
  provider:
    "app-store" | "google-play" | "website" | "getcourse" | "administrator";
  /** Epoch milliseconds. Null denotes a verified non-expiring purchase. */
  expiresAt: number | null;
};

export type AccessDecision =
  | { allowed: true; reason: "free" | "catalogue" | "entitled" }
  | { allowed: false; reason: "sign-in-required" | "entitlement-required" };

/** Browsing metadata and free material never requires a user account. */
export function canBrowse(): true {
  return true;
}

export function resolveContentAccess(
  product: Product,
  viewer: Viewer,
  entitlements: readonly VerifiedEntitlement[] = [],
  now: number = Date.now(),
): AccessDecision {
  if (product.fulfillment === "physical") {
    return { allowed: true, reason: "catalogue" };
  }
  if (product.access === "free") {
    return { allowed: true, reason: "free" };
  }
  if (viewer.status === "guest") {
    return { allowed: false, reason: "sign-in-required" };
  }

  const hasEntitlement =
    Boolean(viewer.userId.trim() && product.id.trim()) &&
    Number.isFinite(now) &&
    entitlements.some(
      (entitlement) =>
        entitlement.verification === "server-verified" &&
        entitlement.status === "active" &&
        entitlement.userId === viewer.userId &&
        entitlement.contentId === product.id &&
        ((entitlement.expiresAt === null && product.access === "purchase") ||
          (entitlement.expiresAt !== null &&
            Number.isFinite(entitlement.expiresAt) &&
            entitlement.expiresAt > now)),
    );

  return hasEntitlement
    ? { allowed: true, reason: "entitled" }
    : { allowed: false, reason: "entitlement-required" };
}

export type CheckoutReadiness = {
  platform: "ios" | "android";
  /** False until publisher, region, products and native billing are configured. */
  digitalBillingReady: boolean;
  /** False until the physical commerce path has been independently verified. */
  physicalCheckoutReady: boolean;
};

export type CheckoutAction =
  | { type: "none"; reason: "free-content" }
  | {
      type: "unavailable";
      reason: "billing-not-configured" | "checkout-not-verified";
    }
  | { type: "in-app-purchase"; productId: string }
  | { type: "external-checkout"; url: string };

/** Never emits an external checkout action for a digital product. */
export function resolveCheckoutAction(
  product: Product,
  readiness: CheckoutReadiness,
): CheckoutAction {
  if (product.fulfillment === "digital") {
    if (product.access === "free") {
      return { type: "none", reason: "free-content" };
    }
    const productId = product.storeProducts?.[readiness.platform]?.trim();
    return readiness.digitalBillingReady && productId
      ? { type: "in-app-purchase", productId }
      : { type: "unavailable", reason: "billing-not-configured" };
  }

  if (!readiness.physicalCheckoutReady || !product.externalCheckout) {
    return { type: "unavailable", reason: "checkout-not-verified" };
  }
  try {
    const url = new URL(product.externalCheckout);
    if (url.protocol !== "https:" || url.username || url.password) {
      return { type: "unavailable", reason: "checkout-not-verified" };
    }
    return { type: "external-checkout", url: url.toString() };
  } catch {
    return { type: "unavailable", reason: "checkout-not-verified" };
  }
}
