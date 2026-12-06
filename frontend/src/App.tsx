import { Route, Routes } from "react-router-dom";
import { AdminRoute, ProtectedRoute } from "@/components/Guards";
import { SiteLayout } from "@/components/SiteLayout";
import Landing from "@/pages/Landing";
import { Login, Register } from "@/pages/AuthPages";
import About from "@/pages/About";
import Faq from "@/pages/Faq";
import Dashboard from "@/pages/Dashboard";
import Valuation from "@/pages/Valuation";
import Bulk from "@/pages/Bulk";
import History from "@/pages/History";
import Detail from "@/pages/Detail";
import Model from "@/pages/Model";
import Profile from "@/pages/Profile";
import Admin from "@/pages/Admin";
import { Forbidden, NotFound, ServerErrorView } from "@/pages/ErrorPages";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route element={<SiteLayout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/about" element={<About />} />
        <Route path="/faq" element={<Faq />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/valuation" element={<Valuation />} />
          <Route path="/bulk" element={<Bulk />} />
          <Route path="/history" element={<History />} />
          <Route path="/history/:id" element={<Detail />} />
          <Route path="/model" element={<Model />} />
          <Route path="/profile" element={<Profile />} />
        </Route>
        <Route element={<AdminRoute />}><Route path="/admin" element={<Admin />} /></Route>
        <Route path="/403" element={<Forbidden />} />
        <Route path="/500" element={<ServerErrorView />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
