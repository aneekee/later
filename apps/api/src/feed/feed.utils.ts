import type { GetFeedOrderQueryParams } from '@later/types';

import { Prisma } from 'generated/prisma/client';

import { FEED_NO_PROJECT, FEED_TIER_FACTOR } from './feed.constants';

/**
 * The note's text contains every word of the keyword, in any order and regardless of case.
 * `\`, `%` and `_` are escaped, so they stand for themselves in the pattern.
 * Expects `notes n` and a trimmed keyword that isn't blank
 */
function buildKeywordSql(keyword: string): Prisma.Sql {
  const words = keyword.split(/\s+/).map((word) => {
    const pattern = `%${word.replace(/[\\%_]/g, '\\$&')}%`;
    return Prisma.sql`t.content ILIKE ${pattern}`;
  });

  return Prisma.sql`
    EXISTS (
      SELECT 1 FROM text_notes t
      WHERE t.note_id = n.id AND ${Prisma.join(words, ' AND ')}
    )
  `;
}

/**
 * The note is in the project, or in no project at all for FEED_NO_PROJECT.
 * Expects `notes n`
 */
function buildProjectSql(project: string): Prisma.Sql {
  if (project === FEED_NO_PROJECT) {
    return Prisma.sql`
      NOT EXISTS (SELECT 1 FROM note_projects np WHERE np.note_id = n.id)
    `;
  }

  return Prisma.sql`
    EXISTS (
      SELECT 1 FROM note_projects np
      WHERE np.note_id = n.id AND np.project_id = ${project}
    )
  `;
}

/**
 * The notes the feed ranks: the user's notes that match every filter that is on.
 * A new filter is one more condition here.
 * The tier enum is cast to text, it can't be compared with text parameters.
 * Expects `notes n`
 */
export function buildFeedWhereSql(
  userId: string,
  filters: GetFeedOrderQueryParams,
): Prisma.Sql {
  const conditions = [Prisma.sql`n.user_id = ${userId}`];

  if (filters.q) {
    conditions.push(buildKeywordSql(filters.q));
  }
  if (filters.tier) {
    conditions.push(Prisma.sql`n.tier::text IN (${Prisma.join(filters.tier)})`);
  }
  if (filters.project) {
    conditions.push(buildProjectSql(filters.project));
  }

  return Prisma.sql`WHERE ${Prisma.join(conditions, ' AND ')}`;
}

/**
 * The note's tier factor, see FEED_TIER_FACTOR.
 * The enum is cast to text, it can't be compared with text parameters
 */
function buildTierFactorSql(): Prisma.Sql {
  const cases = Object.entries(FEED_TIER_FACTOR).map(
    ([tier, factor]) => Prisma.sql`WHEN ${tier} THEN ${factor}::float8`,
  );

  return Prisma.sql`(CASE n.tier::text ${Prisma.join(cases, ' ')} ELSE 1 END)`;
}

/**
 * The feed order: never seen notes first, then by effective staleness, the stalest first.
 * Effective staleness is the time since the note was last seen times its tier factor
 * (FEED_TIER_FACTOR), so higher tiers come back sooner and a just seen note goes to the back;
 * on a tie the higher tier goes first.
 * Postgres sorts an enum by its declared order, and note_tier is declared highest first.
 * Extend the ranking rules here.
 * Expects `notes n`
 */
export function buildFeedOrderSql(): Prisma.Sql {
  return Prisma.sql`
    ORDER BY
      (now() - n.seen_at) * ${buildTierFactorSql()} DESC NULLS FIRST,
      n.tier ASC,
      n.created_at ASC,
      n.id ASC
  `;
}
