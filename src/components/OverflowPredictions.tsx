import { AlertTriangle, Clock, MapPin, TrendingUp, Calendar } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";

interface Prediction {
  binId: string;
  binNumber: string;
  location: string;
  currentFillLevel: number;
  hoursUntilFull: number;
  risk: string;
  prediction: string;
  fillRate?: number;
  hoursSinceCollection?: number;
  estimatedFullDate?: string;
}

interface OverflowPredictionsProps {
  predictions: Prediction[];
}

const OverflowPredictions = ({ predictions }: OverflowPredictionsProps) => {
  // Show all predictions sorted by risk and time until full
  const sortedPredictions = [...predictions].sort((a, b) => {
    const riskOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    const riskDiff = (riskOrder[a.risk as keyof typeof riskOrder] || 4) - (riskOrder[b.risk as keyof typeof riskOrder] || 4);
    if (riskDiff !== 0) return riskDiff;
    return a.hoursUntilFull - b.hoursUntilFull;
  });
  
  const criticalPredictions = sortedPredictions;

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'critical':
        return 'bg-destructive text-destructive-foreground';
      case 'high':
        return 'bg-orange-500 text-white';
      case 'medium':
        return 'bg-warning text-warning-foreground';
      case 'low':
        return 'bg-success text-success-foreground';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  const getRiskIcon = (risk: string) => {
    if (risk === 'critical' || risk === 'high') {
      return <AlertTriangle className="w-4 h-4" />;
    }
    return <Clock className="w-4 h-4" />;
  };

  const formatTimeUntilFull = (hours: number) => {
    const days = Math.floor(hours / 24);
    const remainingHours = Math.round(hours % 24);
    return { days, hours: remainingHours };
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleString('en-US', { 
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-warning" />
          Detailed Overflow Predictions
        </CardTitle>
        <p className="text-sm text-muted-foreground mt-1">
          {criticalPredictions.length > 0 
            ? `Showing all ${criticalPredictions.length} bin${criticalPredictions.length !== 1 ? 's' : ''} with predictions`
            : 'All bins are operating normally'}
        </p>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {criticalPredictions.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Clock className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No immediate overflow risks detected</p>
            </div>
          ) : (
            criticalPredictions.map((pred) => {
              const timeUntil = formatTimeUntilFull(pred.hoursUntilFull);
              return (
                <div 
                  key={pred.binId} 
                  className="p-5 rounded-lg border border-border hover:shadow-card transition-all duration-300 bg-card"
                >
                  {/* Header with location and risk */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h4 className="font-bold text-lg">{pred.location}</h4>
                        <Badge className={getRiskColor(pred.risk)}>
                          <span className="uppercase text-xs">{pred.risk}</span>
                        </Badge>
                      </div>
                      
                      {/* Fill Rate and Time Since Collection */}
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <TrendingUp className="w-3.5 h-3.5" />
                          <span>Fill Rate: {pred.fillRate?.toFixed(2) || '0.00'}%/hour</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          <span>Since Collection: {pred.hoursSinceCollection || 0}h</span>
                        </div>
                      </div>
                    </div>

                    {/* Time Until Full */}
                    <div className="text-right">
                      <div className={`text-3xl font-bold ${
                        pred.risk === 'critical' ? 'text-destructive' :
                        pred.risk === 'high' ? 'text-warning' :
                        'text-success'
                      }`}>
                        {timeUntil.days > 0 && `${timeUntil.days}d `}
                        {timeUntil.hours}h
                      </div>
                      <div className="text-xs text-muted-foreground uppercase tracking-wide">
                        Until Full
                      </div>
                      {pred.estimatedFullDate && (
                        <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                          <Calendar className="w-3 h-3" />
                          <span>{formatDate(pred.estimatedFullDate)}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Current Capacity */}
                  <div className="mb-3">
                    <div className="flex justify-between items-center text-sm mb-2">
                      <span className="text-muted-foreground">Current Capacity</span>
                      <span className="font-bold text-lg">{pred.currentFillLevel.toFixed(0)}%</span>
                    </div>
                    
                    {/* Progress bar with markers */}
                    <div className="relative">
                      <div className="h-3 bg-muted rounded-full overflow-hidden">
                        <div 
                          className={`h-full transition-all duration-500 ${
                            pred.currentFillLevel >= 90 ? 'bg-destructive' :
                            pred.currentFillLevel >= 75 ? 'bg-warning' :
                            'bg-success'
                          }`}
                          style={{ width: `${Math.min(pred.currentFillLevel, 100)}%` }}
                        />
                      </div>
                      {/* Markers */}
                      <div className="flex justify-between text-xs text-muted-foreground mt-1">
                        <span>0%</span>
                        <span className="text-warning">75%</span>
                        <span className="text-destructive">90%</span>
                        <span>100%</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default OverflowPredictions;
