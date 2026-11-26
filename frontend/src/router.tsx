import { createBrowserRouter } from "react-router";
import { RedirectIfLoggedIn, RequireRole } from "./auth/RequireRole";
import { PortalLayout } from "./components/layout/PortalLayout";
import { PublicLayout } from "./components/layout/PublicLayout";
import { Root } from "./components/layout/Root";
import { CampaignDetailPage } from "./features/public/CampaignDetailPage";
import { CampaignsPage } from "./features/public/CampaignsPage";
import { HomePage } from "./features/public/HomePage";
import { NotFoundPage } from "./features/public/NotFoundPage";

/**
 * Páginas públicas vão no bundle inicial; as áreas logadas e o login/cadastro são carregados sob demanda.
 */
export const router = createBrowserRouter([
  {
    element: <Root />,
    children: [
      {
        element: <PublicLayout />,
        children: [
          { path: "/", element: <HomePage /> },
          { path: "/campanhas", element: <CampaignsPage /> },
          { path: "/campanhas/:id", element: <CampaignDetailPage /> },
          { path: "*", element: <NotFoundPage /> },
        ],
      },
      {
        element: <RedirectIfLoggedIn />,
        children: [
          { path: "/entrar", lazy: () => import("./features/auth/LoginPage").then((m) => ({ Component: m.LoginPage })) },
          { path: "/cadastro", lazy: () => import("./features/auth/SignupPage").then((m) => ({ Component: m.SignupPage })) },
        ],
      },
      {
        element: <RequireRole perfil="Doador" />,
        children: [
          {
            path: "/doador",
            element: <PortalLayout perfil="Doador" />,
            children: [
              { index: true, lazy: () => import("./features/donor/DonorDashboardPage").then((m) => ({ Component: m.DonorDashboardPage })) },
              { path: "doacoes", lazy: () => import("./features/donor/DonationsPage").then((m) => ({ Component: m.DonationsPage })) },
              { path: "doacoes/nova", lazy: () => import("./features/donor/DonationFormPage").then((m) => ({ Component: m.DonationFormPage })) },
              { path: "doacoes/:id", lazy: () => import("./features/donor/DonationDetailPage").then((m) => ({ Component: m.DonationDetailPage })) },
              { path: "doacoes/:id/editar", lazy: () => import("./features/donor/DonationFormPage").then((m) => ({ Component: m.DonationFormPage })) },
              { path: "campanhas/:id/apoiar", lazy: () => import("./features/donor/SupportCampaignPage").then((m) => ({ Component: m.SupportCampaignPage })) },
              { path: "notificacoes", lazy: () => import("./features/shared/NotificationsPage").then((m) => ({ Component: m.NotificationsPage })) },
              { path: "perfil", lazy: () => import("./features/shared/ProfilePage").then((m) => ({ Component: m.ProfilePage })) },
            ],
          },
        ],
      },
      {
        element: <RequireRole perfil="Organizacao" />,
        children: [
          {
            path: "/organizacao",
            element: <PortalLayout perfil="Organizacao" />,
            children: [
              { index: true, lazy: () => import("./features/organization/OrgDashboardPage").then((m) => ({ Component: m.OrgDashboardPage })) },
              { path: "cadastro", lazy: () => import("./features/organization/OrgRegistrationPage").then((m) => ({ Component: m.OrgRegistrationPage })) },
              { path: "doacoes", lazy: () => import("./features/organization/ReceivedDonationsPage").then((m) => ({ Component: m.ReceivedDonationsPage })) },
              { path: "doacoes/:id", lazy: () => import("./features/donor/DonationDetailPage").then((m) => ({ Component: m.DonationDetailPage })) },
              { path: "campanhas", lazy: () => import("./features/organization/OrgCampaignsPage").then((m) => ({ Component: m.OrgCampaignsPage })) },
              { path: "campanhas/nova", lazy: () => import("./features/organization/CampaignFormPage").then((m) => ({ Component: m.CampaignFormPage })) },
              { path: "campanhas/:id/editar", lazy: () => import("./features/organization/CampaignFormPage").then((m) => ({ Component: m.CampaignFormPage })) },
              { path: "notificacoes", lazy: () => import("./features/shared/NotificationsPage").then((m) => ({ Component: m.NotificationsPage })) },
              { path: "perfil", lazy: () => import("./features/shared/ProfilePage").then((m) => ({ Component: m.ProfilePage })) },
            ],
          },
        ],
      },
      {
        element: <RequireRole perfil="Administrador" />,
        children: [
          {
            path: "/admin",
            element: <PortalLayout perfil="Administrador" />,
            children: [
              { index: true, lazy: () => import("./features/admin/AdminVerificationPage").then((m) => ({ Component: m.AdminVerificationPage })) },
              { path: "organizacoes", lazy: () => import("./features/admin/AdminOrganizationsPage").then((m) => ({ Component: m.AdminOrganizationsPage })) },
              { path: "usuarios", lazy: () => import("./features/admin/AdminUsersPage").then((m) => ({ Component: m.AdminUsersPage })) },
              { path: "doacoes", lazy: () => import("./features/admin/AdminDonationsPage").then((m) => ({ Component: m.AdminDonationsPage })) },
              { path: "doacoes/:id", lazy: () => import("./features/donor/DonationDetailPage").then((m) => ({ Component: m.DonationDetailPage })) },
              { path: "campanhas", lazy: () => import("./features/admin/AdminCampaignsPage").then((m) => ({ Component: m.AdminCampaignsPage })) },
              { path: "perfil", lazy: () => import("./features/shared/ProfilePage").then((m) => ({ Component: m.ProfilePage })) },
            ],
          },
        ],
      },
    ],
  },
]);
