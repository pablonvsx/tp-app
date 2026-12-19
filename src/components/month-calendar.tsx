import { SymbolView, type AndroidSymbol } from 'expo-symbols';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { monthGrid } from '@/domain/dates';
import type { IsoDate, YearMonth } from '@/domain/types';
import type { ThemeColor } from '@/theme/tokens';
import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

/** A day drawn with a fill. `textColor` is the number on top of it. */
export interface CalendarMark {
  fill: ThemeColor;
  textColor: ThemeColor;
  /** Read by screen readers, such as "done". */
  label?: string;
  /** How many things happened that day. Shown in a corner when there is more than one. */
  count?: number;
  /** Small symbols in the upper and lower right corners, telling what happened. */
  topIcon?: AndroidSymbol;
  bottomIcon?: AndroidSymbol;
}

interface MonthCalendarProps {
  month: YearMonth;
  marks: ReadonlyMap<IsoDate, CalendarMark>;
  /** The number of this day is bold. */
  today?: IsoDate;
  /** Draws an outline on days with no mark, as an unchecked habit day. */
  outlineEmpty?: boolean;
}

const WEEKDAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const ICON_SIZE = 11;

/** A month as a grid of weeks starting on Sunday, with the marked days filled in. */
export function MonthCalendar({ month, marks, today, outlineEmpty = false }: MonthCalendarProps) {
  const theme = useTheme();

  return (
    <View style={styles.calendar}>
      <View style={styles.week}>
        {WEEKDAY_LETTERS.map((letter, index) => (
          <View key={index} style={styles.header}>
            <ThemedText type="small" themeColor="textSecondary">
              {letter}
            </ThemedText>
          </View>
        ))}
      </View>
      {monthGrid(month).map((week, weekIndex) => (
        <View key={weekIndex} style={styles.week}>
          {week.map((date, index) => {
            if (date === null) return <View key={index} style={styles.cell} />;

            const mark = marks.get(date);
            return (
              <View
                key={index}
                accessible
                accessibilityLabel={`${date}${mark?.label ? `, ${mark.label}` : ''}`}
                style={[
                  styles.cell,
                  styles.day,
                  mark
                    ? { backgroundColor: theme[mark.fill] }
                    : outlineEmpty
                      ? { borderWidth: 1, borderColor: theme.border }
                      : null,
                ]}
              >
                <ThemedText
                  type={date === today ? 'smallBold' : 'small'}
                  themeColor={mark ? mark.textColor : 'text'}
                >
                  {Number(date.slice(8))}
                </ThemedText>
                {mark?.count !== undefined && mark.count > 1 ? (
                  // The fill already says there was one; the number is for more.
                  <ThemedText type="smallBold" themeColor={mark.textColor} style={styles.count}>
                    {mark.count}
                  </ThemedText>
                ) : null}
                {mark?.topIcon ? (
                  <View style={[styles.icon, styles.topIcon]}>
                    <SymbolView name={{ android: mark.topIcon }} size={ICON_SIZE} tintColor={theme[mark.textColor]} />
                  </View>
                ) : null}
                {mark?.bottomIcon ? (
                  <View style={[styles.icon, styles.bottomIcon]}>
                    <SymbolView
                      name={{ android: mark.bottomIcon }}
                      size={ICON_SIZE}
                      tintColor={theme[mark.textColor]}
                    />
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  calendar: {
    gap: spacing.one,
  },
  week: {
    flexDirection: 'row',
    gap: spacing.one,
  },
  header: {
    flex: 1,
    alignItems: 'center',
  },
  cell: {
    flex: 1,
    aspectRatio: 1,
  },
  count: {
    position: 'absolute',
    top: 1,
    right: 4,
    fontSize: 10,
    lineHeight: 12,
  },
  icon: {
    position: 'absolute',
    right: 1,
  },
  topIcon: {
    top: 1,
  },
  bottomIcon: {
    bottom: 1,
  },
  day: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.small,
  },
});
