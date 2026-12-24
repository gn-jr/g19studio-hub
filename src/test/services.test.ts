import { describe, expect, it } from "vitest";

import { getServiceCounts, initialStatusMode, serviceGroups } from "@/config/services";

describe("G19 Hub service index", () => {
  it("starts in manual mode to avoid implying network health", () => {
    expect(initialStatusMode).toBe("manual");
  });

  it("counts every active and planned shortcut from the shared service config", () => {
    expect(getServiceCounts()).toEqual({ active: 9, planned: 4 });
  });

  it("keeps planned services without URLs so they cannot open accidentally", () => {
    const plannedServices = serviceGroups.flatMap((group) => group.services).filter((service) => service.status === "planned");

    expect(plannedServices).toHaveLength(4);
    expect(plannedServices.every((service) => service.url === null)).toBe(true);
  });
});