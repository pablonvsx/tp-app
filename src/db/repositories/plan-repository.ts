import type { DbContext, Queryable } from '../database-types';
import { inTransaction } from '../transaction';
import { planInEffect } from '@/domain/plan';
import type { IsoDate, Plan, PlanItem } from '@/domain/types';
import type { PlanItemValues, PlanValues } from '@/domain/validation-diet';

interface PlanRow {
  id: string;
  effective_from: string;
  kcal: number;
  protein: number;
  carbohydrate: number;
  fat: number;
  water_ml: number;
}

const toPlan = (row: PlanRow): Plan => ({
  id: row.id,
  effectiveFrom: row.effective_from,
  kcal: row.kcal,
  protein: row.protein,
  carbohydrate: row.carbohydrate,
  fat: row.fat,
  waterMl: row.water_ml,
});

/** Every plan, latest first. */
export async function listPlans(db: Queryable): Promise<Plan[]> {
  const rows = await db.getAllAsync<PlanRow>(
    `SELECT id, effective_from, kcal, protein, carbohydrate, fat, water_ml FROM plan
     WHERE deleted_at IS NULL ORDER BY effective_from DESC, rowid DESC`,
  );
  return rows.map(toPlan);
}

/** The plan in effect on `date`. Past days keep the plan that was in effect on them. */
export async function getPlanInEffect(db: Queryable, date: IsoDate): Promise<Plan | null> {
  return planInEffect(await listPlans(db), date);
}

export async function listPlanItems(db: Queryable, planId: string): Promise<PlanItem[]> {
  const rows = await db.getAllAsync<{
    id: string;
    plan_id: string;
    meal_type_id: string;
    food_id: string;
    quantity: number;
  }>(
    `SELECT id, plan_id, meal_type_id, food_id, quantity FROM plan_item
     WHERE plan_id = ? AND deleted_at IS NULL ORDER BY rowid`,
    [planId],
  );
  return rows.map((row) => ({
    id: row.id,
    planId: row.plan_id,
    mealTypeId: row.meal_type_id,
    foodId: row.food_id,
    quantity: row.quantity,
  }));
}

/**
 * Saves a plan in effect from `effectiveFrom`, with its reference items. Saving again on the
 * same date replaces that day's plan, so there is one plan per start date. Returns its id.
 */
export async function savePlan(
  ctx: DbContext,
  values: PlanValues,
  items: readonly PlanItemValues[],
  effectiveFrom: IsoDate,
): Promise<string> {
  return inTransaction(ctx.db, async () => {
    const now = ctx.now();
    const sameDay = await ctx.db.getFirstAsync<{ id: string }>(
      'SELECT id FROM plan WHERE effective_from = ? AND deleted_at IS NULL',
      [effectiveFrom],
    );

    let planId: string;
    if (sameDay) {
      planId = sameDay.id;
      await ctx.db.runAsync(
        `UPDATE plan SET kcal = ?, protein = ?, carbohydrate = ?, fat = ?, water_ml = ?,
           updated_at = ? WHERE id = ?`,
        [values.kcal, values.protein, values.carbohydrate, values.fat, values.waterMl, now, planId],
      );
      await ctx.db.runAsync(
        'UPDATE plan_item SET deleted_at = ?, updated_at = ? WHERE plan_id = ? AND deleted_at IS NULL',
        [now, now, planId],
      );
    } else {
      planId = ctx.newId();
      await ctx.db.runAsync(
        `INSERT INTO plan (id, updated_at, effective_from, kcal, protein, carbohydrate, fat, water_ml)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          planId,
          now,
          effectiveFrom,
          values.kcal,
          values.protein,
          values.carbohydrate,
          values.fat,
          values.waterMl,
        ],
      );
    }

    for (const item of items) {
      await ctx.db.runAsync(
        `INSERT INTO plan_item (id, updated_at, plan_id, meal_type_id, food_id, quantity)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [ctx.newId(), now, planId, item.mealTypeId, item.foodId, item.quantity],
      );
    }

    return planId;
  });
}
