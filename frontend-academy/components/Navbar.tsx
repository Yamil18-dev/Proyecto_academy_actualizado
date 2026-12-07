'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

const ALL_NAV_ITEMS = [
  {
    href: '/',
    label: 'Explorar',
    roles: ['visitante', 'admin', 'director', 'docente', 'estudiante'],
  },
  { href: '/usuarios', label: 'Usuarios y Roles', roles: ['admin', 'director'] },
  { href: '/materias', label: 'Materias', roles: ['admin', 'director', 'docente'] },
  {
    href: '/inscripciones',
    label: 'Inscripciones',
    roles: ['admin', 'director', 'docente', 'estudiante'],
  },
  { href: '/notas', label: 'Notas', roles: ['admin', 'director', 'docente', 'estudiante'] },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [role, setRole] = useState<string>('visitante');
  const [userName, setUserName] = useState<string>('');
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);

  const syncSession = () => {
    const rawUser = window.localStorage.getItem('academy_user');
    const savedRole = window.localStorage.getItem('academy_role');

    if (rawUser) {
      try {
        const parsed = JSON.parse(rawUser);
        setUserName(parsed?.nombre || '');
        setIsLoggedIn(true);
        setRole(parsed?.rol || savedRole || 'estudiante');
        return;
      } catch {
        // si falla el parseo, cae a visitante
      }
    }

    setIsLoggedIn(false);
    setUserName('');
    setRole(savedRole || 'visitante');
  };

  useEffect(() => {
    syncSession();
    const onRoleChange = (e: Event) => {
      const ev = e as CustomEvent<string>;
      syncSession();
      if (ev.detail && !window.localStorage.getItem('academy_user')) {
        setRole(ev.detail);
      }
    };
    window.addEventListener('academy-role-change', onRoleChange);
    return () => window.removeEventListener('academy-role-change', onRoleChange);
  }, []);

  const handleRoleChange = (nextRole: string) => {
    if (nextRole === 'visitante') {
      window.localStorage.removeItem('academy_user');
    }
    setRole(nextRole);
    window.localStorage.setItem('academy_role', nextRole);
    window.dispatchEvent(new CustomEvent('academy-role-change', { detail: nextRole }));
  };

  const handleLogout = () => {
    window.localStorage.removeItem('academy_user');
    window.localStorage.setItem('academy_role', 'visitante');
    setIsLoggedIn(false);
    setUserName('');
    setRole('visitante');
    window.dispatchEvent(new CustomEvent('academy-role-change', { detail: 'visitante' }));
    router.push('/');
  };

  const puedeCambiarRol = role === 'admin' || role === 'director';
  const visibleNavItems = ALL_NAV_ITEMS.filter((item) => item.roles.includes(role));

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200 transition-colors duration-200">
      <div className="bg-[#0f172a] text-slate-300 text-xs">
        <div className="max-w-7xl mx-auto px-5 md:px-10 h-8 flex items-center justify-between gap-4">
          <span className="truncate text-slate-400">
            {isLoggedIn && userName
              ? `Sesión iniciada: ${userName}`
              : 'Instituto & Academia · Vista de Visitante (Solo consulta)'}
          </span>

          {puedeCambiarRol ? (
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[11px] text-slate-400">Rol:</span>
              <select
                value={role}
                onChange={(e) => handleRoleChange(e.target.value)}
                className="bg-slate-800 text-white text-[11px] font-medium px-2 py-0.5 rounded border border-slate-700 focus:outline-none focus:border-blue-400 cursor-pointer"
              >
                <option value="admin">admin</option>
                <option value="director">director</option>
                <option value="docente">docente</option>
                <option value="estudiante">estudiante</option>
                <option value="visitante">visitante</option>
              </select>
            </div>
          ) : (
            <span className="text-[11px] font-medium text-blue-300 bg-slate-800 px-2.5 py-0.5 rounded border border-slate-700 shrink-0">
              Rol: {role}
            </span>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-5 md:px-10 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-baseline gap-1.5 group">
            <span className="text-xl md:text-2xl font-bold tracking-tight text-[#0056D2] group-hover:text-[#00419e] transition-colors">
              ACADEMY
            </span>
            <span className="text-xs font-semibold uppercase tracking-widest text-slate-500">
              Instituto
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {visibleNavItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3.5 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
                    active
                      ? 'text-[#0056D2] bg-blue-50 font-semibold'
                      : 'text-slate-700 hover:text-[#0056D2] hover:bg-slate-100'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Esquina derecha: Crear cuenta + Iniciar sesión si no hay sesión; Cerrar sesión si ya entró */}
        <div className="flex items-center gap-2">
          {!isLoggedIn ? (
            <>
              <Link
                href="/login?modo=registro"
                className="inline-flex items-center px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 border border-slate-200 transition"
              >
                Crear cuenta
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0056D2] hover:bg-[#00419e] text-white transition shadow-2xs"
              >
                Iniciar sesión
              </Link>
            </>
          ) : (
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 border border-slate-200 transition cursor-pointer"
            >
              Cerrar sesión
            </button>
          )}

          {isLoggedIn && role === 'estudiante' && (
            <Link
              href="/inscripciones"
              className="inline-flex items-center px-4 py-2 rounded-lg text-sm font-semibold bg-[#0056D2] hover:bg-[#00419e] hover:-translate-y-0.5 text-white transition-all duration-200 shadow-2xs"
            >
              Mis Inscripciones
            </Link>
          )}

          {isLoggedIn && role === 'docente' && (
            <Link
              href="/notas"
              className="inline-flex items-center px-4 py-2 rounded-lg text-sm font-semibold bg-[#0056D2] hover:bg-[#00419e] hover:-translate-y-0.5 text-white transition-all duration-200 shadow-2xs"
            >
              Registrar Notas
            </Link>
          )}

          {isLoggedIn && puedeCambiarRol && (
            <Link
              href="/materias"
              className="inline-flex items-center px-4 py-2 rounded-lg text-sm font-semibold bg-[#0056D2] hover:bg-[#00419e] hover:-translate-y-0.5 text-white transition-all duration-200 shadow-2xs"
            >
              Nueva Materia
            </Link>
          )}
        </div>
      </div>

      <div className="flex md:hidden items-center gap-1.5 overflow-x-auto px-5 pb-2.5 border-t border-slate-100 pt-2">
        {visibleNavItems.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition ${
                active
                  ? 'bg-[#0056D2] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </header>
  );
}