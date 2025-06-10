import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, Clock, Users, Trophy } from "lucide-react";
import { Link } from "wouter";
import type { Contest } from "@shared/schema";

interface ContestCardProps {
  contest: Contest;
}

export default function ContestCard({ contest }: ContestCardProps) {
  const getContestStatus = () => {
    const now = new Date();
    const startTime = new Date(contest.startTime);
    const endTime = new Date(contest.endTime);
    
    if (now < startTime) return "upcoming";
    if (now > endTime) return "finished";
    return "active";
  };

  const getStatusBadge = () => {
    const status = getContestStatus();
    switch (status) {
      case "active":
        return <Badge className="bg-green-100 text-green-800">Live</Badge>;
      case "upcoming":
        return <Badge className="bg-blue-100 text-blue-800">Upcoming</Badge>;
      case "finished":
        return <Badge className="bg-gray-100 text-gray-800">Finished</Badge>;
      default:
        return <Badge variant="secondary">Unknown</Badge>;
    }
  };

  const getDifficultyBadge = () => {
    // Mock difficulty based on duration
    const difficulty = contest.duration > 180 ? "Div. 1" : contest.duration > 120 ? "Div. 2" : "Beginner";
    const color = difficulty === "Div. 1" ? "bg-red-100 text-red-800" : 
                  difficulty === "Div. 2" ? "bg-yellow-100 text-yellow-800" : 
                  "bg-green-100 text-green-800";
    
    return <Badge className={color}>{difficulty}</Badge>;
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + " • " + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getTimeUntilStart = () => {
    const now = new Date();
    const startTime = new Date(contest.startTime);
    const diff = startTime.getTime() - now.getTime();
    
    if (diff <= 0) return null;
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours > 24) {
      const days = Math.floor(hours / 24);
      return `Starts in ${days}d ${hours % 24}h`;
    } else if (hours > 0) {
      return `Starts in ${hours}h ${minutes}m`;
    } else {
      return `Starts in ${minutes}m`;
    }
  };

  const status = getContestStatus();
  const timeUntilStart = getTimeUntilStart();

  return (
    <div className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start mb-2">
        <h3 className="font-semibold text-gray-900">{contest.title}</h3>
        <div className="flex space-x-2">
          {getStatusBadge()}
          {getDifficultyBadge()}
        </div>
      </div>
      
      {contest.description && (
        <p className="text-sm text-gray-600 mb-3">{contest.description}</p>
      )}
      
      <div className="flex items-center text-sm text-gray-600 space-x-4 mb-3">
        <span className="flex items-center">
          <Calendar className="w-4 h-4 mr-1" />
          {formatDateTime(contest.startTime)}
        </span>
        <span className="flex items-center">
          <Clock className="w-4 h-4 mr-1" />
          {contest.duration} min
        </span>
        <span className="flex items-center">
          <Users className="w-4 h-4 mr-1" />
          0 registered
        </span>
      </div>
      
      <div className="flex justify-between items-center">
        <div className="flex space-x-2">
          <Badge variant="outline" className="bg-gray-50">
            <Trophy className="w-3 h-3 mr-1" />
            0 Problems
          </Badge>
          {timeUntilStart && (
            <Badge variant="outline" className="bg-blue-50 text-blue-700">
              <Clock className="w-3 h-3 mr-1" />
              {timeUntilStart}
            </Badge>
          )}
        </div>
        
        <div className="flex space-x-2">
          <Link href={`/contest/${contest.id}`}>
            <Button variant="outline" size="sm">
              {status === "active" ? "Join" : status === "upcoming" ? "View" : "Results"}
            </Button>
          </Link>
          {status === "upcoming" && (
            <Button size="sm" className="bg-primary hover:bg-primary/90">
              Register
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
