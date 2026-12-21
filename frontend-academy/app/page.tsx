'use client';

import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import Link from 'next/link';
import { api } from '../api/axios';

interface MateriaResumen {
  id: number | string;
  codigo?: string;
  nombre: string;
  descripcion?: string;
  carrera?: { id: number | string; nombre: string; codigo?: string };
}

interface Carrera {
  id: number | string;
  codigo?: string;
  nombre: string;
  descripcion?: string;
  duracion?: string;
  modalidad?: string;
  nivel?: string;
  area?: string;
  imagen?: string;
  materias?: MateriaResumen[];
}

interface PlanAcademicoDetalle {
  resumen: string;
  titulacion: string;
  campoLaboral: string[];
  perfilEgresado: string[];
  planPorAnio: { anio: string; materias: string[] }[];
}

const HERO_SLIDES = [
  {
    src: '/img_estudiante2.png',
    alt: 'Estudiante de la academia',
    imgClass: 'object-bottom scale-140 -translate-y-20 md:-translate-x-4',
  },
  {
    src: '/img_estudiante.png',
    alt: 'Estudiante con laptop',
    imgClass: 'object-top scale-150 translate-y-8',
  },
];

const CARRERA_IMAGES = [
  '/img_estudiante.png',
  '/img_estudiante2.png',
];

const CARRERAS_BASE: Carrera[] = [
  {
    id: 1,
    codigo: 'AUT',
    nombre: 'Mecánica Automotriz y Diésel',
    descripcion: 'Diagnóstico electrónico, sistemas de inyección y mantenimiento de flotas pesadas.',
    duracion: '3 años',
    modalidad: 'Presencial',
    nivel: 'Técnico Superior',
  },
  {
    id: 2,
    codigo: 'ELM',
    nombre: 'Electromecánica',
    descripcion: 'Circuitos AC/DC, máquinas eléctricas, tableros de control y mantenimiento industrial.',
    duracion: '3 años',
    modalidad: 'Presencial',
    nivel: 'Técnico Superior',
  },
  {
    id: 3,
    codigo: 'MEC',
    nombre: 'Mecatrónica',
    descripcion: 'Electrónica, sensores, PLCs, robótica industrial y sistemas embebidos de control.',
    duracion: '3 años',
    modalidad: 'Presencial',
    nivel: 'Técnico Superior',
  },
  {
    id: 4,
    codigo: 'SLD',
    nombre: 'Soldadura Industrial',
    descripcion: 'Procesos SMAW, MIG/MAG, TIG, corte térmico, planos estructurales e inspección NDT.',
    duracion: '3 años',
    modalidad: 'Presencial',
    nivel: 'Técnico Superior',
  },
  {
    id: 5,
    codigo: 'REF',
    nombre: 'Refrigeración y Climatización',
    descripcion: 'Ciclos frigoríficos, carga térmica, HVAC, cadena de frío y normativa de seguridad.',
    duracion: '3 años',
    modalidad: 'Presencial',
    nivel: 'Técnico Superior',
  },
];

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
      'Revisa las carreras disponibles, sus descripciones, duración y plan de materias. Consulta el detalle de cada programa al instante.',
    primaryCta: { label: 'Iniciar sesión', href: '/login' },
    secondaryCta: { label: 'Ver Carreras', href: '#catalogo-carreras' },
  },
  admin: {
    titleHighlight: 'Gestiona la oferta académica,',
    titleRest: 'usuarios y matrículas de la institución.',
    subtitle:
      'Supervisa carreras activas, administra roles y mantén al día el registro de notas y materias.',
    primaryCta: { label: 'Gestionar Materias', href: '/materias' },
    secondaryCta: { label: 'Usuarios y Roles', href: '/usuarios' },
  },
  director: {
    titleHighlight: 'Coordina carreras,',
    titleRest: 'planes de estudio y seguimiento estudiantil.',
    subtitle:
      'Revisa el plan de estudios vigente, las inscripciones del periodo y las calificaciones registradas.',
    primaryCta: { label: 'Ver Calificaciones', href: '/notas' },
    secondaryCta: { label: 'Catálogo de Materias', href: '/materias' },
  },
  docente: {
    titleHighlight: 'Consulta tus carreras asignadas',
    titleRest: 'y registra las calificaciones del curso.',
    subtitle:
      'Accede rápidamente a las asignaturas del instituto, revisa inscritos y carga evaluaciones.',
    primaryCta: { label: 'Registrar Notas', href: '/notas' },
    secondaryCta: { label: 'Ver Inscripciones', href: '/inscripciones' },
  },
  estudiante: {
    titleHighlight: 'Explora las carreras de la academia',
    titleRest: 'y organiza tu inscripción.',
    subtitle:
      'Busca carreras por nombre o área, revisa el plan de materias y consulta tus inscripciones.',
    primaryCta: { label: 'Mis Inscripciones', href: '/inscripciones' },
    secondaryCta: { label: 'Explorar Carreras', href: '#catalogo-carreras' },
  },
};

