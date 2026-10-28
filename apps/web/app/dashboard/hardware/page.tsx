'use client';

import { useState } from 'react';
import { Cpu, Activity, Thermometer, BatteryCharging, Radio, CheckCircle2, ShieldAlert } from 'lucide-react';

interface HardwareTelemetryDevice {
  id: string;
  name: string;
  startup: string;
  deviceType: string;
  status: 'ONLINE' | 'SIMULATING' | 'WARNING';
  location: string;
  firmwareVersion: string;
  telemetry: {
    temperatureC: number;
    batteryLevelPct: number;
    sensorFrequencyHz: number;
    uptimeHours: number;
  };
  nvidiaIsaacSimTwin: {
    simStatus: 'RUNNING' | 'COMPLETED' | 'CALIBRATING';
    simSpeedFPS: number;
    ros2BridgeLatencyMs: number;
    physicsDriftPct: number;
  };
}

const HARDWARE_DEVICES: HardwareTelemetryDevice[] = [
  {
    id: 'dev_01',
    name: 'SolarCold Hub Unit #04',
    startup: 'SolarCold Logistics',
    deviceType: 'Solar Thermal Refrigeration Node',
    status: 'ONLINE',
    location: 'Naivasha Agricultural Hub, Kenya',
    firmwareVersion: 'v2.4.1-gcp-iot',
    telemetry: {
      temperatureC: 3.4,
      batteryLevelPct: 92,
      sensorFrequencyHz: 1.0,
      uptimeHours: 842,
    },
    nvidiaIsaacSimTwin: {
      simStatus: 'RUNNING',
      simSpeedFPS: 60.2,
      ros2BridgeLatencyMs: 14.5,
      physicsDriftPct: 0.12,
    },
  },
  {
    id: 'dev_02',
    name: 'AgroScanner Robot Rover',
    startup: 'AgroLogix Africa',
    deviceType: 'Autonomous Crop Soil Scanner',
    status: 'SIMULATING',
    location: 'Rift Valley Test Field / NVIDIA Isaac Sim',
    firmwareVersion: 'v1.8.0-ros2-humble',
    telemetry: {
      temperatureC: 28.5,
      batteryLevelPct: 76,
      sensorFrequencyHz: 10.0,
      uptimeHours: 124,
    },
    nvidiaIsaacSimTwin: {
      simStatus: 'RUNNING',
      simSpeedFPS: 58.8,
      ros2BridgeLatencyMs: 18.2,
      physicsDriftPct: 0.35,
    },
  },
  {
    id: 'dev_03',
    name: 'SmartWeave Sensor Array',
    startup: 'SkillForge Africa',
    deviceType: 'Industrial Loom Wage Verification Sensor',
    status: 'ONLINE',
    location: 'Accra Industrial Artisan Workshop',
    firmwareVersion: 'v1.2.0-esp32',
    telemetry: {
      temperatureC: 24.2,
      batteryLevelPct: 98,
      sensorFrequencyHz: 0.5,
      uptimeHours: 1420,
    },
    nvidiaIsaacSimTwin: {
      simStatus: 'COMPLETED',
      simSpeedFPS: 60.0,
      ros2BridgeLatencyMs: 12.0,
      physicsDriftPct: 0.05,
    },
  },
];

export default function HardwarePage() {
  const [devices] = useState<HardwareTelemetryDevice[]>(HARDWARE_DEVICES);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2">
            <Cpu className="w-6 h-6 text-amber-400" /> Hardware IoT & NVIDIA Isaac Sim Telemetry
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            Real-time physical device monitoring, ROS2 bridges, and NVIDIA Isaac Sim digital twin simulation benchmarks.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs px-2.5 py-1 rounded-full bg-amber-950 text-amber-300 border border-amber-800 font-semibold flex items-center gap-1">
            <Activity className="w-3.5 h-3.5" /> 3 Hardware Nodes Active
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {devices.map(dev => (
          <div key={dev.id} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl">
            <div className="flex items-start justify-between pb-3 border-b border-slate-800">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">{dev.startup}</span>
                <h3 className="font-bold text-white text-base mt-0.5">{dev.name}</h3>
                <p className="text-xs text-slate-400">{dev.deviceType}</p>
              </div>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                  dev.status === 'ONLINE'
                    ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                    : 'bg-amber-950 text-amber-400 border border-amber-800'
                }`}
              >
                {dev.status}
              </span>
            </div>

            {/* IoT Live Readings */}
            <div className="space-y-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Radio className="w-3.5 h-3.5 text-blue-400" /> IoT Field Readings
              </span>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800/80">
                  <div className="text-[10px] text-slate-500">Core Temp</div>
                  <div className="text-sm font-bold text-white mt-0.5">{dev.telemetry.temperatureC}°C</div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800/80">
                  <div className="text-[10px] text-slate-500">Battery State</div>
                  <div className="text-sm font-bold text-emerald-400 mt-0.5">{dev.telemetry.batteryLevelPct}%</div>
                </div>
              </div>
              <div className="text-[11px] text-slate-400 px-1 flex items-center justify-between">
                <span>Uptime: <strong>{dev.telemetry.uptimeHours} hrs</strong></span>
                <span>Freq: <strong>{dev.telemetry.sensorFrequencyHz} Hz</strong></span>
              </div>
            </div>

            {/* NVIDIA Isaac Sim Digital Twin */}
            <div className="p-3 rounded-xl bg-slate-950/80 border border-amber-800/40 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">NVIDIA Isaac Sim Twin</span>
                <span className="text-[10px] text-emerald-400 font-mono">{dev.nvidiaIsaacSimTwin.simStatus}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-300">
                <div>Sim Rate: <strong className="text-white">{dev.nvidiaIsaacSimTwin.simSpeedFPS} FPS</strong></div>
                <div>ROS2 Latency: <strong className="text-white">{dev.nvidiaIsaacSimTwin.ros2BridgeLatencyMs} ms</strong></div>
              </div>
              <div className="text-[10px] text-slate-400">
                Physics Drift: <span className="text-emerald-400 font-mono">{dev.nvidiaIsaacSimTwin.physicsDriftPct}%</span> (Calibrated)
              </div>
            </div>

            <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-800 flex items-center justify-between">
              <span>Loc: {dev.location.split(',')[0]}</span>
              <span className="font-mono text-[10px]">{dev.firmwareVersion}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
