import { useState, useEffect, useRef } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import * as L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Define colors interface for type safety
interface Colors {
  background: string;
  cardBg: string;
  accent: string;
  secondary: string;
  success: string;
  warning: string;
  danger: string;
  text: string;
  textSecondary: string;
}

const colors: Colors = {
  background: '#0F172A',
  cardBg: '#1E293B',
  accent: '#3B82F6',
  secondary: '#64748B',
  success: '#22C55E',
  warning: '#F59E0B',
  danger: '#EF4444',
  text: '#F1F5F9',
  textSecondary: '#CBD5E1',
};

// Global styles with adjusted font sizes
const globalStyles = `
  body {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    background-color: ${colors.background};
  }
  .card {
    border-radius: 6px;
    transition: transform 0.2s ease;
  }
  .card:hover {
    transform: translateY(-2px);
  }
  .form-range::-webkit-slider-thumb {
    background: ${colors.accent};
  }
  .form-range::-moz-range-thumb {
    background: ${colors.accent};
  }
  .btn {
    border-radius: 5px;
    transition: all 0.2s ease;
  }
  .btn:hover {
    transform: translateY(-1px);
  }
  .container-fluid {
    padding: 8px !important;
  }
  .leaflet-container {
    width: 100%;
    height: 100%;
  }
  .leaflet-popup-content {
    font-size: 0.85rem !important;
  }
`;

// ArmControl
const ArmControl = () => {
  const [baseRotation, setBaseRotation] = useState(90);
  const [shoulder, setShoulder] = useState(45);
  const [elbow, setElbow] = useState(90);
  const [wrist, setWrist] = useState(60);

  return (
    <div className="d-flex flex-column p-1">
      {[
        { label: 'Base Rotation', value: baseRotation, setter: setBaseRotation },
        { label: 'Shoulder', value: shoulder, setter: setShoulder },
        { label: 'Elbow', value: elbow, setter: setElbow },
        { label: 'Wrist', value: wrist, setter: setWrist },
      ].map((control) => (
        <div className="mb-2" key={control.label}>
          <label className="form-label" style={{ color: colors.text, fontWeight: 500, fontSize: '0.85rem' }}>
            {control.label}: {control.value}°
          </label>
          <input
            type="range"
            className="form-range"
            min="0"
            max="180"
            value={control.value}
            onChange={(e) => control.setter(parseInt(e.target.value))}
            style={{ accentColor: colors.accent, height: '4px' }}
          />
          <div className="d-flex justify-content-between" style={{ color: colors.textSecondary, fontSize: '0.75rem' }}>
            <small>0°</small>
            <small>180°</small>
          </div>
        </div>
      ))}
    </div>
  );
};

// GripperControl
const GripperControl = () => {
  const [gripperWidth, setGripperWidth] = useState(50);

  const handleClose = () => setGripperWidth(0);
  const handleOpen = () => setGripperWidth(100);

  return (
    <div className="p-1">
      <div className="mb-2">
        <label className="form-label" style={{ color: colors.text, fontWeight: 500, fontSize: '0.85rem' }}>
          Gripper Width: {gripperWidth}%
        </label>
        <input
          type="range"
          className="form-range"
          min="0"
          max="100"
          value={gripperWidth}
          onChange={(e) => setGripperWidth(parseInt(e.target.value))}
          style={{ accentColor: colors.accent, height: '4px' }}
        />
        <div className="d-flex justify-content-between" style={{ color: colors.textSecondary, fontSize: '0.75rem' }}>
          <small>Closed</small>
          <small>Open</small>
        </div>
      </div>
      <div className="d-flex justify-content-between gap-1">
        <button
          className="btn btn-sm flex-grow-1"
          style={{ backgroundColor: colors.cardBg, color: colors.text, border: `1px solid ${colors.accent}`, fontSize: '0.8rem', padding: '4px' }}
          onClick={handleClose}
        >
          <i className="fas fa-hand-rock me-1"></i>CLOSE
        </button>
        <button
          className="btn btn-sm flex-grow-1"
          style={{ backgroundColor: colors.cardBg, color: colors.text, border: `1px solid ${colors.accent}`, fontSize: '0.8rem', padding: '4px' }}
          onClick={handleOpen}
        >
          <i className="fas fa-hand-peace me-1"></i>OPEN
        </button>
      </div>
    </div>
  );
};