function obtenerPlanAcademico(carrera: Carrera): PlanAcademicoDetalle {
  const nombre = (carrera.nombre || '').toLowerCase();
  const materiasReales = (carrera.materias || []).map((m) => m.nombre).filter(Boolean);

  if (
    nombre.includes('programaci') ||
    nombre.includes('sistem') ||
    nombre.includes('inform') ||
    nombre.includes('soft')
  ) {
    return {
      resumen:
        carrera.descripcion?.trim() ||
        'Forma profesionales capaces de diseñar, desarrollar, desplegar y mantener aplicaciones web, móviles y sistemas de bases de datos para organizaciones modernas.',
      titulacion: 'Técnico Superior en Sistemas Informáticos',
      perfilEgresado: [
        'Desarrollo de software frontend, backend y APIs REST.',
        'Administración y modelado de bases de datos relacionales.',
        'Soporte técnico, redes locales y seguridad básica.',
      ],
      campoLaboral: [
        'Desarrollador Full-Stack Junior',
        'Administrador de Bases de Datos',
        'Soporte TI y Redes',
        'Freelance de Desarrollo Web',
      ],
      planPorAnio: [
        {
          anio: '1.º Año — Fundamentos',
          materias: [
            'Lógica y Algoritmos',
            'Programación I',
            'Matemática Aplicada',
            'Arquitectura de Computadoras',
            'Ofimática y Herramientas Digitales',
          ],
        },
        {
          anio: '2.º Año — Desarrollo y Datos',
          materias: [
            'Programación Web II',
            'Bases de Datos I y II',
            'Redes de Computadoras',
            'Análisis y Diseño de Sistemas',
            'Ingeniería de Software',
          ],
        },
        {
          anio: '3.º Año — Especialización',
          materias: [
            'Desarrollo de Aplicaciones Móviles',
            'Seguridad Informática',
            'Taller de Grado / Proyecto Final',
            'Emprendimiento Tecnológico',
            'Prácticas Laborales',
          ],
        },
      ],
    };
  }

  const primerAnio = [
    ...materiasReales.slice(0, 2),
    'Fundamentos de la Especialidad',
    'Matemática y Lógica Técnica',
    'Comunicación y Redacción Técnica',
  ].slice(0, 5);

  return {
    resumen:
      carrera.descripcion?.trim() ||
      'Programa de formación técnica superior diseñado para combinar teoría sólida con práctica intensiva orientada al mercado laboral actual.',
    titulacion: `Técnico Superior en ${carrera.nombre}`,
    perfilEgresado: [
      'Aplicación práctica de metodologías y herramientas del área.',
      'Gestión responsable de proyectos y trabajo colaborativo.',
      'Resolución técnica de problemas reales en entornos productivos.',
    ],
    campoLaboral: [
      'Empresas e Instituciones del Sector',
      'Asistencia Técnica Especializada',
      'Consultoría Independiente',
      'Emprendimiento Propio',
    ],
    planPorAnio: [
      { anio: '1.º Año — Bases Técnicas', materias: primerAnio },
      {
        anio: '2.º Año — Desarrollo Aplicado',
        materias: [
          'Taller Práctico I',
          'Gestión de Proyectos Técnicos',
          'Normativa y Estándares del Área',
          'Herramientas Digitales Especializadas',
          'Inglés Técnico',
        ],
      },
      {
        anio: '3.º Año — Consolidación',
        materias: [
          'Taller Práctico II',
          'Emprendimiento y Plan de Negocios',
          'Ética Profesional',
          'Prácticas Laborales Supervisadas',
          'Proyecto Final de Titulación',
        ],
      },
    ],
  };
}

