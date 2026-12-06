import { Stack } from 'expo-router';
import { CardPlanProvider } from '../../components/card-plan/CardPlanDraft';
import { useThemeColors } from '../../constants/theme';

export const unstable_settings = { initialRouteName: 'index' };

/**
 * Kart Planı is a stack of its own, one page per step, so the back swipe on a step returns to the
 * step before instead of leaving the flow. The plan being built is held here, above its pages.
 */
export default function CardPlanLayout() {
    const colors = useThemeColors();

    return (
        <CardPlanProvider>
            <Stack
                screenOptions={{
                    headerShown: false,
                    contentStyle: { backgroundColor: colors.bgPrimary },
                    freezeOnBlur: true,
                }}
            />
        </CardPlanProvider>
    );
}