// TaskAutomation
const TaskAutomation = () => {
  interface Task {
    id: number;
    name: string;
    selected: boolean;
  }

  const [tasks, setTasks] = useState<Task[]>([
    { id: 1, name: 'Pick and Place', selected: false },
    { id: 2, name: 'Continuous Rotation', selected: false },
    { id: 3, name: 'Follow Path', selected: false },
  ]);
  const [selectedTask, setSelectedTask] = useState<number | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const handleTaskSelect = (taskId: number) => {
    setSelectedTask(taskId === selectedTask ? null : taskId);
    setTasks(tasks.map((task) => ({
      ...task,
      selected: task.id === taskId ? !task.selected : false,
    })));
  };

  const handleRunTask = () => {
    if (selectedTask !== null) {
      setIsRunning(!isRunning);
      alert(`Task ${isRunning ? 'stopped' : 'started'}: ${tasks.find((task) => task.id === selectedTask)?.name}`);
    }
  };

  return (
    <div className="p-1">
      <div className="list-group mb-2" style={{ maxHeight: '80px', overflowY: 'auto' }}>
        {tasks.map((task) => (
          <button
            key={task.id}
            className={`list-group-item list-group-item-action ${task.selected ? 'active' : ''}`}
            style={{
              backgroundColor: task.selected ? colors.accent : colors.cardBg,
              color: task.selected ? colors.text : colors.textSecondary,
              border: `1px solid ${colors.secondary}`,
              borderRadius: '5px',
              marginBottom: '2px',
              fontSize: '0.8rem',
              padding: '4px',
            }}
            onClick={() => handleTaskSelect(task.id)}
          >
            {task.name}
          </button>
        ))}
      </div>
      <button
        className="btn btn-sm w-100"
        style={{
          backgroundColor: isRunning ? colors.danger : colors.success,
          color: colors.text,
          border: 'none',
          fontSize: '0.8rem',
          padding: '4px',
        }}
        onClick={handleRunTask}
        disabled={selectedTask === null}
      >
        <i className={`fas ${isRunning ? 'fa-stop' : 'fa-play'} me-1`}></i>
        {isRunning ? 'STOP TASK' : 'RUN SELECTED TASK'}
      </button>
    </div>
  );
};

// ThreedArm
const ThreedArm = () => {
  return (
    <div
      className="w-100 h-100 d-flex justify-content-center align-items-center"
      style={{ backgroundColor: colors.cardBg }}
    >
      <div style={{ fontSize: '1.7rem', color: colors.accent + '4D' }}>
        <i className="fas fa-cube"></i>
      </div>
    </div>
  );
};

// CameraFeed
const CameraFeed = () => {
  const [isConnected, setIsConnected] = useState(false);

  const handleConnect = () => {
    setIsConnected(!isConnected);
    alert(`Camera ${isConnected ? 'disconnected' : 'connected'}`);
  };

  return (
    <div
      className="w-100 h-100 d-flex justify-content-center align-items-center"
      style={{ backgroundColor: '#111827' }}
    >
      {isConnected ? (
        <div style={{ fontSize: '1.4rem', color: colors.accent + '4D' }}>
          <i className="fas fa-video"></i>
          <div className="small mt-1" style={{ color: colors.text, fontSize: '0.85rem' }}>Live Feed</div>
        </div>
      ) : (
        <button
          className="btn btn-sm"
          style={{ backgroundColor: colors.cardBg, color: colors.text, border: `1px solid ${colors.accent}`, fontSize: '0.9rem', padding: '5px' }}
          onClick={handleConnect}
        >
          <i className="fas fa-plug me-1"></i>Connect Camera
        </button>
      )}
    </div>
  );
};

