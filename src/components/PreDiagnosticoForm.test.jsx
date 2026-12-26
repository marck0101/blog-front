import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

vi.mock("../utils/analytics", async (importOriginal) => ({ ...(await importOriginal()), trackEvent: vi.fn() }));
vi.mock("../services/leads.service", () => ({ default: { preDiagnostico: vi.fn() } }));

import { trackEvent } from "../utils/analytics";
import LeadsService from "../services/leads.service";
import PreDiagnosticoForm from "./PreDiagnosticoForm";
import { contatoValido, safeRef } from "../utils/preDiagnosticoForm";

// Dados fictícios de teste
const renderForm = (props = {}) =>
  render(
    <MemoryRouter>
      <PreDiagnosticoForm {...props} />
    </MemoryRouter>,
  );

const fill = ({ negocio = "padaria-teste.example", cidade = "Cidade Teste", contato = "pessoa@exemplo.test", mensagem = "" } = {}) => {
  fireEvent.change(screen.getByLabelText(/Site ou nome do negócio/), { target: { value: negocio } });
  fireEvent.change(screen.getByLabelText(/^Cidade/), { target: { value: cidade } });
  fireEvent.change(screen.getByLabelText(/Seu e-mail ou WhatsApp/), { target: { value: contato } });
  if (mensagem) fireEvent.change(screen.getByLabelText(/Quer contar algo antes/), { target: { value: mensagem } });
};
const submit = () => fireEvent.click(screen.getByRole("button", { name: "Enviar pedido" }));
const leadEvents = () => trackEvent.mock.calls.filter(([name]) => name === "generate_lead");

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
  sessionStorage.setItem(
    "landing-attribution",
    JSON.stringify({ landingPath: "/blog/post-teste", referrer: "google.com", utmSource: "lp", utmMedium: "referral", utmCampaign: "pre" }),
  );
  window.history.pushState({}, "", "/pre-diagnostico?utm_source=lp&ref=lp");
});
afterEach(cleanup);

describe("PreDiagnosticoForm", () => {
  it("sucesso: envia com a origem, dispara generate_lead uma vez sem o contato e mostra o que acontece depois", async () => {
    LeadsService.preDiagnostico.mockResolvedValue({ ok: true });
    renderForm({ origin: "/blog/post-teste", refParam: "LP" });
    fill({ mensagem: "  Quero entender o site.  " });
    submit();

    await screen.findByText("Pedido recebido.");
    expect(screen.getByText(/relatório curto em PDF pelo contato que você deixou/)).toBeTruthy();

    expect(LeadsService.preDiagnostico).toHaveBeenCalledTimes(1);
    expect(LeadsService.preDiagnostico).toHaveBeenCalledWith({
      negocio: "padaria-teste.example",
      cidade: "Cidade Teste",
      contato: "pessoa@exemplo.test",
      mensagem: "Quero entender o site.",
      website: undefined,
      source: {
        landingPath: "/blog/post-teste",
        referrer: "google.com",
        utmSource: "lp",
        utmMedium: "referral",
        utmCampaign: "pre",
        path: "/pre-diagnostico",
        ref: "lp",
        from: "/blog/post-teste",
      },
    });

    expect(leadEvents()).toHaveLength(1);
    const [, params, extra] = leadEvents()[0];
    expect(params).toEqual({
      lead_source: "pre-diagnostico",
      form_location: "pre_diagnostico",
      origin_path: "/blog/post-teste",
      ref: "lp",
      utm_source: "lp",
    });
    expect(extra).toEqual({ pixel: "Lead", pixelParams: { content_name: "pre-diagnostico" } });
    // Nada do que a pessoa escreveu vai para o evento
    expect(JSON.stringify(trackEvent.mock.calls)).not.toMatch(/exemplo\.test|padaria|Cidade Teste/);
  });

  it("erro da API: mostra a mensagem, oferece o WhatsApp e não dispara o evento", async () => {
    LeadsService.preDiagnostico.mockRejectedValue({ response: { status: 429, data: { error: "Muitas tentativas. Tente de novo em alguns minutos." } } });
    const onWhatsapp = vi.fn();
    renderForm({ whatsappHref: "https://wa.me/5500000000000?text=oi", onWhatsapp });
    fill();
    submit();

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Muitas tentativas.");
    const link = screen.getByRole("link", { name: /WhatsApp/ });
    expect(link.getAttribute("href")).toBe("https://wa.me/5500000000000?text=oi");
    link.addEventListener("click", (e) => e.preventDefault());
    fireEvent.click(link);
    expect(onWhatsapp).toHaveBeenCalledTimes(1);
    expect(leadEvents()).toHaveLength(0);
    // Os dados continuam no formulário para tentar de novo
    expect(screen.getByLabelText(/^Cidade/).value).toBe("Cidade Teste");
  });

  it("erro sem resposta da API (rede) também mostra a mensagem padrão", async () => {
    LeadsService.preDiagnostico.mockRejectedValue(new Error("Network Error"));
    renderForm();
    fill();
    submit();
    expect((await screen.findByRole("alert")).textContent).toContain("Não consegui enviar agora.");
    expect(leadEvents()).toHaveLength(0);
  });

  it("validação: campo faltando ou contato inválido não envia", async () => {
    renderForm();
    submit();
    expect((await screen.findByRole("alert")).textContent).toContain("Preencha o site ou nome do negócio");

    fill({ contato: "meu contato" });
    submit();
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("WhatsApp com DDD"));
    expect(LeadsService.preDiagnostico).not.toHaveBeenCalled();
    expect(leadEvents()).toHaveLength(0);
  });

  it("aceita WhatsApp com DDD como contato", async () => {
    LeadsService.preDiagnostico.mockResolvedValue({ ok: true });
    renderForm();
    fill({ contato: "(55) 99999-0000" });
    submit();
    await screen.findByText("Pedido recebido.");
    expect(LeadsService.preDiagnostico.mock.calls[0][0].contato).toBe("(55) 99999-0000");
  });

  it("diz para que os dados servem e leva à política de privacidade", () => {
    renderForm();
    expect(screen.getByText(/Uso esses dados só para responder ao seu pedido/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "política de privacidade" }).getAttribute("href")).toBe("/privacidade");
  });
});

describe("contatoValido e safeRef", () => {
  it("contato", () => {
    expect(contatoValido("pessoa@exemplo.test")).toBe(true);
    expect(contatoValido("(55) 99999-0000")).toBe(true);
    expect(contatoValido("+55 55 99999 0000")).toBe(true);
    expect(contatoValido("pessoa@")).toBe(false);
    expect(contatoValido("9999-0000")).toBe(false);
    expect(contatoValido("whats 55999990000")).toBe(false);
  });
  it("ref", () => {
    expect(safeRef("LP")).toBe("lp");
    expect(safeRef("lp<script>")).toBe("");
    expect(safeRef(null)).toBe("");
  });
});
