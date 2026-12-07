'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { api } from '../../api/axios';
import { useUserStore } from '../../store/useUserStore';

export default function NotasPage() {
  const { usuarios, fetchUsuarios } = useUserStore();
  const [materias, setMaterias] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [inscripciones, setInscripciones] = useState<any[]>([]);
  const [notas, setNotas] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<string>('visitante');

  const [filtroMateriaId, setFiltroMateriaId] = useState<string>('todas');

  const [inscripcionId, setInscripcionId] = useState('');
  const [puntaje, setPuntaje] = useState('');
  const [observacion, setObservacion] = useState('');

  const [guardando, setGuardando] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const esEstudiante = role === 'estudiante';
  const puedeRegistrar = !esEstudiante;

  const cargarDatos = useCallback(async () => {
    setLoading(true);
    try {
      const [resMat, resIns, resNotas, resRoles] = await Promise.all([
        api.get('/materias').catch(() => ({ data: [] })),
        api.get('/inscripciones').catch(() => ({ data: [] })),
        api.get('/notas').catch(() => ({ data: [] })),
        api.get('/roles').catch(() => ({ data: [] })),
      ]);
      setMaterias(Array.isArray(resMat.data) ? resMat.data : []);
      setInscripciones(Array.isArray(resIns.data) ? resIns.data : []);
      setNotas(Array.isArray(resNotas.data) ? resNotas.data : []);
      setRoles(Array.isArray(resRoles.data) ? resRoles.data : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const savedRole = window.localStorage.getItem('academy_role') || 'visitante';
    setRole(savedRole);

    fetchUsuarios();
    cargarDatos();

    const onRoleChange = (e: Event) => {
      const ev = e as CustomEvent<string>;
      const nextRole = ev.detail || window.localStorage.getItem('academy_role') || 'visitante';
      setRole(nextRole);
      setFiltroMateriaId('todas');
      setErrorMsg('');
      setSuccessMsg('');
      fetchUsuarios();
      cargarDatos();
    };

    window.addEventListener('academy-role-change', onRoleChange);
    return () => window.removeEventListener('academy-role-change', onRoleChange);
  }, [fetchUsuarios, cargarDatos]);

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

  const notasEnriquecidas = useMemo(() => {
    return notas.map((n: any) => {
      const insId = Number(n.inscripcionId ?? n.inscripcion?.id);
      const insEncontrada =
        n.inscripcion || inscripciones.find((item: any) => Number(item.id) === insId);

      const estId = Number(
        insEncontrada?.estudianteId ?? insEncontrada?.estudiante?.id ?? n.estudianteId
      );
      const matId = Number(
        insEncontrada?.materiaId ?? insEncontrada?.materia?.id ?? n.materiaId
      );

      const matObj =
        insEncontrada?.materia || materias.find((m: any) => Number(m.id) === matId);
      const estObj =
        insEncontrada?.estudiante || usuarios.find((u: any) => Number(u.id) === estId);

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
  }, [notas, inscripciones, materias, usuarios]);

  const notasVisibles = useMemo(() => {
    let base = notasEnriquecidas;

    if (esEstudiante) {
      if (!estudianteActual?.id) return [];
      base = base.filter(
        (n: any) => Number(n.estudianteIdResolved) === Number(estudianteActual.id)
      );
    }

    if (filtroMateriaId !== 'todas') {
      base = base.filter(
        (n: any) => Number(n.materiaIdResolved) === Number(filtroMateriaId)
      );
    }

    return base;
  }, [notasEnriquecidas, esEstudiante, estudianteActual, filtroMateriaId]);

  const materiasDelEstudiante = useMemo(() => {
    if (!esEstudiante || !estudianteActual?.id) return materias;

    const idsEnNotas = notasEnriquecidas
      .filter((n: any) => Number(n.estudianteIdResolved) === Number(estudianteActual.id))
      .map((n: any) => Number(n.materiaIdResolved));

    const idsEnIns = inscripciones
      .filter(
        (ins: any) =>
          Number(ins.estudianteId ?? ins.estudiante?.id) === Number(estudianteActual.id)
      )
      .map((ins: any) => Number(ins.materiaId ?? ins.materia?.id));

    const validIds = new Set([...idsEnNotas, ...idsEnIns].filter(Boolean));
    return materias.filter((m: any) => validIds.has(Number(m.id)));
  }, [esEstudiante, estudianteActual, notasEnriquecidas, inscripciones, materias]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!puedeRegistrar) return;

    setErrorMsg('');
    setSuccessMsg('');

    const num = Number(puntaje);
    if (!inscripcionId || puntaje === '' || Number.isNaN(num) || num < 0 || num > 100) {
      setErrorMsg('Selecciona una inscripción e ingresa un puntaje válido entre 0 y 100.');
      return;
    }

    try {
      setGuardando(true);
      await api.post('/notas', {
        inscripcionId: Number(inscripcionId),
        puntaje: Math.round(num),
        observacion: observacion.trim() || undefined,
      });
      setSuccessMsg('Calificación registrada correctamente.');
      setInscripcionId('');
      setPuntaje('');
      setObservacion('');
      cargarDatos();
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
      <main className="bg-slate-50 text-slate-900 min-h-full flex items-center justify-center px-5 py-16">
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
    <main className="bg-white text-slate-900 min-h-full">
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
                : 'Registra calificaciones sobre 100 puntos, añade observaciones y revisa el estado de aprobación.'}
            </p>
          </div>
          <div className="bg-white/15 backdrop-blur-xs border border-white/20 rounded-xl px-4 py-3 text-right shrink-0">
            <p className="text-[11px] uppercase tracking-wider text-blue-100">
              {esEstudiante ? 'Notas registradas' : 'Calificaciones'}
            </p>
            <p className="text-2xl font-bold tabular-nums">{notasVisibles.length}</p>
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
                  <label className={labelClass}>Inscripción</label>
                  <select
                    value={inscripcionId}
                    onChange={(e) => setInscripcionId(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Selecciona una inscripción...</option>
                    {inscripciones.map((ins: any) => (
                      <option key={ins.id} value={ins.id}>
                        #{ins.id} — {obtenerNombreUsuario(ins.estudianteId, ins.estudiante)} (
                        {obtenerNombreMateria(ins.materiaId, ins.materia)})
                      </option>
                    ))}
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
                {esEstudiante && estudianteActual?.email && (
                  <p className="text-xs text-slate-500 mt-0.5">{estudianteActual.email}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {esEstudiante && (
                  <select
                    value={filtroMateriaId}
                    onChange={(e) => setFiltroMateriaId(e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-300 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#0056D2]"
                  >
                    <option value="todas">Todas mis materias</option>
                    {materiasDelEstudiante.map((m: any) => (
                      <option key={m.id} value={m.id}>
                        {m.codigo ? `[${m.codigo}] ` : ''}
                        {m.nombre}
                      </option>
                    ))}
                  </select>
                )}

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
                      className="p-4 rounded-xl border border-slate-200 hover:border-[#0056D2]/50 hover:-translate-y-0.5 hover:shadow-sm transition-all duration-200 flex items-center justify-between gap-4 bg-white"
                    >
                      <div className="space-y-1 min-w-0">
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