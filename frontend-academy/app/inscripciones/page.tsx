'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { api } from '../../api/axios';
import { useUserStore } from '../../store/useUserStore';

type CarreraItem = {
  id: number;
  nombre: string;
  codigo?: string;
  descripcion?: string;
  estado?: boolean;
};

type MatriculaRegistro = {
  id: number;
  estado?: boolean;
  usuario?: {
    id: number;
    nombre: string;
    email?: string;
    rol?: { nombre?: string };
  };
  usuarioId?: number;
};

function normalizarLista(data: any): any[] {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.carreras)) return data.carreras;
  if (Array.isArray(data?.materias)) return data.materias;
  if (Array.isArray(data?.inscripciones)) return data.inscripciones;
  return [];
}

export default function InscripcionesPage() {
  const { usuarios, fetchUsuarios } = useUserStore();
  const [carreras, setCarreras] = useState<CarreraItem[]>([]);
  const [materias, setMaterias] = useState<any[]>([]);
  const [materiasDeCarrera, setMateriasDeCarrera] = useState<any[]>([]);
  const [matriculadosCarrera, setMatriculadosCarrera] = useState<MatriculaRegistro[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [inscripciones, setInscripciones] = useState<any[]>([]);

  const [carreraActivaId, setCarreraActivaId] = useState<string>('');
  const [carreraSeleccionada, setCarreraSeleccionada] = useState<string>('');
  const [estudianteId, setEstudianteId] = useState('');
  const [materiaId, setMateriaId] = useState('');

  const [loading, setLoading] = useState(true);
  const [loadingCarrera, setLoadingCarrera] = useState(false);
  const [role, setRole] = useState<string>('visitante');
  const [matriculando, setMatriculando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const rolNormalizado = role.toLowerCase();
  const esEstudiante = rolNormalizado === 'estudiante';
  const esDocente = rolNormalizado === 'docente';
  const puedeGestionar = rolNormalizado === 'admin' || rolNormalizado === 'director';
  const puedeRegistrarInscripcion = esEstudiante || puedeGestionar;

  const estudianteActual = useMemo(() => {
    const rawSession =
      typeof window !== 'undefined' ? window.localStorage.getItem('academy_user') : null;
    if (rawSession) {
      try {
        const parsed = JSON.parse(rawSession);
        if (parsed?.id) {
          const match = usuarios.find((u: any) => Number(u.id) === Number(parsed.id));
          return match || parsed;
        }
      } catch {
        // continúa con búsqueda por rol
      }
    }

    if (!Array.isArray(usuarios) || usuarios.length === 0) return null;

    const rolEstudianteIds = roles
      .filter((r: any) => String(r.nombre).toLowerCase() === 'estudiante')
      .map((r: any) => r.id);

    const porRol = usuarios.find((u: any) => {
      const uRolNombre = String(u?.rol?.nombre || '').toLowerCase();
      const uRolId = u?.rolId ?? u?.rol?.id;
      return uRolNombre === 'estudiante' || rolEstudianteIds.includes(uRolId);
    });

    return porRol || usuarios[0];
  }, [usuarios, roles]);

  const cargarDetalleCarrera = useCallback(async (idCarrera: string) => {
    if (!idCarrera) {
      setMateriasDeCarrera([]);
      setMatriculadosCarrera([]);
      return;
    }

    setLoadingCarrera(true);
    try {
      const [resMat, resUsers] = await Promise.all([
        api.get(`/carrera/${idCarrera}/materias`).catch(() => ({ data: [] })),
        api.get(`/carrera/${idCarrera}/usuarios`).catch(() => ({ data: [] })),
      ]);

      const listaMat = normalizarLista(resMat.data).map((item: any) =>
        item?.materia ? { ...item.materia, semestre: item.semestre } : item
      );
      setMateriasDeCarrera(listaMat);
      setMatriculadosCarrera(normalizarLista(resUsers.data));
    } finally {
      setLoadingCarrera(false);
    }
  }, []);

  const detectarCarreraDeUsuario = useCallback(
    async (listaCarreras: CarreraItem[], idUsuario: number) => {
      for (const c of listaCarreras) {
        try {
          const res = await api.get(`/carrera/${c.id}/usuarios`);
          const registros = normalizarLista(res.data);
          const estaMatriculado = registros.some(
            (reg: any) => Number(reg?.usuario?.id ?? reg?.usuarioId) === Number(idUsuario)
          );
          if (estaMatriculado) {
            return String(c.id);
          }
        } catch {
          // sigue buscando en la siguiente carrera
        }
      }
      return '';
    },
    []
  );

  const cargarDatos = useCallback(async () => {
    setLoading(true);
    try {
      const [resMat, resIns, resRoles, resCarreras] = await Promise.all([
        api.get('/materias').catch(() => ({ data: [] })),
        api.get('/inscripciones').catch(() => ({ data: [] })),
        api.get('/roles').catch(() => ({ data: [] })),
        api.get('/carrera').catch(() => ({ data: [] })),
      ]);

      setMaterias(normalizarLista(resMat.data));
      setInscripciones(normalizarLista(resIns.data));
      setRoles(normalizarLista(resRoles.data));

      const listaCarreras: CarreraItem[] = normalizarLista(resCarreras.data);
      setCarreras(listaCarreras);

      if (esEstudiante && estudianteActual?.id && listaCarreras.length > 0) {
        const encontrada = await detectarCarreraDeUsuario(
          listaCarreras,
          Number(estudianteActual.id)
        );
        if (encontrada) {
          setCarreraActivaId(encontrada);
          setCarreraSeleccionada(encontrada);
          await cargarDetalleCarrera(encontrada);
        } else {
          setCarreraActivaId('');
          setMatriculadosCarrera([]);
          setMateriasDeCarrera([]);
        }
      } else if (listaCarreras.length > 0) {
        const idInicial = carreraSeleccionada || String(listaCarreras[0].id);
        setCarreraSeleccionada(idInicial);
        await cargarDetalleCarrera(idInicial);
      }
    } finally {
      setLoading(false);
    }
  }, [
    esEstudiante,
    estudianteActual?.id,
    carreraSeleccionada,
    detectarCarreraDeUsuario,
    cargarDetalleCarrera,
  ]);

  useEffect(() => {
    const savedRole = window.localStorage.getItem('academy_role') || 'visitante';
    setRole(savedRole);

    fetchUsuarios();
    cargarDatos();

    const onRoleChange = (e: Event) => {
      const ev = e as CustomEvent<string>;
      const nextRole = ev.detail || window.localStorage.getItem('academy_role') || 'visitante';
      setRole(nextRole);
      setErrorMsg('');
      setSuccessMsg('');
      setMateriaId('');
      fetchUsuarios();
      cargarDatos();
    };

    window.addEventListener('academy-role-change', onRoleChange);
    return () => window.removeEventListener('academy-role-change', onRoleChange);
  }, [fetchUsuarios, cargarDatos]);

  useEffect(() => {
    if (esEstudiante && estudianteActual?.id) {
      setEstudianteId(String(estudianteActual.id));
    } else if (!esEstudiante) {
      setEstudianteId('');
    }
  }, [esEstudiante, estudianteActual]);

  const handleMatricularCarrera = async () => {
    setErrorMsg('');
    setSuccessMsg('');

    if (esDocente) {
      setErrorMsg('El rol docente es de consulta; no puede matricular estudiantes.');
      return;
    }

    const targetUsuarioId = esEstudiante ? estudianteActual?.id : estudianteId;
    if (!targetUsuarioId || !carreraSeleccionada) {
      setErrorMsg('Selecciona una carrera y un estudiante para matricular.');
      return;
    }

    const body = { usuarioId: Number(targetUsuarioId) };
    const rutas = [
      `/carrera/${carreraSeleccionada}/usuarios`,
      `/carrera/${carreraSeleccionada}/asignar-usuario`,
    ];

    try {
      setMatriculando(true);
      let ok = false;
      let ultimoError: any = null;

      for (const ruta of rutas) {
        try {
          await api.post(ruta, body);
          ok = true;
          break;
        } catch (err: any) {
          ultimoError = err;
          if (err?.response?.status && err.response.status !== 404) {
            throw err;
          }
        }
      }

      if (!ok) {
        throw ultimoError || new Error('No se encontró la ruta POST para asignar usuario.');
      }

      if (esEstudiante) {
        setCarreraActivaId(carreraSeleccionada);
      }
      setMateriaId('');
      setSuccessMsg('Matrícula en carrera registrada.');
      await cargarDetalleCarrera(carreraSeleccionada);
    } catch (error: any) {
      const msg = error?.response?.data?.message;
      setErrorMsg(
        Array.isArray(msg)
          ? msg[0]
          : msg || 'No se pudo matricular en la carrera.'
      );
    } finally {
      setMatriculando(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!puedeRegistrarInscripcion) return;

    setErrorMsg('');
    setSuccessMsg('');

    const idAInscribir = esEstudiante ? estudianteActual?.id : estudianteId;

    if (!idAInscribir || !materiaId) {
      setErrorMsg(
        esEstudiante
          ? 'Selecciona una materia para inscribirte.'
          : 'Selecciona un estudiante y una materia.'
      );
      return;
    }

    try {
      setGuardando(true);
      await api.post('/inscripciones', {
        estudianteId: Number(idAInscribir),
        materiaId: Number(materiaId),
      });
      setSuccessMsg(
        esEstudiante
          ? 'Te has inscrito correctamente en la materia.'
          : 'Inscripción registrada con éxito.'
      );
      if (!esEstudiante) setEstudianteId('');
      setMateriaId('');
      cargarDatos();
    } catch (error: any) {
      const msg = error.response?.data?.message;
      setErrorMsg(Array.isArray(msg) ? msg[0] : msg || 'No se pudo registrar la inscripción.');
    } finally {
      setGuardando(false);
    }
  };

  const estudiantesMatriculadosIds = useMemo(() => {
    return new Set(
      matriculadosCarrera
        .map((r) => Number(r?.usuario?.id ?? r?.usuarioId))
        .filter((id) => !Number.isNaN(id) && id > 0)
    );
  }, [matriculadosCarrera]);

  const materiasDisponibles =
    materiasDeCarrera.length > 0 ? materiasDeCarrera : materias;

  const inscripcionesVisibles = useMemo(() => {
    if (esEstudiante) {
      if (!estudianteActual?.id) return [];
      return inscripciones.filter(
        (ins: any) =>
          Number(ins.estudianteId ?? ins.estudiante?.id) === Number(estudianteActual.id)
      );
    }

    if (esDocente && carreraSeleccionada) {
      if (estudiantesMatriculadosIds.size === 0) return [];
      return inscripciones.filter((ins: any) =>
        estudiantesMatriculadosIds.has(Number(ins.estudianteId ?? ins.estudiante?.id))
      );
    }

    return inscripciones;
  }, [
    inscripciones,
    esEstudiante,
    esDocente,
    estudianteActual,
    carreraSeleccionada,
    estudiantesMatriculadosIds,
  ]);

  const nombreCarreraActiva = useMemo(() => {
    const found = carreras.find(
      (c) => String(c.id) === String(esEstudiante ? carreraActivaId : carreraSeleccionada)
    );
    return (
      found?.nombre ||
      (carreraSeleccionada ? `Carrera #${carreraSeleccionada}` : 'Sin carrera seleccionada')
    );
  }, [carreras, carreraActivaId, carreraSeleccionada, esEstudiante]);

  const obtenerNombreUsuario = (id: number, obj?: any) =>
    obj?.nombre || usuarios.find((u: any) => u.id === id)?.nombre || `Estudiante #${id}`;

  const obtenerNombreMateria = (id: number, obj?: any) =>
    obj?.nombre || materias.find((m: any) => m.id === id)?.nombre || `Materia #${id}`;

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0056D2] focus:ring-2 focus:ring-blue-100 transition';
  const labelClass =
    'block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5';

  if (role === 'visitante') {
    return (
      <main className="bg-slate-50 text-slate-900 min-h-[calc(100vh-64px)] flex items-center justify-center px-5 py-16">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-4 shadow-sm">
          <span className="inline-block text-xs font-bold uppercase tracking-wider text-[#0056D2] bg-blue-50 border border-blue-100 px-3 py-1 rounded-full">
            Acceso Restringido · Visitante
          </span>
          <h1 className="text-xl font-bold text-slate-900">Inicia sesión para continuar</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Como visitante solo puedes explorar la oferta académica pública. Inicia sesión con tu
            cuenta para acceder a carreras e inscripciones.
          </p>
          <div className="pt-2 flex items-center justify-center gap-3">
            <Link
              href="/login"
              className="px-5 py-2.5 rounded-lg bg-[#0056D2] hover:bg-[#00419e] text-white text-sm font-semibold transition"
            >
              Iniciar sesión
            </Link>
            <Link
              href="/"
              className="px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold transition"
            >
              Volver a Explorar
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="bg-white text-slate-900 min-h-[calc(100vh-64px)]">
      <section className="bg-gradient-to-r from-[#0047b3] to-[#0056D2] text-white transition-all duration-300">
        <div className="max-w-7xl mx-auto px-5 py-9 md:px-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-200">
              {esEstudiante
                ? 'Portal Estudiantil · Carrera y Materias'
                : esDocente
                ? 'Consulta por Carrera · Solo Lectura'
                : 'Matrículas por Carrera'}{' '}
              · Rol: {role}
            </p>
            <h1 className="text-2xl md:text-4xl font-bold tracking-tight">
              {esEstudiante ? 'Mis Inscripciones' : 'Inscripciones'}
            </h1>
            <p className="text-sm md:text-base text-blue-100 max-w-2xl">
              {esEstudiante
                ? 'Selecciona o confirma tu carrera activa, inscríbete en las materias de tu malla y revisa tu historial.'
                : esDocente
                ? 'Escoge una carrera para revisar los estudiantes matriculados y sus inscripciones registradas.'
                : 'Gestiona la matrícula de carrera y la inscripción de materias de los estudiantes.'}
            </p>
          </div>
          <div className="bg-white/15 backdrop-blur-xs border border-white/20 rounded-xl px-4 py-3 text-right shrink-0">
            <p className="text-[11px] uppercase tracking-wider text-blue-100">Carrera</p>
            <p className="text-sm font-bold">{nombreCarreraActiva}</p>
            <p className="text-xs text-blue-100 tabular-nums mt-0.5">
              {inscripcionesVisibles.length}{' '}
              {esEstudiante ? 'materias propias' : 'inscripciones'}
            </p>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-5 py-10 md:px-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">
                {esDocente ? '1. Escoger carrera' : '1. Carrera del estudiante'}
              </h2>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                  esDocente
                    ? 'bg-blue-50 text-[#0056D2] border border-blue-200'
                    : carreraActivaId
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                }`}
              >
                {esDocente
                  ? `${matriculadosCarrera.length} alumnos`
                  : carreraActivaId
                  ? 'Matriculado'
                  : 'Pendiente'}
              </span>
            </div>

            <div>
              <label className={labelClass}>Carrera</label>
              <select
                value={carreraSeleccionada}
                onChange={async (e) => {
                  const val = e.target.value;
                  setCarreraSeleccionada(val);
                  setMateriaId('');
                  setErrorMsg('');
                  setSuccessMsg('');
                  await cargarDetalleCarrera(val);
                }}
                className={inputClass}
              >
                <option value="">Selecciona una carrera...</option>
                {carreras.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.codigo ? `[${c.codigo}] ` : ''}
                    {c.nombre}
                  </option>
                ))}
              </select>
            </div>

            {esDocente && (
              <div className="space-y-2 pt-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Estudiantes en esta carrera
                </p>
                {loadingCarrera ? (
                  <div className="h-14 rounded-lg bg-slate-100 animate-pulse" />
                ) : matriculadosCarrera.length === 0 ? (
                  <p className="text-xs text-slate-500 bg-slate-50 border border-dashed border-slate-200 rounded-lg p-3">
                    No hay estudiantes matriculados en esta carrera.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {matriculadosCarrera.map((reg) => {
                      const u = reg.usuario;
                      return (
                        <span
                          key={reg.id}
                          className="text-xs font-medium bg-slate-100 text-slate-800 px-2.5 py-1 rounded-full"
                        >
                          {u?.nombre || `Alumno #${reg.usuarioId}`}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {esEstudiante && !carreraActivaId && (
              <button
                type="button"
                onClick={handleMatricularCarrera}
                disabled={matriculando || !carreraSeleccionada}
                className="w-full py-2.5 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm transition disabled:opacity-50 cursor-pointer"
              >
                {matriculando ? 'Matriculando...' : 'Matricularme en esta carrera'}
              </button>
            )}

            {puedeGestionar && (
              <button
                type="button"
                onClick={handleMatricularCarrera}
                disabled={matriculando || !carreraSeleccionada || !estudianteId}
                className="w-full py-2.5 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm transition disabled:opacity-50 cursor-pointer"
              >
                {matriculando ? 'Matriculando...' : 'Matricular estudiante en carrera'}
              </button>
            )}
          </div>

          {puedeRegistrarInscripcion && (
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs hover:shadow-md transition-shadow duration-200">
              <h2 className="text-lg font-bold text-slate-900 pb-3 mb-4 border-b border-slate-100">
                2. {esEstudiante ? 'Inscribirme a una materia' : 'Nueva inscripción'}
              </h2>

              <form onSubmit={handleSubmit} className="space-y-4">
                {esEstudiante ? (
                  <div className="p-3.5 rounded-lg bg-blue-50/70 border border-blue-100 space-y-0.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#0056D2]">
                      Estudiante activo
                    </p>
                    <p className="text-sm font-bold text-slate-900">
                      {estudianteActual ? estudianteActual.nombre : 'Cargando perfil...'}
                    </p>
                    {estudianteActual?.email && (
                      <p className="text-xs text-slate-500">{estudianteActual.email}</p>
                    )}
                  </div>
                ) : (
                  <div>
                    <label className={labelClass}>Estudiante</label>
                    <select
                      value={estudianteId}
                      onChange={(e) => setEstudianteId(e.target.value)}
                      className={inputClass}
                    >
                      <option value="">Selecciona un estudiante...</option>
                      {usuarios.map((u: any) => (
                        <option key={u.id} value={u.id}>
                          {u.nombre} (ID: {u.id})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className={labelClass}>Materia</label>
                  <select
                    value={materiaId}
                    onChange={(e) => setMateriaId(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Selecciona una materia...</option>
                    {materiasDisponibles.map((m: any) => (
                      <option key={m.id} value={m.id}>
                        {m.semestre ? `Sem ${m.semestre} · ` : ''}
                        {m.codigo ? `[${m.codigo}] ` : ''}
                        {m.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                {errorMsg && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                    {errorMsg}
                  </div>
                )}

                {successMsg && (
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
                    {successMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={guardando}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#0056D2] hover:bg-[#00419e] hover:-translate-y-0.5 active:translate-y-0 text-white font-semibold text-sm transition-all duration-200 disabled:opacity-50 cursor-pointer shadow-2xs"
                >
                  {guardando
                    ? 'Procesando...'
                    : esEstudiante
                    ? 'Confirmar inscripción'
                    : 'Registrar inscripción'}
                </button>
              </form>
            </div>
          )}
        </div>

        <div className="lg:col-span-7">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">
                {esEstudiante
                  ? 'Mis materias inscritas'
                  : esDocente
                  ? `Inscripciones de ${nombreCarreraActiva}`
                  : 'Inscripciones registradas'}
              </h2>
              <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1 rounded-full tabular-nums">
                {inscripcionesVisibles.length}{' '}
                {esEstudiante ? 'propias' : esDocente ? 'en carrera' : 'activas'}
              </span>
            </div>

            {loading || loadingCarrera ? (
              <div className="space-y-3">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-16 rounded-lg bg-slate-100 animate-pulse" />
                ))}
              </div>
            ) : inscripcionesVisibles.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-10 text-center text-sm text-slate-500">
                {esEstudiante
                  ? 'Todavía no te has inscrito en ninguna materia.'
                  : esDocente
                  ? 'No hay inscripciones de alumnos matriculados en esta carrera.'
                  : 'No hay inscripciones registradas todavía.'}
              </div>
            ) : (
              <div className="space-y-3">
                {inscripcionesVisibles.map((ins: any, idx: number) => (
                  <div
                    key={ins.id || idx}
                    className="p-4 rounded-xl border border-slate-200 hover:border-[#0056D2]/40 hover:-translate-y-0.5 hover:shadow-xs transition-all duration-200 flex items-center justify-between gap-4"
                  >
                    <div>
                      {!esEstudiante && (
                        <p className="text-sm font-bold text-slate-900">
                          {obtenerNombreUsuario(ins.estudianteId, ins.estudiante)}
                        </p>
                      )}
                      <p
                        className={
                          esEstudiante
                            ? 'text-sm font-bold text-slate-900'
                            : 'text-xs text-slate-600 mt-0.5'
                        }
                      >
                        {esEstudiante ? '' : 'Materia: '}
                        <span className="font-semibold text-[#0056D2]">
                          {obtenerNombreMateria(ins.materiaId, ins.materia)}
                        </span>
                      </p>
                    </div>
                    <span className="text-xs font-mono bg-blue-50 text-[#0056D2] border border-blue-100 px-2.5 py-1 rounded-full shrink-0">
                      #{ins.id}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}