import { Suspense, useEffect } from "react";
import { applyRelatorio, getSkin } from "../utils/skin";
import {
  createBrowserRouter,
  createRoutesFromElements,
  Navigate,
  Outlet,
  Route,
  useLocation,
  RouterProvider,
} from "react-router-dom";
import PrivateRoute from "./PrivateRoute";
import AnalyticsTracker from "../components/AnalyticsTracker";
import ScrollToTop from "../components/ScrollToTop";
import lazyPage from "../utils/lazyPage";
import AppError from "../components/AppError";

import BlogHome from "../pages/Blog/BlogHome";
import Post from "../pages/Blog/Post";

// Admin e páginas secundárias em chunks separados — o leitor do blog não baixa
// editor (TipTap), datepicker etc. lazyPage recarrega se a aba ficou
// com a versão de antes de um deploy.
const PrivacyPolicy = lazyPage(() => import("../pages/Blog/PrivacyPolicy"));
const About = lazyPage(() => import("../pages/Blog/About"));
const Seasons = lazyPage(() => import("../pages/Blog/Seasons"));
const SeasonPage = lazyPage(() => import("../pages/Blog/SeasonPage"));
const ClusterPage = lazyPage(() => import("../pages/Blog/ClusterPage"));
const Favorites = lazyPage(() => import("../pages/Blog/Favorites"));
const PreDiagnostico = lazyPage(() => import("../pages/Blog/PreDiagnostico"));
const SuggestionsPage = lazyPage(() => import("../pages/Blog/Suggestions"));
const Unsubscribe = lazyPage(() => import("../pages/Blog/Unsubscribe"));
const Showcase = lazyPage(() => import("../pages/Admin/Showcase"));
const AdminComments = lazyPage(() => import("../pages/Admin/Comments"));
const Audiences = lazyPage(() => import("../pages/Admin/Audiences"));
const AdminSeasons = lazyPage(() => import("../pages/Admin/Seasons"));
const Security = lazyPage(() => import("../pages/Admin/Security"));
const Audit = lazyPage(() => import("../pages/Admin/Audit"));
const Features = lazyPage(() => import("../pages/Admin/Features"));
const AdminSuggestions = lazyPage(() => import("../pages/Admin/Suggestions"));
const AdminPolls = lazyPage(() => import("../pages/Admin/Polls"));
const StartHere = lazyPage(() => import("../pages/Admin/StartHere"));
const Cockpit = lazyPage(() => import("../pages/Admin/Cockpit"));
const CockpitExperiments = lazyPage(() => import("../pages/Admin/CockpitExperiments"));
const CockpitLinks = lazyPage(() => import("../pages/Admin/CockpitLinks"));
const CockpitAutomacoes = lazyPage(() => import("../pages/Admin/CockpitAutomacoes"));
const CockpitPlacar = lazyPage(() => import("../pages/Admin/CockpitPlacar"));
const ContentMap = lazyPage(() => import("../pages/Admin/ContentMap"));
const Login = lazyPage(() => import("../pages/Admin/Login"));
const ForgotPassword = lazyPage(() => import("../pages/Admin/ForgotPassword"));
const ResetPassword = lazyPage(() => import("../pages/Admin/ResetPassword"));
const Dashboard = lazyPage(() => import("../pages/Admin/Dashboard"));
const PostsList = lazyPage(() => import("../pages/Admin/PostsList"));
const CreatePost = lazyPage(() => import("../pages/Admin/CreatePost"));
const EditPost = lazyPage(() => import("../pages/Admin/EditPost"));
const SearchConsole = lazyPage(() => import("../pages/Admin/SearchConsole"));
const Trash = lazyPage(() => import("../pages/Admin/Trash"));
const Subscribers = lazyPage(() => import("../pages/Admin/Subscribers"));
const Campaigns = lazyPage(() => import("../pages/Admin/Campaigns"));
const CampaignEditor = lazyPage(() => import("../pages/Admin/CampaignEditor"));
const Calendar = lazyPage(() => import("../pages/Admin/Calendar"));
const Metrics = lazyPage(() => import("../pages/Admin/Metrics"));
const Performance = lazyPage(() => import("../pages/Admin/Performance"));

// Data router: permite useBlocker (aviso de alterações não salvas no editor)
function RootLayout() {
  const { pathname } = useLocation();
  // Relatório de campo no blog; o painel /admin segue com a paleta própria
  useEffect(() => applyRelatorio(getSkin(), pathname), [pathname]);
  return (
    <>
      <AnalyticsTracker />
      <ScrollToTop />
      <Suspense fallback={<div className="min-h-screen" />}>
        <Outlet />
      </Suspense>
    </>
  );
}

