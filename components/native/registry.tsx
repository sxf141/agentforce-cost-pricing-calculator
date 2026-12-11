import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import PricingResource from "./PricingResource";
import HowMuchGuide from "./HowMuchGuide";
import ConversationGuide from "./ConversationGuide";
import HomePage from "./HomePage";
import ContactPage from "./ContactPage";
import DisclaimerPage from "./DisclaimerPage";
import PrivacyPage from "./PrivacyPage";
import TermsPage from "./TermsPage";

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/": HomePage,
  "/agentforce-flex-credits-cost/": PricingResource,
  "/agentforce-rate-card/": PricingResource,
  "/agentforce-pricing-per-user/": HowMuchGuide,
  "/how-much-does-agentforce-cost/": HowMuchGuide,
  "/agentforce-cost-per-conversation/": ConversationGuide,
  "/contact/": ContactPage,
  "/disclaimer/": DisclaimerPage,
  "/privacy/": PrivacyPage,
  "/terms/": TermsPage,
};

