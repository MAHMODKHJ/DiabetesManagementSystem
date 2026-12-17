# Backend compliance and verification report

Audit date: 2026-12-17. Authority: `Srs Diabetes Management System Ieee830.pdf`, version 1.0 (May 2026).

## Verification environment

- Node 24.11.1; npm 11.6.2; TypeScript 5.9.3 from the lockfile.
- `npm ci --prefix backend`: PASS. `npm run build --prefix backend`: PASS.
- `npm run lint --prefix backend`: PASS after adding the missing ESLint toolchain.
- `npm test --prefix backend`: PASS (deterministic unit/model tests).
- MongoDB executable: unavailable. Docker/Compose: unavailable. Live database API, load, scheduler timing, and Compose tests are therefore **BLOCKED**, not passed.
- Production dependency audit after non-breaking remediation: one unresolved critical MongoDB-driver advisory through Mongoose 7; fixing it requires a deliberate Mongoose major upgrade and database regression run. Unused vulnerable Nodemailer was removed. Dev-only lint/watch advisories remain and require coordinated major tool upgrades.
- The repository had a clean worktree before this audit. No Git history operation was performed.

## Requirements traceability matrix

Official Appendix C IDs are preserved. `DER-*` IDs identify otherwise unnumbered SRS statements. “Implementation” names the principal backend mapping; UI-only ownership is Jana, database architecture is Basel/project team.

