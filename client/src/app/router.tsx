import { createBrowserRouter, Outlet } from 'react-router';
import { StaffLayout } from '@/app/StaffLayout';
import { LanguageProvider } from '@/i18n/language';
import { BoardPage } from '@/pages/BoardPage';
import { HomePage } from '@/pages/HomePage';
import { LoginPage } from '@/pages/LoginPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { JoinPage } from '@/pages/patient/JoinPage';
import { TokenPage } from '@/pages/patient/TokenPage';
import { StaffHomePage } from '@/pages/StaffHomePage';

export const router = createBrowserRouter([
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
    path: '/staff',
    element: <StaffLayout />,
    children: [{ index: true, element: <StaffHomePage /> }],
  },
  { path: '*', element: <NotFoundPage /> },
]);