// Telemetry
const Telemetry = () => {
  return (
    <div className="p-1">
      {[
        { name: 'Motor 1 Temp', value: '44°C', color: colors.warning, width: '60%' },
        { name: 'Motor 2 Temp', value: '37°C', color: colors.success, width: '40%' },
        { name: 'Motor 3 Temp', value: '31°C', color: colors.success, width: '30%' },
        { name: 'Battery', value: '87%', color: colors.success, width: '87%' },
      ].map((item) => (
        <div className="mb-2" key={item.name}>
          <div className="d-flex justify-content-between mb-1" style={{ color: colors.textSecondary, fontSize: '0.8rem' }}>
            <small>{item.name}:</small>
            <small style={{ color: item.color }}>{item.value}</small>
          </div>
          <div className="progress" style={{ height: '6px', backgroundColor: colors.background }}>
            <div className="progress-bar" style={{ width: item.width, backgroundColor: item.color }}></div>
          </div>
        </div>
      ))}
    </div>
  );
};

// StatusPanel
const StatusPanel = () => (
  <div className="p-1">
    {[
      { label: 'System Status', value: 'Online', color: colors.success },
      { label: 'Connection', value: 'Stable', color: colors.success },
      { label: 'Last Error', value: 'None', color: colors.textSecondary },
      { label: 'Uptime', value: '3h 24m', color: colors.text },
    ].map((status) => (
      <div className="mb-1" key={status.label}>
        <div className="d-flex justify-content-between" style={{ color: colors.textSecondary, fontSize: '0.8rem' }}>
          <small>{status.label}:</small>
          <small style={{ color: status.color }}>{status.value}</small>
        </div>
      </div>
    ))}
    <div className="alert py-1 px-1 mt-2 mb-0" style={{ backgroundColor: colors.warning + '33', color: colors.warning, fontSize: '0.75rem' }}>
      <i className="fas fa-exclamation-triangle me-1"></i>
      Motor 1 running hot
    </div>
  </div>
);

// NotificationCenter
const NotificationCenter = () => {
  interface Notification {
    id: number;
    type: 'info' | 'warning' | 'success' | 'danger';
    time: string;
    message: string;
  }

  const getNotificationColor = (type: Notification['type']): string => {
    switch (type) {
      case 'info':
        return colors.accent;
      case 'warning':
        return colors.warning;
      case 'success':
        return colors.success;
      case 'danger':
        return colors.danger;
    }
  };

  const notifications: Notification[] = [
    { id: 1, type: 'info', time: '09:42:12', message: 'Task completed successfully' },
    { id: 2, type: 'warning', time: '09:40:15', message: 'Motor temperature high' },
    { id: 3, type: 'success', time: '09:35:21', message: 'Connection established' },
    { id: 4, type: 'info', time: '09:32:05', message: 'Task started: Pick and Place' },
    { id: 5, type: 'danger', time: '09:27:33', message: 'Emergency stop triggered' },
  ];

  return (
    <div className="notification-center" style={{ maxHeight: '120px', overflowY: 'auto' }}>
      {notifications.map((notification) => (
        <div
          key={notification.id}
          className={`alert py-1 px-1 mb-1 d-flex align-items-center`}
          style={{
            backgroundColor: `${getNotificationColor(notification.type)}${'33'}`,
            color: getNotificationColor(notification.type),
            borderRadius: '5px',
            fontSize: '0.75rem',
          }}
        >
          <small className="text-muted me-1">{notification.time}</small>
          <small>{notification.message}</small>
        </div>
      ))}
    </div>
  );
};

