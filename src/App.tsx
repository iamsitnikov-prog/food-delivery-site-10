
import { lazy, Suspense, type ReactNode } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import useContactGoals from "@/hooks/use-contact-goals";
import ScrollToTop from "@/components/ScrollToTop";
import SourceTracker from "@/components/SourceTracker";
import Index from "./pages/Index";

const Privacy = lazy(() => import("./pages/Privacy"));
const SeoIndex = lazy(() => import("./pages/SeoIndex"));
const SeoLanding = lazy(() => import("./pages/SeoLanding"));
const Blog = lazy(() => import("./pages/Blog"));
const PartnersPage = lazy(() => import("./pages/Partners"));
const PartnerPage = lazy(() => import("./pages/PartnerPage"));
const PartnerApply = lazy(() => import("./pages/PartnerApply"));
const BlogPost = lazy(() => import("./pages/BlogPost"));
const Quiz = lazy(() => import("./pages/Quiz"));
const Quizzes = lazy(() => import("./pages/Quizzes"));
const MiniQuiz = lazy(() => import("./pages/MiniQuiz"));
const Calculators = lazy(() => import("./pages/Calculators"));
const CalcPreview = lazy(() => import("./pages/CalcPreview"));
const CalculatorPage = lazy(() => import("./pages/CalculatorPage"));
const PlayersCompare = lazy(() => import("./pages/PlayersCompare"));
const ReportsDecoder = lazy(() => import("./pages/ReportsDecoder"));
const Checklists = lazy(() => import("./pages/Checklists"));
const ChecklistPage = lazy(() => import("./pages/ChecklistPage"));
const Read = lazy(() => import("./pages/Read"));
const LiveCases = lazy(() => import("./pages/LiveCases"));
const Glossary = lazy(() => import("./pages/Glossary"));
const GlossaryTerm = lazy(() => import("./pages/GlossaryTerm"));
const Payment = lazy(() => import("./pages/Payment"));
const PaymentResult = lazy(() => import("./pages/PaymentResult"));
const Offer = lazy(() => import("./pages/Offer"));
const Docs = lazy(() => import("./pages/Docs"));
const NotFound = lazy(() => import("./pages/PageNotFound"));

const queryClient = new QueryClient();

/**
 * Общая оболочка приложения. Роутер передаётся снаружи: в браузере —
 * BrowserRouter, при заранее отрисованных страницах — StaticRouter
 * (src/entry-server.tsx). Остальное дерево одинаковое, иначе браузер не сможет
 * «подхватить» готовую разметку без перерисовки.
 */
export const AppShell = ({ Router }: { Router: (p: { children: ReactNode }) => JSX.Element }) => {
  useContactGoals();

  return (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <Router>
        <ScrollToTop />
        <SourceTracker />
        <Suspense fallback={<div className="min-h-screen bg-background" />}>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/oplata" element={<Payment />} />
          <Route path="/oplata/spasibo" element={<PaymentResult />} />
          <Route path="/oferta" element={<Offer />} />
          <Route path="/dokumenty" element={<Docs />} />
          <Route path="/uslugi" element={<SeoIndex kind="service" />} />
          <Route path="/uslugi/:slug" element={<SeoLanding />} />
          <Route path="/goroda" element={<SeoIndex kind="city" />} />
          <Route path="/goroda/:slug" element={<SeoLanding />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/partnery" element={<PartnersPage />} />
          <Route path="/partnery/:slug" element={<PartnerPage />} />
          <Route path="/partneram" element={<PartnerApply />} />
          <Route path="/blog/:slug" element={<BlogPost />} />
          <Route path="/test" element={<Quiz />} />
          <Route path="/testy" element={<Quizzes />} />
          <Route path="/testy/mini/:slug" element={<MiniQuiz />} />
          <Route path="/testy/:slug" element={<Quiz />} />
          <Route path="/preview/kalkulyatory-a7f3k9" element={<CalcPreview />} />
          <Route path="/kalkulyatory" element={<Calculators />} />
          <Route path="/kalkulyatory/:slug" element={<CalculatorPage />} />
          <Route path="/chek-listy" element={<Checklists />} />
          <Route path="/chek-listy/:slug" element={<ChecklistPage />} />
          <Route path="/pochitat" element={<Read />} />
          <Route path="/keysy" element={<LiveCases />} />
          <Route path="/slovar" element={<Glossary />} />
          <Route path="/slovar/:slug" element={<GlossaryTerm />} />
          <Route path="/sravnenie-agregatorov" element={<PlayersCompare />} />
          <Route path="/razbor-otchetov" element={<ReportsDecoder />} />
          <Route
            path="/kalkulyatory/konstruktory-dostavki"
            element={<PlayersCompare initialTab="konstruktory" />}
          />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>
      </Router>
    </TooltipProvider>
  </QueryClientProvider>
  );
};

const ClientRouter = ({ children }: { children: ReactNode }) => <BrowserRouter>{children}</BrowserRouter>;

const App = () => <AppShell Router={ClientRouter} />;

export default App;