import React, { type ReactNode } from "react";
import type { PageContent } from "./content";
import type { SiteLocale } from "./site-config";

// Every word the site's own code writes for a visitor, by key. A client
// component receives these through uiStringsFor(language) as props and never
// imports lib/site-config.
export type UiStrings = {
  skipToContent: string;
  toolLabel: string;
  "conversations-per-monthSlider": string;
  "actions-per-conversationSlider": string;
  "conversations-per-monthSliderValue": string;
  "actions-per-conversationSliderValue": string;
  clampedTo: string;
  "included-credits-per-month": string;
  "voice-actions-per-conversation": string;
  "employee-users": string;
  "discount-pct": string;
  modesLabel: string;
"contracted-pack-rate": string;
  "conversations-per-month": string;
  "actions-per-conversation": string;
  contractRateNote: string;
  safetyBuffer: string;
  cheapestAria: string;
  unitCost: string;
  checked: string;
  creditsLine: string;
  creditsLineNoBuffer: string;
  downloadCsv: string;
  copied: string;
  asmListPrices: string;
  asmNoMix: string;
  asmResolution: string;
  asmFx: string;
  actionsTitle: string;
  actionsIntro: string;
  colActions: string;
  colCredits: string;
  faqTitle: string;
  tableChecked: string;
  sourceLink: string;
  liveSummary: string;
  liveInvalid: string;
  liveReady: string;

  menu: string;
  closeMenu: string;
  toolTitle: string;
  conversations: string;
  conversationsHint: string;
  actions: string;
  actionsHint: string;
  voiceActions: string;
  voiceActionsHint: string;
  users: string;
  usersHint: string;
  includedCredits: string;
  includedCreditsHint: string;
  moreOptions: string;
  currency: string;
  currencyNote: string;
  buffer: string;
  bufferNote: string;
  discount: string;
  discountNote: string;
  discountClamped: string;
  negative: string;
  notANumber: string;
  clamped: string;
  outOfDate: string;
  invalid: string;
  working: string;
  resultLabel: string;
  monthlyCost: string;
  perMonth: string;
  perYear: string;
  usageOnlyYear: string;
  credits: string;
  billableCredits: string;
  bufferCredits: string;
  includedApplied: string;
  discountSaved: string;
  arithmetic: string;
  cheaperAt: string;
  recommend: string;
  premise: string;
  recorule: string;
  mode: string;
  monthly: string;
  yearly: string;
  basis: string;
  howWorked: string;
  unused: string;
  overage: string;
  calculated: string;
  modelled: string;
  unknown: string;
  ratesChecked: string;
  actionsTableTitle: string;
  copyLink: string;
  copyLinkDone: string;
  copySummary: string;
  copySummaryDone: string;
  exportCsv: string;
  copyFailed: string;
  examplesTitle: string;
  runExample: string;
  assumptions: string;
  excludedTitle: string;
  sourcesNote: string;
  cannotMix: string;
  exampleApplied: string;
  reset: string;
  resetDone: string;
  summary: string;
  summaryInvalid: string;
  ariaSlider: string;
  actionsPerConversation: string;
  conversationCount: string;
  copiedSummaryAria: string;
  notIncludedTitle: string;
  notIncluded: string;
  rateNote: (vars: { date: string }) => string;
  closingTitle: string;
  closingBody: string;
  closingCta: string;
  legalToc: string;
  legalUpdated: string;
  backToTool: string;
  contactName: string;
  contactEmail: string;
  contactMessage: string;
  contactSend: string;
  contactSending: string;
  contactSaved: string;
  contactLimited: string;
  contactFailed: string;
};

