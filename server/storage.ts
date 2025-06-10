import {
  users,
  contests,
  problems,
  submissions,
  contestRegistrations,
  contestStandings,
  ratingHistory,
  type User,
  type UpsertUser,
  type Contest,
  type InsertContest,
  type Problem,
  type InsertProblem,
  type Submission,
  type InsertSubmission,
  type ContestRegistration,
  type InsertContestRegistration,
  type ContestStanding,
  type RatingHistory,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, sql } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserProfile(id: string, data: { handle?: string; codeforcesHandle?: string }): Promise<User>;
  getGlobalLeaderboard(limit: number, offset: number): Promise<User[]>;
  getUserRatingHistory(userId: string): Promise<RatingHistory[]>;

  // Contest operations
  getContests(status: string, limit: number, offset: number): Promise<Contest[]>;
  getContestById(id: number): Promise<Contest | undefined>;
  createContest(contest: InsertContest): Promise<Contest>;
  registerForContest(contestId: number, userId: string): Promise<ContestRegistration>;
  getContestStandings(contestId: number): Promise<ContestStanding[]>;

  // Problem operations
  getContestProblems(contestId: number): Promise<Problem[]>;
  createProblem(problem: InsertProblem): Promise<Problem>;

  // Submission operations
  createSubmission(submission: InsertSubmission): Promise<Submission>;
  updateSubmission(id: number, data: { status: string; executionTime?: number; memoryUsed?: number; score?: number }): Promise<Submission>;
  getUserSubmissions(userId: string, limit: number, offset: number): Promise<Submission[]>;

  // Rating system operations
  updateUserRating(userId: string, newRating: number, contestId: number, oldRating: number, rank: number): Promise<void>;
  calculateContestRatings(contestId: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUserProfile(id: string, data: { handle?: string; codeforcesHandle?: string }): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async getGlobalLeaderboard(limit: number, offset: number): Promise<User[]> {
    return await db
      .select()
      .from(users)
      .where(sql`${users.handle} IS NOT NULL`)
      .orderBy(desc(users.rating))
      .limit(limit)
      .offset(offset);
  }

  async getUserRatingHistory(userId: string): Promise<RatingHistory[]> {
    return await db
      .select()
      .from(ratingHistory)
      .where(eq(ratingHistory.userId, userId))
      .orderBy(desc(ratingHistory.createdAt));
  }

  // Contest operations
  async getContests(status: string, limit: number, offset: number): Promise<Contest[]> {
    if (status !== 'all') {
      return await db
        .select()
        .from(contests)
        .where(eq(contests.status, status))
        .orderBy(desc(contests.startTime))
        .limit(limit)
        .offset(offset);
    }
    
    return await db
      .select()
      .from(contests)
      .orderBy(desc(contests.startTime))
      .limit(limit)
      .offset(offset);
  }

  async getContestById(id: number): Promise<Contest | undefined> {
    const [contest] = await db.select().from(contests).where(eq(contests.id, id));
    return contest;
  }

  async createContest(contestData: InsertContest): Promise<Contest> {
    const [contest] = await db
      .insert(contests)
      .values(contestData)
      .returning();
    return contest;
  }

  async registerForContest(contestId: number, userId: string): Promise<ContestRegistration> {
    const [registration] = await db
      .insert(contestRegistrations)
      .values({ contestId, userId })
      .returning();
    return registration;
  }

  async getContestStandings(contestId: number): Promise<ContestStanding[]> {
    return await db
      .select({
        id: contestStandings.id,
        contestId: contestStandings.contestId,
        userId: contestStandings.userId,
        totalScore: contestStandings.totalScore,
        problemsSolved: contestStandings.problemsSolved,
        penalty: contestStandings.penalty,
        rank: contestStandings.rank,
        ratingChange: contestStandings.ratingChange,
        handle: users.handle,
        rating: users.rating,
      })
      .from(contestStandings)
      .leftJoin(users, eq(contestStandings.userId, users.id))
      .where(eq(contestStandings.contestId, contestId))
      .orderBy(contestStandings.rank);
  }

  // Problem operations
  async getContestProblems(contestId: number): Promise<Problem[]> {
    return await db
      .select()
      .from(problems)
      .where(eq(problems.contestId, contestId))
      .orderBy(problems.orderIndex);
  }

  async createProblem(problemData: InsertProblem): Promise<Problem> {
    const [problem] = await db
      .insert(problems)
      .values(problemData)
      .returning();
    return problem;
  }

  // Submission operations
  async createSubmission(submissionData: InsertSubmission): Promise<Submission> {
    const [submission] = await db
      .insert(submissions)
      .values(submissionData)
      .returning();
    return submission;
  }

  async updateSubmission(id: number, data: { status: string; executionTime?: number; memoryUsed?: number; score?: number }): Promise<Submission> {
    const [submission] = await db
      .update(submissions)
      .set(data)
      .where(eq(submissions.id, id))
      .returning();
    return submission;
  }

  async getUserSubmissions(userId: string, limit: number, offset: number): Promise<Submission[]> {
    return await db
      .select()
      .from(submissions)
      .where(eq(submissions.userId, userId))
      .orderBy(desc(submissions.submittedAt))
      .limit(limit)
      .offset(offset);
  }

  // Rating system operations
  async updateUserRating(userId: string, newRating: number, contestId: number, oldRating: number, rank: number): Promise<void> {
    // Update user's current rating and max rating
    const maxRating = Math.max(newRating, oldRating);
    await db
      .update(users)
      .set({ 
        rating: newRating, 
        maxRating: maxRating,
        contestsParticipated: sql`${users.contestsParticipated} + 1`,
        updatedAt: new Date() 
      })
      .where(eq(users.id, userId));

    // Record rating history
    await db
      .insert(ratingHistory)
      .values({
        userId,
        contestId,
        oldRating,
        newRating,
        change: newRating - oldRating,
        rank,
      });
  }

  async calculateContestRatings(contestId: number): Promise<void> {
    // Get all standings for this contest
    const standings = await db
      .select({
        userId: contestStandings.userId,
        rank: contestStandings.rank,
        totalScore: contestStandings.totalScore,
        currentRating: users.rating,
      })
      .from(contestStandings)
      .leftJoin(users, eq(contestStandings.userId, users.id))
      .where(eq(contestStandings.contestId, contestId))
      .orderBy(contestStandings.rank);

    // Calculate new ratings using ELO-like system
    for (const standing of standings) {
      const oldRating = standing.currentRating || 1200;
      const expectedRank = this.calculateExpectedRank(oldRating, standings.map(s => s.currentRating || 1200));
      const actualRank = standing.rank || standings.length;
      
      // Rating change calculation
      const k = this.getKFactor(oldRating);
      const performanceMultiplier = Math.max(0.1, Math.min(2.0, expectedRank / actualRank));
      const ratingChange = Math.round(k * (performanceMultiplier - 1));
      const newRating = Math.max(0, oldRating + ratingChange);

      await this.updateUserRating(standing.userId, newRating, contestId, oldRating, actualRank);
    }
  }

  private calculateExpectedRank(userRating: number, allRatings: number[]): number {
    let expectedWins = 0;
    for (const otherRating of allRatings) {
      if (otherRating !== userRating) {
        expectedWins += 1 / (1 + Math.pow(10, (otherRating - userRating) / 400));
      }
    }
    return allRatings.length - expectedWins;
  }

  private getKFactor(rating: number): number {
    if (rating < 1200) return 32;
    if (rating < 1600) return 24;
    if (rating < 2000) return 16;
    return 12;
  }
}

export const storage = new DatabaseStorage();