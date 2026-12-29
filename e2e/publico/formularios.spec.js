import { expect, test } from "../fixtures/publico.mjs";
import { CATEGORIAS, LEITOR, POST, SEASON } from "../fixtures/dados.mjs";

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => localStorage.setItem("cookiesAccepted", "essential"));
});

test.afterEach(async ({ api, externos }) => {
  expect(api.semMock).toEqual([]);
  expect(externos.requisicoes).toEqual([]);
});

test.describe("comentário", () => {
  test("leitor logado envia, o app manda o corpo certo e mostra o aviso de aprovação", async ({ page, api }) => {
    await page.goto(`/blog/${POST.slug}`);
    await expect(page.getByText(`Comentando como`)).toContainText(LEITOR.name);

    const enviar = page.getByRole("button", { name: "Enviar comentário" });
    await expect(enviar).toBeDisabled(); // comentário vazio não envia
    await page.getByLabel("Seu comentário").fill("  Muito bom, obrigada!  ");
    await enviar.click();

    await expect(page.getByRole("status").filter({ hasText: "Recebido! Seu comentário aparece para todos depois de aprovado." })).toBeVisible();
    await expect(page.getByLabel("Seu comentário")).toHaveValue("");

    const envios = api.doMetodo("POST", `/comments/post/${POST._id}`);
    expect(envios).toHaveLength(1);
    expect(envios[0].corpo).toEqual({ body: "Muito bom, obrigada!", parentId: null });
  });

  test("erro da API aparece para o leitor e não esvazia o texto", async ({ page, api }) => {
    api.respostas[`POST /comments/post/${POST._id}`] = { status: 429, body: { error: "Muitos comentários. Aguarde um pouco." } };
    await page.goto(`/blog/${POST.slug}`);
    await page.getByLabel("Seu comentário").fill("Meu comentário");
    await page.getByRole("button", { name: "Enviar comentário" }).click();
    const aviso = page.locator("p[role=status]");
    await expect(aviso).toContainText("Muitos comentários. Aguarde um pouco.");
    await expect(aviso).not.toContainText("Recebido!");
    await expect(page.getByLabel("Seu comentário")).toHaveValue("Meu comentário");
  });

  test("sem login, pede para entrar com o Google e não mostra o campo", async ({ page, api }) => {
    api.leitor = null;
    await page.goto(`/blog/${POST.slug}`);
    await expect(page.getByRole("button", { name: "Entrar com Google" })).toBeVisible();
    await expect(page.getByLabel("Seu comentário")).toHaveCount(0);
  });
});

