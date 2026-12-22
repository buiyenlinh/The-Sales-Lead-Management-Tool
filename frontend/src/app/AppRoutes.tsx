import { Route, Routes } from 'react-router-dom';
import AppLayout from '@/app/AppLayout';
import LeadDetailsPage from '@/features/leads/pages/LeadDetailsPage';
import InboxPage from '@/features/leads/pages/InboxPage';
import NotFoundPage from '@/features/leads/pages/NotFoundPage';
import { ToastProvider } from '@/components/ui/toast';

const AppRoutes = () => {
  return (
    <ToastProvider>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<InboxPage />} />
          <Route path="leads/:leadId" element={<LeadDetailsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </ToastProvider>
  );
};

export default AppRoutes;