| ID | SRS section/page | Requirement / expected behavior | Backend responsibility and implementation | Status | Test/result | Gap / owner |
|---|---|---|---|---|---|---|
| FR1 | 3.2.1 p6; App C p10 | Register and securely log in | `routes/auth.ts`; `authController.register/login`; `User` bcrypt/JWT | PASS | Build/lint; model security PASS; live API BLOCKED | Live DB matrix pending / backend |
| DER-AUTH-02 | 3.2.1 p6 | Validate credentials | Auth validators and generic incorrect-credential response | PASS | Static review/build | Live API BLOCKED / backend |
| DER-AUTH-03 | 3.2.1 p6 | Password reset | Hashed, expiring, single-use token in `forgotPassword/resetPassword` | PARTIALLY IMPLEMENTED | Static review/build | SMTP delivery not implemented / backend + deployment |
| DER-AUTH-04 | 3.2.1 p6 | Store encrypted passwords | `User` pre-save bcrypt, 12 rounds, `select:false`, response redaction | PASS | `modelSecurity` PASS | None |
| FR2 | 3.2.2 p6; App C p10 | Manual glucose entry | `addGlucoseReading`; validated unit-aware range | PASS | Boundary/unit tests PASS | Live DB API BLOCKED |
| DER-GLU-02 | 3.2.2 p6 | Store measurement date/time | `GlucoseReading.measurementTime` | PASS | Schema/build PASS | None |
| DER-GLU-03 | 3.2.2 p6 | Display glucose history | Paginated/filterable `getGlucoseReadings` | PASS | Static review/build | Live API BLOCKED |
| DER-GLU-04 | 3.2.2 p6 | Identify abnormal values | Save hook delegates to `classifyGlucose` | PASS | Threshold boundaries PASS | Threshold approval absent / project clinical adviser |
| DER-GLU-05 | 3.2.2 p6 | Dangerous-reading alerts | Preference-aware, deduplicated `checkGlucoseAlert` | PASS | Utility/status tests PASS | Real push is separate and blocked |
| FR3 | 3.2.3 p6-7; App C p10 | Medication scheduling/reminders | Medication schedule plus `medicationReminderService` polling | PARTIALLY IMPLEMENTED | Build/lint PASS; occurrence math PASS | In-app DB event only; no device push; user timezone absent |
| DER-MED-02 | 3.2.3 p7 | Track completed medication | Idempotent per-day `markMedicationTaken` | PASS | Static review/build | Model cannot represent multiple same-day occurrences distinctly / Basel + backend |
| DER-MED-03 | 3.2.3 p7 | Edit medication information | Owned update with validators | PASS | Build/lint PASS | Live API BLOCKED |
| DER-MEAL-01 | 3.2.4 p7 | Record meals | Owned CRUD, food item validation | PASS | Nutrition fixture PASS | Live API BLOCKED |
| DER-MEAL-02 | 3.2.4 p7 | Store calories | Totals derived server-side from items | PASS | Nutrition fixture PASS | None |
| DER-MEAL-03 | 3.2.4 p7 | Categorize meals | Enum validation | PASS | Schema/build PASS | None |
| DER-MEAL-04 | 3.2.4 p7 | Daily nutrition summaries | User/date-scoped aggregation | PASS | Static review/build | Live DB aggregation BLOCKED |
| DER-ACT-01 | 3.2.5 p7 | Log activity | Owned CRUD and validation | PASS | Build/lint PASS | Live API BLOCKED |
| DER-ACT-02 | 3.2.5 p7 | Calculate duration | Hours normalized to minutes in analytics/reports | PARTIALLY IMPLEMENTED | Duration test PASS | System stores manually entered duration; it does not infer elapsed time |
| DER-ACT-03 | 3.2.5 p7 | Display activity history | Paginated date-scoped endpoint | PASS | Static review/build | Live API BLOCKED |
| DER-ACT-04 | 3.2.5 p7 | Step count or exercise type | Both fields supported; nonnegative validation | PASS | Schema/build PASS | None |
| DER-NOT-01 | 3.2.6 p7 | Medication reminders | Due-event scheduler respects active dates/preferences and restart lookup | PARTIALLY IMPLEMENTED | Build/lint PASS | Push delivery/timezone/external credentials blocked |
| DER-NOT-02 | 3.2.6 p7 | Abnormal glucose notification | `checkGlucoseAlert` | PASS | Classification tests PASS | Delivery is in-app only |
| DER-NOT-03 | 3.2.6 p7 | Enable/disable notifications | Settings allowlist; alert and medication services honor preferences | PASS | Static review/build | Measurement reminders absent |
| DER-NOT-04 | 3.2.6 p7 | Push notifications | No backend push provider/device-token registration | NOT IMPLEMENTED | Inspection | Provider, credentials, device tokens and schema decision / project + Basel + backend |
| FR4 | 3.2.7 p8; App C p10 | Weekly/monthly report generation | `reportController.generateReport` | PASS | Build/lint PASS | Live DB correctness BLOCKED |
| DER-REP-02 | 3.2.7 p8 | Charts and graphs | Backend supplies normalized series | PARTIALLY IMPLEMENTED | Contract inspection | Rendering / Jana |
| DER-REP-03 | 3.2.7 p8 | Export reports | No PDF/CSV response exists | NOT IMPLEMENTED | Route inspection | Backend |
| DER-REP-04 | 3.2.7 p8 | Glucose averages/trends | mg/dL-normalized daily/overall aggregation | PASS | Unit conversion test PASS | Live DB aggregation BLOCKED |
| DER-SET-01 | 3.2.8 p8 | English and Hebrew | Backend stores language preference | PARTIALLY IMPLEMENTED | Schema/build PASS | Translation content/UI / Jana |
| DER-SET-02 | 3.2.8 p8 | Dark mode | Backend stores validated theme | PARTIALLY IMPLEMENTED | Schema/build PASS | Presentation / Jana |
| DER-SET-03 | 3.2.8 p8 | Notification customization | Validated preference fields | PASS | Static review/build | Push-specific preference absent |
| DER-SET-04 | 3.2.8 p8 | Accessible font sizes | Backend validates/stores four sizes | PARTIALLY IMPLEMENTED | Schema/build PASS | Presentation / Jana |
| DER-PERF-01 | 3.3 p8 | Pages load within 3 seconds | Efficient indexes/pagination are backend contribution | NOT EXECUTED | Load tooling unavailable | Performance environment / project |
| DER-PERF-02 | 3.3 p8 | Notifications within 10 seconds | Scheduler polls every 5 seconds | PARTIALLY IMPLEMENTED | Design inspection; runtime BLOCKED | External push pipeline / backend + deployment |
| DER-PERF-03 | 3.3 p8 | Reports within 5 seconds | Indexed aggregations | NOT EXECUTED | Database unavailable | Performance dataset/environment / project |
| DER-PERF-04 | 3.3 p8 | At least 1,000 users | Stateless API design | NOT EXECUTED | No load test environment | Deployment/project |
| DER-CON-01 | 3.4 p8 | Secure medical-data handling | Auth ownership checks, Helmet/CORS, validation, audit logs | PARTIALLY IMPLEMENTED | Static review/build | Encryption at rest, retention/backup policy unspecified / project |
| DER-CON-02 | 3.4 p8 | Responsive design | No backend behavior | NOT APPLICABLE | N/A | Jana |
| DER-CON-03 | 3.4 p8 | Relational database | Current MongoDB/Mongoose architecture conflicts | REQUIREMENT CONFLICT | Repository/SRS inspection | No approved exception found; Basel + project team |
| DER-CON-04 | 3.4 p8 | Future scalability | Modular API/indexes, but in-process scheduler is single-node oriented | PARTIALLY IMPLEMENTED | Architecture review | Distributed job/queue design / project |
| DER-ATTR-REL | 3.5 p9 | Accurate storage and backup | Schema validation/indexes; no backup mechanism | PARTIALLY IMPLEMENTED | Schema review | Backups / Basel + deployment |
| DER-ATTR-SEC | 3.5 p9 | Authentication and encrypted data | bcrypt/JWT; TLS/at-rest encryption external | PARTIALLY IMPLEMENTED | Security tests/build PASS | Infrastructure encryption / deployment |
| DER-ATTR-USE | 3.5 p9 | Simple intuitive UI | Backend consistency only | NOT APPLICABLE | N/A | Jana |
| DER-ATTR-MNT | 3.5 p9 | Modular/documented code | Controllers/models/routes/services; this report and tests | PASS | Lint/build PASS | None |
| DER-ATTR-PORT | 3.5 p9 | Web/mobile | REST API clients exist for both | PARTIALLY IMPLEMENTED | Contract inspection | Mobile contract is stale / mobile owner + backend coordination |
| DER-ATTR-AVL | 3.5 p9 | 24/7 availability | No SLA/redundancy/monitoring implementation | BLOCKED | Architecture review | Deployment/project |
| DER-OTH-01 | 3.6 p9 | Maintain audit logs | Mutation route middleware + `AuditLog` | PARTIALLY IMPLEMENTED | Static review | Fire-and-forget errors are swallowed; login failure not logged |
| DER-OTH-02 | 3.6 p9 | Error messages | Central Mongoose/JWT/error handling | PASS | Build/lint PASS | Live API BLOCKED |
| DER-OTH-03 | 3.6 p9 | Future AI recommendations | Must remain extensible; no current AI behavior required | NOT APPLICABLE | Architecture review | Future backlog |

