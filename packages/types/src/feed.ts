import type { BaseSuccessResponse } from "./shared";
import type { NoteEntity } from "./notes";

// get feed

export interface GetFeedQueryParams {
  pageSize: number;
}

export type FeedPage = {
  items: NoteEntity[];
  total: number;
};

export interface GetFeedSuccessResponse extends BaseSuccessResponse<FeedPage> {}

// get feed order

export type FeedOrder = {
  ids: string[];
};

export interface GetFeedOrderSuccessResponse extends BaseSuccessResponse<FeedOrder> {}

// mark notes as seen

export interface MarkNotesSeenRequestBody {
  ids: string[];
}

export interface MarkNotesSeenSuccessResponse extends BaseSuccessResponse {}
