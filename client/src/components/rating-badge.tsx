import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface RatingBadgeProps {
  rating: number;
  className?: string;
}

export default function RatingBadge({ rating, className }: RatingBadgeProps) {
  const getRatingInfo = (rating: number) => {
    if (rating >= 3000) return { title: "Legendary", color: "bg-red-600 text-white" };
    if (rating >= 2400) return { title: "International Grandmaster", color: "bg-red-500 text-white" };
    if (rating >= 2300) return { title: "Grandmaster", color: "bg-red-400 text-white" };
    if (rating >= 2100) return { title: "International Master", color: "bg-orange-500 text-white" };
    if (rating >= 1900) return { title: "Master", color: "bg-orange-400 text-white" };
    if (rating >= 1600) return { title: "Candidate Master", color: "bg-violet-500 text-white" };
    if (rating >= 1400) return { title: "Expert", color: "bg-blue-500 text-white" };
    if (rating >= 1200) return { title: "Specialist", color: "bg-cyan-500 text-white" };
    if (rating >= 1000) return { title: "Pupil", color: "bg-green-500 text-white" };
    return { title: "Newbie", color: "bg-gray-500 text-white" };
  };

  const { title, color } = getRatingInfo(rating);

  return (
    <Badge 
      className={cn(color, "text-xs font-medium", className)}
      title={`${title} (${rating})`}
    >
      {title}
    </Badge>
  );
}
