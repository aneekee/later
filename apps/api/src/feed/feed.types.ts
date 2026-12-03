export interface GetFeedServiceDto {
  userId: string;
  pageSize: number;
}

export interface GetFeedOrderServiceDto {
  userId: string;
}

export interface MarkNotesSeenServiceDto {
  ids: string[];
  userId: string;
}
