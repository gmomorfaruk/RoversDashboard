import React, { useState, useEffect, useRef } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import * as L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import * as d3 from 'd3';
import checkMarkIcon from '../Map/check-mark.png';
import iceIcon from '../Map/ice-cube.png';
import signaltower from '../Map/signal-tower.png';
import tunnel from '../Map/tunnel.png';
import drilling from '../Map/drilling.png';
import fullmoon from '../Map/moon.png';
import soilpot from '../Map/soilpot.png';
import trophy from '../Map/trophy.png';
import './AutonomousDashboard.css';

interface Coordinates {
  lat: number;
  lng: number;
  timestamp: string;
}

interface PathSegment {
  type: 'straight' | 'curve' | 'wave';
  coordinates: Coordinates[];
}

interface Step {
  status: 'completed' | 'in-progress' | 'pending' | 'warning' | 'error';
  timestamp: string | null;
}

interface Alert {
  id: number;
  time: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
}

interface PermissionState {
  missionActive: boolean;
  currentPhase: string;
  autonomousMode: boolean;
  batteryLevel: number;
  signalStrength: number;
  temperature: number;
  distanceTraveled: number;
  tasks: {
    activityLight: { status: string; timestamp: string };
    antenna: {
      status: string;
      steps: {
        exitAirlock: Step;
        reachArea: Step;
        findPeak: Step;
        installAntenna: Step;
        transmitCoordinates: Step;
      };
      coordinates: Coordinates;
    };
    iceSearch: {
      status: string;
      steps: {
        reachCrater: Step;
        findColdPoint: Step;
        transmitCoordinates: Step;
      };
      temperature: number | null;
      coordinates: Coordinates;
      temperatureHistory: { temp: number; time: string }[];
    };
    surfaceScan: {
      status: string;
      steps: {
        initiateScan: Step;
        analyzeSurface: Step;
        transmitData: Step;
      };
      coordinates: Coordinates;
    };
    sampleCollection: {
      status: string;
      steps: {
        locateSample: Step;
        collectSample: Step;
        storeSample: Step;
      };
      coordinates: Coordinates;
    };
    lavaTube: {
      status: string;
      steps: {
        reachEntrance: Step;
        enterTube: Step;
        measureCoverage: Step;
        exitAndTransmit: Step;
      };
      coveredLength: number | null;
      coordinates: Coordinates;
    };
    returnToBase: {
      status: string;
      steps: {
        receiveCommand: Step;
        navigateToAirlock: Step;
        missionComplete: Step;
      };
      coordinates: Coordinates;
    };
  };
  alerts: Alert[];
  mapPath: PathSegment[];
  currentPosition: Coordinates;
}

