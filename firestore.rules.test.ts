/**
 * Security Rules verification cases mapped to security_spec.md ("Dirty Dozen").
 * Note: Execute with @firebase/rules-unit-testing against the Firestore emulator.
 */
export const DIRTY_DOZEN_CASES = [
  '1. Unauthenticated list on visit_requests -> PERMISSION_DENIED',
  '2. Unauthenticated get on visit_requests/{regNumber} -> PERMISSION_DENIED',
  '3. Public create on visit_requests with status DISETUJUI -> PERMISSION_DENIED',
  '4. Public create on visit_requests with extra shadow field -> PERMISSION_DENIED',
  '5. Public create on visit_requests without atomic visit_status -> PERMISSION_DENIED',
  '6. Unauthenticated list on visit_status -> PERMISSION_DENIED',
  '7. Public update on visit_status/{regNumber} -> PERMISSION_DENIED',
  '8. Admin reject on visit_requests with empty adminNote -> PERMISSION_DENIED',
  '9. Spoofed client timestamp on create -> PERMISSION_DENIED',
  '10. Malformed registration number document ID -> PERMISSION_DENIED',
  '11. Non-admin self-create in admins/{uid} -> PERMISSION_DENIED',
  '12. Unverified email matching bootstrapped admin email -> PERMISSION_DENIED',
] as const;
