import {
  bigint,
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  serial,
  text,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";

/** Anonymous learner identity is a device-generated UUID (client_id). */
export const progress = pgTable(
  "progress",
  {
    clientId: varchar("client_id", { length: 64 }).notNull(),
    moduleId: varchar("module_id", { length: 64 }).notNull(),
    lessonCompleted: boolean("lesson_completed").notNull().default(false),
    challengeCompleted: boolean("challenge_completed").notNull().default(false),
    bestPassed: integer("best_passed").notNull().default(0),
    bestTotal: integer("best_total").notNull().default(0),
    hintsUsed: integer("hints_used").notNull().default(0),
    updatedAt: bigint("updated_at", { mode: "number" }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.clientId, t.moduleId] })],
);

export const submissions = pgTable(
  "submissions",
  {
    id: serial("id").primaryKey(),
    clientRef: varchar("client_ref", { length: 64 }).notNull(),
    clientId: varchar("client_id", { length: 64 }).notNull(),
    moduleId: varchar("module_id", { length: 64 }).notNull(),
    language: varchar("language", { length: 16 }).notNull(),
    kind: varchar("kind", { length: 8 }).notNull(),
    passed: boolean("passed").notNull(),
    passedCount: integer("passed_count").notNull(),
    totalCount: integer("total_count").notNull(),
    durationMs: integer("duration_ms").notNull(),
    code: text("code").notNull(),
    createdAt: bigint("created_at", { mode: "number" }).notNull(),
  },
  (t) => [
    index("submissions_client_idx").on(t.clientId, t.createdAt),
    uniqueIndex("submissions_ref_uq").on(t.clientId, t.clientRef),
  ],
);

export const assessments = pgTable(
  "assessments",
  {
    id: serial("id").primaryKey(),
    clientRef: varchar("client_ref", { length: 64 }).notNull(),
    clientId: varchar("client_id", { length: 64 }).notNull(),
    score: integer("score").notNull(),
    correctness: integer("correctness").notNull(),
    edgeCases: integer("edge_cases").notNull(),
    speed: integer("speed").notNull(),
    durationMs: integer("duration_ms").notNull(),
    level: varchar("level", { length: 16 }).notNull(),
    breakdown: jsonb("breakdown").notNull(),
    recommendedModuleId: varchar("recommended_module_id", { length: 64 }).notNull(),
    createdAt: bigint("created_at", { mode: "number" }).notNull(),
  },
  (t) => [
    index("assessments_client_idx").on(t.clientId, t.createdAt),
    uniqueIndex("assessments_ref_uq").on(t.clientId, t.clientRef),
  ],
);