const CustomTemperatureGraph: React.FC = () => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [data, setData] = useState<{
    ptc1: { temp: number; time: string; parsedTime: Date }[];
    ptc2: { temp: number; time: string; parsedTime: Date }[];
  }>({
    ptc1: [],
    ptc2: [],
  });
  const phaseRef = useRef<'increasing' | 'decreasing'>('increasing');
  const lastTempRef = useRef({ ptc1: 10, ptc2: 15 });

  useEffect(() => {
    // Initialize with some data
    const initialData = [];
    const initialDataPtc2 = [];
    const startTime = new Date();
    startTime.setMinutes(startTime.getMinutes() - 10); // Start 10 minutes ago
    for (let i = 0; i < 5; i++) {
      const time = new Date(startTime.getTime() + i * 120000); // 2-minute intervals
      const timeStr = time.toLocaleTimeString('en-US', { hour12: true, hour: 'numeric', minute: '2-digit' });
      initialData.push({
        temp: lastTempRef.current.ptc1,
        time: timeStr,
        parsedTime: time,
      });
      initialDataPtc2.push({
        temp: lastTempRef.current.ptc2,
        time: timeStr,
        parsedTime: time,
      });
    }
    setData({ ptc1: initialData, ptc2: initialDataPtc2 });

    // Real-time updates every 5 seconds
    const interval = setInterval(() => {
      setData((prev) => {
        const now = new Date();
        const timeStr = now.toLocaleTimeString('en-US', { hour12: true, hour: 'numeric', minute: '2-digit' });
        let newPtc1Temp = lastTempRef.current.ptc1;
        let newPtc2Temp = lastTempRef.current.ptc2;

        // Toggle between increasing and decreasing every 30 seconds (6 updates)
        if (prev.ptc1.length > 0 && now.getTime() - prev.ptc1[0].parsedTime.getTime() > 30000) {
          phaseRef.current = phaseRef.current === 'increasing' ? 'decreasing' : 'increasing';
          // Reset data to keep only the last point
          return {
            ptc1: [
              {
                temp: newPtc1Temp,
                time: timeStr,
                parsedTime: now,
              },
            ],
            ptc2: [
              {
                temp: newPtc2Temp,
                time: timeStr,
                parsedTime: now,
              },
            ],
          };
        }

        // Adjust temperatures
        if (phaseRef.current === 'increasing') {
          newPtc1Temp = Math.min(35, newPtc1Temp + Math.random() * 2); // Increase up to 35°C
          newPtc2Temp = Math.min(40, newPtc2Temp + Math.random() * 2);
        } else {
          newPtc1Temp = Math.max(0, newPtc1Temp - Math.random() * 2); // Decrease down to 0°C
          newPtc2Temp = Math.max(5, newPtc2Temp - Math.random() * 2);
        }
        lastTempRef.current = { ptc1: newPtc1Temp, ptc2: newPtc2Temp };

        // Keep only the last 10 minutes of data (about 5 points at 5s intervals)
        const newPtc1 = [
          ...prev.ptc1.filter((d) => now.getTime() - d.parsedTime.getTime() <= 600000),
          { temp: newPtc1Temp, time: timeStr, parsedTime: now },
        ];
        const newPtc2 = [
          ...prev.ptc2.filter((d) => now.getTime() - d.parsedTime.getTime() <= 600000),
          { temp: newPtc2Temp, time: timeStr, parsedTime: now },
        ];

        return { ptc1: newPtc1, ptc2: newPtc2 };
      });
    }, 5000); // Update every 5 seconds

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!svgRef.current || data.ptc1.length === 0 || data.ptc2.length === 0) return;

    const margin = { top: 30, right: 50, bottom: 50, left: 50 };
    const width = svgRef.current.clientWidth - margin.left - margin.right;
    const height = 200 - margin.top - margin.bottom;

    d3.select(svgRef.current).selectAll('*').remove();
    const svg = d3
      .select(svgRef.current)
      .attr('width', width + margin.left + margin.right)
      .attr('height', height + margin.top + margin.bottom)
      .style('background', '#1c2526')
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const x = d3
      .scaleTime()
      .domain(d3.extent(data.ptc1, (d) => d.parsedTime) as [Date, Date])
      .range([0, width]);

    const y = d3
      .scaleLinear()
      .domain([0, 40])
      .range([height, 0]);

    svg
      .append('g')
      .attr('transform', `translate(0,${height})`)
      .call(
        d3
          .axisBottom(x)
          .tickFormat(d3.timeFormat('%I:%M %p') as any)
          .ticks(d3.timeMinute.every(2))
      )
      .selectAll('text')
      .style('fill', '#fff')
      .style('font-size', '10px')
      .attr('transform', 'rotate(-45)')
      .attr('text-anchor', 'end')
      .attr('dx', '-0.8em')
      .attr('dy', '0.15em');

    svg
      .append('g')
      .call(
        d3
          .axisLeft(y)
          .tickValues(d3.range(0, 41, 5))
          .tickFormat((d) => `${d}°C`)
      )
      .selectAll('text')
      .style('fill', '#fff')
      .style('font-size', '10px');

    svg
      .append('g')
      .attr('class', 'grid')
      .call(
        d3
          .axisLeft(y)
          .tickValues(d3.range(0, 41, 5))
          .tickSize(-width)
          .tickFormat(null as any)
      )
      .selectAll('line')
      .style('stroke', 'rgba(255, 255, 255, 0.2)');

    svg
      .append('text')
      .attr('x', width / 2)
      .attr('y', height + margin.bottom - 5)
      .attr('text-anchor', 'middle')
      .style('fill', '#fff')
      .style('font-size', '12px')
      .text('Time');

    svg
      .append('text')
      .attr('transform', 'rotate(-90)')
      .attr('x', -height / 2)
      .attr('y', -margin.left + 15)
      .attr('text-anchor', 'middle')
      .style('fill', '#fff')
      .style('font-size', '12px')
      .text('Temperature (°C)');

    const linePtc1 = d3
      .line<typeof data.ptc1[0]>()
      .x((d) => x(d.parsedTime))
      .y((d) => y(d.temp))
      .curve(d3.curveMonotoneX);

    const linePtc2 = d3
      .line<typeof data.ptc2[0]>()
      .x((d) => x(d.parsedTime))
      .y((d) => y(d.temp))
      .curve(d3.curveMonotoneX);

    // Draw PTC-1 line with transition
    svg
      .append('path')
      .datum(data.ptc1)
      .attr('class', 'line-ptc1')
      .attr('fill', 'none')
      .attr('stroke', '#ff4040')
      .attr('stroke-width', 2)
      .attr('d', linePtc1)
      .transition()
      .duration(1000)
      .attr('d', linePtc1);

    // Draw PTC-1 points
    svg
      .selectAll('.dot-ptc1')
      .data(data.ptc1)
      .enter()
      .append('rect')
      .attr('class', 'dot-ptc1')
      .attr('x', (d) => x(d.parsedTime) - 4)
      .attr('y', (d) => y(d.temp) - 4)
      .attr('width', 8)
      .attr('height', 8)
      .attr('fill', '#ff4040');

    // Draw PTC-2 line with transition
    svg
      .append('path')
      .datum(data.ptc2)
      .attr('class', 'line-ptc2')
      .attr('fill', 'none')
      .attr('stroke', '#4285F4')
      .attr('stroke-width', 2)
      .attr('d', linePtc2)
      .transition()
      .duration(1000)
      .attr('d', linePtc2);

    // Draw PTC-2 points
    svg
      .selectAll('.dot-ptc2')
      .data(data.ptc2)
      .enter()
      .append('path')
      .attr('class', 'dot-ptc2')
      .attr('d', d3.symbol().type(d3.symbolDiamond).size(64))
      .attr('transform', (d) => `translate(${x(d.parsedTime)},${y(d.temp)})`)
      .attr('fill', '#4285F4');

    // Legend
    const legend = svg.append('g').attr('transform', `translate(${width - 80}, 0)`);

    legend
      .append('rect')
      .attr('x', -10)
      .attr('y', -5)
      .attr('width', 90)
      .attr('height', 40)
      .attr('fill', 'none')
      .attr('stroke', '#fff')
      .attr('stroke-width', 1);

    legend
      .append('path')
      .attr('d', 'M0,5H20')
      .attr('stroke', '#ff4040')
      .attr('stroke-width', 2);

    legend
      .append('rect')
      .attr('x', 10)
      .attr('y', 1)
      .attr('width', 8)
      .attr('height', 8)
      .attr('fill', '#ff4040');

    legend
      .append('text')
      .attr('x', 25)
      .attr('y', 10)
      .style('fill', '#fff')
      .style('font-size', '10px')
      .text('PTC-1 (AT)');

    legend
      .append('path')
      .attr('d', 'M0,25H20')
      .attr('stroke', '#4285F4')
      .attr('stroke-width', 2);

    legend
      .append('path')
      .attr('d', d3.symbol().type(d3.symbolDiamond).size(64))
      .attr('transform', 'translate(14,25)')
      .attr('fill', '#4285F4');

    legend
      .append('text')
      .attr('x', 25)
      .attr('y', 30)
      .style('fill', '#fff')
      .style('font-size', '10px')
      .text('PTC-2 (AT)');
  }, [data]);

  return <svg ref={svgRef} className="w-100" style={{ height: '100%' }} />;
};

