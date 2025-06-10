import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Trophy, Search, Medal, Award } from "lucide-react";
import Navbar from "@/components/navbar";
import RatingBadge from "@/components/rating-badge";
import type { User } from "@shared/schema";

export default function Leaderboard() {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("rating");

  const { data: users, isLoading } = useQuery<User[]>({
    queryKey: ["/api/users/leaderboard?limit=100"],
  });

  const filteredUsers = users?.filter(user => 
    user.handle?.toLowerCase().includes(searchTerm.toLowerCase())
  ).sort((a, b) => {
    switch (sortBy) {
      case "rating":
        return (b.rating || 0) - (a.rating || 0);
      case "contests":
        return (b.contestsParticipated || 0) - (a.contestsParticipated || 0);
      case "problems":
        return (b.problemsSolved || 0) - (a.problemsSolved || 0);
      default:
        return (b.rating || 0) - (a.rating || 0);
    }
  });

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Trophy className="w-5 h-5 text-contest-gold" />;
    if (rank === 2) return <Medal className="w-5 h-5 text-contest-silver" />;
    if (rank === 3) return <Award className="w-5 h-5 text-contest-bronze" />;
    return <span className="w-5 h-5 flex items-center justify-center text-sm font-bold text-gray-600">{rank}</span>;
  };

  const getRankBg = (rank: number) => {
    if (rank === 1) return "bg-contest-gold bg-opacity-10 border-contest-gold";
    if (rank === 2) return "bg-contest-silver bg-opacity-10 border-contest-silver";
    if (rank === 3) return "bg-contest-bronze bg-opacity-10 border-contest-bronze";
    return "bg-white border-gray-200";
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Global Leaderboard</h1>
          <p className="text-gray-600">Top competitive programmers from around the world</p>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Search by handle..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="rating">Rating</SelectItem>
                  <SelectItem value="contests">Contests Participated</SelectItem>
                  <SelectItem value="problems">Problems Solved</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Users</CardTitle>
              <Trophy className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{users?.length || 0}</div>
              <p className="text-xs text-muted-foreground">Active competitors</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Highest Rating</CardTitle>
              <Medal className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {Math.max(...(users?.map(u => u.rating || 0) || [0]))}
              </div>
              <p className="text-xs text-muted-foreground">Peak performance</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Average Rating</CardTitle>
              <Award className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {users && users.length > 0 
                  ? Math.round(users.reduce((sum, u) => sum + (u.rating || 0), 0) / users.length)
                  : 0
                }
              </div>
              <p className="text-xs text-muted-foreground">Community average</p>
            </CardContent>
          </Card>
        </div>

        {/* Leaderboard */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Trophy className="w-5 h-5 mr-2" />
              Rankings
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="animate-pulse flex items-center space-x-4 p-4 border rounded-lg">
                    <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
                    <div className="flex-1">
                      <div className="h-4 bg-gray-200 rounded w-1/4 mb-2"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/6"></div>
                    </div>
                    <div className="h-4 bg-gray-200 rounded w-16"></div>
                  </div>
                ))}
              </div>
            ) : filteredUsers && filteredUsers.length > 0 ? (
              <div className="space-y-2">
                {filteredUsers.map((user, index) => {
                  const rank = index + 1;
                  return (
                    <div
                      key={user.id}
                      className={`flex items-center justify-between p-4 border rounded-lg transition-colors hover:bg-gray-50 ${getRankBg(rank)}`}
                    >
                      <div className="flex items-center space-x-4">
                        <div className="flex items-center justify-center w-8 h-8">
                          {getRankIcon(rank)}
                        </div>
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
                            <span className="text-white text-sm font-medium">
                              {user.handle?.charAt(0).toUpperCase() || "?"}
                            </span>
                          </div>
                          <div>
                            <div className="font-semibold text-gray-900">
                              {user.handle || "Anonymous"}
                            </div>
                            <div className="text-sm text-gray-500">
                              {user.firstName && user.lastName 
                                ? `${user.firstName} ${user.lastName}`
                                : "Competitive Programmer"
                              }
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-6 text-sm">
                        <div className="text-center">
                          <div className="font-bold text-lg text-primary">
                            {user.rating || 1200}
                          </div>
                          <RatingBadge rating={user.rating || 1200} />
                        </div>
                        
                        <div className="text-center text-gray-600">
                          <div className="font-medium">{user.contestsParticipated || 0}</div>
                          <div className="text-xs">Contests</div>
                        </div>
                        
                        <div className="text-center text-gray-600">
                          <div className="font-medium">{user.problemsSolved || 0}</div>
                          <div className="text-xs">Solved</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                <Trophy className="h-16 w-16 mx-auto mb-4 text-gray-300" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Results Found</h3>
                <p className="text-gray-600">
                  {searchTerm ? `No users found matching "${searchTerm}"` : "No users in the leaderboard yet"}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
