'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { api } from '../../api/axios';
import { useUserStore } from '../../store/useUserStore';

export default function InscripcionesPage() {
  const { usuarios, fetchUsuarios } = useUserStore();
  const [materias, setMaterias] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [inscripciones, setInscripciones] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<string>('visitante');

  const [estudianteId, setEstudianteId] = useState('');
  const [materiaId, setMateriaId] = useState('');

  const [guardando, setGuardando] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const esEstudiante = role === 'estudiante';

  const cargarDatos = useCallback(async () => {
    setLoading(true);
    try {
      const [resMat, resIns, resRoles] = await Promise.all([
        api.get('/materias').catch(() => ({ data: [] })),
        api.get('/inscripciones').catch(() => ({ data: [] })),
        api.get('/roles').catch(() => ({ data: [] })),
      ]);
      setMaterias(Array.isArray(resMat.data) ? resMat.data : []);
      setInscripciones(Array.isArray(resIns.data) ? resIns.data : []);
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

  useEffect(() => {
    if (esEstudiante && estudianteActual?.id) {
      setEstudianteId(String(estudianteActual.id));
    } else if (!esEstudiante) {
      setEstudianteId('');
    }
  }, [esEstudiante, estudianteActual]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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

  const inscripcionesVisibles = useMemo(() => {
    if (!esEstudiante) return inscripciones;
    if (!estudianteActual?.id) return [];
    return inscripciones.filter(
      (ins: any) => Number(ins.estudianteId ?? ins.estudiante?.id) === Number(estudianteActual.id)
    );
  }, [inscripciones, esEstudiante, estudianteActual]);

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
            cuenta para acceder a inscripciones.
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
              {esEstudiante ? 'Portal Estudiantil · Autoinscripción' : 'Matrículas y Cursos'} · Rol:{' '}
              {role}
            </p>
            <h1 className="text-2xl md:text-4xl font-bold tracking-tight">
              {esEstudiante ? 'Mis Inscripciones' : 'Inscripciones'}
            </h1>
            <p className="text-sm md:text-base text-blue-100 max-w-2xl">
              {esEstudiante
                ? 'Inscríbete directamente en las materias disponibles y consulta únicamente tu historial de cursos.'
                : 'Inscribe estudiantes en las materias disponibles y revisa el listado de matrículas de la academia.'}
            </p>
          </div>
          <div className="bg-white/15 backdrop-blur-xs border border-white/20 rounded-xl px-4 py-3 text-right shrink-0">
            <p className="text-[11px] uppercase tracking-wider text-blue-100">
              {esEstudiante ? 'Mis materias' : 'Inscripciones'}
            </p>
            <p className="text-2xl font-bold tabular-nums">{inscripcionesVisibles.length}</p>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-5 py-10 md:px-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs hover:shadow-md transition-shadow duration-200">
            <h2 className="text-lg font-bold text-slate-900 pb-3 mb-4 border-b border-slate-100">
              {esEstudiante ? 'Inscribirme a una materia' : 'Nueva inscripción'}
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
                  {materias.map((m: any) => (
                    <option key={m.id} value={m.id}>
                      [{m.codigo}] {m.nombre}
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
        </div>

        <div className="lg:col-span-7">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">
                {esEstudiante ? 'Mis materias inscritas' : 'Inscripciones registradas'}
              </h2>
              <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1 rounded-full tabular-nums">
                {inscripcionesVisibles.length} {esEstudiante ? 'propias' : 'activas'}
              </span>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-16 rounded-lg bg-slate-100 animate-pulse" />
                ))}
              </div>
            ) : inscripcionesVisibles.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-10 text-center text-sm text-slate-500">
                {esEstudiante
                  ? 'Todavía no te has inscrito en ninguna materia.'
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