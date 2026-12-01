/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as analytics from "../analytics.js";
import type * as auth from "../auth.js";
import type * as http from "../http.js";
import type * as lib_admin from "../lib/admin.js";
import type * as lib_sharedAnswerValidators from "../lib/sharedAnswerValidators.js";
import type * as questionRuns from "../questionRuns.js";
import type * as runStats from "../runStats.js";
import type * as sharedAnswers from "../sharedAnswers.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  analytics: typeof analytics;
  auth: typeof auth;
  http: typeof http;
  "lib/admin": typeof lib_admin;
  "lib/sharedAnswerValidators": typeof lib_sharedAnswerValidators;
  questionRuns: typeof questionRuns;
  runStats: typeof runStats;
  sharedAnswers: typeof sharedAnswers;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  questionRunStats: import("@convex-dev/aggregate/_generated/component.js").ComponentApi<"questionRunStats">;
};
