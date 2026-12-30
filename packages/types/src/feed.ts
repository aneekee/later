import type { NoteTier } from "./notes";
import type { BaseSuccessResponse } from "./shared";

// get feed order

export interface GetFeedOrderQueryParams {
  q?: string;
  tier?: NoteTier[];
  // FeedNoProject or a project's id
  project?: string;
}

/**
 * The project filter's value for the notes in no project. Each app gives its constant
 * this type, so a change here fails type checks until both apps follow
 */
export type FeedNoProject = "none";

export type FeedOrder = {
  ids: string[];
};

export interface GetFeedOrderSuccessResponse extends BaseSuccessResponse<FeedOrder> {}

// mark notes as seen

export interface MarkNotesSeenRequestBody {
  ids: string[];
}

export interface MarkNotesSeenSuccessResponse extends BaseSuccessResponse {}