interface CameraFeedProps {
  cameraId: string;
}

const CameraFeedComponent = ({ cameraId }: CameraFeedProps) => {
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const feedRef = useRef<HTMLImageElement>(null);
  const retryTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const feedUrl = `http://localhost:5000/api/cameras/${cameraId}`;

  const handleError = () => {
    setError(true);
    setLoading(false);
    retryTimeoutRef.current = setTimeout(() => {
      setError(false);
      setLoading(true);
    }, 5000);
  };

  const handleLoad = () => {
    setLoading(false);
    setError(false);
    if (retryTimeoutRef.current) {
      clearTimeout(retryTimeoutRef.current);
    }
  };

  useEffect(() => {
    return () => {
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
      }
    };
  }, []);

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        backgroundColor: '#0a0e17',
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {loading && !error && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 2,
          }}
        >
          <div
            style={{
              width: '40px',
              height: '40px',
              border: '4px solid rgba(74, 106, 240, 0.3)',
              borderTopColor: '#4a6af0',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
            }}
          />
        </div>
      )}

      {error ? (
        <div
          style={{
            color: '#f5515e',
            textAlign: 'center',
            padding: '20px',
          }}
        >
          Camera feed unavailable
          <div style={{ marginTop: '10px', fontSize: '12px' }}>Retrying connection...</div>
        </div>
      ) : (
        <img
          ref={feedRef}
          src={feedUrl}
          alt={`${cameraId} camera feed`}
          style={{
            maxWidth: '100%',
            maxHeight: '100%',
            opacity: loading ? 0 : 1,
            transition: 'opacity 0.3s ease',
          }}
          onError={handleError}
          onLoad={handleLoad}
        />
      )}
    </div>
  );
};

const activityLightPendingIcon = L.icon({
  iconUrl: fullmoon,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
  popupAnchor: [0, -28],
});
const activityLightCompletedIcon = L.icon({
  iconUrl: checkMarkIcon,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
  popupAnchor: [0, -28],
});

const antennaPendingIcon = L.icon({
  iconUrl: signaltower,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
  popupAnchor: [0, -28],
});
const antennaCompletedIcon = L.icon({
  iconUrl: checkMarkIcon,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
  popupAnchor: [0, -28],
});

