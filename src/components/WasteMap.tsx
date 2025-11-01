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
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<{ [key: string]: L.Marker }>({});
  const routeLayerRef = useRef<L.Polyline | null>(null);
  const [showRoute, setShowRoute] = useState(false);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const initializingRef = useRef(false);

  useEffect(() => {
    // Prevent double initialization in React strict mode
    if (initializingRef.current) return;
    
    // Initialize map if not already initialized
    if (!mapRef.current && mapContainerRef.current) {
      initializingRef.current = true;
      
      try {
        const map = L.map(mapContainerRef.current).setView([13.0827, 80.2707], 11);
        
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '© OpenStreetMap contributors',
          maxZoom: 19,
        }).addTo(map);

        mapRef.current = map;
        setMapLoaded(true);
        
        // Get user's current location
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            (position) => {
              const userPos: [number, number] = [position.coords.latitude, position.coords.longitude];
              setUserLocation(userPos);
              
              // Center map on user location
              map.setView(userPos, 13);
              
              // Add user location marker
              const userIcon = L.divIcon({
                className: 'user-location-marker',
                html: `
                  <div style="
                    width: 20px;
                    height: 20px;
                    background: #3b82f6;
                    border: 3px solid white;
                    border-radius: 50%;
                    box-shadow: 0 0 10px rgba(59, 130, 246, 0.5);
                  "></div>
                `,
                iconSize: [20, 20],
                iconAnchor: [10, 10],
              });
              
              userMarkerRef.current = L.marker(userPos, { icon: userIcon })
                .addTo(map)
                .bindPopup('<strong>Your Location</strong>');
              
              toast.success("Location detected!");
            },
            (error) => {
              console.error('Geolocation error:', error);
              toast.error("Could not detect location. Using Chennai center.");
            }
          );
        }
        
        // Force map to refresh its size after a brief delay
        setTimeout(() => {
          if (mapRef.current) {
            mapRef.current.invalidateSize();
          }
        }, 250);
      } catch (error) {
        console.error('Error initializing map:', error);
        initializingRef.current = false;
        setMapLoaded(false);
      }
    }

    return () => {
      // Cleanup on unmount
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        initializingRef.current = false;
      }
      if (userMarkerRef.current) {
        userMarkerRef.current.remove();
        userMarkerRef.current = null;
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

    if (!userLocation) {
      toast.error("Location not detected. Please enable location services.");
      return;
    }

    const selectedBin = bins.find(b => b.id === selectedBinId);
    if (!selectedBin) {
      toast.error("Bin not found");
      return;
    }

    try {
      toast.info("Calculating road route...");
      
      // Use OSRM (Open Source Routing Machine) for real road routing
      const response = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${userLocation[1]},${userLocation[0]};${selectedBin.longitude},${selectedBin.latitude}?overview=full&geometries=geojson`
      );

      if (!response.ok) throw new Error('Routing service error');

      const data = await response.json();

      if (data.routes && data.routes.length > 0) {
        const route = data.routes[0];
        const coordinates = route.geometry.coordinates;
        
        // Convert from [lon, lat] to [lat, lon] for Leaflet
        const routeCoords: Array<[number, number]> = coordinates.map((coord: number[]) => [coord[1], coord[0]]);
        
        // Remove existing route
        if (routeLayerRef.current) {
          routeLayerRef.current.remove();
        }
        
        // Draw the road route
        routeLayerRef.current = L.polyline(routeCoords, {
          color: '#3b82f6',
          weight: 5,
          opacity: 0.8,
        }).addTo(mapRef.current!);

        setShowRoute(true);
        
        // Fit map to show entire route
        mapRef.current?.fitBounds(routeLayerRef.current.getBounds(), { padding: [50, 50] });

        const distanceKm = (route.distance / 1000).toFixed(2);
        const durationMin = Math.round(route.duration / 60);
        
        toast.success(`Route: ${distanceKm} km, ~${durationMin} minutes via road`);
      }
    } catch (error) {
      console.error('Error getting route:', error);
      toast.error("Failed to calculate route. Using straight line.");
      
      // Fallback to straight line
      if (routeLayerRef.current) {
        routeLayerRef.current.remove();
      }
      
      routeLayerRef.current = L.polyline([userLocation, [selectedBin.latitude, selectedBin.longitude]], {
        color: '#ef4444',
        weight: 3,
        opacity: 0.6,
        dashArray: '10, 10',
      }).addTo(mapRef.current!);
      
      setShowRoute(true);
    }
  };

  return (
    <div className="relative">
      <div ref={mapContainerRef} className="h-[500px] w-full rounded-lg overflow-hidden bg-gray-100" style={{ minHeight: '500px' }} />
      
      {!mapLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 rounded-lg">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading map...</p>
          </div>
        </div>
      )}
      
      <div className="absolute top-4 right-4 z-[1000] flex gap-2">
        {!userLocation && (
          <Button 
            onClick={() => {
              if (navigator.geolocation && mapRef.current) {
                navigator.geolocation.getCurrentPosition(
                  (position) => {
                    const userPos: [number, number] = [position.coords.latitude, position.coords.longitude];
                    setUserLocation(userPos);
                    mapRef.current?.setView(userPos, 13);
                    
                    if (userMarkerRef.current) {
                      userMarkerRef.current.remove();
                    }
                    
                    const userIcon = L.divIcon({
                      className: 'user-location-marker',
                      html: `
                        <div style="
                          width: 20px;
                          height: 20px;
                          background: #3b82f6;
                          border: 3px solid white;
                          border-radius: 50%;
                          box-shadow: 0 0 10px rgba(59, 130, 246, 0.5);
                        "></div>
                      `,
                      iconSize: [20, 20],
                      iconAnchor: [10, 10],
                    });
                    
                    userMarkerRef.current = L.marker(userPos, { icon: userIcon })
                      .addTo(mapRef.current!)
                      .bindPopup('<strong>Your Location</strong>');
                    
                    toast.success("Location detected!");
                  },
                  () => toast.error("Could not detect location")
                );
              }
            }}
            variant="outline"
            className="bg-white"
          >
            <MapPin className="w-4 h-4 mr-2" />
            My Location
          </Button>
        )}
        
        {selectedBinId && userLocation && (
          <Button 
            onClick={handleGetRoute}
            className="gradient-hero text-white shadow-elevated hover:shadow-glow"
          >
            <Navigation className="w-4 h-4 mr-2" />
            Get Route to Bin
          </Button>
        )}
          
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
            className="bg-white"
          >
            Clear Route
          </Button>
        )}
      </div>
      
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
