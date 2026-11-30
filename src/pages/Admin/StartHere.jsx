import { Link } from "react-router-dom";
import SEO from "../../components/SEO";
import Header from "../../components/Header";
import PageHelp from "../../components/Admin/PageHelp";
import { ADMIN_GROUPS_CONFIG, ADMIN_PAGES, POST_PATH_STEPS } from "../../config/adminPages";

export default function StartHere() {
  return (
    <>
      <SEO robots="noindex, nofollow" />
      <Header />
      <main className="admin-content max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8 text-gray-900 dark:text-gray-100">
        <div>
          <h1 className="text-2xl font-bold">
            Comece aqui <PageHelp page="startHere" />
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-300 mt-1">
            O mapa do painel em quatro grupos e o caminho que um post faz até dar resultado.
          </p>
        </div>

        <section aria-labelledby="mapa-admin" className="space-y-4">
          <h2 id="mapa-admin" className="text-lg font-semibold">
            O mapa do painel
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {ADMIN_GROUPS_CONFIG.map((group) => (
              <section key={group.label} aria-label={group.label} className="rounded-lg border p-4">
                <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2">
                  {group.label}
                </h3>
                <ul className="space-y-2">
                  {group.keys.map((key) => {
                    const page = ADMIN_PAGES[key];
                    return (
                      <li key={key}>
                        <Link to={page.to} className="font-medium text-blue-600 dark:text-blue-400 hover:underline">
                          {page.label}
                        </Link>
                        <span className="block text-sm text-gray-600 dark:text-gray-300">{page.description}</span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        </section>

        <section aria-labelledby="caminho-post" className="space-y-3">
          <h2 id="caminho-post" className="text-lg font-semibold">
            O caminho de um post
          </h2>
          <ol className="space-y-2">
            {POST_PATH_STEPS.map((step, i) => (
              <li key={step.title} className="flex gap-3">
                <span
                  aria-hidden="true"
                  className="shrink-0 w-6 h-6 rounded-full bg-gray-100 dark:bg-gray-800 text-xs font-semibold flex items-center justify-center"
                >
                  {i + 1}
                </span>
                <span>
                  <strong>{step.title}.</strong> {step.text}
                </span>
              </li>
            ))}
          </ol>
        </section>
      </main>
    </>
  );
}
