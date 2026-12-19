'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { api } from '../../api/axios';
import { useUserStore } from '../../store/useUserStore';

type CarreraItem = {
  id: number;
  nombre: string;
  codigo?: string;
  estado?: boolean;
};

function normalizarLista(data: any): any[] {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.notas)) return data.notas;
  if (Array.isArray(data?.inscripciones)) return data.inscripciones;
  if (Array.isArray(data?.materias)) return data.materias;
  if (Array.isArray(data?.carreras)) return data.carreras;
  if (Array.isArray(data?.roles)) return data.roles;
  return [];
}

function extraerId(valor: any): number {
  if (valor === null || valor === undefined) return 0;
  if (typeof valor === 'object') return Number(valor.id ?? 0);
  return Number(valor ?? 0);
}

export default function NotasPage() {
  const { usuarios, fetchUsuarios } = useUserStore();
  const [carreras, setCarreras] = useState<CarreraItem[]>([]);
  const [carreraActiva, setCarreraActiva] = useState<CarreraItem | null>(null);
  const [materias, setMaterias] = useState<any[]>([]);
  const [materiasFormCarrera, setMateriasFormCarrera] = useState<any[]>([]);
  const [materiasFiltroCarrera, setMateriasFiltroCarrera] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [inscripciones, setInscripciones] = useState<any[]>([]);
  const [notas, setNotas] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMateriasForm, setLoadingMateriasForm] = useState(false);
  const [role, setRole] = useState<string>('visitante');

  const [filtroCarreraId, setFiltroCarreraId] = useState<string>('todas');
  const [filtroMateriaId, setFiltroMateriaId] = useState<string>('todas');

  const [carreraFormId, setCarreraFormId] = useState<string>('');
  const [materiaFormId, setMateriaFormId] = useState<string>('');
  const [inscripcionId, setInscripcionId] = useState('');
  const [puntaje, setPuntaje] = useState('');
  const [observacion, setObservacion] = useState('');

  const [guardando, setGuardando] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const esEstudiante = role.toLowerCase() === 'estudiante';
  const puedeRegistrar = !esEstudiante;

  const estudianteActual = useMemo(() => {
    const rawSession =
      typeof window !== 'undefined' ? window.localStorage.getItem('academy_user') : null;
    if (rawSession) {
      try {
        const parsed = JSON.parse(rawSession);
        if (parsed?.id) {
          const matchId = usuarios.find((u: any) => Number(u.id) === Number(parsed.id));
          if (matchId) return matchId;
        }
        if (parsed?.email) {
          const matchEmail = usuarios.find(
            (u: any) =>
              String(u?.email || '').toLowerCase() === String(parsed.email).toLowerCase()
          );
          if (matchEmail) return matchEmail;
        }
        if (parsed?.id || parsed?.email) return parsed;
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

  const idEstudianteActual = useMemo(() => {
    if (estudianteActual?.id) return Number(estudianteActual.id);
    if (estudianteActual?.email) {
      const match = usuarios.find(
        (u: any) =>
          String(u?.email || '').toLowerCase() ===
          String(estudianteActual.email).toLowerCase()
      );
      if (match?.id) return Number(match.id);
    }
    return 0;
  }, [estudianteActual, usuarios]);

  const fetchMateriasCarrera = useCallback(async (idCarrera: string): Promise<any[]> => {
    if (!idCarrera || idCarrera === 'todas') return [];
    try {
      const res = await api.get(`/carrera/${idCarrera}/materias`);
      const lista = normalizarLista(res.data);
      return lista.map((item: any) =>
        item?.materia ? { ...item.materia, semestre: item.semestre } : item
      );
    } catch {
      return [];
    }
  }, []);

  const detectarCarreraEstudiante = useCallback(
    async (listaCarreras: CarreraItem[], idUsuario: number) => {
      for (const c of listaCarreras) {
        try {
          const res = await api.get(`/carrera/${c.id}/usuarios`);
          const registros = normalizarLista(res.data);
          const matriculado = registros.some(
            (reg: any) =>
              Number(reg?.usuario?.id ?? reg?.usuarioId ?? reg?.usuario_id) === Number(idUsuario)
          );
          if (matriculado) return c;
        } catch {
          // sigue buscando en la siguiente carrera
        }
      }
      return null;
    },
    []
  );

  const cargarNotasEstudiante = useCallback(
    async (listaInscripciones: any[], idEstudiante: number) => {
      const propias = listaInscripciones.filter((ins: any) => {
        const estId = extraerId(ins.estudianteId ?? ins.estudiante_id ?? ins.estudiante);
        const emailIns = String(ins?.estudiante?.email || '').toLowerCase();
        const emailActual = String(estudianteActual?.email || '').toLowerCase();
        return (
          (idEstudiante > 0 && estId === idEstudiante) ||
          (emailActual && emailIns === emailActual)
        );
      });

      if (propias.length === 0) return [];

      const respuestas = await Promise.all(
        propias.map((ins: any) =>
          api
            .get(`/notas/inscripcion/${ins.id}`)
            .then((res) => ({ ins, data: res.data }))
            .catch(() => ({ ins, data: [] }))
        )
      );

      const mapa = new Map<string, any>();
      for (const { ins, data } of respuestas) {
        const arr = normalizarLista(data);
        for (const item of arr) {
          const key =
            item?.id != null ? `nota-${Number(item.id)}` : `ins-${Number(ins.id)}`;
          mapa.set(key, {
            ...item,
            inscripcionIdResolved: extraerId(item?.inscripcion) || Number(ins.id),
            materiaIdResolved:
              extraerId(item?.inscripcion?.materia ?? item?.materia) ||
              extraerId(ins.materiaId ?? ins.materia_id ?? ins.materia),
            estudianteIdResolved:
              extraerId(
                item?.inscripcion?.estudiante ??
                  ins.estudianteId ??
                  ins.estudiante_id ??
                  ins.estudiante
              ) || idEstudiante,
          });
        }
      }
      return Array.from(mapa.values());
    },
    [estudianteActual?.email]
  );

  const cargarDatos = useCallback(async () => {
    setLoading(true);
    try {
      const [resMat, resIns, resNotas, resRoles, resCarreras] = await Promise.all([
        api.get('/materias').catch(() => ({ data: [] })),
        api.get('/inscripciones').catch(() => ({ data: [] })),
        esEstudiante ? Promise.resolve({ data: [] }) : api.get('/notas').catch(() => ({ data: [] })),
        api.get('/roles').catch(() => ({ data: [] })),
        api.get('/carrera').catch(() => ({ data: [] })),
      ]);

      const listaCarreras: CarreraItem[] = normalizarLista(resCarreras.data);
      const listaIns = normalizarLista(resIns.data);

      setCarreras(listaCarreras);
      setMaterias(normalizarLista(resMat.data));
      setInscripciones(listaIns);
      setRoles(normalizarLista(resRoles.data));

      if (esEstudiante) {
        const [encontrada, notasEst] = await Promise.all([
          listaCarreras.length > 0 && idEstudianteActual > 0
            ? detectarCarreraEstudiante(listaCarreras, idEstudianteActual)
            : Promise.resolve(null),
          cargarNotasEstudiante(listaIns, idEstudianteActual),
        ]);
        setCarreraActiva(encontrada);
        setNotas(notasEst);
      } else {
        setCarreraActiva(null);
        setNotas(normalizarLista(resNotas.data));
      }
    } finally {
      setLoading(false);
    }
  }, [esEstudiante, idEstudianteActual, detectarCarreraEstudiante, cargarNotasEstudiante]);

  useEffect(() => {
    const savedRole = window.localStorage.getItem('academy_role') || 'visitante';
    setRole(savedRole);

    fetchUsuarios();
    cargarDatos();

    const onRoleChange = (e: Event) => {
      const ev = e as CustomEvent<string>;
      const nextRole = ev.detail || window.localStorage.getItem('academy_role') || 'visitante';
      setRole(nextRole);
      setFiltroCarreraId('todas');
      setFiltroMateriaId('todas');
      setCarreraFormId('');
      setMateriaFormId('');
      setInscripcionId('');
      setMateriasFormCarrera([]);
      setMateriasFiltroCarrera([]);
      setErrorMsg('');
      setSuccessMsg('');
      fetchUsuarios();
      cargarDatos();
    };

    window.addEventListener('academy-role-change', onRoleChange);
    return () => window.removeEventListener('academy-role-change', onRoleChange);
  }, [fetchUsuarios, cargarDatos]);

  const notasEnriquecidas = useMemo(() => {
    return notas.map((n: any) => {
      const insId =
        n.inscripcionIdResolved ||
        extraerId(n.inscripcionId ?? n.inscripcion_id ?? n.inscripcion);
      const insEncontrada =
        (typeof n.inscripcion === 'object' ? n.inscripcion : null) ||
        inscripciones.find((item: any) => Number(item.id) === insId);

      const estId =
        (esEstudiante && idEstudianteActual > 0 ? idEstudianteActual : 0) ||
        n.estudianteIdResolved ||
        extraerId(
          insEncontrada?.estudianteId ??
            insEncontrada?.estudiante_id ??
            insEncontrada?.estudiante ??
            n.estudianteId ??
            n.estudiante_id ??
            n.estudiante
        );
      const matId =
        n.materiaIdResolved ||
        extraerId(
          insEncontrada?.materiaId ??
            insEncontrada?.materia_id ??
            insEncontrada?.materia ??
            n.materiaId ??
            n.materia_id ??
            n.materia
        );

      const matObj =
        (typeof insEncontrada?.materia === 'object' ? insEncontrada.materia : null) ||
        (typeof n.materia === 'object' ? n.materia : null) ||
        materias.find((m: any) => Number(m.id) === matId);

      const estObj =
        (typeof insEncontrada?.estudiante === 'object' ? insEncontrada.estudiante : null) ||
        (typeof n.estudiante === 'object' ? n.estudiante : null) ||
        usuarios.find((u: any) => Number(u.id) === estId);

      return {
        ...n,
        inscripcionIdResolved: insId,
        estudianteIdResolved: estId,
        materiaIdResolved: matId,
        estudianteNombre:
          estObj?.nombre || (estId ? `Estudiante #${estId}` : 'Estudiante'),
        materiaNombre:
          matObj?.nombre || (matId ? `Materia #${matId}` : 'Materia'),
        materiaCodigo: matObj?.codigo || '',
      };
    });
  }, [notas, inscripciones, materias, usuarios, esEstudiante, idEstudianteActual]);

  const materiasDelFormulario = useMemo(() => {
    if (!carreraFormId) return [];
    return materiasFormCarrera.length > 0 ? materiasFormCarrera : materias;
  }, [carreraFormId, materiasFormCarrera, materias]);

  const inscripcionesDelFormulario = useMemo(() => {
    return inscripciones.filter((ins: any) => {
      const matId = extraerId(ins.materiaId ?? ins.materia_id ?? ins.materia);
      if (materiaFormId && matId !== Number(materiaFormId)) return false;

      if (carreraFormId && !materiaFormId && materiasFormCarrera.length > 0) {
        const idsCarrera = new Set(materiasFormCarrera.map((m: any) => Number(m.id)));
        return idsCarrera.has(matId);
      }
      return true;
    });
  }, [inscripciones, materiaFormId, carreraFormId, materiasFormCarrera]);

  const notasVisibles = useMemo(() => {
    let base = notasEnriquecidas;

    if (esEstudiante) {
      if (idEstudianteActual <= 0) return [];
      base = base.filter(
        (n: any) => Number(n.estudianteIdResolved) === idEstudianteActual
      );
    } else if (filtroCarreraId !== 'todas' && materiasFiltroCarrera.length > 0) {
      const idsCarrera = new Set(materiasFiltroCarrera.map((m: any) => Number(m.id)));
      base = base.filter((n: any) => idsCarrera.has(Number(n.materiaIdResolved)));
    }

    if (filtroMateriaId !== 'todas') {
      base = base.filter(
        (n: any) => Number(n.materiaIdResolved) === Number(filtroMateriaId)
      );
    }

    return base;
  }, [
    notasEnriquecidas,
    esEstudiante,
    idEstudianteActual,
    filtroCarreraId,
    materiasFiltroCarrera,
    filtroMateriaId,
  ]);

  const materiasDelEstudiante = useMemo(() => {
    if (!esEstudiante || idEstudianteActual <= 0) return materias;

    const idsEnNotas = notasEnriquecidas
      .filter((n: any) => Number(n.estudianteIdResolved) === idEstudianteActual)
      .map((n: any) => Number(n.materiaIdResolved));

    const idsEnIns = inscripciones
      .filter(
        (ins: any) =>
          extraerId(ins.estudianteId ?? ins.estudiante_id ?? ins.estudiante) ===
          idEstudianteActual
      )
      .map((ins: any) => extraerId(ins.materiaId ?? ins.materia_id ?? ins.materia));

    const validIds = new Set([...idsEnNotas, ...idsEnIns].filter(Boolean));
    return materias.filter((m: any) => validIds.has(Number(m.id)));
  }, [esEstudiante, idEstudianteActual, notasEnriquecidas, inscripciones, materias]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!puedeRegistrar) return;

    setErrorMsg('');
    setSuccessMsg('');

    const num = Number(puntaje);
    if (!inscripcionId || puntaje === '' || Number.isNaN(num) || num < 0 || num > 100) {
      setErrorMsg('Selecciona carrera, materia, inscripción y un puntaje válido entre 0 y 100.');
      return;
    }

    try {
      setGuardando(true);
      const resPost = await api.post('/notas', {
        inscripcionId: Number(inscripcionId),
        puntaje: Math.round(num),
        observacion: observacion.trim() || undefined,
      });

      const creada = resPost?.data?.data ?? resPost?.data;
      setInscripcionId('');
      setPuntaje('');
      setObservacion('');

      await cargarDatos();

      const resCheck = await api.get('/notas').catch(() => ({ data: [] }));
      const listaCheck = normalizarLista(resCheck.data);
      if (listaCheck.length === 0 && creada && typeof creada === 'object') {
        setNotas((prev) => [
          {
            ...creada,
            inscripcionId: creada.inscripcionId ?? Number(inscripcionId),
            puntaje: creada.puntaje ?? Math.round(num),
            observacion: creada.observacion ?? (observacion.trim() || undefined),
          },
          ...prev,
        ]);
        setSuccessMsg(
          'Calificación guardada (201), pero GET /notas devolvió vacío en el backend.'
        );
      } else {
        setSuccessMsg('Calificación registrada correctamente.');
      }
    } catch (error: any) {
      const msg = error.response?.data?.message;
      setErrorMsg(Array.isArray(msg) ? msg[0] : msg || 'No se pudo guardar la calificación.');
    } finally {
      setGuardando(false);
    }
  };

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
            cuenta para consultar calificaciones.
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
              {esEstudiante ? 'Portal Estudiantil · Kardex Académico' : 'Evaluaciones y Actas'} · Rol:{' '}
              {role}
            </p>
            <h1 className="text-2xl md:text-4xl font-bold tracking-tight">
              {esEstudiante ? 'Mi Kardex de Notas' : 'Notas y Calificaciones'}
            </h1>
            <p className="text-sm md:text-base text-blue-100 max-w-2xl">
              {esEstudiante
                ? 'Consulta únicamente tus calificaciones registradas por materia y revisa tu estado académico.'
                : 'Selecciona primero la carrera y luego la materia para registrar o filtrar calificaciones.'}
            </p>
          </div>
          <div className="bg-white/15 backdrop-blur-xs border border-white/20 rounded-xl px-4 py-3 text-right shrink-0">
            <p className="text-[11px] uppercase tracking-wider text-blue-100">
              {esEstudiante ? 'Carrera activa' : 'Carreras'}
            </p>
            <p className="text-sm font-bold">
              {esEstudiante
                ? carreraActiva?.nombre || 'Sin matrícula'
                : `${carreras.length} activas`}
            </p>
            <p className="text-xs text-blue-100 tabular-nums mt-0.5">
              {notasVisibles.length} {esEstudiante ? 'notas registradas' : 'calificaciones'}
            </p>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-5 py-10 md:px-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {puedeRegistrar && (
          <div className="lg:col-span-5">
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs hover:shadow-md transition-shadow duration-200">
              <h2 className="text-lg font-bold text-slate-900 pb-3 mb-4 border-b border-slate-100">
                Registrar calificación
              </h2>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className={labelClass}>1. Carrera</label>
                  <select
                    value={carreraFormId}
                    onChange={async (e) => {
                      const val = e.target.value;
                      setCarreraFormId(val);
                      setMateriaFormId('');
                      setInscripcionId('');
                      setLoadingMateriasForm(true);
                      const mats = await fetchMateriasCarrera(val);
                      setMateriasFormCarrera(mats);
                      setLoadingMateriasForm(false);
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

                <div>
                  <label className={labelClass}>2. Materia</label>
                  <select
                    value={materiaFormId}
                    onChange={(e) => {
                      setMateriaFormId(e.target.value);
                      setInscripcionId('');
                    }}
                    disabled={!carreraFormId || loadingMateriasForm}
                    className={`${inputClass} disabled:bg-slate-100 disabled:text-slate-400`}
                  >
                    <option value="">
                      {!carreraFormId
                        ? 'Primero selecciona una carrera...'
                        : loadingMateriasForm
                        ? 'Cargando materias...'
                        : 'Selecciona una materia...'}
                    </option>
                    {materiasDelFormulario.map((m: any) => (
                      <option key={m.id} value={m.id}>
                        {m.semestre ? `Sem ${m.semestre} · ` : ''}
                        {m.codigo ? `[${m.codigo}] ` : ''}
                        {m.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>3. Inscripción</label>
                  <select
                    value={inscripcionId}
                    onChange={(e) => setInscripcionId(e.target.value)}
                    disabled={!materiaFormId}
                    className={`${inputClass} disabled:bg-slate-100 disabled:text-slate-400`}
                  >
                    <option value="">
                      {!materiaFormId
                        ? 'Primero selecciona una materia...'
                        : 'Selecciona una inscripción...'}
                    </option>
                    {inscripcionesDelFormulario.map((ins: any) => {
                      const estId = extraerId(
                        ins.estudianteId ?? ins.estudiante_id ?? ins.estudiante
                      );
                      const matId = extraerId(ins.materiaId ?? ins.materia_id ?? ins.materia);
                      return (
                        <option key={ins.id} value={ins.id}>
                          #{ins.id} — {obtenerNombreUsuario(estId, ins.estudiante)} (
                          {obtenerNombreMateria(matId, ins.materia)})
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Puntaje (0 - 100)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={puntaje}
                    onChange={(e) => setPuntaje(e.target.value)}
                    className={inputClass}
                    placeholder="Ej. 85"
                  />
                </div>

                <div>
                  <label className={labelClass}>Observación (opcional)</label>
                  <input
                    type="text"
                    maxLength={255}
                    value={observacion}
                    onChange={(e) => setObservacion(e.target.value)}
                    className={inputClass}
                    placeholder="Ej. Examen final aprobado"
                  />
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
                  {guardando ? 'Guardando...' : 'Guardar calificación'}
                </button>
              </form>
            </div>
          </div>
        )}

        <div className={puedeRegistrar ? 'lg:col-span-7' : 'lg:col-span-12'}>
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {esEstudiante
                    ? `Kardex de ${estudianteActual?.nombre || 'Estudiante'}`
                    : 'Historial de calificaciones'}
                </h2>
                {esEstudiante && (
                  <p className="text-xs text-slate-500 mt-0.5">
                    {estudianteActual?.email ? `${estudianteActual.email} · ` : ''}
                    Carrera: {carreraActiva?.nombre || 'Sin matrícula activa'}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {puedeRegistrar && (
                  <select
                    value={filtroCarreraId}
                    onChange={async (e) => {
                      const val = e.target.value;
                      setFiltroCarreraId(val);
                      setFiltroMateriaId('todas');
                      const mats = await fetchMateriasCarrera(val);
                      setMateriasFiltroCarrera(mats);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-300 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#0056D2]"
                  >
                    <option value="todas">Todas las carreras</option>
                    {carreras.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre}
                      </option>
                    ))}
                  </select>
                )}

                <select
                  value={filtroMateriaId}
                  onChange={(e) => setFiltroMateriaId(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-300 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#0056D2]"
                >
                  <option value="todas">
                    {esEstudiante ? 'Todas mis materias' : 'Todas las materias'}
                  </option>
                  {(esEstudiante
                    ? materiasDelEstudiante
                    : filtroCarreraId !== 'todas' && materiasFiltroCarrera.length > 0
                    ? materiasFiltroCarrera
                    : materias
                  ).map((m: any) => (
                    <option key={m.id} value={m.id}>
                      {m.codigo ? `[${m.codigo}] ` : ''}
                      {m.nombre}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={cargarDatos}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Refrescar
                </button>

                <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-full tabular-nums">
                  {notasVisibles.length} {notasVisibles.length === 1 ? 'nota' : 'notas'}
                </span>
              </div>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-20 rounded-lg bg-slate-100 animate-pulse" />
                ))}
              </div>
            ) : notasVisibles.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-10 text-center text-sm text-slate-500">
                {esEstudiante
                  ? 'No tienes calificaciones registradas para la selección actual.'
                  : 'No hay calificaciones registradas todavía.'}
              </div>
            ) : (
              <div
                className={
                  esEstudiante
                    ? 'grid grid-cols-1 md:grid-cols-2 gap-4'
                    : 'space-y-3'
                }
              >
                {notasVisibles.map((n: any, idx: number) => {
                  const aprobado = Number(n.puntaje) >= 51;
                  return (
                    <div
                      key={n.id || idx}
                      className="p-4 rounded-xl border border-slate-200 hover:border-[#0056D2]/50 hover:-translate-y-0.5 hover:shadow-sm transition-all duration-200 flex flex-wrap items-center justify-between gap-4 bg-white"
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        {esEstudiante ? (
                          <div className="flex items-center gap-2 flex-wrap">
                            {n.materiaCodigo && (
                              <span className="text-[11px] font-mono font-bold text-[#0056D2] bg-blue-50 border border-blue-100 px-2 py-0.5 rounded">
                                {n.materiaCodigo}
                              </span>
                            )}
                            <p className="text-sm font-bold text-slate-900 truncate">
                              {n.materiaNombre}
                            </p>
                          </div>
                        ) : (
                          <>
                            <p className="text-sm font-bold text-slate-900">
                              {n.estudianteNombre}
                            </p>
                            <p className="text-xs font-medium text-[#0056D2]">
                              Materia: {n.materiaNombre}
                            </p>
                          </>
                        )}

                        {n.observacion && (
                          <p className="text-xs text-slate-600">{n.observacion}</p>
                        )}
                      </div>

                      <span
                        className={`shrink-0 text-xs font-bold px-3 py-1.5 rounded-full tabular-nums ${
                          aprobado
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-red-50 text-red-700 border border-red-200'
                        }`}
                      >
                        {n.puntaje} / 100 · {aprobado ? 'Aprobado' : 'Reprobado'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}