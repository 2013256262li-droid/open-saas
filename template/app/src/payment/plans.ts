export enum SubscriptionStatus {
  PastDue = "past_due",
  CancelAtPeriodEnd = "cancel_at_period_end",
  Active = "active",
  Deleted = "deleted",
}

export enum PaymentPlanId {
  Hobby = "hobby",
  Pro = "pro",
  Credits10 = "credits10",
  HobbyYearly = "hobby-yearly",
  ProYearly = "pro-yearly",
}

export enum BillingInterval {
  Monthly = "monthly",
  Yearly = "yearly",
}

export interface PaymentPlan {
  id: PaymentPlanId;
  effect: PaymentPlanEffect;
  interval: BillingInterval;
  basePlanId: BasePaymentPlanId;
}

export type PaymentPlanEffect =
  | { kind: "subscription" }
  | { kind: "credits"; amount: number };

export type BasePaymentPlanId = Exclude<PaymentPlanId, PaymentPlanId.HobbyYearly | PaymentPlanId.ProYearly>;

export interface PlanPrice {
  monthly: number;
  yearly: number;
  currency: string;
}

export interface PlanDiscount {
  percentage: number;
  displayText: string;
}

export interface PlanCardInfo {
  name: string;
  description: string;
  features: string[];
}

export interface PlanConfig {
  baseId: BasePaymentPlanId;
  effect: PaymentPlanEffect;
  price: PlanPrice;
  discount?: PlanDiscount;
  cardInfo: PlanCardInfo;
  monthlyPlanId: PaymentPlanId;
  yearlyPlanId?: PaymentPlanId;
}

export const basePaymentPlans: Record<BasePaymentPlanId, { id: BasePaymentPlanId; effect: PaymentPlanEffect }> = {
  [PaymentPlanId.Hobby]: {
    id: PaymentPlanId.Hobby,
    effect: { kind: "subscription" },
  },
  [PaymentPlanId.Pro]: {
    id: PaymentPlanId.Pro,
    effect: { kind: "subscription" },
  },
  [PaymentPlanId.Credits10]: {
    id: PaymentPlanId.Credits10,
    effect: { kind: "credits", amount: 10 },
  },
};

export const paymentPlans: Record<PaymentPlanId, PaymentPlan> = {
  [PaymentPlanId.Hobby]: {
    id: PaymentPlanId.Hobby,
    effect: { kind: "subscription" },
    interval: BillingInterval.Monthly,
    basePlanId: PaymentPlanId.Hobby,
  },
  [PaymentPlanId.HobbyYearly]: {
    id: PaymentPlanId.HobbyYearly,
    effect: { kind: "subscription" },
    interval: BillingInterval.Yearly,
    basePlanId: PaymentPlanId.Hobby,
  },
  [PaymentPlanId.Pro]: {
    id: PaymentPlanId.Pro,
    effect: { kind: "subscription" },
    interval: BillingInterval.Monthly,
    basePlanId: PaymentPlanId.Pro,
  },
  [PaymentPlanId.ProYearly]: {
    id: PaymentPlanId.ProYearly,
    effect: { kind: "subscription" },
    interval: BillingInterval.Yearly,
    basePlanId: PaymentPlanId.Pro,
  },
  [PaymentPlanId.Credits10]: {
    id: PaymentPlanId.Credits10,
    effect: { kind: "credits", amount: 10 },
    interval: BillingInterval.Monthly,
    basePlanId: PaymentPlanId.Credits10,
  },
} as const satisfies Record<PaymentPlanId, PaymentPlan>;

