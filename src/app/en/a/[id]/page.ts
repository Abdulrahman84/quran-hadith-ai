// Web only (.ts page, left out of the mobile export); see src/app/(ar)/a/[id]/page.ts.
import { createElement } from "react";

import { SharedAnswerPage, sharedAnswerMetadata, type SharedAnswerRouteProps } from "@/components/shared-answer/shared-answer-page";

export function generateMetadata(props: SharedAnswerRouteProps) {
  return sharedAnswerMetadata(props, "en");
}

export default function Page(props: SharedAnswerRouteProps) {
  return createElement(SharedAnswerPage, props);
}
