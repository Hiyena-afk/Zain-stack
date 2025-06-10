import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Code, LogOut } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import RatingBadge from "./rating-badge";
import type { User } from "@shared/schema";

export default function Navbar() {
  const { user } = useAuth() as { user: User | null };
  const [location] = useLocation();

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };

  const isActive = (path: string) => {
    return location === path;
  };

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link href="/">
            <div className="flex items-center cursor-pointer">
              <Code className="h-8 w-8 text-primary mr-2" />
              <span className="text-xl font-bold text-gray-900">CodeArena</span>
            </div>
          </Link>

          {/* Navigation Links */}
          <div className="hidden md:block">
            <div className="ml-10 flex items-baseline space-x-4">
              <Link href="/">
                <button
                  className={`px-3 py-2 text-sm font-medium transition-colors ${
                    isActive("/")
                      ? "text-primary border-b-2 border-primary"
                      : "text-gray-700 hover:text-primary"
                  }`}
                >
                  Contests
                </button>
              </Link>
              <Link href="/leaderboard">
                <button
                  className={`px-3 py-2 text-sm font-medium transition-colors ${
                    isActive("/leaderboard")
                      ? "text-primary border-b-2 border-primary"
                      : "text-gray-700 hover:text-primary"
                  }`}
                >
                  Leaderboard
                </button>
              </Link>
              <Link href="/profile">
                <button
                  className={`px-3 py-2 text-sm font-medium transition-colors ${
                    isActive("/profile")
                      ? "text-primary border-b-2 border-primary"
                      : "text-gray-700 hover:text-primary"
                  }`}
                >
                  Profile
                </button>
              </Link>
            </div>
          </div>

          {/* User Menu */}
          {user && (
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <RatingBadge rating={user.rating || 1200} />
                <span className="text-sm font-medium text-gray-700">
                  {user.handle || user.email?.split('@')[0] || "User"}
                </span>
                <span className="text-sm text-gray-500">{user.rating || 1200}</span>
              </div>
              <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                <span className="text-white text-sm font-medium">
                  {(user.handle || user.email)?.charAt(0).toUpperCase() || "U"}
                </span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="text-gray-600 hover:text-gray-900"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
