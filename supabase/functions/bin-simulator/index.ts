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

    console.log(`Simulating ${bins?.length || 0} bins`);

    // Update each bin's fill level
    for (const bin of bins || []) {
      let newFillLevel = parseFloat(bin.fill_level);
      let newStatus = bin.status;
      let overflowCount = bin.overflow_count;

      // Increase fill level by random amount (0.5% to 2% per simulation cycle)
      const increase = Math.random() * 1.5 + 0.5;
      newFillLevel = Math.min(100, newFillLevel + increase);

      // Update status based on fill level
      if (newFillLevel >= 95) {
        newStatus = 'full';
        if (newFillLevel >= 100) {
          overflowCount += 1;
        }
      } else if (newFillLevel >= 80) {
        newStatus = 'active'; // high fill but not full yet
      } else {
        newStatus = 'active';
      }

      // Update the bin
      const { error: updateError } = await supabase
        .from('waste_bins')
        .update({
          fill_level: newFillLevel.toFixed(2),
          status: newStatus,
          overflow_count: overflowCount,
          last_updated: new Date().toISOString(),
        })
        .eq('id', bin.id);

      if (updateError) {
        console.error(`Error updating bin ${bin.bin_number}:`, updateError);
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        binsUpdated: bins?.length || 0,
        message: 'Bin simulation completed'
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    );
  } catch (error) {
    console.error('Error in bin simulator:', error);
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
