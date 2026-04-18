import { CheckCircle } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "wasp/client/auth";
import {
  generateCheckoutSession,
  getCustomerPortalUrl,
  useQuery,
} from "wasp/client/operations";
import { Alert, AlertDescription } from "../client/components/ui/alert";
import { Button } from "../client/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardTitle,
} from "../client/components/ui/card";
import { Label } from "../client/components/ui/label";
import { Switch } from "../client/components/ui/switch";
import { cn } from "../client/utils";
import {
  BasePaymentPlanId,
  BillingInterval,
  bestDealBasePlanId,
  getDiscountDisplayText,
  getFormattedPrice,
  getMonthlyEquivalentPrice,
  getPlanIdForInterval,
  getPricePeriodLabel,
  getSubscriptionBasePlanIds,
  isCreditsPlan,
  isSubscriptionPlan,
  PaymentPlanId,
  planConfigs,
  prettyPaymentPlanName,
  SubscriptionStatus,
} from "./plans";

type DisplayPlanType = "subscription" | "credits";

const PricingPage = () => {
  const [billingInterval, setBillingInterval] = useState<BillingInterval>(BillingInterval.Monthly);
  const [isPaymentLoading, setIsPaymentLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { data: user } = useAuth();
  const isUserSubscribed =
    !!user &&
    !!user.subscriptionStatus &&
    user.subscriptionStatus !== SubscriptionStatus.Deleted;

  const {
    data: customerPortalUrl,
    isLoading: isCustomerPortalUrlLoading,
    error: customerPortalUrlError,
  } = useQuery(getCustomerPortalUrl, { enabled: isUserSubscribed });

  const navigate = useNavigate();

  async function handleBuyNowClick(basePlanId: BasePaymentPlanId) {
    if (!user) {
      navigate("/login");
      return;
    }

    const planId = getPlanIdForInterval(basePlanId, billingInterval);
    
    try {
      setIsPaymentLoading(true);

      const checkoutResults = await generateCheckoutSession(planId);

      if (checkoutResults?.sessionUrl) {
        window.open(checkoutResults.sessionUrl, "_self");
      } else {
        throw new Error("Error generating checkout session URL");
      }
    } catch (error: unknown) {
      console.error(error);
      if (error instanceof Error) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Error processing payment. Please try again later.");
      }
      setIsPaymentLoading(false);
    }
  }

  const handleCustomerPortalClick = () => {
    if (!user) {
      navigate("/login");
      return;
    }

    if (customerPortalUrlError) {
      setErrorMessage("Error fetching Customer Portal URL");
      return;
    }

    if (!customerPortalUrl) {
      setErrorMessage(`Customer Portal does not exist for user ${user.id}`);
      return;
    }

    window.open(customerPortalUrl, "_blank");
  };

  const getButtonText = (basePlanId: BasePaymentPlanId): string => {
    if (isUserSubscribed) {
      return "Manage Subscription";
    }
    if (!user) {
      return "Log in to buy plan";
    }
    if (isCreditsPlan(basePlanId)) {
      return "Buy credits";
    }
    return billingInterval === BillingInterval.Yearly
      ? "Subscribe yearly"
      : "Subscribe monthly";
  };

  const subscriptionBasePlanIds = getSubscriptionBasePlanIds();
  const creditsBasePlanIds = Object.values(BasePaymentPlanId).filter(isCreditsPlan);

  const renderBillingToggle = () => (
    <div className="mt-12 flex items-center justify-center gap-4">
      <Label
        htmlFor="billing-toggle"
        className={cn(
          "text-sm font-medium transition-colors",
          billingInterval === BillingInterval.Monthly
            ? "text-foreground"
            : "text-muted-foreground"
        )}
      >
        Monthly
      </Label>
      <Switch
        id="billing-toggle"
        checked={billingInterval === BillingInterval.Yearly}
        onCheckedChange={(checked) =>
          setBillingInterval(checked ? BillingInterval.Yearly : BillingInterval.Monthly)
        }
      />
      <div className="flex items-center gap-2">
        <Label
          htmlFor="billing-toggle"
          className={cn(
            "text-sm font-medium transition-colors",
            billingInterval === BillingInterval.Yearly
              ? "text-foreground"
              : "text-muted-foreground"
          )}
        >
          Yearly
        </Label>
        <span className="bg-primary/10 text-primary rounded-full px-2 py-0.5 text-xs font-semibold">
          Save 17%
        </span>
      </div>
    </div>
  );

  const renderPlanCard = (basePlanId: BasePaymentPlanId) => {
    const config = planConfigs[basePlanId];
    const isBestDeal = basePlanId === bestDealBasePlanId;
    const isSubscription = isSubscriptionPlan(basePlanId);
    const showDiscount = isSubscription && billingInterval === BillingInterval.Yearly;
    const discountText = getDiscountDisplayText(basePlanId);

    return (
      <Card
        key={basePlanId}
        className={cn(
          "relative flex grow flex-col justify-between overflow-hidden transition-all duration-300 hover:shadow-lg",
          {
            "ring-primary bg-transparent! ring-2": isBestDeal,
            "ring-border ring-1 lg:my-8": !isBestDeal,
          }
        )}
      >
        {isBestDeal && (
          <div
            className="absolute right-0 top-0 -z-10 h-full w-full transform-gpu blur-3xl"
            aria-hidden="true"
          >
            <div
              className="from-primary/40 via-primary/20 to-primary/10 bg-linear-to-br absolute h-full w-full opacity-30"
              style={{
                clipPath: "circle(670% at 50% 50%)",
              }}
            />
          </div>
        )}

        {showDiscount && discountText && (
          <div className="absolute left-4 top-4 z-10">
            <span className="bg-primary text-primary-foreground rounded-full px-3 py-1 text-xs font-bold">
              {discountText}
            </span>
          </div>
        )}

        <CardContent className="h-full justify-between p-8 xl:p-10">
          <div className="flex items-center justify-between gap-x-4">
            <CardTitle
              id={basePlanId}
              className="text-foreground text-lg font-semibold leading-8"
            >
              {prettyPaymentPlanName(basePlanId)}
            </CardTitle>
          </div>
          <p className="text-muted-foreground mt-4 text-sm leading-6">
            {config.cardInfo.description}
          </p>

          <div className="mt-6">
            <p className="flex items-baseline gap-x-1">
              <span className="text-foreground text-4xl font-bold tracking-tight">
                {getFormattedPrice(basePlanId, billingInterval)}
              </span>
              <span className="text-muted-foreground text-sm font-semibold leading-6">
                {getPricePeriodLabel(basePlanId, billingInterval)}
              </span>
            </p>
            {showDiscount && isSubscription && (
              <p className="text-muted-foreground mt-1 text-sm">
                {getMonthlyEquivalentPrice(basePlanId)} per month, billed yearly
              </p>
            )}
          </div>

          <ul
            role="list"
            className="text-muted-foreground mt-8 space-y-3 text-sm leading-6"
          >
            {config.cardInfo.features.map((feature) => (
              <li key={feature} className="flex gap-x-3">
                <CheckCircle
                  className="text-primary h-5 w-5 flex-none"
                  aria-hidden="true"
                />
                {feature}
              </li>
            ))}
          </ul>
        </CardContent>

        <CardFooter>
          {isUserSubscribed ? (
            <Button
              onClick={handleCustomerPortalClick}
              disabled={isCustomerPortalUrlLoading}
              aria-describedby="manage-subscription"
              variant={isBestDeal ? "default" : "outline"}
              className="w-full"
            >
              {getButtonText(basePlanId)}
            </Button>
          ) : (
            <Button
              onClick={() => handleBuyNowClick(basePlanId)}
              aria-describedby={basePlanId}
              variant={isBestDeal ? "default" : "outline"}
              className="w-full"
              disabled={isPaymentLoading}
            >
              {getButtonText(basePlanId)}
            </Button>
          )}
        </CardFooter>
      </Card>
    );
  };

  return (
    <div className="py-10 lg:mt-10">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div id="pricing" className="mx-auto max-w-4xl text-center">
          <h2 className="text-foreground mt-2 text-4xl font-bold tracking-tight sm:text-5xl">
            Pick your <span className="text-primary">pricing</span>
          </h2>
        </div>
        <p className="text-muted-foreground mx-auto mt-6 max-w-2xl text-center text-lg leading-8">
          Choose between Stripe, LemonSqueezy or Polar as your payment provider.
          Just add your Product IDs! Try it out below with test credit card
          number <br />
          <span className="bg-muted text-muted-foreground rounded-md px-2 py-1 font-mono text-sm">
            4242 4242 4242 4242 4242
          </span>
        </p>

        {errorMessage && (
          <Alert variant="destructive" className="mt-8">
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        )}

        {subscriptionBasePlanIds.length > 0 && renderBillingToggle()}

        {subscriptionBasePlanIds.length > 0 && (
          <div className="isolate mx-auto mt-8 grid max-w-md grid-cols-1 gap-y-8 sm:mt-12 lg:mx-0 lg:max-w-none lg:grid-cols-2 lg:gap-x-8">
            {subscriptionBasePlanIds.map(renderPlanCard)}
          </div>
        )}

        {creditsBasePlanIds.length > 0 && (
          <div className="mx-auto mt-16">
            <h3 className="text-foreground text-center text-xl font-semibold">
              One-time purchases
            </h3>
            <div className="isolate mx-auto mt-8 grid max-w-md grid-cols-1 gap-y-8 sm:mt-8 lg:mx-0 lg:max-w-none lg:grid-cols-1 lg:gap-x-8">
              {creditsBasePlanIds.map(renderPlanCard)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PricingPage;
