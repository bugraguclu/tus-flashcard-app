// Where a finished plan goes: the web app's card-plan route, and this browser's own memory.
import { clampPlannerInput, decodePlannerQuery, encodePlannerQuery } from './studyPlanner';
import type { PlannerInput, PlannerResult } from './studyPlanner';
import { PLANNER_LIMITS } from './studyPlanner';
import { daysBetweenUtc, formatIsoDateUtc, parseIsoCalendarUtcMs } from './studyPlannerTypes';

/** Opens the plan in the web app's card-plan route, which asks before it changes any setting. */
export function cardPlanLink(appUrl: string, result: PlannerResult): string {
  const { days, studyDaysPerWeek, retention, scope, selectedCourseIds } = result.input;
  const params = new URLSearchParams({
    gun: String(days),
    hiz: String(result.activePace),
    hafta: String(studyDaysPerWeek),
    hedef: String(retention),
    kapsam: scope,
  });
  if (scope === 'custom') params.set('dersler', selectedCourseIds.map((id) => id.replace(/^bka-/, '')).join(','));
  return `${appUrl}card-plan?${params.toString()}`;
}

export const SAVED_PLAN_KEY = 'tusankim:calisma-plani';

/** The exam day is kept as a date, so the days left keep falling between two visits. */
export function serializePlan(input: PlannerInput, baseUtc: number): string {
  return JSON.stringify({ sinav: formatIsoDateUtc(baseUtc + input.days * 86_400_000), ayar: encodePlannerQuery(input) });
}

/** Null when nothing usable is stored, or when the saved exam is closer than the planner can plan. */
export function restorePlan(raw: string | null, baseUtc: number, fallback: PlannerInput): PlannerInput | null {
  if (!raw) return null;
  try {
    const saved: unknown = JSON.parse(raw);
    if (!saved || typeof saved !== 'object') return null;
    const { sinav, ayar } = saved as Record<string, unknown>;
    if (typeof sinav !== 'string' || typeof ayar !== 'string') return null;
    const examUtc = parseIsoCalendarUtcMs(sinav);
    const patch = decodePlannerQuery(ayar);
    if (examUtc === null || !patch) return null;
    const days = daysBetweenUtc(baseUtc, examUtc);
    if (days < PLANNER_LIMITS.minDays || days > PLANNER_LIMITS.maxDays) return null;
    return clampPlannerInput({ ...fallback, ...patch, days });
  } catch {
    return null;
  }
}
