import type { PageContent } from "../../lib/content";
import { uiStringsFor, type UiStrings } from "../../lib/ui-strings";
import { LegalBody } from "./DisclaimerPage";

export default function PrivacyPage({ content }: { content: PageContent }) {
  return <LegalBody content={content} />;
}
