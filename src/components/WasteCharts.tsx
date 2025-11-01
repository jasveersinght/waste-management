import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from "recharts";
import { TrendingUp } from "lucide-react";

interface Bin {
  bin_number: string;
  fill_level: number;
  total_collections: number;
  status: string;
}

interface WasteChartsProps {
  bins: Bin[];
}

const WasteCharts = ({ bins }: WasteChartsProps) => {
  // Prepare data for fill level distribution
  const fillLevelData = [
    { range: '0-25%', count: bins.filter(b => parseFloat(b.fill_level.toString()) < 25).length, fill: '#10b981' },
    { range: '25-50%', count: bins.filter(b => {
      const level = parseFloat(b.fill_level.toString());
      return level >= 25 && level < 50;
    }).length, fill: '#84cc16' },
    { range: '50-75%', count: bins.filter(b => {
      const level = parseFloat(b.fill_level.toString());
      return level >= 50 && level < 75;
    }).length, fill: '#eab308' },
    { range: '75-100%', count: bins.filter(b => parseFloat(b.fill_level.toString()) >= 75).length, fill: '#ef4444' },
  ];

  // Top 5 bins by fill level
  const topBins = [...bins]
    .sort((a, b) => parseFloat(b.fill_level.toString()) - parseFloat(a.fill_level.toString()))
    .slice(0, 5)
    .map(bin => ({
      name: bin.bin_number,
      fillLevel: parseFloat(bin.fill_level.toString())
    }));

  // Status distribution
  const statusData = [
    { name: 'Active', value: bins.filter(b => b.status === 'active').length, color: '#10b981' },
    { name: 'Full', value: bins.filter(b => b.status === 'full').length, color: '#ef4444' },
    { name: 'Collected', value: bins.filter(b => b.status === 'collected').length, color: '#3b82f6' },
  ].filter(item => item.value > 0);

  // Collections data
  const collectionsData = [...bins]
    .sort((a, b) => b.total_collections - a.total_collections)
    .slice(0, 5)
    .map(bin => ({
      name: bin.bin_number,
      collections: bin.total_collections
    }));

  return (
    <div className="grid md:grid-cols-2 gap-6">
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary" />
            Fill Level Distribution
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={fillLevelData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="range" stroke="#6b7280" />
              <YAxis stroke="#6b7280" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'white', 
                  border: '1px solid #e5e7eb',
                  borderRadius: '0.5rem'
                }}
              />
              <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                {fillLevelData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="shadow-card">
        <CardHeader>
          <CardTitle>Top 5 Fullest Bins</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={topBins} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis type="number" domain={[0, 100]} stroke="#6b7280" />
              <YAxis dataKey="name" type="category" stroke="#6b7280" width={80} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'white', 
                  border: '1px solid #e5e7eb',
                  borderRadius: '0.5rem'
                }}
              />
              <Bar dataKey="fillLevel" fill="#10b981" radius={[0, 8, 8, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="shadow-card">
        <CardHeader>
          <CardTitle>Status Distribution</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={statusData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {statusData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="shadow-card">
        <CardHeader>
          <CardTitle>Total Collections by Bin</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={collectionsData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="name" stroke="#6b7280" />
              <YAxis stroke="#6b7280" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'white', 
                  border: '1px solid #e5e7eb',
                  borderRadius: '0.5rem'
                }}
              />
              <Line 
                type="monotone" 
                dataKey="collections" 
                stroke="#3b82f6" 
                strokeWidth={3}
                dot={{ fill: '#3b82f6', r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
};

export default WasteCharts;
