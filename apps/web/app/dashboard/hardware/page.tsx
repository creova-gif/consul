'use client';




import ConsulIcon from '../../components/cds/Icon';export default function HardwarePage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-consul-hairline">
        <div>
          <h1 className="text-2xl font-black text-consul-ink flex items-center gap-2">
            <ConsulIcon name="cpu" className="w-6 h-6 text-consul-pending-text" /> Hardware IoT &amp; Telemetry
          </h1>
          <p className="text-consul-secondary text-xs sm:text-sm mt-1">
            Device telemetry and digital-twin monitoring for physical venture assets.
          </p>
        </div>
        <span className="cds-tag cds-tag--pending text-xs px-2.5 py-1 rounded-full border font-semibold">
          <ConsulIcon name="radio" className="w-3.5 h-3.5" /> No devices registered
        </span>
      </div>

      <div className="p-8 rounded-2xl bg-consul-panel border border-consul-hairline text-center space-y-3 max-w-2xl">
        <h2 className="text-lg font-bold text-consul-ink">Telemetry ingestion is not wired yet</h2>
        <p className="text-sm text-consul-secondary leading-relaxed">
          Consul does not currently ingest readings from physical devices, run ROS2 bridges, or
          host NVIDIA Isaac Sim twins. This surface previously showed fabricated sensor data —
          it has been removed rather than presented as live telemetry.
        </p>
        <p className="text-xs text-consul-muted font-mono leading-relaxed">
          When device ingestion ships, devices will register per organization and report
          telemetry through authenticated endpoints. Track progress in the repository roadmap.
        </p>
        <a
          href="https://github.com/creova-gif/consul"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-consul-ink border border-consul-hairline rounded-lg px-3 py-2 hover:border-consul-muted transition"
        >
          View on GitHub
        </a>
      </div>
    </div>
  );
}
