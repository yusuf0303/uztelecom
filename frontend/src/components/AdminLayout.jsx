import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  MapPin, 
  Users, 
  FileSpreadsheet, 
  LogOut,
  ShieldCheck,
  Menu,
  X
} from 'lucide-react';

export default function AdminLayout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const navigation = [
    { name: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'Filiallar', href: '/admin/branches', icon: MapPin },
    { name: 'Xodimlar', href: '/admin/employees', icon: Users },
    { name: 'Hisobotlar', href: '/admin/reports', icon: FileSpreadsheet },
  ];

  const handleLogout = () => {
    localStorage.removeItem('admin_token');
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row">
      {/* Mobile Header */}
      <div className="md:hidden bg-slate-900 text-white flex items-center justify-between px-6 py-4 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-6 w-6 text-telecom-blue" />
          <span className="font-bold text-sm tracking-wide">Uztelecom Admin</span>
        </div>
        <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="p-1 hover:text-slate-300">
          {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Sidebar Navigation */}
      <div className={`md:flex flex-col w-full md:w-64 bg-slate-900 text-white border-r border-slate-800 flex-shrink-0 ${
        mobileMenuOpen ? 'block' : 'hidden md:block'
      }`}>
        <div className="p-6 hidden md:flex items-center gap-3 border-b border-slate-800">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-telecom-blue to-cyan-500 shadow-md">
            <ShieldCheck className="h-5 w-5 text-white" />
          </div>
          <div className="flex flex-col">
            <span className="font-extrabold text-sm leading-tight">Uztelecom</span>
            <span className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase">Boshqaruv Paneli</span>
          </div>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1">
          {navigation.map((item) => {
            const isActive = location.pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.name}
                to={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-all duration-300 ${
                  isActive 
                    ? 'bg-telecom-blue text-white shadow-md shadow-telecom-blue/10' 
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-white'
                }`}
              >
                <Icon className="h-5 w-5 flex-shrink-0" />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold text-red-400 hover:bg-red-500/10 transition-all duration-300"
          >
            <LogOut className="h-5 w-5 flex-shrink-0" />
            <span>Tizimdan chiqish</span>
          </button>
        </div>
      </div>

      {/* Main Panel Content */}
      <div className="flex-1 p-6 md:p-10 overflow-y-auto max-h-screen">
        {children}
      </div>
    </div>
  );
}
