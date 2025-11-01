import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import Hero from "@/components/Hero";
import StatsCards from "@/components/StatsCards";
import WasteMap from "@/components/WasteMap";
import BinStatus from "@/components/BinStatus";
import OverflowPredictions from "@/components/OverflowPredictions";
import WasteCharts from "@/components/WasteCharts";
import { Button } from "@/components/ui/button";
import { RefreshCw, Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MapPin } from "lucide-react";

interface Bin {
  id: string;
  bin_number: string;
  location_name: string;
  latitude: number;
  longitude: number;
  fill_level: number;
  status: string;
  total_collections: number;
  overflow_count: number;
  last_updated: string;
  last_collection: string | null;
}

interface Prediction {
  binId: string;
  binNumber: string;
  location: string;
  currentFillLevel: number;
  hoursUntilFull: number;
  risk: string;
  prediction: string;
}

const Index = () => {
  const [bins, setBins] = useState<Bin[]>([]);
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBinId, setSelectedBinId] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newBin, setNewBin] = useState({
    binNumber: '',
    locationName: '',
    latitude: '',
    longitude: ''
  });

  const fetchBins = async (showLoading = false) => {
    try {
      if (showLoading) setLoading(true);
      
      const { data, error } = await supabase
        .from('waste_bins')
        .select('*')
        .order('bin_number');

      if (error) throw error;
      
      console.log('Bins fetched:', data?.length);
      setBins(data || []);
    } catch (error) {
      console.error('Error fetching bins:', error);
      toast.error("Failed to fetch bins");
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  const fetchPredictions = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('overflow-predictor');
      
      if (error) throw error;
      if (data.predictions) {
        setPredictions(data.predictions);
      }
    } catch (error) {
      console.error('Error fetching predictions:', error);
    }
  };

  const simulateBins = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('bin-simulator');
      
      if (error) throw error;
      toast.success("Bin simulation completed");
      fetchBins();
      fetchPredictions();
    } catch (error) {
      console.error('Error simulating bins:', error);
      toast.error("Failed to simulate bins");
    }
  };

  const collectBin = async (binId: string) => {
    try {
      console.log('Collecting bin:', binId);
      toast.loading("Collecting bin...", { id: 'collect-bin' });
      
      const { data, error } = await supabase.functions.invoke('collect-bin', {
        body: { binId }
      });
      
      if (error) {
        console.error('Collection error:', error);
        throw error;
      }
      
      console.log('Collection response:', data);
      
      // Force immediate refresh of bins and predictions
      await fetchBins();
      await fetchPredictions();
      
      console.log('Data refreshed after collection');
      
      toast.success(`✅ Bin collected! Waste: ${data.wasteCollected} kg`, { id: 'collect-bin' });
      
      // Clear selection after collection
      setTimeout(() => setSelectedBinId(null), 1500);
    } catch (error) {
      console.error('Error collecting bin:', error);
      toast.error("Failed to collect bin", { id: 'collect-bin' });
    }
  };

  const addBin = async () => {
    if (!newBin.binNumber || !newBin.locationName || !newBin.latitude || !newBin.longitude) {
      toast.error("All fields are required");
      return;
    }

    try {
      const { error } = await supabase
        .from('waste_bins')
        .insert({
          bin_number: newBin.binNumber,
          location_name: newBin.locationName,
          latitude: parseFloat(newBin.latitude),
          longitude: parseFloat(newBin.longitude),
          fill_level: 0,
          capacity_liters: 240,
          status: 'active'
        });

      if (error) throw error;
      
      toast.success("New bin added successfully");
      setDialogOpen(false);
      setNewBin({ binNumber: '', locationName: '', latitude: '', longitude: '' });
      fetchBins();
    } catch (error) {
      console.error('Error adding bin:', error);
      toast.error("Failed to add bin");
    }
  };

  useEffect(() => {
    fetchBins(true); // Show loading on initial load
    fetchPredictions();

    // Subscribe to real-time updates
    const channel = supabase
      .channel('waste_bins_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'waste_bins'
        },
        (payload) => {
          console.log('Real-time update:', payload);
          fetchBins();
          fetchPredictions();
        }
      )
      .subscribe();

    // Auto-simulate every 30 seconds
    const interval = setInterval(() => {
      simulateBins();
    }, 30000);

    return () => {
      channel.unsubscribe();
      clearInterval(interval);
    };
  }, []);

  const totalBins = bins.length;
  const activeBins = bins.filter(b => b.status === 'active').length;
  const fullBins = bins.filter(b => b.status === 'full').length;
  const totalCollections = bins.reduce((sum, bin) => sum + bin.total_collections, 0);
  const avgFillLevel = bins.reduce((sum, bin) => sum + parseFloat(bin.fill_level.toString()), 0) / bins.length || 0;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Hero />
      
      <div id="dashboard" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-4xl font-bold mb-2">Dashboard</h2>
            <p className="text-muted-foreground">Real-time monitoring and analytics for Chennai</p>
          </div>
          <div className="flex gap-3">
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button className="gradient-success text-white shadow-card hover:shadow-elevated">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Bin
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Waste Bin</DialogTitle>
                  <DialogDescription>
                    Enter the details for the new waste bin location
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="binNumber">Bin Number</Label>
                    <Input
                      id="binNumber"
                      placeholder="BIN-011"
                      value={newBin.binNumber}
                      onChange={(e) => setNewBin({...newBin, binNumber: e.target.value})}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="locationName">Location Name</Label>
                    <Input
                      id="locationName"
                      placeholder="Nungambakkam"
                      value={newBin.locationName}
                      onChange={(e) => setNewBin({...newBin, locationName: e.target.value})}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label htmlFor="latitude">Latitude</Label>
                      <Input
                        id="latitude"
                        placeholder="13.0569"
                        value={newBin.latitude}
                        onChange={(e) => setNewBin({...newBin, latitude: e.target.value})}
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="longitude">Longitude</Label>
                      <Input
                        id="longitude"
                        placeholder="80.2425"
                        value={newBin.longitude}
                        onChange={(e) => setNewBin({...newBin, longitude: e.target.value})}
                      />
                    </div>
                  </div>
                </div>
                <Button onClick={addBin} className="w-full gradient-success text-white">
                  Add Bin
                </Button>
              </DialogContent>
            </Dialog>
            
            <Button onClick={simulateBins} variant="outline" className="shadow-card">
              <RefreshCw className="w-4 h-4 mr-2" />
              Simulate
            </Button>
          </div>
        </div>

        <StatsCards
          totalBins={totalBins}
          activeBins={activeBins}
          fullBins={fullBins}
          totalCollections={totalCollections}
          avgFillLevel={avgFillLevel}
        />

        <div className="grid lg:grid-cols-2 gap-6 mb-8">
          <div>
            <Card className="shadow-card">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-primary" />
                  Bin Locations
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  Interactive map showing all waste bins across Chennai
                </p>
              </CardHeader>
              <CardContent className="p-4">
                <WasteMap 
                  bins={bins} 
                  onBinClick={(binId) => setSelectedBinId(binId)}
                  selectedBinId={selectedBinId}
                />
              </CardContent>
            </Card>
          </div>
          <div>
            <BinStatus 
              bins={bins}
              selectedBinId={selectedBinId}
              onCollectBin={collectBin}
            />
          </div>
        </div>

        <div className="mb-8">
          <OverflowPredictions predictions={predictions} />
        </div>

        <WasteCharts bins={bins} />
      </div>

      <footer className="bg-muted/30 border-t mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <p className="text-center text-muted-foreground">
            Smart Garbage Management System © 2025 Chennai
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
