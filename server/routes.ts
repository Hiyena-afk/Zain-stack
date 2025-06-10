import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { 
  insertContestSchema, 
  insertProblemSchema, 
  insertSubmissionSchema,
  insertContestRegistrationSchema 
} from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // User routes
  app.patch('/api/users/profile', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { handle, codeforcesHandle } = req.body;
      
      const user = await storage.updateUserProfile(userId, { handle, codeforcesHandle });
      res.json(user);
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  app.get('/api/users/leaderboard', async (req, res) => {
    try {
      const { limit = 50, offset = 0 } = req.query;
      const leaderboard = await storage.getGlobalLeaderboard(
        Number(limit), 
        Number(offset)
      );
      res.json(leaderboard);
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
      res.status(500).json({ message: "Failed to fetch leaderboard" });
    }
  });

  app.get('/api/users/:userId/rating-history', async (req, res) => {
    try {
      const { userId } = req.params;
      const history = await storage.getUserRatingHistory(userId);
      res.json(history);
    } catch (error) {
      console.error("Error fetching rating history:", error);
      res.status(500).json({ message: "Failed to fetch rating history" });
    }
  });

  // Contest routes
  app.get('/api/contests', async (req, res) => {
    try {
      const { status = 'all', limit = 20, offset = 0 } = req.query;
      const contests = await storage.getContests(
        status as string,
        Number(limit),
        Number(offset)
      );
      res.json(contests);
    } catch (error) {
      console.error("Error fetching contests:", error);
      res.status(500).json({ message: "Failed to fetch contests" });
    }
  });

  app.post('/api/contests', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const contestData = insertContestSchema.parse({
        ...req.body,
        creatorId: userId
      });
      
      const contest = await storage.createContest(contestData);
      res.json(contest);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid contest data", errors: error.errors });
      }
      console.error("Error creating contest:", error);
      res.status(500).json({ message: "Failed to create contest" });
    }
  });

  app.get('/api/contests/:contestId', async (req, res) => {
    try {
      const { contestId } = req.params;
      const contest = await storage.getContestById(Number(contestId));
      
      if (!contest) {
        return res.status(404).json({ message: "Contest not found" });
      }
      
      res.json(contest);
    } catch (error) {
      console.error("Error fetching contest:", error);
      res.status(500).json({ message: "Failed to fetch contest" });
    }
  });

  app.post('/api/contests/:contestId/register', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { contestId } = req.params;
      
      const registration = await storage.registerForContest(Number(contestId), userId);
      res.json(registration);
    } catch (error) {
      console.error("Error registering for contest:", error);
      res.status(500).json({ message: "Failed to register for contest" });
    }
  });

  app.get('/api/contests/:contestId/problems', async (req, res) => {
    try {
      const { contestId } = req.params;
      const problems = await storage.getContestProblems(Number(contestId));
      res.json(problems);
    } catch (error) {
      console.error("Error fetching contest problems:", error);
      res.status(500).json({ message: "Failed to fetch contest problems" });
    }
  });

  app.post('/api/contests/:contestId/problems', isAuthenticated, async (req: any, res) => {
    try {
      const { contestId } = req.params;
      const problemData = insertProblemSchema.parse({
        ...req.body,
        contestId: Number(contestId)
      });
      
      const problem = await storage.createProblem(problemData);
      res.json(problem);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid problem data", errors: error.errors });
      }
      console.error("Error creating problem:", error);
      res.status(500).json({ message: "Failed to create problem" });
    }
  });

  app.get('/api/contests/:contestId/standings', async (req, res) => {
    try {
      const { contestId } = req.params;
      const standings = await storage.getContestStandings(Number(contestId));
      res.json(standings);
    } catch (error) {
      console.error("Error fetching contest standings:", error);
      res.status(500).json({ message: "Failed to fetch contest standings" });
    }
  });

  // Submission routes
  app.post('/api/submissions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const submissionData = insertSubmissionSchema.parse({
        ...req.body,
        userId
      });
      
      const submission = await storage.createSubmission(submissionData);
      
      // Mock code execution result with scoring based on time and correctness
      const isAccepted = Math.random() > 0.3;
      const executionTime = Math.floor(Math.random() * 1000) + 100;
      const basePoints = req.body.points || 100;
      
      // Calculate score: full points if accepted, with time penalty
      let score = 0;
      if (isAccepted) {
        const timePenalty = Math.max(0, (executionTime - 100) / 1000); // Penalty for slower solutions
        score = Math.max(1, Math.round(basePoints * (1 - timePenalty * 0.1)));
      }
      
      const mockResult = {
        status: isAccepted ? 'accepted' : 'wrong_answer',
        executionTime,
        memoryUsed: Math.floor(Math.random() * 50000) + 10000,
        score
      };
      
      const updatedSubmission = await storage.updateSubmission(submission.id, mockResult);
      
      // Update user's problems solved count if accepted
      if (isAccepted) {
        await storage.updateUserProfile(userId, {});
      }
      
      res.json(updatedSubmission);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid submission data", errors: error.errors });
      }
      console.error("Error creating submission:", error);
      res.status(500).json({ message: "Failed to create submission" });
    }
  });

  app.get('/api/submissions/user/:userId', isAuthenticated, async (req, res) => {
    try {
      const { userId } = req.params;
      const { limit = 20, offset = 0 } = req.query;
      const submissions = await storage.getUserSubmissions(
        userId,
        Number(limit),
        Number(offset)
      );
      res.json(submissions);
    } catch (error) {
      console.error("Error fetching user submissions:", error);
      res.status(500).json({ message: "Failed to fetch submissions" });
    }
  });

  // Contest management routes
  app.post('/api/contests/:contestId/finalize', isAuthenticated, async (req: any, res) => {
    try {
      const { contestId } = req.params;
      const contest = await storage.getContestById(Number(contestId));
      
      if (!contest) {
        return res.status(404).json({ message: "Contest not found" });
      }

      // Only contest creator can finalize
      if (contest.creatorId !== req.user.claims.sub) {
        return res.status(403).json({ message: "Only contest creator can finalize contest" });
      }

      // Calculate and update ratings for all participants
      await storage.calculateContestRatings(Number(contestId));

      res.json({ message: "Contest finalized and ratings updated" });
    } catch (error) {
      console.error("Error finalizing contest:", error);
      res.status(500).json({ message: "Failed to finalize contest" });
    }
  });

  // Codeforces API integration routes
  app.get('/api/codeforces/problems', async (req, res) => {
    try {
      const response = await fetch('https://codeforces.com/api/problemset.problems');
      const data = await response.json();
      
      if (data.status !== 'OK') {
        return res.status(500).json({ message: "Failed to fetch problems from Codeforces" });
      }

      // Return recent problems with ratings
      const problems = data.result.problems
        .filter((p: any) => p.rating && p.rating >= 800 && p.rating <= 2000)
        .slice(0, 50)
        .map((p: any) => ({
          contestId: p.contestId,
          index: p.index,
          name: p.name,
          rating: p.rating,
          tags: p.tags || []
        }));
      
      res.json({ problems });
    } catch (error) {
      console.error("Error fetching Codeforces problems:", error);
      res.status(500).json({ message: "Failed to fetch problems" });
    }
  });

  app.get('/api/codeforces/problem/:contestId/:index', async (req, res) => {
    try {
      const { contestId, index } = req.params;
      
      // Fetch problem details from Codeforces
      const response = await fetch(`https://codeforces.com/api/contest.standings?contestId=${contestId}&from=1&count=1&showUnofficial=false`);
      const data = await response.json();
      
      if (data.status !== 'OK') {
        return res.status(500).json({ message: "Failed to fetch problem details" });
      }

      const problem = data.result.problems?.find((p: any) => p.index === index);
      if (!problem) {
        return res.status(404).json({ message: "Problem not found" });
      }

      // Fetch additional problem statement (this would need HTML parsing in a real implementation)
      const problemDetails = {
        contestId: Number(contestId),
        index,
        name: problem.name,
        statement: `Problem ${index}: ${problem.name}\n\nThis is a competitive programming problem from Codeforces contest ${contestId}.`,
        inputSpecification: "Input specification will be loaded from Codeforces.",
        outputSpecification: "Output specification will be loaded from Codeforces.",
        sampleTests: [
          {
            input: "Sample input will be loaded",
            output: "Sample output will be loaded"
          }
        ],
        timeLimit: 2000,
        memoryLimit: 256,
        rating: problem.rating || 1000,
        tags: problem.tags || []
      };
      
      res.json(problemDetails);
    } catch (error) {
      console.error("Error fetching problem details:", error);
      res.status(500).json({ message: "Failed to fetch problem details" });
    }
  });

  app.post('/api/contests/:contestId/import-problem', isAuthenticated, async (req: any, res) => {
    try {
      const { contestId } = req.params;
      const { codeforcesContestId, problemIndex, points = 100 } = req.body;
      
      // Fetch problem from Codeforces
      const response = await fetch(`https://codeforces.com/api/contest.standings?contestId=${codeforcesContestId}&from=1&count=1&showUnofficial=false`);
      const data = await response.json();
      
      if (data.status !== 'OK') {
        return res.status(500).json({ message: "Failed to fetch problem from Codeforces" });
      }

      const cfProblem = data.result.problems?.find((p: any) => p.index === problemIndex);
      if (!cfProblem) {
        return res.status(404).json({ message: "Problem not found on Codeforces" });
      }

      // Get current problem count for order
      const existingProblems = await storage.getContestProblems(Number(contestId));
      const orderIndex = existingProblems.length;

      // Create problem in our database
      const problemData = {
        contestId: Number(contestId),
        title: cfProblem.name,
        statement: `Problem ${problemIndex}: ${cfProblem.name}\n\nImported from Codeforces contest ${codeforcesContestId}.\n\nThis is a competitive programming problem with rating ${cfProblem.rating || 'unrated'}.`,
        inputFormat: "Input format will be available during contest.",
        outputFormat: "Output format will be available during contest.",
        constraints: `Time limit: 2 seconds\nMemory limit: 256 MB`,
        sampleInput: "Sample input will be provided",
        sampleOutput: "Sample output will be provided",
        points,
        difficulty: cfProblem.rating >= 1600 ? 'hard' : cfProblem.rating >= 1200 ? 'medium' : 'easy',
        codeforcesId: `${codeforcesContestId}${problemIndex}`,
        orderIndex,
        timeLimit: 2000,
        memoryLimit: 256
      };

      const problem = await storage.createProblem(problemData);
      res.json(problem);
    } catch (error) {
      console.error("Error importing problem:", error);
      res.status(500).json({ message: "Failed to import problem" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
