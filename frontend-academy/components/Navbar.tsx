'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

const ALL_NAV_ITEMS = [
  {
    href: '/#catalogo-carreras',
    label: 'Carreras',
    roles: ['visitante', 'admin', 'director', 'docente', 'estudiante'],
  },
  {
    href: '/informacion',
    label: 'Información',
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

function isNavItemActive(pathname: string, href: string): boolean {
  if (href.includes('#')) return false;
  const baseHref = href.split('#')[0] || '/';
  return pathname === baseHref;
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [role, setRole] = useState<string>('visitante');
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);

  const syncSession = () => {
    const rawUser = window.localStorage.getItem('academy_user');
    const savedRole = window.localStorage.getItem('academy_role');

    if (rawUser) {
      try {
        const parsed = JSON.parse(rawUser);
        setIsLoggedIn(true);
        setRole(parsed?.rol || savedRole || 'estudiante');
        return;
      } catch {
        // si falla el parseo, cae a visitante
      }
    }

    setIsLoggedIn(false);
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
    const onStorage = () => syncSession();

    window.addEventListener('academy-role-change', onRoleChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('academy-role-change', onRoleChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const handleLogout = () => {
    window.localStorage.removeItem('academy_user');
    window.localStorage.setItem('academy_role', 'visitante');
    setIsLoggedIn(false);
    setRole('visitante');
    window.dispatchEvent(new CustomEvent('academy-role-change', { detail: 'visitante' }));
    router.push('/');
  };

  const esGestion = role === 'admin' || role === 'director';
  const visibleNavItems = ALL_NAV_ITEMS.filter((item) => item.roles.includes(role));

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200 transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-5 md:px-10 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
            <img
              src="/img_logo.png"
              alt="DIESELSOFT"
              className="h-7 sm:h-8 w-auto object-contain select-none transition-opacity group-hover:opacity-90"
            />
            <span className="hidden sm:inline text-[11px] font-semibold uppercase tracking-widest text-slate-500">
              Academy
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {visibleNavItems.map((item) => {
              const active = isNavItemActive(pathname, item.href);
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

          {isLoggedIn && esGestion && (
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
          const active = isNavItemActive(pathname, item.href);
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