-- Create waste bins table
CREATE TABLE IF NOT EXISTS public.waste_bins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bin_number TEXT NOT NULL UNIQUE,
  location_name TEXT NOT NULL,
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  fill_level DECIMAL(5, 2) NOT NULL DEFAULT 0 CHECK (fill_level >= 0 AND fill_level <= 100),
  capacity_liters INTEGER NOT NULL DEFAULT 240,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'maintenance', 'full', 'collected')),
  last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_collection TIMESTAMP WITH TIME ZONE,
  overflow_count INTEGER DEFAULT 0,
  total_collections INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for location queries
CREATE INDEX IF NOT EXISTS idx_waste_bins_location ON public.waste_bins(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_waste_bins_status ON public.waste_bins(status);
CREATE INDEX IF NOT EXISTS idx_waste_bins_fill_level ON public.waste_bins(fill_level);

-- Enable Row Level Security
ALTER TABLE public.waste_bins ENABLE ROW LEVEL SECURITY;

-- Create policy to allow public read access (for monitoring dashboard)
CREATE POLICY "Allow public read access to waste bins"
  ON public.waste_bins
  FOR SELECT
  USING (true);

-- Create policy to allow public insert (for adding new bins)
CREATE POLICY "Allow public insert to waste bins"
  ON public.waste_bins
  FOR INSERT
  WITH CHECK (true);

-- Create policy to allow public update (for collection updates)
CREATE POLICY "Allow public update to waste bins"
  ON public.waste_bins
  FOR UPDATE
  USING (true);

-- Create collection history table
CREATE TABLE IF NOT EXISTS public.collection_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bin_id UUID NOT NULL REFERENCES public.waste_bins(id) ON DELETE CASCADE,
  collection_time TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  fill_level_at_collection DECIMAL(5, 2),
  waste_collected_kg DECIMAL(8, 2),
  collection_duration_minutes INTEGER,
  notes TEXT
);

CREATE INDEX IF NOT EXISTS idx_collection_history_bin ON public.collection_history(bin_id);
CREATE INDEX IF NOT EXISTS idx_collection_history_time ON public.collection_history(collection_time);

-- Enable RLS for collection history
ALTER TABLE public.collection_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access to collection history"
  ON public.collection_history
  FOR SELECT
  USING (true);

CREATE POLICY "Allow public insert to collection history"
  ON public.collection_history
  FOR INSERT
  WITH CHECK (true);

-- Enable realtime for waste bins
ALTER PUBLICATION supabase_realtime ADD TABLE public.waste_bins;

-- Insert sample bins in Chennai
INSERT INTO public.waste_bins (bin_number, location_name, latitude, longitude, fill_level, capacity_liters, status) VALUES
  ('BIN-001', 'Marina Beach', 13.0499, 80.2824, 45.5, 240, 'active'),
  ('BIN-002', 'T Nagar Market', 13.0418, 80.2341, 78.2, 240, 'active'),
  ('BIN-003', 'Anna Nagar', 13.0878, 80.2085, 23.1, 240, 'active'),
  ('BIN-004', 'Adyar', 13.0067, 80.2582, 92.5, 240, 'full'),
  ('BIN-005', 'Velachery', 12.9750, 80.2200, 56.8, 240, 'active'),
  ('BIN-006', 'Mylapore', 13.0339, 80.2619, 34.2, 240, 'active'),
  ('BIN-007', 'Guindy', 13.0067, 80.2206, 67.4, 240, 'active'),
  ('BIN-008', 'Tambaram', 12.9229, 80.1275, 89.1, 240, 'active'),
  ('BIN-009', 'Porur', 13.0381, 80.1558, 41.3, 240, 'active'),
  ('BIN-010', 'Perungudi', 12.9611, 80.2417, 95.7, 240, 'full')
ON CONFLICT (bin_number) DO NOTHING;