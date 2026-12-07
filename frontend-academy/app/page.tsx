'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { api } from '../api/axios';
import { useUserStore } from '../store/useUserStore';

interface Materia {
  id: number;
  codigo: string;
  nombre: string;
  descripcion?: string;
  docenteId?: number;
  docente?: { id: number; nombre: string };
}

const ROLE_COPY: Record<
  string,
  {
    badge: string;
    titleHighlight: string;
    titleRest: string;
    subtitle: string;
    primaryCta: { label: string; href: string };
    secondaryCta: { label: string; href: string };
  }
> = {
  visitante: {
    badge: 'Modo Visitante · Solo Consulta',
    titleHighlight: 'Explora la oferta académica',
    titleRest: 'y conoce las materias de la institución.',
    subtitle:
      'Revisa los cursos disponibles, sus códigos, descripciones y docentes asignados. Inicia sesión con tu cuenta para inscribirte.',
    primaryCta: { label: 'Iniciar sesión', href: '/login' },
    secondaryCta: { label: 'Ver Materias', href: '#catalogo-materias' },
  },
  admin: {
    badge: 'Administración Académica',
    titleHighlight: 'Gestiona la oferta académica,',
    titleRest: 'usuarios y matrículas de la institución.',
    subtitle:
      'Supervisa materias activas, asigna docentes, administra roles y mantén al día el registro de notas.',
    primaryCta: { label: 'Gestionar Materias', href: '/materias' },
    secondaryCta: { label: 'Usuarios y Roles', href: '/usuarios' },
  },
  director: {
    badge: 'Dirección Académica',
    titleHighlight: 'Coordina asignaturas,',
    titleRest: 'cuerpos docentes y seguimiento estudiantil.',
    subtitle:
      'Revisa el plan de estudios vigente, las inscripciones del periodo y las calificaciones registradas.',
    primaryCta: { label: 'Ver Calificaciones', href: '/notas' },
    secondaryCta: { label: 'Catálogo de Materias', href: '/materias' },
  },
  docente: {
    badge: 'Portal Docente',
    titleHighlight: 'Consulta tus materias asignadas',
    titleRest: 'y registra las calificaciones del curso.',
    subtitle:
      'Accede rápidamente a las asignaturas del instituto, revisa inscritos y carga evaluaciones.',
    primaryCta: { label: 'Registrar Notas', href: '/notas' },
    secondaryCta: { label: 'Ver Inscripciones', href: '/inscripciones' },
  },
  estudiante: {
    badge: 'Portal Estudiantil',
    titleHighlight: 'Explora las materias de la academia',
    titleRest: 'y organiza tu inscripción.',
    subtitle:
      'Busca asignaturas por código o tema, revisa el docente a cargo y consulta tus inscripciones.',
    primaryCta: { label: 'Mis Inscripciones', href: '/inscripciones' },
    secondaryCta: { label: 'Explorar Materias', href: '#catalogo-materias' },
  },
};

