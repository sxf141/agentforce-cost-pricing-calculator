import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import PricingResource from "./PricingResource.tsx";
import HomePage from "./HomePage.tsx";
import ContactPage from "./ContactPage.tsx";
import DisclaimerPage from "./DisclaimerPage.tsx";
import PrivacyPage from "./PrivacyPage.tsx";
import TermsPage from "./TermsPage.tsx";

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
  "/agentforce-flex-credits/": PricingResource,
  "/agentforce-rate-card/": PricingResource,
  "/contact/": ContactPage,
  "/disclaimer/": DisclaimerPage,
  "/privacy/": PrivacyPage,
  "/terms/": TermsPage,
};

