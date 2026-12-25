import {
  Activity,
  Cloud,
  Cpu,
  FolderOpen,
  Github,
  Globe,
  LayoutGrid,
  Lock,
  MessageSquare,
  Network,
  ScrollText,
  ShieldCheck,
  Terminal,
  type LucideIcon,
} from "lucide-react";

export type StatusMode = "manual" | "ping";
export type ServiceStatus = "active" | "planned";
export type ServiceCategory = "Home Server" | "Monitoring" | "VPS & Produk" | "Tools";
export type AccessBadge = "HTTPS" | "Publik" | "Tailscale" | "Planned" | "Konsol";

export interface ServiceEntry {
  id: string;
  name: string;
  url: string | null;
  description?: string;
  badge: AccessBadge;
  status: ServiceStatus;
  icon: LucideIcon;
  groupId: string;
  category: ServiceCategory;
  tags: string[];
  command?: string;
  action?: "copy";
  iconTone?: "violet" | "blue" | "cyan" | "rose";
}

export interface ServiceGroup {
  id: string;
  title: string;
  category: ServiceCategory;
  caption?: string;
  layout?: "cards" | "compact";
  services: ServiceEntry[];
}

export interface ServiceCounts {
  active: number;
  planned: number;
}

export const initialStatusMode: StatusMode = "manual";

export const serviceGroups: ServiceGroup[] = [
  {
    id: "home-server",
    title: "Home Server",
    category: "Home Server",
    caption: "Ubuntu • RAM 16GB • SSD 120GB",
    services: [
      {
        id: "easypanel",
        name: "Easypanel",
        url: "https://panel.g19studio.my.id",
        description: "Manajemen container & deploy",
        badge: "HTTPS",
        status: "active",
        icon: LayoutGrid,
        groupId: "home-server",
        category: "Home Server",
        tags: ["container", "deploy", "panel"],
      },
      {
        id: "filebrowser",
        name: "FileBrowser",
        url: "https://files.g19studio.my.id",
        description: "Akses file /mnt/data (read-only)",
        badge: "HTTPS",
        status: "active",
        icon: FolderOpen,
        groupId: "home-server",
        category: "Home Server",
        tags: ["file", "storage", "read-only"],
        iconTone: "blue",
      },
      {
        id: "ssh-terminal",
        name: "SSH Terminal",
        url: null,
        description: "Akses SSH privat lewat Tailscale",
        badge: "Tailscale",
        status: "active",
        icon: Terminal,
        groupId: "home-server",
        category: "Home Server",
        tags: ["ssh", "private", "tailscale"],
        command: "ssh g19studio",
        action: "copy",
        iconTone: "cyan",
      },
    ],
  },
  {
    id: "monitoring",
    title: "Monitoring & Utilitas",
    category: "Monitoring",
    services: [
      {
        id: "uptime-kuma",
        name: "Uptime Kuma",
        url: "https://uptime.g19studio.my.id",
        description: "Pantau uptime & alert domain",
        badge: "HTTPS",
        status: "active",
        icon: Activity,
        groupId: "monitoring",
        category: "Monitoring",
        tags: ["uptime", "alert", "status"],
        iconTone: "cyan",
      },
      {
        id: "beszel",
        name: "Beszel",
        url: "https://beszel.g19studio.my.id",
        description: "Suhu CPU, RAM & disk MD101 + VPS",
        badge: "HTTPS",
        status: "active",
        icon: Cpu,
        groupId: "monitoring",
        category: "Monitoring",
        tags: ["cpu", "ram", "disk", "vps"],
        iconTone: "violet",
      },
      {
        id: "dozzle",
        name: "Dozzle",
        url: null,
        description: "Log container Docker real-time",
        badge: "Planned",
        status: "planned",
        icon: ScrollText,
        groupId: "monitoring",
        category: "Monitoring",
        tags: ["docker", "log", "container"],
        iconTone: "blue",
      },
      {
        id: "adguard-home",
        name: "AdGuard Home",
        url: null,
        description: "DNS blocker jaringan rumah",
        badge: "Planned",
        status: "planned",
        icon: ShieldCheck,
        groupId: "monitoring",
        category: "Monitoring",
        tags: ["dns", "blocker", "network"],
        iconTone: "rose",
      },
    ],
  },
  {
    id: "products",
    title: "VPS & Produk Aktif",
    category: "VPS & Produk",
    services: [
      {
        id: "waboo-app",
        name: "Waboo App",
        url: "https://app.waboo.my.id",
        description: "Dashboard WA blaster & scheduler",
        badge: "HTTPS",
        status: "active",
        icon: MessageSquare,
        groupId: "products",
        category: "VPS & Produk",
        tags: ["waboo", "whatsapp", "scheduler"],
        iconTone: "cyan",
      },
      {
        id: "waboo-web",
        name: "Waboo Web",
        url: "https://waboo.my.id",
        description: "Halaman utama Waboo",
        badge: "Publik",
        status: "active",
        icon: Globe,
        groupId: "products",
        category: "VPS & Produk",
        tags: ["waboo", "website", "public"],
      },
    ],
  },
  {
    id: "tools",
    title: "Akses Cepat / Konsol",
    category: "Tools",
    layout: "compact",
    services: [
      {
        id: "cloudflare-dashboard",
        name: "Cloudflare Dashboard",
        url: "https://dash.cloudflare.com",
        badge: "Konsol",
        status: "active",
        icon: Cloud,
        groupId: "tools",
        category: "Tools",
        tags: ["cloudflare", "dns", "cdn"],
      },
      {
        id: "zero-trust",
        name: "Zero Trust",
        url: "https://one.dash.cloudflare.com",
        badge: "Konsol",
        status: "active",
        icon: Lock,
        groupId: "tools",
        category: "Tools",
        tags: ["cloudflare", "security", "zero trust"],
        iconTone: "violet",
      },
      {
        id: "tailscale-admin",
        name: "Tailscale Admin",
        url: "https://login.tailscale.com/admin/machines",
        badge: "Konsol",
        status: "active",
        icon: Network,
        groupId: "tools",
        category: "Tools",
        tags: ["tailscale", "network", "private"],
        iconTone: "blue",
      },
      {
        id: "github",
        name: "GitHub",
        url: "https://github.com",
        badge: "Konsol",
        status: "active",
        icon: Github,
        groupId: "tools",
        category: "Tools",
        tags: ["code", "repository"],
      },
    ],
  },
];

// Tambahkan URL halaman status publik Uptime Kuma di sini setelah tersedia.
export const uptimeKumaPublicStatusUrl: string | null = null;

export function getServiceCounts(): ServiceCounts {
  return serviceGroups.reduce<ServiceCounts>(
    (counts, group) =>
      group.services.reduce<ServiceCounts>(
        (current, service) => {
          if (service.status === "active") current.active += 1;
          else current.planned += 1;
          return current;
        },
        counts,
      ),
    { active: 0, planned: 0 },
  );
}
