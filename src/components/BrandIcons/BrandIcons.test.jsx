import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { Facebook, Github, Linkedin } from ".";

afterEach(cleanup);

// lucide-react 1.x tirou os ícones de marca: os nossos precisam seguir
// aceitando size e className como qualquer ícone do lucide
describe("ícones de marca", () => {
  it.each([
    ["Linkedin", Linkedin],
    ["Github", Github],
    ["Facebook", Facebook],
  ])("%s renderiza um svg com tamanho e classe", (_nome, Icon) => {
    const { container } = render(<Icon size={18} className="text-[#0a66c2]" />);
    const svg = container.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg.getAttribute("width")).toBe("18");
    expect(svg.getAttribute("class")).toContain("text-[#0a66c2]");
    expect(svg.querySelectorAll("path, rect, circle").length).toBeGreaterThan(0);
  });
});
