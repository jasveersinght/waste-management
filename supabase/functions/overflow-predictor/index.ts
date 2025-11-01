import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function predictOverflowTime(
  currentFillLevel: number,
  lastCollection: string | null,
  totalCollections: number
): { hoursUntilFull: number; risk: string; prediction: string } {
  // Calculate average fill rate
  const now = new Date();
  const lastCollectionDate = lastCollection ? new Date(lastCollection) : new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const hoursSinceCollection = (now.getTime() - lastCollectionDate.getTime()) / (1000 * 60 * 60);
  
  // Estimate fill rate per hour
  const fillRate = currentFillLevel / Math.max(hoursSinceCollection, 1);
  
  // Calculate hours until full (100%)
  const remainingCapacity = 100 - currentFillLevel;
  const hoursUntilFull = fillRate > 0 ? remainingCapacity / fillRate : 999;
  
  // Determine risk level
  let risk = 'low';
  let prediction = '';
  
  if (hoursUntilFull < 6) {
    risk = 'critical';
    prediction = 'Overflow imminent - immediate collection required';
  } else if (hoursUntilFull < 12) {
    risk = 'high';
    prediction = 'Collect within next 12 hours';
  } else if (hoursUntilFull < 24) {
    risk = 'medium';
    prediction = 'Collection recommended within 24 hours';
  } else if (hoursUntilFull < 48) {
    risk = 'low';
    prediction = 'Collection can be scheduled in 1-2 days';
  } else {
    risk = 'minimal';
    prediction = 'No immediate action required';
  }

  return {
    hoursUntilFull: Math.round(hoursUntilFull * 10) / 10,
    risk,
    prediction
  };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get all active bins
    const { data: bins, error } = await supabase
      .from('waste_bins')
      .select('*')
      .in('status', ['active', 'full']);

    if (error) throw error;

    // Generate predictions for each bin
    const predictions = (bins || []).map(bin => {
      const prediction = predictOverflowTime(
        parseFloat(bin.fill_level),
        bin.last_collection,
        bin.total_collections
      );

      const now = new Date();
      const lastCollectionDate = bin.last_collection ? new Date(bin.last_collection) : new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const hoursSinceCollection = Math.round((now.getTime() - lastCollectionDate.getTime()) / (1000 * 60 * 60));
      const fillRate = parseFloat(bin.fill_level) / Math.max(hoursSinceCollection, 1);
      
      // Calculate estimated full date
      const estimatedFullDate = new Date(now.getTime() + prediction.hoursUntilFull * 60 * 60 * 1000);

      return {
        binId: bin.id,
        binNumber: bin.bin_number,
        location: bin.location_name,
        currentFillLevel: parseFloat(bin.fill_level),
        fillRate: Math.round(fillRate * 1000) / 1000, // Round to 3 decimals
        hoursSinceCollection,
        estimatedFullDate: estimatedFullDate.toISOString(),
        ...prediction,
        coordinates: {
          lat: parseFloat(bin.latitude),
          lon: parseFloat(bin.longitude)
        }
      };
    });

    // Sort by hours until full (most urgent first)
    predictions.sort((a, b) => a.hoursUntilFull - b.hoursUntilFull);

    // Get critical bins (overflow in next 12 hours)
    const criticalBins = predictions.filter(p => p.risk === 'critical' || p.risk === 'high');

    // Calculate overall stats
    const avgFillLevel = predictions.reduce((sum, p) => sum + p.currentFillLevel, 0) / predictions.length;
    const binsAbove80 = predictions.filter(p => p.currentFillLevel >= 80).length;

    return new Response(
      JSON.stringify({
        success: true,
        predictions,
        summary: {
          totalBins: predictions.length,
          criticalBins: criticalBins.length,
          binsAbove80Percent: binsAbove80,
          averageFillLevel: Math.round(avgFillLevel * 10) / 10,
          nextOverflowIn: predictions[0]?.hoursUntilFull || null
        }
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    );
  } catch (error) {
    console.error('Error predicting overflows:', error);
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