test.describe("newsletter", () => {
  test("formulário compacto do post: assina com todos os temas e mostra a confirmação", async ({ page, api }) => {
    await page.goto(`/blog/${POST.slug}`);
    const fim = page.getByTestId("newsletter-fim");
    const email = fim.getByLabel("Seu email");
    await email.scrollIntoViewIfNeeded();
    await email.fill("leitora@exemplo.test");
    await expect(fim.getByRole("button", { name: "Assinar" })).toBeEnabled();
    await fim.getByRole("button", { name: "Assinar" }).click();

    await expect(fim.getByText("Inscrição realizada! Obrigado por assinar.")).toBeVisible();

    const envios = api.doMetodo("POST", "/subscribers");
    expect(envios).toHaveLength(1);
    expect(envios[0].corpo).toMatchObject({
      email: "leitora@exemplo.test",
      categories: CATEGORIAS.map((c) => c.slug),
      source: { location: "post", path: `/blog/${POST.slug}`, post: POST.slug },
    });
    expect(envios[0].corpo.name).toBeUndefined();
  });

  test("post: caixa logo depois da resposta direta, com a promessa, vai com location post_topo", async ({ page, api }) => {
    await page.goto(`/blog/${POST.slug}`);
    const topo = page.getByTestId("newsletter-topo");
    await expect(topo.getByRole("heading", { name: "Receba o próximo artigo por e-mail" })).toBeVisible();
    await expect(topo.getByText("1 e-mail por semana", { exact: false })).toBeVisible();
    // Fica antes do texto do post (a primeira caixa não pode depender de rolar até o meio)
    const yTopo = (await topo.boundingBox()).y;
    const yTexto = (await page.locator(".post-content").boundingBox()).y;
    expect(yTopo).toBeLessThan(yTexto);

    await topo.getByLabel("Seu email").fill("leitora@exemplo.test");
    await topo.getByRole("button", { name: "Assinar" }).click();
    await expect(topo.getByText("Inscrição realizada! Obrigado por assinar.")).toBeVisible();
    const [envio] = api.doMetodo("POST", "/subscribers");
    expect(envio.corpo).toMatchObject({ email: "leitora@exemplo.test", source: { location: "post_topo", path: `/blog/${POST.slug}`, post: POST.slug } });
  });

  test("post: quem já assina não ganha a caixa do topo", async ({ page, context }) => {
    await context.addInitScript(() => localStorage.setItem("mk_newsletter_assinante", "2026-12-20"));
    await page.goto(`/blog/${POST.slug}`);
    await expect(page.locator(".post-content")).toBeVisible();
    await expect(page.getByTestId("newsletter-topo")).toHaveCount(0);
  });

  test("e-mail com erro de digitação avisa o que conferir e não envia", async ({ page, api }) => {
    await page.goto(`/blog/${POST.slug}`);
    const topo = page.getByTestId("newsletter-topo");
    await topo.getByLabel("Seu email").fill("leitora@exemplo");
    await topo.getByRole("button", { name: "Assinar" }).click();
    await expect(topo.getByRole("alert")).toContainText("Confira o e-mail");
    expect(api.doMetodo("POST", "/subscribers")).toHaveLength(0);
  });

  // Achado 5 (decisão do Marcos, 29/12/2026): no fim da home, dos temas e das seasons, a caixa
  // é a compacta, só com e-mail e com a promessa; "Escolher temas" ainda abre a escolha
  for (const [pagina, url, location] of [
    ["home", "/blog", "home"],
    ["tema", "/temas/medicao", "tema"],
    ["season", `/seasons/${SEASON.slug}`, "season"],
    ["hub de seasons", "/seasons", "seasons"],
  ]) {
    test(`fim da página (${pagina}): caixa compacta só com e-mail, assina com todos os temas`, async ({ page, api }) => {
      await page.goto(url);
      const caixa = page.locator("section#assinar");
      await caixa.scrollIntoViewIfNeeded();
      await expect(caixa.getByRole("heading", { name: "Receba os próximos artigos por e-mail" })).toBeVisible();
      await expect(caixa.getByText("1 e-mail por semana", { exact: false })).toBeVisible();
      await expect(caixa.getByPlaceholder("Seu nome (opcional)")).toHaveCount(0);
      await expect(caixa.locator("input[type=checkbox]")).toHaveCount(0);
      await expect(caixa.locator("input:not([type=checkbox])")).toHaveCount(1);

      await caixa.getByLabel("Seu email").fill("leitora@exemplo.test");
      await caixa.getByRole("button", { name: "Assinar" }).click();
      await expect(caixa.getByText("Inscrição realizada! Obrigado por assinar.")).toBeVisible();
      const [envio] = api.doMetodo("POST", "/subscribers");
      expect(envio.corpo).toMatchObject({ email: "leitora@exemplo.test", categories: CATEGORIAS.map((c) => c.slug), source: { location, path: url } });
      expect(envio.corpo.name).toBeUndefined();
    });
  }

  test("fim do tema: quem já assina vê só a linha de agradecimento, sem caixa", async ({ page, context }) => {
    await context.addInitScript(() => localStorage.setItem("mk_newsletter_assinante", "2026-12-20"));
    await page.goto("/temas/medicao");
    await expect(page.getByTestId("newsletter-ja-assina")).toBeVisible();
    await expect(page.locator("section#assinar").getByLabel("Seu email")).toHaveCount(0);
  });

  test("fim do tema: \"Escolher temas\" abre a escolha e envia só os marcados", async ({ page, api }) => {
    await page.goto("/temas/medicao");
    const caixa = page.locator("section#assinar");
    await caixa.getByRole("button", { name: "Escolher temas" }).click();
    await page.getByPlaceholder("Seu nome (opcional)").fill("Leitora");
    await page.getByPlaceholder("seu@email.com").fill("leitora@exemplo.test");
    await page.locator("#assinar").getByText("Tecnologia", { exact: true }).click(); // desmarca
    await page.locator("#assinar").getByRole("button", { name: "Assinar" }).click();
    await expect(page.getByText("Inscrição realizada! Obrigado por assinar.")).toBeVisible();

    const [envio] = api.doMetodo("POST", "/subscribers");
    expect(envio.corpo).toMatchObject({ name: "Leitora", email: "leitora@exemplo.test", categories: ["negocios"], source: { location: "tema", path: "/temas/medicao" } });
  });

  // Achado 6: no post, o "Assinar" do cabeçalho leva à caixa do topo, não à do fim
  test("post: o Assinar do cabeçalho leva à caixa do topo (#assinar-post-topo)", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`/blog/${POST.slug}`);
    const link = page.locator("header a", { hasText: /^Assinar$/ });
    await expect(link).toHaveAttribute("href", "#assinar-post-topo");
    await link.click();
    await expect(page).toHaveURL(/#assinar-post-topo$/);
    await expect(page.locator("section#assinar-post-topo").getByLabel("Seu email")).toBeInViewport();
  });

  test("post, celular: o Assinar newsletter do menu também leva à caixa do topo", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/blog/${POST.slug}`);
    await page.getByRole("button", { name: /menu/i }).first().click();
    await expect(page.getByRole("link", { name: "Assinar newsletter" }).first()).toHaveAttribute("href", "#assinar-post-topo");
  });

  test("post, quem já assina: o Assinar do cabeçalho vai para #assinar (não há caixa do topo)", async ({ page, context }) => {
    await context.addInitScript(() => localStorage.setItem("mk_newsletter_assinante", "2026-12-20"));
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`/blog/${POST.slug}`);
    await expect(page.locator("header a", { hasText: /^Assinar$/ })).toHaveAttribute("href", "#assinar");
  });

  test("fora do post (tema): o Assinar do cabeçalho segue para #assinar", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/temas/medicao");
    await expect(page.locator("header a", { hasText: /^Assinar$/ })).toHaveAttribute("href", "#assinar");
  });

  for (const largura of [390, 1280]) {
    test(`home: inscrição no topo aparece sem rolar (${largura} px) e vai com location home_topo`, async ({ page, api }) => {
      await page.setViewportSize({ width: largura, height: largura < 768 ? 844 : 800 });
      await page.goto("/blog");
      // D6 (26/12/2026): texto do topo, opção A
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tráfego pago, dados e código, medidos de ponta a ponta.");
      await expect(page.getByText("O que eu testo em campanhas e sites, com os números, as fontes e o que não deu certo.", { exact: false })).toBeVisible();
      const topo = page.getByTestId("home-topo-inscricao");
      const email = topo.getByLabel("Seu email");
      await expect(email).toBeInViewport();
      await expect(topo.getByRole("button", { name: "Assinar" })).toBeInViewport();
      // A caixa do fim continua, com a âncora do link "Assinar" do cabeçalho
      await expect(page.locator("section#assinar")).toHaveCount(1);
      await expect(page.locator("section#assinar-topo")).toHaveCount(1);

      await email.fill("leitora@exemplo.test");
      await topo.getByRole("button", { name: "Assinar" }).click();
      await expect(topo.getByText("Inscrição realizada! Obrigado por assinar.")).toBeVisible();
      const [envio] = api.doMetodo("POST", "/subscribers");
      expect(envio.corpo).toMatchObject({ email: "leitora@exemplo.test", source: { location: "home_topo", path: "/blog" } });
    });
  }

  test("email já inscrito (409) avisa sem mostrar sucesso", async ({ page, api }) => {
    api.respostas["POST /subscribers"] = { status: 409, body: { error: "duplicado" } };
    await page.goto("/temas/medicao");
    await page.getByPlaceholder("seu@email.com").fill("leitora@exemplo.test");
    await page.getByRole("button", { name: "Assinar" }).click();
    await expect(page.getByText("Você já está inscrito com este email.")).toBeVisible();
    await expect(page.getByText("Inscrição realizada!")).toHaveCount(0);
  });
});

test.describe("pré-diagnóstico", () => {
  test("formulário curto envia com a origem (?ref=lp e ?de=) e mostra o que acontece depois", async ({ page, api }) => {
    await page.goto("/pre-diagnostico?ref=lp&de=/blog/" + POST.slug + "&utm_source=lp&utm_medium=referral");
    // WhatsApp continua sendo a primeira opção da página
    await expect(page.locator("main a").first()).toContainText("Pedir pelo WhatsApp");

    await page.getByLabel("Site ou nome do negócio").fill("loja-teste.example");
    await page.getByLabel("Cidade").fill("Cidade Teste");
    await page.getByLabel("Seu e-mail ou WhatsApp").fill("(55) 99999-0000");
    await page.getByRole("button", { name: "Enviar pedido" }).click();

    await expect(page.getByRole("status").filter({ hasText: "Pedido recebido." })).toBeVisible();

    const envios = api.doMetodo("POST", "/leads/pre-diagnostico");
    expect(envios).toHaveLength(1);
    expect(envios[0].corpo).toMatchObject({
      negocio: "loja-teste.example",
      cidade: "Cidade Teste",
      contato: "(55) 99999-0000",
      source: { path: "/pre-diagnostico", ref: "lp", from: `/blog/${POST.slug}`, utmSource: "lp", utmMedium: "referral" },
    });
  });

  test("erro da API mostra a mensagem e o WhatsApp como saída", async ({ page, api }) => {
    api.respostas["POST /leads/pre-diagnostico"] = { status: 429, body: { error: "Muitas tentativas. Tente de novo em alguns minutos." } };
    await page.goto("/pre-diagnostico");
    await page.getByLabel("Site ou nome do negócio").fill("loja-teste.example");
    await page.getByLabel("Cidade").fill("Cidade Teste");
    await page.getByLabel("Seu e-mail ou WhatsApp").fill("pessoa@exemplo.test");
    await page.getByRole("button", { name: "Enviar pedido" }).click();
    const alerta = page.getByRole("alert");
    await expect(alerta).toContainText("Muitas tentativas.");
    await expect(alerta.getByRole("link", { name: /WhatsApp/ })).toHaveAttribute("href", /^https:\/\/wa\.me\//);
    await expect(page.getByText("Pedido recebido.")).toHaveCount(0);
  });
});
