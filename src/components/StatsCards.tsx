import { Trash2, AlertTriangle, CheckCircle, TrendingUp } from "lucide-react";
import { Card, CardContent } from "./ui/card";

interface StatsCardsProps {
  totalBins: number;
  activeBins: number;
  fullBins: number;
  totalCollections: number;
  avgFillLevel: number;
}

const StatsCards = ({ totalBins, activeBins, fullBins, totalCollections, avgFillLevel }: StatsCardsProps) => {
  const stats = [
    {
      title: "Total Bins",
      value: totalBins,
      icon: Trash2,
      gradient: "gradient-success",
      textColor: "text-success"
    },
    {
      title: "Active Bins",
      value: activeBins,
      icon: CheckCircle,
      gradient: "gradient-success",
      textColor: "text-success"
    },
    {
      title: "Full Bins",
      value: fullBins,
      icon: AlertTriangle,
      gradient: "gradient-danger",
      textColor: "text-destructive"
    },
    {
      title: "Total Collections",
      value: totalCollections,
      icon: TrendingUp,
      gradient: "gradient-hero",
      textColor: "text-accent"
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {stats.map((stat, index) => (
        <Card key={index} className="shadow-card hover:shadow-elevated transition-all duration-300 overflow-hidden group">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className={`p-3 rounded-xl ${stat.gradient} shadow-glow group-hover:scale-110 transition-transform duration-300`}>
                <stat.icon className="w-6 h-6 text-white" />
              </div>
              <span className={`text-3xl font-bold ${stat.textColor}`}>
                {stat.value}
              </span>
            </div>
            <p className="text-sm text-muted-foreground font-medium">{stat.title}</p>
          </CardContent>
        </Card>
      ))}
      
      {/* Average fill level card */}
      <Card className="shadow-card hover:shadow-elevated transition-all duration-300 overflow-hidden group lg:col-span-4">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-2">Average Fill Level</p>
              <p className="text-3xl font-bold text-primary">{avgFillLevel.toFixed(1)}%</p>
            </div>
            <div className="w-32 h-32 rounded-full bg-gradient-to-r from-success to-warning flex items-center justify-center shadow-glow">
              <div className="w-28 h-28 rounded-full bg-background flex items-center justify-center">
                <span className="text-4xl font-bold text-primary">{avgFillLevel.toFixed(0)}%</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default StatsCards;
