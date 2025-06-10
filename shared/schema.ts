import {
  pgTable,
  text,
  varchar,
  timestamp,
  jsonb,
  index,
  serial,
  integer,
  boolean,
  decimal
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table (mandatory for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table (mandatory for Replit Auth)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().notNull(),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  handle: varchar("handle").unique(),
  codeforcesHandle: varchar("codeforces_handle"),
  rating: integer("rating").default(1200),
  maxRating: integer("max_rating").default(1200),
  contestsParticipated: integer("contests_participated").default(0),
  problemsSolved: integer("problems_solved").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const contests = pgTable("contests", {
  id: serial("id").primaryKey(),
  title: varchar("title").notNull(),
  description: text("description"),
  creatorId: varchar("creator_id").references(() => users.id).notNull(),
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time").notNull(),
  duration: integer("duration").notNull(), // in minutes
  maxParticipants: integer("max_participants"),
  isPublic: boolean("is_public").default(true),
  status: varchar("status").default("upcoming"), // upcoming, active, finished
  createdAt: timestamp("created_at").defaultNow(),
});

export const problems = pgTable("problems", {
  id: serial("id").primaryKey(),
  contestId: integer("contest_id").references(() => contests.id).notNull(),
  title: varchar("title").notNull(),
  statement: text("statement").notNull(),
  inputFormat: text("input_format"),
  outputFormat: text("output_format"),
  constraints: text("constraints"),
  sampleInput: text("sample_input"),
  sampleOutput: text("sample_output"),
  points: integer("points").notNull(),
  difficulty: varchar("difficulty"), // easy, medium, hard
  codeforcesId: varchar("codeforces_id"), // for imported problems
  orderIndex: integer("order_index").notNull(),
  timeLimit: integer("time_limit").default(2000), // in ms
  memoryLimit: integer("memory_limit").default(256), // in MB
});

export const contestRegistrations = pgTable("contest_registrations", {
  id: serial("id").primaryKey(),
  contestId: integer("contest_id").references(() => contests.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  registeredAt: timestamp("registered_at").defaultNow(),
});

export const submissions = pgTable("submissions", {
  id: serial("id").primaryKey(),
  contestId: integer("contest_id").references(() => contests.id).notNull(),
  problemId: integer("problem_id").references(() => problems.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  language: varchar("language").notNull(), // cpp, python
  code: text("code").notNull(),
  status: varchar("status").default("pending"), // pending, accepted, wrong_answer, time_limit, runtime_error
  executionTime: integer("execution_time"), // in ms
  memoryUsed: integer("memory_used"), // in KB
  score: integer("score").default(0),
  submittedAt: timestamp("submitted_at").defaultNow(),
});

export const contestStandings = pgTable("contest_standings", {
  id: serial("id").primaryKey(),
  contestId: integer("contest_id").references(() => contests.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  totalScore: integer("total_score").default(0),
  problemsSolved: integer("problems_solved").default(0),
  penalty: integer("penalty").default(0), // time penalty in minutes
  rank: integer("rank"),
  ratingChange: integer("rating_change").default(0),
});

export const ratingHistory = pgTable("rating_history", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  contestId: integer("contest_id").references(() => contests.id).notNull(),
  oldRating: integer("old_rating").notNull(),
  newRating: integer("new_rating").notNull(),
  change: integer("change").notNull(),
  rank: integer("rank").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).pick({
  email: true,
  firstName: true,
  lastName: true,
  profileImageUrl: true,
  handle: true,
  codeforcesHandle: true,
});

export const insertContestSchema = createInsertSchema(contests).omit({
  id: true,
  createdAt: true,
});

export const insertProblemSchema = createInsertSchema(problems).omit({
  id: true,
});

export const insertSubmissionSchema = createInsertSchema(submissions).omit({
  id: true,
  submittedAt: true,
  status: true,
  executionTime: true,
  memoryUsed: true,
  score: true,
});

export const insertContestRegistrationSchema = createInsertSchema(contestRegistrations).omit({
  id: true,
  registeredAt: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type Contest = typeof contests.$inferSelect;
export type InsertContest = z.infer<typeof insertContestSchema>;
export type Problem = typeof problems.$inferSelect;
export type InsertProblem = z.infer<typeof insertProblemSchema>;
export type Submission = typeof submissions.$inferSelect;
export type InsertSubmission = z.infer<typeof insertSubmissionSchema>;
export type ContestRegistration = typeof contestRegistrations.$inferSelect;
export type InsertContestRegistration = z.infer<typeof insertContestRegistrationSchema>;
export type ContestStanding = typeof contestStandings.$inferSelect;
export type RatingHistory = typeof ratingHistory.$inferSelect;
