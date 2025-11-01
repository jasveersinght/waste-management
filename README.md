# Smart Garbage Management System - Chennai

A real-time waste management and monitoring system for Chennai with IoT-enabled smart bins.

## Features

- **Real-time Monitoring**: Live tracking of bin fill levels across Chennai
- **Interactive Map**: Visual representation of all waste bin locations
- **Overflow Predictions**: AI-powered predictions to prevent bin overflows
- **IoT Simulation**: Automated bin fill level simulation for testing
- **Analytics Dashboard**: Comprehensive statistics and waste collection charts
- **Multi-language Support**: Interface available in multiple languages

## Technologies Used

This project is built with modern web technologies:

- **Frontend Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **UI Components**: shadcn-ui
- **Styling**: Tailwind CSS
- **Maps**: Leaflet & React Leaflet
- **Charts**: Recharts
- **Backend**: Supabase (Database & Edge Functions)
- **State Management**: TanStack Query (React Query)

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn package manager

### Installation

```sh
# Clone the repository
git clone <YOUR_GIT_URL>

# Navigate to the project directory
cd smart-bin-ninja

# Install dependencies
npm install

# Start the development server
npm run dev
```

The application will be available at `http://localhost:8080`

### Build for Production

```sh
# Create production build
npm run build

# Preview production build
npm run preview
```

## Project Structure

- `/src/components` - Reusable UI components
- `/src/pages` - Application pages
- `/src/integrations` - Supabase integration
- `/src/hooks` - Custom React hooks
- `/supabase/functions` - Edge functions for IoT simulation and predictions

## License

Smart Garbage Management System © 2025 Chennai
