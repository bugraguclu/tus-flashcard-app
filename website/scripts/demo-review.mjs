// Frozen public sample set. Never refill an excluded card with an unreviewed one.
// These are catalogue examples, not independently signed-off medical advice.
// Full reasons and evidence: ../../claims.md and ../../docs/claims/medical-demo.jsonl.
export const PUBLIC_DEMO_QIDS = new Set([
  '2026/2-T005', '2025/2-T002', '2026/1-T001', '2026/1-T004',
  '2026/2-T016', '2026/2-T025', '2026/1-T028',
  '2026/2-T033', '2026/2-T041', '2025/1-T032',
  '2026/2-T050', '2026/2-T056', '2024/2-T054',
  '2026/2-T067', '2024/2-T068', '2024/1-T065', '2026/2-T079',
  '2026/2-T094', '2026/2-T090', '2026/1-T095',
  '2026/2-K004', '2025/2-K019',
  '2026/2-K037',
  '2026/2-K075', '2026/2-K080', '2024/2-K072',
  '2026/2-K083', '2026/1-K030', '2026/1-K032', '2026/1-K035',
  '2026/2-K095', '2026/1-K094', '2025/2-K097',
]);

export const WITHHELD_DEMO_QIDS = new Set([
  '2026/1-T019', // ROS is not a cytokine; mixed activator list needs editing.
  '2025/2-T040', // AFP/calcitonin thresholds presented as sufficient diagnoses.
  '2025/2-T056', // COVID treatment indications conflict with the Extra caveat.
  '2026/2-T091', // Aspirin warning needs indication/dose qualification on the front.
  '2026/1-K017', // Fetal B19 cardiac-block generalization needs specialist review.
  '2026/1-K007', // Conflicting "most common" statements on the two sides.
  '2026/2-K036', // CMV/preterm absolute contraindication conflicts with guidance.
  '2026/2-K057', // Newborn/diagnostic scope and syndrome list need review.
  '2026/2-K043', // Age alone is not a VariZIG indication; current window is 10 days.
  '2026/1-K065', // Current ABA referral criteria use >=10% and specify depth/site.
  '2025/2-K093', // Positive screen does not automatically require amniocentesis.
]);
