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

type BorradorFila = {
  puntaje: string;
  observacion: string;
  guardando?: boolean;
  guardadoOk?: boolean;
  error?: string;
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
  const [busquedaAlumno, setBusquedaAlumno] = useState<string>('');

  const [carreraFormId, setCarreraFormId] = useState<string>('');
  const [materiaFormId, setMateriaFormId] = useState<string>('');
  const [borradores, setBorradores] = useState<Record<string, BorradorFila>>({});
  const [guardandoActa, setGuardandoActa] = useState(false);

  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const roleLower = role.toLowerCase();
  const esEstudiante = roleLower === 'estudiante';
  const esDocente = roleLower === 'docente';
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
      setMateriasFormCarrera([]);
      setMateriasFiltroCarrera([]);
      setBorradores({});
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

  const inscripcionesDelActa = useMemo(() => {
    if (!carreraFormId || !materiaFormId) return [];
    const base = inscripciones.filter((ins: any) => {
      const matId = extraerId(ins.materiaId ?? ins.materia_id ?? ins.materia);
      return matId === Number(materiaFormId);
    });

    const q = busquedaAlumno.trim().toLowerCase();
    if (!q) return base;

    return base.filter((ins: any) => {
      const estId = extraerId(ins.estudianteId ?? ins.estudiante_id ?? ins.estudiante);
      const nombre = (
        ins.estudiante?.nombre ||
        usuarios.find((u: any) => Number(u.id) === estId)?.nombre ||
        ''
      ).toLowerCase();
      return nombre.includes(q);
    });
  }, [inscripciones, carreraFormId, materiaFormId, busquedaAlumno, usuarios]);

  useEffect(() => {
    if (inscripcionesDelActa.length === 0) return;
    setBorradores((prev) => {
      const next = { ...prev };
      for (const ins of inscripcionesDelActa) {
        const key = String(ins.id);
        if (!next[key]) {
          const previa = notasEnriquecidas.find(
            (n: any) => Number(n.inscripcionIdResolved) === Number(ins.id)
          );
          next[key] = {
            puntaje: previa?.puntaje != null ? String(previa.puntaje) : '',
            observacion: previa?.observacion ?? '',
          };
        }
      }
      return next;
    });
  }, [inscripcionesDelActa, notasEnriquecidas]);

  const actualizarFila = (insId: string, patch: Partial<BorradorFila>) => {
    setBorradores((prev) => ({
      ...prev,
      [insId]: {
        puntaje: prev[insId]?.puntaje ?? '',
        observacion: prev[insId]?.observacion ?? '',
        ...patch,
      },
    }));
  };

  const guardarNotaIndividual = async (insId: number, puntajeStr: string, obsStr: string) => {
    const num = Number(puntajeStr);
    if (puntajeStr === '' || Number.isNaN(num) || num < 0 || num > 100) {
      return { ok: false, error: '0-100' };
    }
    try {
      await api.post('/notas', {
        inscripcionId: Number(insId),
        puntaje: Math.round(num),
        observacion: obsStr.trim() || undefined,
      });
      return { ok: true };
    } catch (error: any) {
      const msg = error.response?.data?.message;
      return { ok: false, error: Array.isArray(msg) ? msg[0] : msg || 'Error' };
    }
  };

  const handleGuardarFila = async (ins: any) => {
    if (!puedeRegistrar) return;
    setErrorMsg('');
    setSuccessMsg('');

    const key = String(ins.id);
    const fila = borradores[key] || { puntaje: '', observacion: '' };
    actualizarFila(key, { guardando: true, error: undefined, guardadoOk: false });

    const res = await guardarNotaIndividual(Number(ins.id), fila.puntaje, fila.observacion);
    if (!res.ok) {
      actualizarFila(key, { guardando: false, error: res.error, guardadoOk: false });
      setErrorMsg('Verifica que el puntaje esté entre 0 y 100.');
      return;
    }

    actualizarFila(key, { guardando: false, guardadoOk: true, error: undefined });
    await cargarDatos();
    setSuccessMsg(`Calificación guardada para inscripción #${ins.id}.`);
  };

  const handleGuardarActa = async () => {
    if (!puedeRegistrar || inscripcionesDelActa.length === 0) return;
    setErrorMsg('');
    setSuccessMsg('');
    setGuardandoActa(true);

    let okCount = 0;
    let errCount = 0;

    for (const ins of inscripcionesDelActa) {
      const key = String(ins.id);
      const fila = borradores[key];
      if (!fila || fila.puntaje === '') continue;

      const res = await guardarNotaIndividual(Number(ins.id), fila.puntaje, fila.observacion);
      if (res.ok) {
        actualizarFila(key, { guardadoOk: true, error: undefined });
        okCount++;
      } else {
        actualizarFila(key, { error: res.error, guardadoOk: false });
        errCount++;
      }
    }

    await cargarDatos();
    setGuardandoActa(false);

    if (okCount === 0 && errCount === 0) {
      setErrorMsg('Ingresa al menos un puntaje (0-100) en la planilla antes de guardar.');
    } else if (errCount > 0) {
      setErrorMsg(`Acta guardada con observaciones: ${okCount} OK, ${errCount} con error.`);
    } else {
      setSuccessMsg(`Acta guardada correctamente (${okCount} calificaciones).`);
    }
  };

  const resumenActa = useMemo(() => {
    const valores = inscripcionesDelActa
      .map((ins: any) => borradores[String(ins.id)]?.puntaje ?? '')
      .filter((v) => v !== '' && !Number.isNaN(Number(v)))
      .map((v) => Number(v));

    const promedio =
      valores.length > 0
        ? (valores.reduce((acc, n) => acc + n, 0) / valores.length).toFixed(1)
        : '—';
    const aprobados = valores.filter((n) => n >= 51).length;
    return { total: inscripcionesDelActa.length, promedio, aprobados };
  }, [inscripcionesDelActa, borradores]);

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

  const obtenerNombreUsuario = (id: number, obj?: any) =>
    obj?.nombre || usuarios.find((u: any) => u.id === id)?.nombre || `Estudiante #${id}`;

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
      <section className="bg-gradient-to-r from-[#0047b3] to-[#0056D2] text-white">
        <div className="max-w-7xl mx-auto px-5 py-9 md:px-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-200">
              {esEstudiante ? 'Portal Estudiantil · Kardex Académico' : 'Evaluaciones y Actas'} · {role}
            </p>
            <h1 className="text-2xl md:text-4xl font-bold tracking-tight">
              {esEstudiante ? 'Mi Kardex de Notas' : 'Notas y Calificaciones'}
            </h1>
            <p className="text-sm md:text-base text-blue-100 max-w-2xl">
              {esEstudiante
                ? 'Consulta tus calificaciones registradas por materia.'
                : 'Selecciona carrera y materia para cargar el acta y guardar notas.'}
            </p>
          </div>
          <div className="bg-white/15 border border-white/20 rounded-xl px-4 py-3 text-right shrink-0">
            <p className="text-[11px] uppercase tracking-wider text-blue-100">
              {esEstudiante ? 'Carrera activa' : 'Carreras'}
            </p>
            <p className="text-sm font-bold">
              {esEstudiante
                ? carreraActiva?.nombre || 'Sin matrícula'
                : `${carreras.length} activas`}
            </p>
            <p className="text-xs text-blue-100 tabular-nums mt-0.5">
              {notasVisibles.length} {esEstudiante ? 'notas' : 'calificaciones'}
            </p>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-5 py-10 md:px-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {puedeRegistrar && (
          <div className="lg:col-span-7">
            <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {esDocente ? 'Acta de calificaciones' : 'Planilla de calificaciones'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Escala 0–100 (aprueba con 51).
                  </p>
                </div>

                {materiaFormId && (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="px-2.5 py-1 rounded-full bg-slate-100 font-semibold text-slate-700">
                      Inscritos: {resumenActa.total}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-blue-50 font-semibold text-[#0056D2]">
                      Prom: {resumenActa.promedio}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-emerald-50 font-semibold text-emerald-700">
                      Aprob: {resumenActa.aprobados}
                    </span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={labelClass}>1. Carrera</label>
                  <select
                    value={carreraFormId}
                    onChange={async (e) => {
                      const val = e.target.value;
                      setCarreraFormId(val);
                      setMateriaFormId('');
                      setBusquedaAlumno('');
                      setLoadingMateriasForm(true);
                      const mats = await fetchMateriasCarrera(val);
                      setMateriasFormCarrera(mats);
                      setLoadingMateriasForm(false);
                    }}
                    className={inputClass}
                  >
                    <option value="">Selecciona carrera...</option>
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
                    onChange={(e) => setMateriaFormId(e.target.value)}
                    disabled={!carreraFormId || loadingMateriasForm}
                    className={`${inputClass} disabled:bg-slate-100 disabled:text-slate-400`}
                  >
                    <option value="">
                      {!carreraFormId
                        ? 'Primero carrera...'
                        : loadingMateriasForm
                        ? 'Cargando...'
                        : 'Selecciona materia...'}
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
                  <label className={labelClass}>Buscar alumno</label>
                  <input
                    type="text"
                    value={busquedaAlumno}
                    onChange={(e) => setBusquedaAlumno(e.target.value)}
                    disabled={!materiaFormId}
                    placeholder="Nombre..."
                    className={`${inputClass} disabled:bg-slate-100`}
                  />
                </div>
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

              {!carreraFormId || !materiaFormId ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center text-sm text-slate-500">
                  Selecciona una carrera y una materia para cargar los inscritos.
                </div>
              ) : inscripcionesDelActa.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center text-sm text-slate-500">
                  No hay inscripciones registradas para esta materia.
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
                        <tr>
                          <th className="text-left px-4 py-2.5 font-bold">Estudiante</th>
                          <th className="text-center px-2 py-2.5 font-bold w-24">Nota</th>
                          <th className="text-left px-3 py-2.5 font-bold">Observación</th>
                          <th className="text-center px-2 py-2.5 font-bold w-24">Estado</th>
                          <th className="text-right px-4 py-2.5 font-bold w-24">Guardar</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {inscripcionesDelActa.map((ins: any) => {
                          const key = String(ins.id);
                          const fila = borradores[key] || { puntaje: '', observacion: '' };
                          const estId = extraerId(
                            ins.estudianteId ?? ins.estudiante_id ?? ins.estudiante
                          );
                          const num = Number(fila.puntaje);
                          const tieneNota = fila.puntaje !== '' && !Number.isNaN(num);

                          return (
                            <tr key={key} className="hover:bg-slate-50/70">
                              <td className="px-4 py-2.5 font-semibold text-slate-800">
                                {obtenerNombreUsuario(estId, ins.estudiante)}
                                <span className="block text-[11px] font-normal text-slate-400">
                                  Ins #{ins.id}
                                </span>
                              </td>
                              <td className="px-2 py-2.5 text-center">
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  value={fila.puntaje}
                                  onChange={(e) =>
                                    actualizarFila(key, {
                                      puntaje: e.target.value,
                                      guardadoOk: false,
                                      error: undefined,
                                    })
                                  }
                                  placeholder="0-100"
                                  className="w-20 rounded-lg border border-slate-300 px-2 py-1.5 text-center font-bold focus:border-[#0056D2] focus:outline-none"
                                />
                              </td>
                              <td className="px-3 py-2.5">
                                <input
                                  type="text"
                                  maxLength={255}
                                  value={fila.observacion}
                                  onChange={(e) =>
                                    actualizarFila(key, {
                                      observacion: e.target.value,
                                      guardadoOk: false,
                                    })
                                  }
                                  placeholder="Ej. Examen final"
                                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-[#0056D2] focus:outline-none"
                                />
                              </td>
                              <td className="px-2 py-2.5 text-center">
                                {fila.error ? (
                                  <span className="text-xs font-bold text-rose-600">
                                    {fila.error}
                                  </span>
                                ) : !tieneNota ? (
                                  <span className="text-xs text-slate-400">—</span>
                                ) : num >= 51 ? (
                                  <span className="inline-flex rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                                    Aprobado
                                  </span>
                                ) : (
                                  <span className="inline-flex rounded-full bg-rose-50 border border-rose-200 px-2 py-0.5 text-[11px] font-bold text-rose-700">
                                    Reprobado
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-2.5 text-right">
                                <button
                                  type="button"
                                  disabled={fila.guardando}
                                  onClick={() => handleGuardarFila(ins)}
                                  className="inline-flex items-center justify-center rounded-lg bg-[#0056D2] hover:bg-[#00419e] disabled:opacity-50 text-white text-xs font-semibold px-3 py-1.5 transition cursor-pointer"
                                >
                                  {fila.guardando ? '...' : fila.guardadoOk ? 'Listo' : 'Guardar'}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-slate-500">
                      Solo se envían filas con puntaje válido.
                    </span>
                    <button
                      type="button"
                      disabled={guardandoActa}
                      onClick={handleGuardarActa}
                      className="rounded-lg bg-[#0056D2] hover:bg-[#00419e] disabled:opacity-50 text-white text-sm font-semibold px-5 py-2.5 transition cursor-pointer"
                    >
                      {guardandoActa ? 'Guardando acta...' : 'Guardar acta completa'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        <div className={puedeRegistrar ? 'lg:col-span-5' : 'lg:col-span-12'}>
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                {esEstudiante ? 'Mis calificaciones' : 'Historial de calificaciones'}
              </h2>
              <button
                type="button"
                onClick={cargarDatos}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                Refrescar
              </button>
            </div>

            {!esEstudiante && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <select
                  value={filtroCarreraId}
                  onChange={async (e) => {
                    const val = e.target.value;
                    setFiltroCarreraId(val);
                    setFiltroMateriaId('todas');
                    setMateriasFiltroCarrera(val === 'todas' ? [] : await fetchMateriasCarrera(val));
                  }}
                  className={inputClass}
                >
                  <option value="todas">Todas las carreras</option>
                  {carreras.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre}
                    </option>
                  ))}
                </select>

                <select
                  value={filtroMateriaId}
                  onChange={(e) => setFiltroMateriaId(e.target.value)}
                  className={inputClass}
                >
                  <option value="todas">Todas las materias</option>
                  {(filtroCarreraId !== 'todas' && materiasFiltroCarrera.length > 0
                    ? materiasFiltroCarrera
                    : materias
                  ).map((m: any) => (
                    <option key={m.id} value={m.id}>
                      {m.nombre}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {loading ? (
              <p className="text-sm text-slate-500 py-8 text-center">Cargando calificaciones...</p>
            ) : notasVisibles.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
                No hay calificaciones registradas todavía.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {notasVisibles.map((n: any) => {
                  const puntaje = Number(n.puntaje ?? n.calificacion ?? n.nota ?? 0);
                  const aprobado = puntaje >= 51;
                  return (
                    <div
                      key={n.id ?? `${n.inscripcionIdResolved}-${n.materiaIdResolved}`}
                      className="p-4 flex items-center justify-between gap-3 bg-white hover:bg-slate-50/70"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {n.materiaNombre}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {!esEstudiante && `${n.estudianteNombre} · `}
                          {n.observacion || 'Sin observación'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            aprobado
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {aprobado ? 'Aprobado' : 'Reprobado'}
                        </span>
                        <span className="inline-flex min-w-[3rem] justify-center rounded-lg bg-blue-50 border border-blue-100 px-2.5 py-1 text-sm font-extrabold text-[#0056D2] tabular-nums">
                          {puntaje}
                        </span>
                      </div>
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