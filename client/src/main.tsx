import { QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { router } from '@/app/router';
import { SlowNote } from '@/components/SlowNote';
import { startServiceWorker } from '@/lib/pwa';
import { queryClient } from '@/lib/query-client';
import '@/styles/index.css';

// After a release, an open page asks for files that are gone. Loading it again gets the new ones.
// A page that has only just loaded has another problem, and would do this again and again.
window.addEventListener('vite:preloadError', () => {
  if (performance.now() > 10_000) window.location.reload();
});

startServiceWorker((url) => void router.navigate(url));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <SlowNote />
    </QueryClientProvider>
  </StrictMode>,
);
