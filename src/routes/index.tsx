import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Clock3,
  Command,
  Copy,
  Search,
  Wifi,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";

import {
  getServiceCounts,
  initialStatusMode,
  serviceGroups,
  type ServiceEntry,
  type StatusMode,
} from "@/config/services";

type CategoryFilter = "Semua" | "Home Server" | "Monitoring" | "VPS & Produk" | "Tools";
type PingState = "checking" | "reachable" | "unresponsive";

interface PingResult {
  state: PingState;
  latency?: number;
}

const filters: CategoryFilter[] = [
  "Semua",
  "Home Server",
  "Monitoring",
  "VPS & Produk",
  "Tools",
];
const modeStorageKey = "g19-hub-status-mode";
const serviceCounts = getServiceCounts();

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "G19 Hub — Indeks Layanan" },
      {
        name: "description",
        content: "Indeks layanan pribadi G19 Studio untuk akses cepat ke homelab dan VPS.",
      },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "G19 Hub — Indeks Layanan" },
      {
        property: "og:description",
        content: "Indeks layanan pribadi G19 Studio untuk akses cepat ke homelab dan VPS.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const searchRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<CategoryFilter>("Semua");
  const [statusMode, setStatusMode] = useState<StatusMode>(initialStatusMode);
  const [pingResults, setPingResults] = useState<Record<string, PingResult>>({});
  const [isChecking, setIsChecking] = useState(false);
  const [statusNotice, setStatusNotice] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const savedMode = window.localStorage.getItem(modeStorageKey);
    if (savedMode === "manual" || savedMode === "ping") setStatusMode(savedMode);

    const updateClock = () => setNow(new Date());
    updateClock();
    const timerId = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(timerId);
  }, []);

  useEffect(() => {
    const handleShortcuts = (event: KeyboardEvent) => {
      const target = event.target;
      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        (target instanceof HTMLElement && target.isContentEditable);

      if ((event.key === "/" && !isTyping) || ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k")) {
        event.preventDefault();
        searchRef.current?.focus();
      }

      if (event.key === "Escape") {
        setQuery("");
        const searchInput = searchRef.current;
        if (document.activeElement === searchInput) searchInput?.blur();
      }
    };

    window.addEventListener("keydown", handleShortcuts);
    return () => window.removeEventListener("keydown", handleShortcuts);
  }, []);

  const visibleGroups = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("id-ID");

    return serviceGroups
      .filter((group) => activeFilter === "Semua" || group.category === activeFilter)
      .map((group) => {
        const groupMatches = `${group.title} ${group.category} ${group.caption ?? ""}`
          .toLocaleLowerCase("id-ID")
          .includes(normalizedQuery);
        const services = group.services.filter((service) => {
          if (!normalizedQuery || groupMatches) return true;
          const searchable = [
            service.name,
            service.url ?? "",
            service.command ?? "",
            service.description ?? "",
            service.badge,
            ...service.tags,
          ]
            .join(" ")
            .toLocaleLowerCase("id-ID");
          return searchable.includes(normalizedQuery);
        });
        return { ...group, services };
      })
      .filter((group) => group.services.length > 0);
  }, [activeFilter, query]);

  const visibleServices = useMemo(
    () => visibleGroups.flatMap((group) => group.services),
    [visibleGroups],
  );

  const changeStatusMode = () => {
    const nextMode: StatusMode = statusMode === "manual" ? "ping" : "manual";
    setStatusMode(nextMode);
    window.localStorage.setItem(modeStorageKey, nextMode);
    setStatusNotice(
      nextMode === "ping"
        ? "Mode Ping aktif. Tekan “Cek Status” untuk memeriksa layanan."
        : "Mode Manual aktif. Status mengikuti konfigurasi layanan.",
    );
  };

  const handleSearchKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return;
    const [match] = visibleServices;
    if (visibleServices.length === 1 && match?.status === "active" && match.url) {
      window.open(match.url, "_blank", "noopener,noreferrer");
    }
  };

  const copyCommand = async (service: ServiceEntry) => {
    if (!service.command) return;
    try {
      await navigator.clipboard.writeText(service.command);
      setCopiedId(service.id);
      setStatusNotice("Perintah SSH berhasil disalin.");
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setStatusNotice("Papan klip tidak tersedia di peramban ini.");
    }
  };

  const checkStatuses = async () => {
    if (statusMode === "manual") {
      setStatusNotice("Mode Manual: status mengikuti konfigurasi, tanpa pemeriksaan jaringan.");
      return;
    }

    const pingable = serviceGroups
      .flatMap((group) => group.services)
      .filter(
        (service): service is ServiceEntry & { url: string } =>
          service.status === "active" && service.url !== null,
      );

    setIsChecking(true);
    setStatusNotice("Mengecek layanan aktif...");
    setPingResults((current) => ({
      ...current,
      ...Object.fromEntries(pingable.map((service) => [service.id, { state: "checking" }])),
    }));

    const results = await Promise.all(
      pingable.map(async (service) => [service.id, await pingService(service.url)] as const),
    );
    setPingResults((current) => ({ ...current, ...Object.fromEntries(results) }));
    setIsChecking(false);
    setStatusNotice("Pemeriksaan selesai. Hasil hanya menunjukkan keterjangkauan jaringan.");
  };

  const timeText = now
    ? new Intl.DateTimeFormat("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
        timeZone: "Asia/Jakarta",
      }).format(now)
    : "--:--:--";
  const dateText = now
    ? new Intl.DateTimeFormat("id-ID", {
        weekday: "short",
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Jakarta",
      }).format(now)
    : "Waktu Jakarta";

  return (
    <main className="hub-shell">
      <div className="hub-container">
        <header className="topbar">
          <div className="brand-lockup">
            <div className="brand-mark" aria-hidden="true">G19</div>
            <div className="brand-copy">
              <div className="brand-title-row">
                <h1>G19 Hub</h1>
                <span className="brand-domain">g19studio.my.id</span>
              </div>
              <p>Indeks Layanan Pribadi</p>
            </div>
          </div>

          <div className="topbar-tools">
            <div className="clock-block" aria-label={`Waktu ${timeText} WIB, ${dateText}`}>
              <Clock3 size={15} aria-hidden="true" />
              <div>
                <time className="clock-time">{timeText}</time>
                <span className="clock-date">{dateText} <span>WIB</span></span>
              </div>
            </div>
            <div className="summary-block" aria-label={`${serviceCounts.active} aktif, ${serviceCounts.planned} rencana`}>
              <span className="summary-number">{serviceCounts.active}</span>
              <span className="summary-label">Aktif</span>
              <span className="summary-divider">/</span>
              <span className="summary-number planned-number">{serviceCounts.planned}</span>
              <span className="summary-label">Rencana</span>
            </div>
            <button
              className="check-button"
              type="button"
              onClick={checkStatuses}
              disabled={isChecking}
              title={statusMode === "manual" ? "Mode Manual tidak mengirim pemeriksaan jaringan" : "Periksa keterjangkauan layanan"}
            >
              <Wifi size={15} aria-hidden="true" />
              <span>{isChecking ? "Mengecek..." : "Cek Status"}</span>
            </button>
          </div>
        </header>

        <section className="search-panel" aria-label="Pencarian layanan">
          <div className="search-row">
            <label className="search-box">
              <Search size={18} aria-hidden="true" />
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Cari layanan, domain, atau kategori... (tekan /)"
                aria-label="Cari layanan, domain, atau kategori"
                autoComplete="off"
                spellCheck={false}
              />
              {query ? (
                <button className="clear-search" type="button" aria-label="Hapus pencarian" onClick={() => setQuery("")}>
                  <X size={15} aria-hidden="true" />
                </button>
              ) : (
                <span className="shortcut-hint" aria-hidden="true">
                  <Command size={12} /> K
                </span>
              )}
            </label>
            <div className="filter-overflow-hint" aria-hidden="true"><ChevronDown size={14} /></div>
          </div>
          <div className="filter-row" role="group" aria-label="Filter kategori">
            {filters.map((filter) => (
              <button
                key={filter}
                type="button"
                className={`filter-pill${activeFilter === filter ? " is-selected" : ""}`}
                aria-pressed={activeFilter === filter}
                onClick={() => setActiveFilter(filter)}
              >
                {filter}
              </button>
            ))}
            <span className="result-count">{visibleServices.length} layanan</span>
          </div>
        </section>

        {statusNotice ? (
          <p className="status-notice" role="status" aria-live="polite">{statusNotice}</p>
        ) : null}

        <div className="service-sections">
          {visibleGroups.map((group) => (
            <section className={`service-group${group.layout === "compact" ? " is-compact" : ""}`} key={group.id}>
              <div className="group-heading">
                <div className="group-title-wrap">
                  <span className="group-marker" aria-hidden="true" />
                  <h2>{group.title}</h2>
                  <span className="group-count">{group.services.length.toString().padStart(2, "0")}</span>
                </div>
                {group.caption ? <span className="group-caption">{group.caption}</span> : null}
              </div>
              <div className={group.layout === "compact" ? "quick-link-grid" : "service-grid"}>
                {group.services.map((service) => (
                  <ServiceCard
                    key={service.id}
                    service={service}
                    statusMode={statusMode}
                    pingResult={pingResults[service.id]}
                    copied={copiedId === service.id}
                    onCopy={() => void copyCommand(service)}
                  />
                ))}
              </div>
            </section>
          ))}
          {visibleServices.length === 0 ? (
            <div className="empty-state">
              <Search size={22} aria-hidden="true" />
              <strong>Layanan tidak ditemukan</strong>
              <span>Coba kata kunci atau kategori lain.</span>
            </div>
          ) : null}
        </div>

        <footer className="utility-footer">
          <div className="footer-note">
            <span className="footer-server-dot" aria-hidden="true" />
            <span className="footer-host">g19studio</span>
            <span className="footer-separator" />
            <span>{serviceGroups.reduce((total, group) => total + group.services.length, 0)} pintasan</span>
            <span className="footer-separator footer-optional-separator" />
            <span className="footer-mode-caption">Indeks pribadi</span>
          </div>
          <button
            className="mode-toggle"
            type="button"
            onClick={changeStatusMode}
            aria-label={`Ubah Mode Cek ke ${statusMode === "manual" ? "Ping" : "Manual"}`}
            aria-pressed={statusMode === "ping"}
            title="Pilihan mode disimpan di peramban ini"
          >
            <span>Mode Cek:</span>
            <strong>{statusMode === "manual" ? "Manual" : "Ping"}</strong>
            <span className={`toggle-track${statusMode === "ping" ? " is-on" : ""}`} aria-hidden="true">
              <span />
            </span>
          </button>
        </footer>
      </div>
    </main>
  );
}