export function uiStringsFor(language: SiteLocale | string): UiStrings {
  void language;
  return {
    skipToContent: "Skip to content",
    toolLabel: "Agentforce cost estimator",
    "conversations-per-monthSlider": "Conversations a month, slider",
    "actions-per-conversationSlider": "Actions per conversation, slider",
    "conversations-per-monthSliderValue": "{n} a month",
    "actions-per-conversationSliderValue": "{n} actions",
    clampedTo: "Clamped to {x}. Enter a smaller number if that is not what you meant.",
    "included-credits-per-month": "Included credits a month",
    "voice-actions-per-conversation": "Voice actions per conversation",
    "employee-users": "Employee user licenses",
    "discount-pct": "Contracted discount (%)",
    modesLabel: "Buying models compared",
"contracted-pack-rate": "Contracted price per 100,000 Flex Credits (USD)",
    "conversations-per-month": "Conversations a month",
    "actions-per-conversation": "Actions per conversation",
    contractRateNote: "List price is $500. Enter your contract's rate if you negotiated one; every other price stays at list.",
    safetyBuffer: "Add a {pct}% safety buffer",
    cheapestAria: "Cheapest at this volume",
    unitCost: "Unit cost",
    checked: "Checked {date}",
    creditsLine: "{base} credits for the usage, plus {buffer} buffer credits, minus {included} included, leaves {billable} billable.",
    creditsLineNoBuffer: "{base} credits for the usage, minus {included} included, leaves {billable} billable.",
    downloadCsv: "Download CSV",
    copied: "Copied",
    asmListPrices: "Every price is Salesforce's published list price on the date shown, not a quote. Where any source disagrees with Salesforce's pricing page, that page is right.",
    asmNoMix: "Flex Credits and per-conversation pricing cannot be mixed in one org, so the recommendation picks one buying model, never a blend.",
    asmResolution: "Per resolution counts 4 resolutions for every 5 conversations: that share is modelled, not published.",
    asmFx: "Currency conversion uses fixed approximate rates; Salesforce bills in US dollars.",
    actionsTitle: "What more actions per conversation cost",
    actionsIntro: "Monthly totals at {n} conversations a month, standard actions only.",
    colActions: "Actions a conversation",
    colCredits: "Billable credits",
    faqTitle: "Questions",
    tableChecked: "Checked {date}.",
    sourceLink: "Salesforce pricing page",
    liveSummary: "{cheapest} is cheapest: {monthly} a month.",
    liveInvalid: "Some figures are out of date: fix the marked field.",
    liveReady: "Estimate ready.",

    menu: "Menu",
    closeMenu: "Close menu",
    toolTitle: "Agentforce cost estimator",
    conversations: "Conversations a month",
    conversationsHint: "The number you expect, like 5,000",
    actions: "Standard actions per conversation",
    actionsHint: "20 credits each",
    voiceActions: "Voice actions per conversation",
    voiceActionsHint: "30 credits each",
    users: "Employee user licenses",
    usersHint: "For the per-user comparison",
    includedCredits: "Included credits a month",
    includedCreditsHint: "Credits your contract already contains",
    moreOptions: "More options",
    currency: "Currency",
    currencyNote: "Converted at a fixed approximate rate; Salesforce bills in your contracted currency.",
    buffer: "Add a 15% safety margin",
    bufferNote: "For months that run heavier than planned",
    discount: "Contracted discount",
    discountNote: "0 to 100 percent",
    discountClamped: "Discount limited to 0–100%.",
    negative: "Negative numbers are not valid. Enter zero or more.",
    notANumber: "Not a number. Type digits like 5,000 or 1.5M.",
    clamped: "Clamped to {x}",
    outOfDate: "Out of date",
    invalid: "Invalid",
    working: "Working",
    resultLabel: "Your estimate",
    monthlyCost: "Estimated monthly cost",
    perMonth: "a month",
    perYear: "{y} a year",
    usageOnlyYear: "{y} a year, all of it usage credits",
    credits: "credits a month",
    billableCredits: "billable credits",
    bufferCredits: "with the 15% margin",
    includedApplied: "less included credits",
    discountSaved: "discount saved",
    arithmetic: "How it is worked out",
    cheaperAt: "Cheaper at this volume: {mode}",
    recommend: "Recommended model",
    premise: "Works if",
    recorule: "Ranked from the three list-rate modes; per resolution (modelled, USD-only) is shown but not ranked.",
    mode: "Pricing model",
    monthly: "Monthly",
    yearly: "Yearly",
    basis: "Basis",
    howWorked: "How it is worked out",
    unused: "Unused credits",
    overage: "Overage",
    calculated: "Calculated",
    modelled: "Modelled",
    unknown: "Unknown",
    ratesChecked: "Rates checked {date}",
    actionsTableTitle: "Cost by actions per conversation",
    copyLink: "Copy link",
    copyLinkDone: "Link copied",
    copySummary: "Copy summary",
    copySummaryDone: "Summary copied",
    exportCsv: "Export CSV",
    copyFailed: "Copy failed. Select the summary and copy it by hand.",
    examplesTitle: "Run a Salesforce example",
    runExample: "Run: {title}",
    assumptions: "Assumptions",
    excludedTitle: "Not in this estimate",
    sourcesNote: "Where sources disagree, Salesforce's pricing page is the reference; this page says when a figure is modelled.",
    cannotMix: "Flex Credits and per-conversation pricing cannot be mixed in one org.",
    exampleApplied: "Example loaded",
    reset: "Reset",
    resetDone: "Reset to defaults",
    summary: "Summary",
    summaryInvalid: "Some inputs are invalid; the figures below are out of date.",
    ariaSlider: "{name}: {value}",
    actionsPerConversation: "actions per conversation",
    conversationCount: "conversations a month",
    copiedSummaryAria: "Summary copied to the clipboard",
    notIncludedTitle: "Not in this estimate:",
    notIncluded: "Data 360, implementation, integrations, phone numbers and taxes.",
    rateNote: ({ date }: { date: string }) => `Rates checked ${date}.`,
    closingTitle: "Estimate your monthly cost",
    closingBody: "Type the usage you expect into the calculator on this page and read your figure in seconds.",
    closingCta: "Open the calculator",
    legalToc: "On this page",
    legalUpdated: "Last updated {date}",
    backToTool: "Back to the calculator",
    contactName: "Your name",
    contactEmail: "Email for the reply",
    contactMessage: "Your message",
    contactSend: "Send message",
    contactSending: "Sending",
    contactSaved: "Thanks. Your message is stored and we reply to your email.",
    contactLimited: "Too many messages from this connection. Wait a minute and try again.",
    contactFailed: "That did not send. Try again, or write to the address above.",
  };
}

export function uiStringsForContent(content: PageContent): UiStrings {
  void content;
  return uiStringsFor("en");
}

