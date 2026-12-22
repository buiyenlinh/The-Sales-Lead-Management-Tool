import { BrowserRouter } from 'react-router-dom';
import AppRoutes from '@/app/AppRoutes';

const App = () => {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
};

export default App;