export default function HomePage() {
  const { usuarios, fetchUsuarios } = useUserStore();
  const [materias, setMaterias] = useState<Materia[]>([]);
  const [loading, setLoading] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [filtroActivo, setFiltroActivo] = useState<string>('todas');
  const [role, setRole] = useState<string>('visitante');

  const esGestion = role === 'admin' || role === 'director';
  const esVisitante = role === 'visitante';

  const cargarMaterias = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/materias').catch(() => ({ data: [] }));
      setMaterias(Array.isArray(res.data) ? res.data : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const savedRole = window.localStorage.getItem('academy_role') || 'visitante';
    setRole(savedRole);

    fetchUsuarios();
    cargarMaterias();

    const onRoleChange = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      const nextRole =
        customEvent.detail || window.localStorage.getItem('academy_role') || 'visitante';
      setRole(nextRole);
      setFiltroActivo('todas');
      fetchUsuarios();
      cargarMaterias();
    };

    window.addEventListener('academy-role-change', onRoleChange);
    return () => window.removeEventListener('academy-role-change', onRoleChange);
  }, [fetchUsuarios, cargarMaterias]);

  const currentCopy = ROLE_COPY[role] || ROLE_COPY.visitante;

  const obtenerDocente = (mat: Materia) => {
    if (mat.docente?.nombre) return mat.docente.nombre;
    const found = usuarios.find((u: any) => u.id === mat.docenteId);
    return found?.nombre || 'Docente por asignar';
  };

  const materiasFiltradas = useMemo(() => {
    return materias.filter((m) => {
      const q = busqueda.trim().toLowerCase();
      const coincideTexto =
        !q ||
        m.nombre?.toLowerCase().includes(q) ||
        m.codigo?.toLowerCase().includes(q) ||
        m.descripcion?.toLowerCase().includes(q) ||
        obtenerDocente(m).toLowerCase().includes(q);

      if (!coincideTexto) return false;

      if (!esGestion) return true;
      if (filtroActivo === 'con-descripcion') return Boolean(m.descripcion?.trim());
      if (filtroActivo === 'sin-descripcion') return !m.descripcion?.trim();
      return true;
    });
  }, [materias, busqueda, filtroActivo, usuarios, esGestion]);

  return (
    <main className="bg-white text-slate-900 overflow-x-clip">
      <section className="relative bg-gradient-to-br from-[#0047b3] via-[#0056D2] to-[#0b68eb] text-white transition-all duration-300 overflow-hidden">
        <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-sky-300/20 blur-3xl animate-pulse" />
        <div className="pointer-events-none absolute bottom-0 left-1/4 w-80 h-80 rounded-full bg-blue-950/30 blur-3xl" />

        <div className="relative max-w-7xl mx-auto px-5 pt-10 pb-8 md:px-10 md:pt-14 md:pb-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
          <div className="lg:col-span-6 space-y-5 transition-all duration-300">
            <div className="inline-flex items-center gap-2 text-xs font-bold tracking-wider uppercase bg-white/15 hover:bg-white/20 backdrop-blur-xs border border-white/20 px-3.5 py-1.5 rounded-full transition-all duration-200 shadow-xs">
              <span className="h-2 w-2 rounded-full bg-sky-300 animate-ping" />
              <span>{currentCopy.badge}</span>
              <span className="text-blue-200">•</span>
              <span className="text-blue-100">Rol: {role}</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.08] drop-shadow-[0_2px_10px_rgba(0,20,60,0.25)]">
              <span className="bg-gradient-to-r from-white via-blue-50 to-sky-200 bg-clip-text text-transparent">
                {currentCopy.titleHighlight}
              </span>{' '}
              <span className="text-white">{currentCopy.titleRest}</span>
            </h1>

            <p className="text-base md:text-lg text-blue-100/95 max-w-xl leading-relaxed font-normal">
              {currentCopy.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href={currentCopy.primaryCta.href}
                className="group/btn relative inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-white text-[#0056D2] hover:bg-blue-50 hover:-translate-y-1 hover:shadow-[0_12px_24px_-6px_rgba(0,22,66,0.45)] active:translate-y-0 active:scale-[0.98] font-bold text-sm transition-all duration-200"
              >
                <span>{currentCopy.primaryCta.label}</span>
                <span className="transition-transform duration-200 group-hover/btn:translate-x-1">
                  →
                </span>
              </Link>

              <Link
                href={currentCopy.secondaryCta.href}
                className="group/sec inline-flex items-center gap-2 px-6 py-3.5 rounded-lg border border-white/75 bg-white/5 hover:bg-white/15 hover:border-white hover:-translate-y-1 hover:shadow-[0_10px_20px_-8px_rgba(0,22,66,0.35)] active:translate-y-0 active:scale-[0.98] text-white font-semibold text-sm backdrop-blur-xs transition-all duration-200"
              >
                <span>{currentCopy.secondaryCta.label}</span>
                <span className="opacity-75 transition-transform duration-200 group-hover/sec:translate-x-0.5">
                  ↗
                </span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 flex items-end justify-center">
            <div className="group relative flex flex-col items-center justify-end w-full">
              <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 sm:w-96 h-80 sm:h-96 rounded-full bg-sky-300/25 blur-3xl transition-all duration-500 group-hover:scale-110 group-hover:bg-sky-200/30" />

              <img
                src="/img_estudiante.png"
                alt="Estudiante sentado con laptop"
                className="relative z-10 w-full max-w-[460px] sm:max-w-[520px] lg:max-w-[580px] h-auto object-contain drop-shadow-[0_22px_34px_rgba(0,22,66,0.45)] transition-all duration-500 ease-out group-hover:-translate-y-2 group-hover:scale-[1.02]"
              />

              <div className="pointer-events-none relative z-0 -mt-6 sm:-mt-7 w-72 sm:w-88 h-6 sm:h-7 rounded-full bg-[#001840]/65 blur-lg transition-all duration-500 group-hover:w-64 group-hover:bg-[#001840]/45" />
            </div>
          </div>
        </div>
      </section>

      <section className="bg-slate-50 border-b border-slate-200 py-4">
        <div className="max-w-7xl mx-auto px-5 md:px-10 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
          <span className="font-bold text-slate-800 tracking-wide uppercase text-[11px]">
            Plan Académico Institucional
          </span>
          <div className="flex flex-wrap items-center gap-3 sm:gap-5 font-medium">
            {[
              'Formación Técnica',
              'Seguimiento por Curso',
              'Control de Matrícula',
              'Evaluación Continua',
            ].map((item) => (
              <span
                key={item}
                className="px-3 py-1 rounded-full bg-white border border-slate-200/90 text-slate-600 hover:text-[#0056D2] hover:border-[#0056D2]/40 hover:-translate-y-0.5 hover:shadow-2xs transition-all duration-200 cursor-default"
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section id="catalogo-materias" className="max-w-7xl mx-auto px-5 py-12 md:px-10 space-y-7">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-extrabold uppercase tracking-widest text-[#0056D2]">
              Oferta de la Academia
            </p>
            <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">
              Materias disponibles
            </h2>
          </div>

          <div className="flex items-center w-full lg:w-96 bg-white border border-slate-300 rounded-full pl-4 pr-1.5 py-1 shadow-2xs focus-within:border-[#0056D2] focus-within:ring-4 focus-within:ring-blue-100/90 focus-within:shadow-md transition-all duration-200">
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar materia, código o docente..."
              className="w-full bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
            <span className="h-8 w-8 rounded-full bg-[#0056D2] text-white flex items-center justify-center text-xs font-bold shrink-0 shadow-xs transition-transform duration-200">
              ⌕
            </span>
          </div>
        </div>

        {esGestion && (
          <div className="flex flex-wrap items-center gap-2.5">
            {[
              { id: 'todas', label: 'Todas las materias' },
              { id: 'con-descripcion', label: 'Con detalle de curso' },
              { id: 'sin-descripcion', label: 'Sin detalle' },
            ].map((pill) => {
              const active = filtroActivo === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setFiltroActivo(pill.id)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold border transition-all duration-200 cursor-pointer hover:-translate-y-0.5 active:translate-y-0 active:scale-95 ${
                    active
                      ? 'bg-[#0056D2] text-white border-[#0056D2] shadow-sm shadow-blue-600/20'
                      : 'bg-white text-slate-700 border-slate-300 hover:border-[#0056D2]/50 hover:text-[#0056D2] hover:bg-blue-50/40'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-60 rounded-xl bg-slate-100 border border-slate-200 animate-pulse"
              />
            ))}
          </div>
        ) : materiasFiltradas.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-700">
              No hay materias que coincidan con tu búsqueda.
            </p>
            {esGestion && (
              <Link
                href="/materias"
                className="inline-block text-xs font-semibold text-[#0056D2] hover:underline pt-1"
              >
                Registrar una materia →
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {materiasFiltradas.map((mat) => (
              <article
                key={mat.id}
                className="group rounded-xl bg-white border border-slate-200 hover:border-[#0056D2]/60 hover:-translate-y-1.5 hover:shadow-xl transition-all duration-200 overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-24 bg-gradient-to-r from-[#0056D2] to-[#1d70e8] group-hover:from-[#0044ad] group-hover:to-[#135fd1] p-5 flex items-end justify-between text-white transition-all duration-300 overflow-hidden">
                    <div className="pointer-events-none absolute -right-6 -top-6 w-24 h-24 rounded-full bg-white/10 group-hover:scale-125 transition-transform duration-500" />
                    <span className="relative z-10 text-xs font-mono font-bold bg-white/15 group-hover:bg-white/25 px-2.5 py-1 rounded transition-colors">
                      {mat.codigo}
                    </span>
                    <span className="relative z-10 text-xs text-blue-100 font-medium">
                      Curso #{mat.id}
                    </span>
                  </div>

                  <div className="p-5 space-y-2">
                    <p className="text-xs font-semibold text-slate-500">
                      Docente: <span className="text-slate-800">{obtenerDocente(mat)}</span>
                    </p>
                    <h3 className="text-lg font-bold text-slate-900 group-hover:text-[#0056D2] transition-colors duration-200">
                      {mat.nombre}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed line-clamp-2">
                      {mat.descripcion?.trim()
                        ? mat.descripcion
                        : 'Materia habilitada dentro del plan académico del instituto.'}
                    </p>
                  </div>
                </div>

                {/* Pie de tarjeta: sin inscripción para visitante */}
                {esVisitante ? (
                  <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span>Solo vista informativa</span>
                    <Link
                      href="/login"
                      className="font-semibold text-[#0056D2] hover:underline"
                    >
                      Inicia sesión para inscribirte
                    </Link>
                  </div>
                ) : (
                  <div className="px-5 py-3.5 bg-slate-50 group-hover:bg-blue-50/40 border-t border-slate-100 flex items-center justify-between transition-colors duration-200">
                    <Link
                      href="/notas"
                      className="text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
                    >
                      Calificaciones
                    </Link>
                    <Link
                      href="/inscripciones"
                      className="text-xs font-bold text-[#0056D2] inline-flex items-center gap-1 group-hover:gap-2 transition-all duration-200"
                    >
                      <span>Inscribirse</span>
                      <span>→</span>
                    </Link>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}