function ServiceCard({
  service,
  statusMode,
  pingResult,
  copied,
  onCopy,
}: {
  service: ServiceEntry;
  statusMode: StatusMode;
  pingResult: PingResult | undefined;
  copied: boolean;
  onCopy: () => void;
}) {
  const Icon = service.icon;
  const isPlanned = service.status === "planned";
  const isCopyAction = service.action === "copy";
  const isLinked = service.status === "active" && Boolean(service.url);
  const stateLabel = getStatusLabel(service, statusMode, pingResult);
  const stateTitle = getStatusTitle(service, statusMode, pingResult);
  const pingClass = pingResult?.state === "unresponsive" ? " is-unresponsive" : "";
  const content = (
    <>
      <div className="card-topline">
        <span className={`service-icon${service.iconTone ? ` ${service.iconTone}` : ""}`}>
          <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
        </span>
        <span className={`access-badge badge-${service.badge.toLowerCase().replaceAll(" ", "-")}`}>
          {service.badge}
        </span>
        {isLinked ? <ArrowUpRight className="card-open-icon" size={15} aria-hidden="true" /> : null}
      </div>
      <div className="card-main-copy">
        <h3>{service.name}</h3>
        {service.description ? <p className="service-description">{service.description}</p> : null}
      </div>
      <div className="card-bottomline">
        <span className="service-address">{service.command ?? service.url ?? "URL belum diatur"}</span>
        <span className={`service-state${isPlanned ? " is-planned" : ""}${pingClass}`} title={stateTitle}>
          <span className={`state-dot${isPlanned ? " is-planned" : ""}${pingClass}`} />
          {copied ? "Tersalin" : stateLabel}
          {pingResult?.state === "reachable" && pingResult.latency !== undefined ? (
            <span className="latency-value">{pingResult.latency} ms</span>
          ) : null}
        </span>
      </div>
    </>
  );

  if (isLinked && service.url) {
    return (
      <a className="service-card" href={service.url} target="_blank" rel="noopener noreferrer" aria-label={`${service.name}: ${service.description ?? service.url}, buka di tab baru`}>
        {content}
      </a>
    );
  }

  if (isCopyAction) {
    return (
      <button className="service-card copy-card" type="button" onClick={onCopy} title="Salin perintah SSH">
        {content}
        <span className="copy-affordance" aria-hidden="true">{copied ? <Check size={13} /> : <Copy size={13} />}</span>
      </button>
    );
  }

  return <div className="service-card planned-card" aria-disabled="true">{content}</div>;
}

