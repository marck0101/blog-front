import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("./api", () => ({ default: { get: vi.fn().mockResolvedValue({ data: {} }) } }));

import api from "./api";
import MetricsService, { METRICS_TIMEOUT_MS } from "./metrics.service";

describe("MetricsService: limite de tempo", () => {
  afterEach(() => vi.clearAllMocks());

  it("overview e engagement têm timeout; as outras chamadas seguem o padrão", async () => {
    await MetricsService.overview(30);
    await MetricsService.engagement(30);
    await MetricsService.content({ days: 30 });
    await MetricsService.campaign("abc");
    const [overview, engagement, content, campaign] = api.get.mock.calls;
    expect(overview[1].timeout).toBe(METRICS_TIMEOUT_MS);
    expect(engagement[1].timeout).toBe(METRICS_TIMEOUT_MS);
    expect(content[1].timeout).toBeUndefined();
    expect(campaign[1]).toBeUndefined();
  });
});
