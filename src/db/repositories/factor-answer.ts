import type { DbContext } from '../database-types';
import { inTransaction } from '../transaction';
import type { IsoDate } from '@/domain/types';
import { addFactor } from './activity-factor-repository';
import { setSuggestionAnswered } from './settings-repository';

/** What the user did with a factor suggestion. */
export type SuggestionAnswer =
  | { kind: 'accept'; value: number }
  | { kind: 'adjust'; value: number }
  | { kind: 'ignore' };

/**
 * Records the answer and, unless it was ignored, the new factor from today. Accepting keeps the
 * factor marked as suggested; a value typed by the user counts as adjusted by hand. All or nothing.
 */
export async function answerSuggestion(
  ctx: DbContext,
  answer: SuggestionAnswer,
  today: IsoDate,
): Promise<void> {
  await inTransaction(ctx.db, async () => {
    if (answer.kind !== 'ignore') {
      await addFactor(ctx, {
        value: answer.value,
        source: answer.kind === 'accept' ? 'suggestion' : 'manual',
        effectiveFrom: today,
      });
    }
    await setSuggestionAnswered(ctx, today);
  });
}
