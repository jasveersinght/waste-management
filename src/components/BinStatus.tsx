import { MapPin, Trash2, Check } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { ScrollArea } from "./ui/scroll-area";

interface Bin {
  id: string;
  bin_number: string;
  location_name: string;
  latitude: number;
  longitude: number;
  fill_level: number;
  status: string;
  last_updated: string;
  last_collection: string | null;
}

interface BinStatusProps {
  bins: Bin[];
  selectedBinId?: string | null;
  onCollectBin: (binId: string) => void;
  onDeleteBin?: (binId: string) => void;
}

const BinStatus = ({ bins, selectedBinId, onCollectBin, onDeleteBin }: BinStatusProps) => {
  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'full':
        return 'bg-destructive text-destructive-foreground';
      case 'maintenance':
        return 'bg-warning text-warning-foreground';
      default:
        return 'bg-warning text-warning-foreground';
    }
  };

  const getFillLevelColor = (fillLevel: number) => {
    if (fillLevel >= 90) return 'bg-destructive';
    if (fillLevel >= 75) return 'bg-orange-500';
    if (fillLevel >= 50) return 'bg-warning';
    return 'bg-success';
  };

  const formatDateTime = (dateString: string | null) => {
    if (!dateString) return 'Never';
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Show bins with fill level > 0 or selected bins, sorted by fill level
  const visibleBins = bins
    .filter(bin => parseFloat(bin.fill_level.toString()) > 0 || bin.id === selectedBinId)
    .sort((a, b) => parseFloat(b.fill_level.toString()) - parseFloat(a.fill_level.toString()))
    .slice(0, 5); // Show top 5 bins

  return (
    <Card className="shadow-card h-full">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2">
          <Trash2 className="w-5 h-5 text-primary" />
          Bin Status
        </CardTitle>
        <p className="text-sm text-muted-foreground mt-1">
          Monitor and manage all bins in real-time
        </p>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="h-[520px] px-6 pb-6">
          <div className="space-y-4">
            {visibleBins.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <MapPin className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No active bins to display</p>
              </div>
            ) : (
              visibleBins.map((bin) => {
                const fillLevel = parseFloat(bin.fill_level.toString());
                const isSelected = bin.id === selectedBinId;
                
                return (
                  <div
                    key={bin.id}
                    className={`p-4 rounded-lg border-2 transition-all duration-300 ${
                      isSelected 
                        ? 'border-primary bg-primary/5 shadow-card animate-scale-in' 
                        : 'border-border bg-card hover:border-primary/50 hover:shadow-card'
                    }`}
                  >
                    {/* Header */}
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <MapPin className="w-4 h-4 text-primary" />
                          <h4 className="font-bold text-lg">{bin.location_name}</h4>
                        </div>
                        <Badge className={`${getStatusColor(bin.status)} text-xs`}>
                          {bin.status}
                        </Badge>
                      </div>
                      {onDeleteBin && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => onDeleteBin(bin.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>

                    {/* Fill Level */}
                    <div className="mb-3">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm text-muted-foreground">Fill Level</span>
                        <span className="text-2xl font-bold">{fillLevel.toFixed(0)}%</span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-500 ${getFillLevelColor(fillLevel)}`}
                          style={{ width: `${Math.min(fillLevel, 100)}%` }}
                        />
                      </div>
                    </div>

                    {/* Timestamps */}
                    <div className="space-y-1 mb-3 text-sm text-muted-foreground">
                      <div>
                        <span className="font-medium">Updated: </span>
                        {formatDateTime(bin.last_updated)}
                      </div>
                      <div>
                        <span className="font-medium">Last collected: </span>
                        {formatDateTime(bin.last_collection)}
                      </div>
                    </div>

                    {/* Action Button */}
                    {fillLevel > 0 && (
                      <Button
                        onClick={() => onCollectBin(bin.id)}
                        className="w-full gradient-success text-white hover:shadow-card"
                      >
                        <Check className="w-4 h-4 mr-2" />
                        Mark Collected
                      </Button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
};

export default BinStatus;
