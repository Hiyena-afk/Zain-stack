import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Search, Plus, Download } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface ProblemImportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contestId: number;
}

interface CodeforcesProblem {
  contestId: number;
  index: string;
  name: string;
  rating: number;
  tags: string[];
}

export default function ProblemImportModal({ open, onOpenChange, contestId }: ProblemImportModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProblems, setSelectedProblems] = useState<Set<string>>(new Set());

  const { data: problems, isLoading } = useQuery<{ problems: CodeforcesProblem[] }>({
    queryKey: ["/api/codeforces/problems"],
    enabled: open,
  });

  const importMutation = useMutation({
    mutationFn: async (problemData: { codeforcesContestId: number; problemIndex: string; points: number }) => {
      await apiRequest("POST", `/api/contests/${contestId}/import-problem`, problemData);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Problem imported successfully!",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/contests/${contestId}/problems`] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const filteredProblems = problems?.problems.filter(problem =>
    problem.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    problem.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
  ) || [];

  const getRatingColor = (rating: number) => {
    if (rating >= 2000) return "bg-red-100 text-red-800";
    if (rating >= 1600) return "bg-orange-100 text-orange-800";
    if (rating >= 1200) return "bg-yellow-100 text-yellow-800";
    if (rating >= 800) return "bg-green-100 text-green-800";
    return "bg-gray-100 text-gray-800";
  };

  const handleImportProblem = (problem: CodeforcesProblem) => {
    const defaultPoints = problem.rating >= 1600 ? 150 : problem.rating >= 1200 ? 100 : 75;
    
    importMutation.mutate({
      codeforcesContestId: problem.contestId,
      problemIndex: problem.index,
      points: defaultPoints,
    });
  };

  const toggleProblemSelection = (problemKey: string) => {
    const newSelected = new Set(selectedProblems);
    if (newSelected.has(problemKey)) {
      newSelected.delete(problemKey);
    } else {
      newSelected.add(problemKey);
    }
    setSelectedProblems(newSelected);
  };

  const handleImportSelected = () => {
    const selectedProblemObjects = filteredProblems.filter(p => 
      selectedProblems.has(`${p.contestId}-${p.index}`)
    );
    
    selectedProblemObjects.forEach(problem => {
      handleImportProblem(problem);
    });
    
    setSelectedProblems(new Set());
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>Import Problems from Codeforces</DialogTitle>
          <DialogDescription>
            Browse and import problems from Codeforces to add to your contest.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Search problems by name or tags..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Selected Problems Actions */}
          {selectedProblems.size > 0 && (
            <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
              <span className="text-sm font-medium">
                {selectedProblems.size} problem(s) selected
              </span>
              <Button 
                onClick={handleImportSelected}
                disabled={importMutation.isPending}
                size="sm"
              >
                <Download className="w-4 h-4 mr-2" />
                Import Selected
              </Button>
            </div>
          )}

          {/* Problems List */}
          <ScrollArea className="h-96">
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="animate-pulse">
                    <div className="h-24 bg-gray-200 rounded-lg"></div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {filteredProblems.map((problem) => {
                  const problemKey = `${problem.contestId}-${problem.index}`;
                  const isSelected = selectedProblems.has(problemKey);
                  
                  return (
                    <Card 
                      key={problemKey} 
                      className={`cursor-pointer transition-all hover:shadow-md ${
                        isSelected ? 'ring-2 ring-primary bg-blue-50' : ''
                      }`}
                      onClick={() => toggleProblemSelection(problemKey)}
                    >
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex-1">
                            <div className="flex items-center space-x-2 mb-1">
                              <span className="font-semibold text-lg">
                                {problem.contestId}{problem.index}
                              </span>
                              <Badge className={getRatingColor(problem.rating)}>
                                {problem.rating}
                              </Badge>
                            </div>
                            <h3 className="font-medium text-gray-900 mb-2">
                              {problem.name}
                            </h3>
                            <div className="flex flex-wrap gap-1">
                              {problem.tags.slice(0, 4).map((tag) => (
                                <Badge key={tag} variant="outline" className="text-xs">
                                  {tag}
                                </Badge>
                              ))}
                              {problem.tags.length > 4 && (
                                <Badge variant="outline" className="text-xs">
                                  +{problem.tags.length - 4} more
                                </Badge>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleImportProblem(problem);
                              }}
                              disabled={importMutation.isPending}
                            >
                              <Plus className="w-4 h-4 mr-1" />
                              Import
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
                
                {filteredProblems.length === 0 && !isLoading && (
                  <div className="text-center py-8 text-gray-500">
                    <Search className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                    <p>No problems found matching your search</p>
                  </div>
                )}
              </div>
            )}
          </ScrollArea>

          {/* Footer */}
          <div className="flex justify-end space-x-3 pt-4 border-t">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}