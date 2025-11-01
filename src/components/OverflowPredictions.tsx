import { AlertTriangle, Clock, MapPin } from "lucide-react";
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
}

interface OverflowPredictionsProps {
  predictions: Prediction[];
}

const OverflowPredictions = ({ predictions }: OverflowPredictionsProps) => {
  const criticalPredictions = predictions.filter(p => p.risk === 'critical' || p.risk === 'high').slice(0, 5);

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

  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-destructive" />
          AI Overflow Predictions
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {criticalPredictions.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Clock className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No immediate overflow risks detected</p>
            </div>
          ) : (
            criticalPredictions.map((pred, index) => (
              <div 
                key={pred.binId} 
                className="p-4 rounded-lg border border-border hover:shadow-card transition-all duration-300"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-bold text-lg">{pred.binNumber}</h4>
                      <Badge className={getRiskColor(pred.risk)}>
                        {getRiskIcon(pred.risk)}
                        <span className="ml-1 uppercase text-xs">{pred.risk}</span>
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                      <MapPin className="w-3 h-3" />
                      {pred.location}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-destructive">
                      {pred.hoursUntilFull}h
                    </div>
                    <div className="text-xs text-muted-foreground">until full</div>
                  </div>
                </div>
                
                <div className="mb-3">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-muted-foreground">Current Fill</span>
                    <span className="font-semibold">{pred.currentFillLevel.toFixed(1)}%</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div 
                      className={`h-full transition-all duration-500 ${
                        pred.currentFillLevel >= 90 ? 'bg-destructive' :
                        pred.currentFillLevel >= 70 ? 'bg-warning' :
                        'bg-success'
                      }`}
                      style={{ width: `${pred.currentFillLevel}%` }}
                    />
                  </div>
                </div>

                <p className="text-sm text-muted-foreground italic">
                  {pred.prediction}
                </p>
              </div>
            ))
          )}
        </div>
        
        {predictions.length > 5 && (
          <div className="mt-4 text-center text-sm text-muted-foreground">
            Showing top 5 priority bins. Total predictions: {predictions.length}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default OverflowPredictions;
