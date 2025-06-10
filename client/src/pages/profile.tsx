import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { User, Trophy, Activity, TrendingUp, Calendar, Code } from "lucide-react";
import Navbar from "@/components/navbar";
import RatingBadge from "@/components/rating-badge";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { User as UserType, RatingHistory, Submission } from "@shared/schema";

export default function Profile() {
  const { user: authUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [handle, setHandle] = useState("");
  const [codeforcesHandle, setCodeforcesHandle] = useState("");

  const { data: userProfile } = useQuery<UserType>({
    queryKey: ["/api/auth/user"],
    enabled: !!authUser,
  });

  const { data: ratingHistory } = useQuery<RatingHistory[]>({
    queryKey: [`/api/users/${authUser?.claims?.sub}/rating-history`],
    enabled: !!authUser,
  });

  const { data: submissions } = useQuery<Submission[]>({
    queryKey: [`/api/submissions/user/${authUser?.claims?.sub}?limit=10`],
    enabled: !!authUser,
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (data: { handle: string; codeforcesHandle: string }) => {
      await apiRequest("PATCH", "/api/users/profile", data);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Profile updated successfully!",
      });
      setIsEditing(false);
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSaveProfile = () => {
    updateProfileMutation.mutate({ handle, codeforcesHandle });
  };

  const handleEditProfile = () => {
    setHandle(userProfile?.handle || "");
    setCodeforcesHandle(userProfile?.codeforcesHandle || "");
    setIsEditing(true);
  };

  const getRatingColor = (rating: number) => {
    if (rating >= 2400) return "text-red-600";
    if (rating >= 2100) return "text-orange-600";
    if (rating >= 1900) return "text-violet-600";
    if (rating >= 1600) return "text-blue-600";
    if (rating >= 1400) return "text-cyan-600";
    if (rating >= 1200) return "text-green-600";
    return "text-gray-600";
  };

  const getSubmissionStatusColor = (status: string) => {
    switch (status) {
      case "accepted":
        return "bg-green-100 text-green-800";
      case "wrong_answer":
        return "bg-red-100 text-red-800";
      case "time_limit":
        return "bg-yellow-100 text-yellow-800";
      case "runtime_error":
        return "bg-orange-100 text-orange-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  if (!userProfile) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-1">
                <div className="h-64 bg-gray-200 rounded-lg"></div>
              </div>
              <div className="lg:col-span-2">
                <div className="h-64 bg-gray-200 rounded-lg"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Profile Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            
            {/* Profile Card */}
            <Card>
              <CardHeader className="text-center">
                <div className="w-20 h-20 bg-primary rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-white text-2xl font-bold">
                    {userProfile.handle?.charAt(0).toUpperCase() || 
                     userProfile.firstName?.charAt(0).toUpperCase() || "?"}
                  </span>
                </div>
                <CardTitle className="text-xl">
                  {userProfile.handle || "Set Your Handle"}
                </CardTitle>
                <div className="flex items-center justify-center space-x-2">
                  <span className={`text-2xl font-bold ${getRatingColor(userProfile.rating || 1200)}`}>
                    {userProfile.rating || 1200}
                  </span>
                  <RatingBadge rating={userProfile.rating || 1200} />
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {isEditing ? (
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="handle">Handle</Label>
                      <Input
                        id="handle"
                        value={handle}
                        onChange={(e) => setHandle(e.target.value)}
                        placeholder="Your handle"
                      />
                    </div>
                    <div>
                      <Label htmlFor="codeforces">Programming Experience</Label>
                      <Input
                        id="codeforces"
                        value={codeforcesHandle}
                        onChange={(e) => setCodeforcesHandle(e.target.value)}
                        placeholder="Years of experience or background"
                      />
                    </div>
                    <div className="flex space-x-2">
                      <Button 
                        onClick={handleSaveProfile}
                        disabled={updateProfileMutation.isPending}
                        className="flex-1"
                      >
                        {updateProfileMutation.isPending ? "Saving..." : "Save"}
                      </Button>
                      <Button 
                        variant="outline" 
                        onClick={() => setIsEditing(false)}
                        className="flex-1"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="text-center">
                      <p className="text-sm text-gray-600">
                        {userProfile.firstName && userProfile.lastName 
                          ? `${userProfile.firstName} ${userProfile.lastName}`
                          : userProfile.email
                        }
                      </p>
                      {userProfile.codeforcesHandle && (
                        <p className="text-sm text-gray-600">
                          CF: {userProfile.codeforcesHandle}
                        </p>
                      )}
                    </div>
                    <Button onClick={handleEditProfile} className="w-full">
                      <User className="w-4 h-4 mr-2" />
                      Edit Profile
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Stats Card */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Statistics</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-gray-600">Max Rating</span>
                  <span className="font-semibold">{userProfile.maxRating || userProfile.rating || 1200}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Contests</span>
                  <span className="font-semibold">{userProfile.contestsParticipated || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Problems Solved</span>
                  <span className="font-semibold">{userProfile.problemsSolved || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Member Since</span>
                  <span className="font-semibold">
                    {new Date(userProfile.createdAt!).toLocaleDateString()}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-2">
            <Tabs defaultValue="activity" className="space-y-6">
              <TabsList className="w-full">
                <TabsTrigger value="activity" className="flex-1">
                  <Activity className="w-4 h-4 mr-2" />
                  Activity
                </TabsTrigger>
                <TabsTrigger value="rating" className="flex-1">
                  <TrendingUp className="w-4 h-4 mr-2" />
                  Rating History
                </TabsTrigger>
                <TabsTrigger value="submissions" className="flex-1">
                  <Code className="w-4 h-4 mr-2" />
                  Submissions
                </TabsTrigger>
              </TabsList>

              <TabsContent value="activity">
                <Card>
                  <CardHeader>
                    <CardTitle>Recent Activity</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {submissions && submissions.length > 0 ? (
                        submissions.slice(0, 5).map((submission) => (
                          <div key={submission.id} className="flex items-center space-x-4 p-4 border rounded-lg">
                            <div className={`w-3 h-3 rounded-full ${
                              submission.status === 'accepted' ? 'bg-green-500' : 'bg-red-500'
                            }`}></div>
                            <div className="flex-1">
                              <p className="text-sm font-medium">
                                {submission.status === 'accepted' ? 'Solved' : 'Attempted'} Problem
                              </p>
                              <p className="text-xs text-gray-500">
                                {new Date(submission.submittedAt!).toLocaleDateString()}
                              </p>
                            </div>
                            <Badge className={getSubmissionStatusColor(submission.status!)}>
                              {submission.status}
                            </Badge>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-8 text-gray-500">
                          <Activity className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                          <p>No recent activity</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="rating">
                <Card>
                  <CardHeader>
                    <CardTitle>Rating Progression</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {ratingHistory && ratingHistory.length > 0 ? (
                      <div className="space-y-4">
                        {ratingHistory.map((entry) => (
                          <div key={entry.id} className="flex items-center justify-between p-4 border rounded-lg">
                            <div>
                              <p className="font-medium">Contest #{entry.contestId}</p>
                              <p className="text-sm text-gray-500">
                                Rank: {entry.rank}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="font-semibold">
                                {entry.oldRating} → {entry.newRating}
                              </p>
                              <p className={`text-sm ${entry.change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                {entry.change >= 0 ? '+' : ''}{entry.change}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-gray-500">
                        <TrendingUp className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                        <p>No rating history available</p>
                        <p className="text-sm">Participate in contests to see your rating progression</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="submissions">
                <Card>
                  <CardHeader>
                    <CardTitle>Recent Submissions</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {submissions && submissions.length > 0 ? (
                      <div className="space-y-4">
                        {submissions.map((submission) => (
                          <div key={submission.id} className="border rounded-lg p-4">
                            <div className="flex items-center justify-between mb-2">
                              <div>
                                <p className="font-medium">Problem #{submission.problemId}</p>
                                <p className="text-sm text-gray-500">
                                  {new Date(submission.submittedAt!).toLocaleString()}
                                </p>
                              </div>
                              <div className="text-right">
                                <Badge className={getSubmissionStatusColor(submission.status!)}>
                                  {submission.status}
                                </Badge>
                              </div>
                            </div>
                            <div className="flex items-center space-x-4 text-sm text-gray-600">
                              <span>Language: {submission.language.toUpperCase()}</span>
                              {submission.executionTime && (
                                <span>Time: {submission.executionTime}ms</span>
                              )}
                              {submission.memoryUsed && (
                                <span>Memory: {Math.round(submission.memoryUsed / 1024)}KB</span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-gray-500">
                        <Code className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                        <p>No submissions yet</p>
                        <p className="text-sm">Start solving problems to see your submissions here</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </div>
  );
}