const icePendingIcon = L.icon({
  iconUrl: iceIcon,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
  popupAnchor: [0, -28],
});
const iceCompletedIcon = L.icon({
  iconUrl: checkMarkIcon,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
  popupAnchor: [0, -28],
});

const surfaceScanPendingIcon = L.icon({
  iconUrl: drilling,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
  popupAnchor: [0, -28],
});
const surfaceScanCompletedIcon = L.icon({
  iconUrl: checkMarkIcon,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
  popupAnchor: [0, -28],
});

const sampleCollectionPendingIcon = L.icon({
  iconUrl: soilpot,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
  popupAnchor: [0, -28],
});
const sampleCollectionCompletedIcon = L.icon({
  iconUrl: checkMarkIcon,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
  popupAnchor: [0, -28],
});

const lavaTubePendingIcon = L.icon({
  iconUrl: tunnel,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
  popupAnchor: [0, -28],
});
const lavaTubeCompletedIcon = L.icon({
  iconUrl: checkMarkIcon,
  iconSize: [12, 12],
  iconAnchor: [14, 28],
  popupAnchor: [0, -28],
});

const returnBasePendingIcon = L.icon({
  iconUrl: trophy,
  iconSize: [16, 16],
  iconAnchor: [14, 28],
  popupAnchor: [0, -28],
});
const returnBaseCompletedIcon = L.icon({
  iconUrl: checkMarkIcon,
  iconSize: [16, 16],
  iconAnchor: [14, 28],
  popupAnchor: [0, -28],
});

const createCustomIcon = (iconColor: string) => {
  return L.divIcon({
    className: 'custom-icon',
    html: `<div style="background-color:${iconColor};width:18px;height:18px;border-radius:50%;border:2px solid white;display:flex;align-items:center;justify-content:center;"><div style="background-color:white;width:6px;height:6px;border-radius:50%;"></div></div>`,
    iconSize: [15, 15],
    iconAnchor: [10, 10],
  });
};

