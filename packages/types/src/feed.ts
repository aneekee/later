import type { NoteTier } from "./notes";
import type { BaseSuccessResponse } from "./shared";

// get feed order

export interface GetFeedOrderQueryParams {
  q?: string;
  tier?: NoteTier[];
  // "none" or a project's id
  project?: string;
}

export type FeedOrder = {
  ids: string[];
};

export interface GetFeedOrderSuccessResponse extends BaseSuccessResponse<FeedOrder> {}

// mark notes as seen

export interface MarkNotesSeenRequestBody {
  ids: string[];
}

export interface MarkNotesSeenSuccessResponse extends BaseSuccessResponse {}
