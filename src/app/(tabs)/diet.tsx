import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { DayNavigator } from '@/components/day-navigator';
import { nowTime, todayIso } from '@/components/local-date';
import { NutritionSummary } from '@/components/nutrition-summary';
import { ProgressBar } from '@/components/progress-bar';
import { QualityBadge } from '@/components/quality-picker';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { useDateParam } from '@/components/use-date-param';
import { WaterCard } from '@/components/water-card';
import { setDayCompleted, isDayCompleted } from '@/db/repositories/day-repository';
import { listFoods } from '@/db/repositories/food-repository';
import { listMealsForDate } from '@/db/repositories/meal-repository';
import { isOtherMealType, listMealTypes } from '@/db/repositories/meal-type-repository';
import { getPlanInEffect, listPlanItems } from '@/db/repositories/plan-repository';
import { addWater, listWater, undoLastWater } from '@/db/repositories/water-repository';
import { useDbContext, useScreenQuery } from '@/db/use-db-context';
import { formatKcal, formatNumber } from '@/domain/format';
import { itemsNutrition } from '@/domain/nutrition';
import { planItemsForMealType, planItemsNutrition, remainingForDay } from '@/domain/plan';
import type { Meal } from '@/domain/types';
import { waterTotal } from '@/domain/water';
import { spacing } from '@/theme/tokens';

export default function DietScreen() {
  const router = useRouter();
  const ctx = useDbContext();
  const today = todayIso();
  const [date, setDate] = useState(today);

  const { data, error, reload } = useScreenQuery(async ({ db }) => {
    const plan = await getPlanInEffect(db, date);
    return {
      plan,
      planItems: plan ? await listPlanItems(db, plan.id) : [],
      mealTypes: await listMealTypes(db),
      meals: await listMealsForDate(db, date),
      foods: await listFoods(db),
      completed: await isDayCompleted(db, date),
      water: await listWater(db, date),
    };
  });

  // The loader above reads `date`, so a new date needs a new load.
  const changeDate = useCallback(
    (next: string) => {
      setDate(next);
      reload();
    },
    [reload],
  );
  useDateParam(changeDate);

  if (error) {
    return (
      <Screen>
        <ThemedText themeColor="accentSoft">Could not load the diary: {error}</ThemedText>
      </Screen>
    );
  }
  if (!data) return null;

  const { plan, planItems, mealTypes, meals, foods, completed, water } = data;
  const foodsById = new Map(foods.map((food) => [food.id, food]));
  const eaten = itemsNutrition(meals.flatMap((meal) => meal.items));
  const left = plan ? remainingForDay(plan, eaten) : null;

  const describe = (meal: Meal) =>
    meal.items
      .map((item) => {
        const food = foodsById.get(item.foodId);
        return `${food?.name ?? 'Item'} ${item.quantity}${food?.unit ?? ''}`;
      })
      .join(', ');

  return (
    <Screen>
      <View style={styles.actions}>
        <View style={styles.action}>
          <Button title="Foods" variant="secondary" onPress={() => router.push('/foods')} />
        </View>
        <View style={styles.action}>
          <Button title="Plan" variant="secondary" onPress={() => router.push('/plan')} />
        </View>
      </View>

      <DayNavigator date={date} today={today} onChange={changeDate} />

      <Card>
        {plan && left ? (
          <>
            <View style={styles.summaryRow}>
              <ThemedText type="subtitle">
                {formatKcal(eaten.kcal)} of {formatKcal(plan.kcal)} kcal
              </ThemedText>
              <ThemedText themeColor="textSecondary">
                {left.kcal >= 0
                  ? `${formatKcal(left.kcal)} left`
                  : `${formatKcal(-left.kcal)} over`}
              </ThemedText>
            </View>
            <ProgressBar fraction={eaten.kcal / plan.kcal} />
            <ThemedText type="small" themeColor="textSecondary">
              {`P ${formatNumber(eaten.protein, 0)}/${formatNumber(plan.protein, 0)} g · C ${formatNumber(eaten.carbohydrate, 0)}/${formatNumber(plan.carbohydrate, 0)} g · F ${formatNumber(eaten.fat, 0)}/${formatNumber(plan.fat, 0)} g`}
            </ThemedText>
          </>
        ) : (
          <>
            <ThemedText type="subtitle">{formatKcal(eaten.kcal)} kcal</ThemedText>
            <NutritionSummary nutrition={eaten} />
            <ThemedText type="small" themeColor="textSecondary">
              No plan in effect on this day.
            </ThemedText>
            <Button title="Set up your plan" variant="secondary" onPress={() => router.push('/plan')} />
          </>
        )}
      </Card>

      <Button
        title="+ Log meal"
        onPress={() => router.push({ pathname: '/meals/new', params: { date } })}
      />

      <WaterCard
        // What was typed for one day does not carry over to another.
        key={date}
        totalMl={waterTotal(water)}
        targetMl={plan?.waterMl ?? null}
        canUndo={water.length > 0}
        onAdd={async (ml) => {
          await addWater(ctx, { date, time: nowTime(), ml });
          reload();
        }}
        onUndo={async () => {
          await undoLastWater(ctx, date);
          reload();
        }}
        onOpenHistory={() => router.push({ pathname: '/water', params: { date } })}
      />

      {mealTypes.map((type) => {
        const ofType = meals.filter((meal) => meal.mealTypeId === type.id);
        const reference = isOtherMealType(type.id) ? [] : planItemsForMealType(planItems, type.id);
        // A type shows only when something was eaten or planned for it.
        if (ofType.length === 0 && reference.length === 0) return null;
        const referenceKcal = planItemsNutrition(reference, foodsById).kcal;

        return (
          <Card key={type.id} title={type.name}>
            {reference.length > 0 ? (
              <ThemedText type="small" themeColor="textSecondary">
                Plan {formatKcal(referenceKcal)} kcal
              </ThemedText>
            ) : null}

            {ofType.map((meal) => (
              <Pressable
                key={meal.id}
                accessibilityRole="button"
                accessibilityLabel={`Edit ${type.name} at ${meal.time}`}
                onPress={() => router.push({ pathname: '/meals/[id]', params: { id: meal.id } })}
                style={styles.meal}
              >
                <View style={styles.summaryRow}>
                  <ThemedText>
                    {meal.time} · {formatKcal(itemsNutrition(meal.items).kcal)} kcal
                  </ThemedText>
                  {meal.quality ? <QualityBadge quality={meal.quality} /> : null}
                </View>
                <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
                  {describe(meal)}
                </ThemedText>
              </Pressable>
            ))}

            {ofType.length === 0 ? (
              <ThemedText type="small" themeColor="textSecondary">
                Nothing logged yet.
              </ThemedText>
            ) : null}
          </Card>
        );
      })}

      <Button
        title={completed ? 'Day marked as complete. Undo' : 'Mark day as complete'}
        variant={completed ? 'secondary' : 'primary'}
        onPress={async () => {
          await setDayCompleted(ctx, date, !completed);
          reload();
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    gap: spacing.two,
  },
  action: {
    flex: 1,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.two,
  },
  meal: {
    paddingVertical: spacing.two,
    gap: spacing.half,
  },
});
