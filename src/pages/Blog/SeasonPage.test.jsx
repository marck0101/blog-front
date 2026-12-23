import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";

vi.mock("../../layouts/BlogLayout", () => ({ default: ({ children }) => <div>{children}</div> }));
vi.mock("../../components/SEO", () => ({ default: () => null }));
vi.mock("../../components/SubscribeForm", () => ({ default: () => null }));
vi.mock("../../services/seasons.service", () => ({
  default: {
    getPublicOne: vi.fn().mockResolvedValue({
      season: { slug: "midia-paga-na-pratica", title: "Mídia paga na prática", description: "Do processo à medição." },
      posts: [{ _id: "1", slug: "post-um", title: "Post um", readingMinutes: 5 }],
    }),
  },
}));

import SeasonPage from "./SeasonPage";

afterEach(cleanup);

const renderPage = () =>
  render(
    <HelmetProvider>
      <MemoryRouter initialEntries={["/seasons/midia-paga-na-pratica"]}>
        <Routes>
          <Route path="/seasons/:slug" element={<SeasonPage />} />
        </Routes>
      </MemoryRouter>
    </HelmetProvider>,
  );

describe("SeasonPage · links internos", () => {
  it("tem um link de conteúdo, fora do nav, para a lista de seasons", async () => {
    renderPage();
    const link = await screen.findByRole("link", { name: "Ver todas as seasons →" });
    expect(link.getAttribute("href")).toBe("/seasons");
    expect(link.closest("nav")).toBeNull();
  });
});