## Conflicts and ownership boundaries

1. **Relational database conflict:** no approval for MongoDB was found in the repository or inspected history. SRS 3.4 remains `REQUIREMENT CONFLICT`. Migration was intentionally not attempted. Owner: Basel and the project team.
2. **Appendix C language mismatch:** `AuthService.java`, `GlucoseController.java`, `ReminderService.java`, and `ReportManager.java` map respectively to TypeScript auth controller/model/middleware, glucose controller/model, medication reminder service, and report controller. The official SRS was not altered.
3. **Clinical thresholds:** the repository used 54/70/180/250 mg/dL. The SRS cites WHO generically but does not approve these boundaries or context-specific targets. Logic is centralized and tested, but clinical approval remains required.
4. **Mobile contract mismatch:** mobile sends `value`, `readingType`, `name`, `times`, and `type`, whereas backend schemas expect `glucoseValue`, `context`, `medicationName`, `intakeTimes`, `activityType`, and structured `foodItems`. Fix belongs in mobile integration coordination; no mobile files were changed.
5. **Real push notifications:** database records and in-app retrieval are present. Device token storage, provider SDK/credentials, permission lifecycle, delivery receipts, and retry queues are absent. Successful push delivery is not claimed.

## Commands

```powershell
npm.cmd ci --prefix backend
npm.cmd run build --prefix backend
npm.cmd run lint --prefix backend
npm.cmd test --prefix backend
npm.cmd run test:coverage --prefix backend
```

Production requires a non-placeholder `JWT_SECRET` of at least 32 random characters and real MongoDB/SMTP/provider credentials. Never use the Compose fallback secret outside local development.
