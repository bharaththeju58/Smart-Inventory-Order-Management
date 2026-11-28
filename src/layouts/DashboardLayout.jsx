import { Outlet } from 'react-router-dom';
import TopNavbar from '../components/layout/TopNavbar.jsx';
import Sidebar from '../components/layout/Sidebar.jsx';

export default function DashboardLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA] text-[#1F2937]">
      <TopNavbar />
      <div className="flex flex-1 min-h-0">
        <Sidebar />
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-[1440px]">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
