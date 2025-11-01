import { Recycle, TrendingUp, MapPin, Shield } from "lucide-react";
import { Button } from "./ui/button";

const Hero = () => {
  const scrollToDashboard = () => {
    document.getElementById('dashboard')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-gradient-to-br from-primary via-accent to-primary-glow">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute w-96 h-96 bg-white/10 rounded-full blur-3xl animate-float top-20 left-10"></div>
        <div className="absolute w-96 h-96 bg-white/10 rounded-full blur-3xl animate-float animation-delay-2000 bottom-20 right-10"></div>
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-sm rounded-full mb-8 animate-pulse-slow">
          <Shield className="w-4 h-4 text-white" />
          <span className="text-sm font-medium text-white">Smart City Initiative</span>
        </div>
        
        <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 leading-tight">
          Smart Waste
          <br />
          <span className="bg-gradient-to-r from-white via-blue-100 to-white bg-clip-text text-transparent">
            Management System
          </span>
        </h1>
        
        <p className="text-xl md:text-2xl text-white/90 mb-12 max-w-3xl mx-auto leading-relaxed">
          Real-time monitoring, AI-powered predictions, and intelligent route optimization
          for a cleaner, greener Chennai
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
          <Button 
            size="lg" 
            onClick={scrollToDashboard}
            className="bg-white text-primary hover:bg-white/90 shadow-elevated hover:shadow-glow transition-all duration-300 text-lg px-8 py-6"
          >
            View Dashboard
            <TrendingUp className="ml-2 w-5 h-5" />
          </Button>
          <Button 
            size="lg" 
            variant="outline"
            onClick={scrollToDashboard}
            className="border-2 border-white text-white hover:bg-white hover:text-primary transition-all duration-300 text-lg px-8 py-6"
          >
            Explore Map
            <MapPin className="ml-2 w-5 h-5" />
          </Button>
        </div>

        {/* Feature cards */}
        <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 hover:bg-white/20 transition-all duration-300 hover:shadow-elevated">
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mb-4 mx-auto">
              <Recycle className="w-6 h-6 text-white" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Real-Time Monitoring</h3>
            <p className="text-white/80">Track fill levels and bin status across the entire city in real-time</p>
          </div>
          
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 hover:bg-white/20 transition-all duration-300 hover:shadow-elevated">
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mb-4 mx-auto">
              <TrendingUp className="w-6 h-6 text-white" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">AI Predictions</h3>
            <p className="text-white/80">Advanced algorithms predict overflow events before they happen</p>
          </div>
          
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 hover:bg-white/20 transition-all duration-300 hover:shadow-elevated">
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mb-4 mx-auto">
              <MapPin className="w-6 h-6 text-white" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Route Optimization</h3>
            <p className="text-white/80">Intelligent routing saves time, fuel, and reduces carbon footprint</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Hero;
