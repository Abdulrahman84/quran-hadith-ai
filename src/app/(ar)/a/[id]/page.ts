// A .ts page (not .tsx) on purpose: the mobile static export only picks up
// .tsx pages, so this server-rendered route stays on the web, like the API routes.
import { createElement } from "react";

import { SharedAnswerPage, sharedAnswerMetadata, type SharedAnswerRouteProps } from "@/components/shared-answer/shared-answer-page";

export function generateMetadata(props: SharedAnswerRouteProps) {
  return sharedAnswerMetadata(props, "ar");
}

export default function Page(props: SharedAnswerRouteProps) {
  return createElement(SharedAnswerPage, props);
}
