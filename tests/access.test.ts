import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  canBrowse,
  resolveCheckoutAction,
  resolveContentAccess,
  type CheckoutReadiness,
  type FreeContent,
  type PaidContent,
  type PhysicalProduct,
  type VerifiedEntitlement,
  type Viewer,
} from "../src/domain/access.ts";

const NOW = Date.UTC(2026, 9, 22, 9);
const guest: Viewer = { status: "guest" };
const member: Viewer = { status: "authenticated", userId: "reader-1" };
const course: PaidContent = {
  id: "course-1",
  title: "Обучение",
  fulfillment: "digital",
  kind: "course",
  access: "purchase",
  storeProducts: { ios: "course.ios", android: "course.android" },
};
const free: FreeContent = {
  id: "article-1",
  title: "Знакомство",
  fulfillment: "digital",
  kind: "article",
  access: "free",
};
const shirt: PhysicalProduct = {
  id: "clothing-1",
  title: "Одежда",
  fulfillment: "physical",
  kind: "clothing",
  externalCheckout: "https://shop.example.test/physical/clothing-1",
};
const active: VerifiedEntitlement = {
  userId: "reader-1",
  contentId: "course-1",
  verification: "server-verified",
  status: "active",
  provider: "app-store",
  expiresAt: NOW + 1000,
};
const ready: CheckoutReadiness = {
  platform: "ios",
  digitalBillingReady: true,
  physicalCheckoutReady: true,
};

describe("browse and protected content", () => {
  it("lets a guest browse metadata and read free content without entitlements", () => {
    assert.equal(canBrowse(), true);
    assert.deepEqual(resolveContentAccess(free, guest, [], NOW), {
      allowed: true,
      reason: "free",
    });
    assert.deepEqual(resolveContentAccess(shirt, guest, [], NOW), {
      allowed: true,
      reason: "catalogue",
    });
  });

  it("does not unlock paid material just because a user is signed in", () => {
    assert.deepEqual(resolveContentAccess(course, guest, [active], NOW), {
      allowed: false,
      reason: "sign-in-required",
    });
    assert.deepEqual(resolveContentAccess(course, member, [], NOW), {
      allowed: false,
      reason: "entitlement-required",
    });
  });

  it("accepts an active server-verified right for this exact user and material", () => {
    assert.deepEqual(resolveContentAccess(course, member, [active], NOW), {
      allowed: true,
      reason: "entitled",
    });
  });

  it("uses the same verified rights for website purchases and existing GetCourse access", () => {
    for (const provider of ["website", "getcourse"] as const) {
      const right = { ...active, provider };
      assert.equal(resolveContentAccess(course, member, [right], NOW).allowed, true);
      assert.equal(
        resolveContentAccess(course, member, [{ ...right, status: "revoked" }], NOW).allowed,
        false,
      );
    }
  });

  it("keeps a service subscription separate from a purchased course", () => {
    const subscription: PaidContent = {
      id: "services-membership",
      title: "Сервисы Хамилии",
      fulfillment: "digital",
      kind: "audio",
      access: "subscription",
    };
    const membership: VerifiedEntitlement = {
      ...active,
      contentId: subscription.id,
      provider: "website",
    };
    assert.equal(resolveContentAccess(subscription, member, [membership], NOW).allowed, true);
    assert.equal(resolveContentAccess(course, member, [membership], NOW).allowed, false);
    assert.equal(resolveContentAccess(subscription, member, [membership], NOW + 1000).allowed, false);
    assert.equal(resolveContentAccess(course, member, [active], NOW + 500).allowed, true);
  });

  const invalidRights: [string, Partial<VerifiedEntitlement>][] = [
    ["another user", { userId: "reader-2" }],
    ["another material", { contentId: "course-2" }],
    ["revoked purchase", { status: "revoked" }],
    ["expired purchase", { expiresAt: NOW - 1 }],
    ["exact expiry boundary", { expiresAt: NOW }],
    ["invalid timestamp", { expiresAt: Number.NaN }],
    ["infinite timestamp", { expiresAt: Number.POSITIVE_INFINITY }],
  ];
  for (const [label, patch] of invalidRights) {
    it(`rejects ${label}`, () => {
      assert.equal(
        resolveContentAccess(course, member, [{ ...active, ...patch }], NOW)
          .allowed,
        false,
      );
    });
  }

  it("fails closed for a local/unverified receipt even if all IDs match", () => {
    const forged = {
      ...active,
      verification: "local",
    } as unknown as VerifiedEntitlement;
    assert.equal(
      resolveContentAccess(course, member, [forged], NOW).allowed,
      false,
    );
  });

  it("requires an expiry for a subscription, while a verified one-time purchase may not expire", () => {
    const permanent = { ...active, expiresAt: null };
    assert.equal(
      resolveContentAccess(course, member, [permanent], NOW).allowed,
      true,
    );
    assert.equal(
      resolveContentAccess(
        { ...course, access: "subscription" },
        member,
        [permanent],
        NOW,
      ).allowed,
      false,
    );
    assert.equal(
      resolveContentAccess(
        { ...course, access: "subscription" },
        member,
        [active],
        NOW,
      ).allowed,
      true,
    );
  });

  it("rejects invalid identity, content ID or clock values", () => {
    assert.equal(
      resolveContentAccess(
        course,
        { status: "authenticated", userId: "" },
        [{ ...active, userId: "" }],
        NOW,
      ).allowed,
      false,
    );
    assert.equal(
      resolveContentAccess(
        { ...course, id: "" },
        member,
        [{ ...active, contentId: "" }],
        NOW,
      ).allowed,
      false,
    );
    for (const now of [
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
    ]) {
      assert.equal(
        resolveContentAccess(course, member, [active], now).allowed,
        false,
      );
    }
  });
});