export const planConfigs: Record<BasePaymentPlanId, PlanConfig> = {
  [PaymentPlanId.Hobby]: {
    baseId: PaymentPlanId.Hobby,
    effect: { kind: "subscription" },
    price: {
      monthly: 9.99,
      yearly: 99.99,
      currency: "$",
    },
    discount: {
      percentage: 17,
      displayText: "Save 17%",
    },
    cardInfo: {
      name: "Hobby",
      description: "All you need to get started",
      features: ["Limited monthly usage", "Basic support"],
    },
    monthlyPlanId: PaymentPlanId.Hobby,
    yearlyPlanId: PaymentPlanId.HobbyYearly,
  },
  [PaymentPlanId.Pro]: {
    baseId: PaymentPlanId.Pro,
    effect: { kind: "subscription" },
    price: {
      monthly: 19.99,
      yearly: 199.99,
      currency: "$",
    },
    discount: {
      percentage: 17,
      displayText: "Save 17%",
    },
    cardInfo: {
      name: "Pro",
      description: "Our most popular plan",
      features: ["Unlimited monthly usage", "Priority customer support"],
    },
    monthlyPlanId: PaymentPlanId.Pro,
    yearlyPlanId: PaymentPlanId.ProYearly,
  },
  [PaymentPlanId.Credits10]: {
    baseId: PaymentPlanId.Credits10,
    effect: { kind: "credits", amount: 10 },
    price: {
      monthly: 9.99,
      yearly: 9.99,
      currency: "$",
    },
    cardInfo: {
      name: "10 Credits",
      description: "One-time purchase of 10 credits for your account",
      features: ["Use credits for e.g. OpenAI API calls", "No expiration date"],
    },
    monthlyPlanId: PaymentPlanId.Credits10,
  },
};

export const bestDealBasePlanId: BasePaymentPlanId = PaymentPlanId.Pro;

export function prettyPaymentPlanName(planId: PaymentPlanId | BasePaymentPlanId): string {
  const baseId = getBasePlanId(planId);
  return planConfigs[baseId].cardInfo.name;
}

export function getBasePlanId(planId: PaymentPlanId | BasePaymentPlanId): BasePaymentPlanId {
  if (isBasePlanId(planId)) {
    return planId;
  }
  return paymentPlans[planId].basePlanId;
}

export function isBasePlanId(planId: string): planId is BasePaymentPlanId {
  return Object.keys(basePaymentPlans).includes(planId);
}

export function getPlanIdForInterval(
  basePlanId: BasePaymentPlanId,
  interval: BillingInterval
): PaymentPlanId {
  const config = planConfigs[basePlanId];
  if (interval === BillingInterval.Yearly && config.yearlyPlanId) {
    return config.yearlyPlanId;
  }
  return config.monthlyPlanId;
}

export function parsePaymentPlanId(planId: string): PaymentPlanId {
  if ((Object.values(PaymentPlanId) as string[]).includes(planId)) {
    return planId as PaymentPlanId;
  } else {
    throw new Error(`Invalid PaymentPlanId: ${planId}`);
  }
}

export function getSubscriptionPaymentPlanIds(): PaymentPlanId[] {
  return Object.values(PaymentPlanId).filter(
    (planId) => paymentPlans[planId].effect.kind === "subscription",
  );
}

export function getSubscriptionBasePlanIds(): BasePaymentPlanId[] {
  return Object.values(basePaymentPlans)
    .filter((plan) => plan.effect.kind === "subscription")
    .map((plan) => plan.id);
}

export function getCreditsBasePlanIds(): BasePaymentPlanId[] {
  return Object.values(basePaymentPlans)
    .filter((plan) => plan.effect.kind === "credits")
    .map((plan) => plan.id);
}

export function isSubscriptionPlan(planId: PaymentPlanId | BasePaymentPlanId): boolean {
  const baseId = getBasePlanId(planId);
  return planConfigs[baseId].effect.kind === "subscription";
}

export function isCreditsPlan(planId: PaymentPlanId | BasePaymentPlanId): boolean {
  return !isSubscriptionPlan(planId);
}

export function getFormattedPrice(
  basePlanId: BasePaymentPlanId,
  interval: BillingInterval
): string {
  const config = planConfigs[basePlanId];
  const price = interval === BillingInterval.Monthly
    ? config.price.monthly
    : config.price.yearly;
  return `${config.price.currency}${price.toFixed(2)}`;
}

export function getPricePeriodLabel(
  basePlanId: BasePaymentPlanId,
  interval: BillingInterval
): string | null {
  if (isSubscriptionPlan(basePlanId)) {
    return interval === BillingInterval.Monthly ? "/month" : "/year";
  }
  return null;
}

export function getDiscountDisplayText(basePlanId: BasePaymentPlanId): string | null {
  return planConfigs[basePlanId].discount?.displayText || null;
}

export function getMonthlyEquivalentPrice(basePlanId: BasePaymentPlanId): string {
  const config = planConfigs[basePlanId];
  const monthlyEquivalent = config.price.yearly / 12;
  return `${config.price.currency}${monthlyEquivalent.toFixed(2)}`;
}
