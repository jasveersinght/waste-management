import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Button } from "./ui/button";
import { MapPin, Navigation } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface Bin {
  id: string;
  bin_number: string;
  location_name: string;
  latitude: number;
  longitude: number;
  fill_level: number;
  status: string;
}

interface WasteMapProps {
  bins: Bin[];
  onBinClick?: (binId: string) => void;
  selectedBinId?: string | null;
  routeCoordinates?: Array<[number, number]>;
}

const WasteMap = ({ bins, onBinClick, selectedBinId, routeCoordinates }: WasteMapProps) => {
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<{ [key: string]: L.Marker }>({});
  const routeLayerRef = useRef<L.Polyline | null>(null);
  const [showRoute, setShowRoute] = useState(false);

  useEffect(() => {
    // Initialize map if not already initialized
    if (!mapRef.current) {
      const map = L.map('map').setView([13.0827, 80.2707], 11);
      
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);

      mapRef.current = map;
    }

    return () => {
      // Cleanup on unmount
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!mapRef.current) return;

    // Clear existing markers
    Object.values(markersRef.current).forEach(marker => marker.remove());
    markersRef.current = {};

    // Add markers for each bin
    bins.forEach(bin => {
      const fillLevel = parseFloat(bin.fill_level.toString());
      let color = '#10b981'; // green
      
      if (fillLevel >= 90) {
        color = '#ef4444'; // red
      } else if (fillLevel >= 70) {
        color = '#f59e0b'; // orange
      } else if (fillLevel >= 50) {
        color = '#eab308'; // yellow
      }

      const icon = L.divIcon({
        className: 'custom-marker',
        html: `
          <div style="
            position: relative;
            width: 40px;
            height: 40px;
          ">
            <div style="
              width: 40px;
              height: 40px;
              background: ${color};
              border-radius: 50%;
              border: 3px solid white;
              box-shadow: 0 4px 6px rgba(0,0,0,0.3);
              display: flex;
              align-items: center;
              justify-content: center;
              font-weight: bold;
              color: white;
              font-size: 12px;
              ${selectedBinId === bin.id ? 'transform: scale(1.3); animation: pulse 2s infinite;' : ''}
            ">
              ${Math.round(fillLevel)}%
            </div>
          </div>
        `,
        iconSize: [40, 40],
        iconAnchor: [20, 20],
      });

      const marker = L.marker([bin.latitude, bin.longitude], { icon })
        .addTo(mapRef.current!)
        .bindPopup(`
          <div class="p-2">
            <h3 class="font-bold text-lg">${bin.bin_number}</h3>
            <p class="text-sm text-gray-600">${bin.location_name}</p>
            <p class="text-sm mt-1">Fill Level: <strong>${fillLevel.toFixed(1)}%</strong></p>
            <p class="text-sm">Status: <strong>${bin.status}</strong></p>
          </div>
        `);

      marker.on('click', () => {
        if (onBinClick) {
          onBinClick(bin.id);
        }
      });

      markersRef.current[bin.id] = marker;
    });

    // If a bin is selected, pan to it
    if (selectedBinId && markersRef.current[selectedBinId]) {
      const marker = markersRef.current[selectedBinId];
      const latLng = marker.getLatLng();
      mapRef.current.flyTo(latLng, 14, { duration: 1 });
      marker.openPopup();
    }
  }, [bins, selectedBinId, onBinClick]);

  useEffect(() => {
    if (!mapRef.current || !routeCoordinates || routeCoordinates.length === 0) {
      if (routeLayerRef.current) {
        routeLayerRef.current.remove();
        routeLayerRef.current = null;
      }
      return;
    }

    // Remove existing route
    if (routeLayerRef.current) {
      routeLayerRef.current.remove();
    }

    // Draw new route
    if (showRoute) {
      routeLayerRef.current = L.polyline(routeCoordinates, {
        color: '#3b82f6',
        weight: 4,
        opacity: 0.7,
        dashArray: '10, 10',
      }).addTo(mapRef.current);

      // Fit map to show entire route
      mapRef.current.fitBounds(routeLayerRef.current.getBounds(), { padding: [50, 50] });
    }
  }, [routeCoordinates, showRoute]);

  const handleGetRoute = async () => {
    if (!selectedBinId) {
      toast.error("Please select a bin first");
      return;
    }

    try {
      const { data, error } = await supabase.functions.invoke('route-optimizer', {
        body: { 
          targetBinId: selectedBinId,
          startLat: 13.0827,
          startLon: 80.2707
        }
      });

      if (error) throw error;

      if (data.route && data.route.length > 0) {
        const coords: Array<[number, number]> = [
          [13.0827, 80.2707], // Start point
          ...data.route.map((bin: any) => [parseFloat(bin.latitude), parseFloat(bin.longitude)])
        ];
        
        setShowRoute(true);
        
        // Update route coordinates - this will trigger the useEffect above
        if (routeLayerRef.current) {
          routeLayerRef.current.remove();
        }
        
        routeLayerRef.current = L.polyline(coords, {
          color: '#3b82f6',
          weight: 4,
          opacity: 0.7,
          dashArray: '10, 10',
        }).addTo(mapRef.current!);

        mapRef.current?.fitBounds(routeLayerRef.current.getBounds(), { padding: [50, 50] });

        toast.success(`Route calculated: ${data.totalDistance} km, ~${data.estimatedTime} minutes`);
      }
    } catch (error) {
      console.error('Error getting route:', error);
      toast.error("Failed to calculate route");
    }
  };

  return (
    <div className="relative">
      <div id="map" className="h-[600px] rounded-xl shadow-elevated border-2 border-border" />
      
      {selectedBinId && (
        <div className="absolute top-4 right-4 z-[1000] flex gap-2">
          <Button 
            onClick={handleGetRoute}
            className="gradient-hero text-white shadow-elevated hover:shadow-glow"
          >
            <Navigation className="w-4 h-4 mr-2" />
            Get Route to Bin
          </Button>
          
          {showRoute && (
            <Button 
              onClick={() => {
                setShowRoute(false);
                if (routeLayerRef.current) {
                  routeLayerRef.current.remove();
                  routeLayerRef.current = null;
                }
              }}
              variant="outline"
            >
              Clear Route
            </Button>
          )}
        </div>
      )}
      
      <div className="absolute bottom-4 left-4 z-[1000] bg-white/90 backdrop-blur-sm rounded-lg p-3 shadow-elevated">
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-success"></div>
            <span>0-50%</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-warning"></div>
            <span>50-70%</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-orange-500"></div>
            <span>70-90%</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-destructive"></div>
            <span>90-100%</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WasteMap;
