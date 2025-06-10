import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, X, Download } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import ProblemImportModal from "./problem-import-modal";
import type { InsertContest, InsertProblem } from "@shared/schema";

interface ContestCreationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface ProblemFormData {
  title: string;
  statement: string;
  inputFormat: string;
  outputFormat: string;
  sampleInput: string;
  sampleOutput: string;
  points: number;
  difficulty: string;
  timeLimit: number;
  memoryLimit: number;
}

export default function ContestCreationModal({ open, onOpenChange }: ContestCreationModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Contest form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState("");
  const [duration, setDuration] = useState("120");
  const [isPublic, setIsPublic] = useState(true);
  const [createdContestId, setCreatedContestId] = useState<number | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  
  // Problems form state
  const [problems, setProblems] = useState<ProblemFormData[]>([{
    title: "",
    statement: "",
    inputFormat: "",
    outputFormat: "",
    sampleInput: "",
    sampleOutput: "",
    points: 100,
    difficulty: "easy",
    timeLimit: 2000,
    memoryLimit: 256
  }]);

  const createContestMutation = useMutation({
    mutationFn: async (contestData: { contest: InsertContest; problems: ProblemFormData[] }) => {
      // Create contest
      const contestResponse = await apiRequest("POST", "/api/contests", contestData.contest);
      const contest = await contestResponse.json();
      
      // Create problems
      for (let i = 0; i < contestData.problems.length; i++) {
        const problem = contestData.problems[i];
        await apiRequest("POST", `/api/contests/${contest.id}/problems`, {
          ...problem,
          orderIndex: i,
        });
      }
      
      return contest;
    },
    onSuccess: (contest) => {
      toast({
        title: "Success",
        description: "Contest created successfully!",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/contests"] });
      setCreatedContestId(contest.id);
      resetForm();
      onOpenChange(false);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setStartDate("");
    setDuration("120");
    setIsPublic(true);
    setProblems([{
      title: "",
      statement: "",
      inputFormat: "",
      outputFormat: "",
      sampleInput: "",
      sampleOutput: "",
      points: 100,
      difficulty: "easy",
      timeLimit: 2000,
      memoryLimit: 256
    }]);
  };

  const addProblem = () => {
    setProblems([...problems, {
      title: "",
      statement: "",
      inputFormat: "",
      outputFormat: "",
      sampleInput: "",
      sampleOutput: "",
      points: 100,
      difficulty: "easy",
      timeLimit: 2000,
      memoryLimit: 256
    }]);
  };

  const removeProblem = (index: number) => {
    if (problems.length > 1) {
      setProblems(problems.filter((_, i) => i !== index));
    }
  };

  const updateProblem = (index: number, field: keyof ProblemFormData, value: any) => {
    const updatedProblems = [...problems];
    updatedProblems[index] = { ...updatedProblems[index], [field]: value };
    setProblems(updatedProblems);
  };

  const handleSubmit = () => {
    if (!title || !startDate) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    const startTime = new Date(startDate);
    const endTime = new Date(startTime.getTime() + parseInt(duration) * 60 * 1000);

    const validProblems = problems.filter(p => p.title && p.statement);
    if (validProblems.length === 0) {
      toast({
        title: "Validation Error",
        description: "Please add at least one problem with title and statement",
        variant: "destructive",
      });
      return;
    }

    createContestMutation.mutate({
      contest: {
        title,
        description,
        startTime: startTime,
        endTime: endTime,
        duration: parseInt(duration),
        isPublic,
      },
      problems: validProblems
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Contest</DialogTitle>
          <DialogDescription>
            Set up a new competitive programming contest with custom problems and scoring.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Contest Details */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Contest Details</h3>
            
            <div>
              <Label htmlFor="title">Contest Name *</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter contest name"
              />
            </div>
            
            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Contest description (optional)"
                rows={3}
              />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="startDate">Start Date & Time *</Label>
                <Input
                  id="startDate"
                  type="datetime-local"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="duration">Duration</Label>
                <Select value={duration} onValueChange={setDuration}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="60">1 hour</SelectItem>
                    <SelectItem value="90">1.5 hours</SelectItem>
                    <SelectItem value="120">2 hours</SelectItem>
                    <SelectItem value="150">2.5 hours</SelectItem>
                    <SelectItem value="180">3 hours</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Problems */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold">Problems</h3>
              <Button type="button" onClick={addProblem} variant="outline" size="sm">
                <Plus className="w-4 h-4 mr-2" />
                Add Problem
              </Button>
            </div>
            
            <div className="space-y-4">
              {problems.map((problem, index) => (
                <Card key={index}>
                  <CardContent className="p-4">
                    <div className="flex justify-between items-center mb-4">
                      <h4 className="font-semibold">Problem {String.fromCharCode(65 + index)}</h4>
                      {problems.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeProblem(index)}
                          className="text-red-600 hover:text-red-800"
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                    
                    <div className="space-y-4">
                      <div>
                        <Label>Problem Title *</Label>
                        <Input
                          value={problem.title}
                          onChange={(e) => updateProblem(index, 'title', e.target.value)}
                          placeholder="Problem title"
                        />
                      </div>
                      
                      <div>
                        <Label>Problem Statement *</Label>
                        <Textarea
                          value={problem.statement}
                          onChange={(e) => updateProblem(index, 'statement', e.target.value)}
                          placeholder="Describe the problem..."
                          rows={4}
                        />
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label>Input Format</Label>
                          <Textarea
                            value={problem.inputFormat}
                            onChange={(e) => updateProblem(index, 'inputFormat', e.target.value)}
                            placeholder="Describe input format..."
                            rows={2}
                          />
                        </div>
                        <div>
                          <Label>Output Format</Label>
                          <Textarea
                            value={problem.outputFormat}
                            onChange={(e) => updateProblem(index, 'outputFormat', e.target.value)}
                            placeholder="Describe output format..."
                            rows={2}
                          />
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label>Sample Input</Label>
                          <Textarea
                            value={problem.sampleInput}
                            onChange={(e) => updateProblem(index, 'sampleInput', e.target.value)}
                            placeholder="Sample input..."
                            rows={3}
                          />
                        </div>
                        <div>
                          <Label>Sample Output</Label>
                          <Textarea
                            value={problem.sampleOutput}
                            onChange={(e) => updateProblem(index, 'sampleOutput', e.target.value)}
                            placeholder="Expected output..."
                            rows={3}
                          />
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div>
                          <Label>Points</Label>
                          <Input
                            type="number"
                            value={problem.points}
                            onChange={(e) => updateProblem(index, 'points', parseInt(e.target.value) || 100)}
                            min="1"
                          />
                        </div>
                        <div>
                          <Label>Difficulty</Label>
                          <Select
                            value={problem.difficulty}
                            onValueChange={(value) => updateProblem(index, 'difficulty', value)}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="easy">Easy</SelectItem>
                              <SelectItem value="medium">Medium</SelectItem>
                              <SelectItem value="hard">Hard</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Time Limit (ms)</Label>
                          <Input
                            type="number"
                            value={problem.timeLimit}
                            onChange={(e) => updateProblem(index, 'timeLimit', parseInt(e.target.value) || 2000)}
                            min="100"
                          />
                        </div>
                        <div>
                          <Label>Memory Limit (MB)</Label>
                          <Input
                            type="number"
                            value={problem.memoryLimit}
                            onChange={(e) => updateProblem(index, 'memoryLimit', parseInt(e.target.value) || 256)}
                            min="16"
                          />
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-3 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={createContestMutation.isPending}
            >
              {createContestMutation.isPending ? "Creating..." : "Create Contest"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