function FilaCarreraAlternada({
  carrera,
  index,
  esVisitante,
  onSelect,
}: {
  carrera: Carrera;
  index: number;
  esVisitante: boolean;
  onSelect: (carrera: Carrera) => void;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(index === 0);

  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [visible]);

  const invertido = index % 2 === 1;
  const imgSrc = carrera.imagen || CARRERA_IMAGES[index % CARRERA_IMAGES.length];
  const detalle = obtenerPlanAcademico(carrera);

  return (
    <article
      ref={ref}
      className={`grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center transition-all duration-700 ease-out ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
      }`}
    >
      <div className={invertido ? 'lg:col-span-6 lg:order-2' : 'lg:col-span-6 lg:order-1'}>
        <div className="group relative overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-blue-50 via-slate-50 to-white aspect-[16/10] shadow-sm">
          <img
            src={imgSrc}
            alt={carrera.nombre}
            className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute top-3 left-3 flex items-center gap-2">
            <span className="rounded-full bg-slate-900/80 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
              {carrera.modalidad || 'Presencial'}
            </span>
            <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-[#0056D2] shadow-sm">
              {carrera.duracion || '3 años'}
            </span>
          </div>
        </div>
      </div>

      <div
        className={
          invertido
            ? 'lg:col-span-6 lg:order-1 space-y-4'
            : 'lg:col-span-6 lg:order-2 space-y-4'
        }
      >
        <p className="text-xs font-extrabold uppercase tracking-widest text-[#0056D2]">
          Carrera #{String(index + 1).padStart(2, '0')} · {carrera.nivel || 'Técnico Superior'}
        </p>

        <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          {carrera.nombre}
        </h3>

        <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
          {carrera.descripcion?.trim() ? carrera.descripcion : detalle.resumen}
        </p>

        <ul className="space-y-2 pt-1">
          {detalle.perfilEgresado.map((item) => (
            <li key={item} className="flex items-start gap-2.5 text-sm text-slate-700">
              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0056D2]" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <button
            type="button"
            onClick={() => onSelect(carrera)}
            className="px-5 py-2.5 rounded-xl bg-[#0056D2] text-white text-sm font-bold transition hover:bg-[#0044a8] hover:-translate-y-0.5 cursor-pointer"
          >
            Más información →
          </button>

          {!esVisitante && (
            <Link
              href="/inscripciones"
              className="text-sm font-semibold text-[#0056D2] hover:underline"
            >
              Inscribirse
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

export default function HomePage() {
  const [carreras, setCarreras] = useState<Carrera[]>([]);
  const [loading, setLoading] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [filtroActivo, setFiltroActivo] = useState<string>('todas');
  const [role, setRole] = useState<string>('visitante');

  const [slideIndex, setSlideIndex] = useState(0);
  const [carreraSeleccionada, setCarreraSeleccionada] = useState<Carrera | null>(null);

  const esGestion = role === 'admin' || role === 'director';
  const esVisitante = role === 'visitante';

  const cargarCarreras = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/carrera');
      const raw = res?.data;
      const lista = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
          ? raw.data
          : null;

      if (lista && lista.length > 0) {
        setCarreras(lista);
      } else {
        setCarreras(CARRERAS_BASE);
      }
    } catch {
      setCarreras(CARRERAS_BASE);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const savedRole = window.localStorage.getItem('academy_role') || 'visitante';
    setRole(savedRole);
    cargarCarreras();

    const onRoleChange = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      const nextRole =
        customEvent.detail || window.localStorage.getItem('academy_role') || 'visitante';
      setRole(nextRole);
      setFiltroActivo('todas');
      cargarCarreras();
    };

    window.addEventListener('academy-role-change', onRoleChange);
    return () => window.removeEventListener('academy-role-change', onRoleChange);
  }, [cargarCarreras]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 3600);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!carreraSeleccionada) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCarreraSeleccionada(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [carreraSeleccionada]);

  const currentCopy = ROLE_COPY[role] || ROLE_COPY.visitante;

  const carrerasFiltradas = useMemo(() => {
    return carreras.filter((c) => {
      const q = busqueda.trim().toLowerCase();
      const coincideTexto =
        !q ||
        c.nombre?.toLowerCase().includes(q) ||
        c.descripcion?.toLowerCase().includes(q) ||
        c.area?.toLowerCase().includes(q) ||
        c.materias?.some((m) => m.nombre?.toLowerCase().includes(q));

      if (!coincideTexto) return false;

      if (!esGestion) return true;
      if (filtroActivo === 'con-descripcion') return Boolean(c.descripcion?.trim());
      if (filtroActivo === 'sin-descripcion') return !c.descripcion?.trim();
      return true;
    });
  }, [carreras, busqueda, filtroActivo, esGestion]);

  const detalleModal = useMemo(
    () => (carreraSeleccionada ? obtenerPlanAcademico(carreraSeleccionada) : null),
    [carreraSeleccionada]
  );

  return (
    <main className="bg-white text-slate-900 overflow-x-clip">
      <style jsx global>{`
        @keyframes modalPopIn {
          from {
            opacity: 0;
            transform: translateY(12px) scale(0.97);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        .animate-modal-in {
          animation: modalPopIn 0.24s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
      `}</style>

      {/* HERO */}
      <section className="relative z-10 bg-[#0056D2] text-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-5 py-6 md:px-10 md:py-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 space-y-4 z-10">
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.08]">
              {currentCopy.titleHighlight} {currentCopy.titleRest}
            </h1>

            <p className="text-base md:text-lg text-blue-100 max-w-xl leading-relaxed">
              {currentCopy.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href={currentCopy.primaryCta.href}
                className="px-6 py-3.5 rounded-lg bg-white text-[#0056D2] font-bold text-sm transition-transform duration-200 hover:-translate-y-0.5"
              >
                {currentCopy.primaryCta.label} →
              </Link>

              <Link
                href={currentCopy.secondaryCta.href}
                className="px-6 py-3.5 rounded-lg border border-white/75 text-white font-semibold text-sm transition-colors hover:bg-white/10"
              >
                {currentCopy.secondaryCta.label} ↗
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 flex items-center justify-center">
            <div className="relative w-full max-w-[920px] h-[440px] sm:h-[520px] lg:h-[560px] py-3">
              {HERO_SLIDES.map((slide, idx) => {
                const activa = idx === slideIndex;
                return (
                  <div
                    key={slide.src}
                    className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                      activa ? 'opacity-100 z-10' : 'opacity-0 z-0'
                    }`}
                  >
                    <img
                      src={slide.src}
                      alt={slide.alt}
                      loading="eager"
                      className={`w-full h-full object-contain select-none pointer-events-none ${slide.imgClass}`}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* FRANJA INSTITUCIONAL */}
      <section className="relative z-20 bg-slate-50 border-b border-slate-200 py-4">
        <div className="max-w-7xl mx-auto px-5 md:px-10 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
          <span className="font-bold text-slate-800 uppercase text-[11px]">
            Plan Académico Institucional
          </span>
          <div className="flex flex-wrap items-center gap-3 font-medium">
            {[
              'Formación Técnica',
              'Seguimiento por Curso',
              'Control de Matrícula',
              'Evaluación Continua',
            ].map((item) => (
              <span
                key={item}
                className="px-3 py-1 rounded-full bg-white border border-slate-200"
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* CATÁLOGO DE CARRERAS (ESTILO UDEMY ALTERNADO) */}
      <section
        id="catalogo-carreras"
        className="max-w-7xl mx-auto px-5 py-14 md:px-10 space-y-12"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-widest text-[#0056D2]">
              Oferta de la Academia
            </p>
            <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900">
              Carreras disponibles
            </h2>
          </div>

          <div className="flex items-center w-full lg:w-96 bg-white border border-slate-300 rounded-full pl-4 pr-1.5 py-1 focus-within:border-[#0056D2] transition">
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar carrera o materia..."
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
              { id: 'todas', label: 'Todas las carreras' },
              { id: 'con-descripcion', label: 'Con detalle de carrera' },
              { id: 'sin-descripcion', label: 'Sin detalle' },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setFiltroActivo(pill.id)}
                className={`px-4 py-2 rounded-full text-xs font-semibold border cursor-pointer transition ${
                  filtroActivo === pill.id
                    ? 'bg-[#0056D2] text-white border-[#0056D2]'
                    : 'bg-white text-slate-700 border-slate-300 hover:border-slate-400'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="space-y-12">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center animate-pulse"
              >
                <div className="lg:col-span-6 h-64 rounded-3xl bg-slate-100" />
                <div className="lg:col-span-6 space-y-3">
                  <div className="h-4 w-32 rounded bg-slate-200" />
                  <div className="h-8 w-3/4 rounded bg-slate-200" />
                  <div className="h-20 w-full rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : carrerasFiltradas.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-700">
              No hay carreras que coincidan con tu búsqueda.
            </p>
            {esGestion && (
              <Link
                href="/materias"
                className="inline-block text-xs font-semibold text-[#0056D2] hover:underline"
              >
                Registrar una carrera →
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-16 md:space-y-20">
            {carrerasFiltradas.map((carrera, idx) => (
              <FilaCarreraAlternada
                key={String(carrera.id ?? idx)}
                carrera={carrera}
                index={idx}
                esVisitante={esVisitante}
                onSelect={setCarreraSeleccionada}
              />
            ))}
          </div>
        )}
      </section>

      {/* MODAL EMERGENTE: FICHA ACADÉMICA COMPLETA */}
      {carreraSeleccionada && detalleModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[3px] flex items-center justify-center p-4"
          onClick={() => setCarreraSeleccionada(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-carrera-titulo"
        >
          <div
            className="animate-modal-in w-full max-w-2xl max-h-[88vh] rounded-3xl bg-white border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-[#0056D2] to-[#0b66e8] text-white px-6 py-5 flex items-start justify-between gap-4 shrink-0">
              <div className="space-y-1">
                <span className="inline-block text-[10px] font-bold uppercase tracking-widest bg-white/15 px-2.5 py-0.5 rounded-full">
                  {carreraSeleccionada.nivel || 'Técnico Superior'}
                </span>
                <h3
                  id="modal-carrera-titulo"
                  className="text-2xl font-extrabold leading-tight"
                >
                  {carreraSeleccionada.nombre}
                </h3>
                <p className="text-xs text-blue-100">
                  Título otorgado:{' '}
                  <span className="font-semibold text-white">
                    {detalleModal.titulacion}
                  </span>
                </p>
              </div>

              <button
                type="button"
                aria-label="Cerrar ventana"
                onClick={() => setCarreraSeleccionada(null)}
                className="h-9 w-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-sm font-bold cursor-pointer shrink-0 transition"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-6 overflow-y-auto text-sm text-slate-700">
              <p className="leading-relaxed text-slate-600">{detalleModal.resumen}</p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                    Duración
                  </p>
                  <p className="font-extrabold text-slate-900 mt-0.5">
                    {carreraSeleccionada.duracion || '3 años'}
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                    Modalidad
                  </p>
                  <p className="font-extrabold text-slate-900 mt-0.5">
                    {carreraSeleccionada.modalidad || 'Presencial'}
                  </p>
                </div>

                <div className="rounded-2xl bg-blue-50/70 border border-blue-100 p-3.5 col-span-2 sm:col-span-1">
                  <p className="text-[10px] uppercase tracking-wider text-[#0056D2] font-bold">
                    Régimen
                  </p>
                  <p className="font-extrabold text-slate-900 mt-0.5">Anual / Semestral</p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                    Plan de estudios (3 años)
                  </h4>
                  <span className="text-[11px] font-semibold text-slate-500">
                    Malla referencial
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {detalleModal.planPorAnio.map((bloque) => (
                    <div
                      key={bloque.anio}
                      className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 space-y-2.5"
                    >
                      <p className="text-xs font-extrabold text-[#0056D2]">
                        {bloque.anio}
                      </p>
                      <ul className="space-y-1.5">
                        {bloque.materias.map((materia) => (
                          <li
                            key={materia}
                            className="text-xs text-slate-700 font-medium flex items-start gap-2"
                          >
                            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-[#0056D2] shrink-0" />
                            <span>{materia}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div className="rounded-2xl border border-slate-200/80 p-4 space-y-2">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                    Perfil del egresado
                  </h4>
                  <ul className="space-y-1.5">
                    {detalleModal.perfilEgresado.map((item) => (
                      <li
                        key={item}
                        className="text-xs text-slate-600 flex items-start gap-2"
                      >
                        <span className="text-[#0056D2] font-bold">✓</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl border border-slate-200/80 p-4 space-y-2">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                    Campo laboral
                  </h4>
                  <div className="flex flex-wrap gap-2 pt-0.5">
                    {detalleModal.campoLaboral.map((puesto) => (
                      <span
                        key={puesto}
                        className="text-[11px] font-semibold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-full"
                      >
                        {puesto}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200/80 flex items-center justify-between gap-3 shrink-0">
              <span className="text-[11px] text-slate-500">
                Información académica referencial
              </span>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setCarreraSeleccionada(null)}
                  className="px-4 py-2 rounded-full border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-white cursor-pointer"
                >
                  Cerrar
                </button>
                {!esVisitante && (
                  <Link
                    href="/inscripciones"
                    onClick={() => setCarreraSeleccionada(null)}
                    className="px-4 py-2 rounded-full bg-[#0056D2] text-white text-xs font-bold hover:bg-[#0044a8]"
                  >
                    Ir a inscripciones →
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}