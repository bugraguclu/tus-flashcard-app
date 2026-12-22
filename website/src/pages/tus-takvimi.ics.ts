import type { APIRoute } from 'astro';
import exams from '../data/exams.json';
import { buildExamCalendarIcs } from '../lib/examCalendarIcs';
import { daysUntil } from '../lib/examCountdown';

// A plain file, so the link opens in the phone's own calendar without a script.
export const GET: APIRoute = () => {
  const ahead = exams.exams.filter((exam) => daysUntil(exam.examDate) >= 0);
  return new Response(buildExamCalendarIcs(ahead.length > 0 ? ahead : exams.exams, Date.now()), {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8' },
  });
};
