'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

type CarreraRef = {
  id: number;
  nombre: string;
};

type InscripcionApi = {
  id: number;
  carrera?: CarreraRef | null;
  carreraId?: number;
  carreraNombre?: string;
  materia?: { id?: number; codigo?: string; nombre?: string } | null;
  materiaId?: number;
  materiaNombre?: string;
};

type NotaApi = {
  id: number;
  puntaje?: number | string;
  calificacion?: number | string;
  nota?: number | string;
  observacion?: string;
  materiaId?: number;
  inscripcionId?: number;
  materia?: { id?: number; nombre?: string } | string | null;
  inscripcion?: {
    id: number;
    materiaId?: number;
    materia?: { id?: number; nombre?: string } | null;
    carrera?: { nombre?: string } | null;
  } | null;
};

type UsuarioSesion = {
  id: number;
  nombre?: string;
  apellido?: string;
  correo?: string;
  email?: string;
  rol?: string;
  carrera?: CarreraRef | null;
  carreraId?: number | null;
  carreras?: CarreraRef[];
  usuarioCarreras?: Array<{ carrera?: CarreraRef | null; carreraId?: number }>;
};

function decodificarJwtPayload(valor: string): Record<string, any> | null {
  const partes = valor.split('.');
  if (partes.length !== 3) return null;
  try {
    const base64 = partes[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function extraerTokenStorage(): string | null {
  if (typeof window === 'undefined') return null;
  const claves = ['token', 'access_token', 'accessToken', 'authToken', 'jwt'];
  for (const store of [window.localStorage, window.sessionStorage]) {
    for (const k of claves) {
      const val = store.getItem(k);
      if (val && val.trim()) return val.trim().replace(/^"|"$/g, '');
    }
    for (let i = 0; i < store.length; i++) {
      const k = store.key(i);
      if (!k) continue;
      const raw = store.getItem(k);
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw);
        const t = parsed?.token ?? parsed?.access_token ?? parsed?.accessToken;
        if (typeof t === 'string' && t.trim()) return t.trim();
      } catch {
        // ignorar
      }
    }
  }
  return null;
}

function extraerUsuarioDesdeValor(raw: string): UsuarioSesion | null {
  const limpio = raw.trim();
  if (!limpio) return null;

  const jwtPayload = decodificarJwtPayload(limpio);
  if (jwtPayload) {
    const id = Number(jwtPayload.sub ?? jwtPayload.id ?? jwtPayload.userId);
    if (!Number.isNaN(id) && id > 0) {
      return {
        id,
        nombre: jwtPayload.nombre ?? jwtPayload.name,
        apellido: jwtPayload.apellido ?? jwtPayload.lastName,
        correo: jwtPayload.correo ?? jwtPayload.email,
        rol: jwtPayload.rol ?? jwtPayload.role,
      };
    }
  }

  try {
    const parsed = JSON.parse(limpio);
    if (!parsed || typeof parsed !== 'object') return null;

    const candidato =
      parsed.usuario ??
      parsed.user ??
      parsed.perfil ??
      parsed.data?.usuario ??
      parsed.data?.user ??
      parsed;

    if (candidato && typeof candidato === 'object') {
      const id = Number(candidato.id ?? candidato.sub ?? candidato.userId);
      if (!Number.isNaN(id) && id > 0) {
        return { ...(candidato as UsuarioSesion), id };
      }
    }

    const token = parsed.token ?? parsed.access_token ?? parsed.accessToken ?? parsed.jwt;
    if (typeof token === 'string') {
      return extraerUsuarioDesdeValor(token);
    }
  } catch {
    // No es JSON válido
  }

  return null;
}

function leerUsuarioStorage(): UsuarioSesion | null {
  if (typeof window === 'undefined') return null;

  const clavesPrioritarias = [
    'academy_user',
    'usuario',
    'user',
    'auth_user',
    'auth',
    'session',
    'perfil',
    'student',
    'currentUser',
    'token',
    'access_token',
    'authToken',
  ];

  for (const store of [window.localStorage, window.sessionStorage]) {
    for (const clave of clavesPrioritarias) {
      const raw = store.getItem(clave);
      if (!raw) continue;
      const usuario = extraerUsuarioDesdeValor(raw);
      if (usuario?.id) return usuario;
    }

    for (let i = 0; i < store.length; i++) {
      const clave = store.key(i);
      if (!clave) continue;
      const raw = store.getItem(clave);
      if (!raw) continue;
      const usuario = extraerUsuarioDesdeValor(raw);
      if (usuario?.id) return usuario;
    }
  }

  return null;
}

function deducirCarreraPorMaterias(inscripciones: InscripcionApi[]): string | null {
  const texto = inscripciones
    .map((i) => `${i.materia?.codigo ?? ''} ${i.materia?.nombre ?? i.materiaNombre ?? ''}`)
    .join(' ')
    .toLowerCase();

  if (texto.includes('aut-') || texto.includes('diésel') || texto.includes('diesel') || texto.includes('obd-ii')) {
    return 'Mecánica Automotriz y Diésel';
  }
  if (texto.includes('elm-') || texto.includes('oleohidráulica') || texto.includes('subestaciones')) {
    return 'Electromecánica Industrial';
  }
  if (texto.includes('mec-') || texto.includes('plc') || texto.includes('robótica')) {
    return 'Mecatrónica y Automatización';
  }
  if (texto.includes('sld-') || texto.includes('soldadura') || texto.includes('torno')) {
    return 'Soldadura y Metalmecánica';
  }
  if (texto.includes('ref-') || texto.includes('frigorífico') || texto.includes('hvac')) {
    return 'Refrigeración y Climatización Industrial';
  }
  return null;
}

function deducirNivelMateria(codigo?: string): string {
  const limpio = (codigo || '').toUpperCase();
  if (/-2\d\d/.test(limpio) || /\b2\d\d\b/.test(limpio)) {
    return '2do año';
  }
  return '1er año';
}

function obtenerIniciales(nombre?: string, apellido?: string, correo?: string): string {
  const n = (nombre || '').trim();
  const a = (apellido || '').trim();
  if (n && a) return `${n[0]}${a[0]}`.toUpperCase();
  const base = (n || correo || 'E').trim();
  const partes = base.split(/\s+/);
  if (partes.length >= 2) {
    return `${partes[0][0]}${partes[1][0]}`.toUpperCase();
  }
  return base.slice(0, 2).toUpperCase();
}

function obtenerValorNota(n: NotaApi): number | null {
  const raw = n.puntaje ?? n.calificacion ?? n.nota;
  if (raw === null || raw === undefined || raw === '') return null;
  const num = Number(raw);
  return Number.isNaN(num) ? null : num;
}

export default function InscripcionesPage() {
  const router = useRouter();
  const [usuario, setUsuario] = useState<UsuarioSesion | null>(null);
  const [rolStorage, setRolStorage] = useState<string>('visitante');
  const [carrerasAsignadas, setCarrerasAsignadas] = useState<CarreraRef[]>([]);
  const [inscripciones, setInscripciones] = useState<InscripcionApi[]>([]);
  const [cargandoPerfil, setCargandoPerfil] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [notas, setNotas] = useState<NotaApi[]>([]);
  const [cargandoNotas, setCargandoNotas] = useState(false);
  const [errorNotas, setErrorNotas] = useState<string | null>(null);

  const [busquedaMateria, setBusquedaMateria] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<'todas' | 'calificadas' | 'sin_nota'>('todas');

  useEffect(() => {
    let cancelado = false;

    async function cargarDatos() {
      setCargandoPerfil(true);
      setError(null);

      const roleActual =
        typeof window !== 'undefined'
          ? (window.localStorage.getItem('academy_role') || 'visitante').toLowerCase()
          : 'visitante';
      if (!cancelado) setRolStorage(roleActual);

      const sesion = leerUsuarioStorage();
      if (!sesion?.id) {
        if (!cancelado) setCargandoPerfil(false);
        return;
      }

      if (!cancelado) setUsuario(sesion);

      const rolUsuario = String(sesion.rol || roleActual).toLowerCase();
      if (rolUsuario && rolUsuario !== 'estudiante' && rolUsuario !== 'visitante') {
        router.replace('/notas');
        return;
      }

      const token = extraerTokenStorage();
      const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};

      try {
        let usuarioActual: UsuarioSesion = sesion;
        const resUser = await fetch(`${API_URL}/usuarios/${sesion.id}`, { headers });
        if (resUser.ok) {
          const dataUser = await resUser.json();
          usuarioActual = dataUser?.usuario ?? dataUser ?? sesion;
          if (!cancelado) setUsuario(usuarioActual);
        }

        const resInsc = await fetch(
          `${API_URL}/inscripciones/estudiante/${sesion.id}`,
          { headers }
        );
        let listaInsc: InscripcionApi[] = [];
        if (resInsc.ok) {
          const dataInsc = await resInsc.json();
          listaInsc = Array.isArray(dataInsc) ? dataInsc : [];
          if (!cancelado) setInscripciones(listaInsc);
        }

        const resCarreras = await fetch(`${API_URL}/carrera`, { headers });
        const listaCarreras: CarreraRef[] = resCarreras.ok
          ? await resCarreras.json().then((d) => (Array.isArray(d) ? d : []))
          : [];

        const mapaCarreras = new Map<number, CarreraRef>();
        const registrarCarrera = (id?: number | null, nombre?: string | null) => {
          if (!id || Number.isNaN(Number(id))) return;
          const idNum = Number(id);
          const nombreResuelto =
            nombre ||
            listaCarreras.find((c) => c.id === idNum)?.nombre ||
            `Carrera #${idNum}`;
          mapaCarreras.set(idNum, { id: idNum, nombre: nombreResuelto });
        };

        if (usuarioActual?.carrera?.id) {
          registrarCarrera(usuarioActual.carrera.id, usuarioActual.carrera.nombre);
        }
        if (usuarioActual?.carreraId) {
          registrarCarrera(usuarioActual.carreraId);
        }
        if (Array.isArray(usuarioActual?.carreras)) {
          usuarioActual.carreras.forEach((c) => registrarCarrera(c.id, c.nombre));
        }
        if (Array.isArray(usuarioActual?.usuarioCarreras)) {
          usuarioActual.usuarioCarreras.forEach((uc) =>
            registrarCarrera(uc.carrera?.id ?? uc.carreraId)
          );
        }
        for (const i of listaInsc) {
          registrarCarrera(i.carrera?.id ?? i.carreraId, i.carreraNombre);
        }

        if (mapaCarreras.size === 0) {
          const endpointsUsuarioCarrera = [
            `${API_URL}/carrera/usuario/${sesion.id}`,
            `${API_URL}/usuario-carrera/usuario/${sesion.id}`,
          ];
          for (const url of endpointsUsuarioCarrera) {
            const r = await fetch(url, { headers }).catch(() => null);
            if (!r || !r.ok) continue;
            const d = await r.json().catch(() => null);
            if (Array.isArray(d)) {
              d.forEach((item: any) =>
                registrarCarrera(
                  item?.carrera?.id ?? item?.carrera_id ?? item?.carreraId ?? item?.id,
                  item?.carrera?.nombre ?? item?.nombre
                )
              );
            }
            if (mapaCarreras.size > 0) break;
          }
        }

        if (!cancelado) {
          setCarrerasAsignadas(Array.from(mapaCarreras.values()));
        }
      } catch {
        if (!cancelado) {
          setError('No se pudo verificar el estado académico del estudiante.');
        }
      } finally {
        if (!cancelado) setCargandoPerfil(false);
      }
    }

    cargarDatos();
    return () => {
      cancelado = true;
    };
  }, [router]);

  // Carga directa de notas al tener inscripciones (sin botón toggle)
  useEffect(() => {
    if (!usuario?.id || inscripciones.length === 0) return;
    let cancelado = false;

    async function cargarNotasDirecto() {
      setCargandoNotas(true);
      setErrorNotas(null);

      const token = extraerTokenStorage();
      const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};

      try {
        const idsInscripcion = inscripciones.map((i) => i.id);
        const respuestas = await Promise.all(
          idsInscripcion.map((id) =>
            fetch(`${API_URL}/notas/inscripcion/${id}`, { headers }).then((r) =>
              r.ok ? r.json() : []
            )
          )
        );
        let acumuladas: NotaApi[] = respuestas.flatMap((d) => (Array.isArray(d) ? d : []));

        if (acumuladas.length === 0) {
          const resAll = await fetch(`${API_URL}/notas`, { headers });
          if (resAll.ok) {
            const allData = await resAll.json();
            if (Array.isArray(allData)) {
              acumuladas = allData.filter(
                (n: any) =>
                  n?.estudianteId === usuario?.id ||
                  n?.inscripcion?.estudianteId === usuario?.id ||
                  n?.inscripcion?.usuarioId === usuario?.id
              );
            }
          }
        }

        if (!cancelado) setNotas(acumuladas);
      } catch {
        if (!cancelado) setErrorNotas('No se pudieron cargar tus calificaciones.');
      } finally {
        if (!cancelado) setCargandoNotas(false);
      }
    }

    cargarNotasDirecto();
    return () => {
      cancelado = true;
    };
  }, [usuario?.id, inscripciones]);

  const notasPorInscripcion = useMemo(() => {
    const map = new Map<number, NotaApi>();
    for (const n of notas) {
      const insId = Number(n.inscripcionId ?? n.inscripcion?.id ?? 0);
      if (insId > 0) map.set(insId, n);
    }
    return map;
  }, [notas]);

  const inscripcionesFiltradas = useMemo(() => {
    const q = busquedaMateria.trim().toLowerCase();
    return inscripciones.filter((ins) => {
      const nombre = (ins.materia?.nombre || ins.materiaNombre || '').toLowerCase();
      const codigo = (ins.materia?.codigo || '').toLowerCase();
      const coincideTexto = !q || nombre.includes(q) || codigo.includes(q);
      if (!coincideTexto) return false;

      if (filtroEstado === 'todas') return true;
      const tieneNota = notasPorInscripcion.has(Number(ins.id));
      return filtroEstado === 'calificadas' ? tieneNota : !tieneNota;
    });
  }, [inscripciones, busquedaMateria, filtroEstado, notasPorInscripcion]);

  const nombreCarreraMostrado =
    carrerasAsignadas.length >= 1
      ? carrerasAsignadas.map((c) => c.nombre).join(', ')
      : deducirCarreraPorMaterias(inscripciones);

  const tieneMatricula = carrerasAsignadas.length > 0 || inscripciones.length > 0;
  const nombreCompleto = [usuario?.nombre, usuario?.apellido].filter(Boolean).join(' ');

  return (
    <main className="min-h-screen bg-white text-slate-900">
      {/* Banner superior */}
      <section className="w-full bg-gradient-to-r from-[#0047b3] to-[#0056D2] text-white border-b border-blue-700/30">
        <div className="max-w-7xl mx-auto px-5 py-9 md:px-10">
          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-widest text-blue-200">
              Portal estudiantil · DieselSoft Academy
            </p>
            <h1 className="text-2xl md:text-4xl font-extrabold tracking-tight">
              Mi Carrera e Inscripciones
            </h1>
            <p className="text-sm md:text-base text-blue-100 max-w-2xl">
              Consulta tu carrera asignada, las materias de tu malla y tus calificaciones registradas.
            </p>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-5 py-8 md:px-10 space-y-6">
        {cargandoPerfil && (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 animate-pulse space-y-4">
            <div className="h-5 w-40 rounded-full bg-slate-200" />
            <div className="h-8 w-2/3 rounded-lg bg-slate-200" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-3">
              {[...Array(6)].map((_, idx) => (
                <div key={idx} className="h-20 rounded-xl bg-slate-100" />
              ))}
            </div>
          </div>
        )}

        {!cargandoPerfil && !usuario && (
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-8 space-y-4 max-w-2xl">
            <h2 className="text-xl font-bold text-slate-900">
              Inicia sesión para ver tu carrera
            </h2>
            <p className="text-sm text-slate-600">
              Rol actual: <strong className="capitalize">{rolStorage}</strong>. Inicia sesión con tu
              cuenta de estudiante para ver tu matrícula y materias.
            </p>
            <Link
              href="/login"
              className="inline-flex items-center rounded-xl bg-[#0056D2] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0044A8] transition"
            >
              Iniciar sesión
            </Link>
          </div>
        )}

        {!cargandoPerfil && usuario && tieneMatricula && (
          <div className="space-y-6">
            {/* Cabecera de carrera del estudiante */}
            <div className="rounded-2xl border border-blue-200/80 bg-[#0056D2] text-white p-6 md:p-7 shadow-sm">
              <div className="flex items-start gap-4">
                <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-xl bg-white/15 border border-white/25 text-base font-extrabold tracking-wide">
                  {obtenerIniciales(
                    usuario.nombre,
                    usuario.apellido,
                    usuario.correo || usuario.email
                  )}
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/25 px-2.5 py-0.5 text-xs font-semibold text-white">
                      <span className="h-2 w-2 rounded-full bg-emerald-300" />
                      Matrícula activa
                    </span>
                    <span className="text-xs text-blue-100">
                      {nombreCompleto || usuario.correo || usuario.email}
                    </span>
                  </div>
                  <h2 className="text-xl md:text-2xl font-extrabold leading-snug">
                    {nombreCarreraMostrado
                      ? `Carrera de ${nombreCarreraMostrado}`
                      : 'Estudiante inscrito con matrícula activa'}
                  </h2>
                </div>
              </div>
            </div>

            {/* Materias inscritas */}
            {inscripciones.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 md:p-7 space-y-5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900">
                      Materias de tu carrera
                    </h3>
                    <p className="text-xs text-slate-500">
                      Mostrando {inscripcionesFiltradas.length} de {inscripciones.length} asignaturas
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <input
                      type="text"
                      value={busquedaMateria}
                      onChange={(e) => setBusquedaMateria(e.target.value)}
                      placeholder="Buscar por código o nombre..."
                      className="w-full sm:w-64 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0056D2] focus:outline-none focus:ring-2 focus:ring-blue-100"
                    />
                    <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-semibold">
                      {(
                        [
                          ['todas', 'Todas'],
                          ['calificadas', 'Con nota'],
                          ['sin_nota', 'Sin nota'],
                        ] as const
                      ).map(([key, label]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setFiltroEstado(key)}
                          className={`rounded-lg px-3 py-1.5 transition cursor-pointer ${
                            filtroEstado === key
                              ? 'bg-[#0056D2] text-white'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {inscripcionesFiltradas.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center text-sm text-slate-500">
                    No hay materias que coincidan con el filtro actual.
                  </div>
                ) : (
                  <ul className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                    {inscripcionesFiltradas.map((ins, idx) => {
                      const nombreMateria =
                        ins.materia?.nombre ||
                        ins.materiaNombre ||
                        `Materia #${ins.materia?.id ?? ins.materiaId ?? ins.id}`;
                      const codigoMateria = ins.materia?.codigo;
                      const notaAsociada = notasPorInscripcion.get(Number(ins.id));
                      const valorNota = notaAsociada ? obtenerValorNota(notaAsociada) : null;

                      return (
                        <li
                          key={ins.id}
                          className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3.5 transition hover:bg-white hover:border-[#0056D2]/40"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white border border-slate-200 text-xs font-extrabold text-slate-600 group-hover:bg-[#0056D2] group-hover:text-white group-hover:border-[#0056D2] transition-colors">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {codigoMateria && (
                                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                    {codigoMateria}
                                  </span>
                                )}
                                <span className="rounded-md bg-blue-50 border border-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-[#0056D2]">
                                  {deducirNivelMateria(codigoMateria)}
                                </span>
                              </div>
                              <p className="truncate text-sm font-semibold text-slate-900">
                                {nombreMateria}
                              </p>
                            </div>
                          </div>

                          {valorNota !== null ? (
                            <span className="inline-flex items-center rounded-lg bg-blue-50 border border-blue-200 px-2.5 py-1 text-xs font-extrabold text-[#0056D2] tabular-nums shrink-0">
                              Nota: {valorNota}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200/80 px-2.5 py-1 text-[11px] font-bold text-emerald-700 shrink-0">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                              Inscrito
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}

            {/* Calificaciones registradas (siempre visibles abajo) */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 md:p-7 space-y-4">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  Calificaciones registradas
                </h3>
                <p className="text-xs text-slate-500">
                  Historial actualizado de tus materias (escala 0–100, aprueba con 51).
                </p>
              </div>

              {cargandoNotas && (
                <p className="text-sm text-slate-500 animate-pulse">
                  Cargando tus calificaciones...
                </p>
              )}

              {errorNotas && (
                <p className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                  {errorNotas}
                </p>
              )}

              {!cargandoNotas && !errorNotas && notas.length === 0 && (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-5 py-6 text-center text-sm text-slate-600">
                  Aún no hay calificaciones publicadas para tus materias.
                </div>
              )}

              {!cargandoNotas && !errorNotas && notas.length > 0 && (
                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 text-xs uppercase">
                      <tr>
                        <th className="px-5 py-3 font-bold">Materia</th>
                        <th className="px-5 py-3 font-bold">Observación</th>
                        <th className="px-5 py-3 font-bold text-center">Estado</th>
                        <th className="px-5 py-3 font-bold text-right">Nota</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {notas.map((n) => {
                        const nombreMateria =
                          typeof n.materia === 'string'
                            ? n.materia
                            : n.materia?.nombre ||
                              n.inscripcion?.materia?.nombre ||
                              `Registro #${n.id}`;
                        const valorNum = obtenerValorNota(n);
                        const aprobado = valorNum !== null && valorNum >= 51;

                        return (
                          <tr key={n.id} className="hover:bg-blue-50/40 transition-colors">
                            <td className="px-5 py-3.5 font-semibold text-slate-900">
                              {nombreMateria}
                            </td>
                            <td className="px-5 py-3.5 text-slate-600">
                              {n.observacion || '—'}
                            </td>
                            <td className="px-5 py-3.5 text-center">
                              {valorNum === null ? (
                                <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                                  Sin nota
                                </span>
                              ) : aprobado ? (
                                <span className="inline-flex rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                                  Aprobado
                                </span>
                              ) : (
                                <span className="inline-flex rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                                  Reprobado
                                </span>
                              )}
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <span className="inline-flex min-w-[3.25rem] justify-center rounded-lg bg-blue-50 border border-blue-100 px-2.5 py-1 font-extrabold text-[#0056D2] tabular-nums">
                                {valorNum ?? '—'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {!cargandoPerfil && usuario && !tieneMatricula && (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 space-y-2 max-w-2xl">
            <h2 className="text-xl font-extrabold text-slate-900">
              Sin carrera ni materias asignadas
            </h2>
            <p className="text-sm text-slate-600">
              Tu cuenta todavía no tiene una matrícula registrada en el sistema. Coordina con
              administración o dirección académica para que te asignen carrera y materias.
            </p>
            {error && <p className="text-sm text-red-600">{error}</p>}
          </div>
        )}
      </section>
    </main>
  );
}