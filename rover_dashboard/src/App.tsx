import { BrowserRouter as Router, Routes, Route} from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css'; // Import Bootstrap CSS
import 'bootstrap-icons/font/bootstrap-icons.css'; // Import Bootstrap Icons
import AutonomousDashboard from './components/AutonomousDashboard/AutonomousDashboard';
import ArmsDashboard from './components/ArmsDashboard/ArmsDashboard';
import ScienceDashboard from './components/ScienceDashboard/ScienceDashboard';
import CameraFeed from './components/CameraFeed/CameraFeed';

const App = () => {
  return (
    <Router>
      
      
      <div className="container-fluid p-0">
        <Routes>
          <Route path="/autonomous" element={<AutonomousDashboard />} />
          <Route path="/arms" element={<ArmsDashboard />} />
          <Route path="/science" element={<ScienceDashboard />} />
          <Route path="/camera" element={<CameraFeed />} />
          <Route path="/" element={<AutonomousDashboard />} /> {/* Default route */}
          <Route path="*" element={<div className="p-4">404 - Page Not Found</div>} /> {/* Catch-all route */}
        </Routes>
      </div>
    </Router>
  );
};

export default App;