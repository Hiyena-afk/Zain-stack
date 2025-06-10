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

  // Mock Codeforces API routes
  app.get('/api/codeforces/problems', async (req, res) => {
    try {
      // Mock Codeforces problems response
      const mockProblems = [
        {
          contestId: 1000,
          index: "A",
          name: "Extremely Round",
          rating: 800,
          tags: ["math", "implementation"]
        },
        {
          contestId: 1000,
          index: "B", 
          name: "Card Constructions",
          rating: 1200,
          tags: ["math", "binary search"]
        },
        {
          contestId: 1001,
          index: "A",
          name: "Matrix Game",
          rating: 1000,
          tags: ["games", "greedy"]
        }
      ];
      
      res.json({ problems: mockProblems });
    } catch (error) {
      console.error("Error fetching Codeforces problems:", error);
      res.status(500).json({ message: "Failed to fetch problems" });
    }
  });

  app.get('/api/codeforces/problem/:contestId/:index', async (req, res) => {
    try {
      const { contestId, index } = req.params;
      
      // Mock problem details
      const mockProblem = {
        contestId: Number(contestId),
        index,
        name: "Sample Problem",
        statement: "Given an array of n integers, find the sum of all elements.",
        inputSpecification: "The first line contains integer n (1 ≤ n ≤ 10^5). The second line contains n integers.",
        outputSpecification: "Print the sum of all elements in the array.",
        sampleTests: [
          {
            input: "5\n1 2 3 4 5",
            output: "15"
          }
        ],
        timeLimit: 2000,
        memoryLimit: 256,
        rating: 800
      };
      
      res.json(mockProblem);
    } catch (error) {
      console.error("Error fetching problem details:", error);
      res.status(500).json({ message: "Failed to fetch problem details" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