const router = createBrowserRouter(
  createRoutesFromElements(
      <Route element={<RootLayout />} errorElement={<AppError />}>
        {/* PUBLIC */}
        <Route path="/" element={<Navigate to="/blog" replace />} />
        <Route path="/blog" element={<BlogHome />} />
        <Route path="/blog/:slug" element={<Post />} />
        <Route path="/privacidade" element={<PrivacyPolicy />} />
        <Route path="/sobre" element={<About />} />
        <Route path="/seasons" element={<Seasons />} />
        <Route path="/seasons/:slug" element={<SeasonPage />} />
        <Route path="/temas/:slug" element={<ClusterPage />} />
        <Route path="/favoritos" element={<Favorites />} />
        <Route path="/pre-diagnostico" element={<PreDiagnostico />} />
        <Route path="/sugestoes" element={<SuggestionsPage />} />
        <Route path="/cancelar-inscricao" element={<Unsubscribe />} />
        <Route path="/admin/login" element={<Login />} />
        <Route path="/admin/forgot-password" element={<ForgotPassword />} />
        <Route path="/admin/reset-password" element={<ResetPassword />} />

        {/* ADMIN */}
        <Route
          path="/admin"
          element={
            <PrivateRoute>
              <Dashboard />
            </PrivateRoute>
          }
        />

        <Route
          path="/admin/posts"
          element={
            <PrivateRoute>
              <PostsList />
            </PrivateRoute>
          }
        />

        <Route
          path="/admin/create-post"
          element={
            <PrivateRoute>
              <CreatePost />
            </PrivateRoute>
          }
        />

        <Route
          path="/admin/posts/:id"
          element={
            <PrivateRoute>
              <EditPost />
            </PrivateRoute>
          }
        />

        <Route
          path="/admin/trash"
          element={
            <PrivateRoute>
              <Trash />
            </PrivateRoute>
          }
        />

        <Route
          path="/admin/subscribers"
          element={
            <PrivateRoute>
              <Subscribers />
            </PrivateRoute>
          }
        />

        <Route
          path="/admin/campaigns"
          element={
            <PrivateRoute>
              <Campaigns />
            </PrivateRoute>
          }
        />

        <Route
          path="/admin/campaigns/new"
          element={
            <PrivateRoute>
              <CampaignEditor />
            </PrivateRoute>
          }
        />

        <Route
          path="/admin/campaigns/:id"
          element={
            <PrivateRoute>
              <CampaignEditor />
            </PrivateRoute>
          }
        />

        <Route
          path="/admin/metrics"
          element={
            <PrivateRoute>
              <Metrics />
            </PrivateRoute>
          }
        />

        <Route
          path="/admin/desempenho"
          element={
            <PrivateRoute>
              <Performance />
            </PrivateRoute>
          }
        />

        <Route
          path="/admin/calendar"
          element={
            <PrivateRoute>
              <Calendar />
            </PrivateRoute>
          }
        />

        <Route
          path="/admin/seasons"
          element={
            <PrivateRoute>
              <AdminSeasons />
            </PrivateRoute>
          }
        />

        <Route
          path="/admin/showcase"
          element={
            <PrivateRoute>
              <Showcase />
            </PrivateRoute>
          }
        />

        <Route
          path="/admin/audiences"
          element={
            <PrivateRoute>
              <Audiences />
            </PrivateRoute>
          }
        />

        <Route
          path="/admin/comments"
          element={
            <PrivateRoute>
              <AdminComments />
            </PrivateRoute>
          }
        />

        <Route
          path="/admin/security"
          element={
            <PrivateRoute>
              <Security />
            </PrivateRoute>
          }
        />

        <Route
          path="/admin/auditoria"
          element={
            <PrivateRoute>
              <Audit />
            </PrivateRoute>
          }
        />

        <Route
          path="/admin/recursos"
          element={
            <PrivateRoute>
              <Features />
            </PrivateRoute>
          }
        />

        <Route
          path="/admin/sugestoes"
          element={
            <PrivateRoute>
              <AdminSuggestions />
            </PrivateRoute>
          }
        />

        <Route
          path="/admin/search-console"
          element={
            <PrivateRoute>
              <SearchConsole />
            </PrivateRoute>
          }
        />

        <Route
          path="/admin/enquetes"
          element={
            <PrivateRoute>
              <AdminPolls />
            </PrivateRoute>
          }
        />

        <Route
          path="/admin/mapa"
          element={
            <PrivateRoute>
              <ContentMap />
            </PrivateRoute>
          }
        />

        <Route
          path="/admin/comece-aqui"
          element={
            <PrivateRoute>
              <StartHere />
            </PrivateRoute>
          }
        />

        <Route
          path="/admin/cockpit"
          element={
            <PrivateRoute>
              <Cockpit />
            </PrivateRoute>
          }
        />

        <Route
          path="/admin/cockpit/automacoes"
          element={
            <PrivateRoute>
              <CockpitAutomacoes />
            </PrivateRoute>
          }
        />

        <Route
          path="/admin/cockpit/placar"
          element={
            <PrivateRoute>
              <CockpitPlacar />
            </PrivateRoute>
          }
        />

        <Route
          path="/admin/cockpit/experimentos"
          element={
            <PrivateRoute>
              <CockpitExperiments />
            </PrivateRoute>
          }
        />

        <Route
          path="/admin/cockpit/links"
          element={
            <PrivateRoute>
              <CockpitLinks />
            </PrivateRoute>
          }
        />

        <Route path="*" element={<Navigate to="/blog" replace />} />
      </Route>
  )
);

export default function AppRoutes() {
  return <RouterProvider router={router} />;
}
