import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Calculate distance between two points using Haversine formula
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Radius of Earth in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Nearest neighbor algorithm for route optimization
function optimizeRoute(bins: any[], startLat: number, startLon: number) {
  const route = [];
  const unvisited = [...bins];
  let currentLat = startLat;
  let currentLon = startLon;
  let totalDistance = 0;

  while (unvisited.length > 0) {
    let nearestIndex = 0;
    let minDistance = Infinity;

    // Find nearest unvisited bin
    unvisited.forEach((bin, index) => {
      const distance = calculateDistance(
        currentLat,
        currentLon,
        parseFloat(bin.latitude),
        parseFloat(bin.longitude)
      );
      if (distance < minDistance) {
        minDistance = distance;
        nearestIndex = index;
      }
    });

    const nearestBin = unvisited[nearestIndex];
    route.push({
      ...nearestBin,
      distanceFromPrevious: minDistance,
      order: route.length + 1
    });

    totalDistance += minDistance;
    currentLat = parseFloat(nearestBin.latitude);
    currentLon = parseFloat(nearestBin.longitude);
    unvisited.splice(nearestIndex, 1);
  }

  return { route, totalDistance: totalDistance.toFixed(2) };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { targetBinId, startLat, startLon } = await req.json();

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Start location (default to Chennai city center if not provided)
    const startLatitude = startLat || 13.0827;
    const startLongitude = startLon || 80.2707;

    if (targetBinId) {
      // Single bin route - just calculate direct distance
      const { data: targetBin, error } = await supabase
        .from('waste_bins')
        .select('*')
        .eq('id', targetBinId)
        .single();

      if (error) throw error;

      const distance = calculateDistance(
        startLatitude,
        startLongitude,
        parseFloat(targetBin.latitude),
        parseFloat(targetBin.longitude)
      );

      return new Response(
        JSON.stringify({
          success: true,
          route: [{
            ...targetBin,
            distanceFromPrevious: distance,
            order: 1
          }],
          totalDistance: distance.toFixed(2),
          estimatedTime: Math.ceil(distance * 3) // 3 minutes per km estimate
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    // Get all bins that need collection (high fill level or full)
    const { data: bins, error } = await supabase
      .from('waste_bins')
      .select('*')
      .gte('fill_level', 70)
      .order('fill_level', { ascending: false });

    if (error) throw error;

    // Optimize the route
    const { route, totalDistance } = optimizeRoute(bins || [], startLatitude, startLongitude);

    // Estimate time (average 3 minutes per km + 10 minutes per bin)
    const estimatedTime = Math.ceil(parseFloat(totalDistance) * 3 + route.length * 10);

    return new Response(
      JSON.stringify({
        success: true,
        route,
        totalDistance,
        estimatedTime,
        binsToCollect: route.length
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    );
  } catch (error) {
    console.error('Error optimizing route:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500 
      }
    );
  }
});
