import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { binId } = await req.json();

    if (!binId) {
      throw new Error('Bin ID is required');
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get current bin data
    const { data: bin, error: fetchError } = await supabase
      .from('waste_bins')
      .select('*')
      .eq('id', binId)
      .single();

    if (fetchError) throw fetchError;

    // Calculate waste collected (approximate based on fill level and capacity)
    const wasteCollectedKg = (parseFloat(bin.fill_level) / 100) * bin.capacity_liters * 0.2; // rough conversion

    // Add to collection history
    const { error: historyError } = await supabase
      .from('collection_history')
      .insert({
        bin_id: binId,
        fill_level_at_collection: bin.fill_level,
        waste_collected_kg: wasteCollectedKg.toFixed(2),
        collection_duration_minutes: Math.floor(Math.random() * 10) + 5, // 5-15 minutes
      });

    if (historyError) throw historyError;

    // Update bin status
    const { data: updatedBin, error: updateError } = await supabase
      .from('waste_bins')
      .update({
        fill_level: 0,
        status: 'collected',
        last_collection: new Date().toISOString(),
        total_collections: bin.total_collections + 1,
      })
      .eq('id', binId)
      .select()
      .single();

    if (updateError) throw updateError;

    // Reset status to active after a short delay (simulating collection complete)
    setTimeout(async () => {
      await supabase
        .from('waste_bins')
        .update({ status: 'active' })
        .eq('id', binId);
    }, 2000);

    return new Response(
      JSON.stringify({ 
        success: true, 
        bin: updatedBin,
        wasteCollected: wasteCollectedKg.toFixed(2)
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    );
  } catch (error) {
    console.error('Error collecting bin:', error);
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