describe("digital and physical checkout boundaries", () => {
  it("never offers a payment action for free material", () => {
    assert.deepEqual(resolveCheckoutAction(free, ready), {
      type: "none",
      reason: "free-content",
    });
  });

  it("selects the platform-specific native store product", () => {
    assert.deepEqual(resolveCheckoutAction(course, ready), {
      type: "in-app-purchase",
      productId: "course.ios",
    });
    assert.deepEqual(
      resolveCheckoutAction(course, { ...ready, platform: "android" }),
      { type: "in-app-purchase", productId: "course.android" },
    );
  });

  it("blocks digital checkout until billing and the exact store product are configured", () => {
    const blocked = { type: "unavailable", reason: "billing-not-configured" };
    assert.deepEqual(
      resolveCheckoutAction(course, { ...ready, digitalBillingReady: false }),
      blocked,
    );
    assert.deepEqual(
      resolveCheckoutAction(
        { ...course, storeProducts: { ios: "   " } },
        ready,
      ),
      blocked,
    );
    assert.deepEqual(
      resolveCheckoutAction(
        { ...course, storeProducts: { ios: "ios-only" } },
        { ...ready, platform: "android" },
      ),
      blocked,
    );
    assert.deepEqual(
      resolveCheckoutAction({ ...course, storeProducts: undefined }, ready),
      blocked,
    );
  });

  it("ignores a digital external URL injected at runtime rather than bypassing native billing", () => {
    const malformed = {
      ...course,
      externalCheckout: "https://shop.example.test/bypass",
    } as unknown as PaidContent;
    assert.deepEqual(resolveCheckoutAction(malformed, ready), {
      type: "in-app-purchase",
      productId: "course.ios",
    });
    assert.deepEqual(
      resolveCheckoutAction(malformed, {
        ...ready,
        digitalBillingReady: false,
      }),
      { type: "unavailable", reason: "billing-not-configured" },
    );
  });

  it("allows a verified physical checkout independently of digital billing", () => {
    assert.deepEqual(
      resolveCheckoutAction(shirt, { ...ready, digitalBillingReady: false }),
      {
        type: "external-checkout",
        url: "https://shop.example.test/physical/clothing-1",
      },
    );
  });

  it("does not present physical checkout before commerce verification", () => {
    assert.deepEqual(
      resolveCheckoutAction(shirt, { ...ready, physicalCheckoutReady: false }),
      {
        type: "unavailable",
        reason: "checkout-not-verified",
      },
    );
  });

  for (const url of [
    undefined,
    "",
    "broken",
    "/checkout",
    "http://example.test",
    "javascript:alert(1)",
    "https://user:password@example.test",
  ]) {
    it(`rejects an unsafe or absent physical checkout URL: ${String(url)}`, () => {
      assert.deepEqual(
        resolveCheckoutAction({ ...shirt, externalCheckout: url }, ready),
        {
          type: "unavailable",
          reason: "checkout-not-verified",
        },
      );
    });
  }

  it("does not confuse checkout readiness with purchased access", () => {
    assert.equal(resolveCheckoutAction(course, ready).type, "in-app-purchase");
    assert.equal(resolveContentAccess(course, member, [], NOW).allowed, false);
  });
});