function getStatusLabel(service: ServiceEntry, mode: StatusMode, result?: PingResult) {
  if (service.status === "planned") return "Belum Dipasang";
  if (service.action === "copy") return "Privat";
  if (mode === "manual") return "Aktif";
  if (!result) return "Belum dicek";
  if (result.state === "checking") return "Mengecek...";
  return result.state === "reachable" ? "Terjangkau" : "Tidak merespons";
}

function getStatusTitle(service: ServiceEntry, mode: StatusMode, result?: PingResult) {
  if (service.status === "planned") return "Layanan ini belum dipasang.";
  if (service.action === "copy") return "Akses privat melalui Tailscale.";
  if (mode === "manual") return "Status mengikuti daftar layanan, tanpa ping jaringan.";
  if (result?.state === "reachable" && result.latency !== undefined) {
    return `Terjangkau dalam ${result.latency} ms. Hasil mengukur respons jaringan, bukan kesehatan layanan.`;
  }
  if (result?.state === "unresponsive") return "Tidak ada respons jaringan dalam batas 4 detik.";
  return "Belum ada pemeriksaan jaringan pada sesi ini.";
}

async function pingService(url: string): Promise<PingResult> {
  const controller = new AbortController();
  const startedAt = performance.now();
  const timeoutId = window.setTimeout(() => controller.abort(), 4000);

  try {
    await fetch(url, { mode: "no-cors", signal: controller.signal });
    return { state: "reachable", latency: Math.round(performance.now() - startedAt) };
  } catch {
    return { state: "unresponsive" };
  } finally {
    window.clearTimeout(timeoutId);
  }
}
