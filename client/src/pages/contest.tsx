import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Clock, Users, Trophy, ArrowLeft } from "lucide-react";
import Navbar from "@/components/navbar";
import CodeEditor from "@/components/code-editor";
import RatingBadge from "@/components/rating-badge";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Contest, Problem, ContestStanding, Submission } from "@shared/schema";

export default function ContestPage() {
  const { id } = useParams();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedProblem, setSelectedProblem] = useState<Problem | null>(null);
  const [activeTab, setActiveTab] = useState("problems");

  const { data: contest, isLoading: contestLoading } = useQuery<Contest>({
    queryKey: [`/api/contests/${id}`],
  });

  const { data: problems, isLoading: problemsLoading } = useQuery<Problem[]>({
    queryKey: [`/api/contests/${id}/problems`],
  });

  const { data: standings } = useQuery<ContestStanding[]>({
    queryKey: [`/api/contests/${id}/standings`],
  });

  const registerMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/contests/${id}/register`);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Successfully registered for contest!",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/contests/${id}`] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const submitCodeMutation = useMutation({
    mutationFn: async (submission: { problemId: number; contestId: number; language: string; code: string }) => {
      const response = await apiRequest("POST", "/api/submissions", submission);
      return response.json();
    },
    onSuccess: (result: Submission) => {
      toast({
        title: result.status === 'accepted' ? "Accepted!" : "Wrong Answer",
        description: result.status === 'accepted' 
          ? `Solution accepted in ${result.executionTime}ms` 
          : "Your solution didn't pass all test cases",
        variant: result.status === 'accepted' ? "default" : "destructive",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/contests/${id}/standings`] });
    },
    onError: (error) => {
      toast({
        title: "Submission Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmitCode = (code: string, language: string) => {
    if (!selectedProblem || !contest) return;
    
    submitCodeMutation.mutate({
      problemId: selectedProblem.id,
      contestId: contest.id,
      language,
      code,
    });
  };

  const getContestStatus = () => {
    if (!contest) return "unknown";
    
    const now = new Date();
    const startTime = new Date(contest.startTime);
    const endTime = new Date(contest.endTime);
    
    if (now < startTime) return "upcoming";
    if (now > endTime) return "finished";
    return "active";
  };

  const getTimeRemaining = () => {
    if (!contest) return "";
    
    const now = new Date();
    const endTime = new Date(contest.endTime);
    const diff = endTime.getTime() - now.getTime();
    
    if (diff <= 0) return "Contest Ended";
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const getProblemStatus = (problemId: number) => {
    // This would typically check user's submissions
    // For now, return a mock status
    return Math.random() > 0.7 ? "solved" : Math.random() > 0.5 ? "attempted" : "unsolved";
  };

  if (contestLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
            <div className="h-32 bg-gray-200 rounded mb-6"></div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="h-96 bg-gray-200 rounded"></div>
              <div className="h-96 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!contest) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Contest Not Found</h1>
          <Link href="/">
            <Button>Back to Dashboard</Button>
          </Link>
        </div>
      </div>
    );
  }

  const contestStatus = getContestStatus();

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-6">
          <Link href="/">
            <Button variant="ghost" className="mb-4">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
        </div>

        {/* Contest Info */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-2xl font-bold text-gray-900 mb-2">{contest.title}</h1>
                <p className="text-gray-600">
                  {problems?.length || 0} problems • {contest.duration} minutes
                </p>
                {contest.description && (
                  <p className="text-gray-600 mt-2">{contest.description}</p>
                )}
              </div>
              <div className="text-right">
                {contestStatus === "active" && (
                  <>
                    <div className="text-2xl font-bold text-primary">{getTimeRemaining()}</div>
                    <div className="text-sm text-gray-500">Time Remaining</div>
                  </>
                )}
                {contestStatus === "upcoming" && (
                  <>
                    <Badge className="mb-2">Upcoming</Badge>
                    <div className="text-sm text-gray-500">
                      Starts {new Date(contest.startTime).toLocaleString()}
                    </div>
                    <Button 
                      className="mt-2" 
                      onClick={() => registerMutation.mutate()}
                      disabled={registerMutation.isPending}
                    >
                      {registerMutation.isPending ? "Registering..." : "Register"}
                    </Button>
                  </>
                )}
                {contestStatus === "finished" && (
                  <Badge variant="secondary">Finished</Badge>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="problems">Problems</TabsTrigger>
            <TabsTrigger value="standings">Standings</TabsTrigger>
          </TabsList>

          <TabsContent value="problems">
            {contestStatus === "active" || contestStatus === "finished" ? (
              <div className="grid grid-cols-1 gap-6">
                {/* Problems Grid */}
                <Card>
                  <CardHeader>
                    <CardTitle>Problems</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {problemsLoading ? (
                      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                        {[1, 2, 3, 4, 5].map((i) => (
                          <div key={i} className="animate-pulse">
                            <div className="h-24 bg-gray-200 rounded-lg"></div>
                          </div>
                        ))}
                      </div>
                    ) : problems && problems.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                        {problems.map((problem, index) => {
                          const status = getProblemStatus(problem.id);
                          return (
                            <div
                              key={problem.id}
                              className={`border rounded-lg p-4 cursor-pointer transition-shadow hover:shadow-md ${
                                selectedProblem?.id === problem.id ? "ring-2 ring-primary" : ""
                              }`}
                              onClick={() => setSelectedProblem(problem)}
                            >
                              <div className="flex justify-between items-center mb-2">
                                <span className="font-bold text-lg">
                                  {String.fromCharCode(65 + index)}
                                </span>
                                <Badge 
                                  variant={
                                    status === "solved" ? "default" : 
                                    status === "attempted" ? "secondary" : 
                                    "outline"
                                  }
                                  className={
                                    status === "solved" ? "bg-green-100 text-green-800" :
                                    status === "attempted" ? "bg-yellow-100 text-yellow-800" :
                                    "bg-gray-100 text-gray-800"
                                  }
                                >
                                  {status === "solved" ? "Solved" : 
                                   status === "attempted" ? "Attempted" : 
                                   "Unsolved"}
                                </Badge>
                              </div>
                              <h3 className="font-medium text-gray-900 mb-1">{problem.title}</h3>
                              <div className="text-sm text-gray-600">
                                <div>{problem.points} points</div>
                                <div>0 solved</div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-gray-500">
                        <Trophy className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                        <p>No problems available for this contest</p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Problem Statement and Code Editor */}
                {selectedProblem && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Problem Statement */}
                    <Card>
                      <CardHeader>
                        <CardTitle>
                          Problem {String.fromCharCode(65 + problems!.findIndex(p => p.id === selectedProblem.id))}: {selectedProblem.title}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="prose prose-sm max-w-none">
                        <div className="space-y-4">
                          <div dangerouslySetInnerHTML={{ __html: selectedProblem.statement }} />
                          
                          {selectedProblem.inputFormat && (
                            <div>
                              <h4 className="font-medium mb-2">Input</h4>
                              <p>{selectedProblem.inputFormat}</p>
                            </div>
                          )}
                          
                          {selectedProblem.outputFormat && (
                            <div>
                              <h4 className="font-medium mb-2">Output</h4>
                              <p>{selectedProblem.outputFormat}</p>
                            </div>
                          )}
                          
                          {selectedProblem.sampleInput && selectedProblem.sampleOutput && (
                            <div>
                              <h4 className="font-medium mb-2">Example</h4>
                              <div className="bg-gray-50 p-3 rounded font-mono text-sm">
                                <div><strong>Input:</strong></div>
                                <pre className="whitespace-pre-wrap">{selectedProblem.sampleInput}</pre>
                                <div className="mt-2"><strong>Output:</strong></div>
                                <pre className="whitespace-pre-wrap">{selectedProblem.sampleOutput}</pre>
                              </div>
                            </div>
                          )}
                          
                          {selectedProblem.constraints && (
                            <div>
                              <h4 className="font-medium mb-2">Constraints</h4>
                              <p>{selectedProblem.constraints}</p>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>

                    {/* Code Editor */}
                    <CodeEditor
                      onSubmit={handleSubmitCode}
                      isSubmitting={submitCodeMutation.isPending}
                      problemTitle={`Problem ${String.fromCharCode(65 + problems!.findIndex(p => p.id === selectedProblem.id))}`}
                    />
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-12">
                <Clock className="h-16 w-16 mx-auto mb-4 text-gray-300" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Contest Not Started</h3>
                <p className="text-gray-600 mb-4">
                  This contest will begin on {new Date(contest.startTime).toLocaleString()}
                </p>
                <Button 
                  onClick={() => registerMutation.mutate()}
                  disabled={registerMutation.isPending}
                >
                  {registerMutation.isPending ? "Registering..." : "Register for Contest"}
                </Button>
              </div>
            )}
          </TabsContent>

          <TabsContent value="standings">
            <Card>
              <CardHeader>
                <CardTitle>Live Standings</CardTitle>
              </CardHeader>
              <CardContent>
                {standings && standings.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Rank
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Handle
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Score
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Solved
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Penalty
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {standings.map((standing) => (
                          <tr key={standing.id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                              {standing.rank}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center">
                                <span className="text-sm font-medium text-gray-900">
                                  {standing.userId}
                                </span>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-primary">
                              {standing.totalScore}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              {standing.problemsSolved}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              {standing.penalty}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                    <p>No participants yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