// WorkAreaMap
const WorkAreaMap = () => {
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const geofenceLayerRef = useRef<L.Polygon | null>(null);

  const geofenceCoordinates: L.LatLngTuple[] = [
    [23.83031532110521, 90.56298408659083],
    [23.830717045423313, 90.56300433861709],
    [23.830821377049656, 90.56386378449032],
    [23.83078864510338, 90.5648995190942],
    [23.829926303218517, 90.5649193511356],
    [23.828951795900736, 90.5649246339685],
    [23.82873691840635, 90.56487620572418],
    [23.828473123005935, 90.56469503669987],
    [23.828343301277435, 90.56445058522527],
    [23.828289786669952, 90.56407403270494],
    [23.83031532110521, 90.56298408659083],
  ];

  const armPosition: L.LatLngTuple = [23.829678, 90.564083];

  useEffect(() => {
    if (!mapRef.current) {
      const map = L.map('work-area-map', {
        center: armPosition,
        zoom: 18,
        zoomControl: false,
        attributionControl: true,
      });
      mapRef.current = map;

      L.tileLayer('https://{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
        minZoom: 15,
        maxZoom: 20,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
        attribution: '© Google Maps',
      }).addTo(map);

      const geofenceLayer = L.polygon(geofenceCoordinates, {
        color: colors.accent,
        weight: 2,
        opacity: 0.8,
        fillColor: colors.accent,
        fillOpacity: 0.2,
      })
        .addTo(map)
        .bindPopup('Work Area Boundary');
      geofenceLayerRef.current = geofenceLayer;

      const marker = L.marker(armPosition, {
        icon: L.divIcon({
          className: 'arm-marker',
          html: `<div style="background-color:${colors.accent};width:10px;height:10px;border-radius:50%;border:1px solid ${colors.text};"></div>`,
          iconSize: [12, 12],
          iconAnchor: [6, 6],
        }),
      })
        .addTo(map)
        .bindPopup('Arm Position: 4C (Region: Alpha)');
      markerRef.current = marker;

      const bounds = L.latLngBounds(geofenceCoordinates);
      map.fitBounds(bounds.pad(0.2));

      setTimeout(() => {
        map.invalidateSize();
      }, 100);
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  return <div id="work-area-map" style={{ height: '100%', width: '100%' }} />;
};

// Main App component
const App = () => {
  const [systemMode, setSystemMode] = useState<'manual' | 'auto'>('manual');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(2);
  const [activeTab, setActiveTab] = useState<'Arm' | 'Gripper' | 'Tasks'>('Arm');

  const renderControlContent = () => {
    switch (activeTab) {
      case 'Arm':
        return <ArmControl />;
      case 'Gripper':
        return <GripperControl />;
      case 'Tasks':
        return <TaskAutomation />;
      default:
        return <ArmControl />;
    }
  };

  return (
    <>
      <style>{globalStyles}</style>
      <div
        className="container-fluid d-flex flex-column"
        style={{
          backgroundColor: colors.background,
          color: colors.text,
          height: '100vh',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div className="row mb-1">
          <div className="col-12">
            <div
              className="d-flex justify-content-between align-items-center px-2 py-1"
              style={{
                backgroundColor: colors.cardBg,
                borderRadius: '6px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
              }}
            >
              <div className="d-flex align-items-center">
                <i className="fas fa-robot me-1" style={{ fontSize: '1.1rem', color: colors.accent }}></i>
                <h5 className="mb-0 fw-bold" style={{ fontSize: '1rem' }}>ROBOTIC ARM COMMAND CENTER</h5>
              </div>
              <div className="d-flex align-items-center gap-1">
                <div className="btn-group">
                  {(['manual', 'auto'] as const).map((mode) => (
                    <button
                      key={mode}
                      className={`btn btn-sm ${systemMode === mode ? 'active' : ''}`}
                      style={{
                        backgroundColor: systemMode === mode ? colors.accent : colors.cardBg,
                        color: colors.text,
                        border: `1px solid ${colors.accent}`,
                        fontSize: '0.8rem',
                        padding: '3px 6px',
                      }}
                      onClick={() => setSystemMode(mode)}
                    >
                      <i className={`fas fa-${mode === 'manual' ? 'hand-paper' : 'robot'} me-1`}></i>
                      {mode.toUpperCase()}
                    </button>
                  ))}
 periodicity
                </div>
                <div className="position-relative">
                  <button
                    className="btn btn-sm"
                    style={{ backgroundColor: colors.cardBg, color: colors.text, border: `1px solid ${colors.accent}`, fontSize: '0.8rem', padding: '3px' }}
                    onClick={() => {
                      setNotificationsOpen(!notificationsOpen);
                      setUnreadNotifications(0);
                    }}
                  >
                    <i className="fas fa-bell"></i>
                    {unreadNotifications > 0 && (
                      <span
                        className="position-absolute top-0 start-100 translate-middle badge rounded-pill"
                        style={{ backgroundColor: colors.danger, fontSize: '0.6rem', padding: '2px 4px' }}
                      >
                        {unreadNotifications}
                      </span>
                    )}
                  </button>
                  {notificationsOpen && (
                    <div
                      className="position-absolute end-0 mt-1 p-1 shadow"
                      style={{
                        backgroundColor: colors.cardBg,
                        border: `1px solid ${colors.accent}`,
                        width: '220px',
                        zIndex: 1000,
                        borderRadius: '6px',
                      }}
                    >
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <h6 className="mb-0" style={{ color: colors.text, fontSize: '0.9rem' }}>Notifications</h6>
                        <button
                          className="btn btn-sm p-0"
                          style={{ color: colors.textSecondary }}
                          onClick={() => setNotificationsOpen(false)}
                        >
                          <i className="fas fa-times" style={{ fontSize: '0.8rem' }}></i>
                        </button>
                      </div>
                      <NotificationCenter />
                    </div>
                  )}
                </div>
                <button
                  className="btn btn-sm"
                  style={{ backgroundColor: colors.danger, color: colors.text, border: 'none', fontSize: '0.8rem', padding: '3px 6px' }}
                >
                  <i className="fas fa-power-off me-1"></i>EMERGENCY STOP
                </button>
              </div>
            </div>
          </div>
        </div>
        {/* Main Content */}
        <div className="row g-1 flex-grow-1">
          {/* Left Column */}
          <div className="col-lg-3 d-flex flex-column gap-1">
            <div
              className="card shadow"
              style={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.accent}` }}
            >
              <div
                className="card-header py-1"
                style={{ backgroundColor: colors.accent + '33', color: colors.text, fontSize: '0.9rem' }}
              >
                <i className="fas fa-sliders-h me-1"></i>CONTROL PANEL
              </div>
              <div className="card-body py-1">
                <ul className="nav nav-tabs mb-1">
                  {(['Arm', 'Gripper', 'Tasks'] as const).map((tab) => (
                    <li className="nav-item" key={tab}>
                      <a
                        className={`nav-link ${activeTab === tab ? 'active' : ''}`}
                        href="#"
                        style={{
                          color: activeTab === tab ? colors.accent : colors.textSecondary,
                          backgroundColor: activeTab === tab ? colors.accent + '33' : 'transparent',
                          borderRadius: '5px',
                          fontSize: '0.8rem',
                          padding: '2px 6px',
                        }}
                        onClick={(e) => {
                          e.preventDefault();
                          setActiveTab(tab);
                        }}
                      >
                        {tab}
                      </a>
                    </li>
                  ))}
                </ul>
                {renderControlContent()}
              </div>
            </div>
            <div
              className="card shadow flex-grow-1"
              style={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.accent}` }}
            >
              <div
                className="card-header py-1"
                style={{ backgroundColor: colors.accent + '33', color: colors.text, fontSize: '0.9rem' }}
              >
                <i className="fas fa-info-circle me-1"></i>SYSTEM STATUS
              </div>
              <div className="card-body py-1">
                <StatusPanel />
                <Telemetry />
              </div>
            </div>
          </div>
          {/* Middle Column */}
          <div className="col-lg-6 d-flex flex-column gap-1">
            <div
              className="card shadow"
              style={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.accent}`, flex: '0 0 50%' }}
            >
              <div
                className="card-header py-1 d-flex justify-content-between"
                style={{ backgroundColor: colors.accent + '33', color: colors.text, fontSize: '0.9rem' }}
              >
                <span><i className="fas fa-cube me-1"></i>3D VISUALIZATION</span>
                <button
                  className="btn btn-sm py-0 px-1"
                  style={{ backgroundColor: colors.cardBg, color: colors.text, border: `1px solid ${colors.accent}`, fontSize: '0.8rem' }}
                >
                  <i className="fas fa-compress"></i>
                </button>
              </div>
              <div className="card-body p-0 position-relative">
                <ThreedArm />
                <div className="position-absolute bottom-0 end-0 p-1">
                  <div className="d-flex flex-column align-items-center gap-1">
                    {['up', 'left', 'right', 'down'].map((dir) => (
                      <button
                        key={dir}
                        className="btn btn-sm py-0 px-1"
                        style={{ backgroundColor: colors.cardBg, color: colors.text, border: `1px solid ${colors.accent}`, fontSize: '0.8rem' }}
                      >
                        <i className={`fas fa-arrow-${dir}`}></i>
                      </button>
                    ))}
                  </div>
                </div>
                <div
                  className="position-absolute top-0 start-0 p-1 rounded m-1"
                  style={{ backgroundColor: colors.background + 'B3', color: colors.text, fontSize: '0.75rem' }}
                >
                  <div className="small">
                    <div>X: 142.5 mm</div>
                    <div>Y: 85.2 mm</div>
                    <div>Z: 230.7 mm</div>
                  </div>
                </div>
              </div>
            </div>
            <div
              className="row g-1"
              style={{ flex: '0 0 50%' }}
            >
              {['PRIMARY CAMERA', 'GRIPPER CAMERA'].map((camera) => (
                <div className="col-md-6" key={camera}>
                  <div
                    className="card shadow h-100"
                    style={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.accent}` }}
                  >
                    <div
                      className="card-header py-1 d-flex justify-content-between align-items-center"
                      style={{ backgroundColor: colors.accent + '33', color: colors.text, fontSize: '0.8rem' }}
                    >
                      <span><i className="fas fa-camera me-1"></i>{camera}</span>
                    </div>
                    <div className="card-body p-0">
                      <CameraFeed />
                      <div
                        className="position-absolute top-0 start-0 p-1"
                        style={{ backgroundColor: colors.background + 'B3', color: colors.text, fontSize: '0.75rem' }}
                      >
                        <i className="fas fa-circle me-1" style={{ color: colors.danger }}></i> LIVE
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          {/* Right Column */}
          <div className="col-lg-3 d-flex flex-column gap-1">
            <div
              className="card shadow"
              style={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.accent}` }}
            >
              <div
                className="card-header py-1"
                style={{ backgroundColor: colors.accent + '33', color: colors.text, fontSize: '0.9rem' }}
              >
                <i className="fas fa-map-marked-alt me-1"></i>WORK AREA MAP
              </div>
              <div className="card-body p-0" style={{ height: '120px', backgroundColor: colors.background }}>
                <WorkAreaMap />
                <div
                  className="position-absolute top-0 end-0 p-1 rounded m-1"
                  style={{ backgroundColor: colors.background + 'B3', color: colors.text, fontSize: '0.75rem' }}
                >
                  <div className="small">
                    <div>Region: Alpha</div>
                    <div>Position: 4C</div>
                  </div>
                </div>
              </div>
            </div>
            <div
              className="card shadow"
              style={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.accent}` }}
            >
              <div
                className="card-header py-1"
                style={{ backgroundColor: colors.accent + '33', color: colors.text, fontSize: '0.9rem' }}
              >
                <i className="fas fa-hand-rock me-1"></i>GRIPPER CONTROL
              </div>
              <div className="card-body py-1">
                <GripperControl />
              </div>
            </div>
            <div
              className="card shadow flex-grow-1"
              style={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.accent}` }}
            >
              <div
                className="card-header py-1"
                style={{ backgroundColor: colors.accent + '33', color: colors.text, fontSize: '0.9rem' }}
              >
                <i className="fas fa-tasks me-1"></i>TASK AUTOMATION
              </div>
              <div className="card-body py-1">
                <TaskAutomation />
              </div>
            </div>
          </div>
        </div>
        {/* Footer */}
        <div className="row mt-1">
          <div className="col-12">
            <div
              className="d-flex justify-content-between align-items-center py-1 px-2"
              style={{
                backgroundColor: colors.cardBg,
                borderRadius: '6px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
              }}
            >
              <div className="d-flex gap-1">
                <span className="badge" style={{ backgroundColor: colors.success, color: colors.text, fontSize: '0.75rem', padding: '2px 4px' }}>
                  Connection: Stable
                </span>
                <span className="badge" style={{ backgroundColor: colors.accent, color: colors.text, fontSize: '0.75rem', padding: '2px 4px' }}>
                  Latency: 42ms
                </span>
                <span className="badge" style={{ backgroundColor: colors.secondary, color: colors.text, fontSize: '0.75rem', padding: '2px 4px' }}>
                  Uptime: 3h 24m
                </span>
              </div>
              <div className="small" style={{ color: colors.textSecondary, fontSize: '0.75rem' }}>
                Mode: {systemMode === 'manual' ? 'Manual Control' : 'Automated Operation'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default App;