const AutonomousDashboard: React.FC = () => {
  const [missionState, setMissionState] = useState<PermissionState>(() => {
    const now = new Date();
    const temperatureHistory = Array.from({ length: 5 }, (_, i) => {
      const time = new Date(now.getTime() - (4 - i) * 60000);
      return {
        temp: Math.round(-100 + Math.random() * 200),
        time: time.toLocaleTimeString('en-US', { hour12: false }),
      };
    });
    return {
      missionActive: true,
      currentPhase: 'activityLight',
      autonomousMode: true,
      batteryLevel: 87,
      signalStrength: 76,
      temperature: -142,
      distanceTraveled: 0,
      tasks: {
        activityLight: { status: 'completed', timestamp: '14:32:05' },
        antenna: {
          status: 'pending',
          steps: {
            exitAirlock: { status: 'pending', timestamp: null },
            reachArea: { status: 'pending', timestamp: null },
            findPeak: { status: 'pending', timestamp: null },
            installAntenna: { status: 'pending', timestamp: null },
            transmitCoordinates: { status: 'pending', timestamp: null },
          },
          coordinates: { lat: 23.828746445749356, lng: 90.56369449607996, timestamp: '' },
        },
        iceSearch: {
          status: 'pending',
          steps: {
            reachCrater: { status: 'pending', timestamp: null },
            findColdPoint: { status: 'pending', timestamp: null },
            transmitCoordinates: { status: 'pending', timestamp: null },
          },
          temperature: null,
          coordinates: { lat: 23.829542133817622, lng: 90.56426079199782, timestamp: '' },
          temperatureHistory,
        },
        surfaceScan: {
          status: 'pending',
          steps: {
            initiateScan: { status: 'pending', timestamp: null },
            analyzeSurface: { status: 'pending', timestamp: null },
            transmitData: { status: 'pending', timestamp: null },
          },
          coordinates: { lat: 23.82987612345678, lng: 90.56398765432109, timestamp: '' },
        },
        sampleCollection: {
          status: 'pending',
          steps: {
            locateSample: { status: 'pending', timestamp: null },
            collectSample: { status: 'pending', timestamp: null },
            storeSample: { status: 'pending', timestamp: null },
          },
          coordinates: { lat: 23.83015562118596, lng: 90.56394151204317, timestamp: '' },
        },
        lavaTube: {
          status: 'pending',
          steps: {
            reachEntrance: { status: 'pending', timestamp: null },
            enterTube: { status: 'pending', timestamp: null },
            measureCoverage: { status: 'pending', timestamp: null },
            exitAndTransmit: { status: 'pending', timestamp: null },
          },
          coveredLength: null,
          coordinates: { lat: 23.83019593977999, lng: 90.56317509039795, timestamp: '' },
        },
        returnToBase: {
          status: 'pending',
          steps: {
            receiveCommand: { status: 'pending', timestamp: null },
            navigateToAirlock: { status: 'pending', timestamp: null },
            missionComplete: { status: 'pending', timestamp: null },
          },
          coordinates: { lat: 23.83052594492545, lng: 90.5641261071702, timestamp: '' },
        },
      },
      alerts: [
        { id: 1, time: '14:32:05', message: 'Autonomous mode activated', type: 'info' },
        { id: 2, time: '14:32:05', message: 'Activity light test completed', type: 'success' },
      ],
      mapPath: [
        {
          type: 'straight',
          coordinates: [
            { lat: 23.828448606840304, lng: 90.56430436800476, timestamp: '14:32:05' },
          ],
        },
      ],
      currentPosition: { lat: 23.828448606840304, lng: 90.56430436800476, timestamp: '14:32:05' },
    };
  });

  const [initialPositionLoaded, setInitialPositionLoaded] = useState(false);
  const mapRef = useRef<L.Map | null>(null);
  const pathLayersRef = useRef<L.LayerGroup | null>(null);
  const positionMarkerRef = useRef<L.Marker | null>(null);
  const markerRefs = useRef<Record<keyof PermissionState['tasks'], L.Marker | null>>({
    activityLight: null,
    antenna: null,
    iceSearch: null,
    surfaceScan: null,
    sampleCollection: null,
    lavaTube: null,
    returnToBase: null,
  });
  const geofenceLayerRef = useRef<L.Polygon | null>(null);

  const geofenceCoordinates: L.LatLngTuple[] = [
    [23.82838884029373, 90.56429190197262],
    [23.828713881073522, 90.56366213405254],
    [23.829235100414003, 90.56338584736339],
    [23.830028859071593, 90.56302326569134],
    [23.83057075477263, 90.56287934391817],
    [23.83076978028148, 90.56311003863644],
    [23.83080170590059, 90.56487440148156],
    [23.83014041963871, 90.56491760490636],
    [23.82929406135506, 90.56491816174835],
    [23.828566102978026, 90.56476124932992],
    [23.82833236624795, 90.56449386417724],
  ];

  const updateTaskStatus = (
    taskKey: keyof PermissionState['tasks'],
    status: 'warning' | 'error' | 'completed' | 'in-progress' | 'pending',
    updatePhase: boolean = true
  ) => {
    setMissionState((prev) => {
      const now = new Date().toLocaleTimeString('en-US', { hour12: false });
      const newState = { ...prev };
      newState.tasks[taskKey].status = status;
      const task = newState.tasks[taskKey];
      if ('steps' in task && task.steps) {
        const steps = task.steps as Record<string, Step>;
        Object.keys(steps).forEach((stepKey) => {
          steps[stepKey].status = status;
          steps[stepKey].timestamp = status === 'completed' ? now : null;
        });
      }
      if (updatePhase) {
        newState.currentPhase =
          taskKey === 'activityLight'
            ? 'antenna'
            : taskKey === 'antenna'
              ? 'iceSearch'
              : taskKey === 'iceSearch'
                ? 'surfaceScan'
                : taskKey === 'surfaceScan'
                  ? 'sampleCollection'
                  : taskKey === 'sampleCollection'
                    ? 'lavaTube'
                    : taskKey === 'lavaTube'
                      ? 'returnToBase'
                      : 'completed';
      }
      newState.alerts.push({
        id: prev.alerts.length + 1,
        time: now,
        message: `${taskKey.charAt(0).toUpperCase() + taskKey.slice(1)} marked as ${status}`,
        type: status === 'completed' ? 'success' : 'info',
      });
      return newState;
    });
  };

  useEffect(() => {
    setInitialPositionLoaded(true);
    const tasks: { key: keyof PermissionState['tasks']; coords: Coordinates }[] = [
      { key: 'activityLight', coords: missionState.currentPosition },
      { key: 'antenna', coords: missionState.tasks.antenna.coordinates },
      { key: 'iceSearch', coords: missionState.tasks.iceSearch.coordinates },
      { key: 'surfaceScan', coords: missionState.tasks.surfaceScan.coordinates },
      { key: 'sampleCollection', coords: missionState.tasks.sampleCollection.coordinates },
      { key: 'lavaTube', coords: missionState.tasks.lavaTube.coordinates },
      { key: 'returnToBase', coords: missionState.tasks.returnToBase.coordinates },
    ];

    let currentTaskIndex = 0;
    let lastPosition = missionState.currentPosition;

    const moveRover = () => {
      if (currentTaskIndex >= tasks.length - 1) return;

      const nextTask = tasks[currentTaskIndex + 1];
      const startPos = lastPosition;
      const endPos = nextTask.coords;
      const numSteps = 50;
      let step = 0;

      const interval = setInterval(() => {
        if (step >= numSteps) {
          clearInterval(interval);
          setMissionState((prev) => ({
            ...prev,
            currentPosition: { ...endPos, timestamp: new Date().toLocaleTimeString('en-US', { hour12: false }) },
            mapPath: [
              ...prev.mapPath.slice(0, -1),
              {
                type: 'straight',
                coordinates: [
                  ...prev.mapPath[prev.mapPath.length - 1].coordinates,
                  { ...endPos, timestamp: new Date().toLocaleTimeString('en-US', { hour12: false }) },
                ],
              },
            ],
          }));
          lastPosition = endPos;
          updateTaskStatus(nextTask.key, 'completed', currentTaskIndex < tasks.length - 2);
          currentTaskIndex++;
          moveRover();
          return;
        }

        const t = step / numSteps;
        const lat = startPos.lat + t * (endPos.lat - startPos.lat);
        const lng = startPos.lng + t * (endPos.lng - startPos.lng);
        const now = new Date().toLocaleTimeString('en-US', { hour12: false });

        setMissionState((prev) => {
          const newPath = [...prev.mapPath];
          const lastSegment = newPath[newPath.length - 1];
          lastSegment.coordinates = [...lastSegment.coordinates, { lat, lng, timestamp: now }];
          return {
            ...prev,
            currentPosition: { lat, lng, timestamp: now },
            mapPath: newPath,
          };
        });

        step++;
      }, 100);
    };

    if (tasks.length > 1) {
      setMissionState((prev) => ({
        ...prev,
        mapPath: [...prev.mapPath.slice(0, -1), { type: 'straight', coordinates: [prev.currentPosition] }],
      }));
      moveRover();
    }

    return () => {};
  }, []);

  useEffect(() => {
    if (!mapRef.current && initialPositionLoaded) {
      const map = L.map('map-container', {
        center: [23.829678, 90.564083],
        zoom: 18,
        zoomControl: true,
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
        color: '#FFFF00',
        weight: 2,
        opacity: 0.8,
        fillColor: '#FFFF00',
        fillOpacity: 0.2,
      })
        .addTo(map)
        .bindPopup('Geofenced Area');
      geofenceLayerRef.current = geofenceLayer;

      const pathLayers = L.layerGroup().addTo(map);
      pathLayersRef.current = pathLayers;

      const positionMarker = L.marker([missionState.currentPosition.lat, missionState.currentPosition.lng], {
        icon: createCustomIcon('#4285F4'),
      }).addTo(map);
      positionMarkerRef.current = positionMarker;

      const taskIcons: Record<keyof PermissionState['tasks'], { pending: L.Icon; completed: L.Icon }> = {
        activityLight: { pending: activityLightPendingIcon, completed: activityLightCompletedIcon },
        antenna: { pending: antennaPendingIcon, completed: antennaCompletedIcon },
        iceSearch: { pending: icePendingIcon, completed: iceCompletedIcon },
        surfaceScan: { pending: surfaceScanPendingIcon, completed: surfaceScanCompletedIcon },
        sampleCollection: { pending: sampleCollectionPendingIcon, completed: sampleCollectionCompletedIcon },
        lavaTube: { pending: lavaTubePendingIcon, completed: lavaTubeCompletedIcon },
        returnToBase: { pending: returnBasePendingIcon, completed: returnBaseCompletedIcon },
      };

      const taskLabels: Record<keyof PermissionState['tasks'], string> = {
        activityLight: 'Activity Light Test',
        antenna: 'Antenna Installation',
        iceSearch: 'Ice Search',
        surfaceScan: 'Surface Scan',
        sampleCollection: 'Soil Collect',
        lavaTube: 'Lava Tube Exploration',
        returnToBase: 'Return to Base',
      };

      Object.entries(missionState.tasks).forEach(([taskKey, task]) => {
        const key = taskKey as keyof PermissionState['tasks'];
        const coords = 'coordinates' in task ? task.coordinates : missionState.currentPosition;
        const marker = L.marker([coords.lat, coords.lng], {
          icon: task.status === 'completed' ? taskIcons[key].completed : taskIcons[key].pending,
        })
          .addTo(map)
          .bindPopup(taskLabels[key]);
        markerRefs.current[key] = marker;

        marker.on('click', () => {
          marker.openPopup();
          const currentStatus = missionState.tasks[key].status;
          const popupContent = document.createElement('div');
          popupContent.innerHTML = `
            <div style="text-align: center;">
              <strong>${taskLabels[key]}</strong><br>
              Current Status: ${currentStatus}<br>
              <button class="btn btn-sm btn-outline-primary mt-2 me-1 status-btn" data-status="in-progress">In Progress</button>
              <button class="btn btn-sm btn-outline-success mt-2 status-btn" data-status="completed">Completed</button>
            </div>
          `;
          popupContent.querySelectorAll('.status-btn').forEach((element) => {
            const btn = element as HTMLElement;
            btn.addEventListener('click', () => {
              const status = btn.getAttribute('data-status');
              if (
                status &&
                (status === 'warning' ||
                  status === 'error' ||
                  status === 'completed' ||
                  status === 'in-progress' ||
                  status === 'pending')
              ) {
                updateTaskStatus(key, status);
                marker.closePopup();
              }
            });
          });
          marker.setPopupContent(popupContent);
        });
      });

      const bounds = L.latLngBounds(geofenceCoordinates);
      map.fitBounds(bounds.pad(0.2));

      setTimeout(() => {
        map.invalidateSize();
      }, 100);
    }
  }, [initialPositionLoaded]);

  useEffect(() => {
    if (
      mapRef.current &&
      pathLayersRef.current &&
      positionMarkerRef.current &&
      Object.values(markerRefs.current).every((ref) => ref)
    ) {
      positionMarkerRef.current.setLatLng([missionState.currentPosition.lat, missionState.currentPosition.lng]);

      pathLayersRef.current.clearLayers();
      missionState.mapPath.forEach((segment: PathSegment, index: number) => {
        const latLngs = segment.coordinates.map((p: Coordinates) => [p.lat, p.lng] as L.LatLngTuple);
        if (latLngs.length < 2) return;
        const polylineOptions: L.PolylineOptions = {
          color: '#4285F4',
          weight: 3,
          opacity: 1,
        };

        L.polyline(latLngs, polylineOptions)
          .addTo(pathLayersRef.current!)
          .bindPopup(`Path Segment ${index + 1}`);
      });

      const taskIcons: Record<keyof PermissionState['tasks'], { pending: L.Icon; completed: L.Icon }> = {
        activityLight: { pending: activityLightPendingIcon, completed: activityLightCompletedIcon },
        antenna: { pending: antennaPendingIcon, completed: antennaCompletedIcon },
        iceSearch: { pending: icePendingIcon, completed: iceCompletedIcon },
        surfaceScan: { pending: surfaceScanPendingIcon, completed: surfaceScanCompletedIcon },
        sampleCollection: { pending: sampleCollectionPendingIcon, completed: sampleCollectionCompletedIcon },
        lavaTube: { pending: lavaTubePendingIcon, completed: lavaTubeCompletedIcon },
        returnToBase: { pending: returnBasePendingIcon, completed: returnBaseCompletedIcon },
      };

      Object.entries(missionState.tasks).forEach(([taskKey, task]) => {
        const key = taskKey as keyof PermissionState['tasks'];
        const marker = markerRefs.current[key];
        if (marker) {
          marker.setIcon(task.status === 'completed' ? taskIcons[key].completed : taskIcons[key].pending);
        }
      });
    }
  }, [missionState.currentPosition, missionState.tasks]);

  const toggleAutonomousMode = () => {
    setMissionState((prev) => {
      const now = new Date().toLocaleTimeString('en-US', { hour12: false });
      return {
        ...prev,
        autonomousMode: !prev.autonomousMode,
        alerts: [
          ...prev.alerts,
          {
            id: prev.alerts.length + 1,
            time: now,
            message: !prev.autonomousMode ? 'Autonomous mode activated' : 'Manual control activated',
            type: 'info',
          },
        ],
      };
    });
  };

  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'completed':
        return 'text-success';
      case 'in-progress':
        return 'text-primary';
      case 'pending':
        return 'text-light';
      case 'warning':
        return 'text-warning';
      case 'error':
        return 'text-danger';
      default:
        return 'text-light';
    }
  };

  const getStatusIcon = (status: string): string => {
    switch (status) {
      case 'completed':
        return 'bi-check-circle-fill';
      case 'in-progress':
        return 'bi-clock-fill';
      case 'pending':
        return 'bi-clock';
      case 'warning':
        return 'bi-exclamation-triangle-fill';
      case 'error':
        return 'bi-exclamation-circle-fill';
      default:
        return 'bi-clock';
    }
  };

  const renderTaskSteps = (steps: Record<string, Step>) => {
    return Object.entries(steps).map(([key, step]: [string, Step]) => (
      <div key={key} className="ms-3 d-flex align-items-center py-1">
        <i className={`bi ${getStatusIcon(step.status)} me-1 ${getStatusColor(step.status)}`}></i>
        <span className={`small ${getStatusColor(step.status)}`}>
          {key.replace(/([A-Z])/g, ' $1').replace(/^./, (str) => str.toUpperCase())}
          {step.timestamp && ` (${step.timestamp})`}
        </span>
      </div>
    ));
  };

  return (
    <div className="container-fluid p-2 bg-dark text-light vh-100 d-flex flex-column">
      {!initialPositionLoaded ? (
        <div className="d-flex justify-content-center align-items-center flex-grow-1">
          <div className="text-center">
            <i className="bi bi-gear-rotate text-primary loading-icon"></i>
            <div>Initializing rover location...</div>
          </div>
        </div>
      ) : (
        <div className="row h-100 g-1">
          <div className="col-md-3 h-100 d-flex flex-column">
            <div className="card bg-dark border-secondary flex-grow-1 overflow-auto">
              <div className="card-header border-secondary bg-dark text-light d-flex justify-content-between align-items-center p-2">
                <span>
                  <i className="bi bi-list-check me-1"></i>Mission Tasks
                </span>
                <span className="badge bg-primary">
                  {missionState.currentPhase.replace(/([A-Z])/g, ' $1').replace(/^./, (str) => str.toUpperCase())}
                </span>
              </div>
              <div className="card-body p-2">
                {[
                  { key: 'activityLight', label: 'Activity Light Test', data: missionState.tasks.activityLight },
                  { key: 'antenna', label: 'Antenna Installation', data: missionState.tasks.antenna },
                  { key: 'iceSearch', label: 'Ice Deposit Search', data: missionState.tasks.iceSearch },
                  { key: 'surfaceScan', label: 'Surface Scan', data: missionState.tasks.surfaceScan },
                  { key: 'sampleCollection', label: 'Soil Collect', data: missionState.tasks.sampleCollection },
                  { key: 'lavaTube', label: 'Lava Tube Exploration', data: missionState.tasks.lavaTube },
                  { key: 'returnToBase', label: 'Return To Base', data: missionState.tasks.returnToBase },
                ].map((task) => (
                  <div key={task.key} className="mb-2">
                    <div className="d-flex align-items-center">
                      <i
                        className={`bi ${getStatusIcon(task.data.status)} me-1 ${getStatusColor(task.data.status)}`}
                      ></i>
                      <span className={`small ${getStatusColor(task.data.status)}`}>
                        {task.label}
                        {task.key === 'activityLight' && 'timestamp' in task.data && ` (${task.data.timestamp})`}
                      </span>
                    </div>
                    {'steps' in task.data && renderTaskSteps(task.data.steps)}
                    {task.key === 'iceSearch' && 'temperature' in task.data && task.data.temperature !== null && (
                      <div className="mt-1 small text-light">Temp: {task.data.temperature.toFixed(1)}°C</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="col-md-6 h-100 d-flex flex-column">
            <div className="card bg-dark border-secondary mb-0 p-0 button-panel">
              <div className="d-flex justify-content-center align-items-center">
                <button
                  className={`btn btn-sm ${missionState.autonomousMode ? 'btn-success' : 'btn-outline-success'} me-1`}
                  onClick={toggleAutonomousMode}
                  title="Autonomous"
                >
                  <i className="bi bi-robot me-1"></i>Autonomous
                </button>
                <span className={`indicator ${missionState.autonomousMode ? 'autonomous-active' : ''}`}></span>
                <button
                  className={`btn btn-sm ${!missionState.autonomousMode ? 'btn-success' : 'btn-outline-success'} ms-1`}
                  onClick={toggleAutonomousMode}
                  title="Manual"
                >
                  <i className="bi bi-person-fill me-1"></i>Manual
                </button>
                <span className={`indicator ${!missionState.autonomousMode ? 'manual-active' : ''}`}></span>
              </div>
            </div>
            <div className="card bg-dark border-secondary flex-grow-1">
              <div className="card-header border-secondary bg-dark text-light p-1">
                <i className="bi bi-map me-1"></i>Rover Navigation
              </div>
              <div className="card-body p-0 map-card-body">
                <div id="map-container" className="map-container"></div>
              </div>
            </div>
          </div>
          <div className="col-md-3 h-100 d-flex flex-column">
            <div className="card bg-dark border-secondary mb-1" style={{ flex: '1 1 40%' }}>
              <div className="card-header border-secondary bg-dark text-light p-1">
                <i className="bi bi-graph-up me-1"></i>Temperature Graph
              </div>
              <div className="card-body p-1 d-flex flex-column h-100">
                <CustomTemperatureGraph />
              </div>
            </div>
            <div className="card bg-dark border-secondary" style={{ flex: '1 1 60%' }}>
              <div className="card-header border-secondary bg-dark text-light p-1">
                <i className="bi bi-camera-video me-1"></i>Camera Feed
              </div>
              <div className="card-body p-1 d-flex flex-column h-100">
                <div className="camera-feed-box flex-grow-1">
                  <CameraFeedComponent cameraId="111" />
                </div>
              </div>
            </div>
            <style>{`
              @keyframes spin {
                to { transform: rotate(360deg); }
              }
              .camera-feed-box {
                height: 100%;
              }
            `}</style>
          </div>
        </div>
      )}
    </div>
  );
};

export default AutonomousDashboard;