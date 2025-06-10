import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Upload, Calendar, Clock, Users, Trophy, Activity } from "lucide-react";
import Navbar from "@/components/navbar";
import ContestCard from "@/components/contest-card";
import ContestCreationModal from "@/components/contest-creation-modal";
import RatingBadge from "@/components/rating-badge";
import type { Contest, User } from "@shared/schema";

export default function Dashboard() {
  const [showCreateModal, setShowCreateModal] = useState(false);

  const { data: contests, isLoading: contestsLoading } = useQuery<Contest[]>({
    queryKey: ["/api/contests?status=upcoming&limit=5"],
  });

  const { data: leaderboard, isLoading: leaderboardLoading } = useQuery<User[]>({
    queryKey: ["/api/users/leaderboard?limit=10"],
  });

  const { data: myContests } = useQuery<Contest[]>({
    queryKey: ["/api/contests?status=created&limit=3"],
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Section */}
        <div className="mb-8">
          <div className="bg-gradient-to-r from-primary to-blue-600 rounded-xl p-6 text-white">
            <div className="flex justify-between items-start">
              <div>
                <h1 className="text-3xl font-bold mb-2">Weekly Challenge #47</h1>
                <p className="text-blue-100 mb-4">5 problems • 2.5 hours • 1,247 participants</p>
                <div className="flex items-center space-x-4">
                  <Badge variant="secondary" className="bg-white bg-opacity-20 text-white hover:bg-white hover:bg-opacity-30">
                    <Clock className="w-4 h-4 mr-1" />
                    Starts in 1h 23m
                  </Badge>
                  <Button className="bg-white text-primary hover:bg-gray-100">
                    Register Now
                  </Button>
                </div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold">1,247</div>
                <div className="text-blue-200 text-sm">Registered</div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Button
                    variant="outline"
                    className="h-20 flex-col space-y-2 border-dashed hover:bg-blue-50 hover:border-primary"
                    onClick={() => setShowCreateModal(true)}
                  >
                    <Plus className="h-8 w-8 text-gray-400" />
                    <div className="text-center">
                      <div className="font-medium">Create Contest</div>
                      <div className="text-sm text-gray-500">Set up a new competition</div>
                    </div>
                  </Button>
                  
                  <Button
                    variant="outline"
                    className="h-20 flex-col space-y-2 border-dashed hover:bg-green-50 hover:border-secondary"
                    onClick={() => window.open('/api/codeforces/problems', '_blank')}
                  >
                    <Upload className="h-8 w-8 text-gray-400" />
                    <div className="text-center">
                      <div className="font-medium">Import from Codeforces</div>
                      <div className="text-sm text-gray-500">Browse and import problems</div>
                    </div>
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Upcoming Contests */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Upcoming Contests</CardTitle>
                <Link href="/contests">
                  <Button variant="link" className="p-0 h-auto">View All</Button>
                </Link>
              </CardHeader>
              <CardContent>
                {contestsLoading ? (
                  <div className="space-y-4">
                    {[1, 2].map((i) => (
                      <div key={i} className="animate-pulse">
                        <div className="h-24 bg-gray-200 rounded-lg"></div>
                      </div>
                    ))}
                  </div>
                ) : contests && contests.length > 0 ? (
                  <div className="space-y-4">
                    {contests.map((contest) => (
                      <ContestCard key={contest.id} contest={contest} />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <Calendar className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                    <p>No upcoming contests found</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* My Contests */}
            <Card>
              <CardHeader>
                <CardTitle>My Contests</CardTitle>
              </CardHeader>
              <CardContent>
                {myContests && myContests.length > 0 ? (
                  <div className="space-y-4">
                    {myContests.map((contest) => (
                      <div key={contest.id} className="border rounded-lg p-4">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <h3 className="font-semibold">{contest.title}</h3>
                            <p className="text-sm text-gray-600">
                              Created {new Date(contest.createdAt!).toLocaleDateString()}
                            </p>
                          </div>
                          <Badge variant={contest.status === 'active' ? 'default' : 'secondary'}>
                            {contest.status}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="text-sm text-gray-600">
                            <span className="mr-4">
                              <Users className="inline w-4 h-4 mr-1" />
                              0 participants
                            </span>
                            <span>
                              <Clock className="inline w-4 h-4 mr-1" />
                              {contest.duration} minutes
                            </span>
                          </div>
                          <div className="flex space-x-2">
                            <Link href={`/contest/${contest.id}`}>
                              <Button variant="outline" size="sm">View</Button>
                            </Link>
                            <Button variant="outline" size="sm">Edit</Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <Trophy className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                    <p>You haven't created any contests yet</p>
                    <Button 
                      variant="outline" 
                      className="mt-4"
                      onClick={() => setShowCreateModal(true)}
                    >
                      Create Your First Contest
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            
            {/* Global Leaderboard */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Global Leaderboard</CardTitle>
              </CardHeader>
              <CardContent>
                {leaderboardLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="animate-pulse flex items-center space-x-3">
                        <div className="w-6 h-6 bg-gray-200 rounded-full"></div>
                        <div className="flex-1">
                          <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                          <div className="h-3 bg-gray-200 rounded w-1/2 mt-1"></div>
                        </div>
                        <div className="h-4 bg-gray-200 rounded w-16"></div>
                      </div>
                    ))}
                  </div>
                ) : leaderboard && leaderboard.length > 0 ? (
                  <div className="space-y-3">
                    {leaderboard.slice(0, 3).map((user, index) => (
                      <div key={user.id} className="flex items-center justify-between py-2">
                        <div className="flex items-center space-x-3">
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white ${
                            index === 0 ? 'bg-contest-gold' : 
                            index === 1 ? 'bg-contest-silver' : 
                            'bg-contest-bronze'
                          }`}>
                            {index + 1}
                          </div>
                          <div>
                            <div className="font-medium text-gray-900">{user.handle}</div>
                            <div className="text-xs text-gray-500">Global</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold text-red-600">{user.rating || 1200}</div>
                          <RatingBadge rating={user.rating || 1200} className="text-xs" />
                        </div>
                      </div>
                    ))}
                    {leaderboard.length > 3 && (
                      <div className="border-t pt-2 mt-2">
                        <Link href="/leaderboard">
                          <Button variant="link" className="p-0 h-auto text-primary">
                            View Full Leaderboard
                          </Button>
                        </Link>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-4 text-gray-500">
                    <Trophy className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                    <p className="text-sm">No rankings available</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recent Activity */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Recent Activity</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-start space-x-3">
                    <div className="w-2 h-2 bg-green-500 rounded-full mt-2"></div>
                    <div className="flex-1">
                      <p className="text-sm text-gray-900">Solved <span className="font-medium">Problem C</span> in Round #127</p>
                      <p className="text-xs text-gray-500">2 hours ago</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3">
                    <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                    <div className="flex-1">
                      <p className="text-sm text-gray-900">Registered for Weekly Challenge #47</p>
                      <p className="text-xs text-gray-500">1 day ago</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3">
                    <div className="w-2 h-2 bg-contest-gold rounded-full mt-2"></div>
                    <div className="flex-1">
                      <p className="text-sm text-gray-900">Rating increased to <span className="font-medium text-contest-gold">1847</span></p>
                      <p className="text-xs text-gray-500">3 days ago</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Platform Stats */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Platform Stats</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <Activity className="h-5 w-5 text-blue-600" />
                      <div>
                        <div className="font-medium text-gray-900">Rating System</div>
                        <div className="text-xs text-gray-500">Independent ELO-based</div>
                      </div>
                    </div>
                    <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100">
                      Active
                    </Badge>
                  </div>
                  <div className="text-sm text-gray-600 px-3">
                    Your rating is calculated based on contest performance within our platform. 
                    Compete in contests to improve your ranking!
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <ContestCreationModal 
        open={showCreateModal} 
        onOpenChange={setShowCreateModal} 
      />
    </div>
  );
}
