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
    titleHighlight: string;
    titleRest: string;
    subtitle: string;
    primaryCta: { label: string; href: string };
    secondaryCta: { label: string; href: string };
  }
> = {
  visitante: {
    titleHighlight: 'Explora la oferta académica',
    titleRest: 'y conoce las carreras de la institución.',
    subtitle:
      'Revisa las carreras disponibles, sus códigos, descripciones y docentes asignados. Inicia sesión con tu cuenta para inscribirte.',
    primaryCta: { label: 'Iniciar sesión', href: '/login' },
    secondaryCta: { label: 'Ver Carreras', href: '#catalogo-materias' },
  },
  admin: {
    titleHighlight: 'Gestiona la oferta académica,',
    titleRest: 'usuarios y matrículas de la institución.',
    subtitle:
      'Supervisa materias activas, asigna docentes, administra roles y mantén al día el registro de notas.',
    primaryCta: { label: 'Gestionar Materias', href: '/materias' },
    secondaryCta: { label: 'Usuarios y Roles', href: '/usuarios' },
  },
  director: {
    titleHighlight: 'Coordina asignaturas,',
    titleRest: 'cuerpos docentes y seguimiento estudiantil.',
    subtitle:
      'Revisa el plan de estudios vigente, las inscripciones del periodo y las calificaciones registradas.',
    primaryCta: { label: 'Ver Calificaciones', href: '/notas' },
    secondaryCta: { label: 'Catálogo de Materias', href: '/materias' },
  },
  docente: {
    titleHighlight: 'Consulta tus materias asignadas',
    titleRest: 'y registra las calificaciones del curso.',
    subtitle:
      'Accede rápidamente a las asignaturas del instituto, revisa inscritos y carga evaluaciones.',
    primaryCta: { label: 'Registrar Notas', href: '/notas' },
    secondaryCta: { label: 'Ver Inscripciones', href: '/inscripciones' },
  },
  estudiante: {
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
      <section className="bg-[#0056D2] text-white">
        <div className="max-w-7xl mx-auto px-5 pt-10 pb-8 md:px-10 md:pt-14 md:pb-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-5">
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.08]">
              {currentCopy.titleHighlight} {currentCopy.titleRest}
            </h1>

            <p className="text-base md:text-lg text-blue-100 max-w-xl leading-relaxed">
              {currentCopy.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href={currentCopy.primaryCta.href}
                className="px-6 py-3.5 rounded-lg bg-white text-[#0056D2] font-bold text-sm"
              >
                {currentCopy.primaryCta.label} →
              </Link>

              <Link
                href={currentCopy.secondaryCta.href}
                className="px-6 py-3.5 rounded-lg border border-white/75 text-white font-semibold text-sm"
              >
                {currentCopy.secondaryCta.label} ↗
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 flex items-end justify-center">
            <img
              src="/img_estudiante.png"
              alt="Estudiante sentado con laptop"
              className="w-full max-w-[520px] h-auto object-contain"
            />
          </div>
        </div>
      </section>

      <section className="bg-slate-50 border-b border-slate-200 py-4">
        <div className="max-w-7xl mx-auto px-5 md:px-10 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
          <span className="font-bold text-slate-800 uppercase text-[11px]">
            Plan Académico Institucional
          </span>
          <div className="flex flex-wrap items-center gap-3 font-medium">
            {['Formación Técnica', 'Seguimiento por Curso', 'Control de Matrícula', 'Evaluación Continua'].map(
              (item) => (
                <span key={item} className="px-3 py-1 rounded-full bg-white border border-slate-200">
                  {item}
                </span>
              )
            )}
          </div>
        </div>
      </section>

      <section id="catalogo-materias" className="max-w-7xl mx-auto px-5 py-12 md:px-10 space-y-7">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-widest text-[#0056D2]">
              Oferta de la Academia
            </p>
            <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900">
              Carreras disponibles
            </h2>
          </div>

          <div className="flex items-center w-full lg:w-96 bg-white border border-slate-300 rounded-full pl-4 pr-1.5 py-1">
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar materia, código o docente..."
              className="w-full bg-transparent text-sm text-slate-800 focus:outline-none"
            />
            <span className="h-8 w-8 rounded-full bg-[#0056D2] text-white flex items-center justify-center text-xs font-bold">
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
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setFiltroActivo(pill.id)}
                className={`px-4 py-2 rounded-full text-xs font-semibold border cursor-pointer ${
                  filtroActivo === pill.id
                    ? 'bg-[#0056D2] text-white border-[#0056D2]'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-60 rounded-xl bg-slate-100 border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : materiasFiltradas.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-700">
              No hay materias que coincidan con tu búsqueda.
            </p>
            {esGestion && (
              <Link href="/materias" className="inline-block text-xs font-semibold text-[#0056D2] hover:underline">
                Registrar una materia →
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {materiasFiltradas.map((mat) => (
              <article
                key={mat.id}
                className="rounded-xl bg-white border border-slate-200 overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="h-24 bg-[#0056D2] p-5 flex items-end justify-between text-white">
                    <span className="text-xs font-mono font-bold bg-white/15 px-2.5 py-1 rounded">
                      {mat.codigo}
                    </span>
                    <span className="text-xs text-blue-100 font-medium">Curso #{mat.id}</span>
                  </div>

                  <div className="p-5 space-y-2">
                    <p className="text-xs font-semibold text-slate-500">
                      Docente: <span className="text-slate-800">{obtenerDocente(mat)}</span>
                    </p>
                    <h3 className="text-lg font-bold text-slate-900">{mat.nombre}</h3>
                    <p className="text-sm text-slate-600 line-clamp-2">
                      {mat.descripcion?.trim()
                        ? mat.descripcion
                        : 'Materia habilitada dentro del plan académico del instituto.'}
                    </p>
                  </div>
                </div>

                {esVisitante ? (
                  <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span>Solo vista informativa</span>
                    <Link href="/login" className="font-semibold text-[#0056D2] hover:underline">
                      Inicia sesión para inscribirte
                    </Link>
                  </div>
                ) : (
                  <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                    <Link href="/notas" className="text-xs font-semibold text-slate-600 hover:text-slate-900">
                      Calificaciones
                    </Link>
                    <Link href="/inscripciones" className="text-xs font-bold text-[#0056D2]">
                      Inscribirse →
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