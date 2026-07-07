import DashboardPage from "./pages/Dashboard";
import Patients from "./pages/Patients";
import PatientProfile from "./pages/PatientProfile";
import PatientForm from "./pages/PatientForm";
import Appointments from "./pages/Appointments";
import AppointmentForm from "./pages/AppointmentForm";
import Treatments from "./pages/Treatments";
import TreatmentForm from "./pages/TreatmentForm";
import Payments from "./pages/Payments";
import PaymentForm from "./pages/PaymentForm";
import Secretary from "./pages/Secretary";
import ExaminationRoom from "./pages/ExaminationRoom";
import { AppLayout } from "./components/layout/AppLayout";
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter } from 'wouter';

const queryClient = new QueryClient();

function Router() {
  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={DashboardPage} />
        <Route path="/patients" component={Patients} />
        <Route path="/patients/new" component={PatientForm} />
        <Route path="/patients/:id/edit" component={PatientForm} />
        <Route path="/patients/:id" component={PatientProfile} />
        
        <Route path="/appointments" component={Appointments} />
        <Route path="/appointments/new" component={AppointmentForm} />
        <Route path="/appointments/:id/edit" component={AppointmentForm} />
        
        <Route path="/treatments" component={Treatments} />
        <Route path="/treatments/new" component={TreatmentForm} />
        <Route path="/treatments/:id/edit" component={TreatmentForm} />
        
        <Route path="/payments" component={Payments} />
        <Route path="/payments/new" component={PaymentForm} />

        <Route path="/secretary" component={Secretary} />
        <Route path="/examination" component={ExaminationRoom} />
        
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster position="top-center" dir="rtl" />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
