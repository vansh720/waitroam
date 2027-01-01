import { createBrowserRouter, Outlet } from 'react-router';
import { StaffLayout } from '@/app/StaffLayout';
import { LanguageProvider } from '@/i18n/language';
import { BoardPage } from '@/pages/BoardPage';
import { ErrorPage } from '@/pages/ErrorPage';
import { HomePage } from '@/pages/HomePage';
import { LoginPage } from '@/pages/LoginPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { JoinPage } from '@/pages/patient/JoinPage';
import { TokenPage } from '@/pages/patient/TokenPage';
import { StaffHomePage } from '@/pages/StaffHomePage';

/** Shown for a moment when one of the pages that load on their own is opened directly. */
const loading = (
  <p role="status" className="grid min-h-dvh place-items-center text-lg text-mute">
    Opening
  </p>
);

export const router = createBrowserRouter([
  {
    errorElement: <ErrorPage />,
    hydrateFallbackElement: loading,
    children: [
      { path: '/', element: <HomePage /> },
      {
        element: (
          <LanguageProvider>
            <Outlet />
          </LanguageProvider>
        ),
        children: [
          // Short paths keep the QR code simple and easy to scan.
          { path: '/c/:slug', element: <JoinPage /> },
          { path: '/t/:publicId', element: <TokenPage /> },
        ],
      },
      { path: '/tv/:slug', element: <BoardPage /> },
      { path: '/login', element: <LoginPage /> },
      {
        path: '/start',
        lazy: async () => ({ Component: (await import('@/pages/SetUpPage')).SetUpPage }),
      },
      {
        path: '/staff',
        element: <StaffLayout />,
        children: [
          { index: true, element: <StaffHomePage /> },
          // Loaded when they are opened, so they do not slow down a patient's first visit.
          {
            path: 'analytics',
            lazy: async () => ({
              Component: (await import('@/pages/AnalyticsPage')).AnalyticsPage,
            }),
          },
          {
            path: 'poster',
            lazy: async () => ({ Component: (await import('@/pages/PosterPage')).PosterPage }),
          },
          {
            path: 'settings',
            lazy: async () => ({ Component: (await import('@/pages/SettingsPage')).SettingsPage }),
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
