'use client';

import { useEffect, useState, useCallback } from 'react';
import { api } from '../../api/axios';
import { useUserStore } from '../../store/useUserStore';

export default function MateriasPage() {
  const { usuarios, fetchUsuarios } = useUserStore();
  const [materias, setMaterias] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<string>('admin');

  const [codigo, setCodigo] = useState('');
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [docenteId, setDocenteId] = useState('');
  const [creadoPor, setCreadoPor] = useState('');

  const [guardando, setGuardando] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const cargarDatos = useCallback(async () => {
    setLoading(true);
    try {
      const [resMat, resRoles] = await Promise.all([
        api.get('/materias').catch(() => ({ data: [] })),
        api.get('/roles').catch(() => ({ data: [] })),
      ]);
      setMaterias(Array.isArray(resMat.data) ? resMat.data : []);
      setRoles(Array.isArray(resRoles.data) ? resRoles.data : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const savedRole = window.localStorage.getItem('academy_role');
    if (savedRole) setRole(savedRole);

    fetchUsuarios();
    cargarDatos();

    const onRoleChange = (e: Event) => {
      const ev = e as CustomEvent<string>;
      const nextRole = ev.detail || window.localStorage.getItem('academy_role') || 'admin';
      setRole(nextRole);
      fetchUsuarios();
      cargarDatos();
    };

    window.addEventListener('academy-role-change', onRoleChange);
    return () => window.removeEventListener('academy-role-change', onRoleChange);
  }, [fetchUsuarios, cargarDatos]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!codigo.trim() || !nombre.trim() || !docenteId || !creadoPor) {
      setErrorMsg('Completa código, nombre, docente y responsable.');
      return;
    }

    try {
      setGuardando(true);
      await api.post('/materias', {
        codigo: codigo.trim(),
        nombre: nombre.trim(),
        descripcion: descripcion.trim() || undefined,
        docenteId: Number(docenteId),
        creadoPor: Number(creadoPor),
      });
      setSuccessMsg('Materia creada correctamente.');
      setCodigo('');
      setNombre('');
      setDescripcion('');
      cargarDatos();
    } catch (error: any) {
      const msg = error.response?.data?.message;
      setErrorMsg(Array.isArray(msg) ? msg[0] : msg || 'No se pudo crear la materia.');
    } finally {
      setGuardando(false);
    }
  };

  const obtenerNombreRol = (u: any) => {
    if (u?.rol?.nombre) return u.rol.nombre;
    const id = u?.rolId ?? u?.rol?.id;
    return roles.find((r: any) => r.id === id)?.nombre || `Rol #${id}`;
  };

  const obtenerNombreUsuario = (id: number, obj?: any) =>
    obj?.nombre || usuarios.find((u: any) => u.id === id)?.nombre || `Usuario #${id}`;

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0056D2] focus:ring-2 focus:ring-blue-100 transition';
  const labelClass = 'block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5';

  return (
    <main className="bg-white text-slate-900 min-h-full">
      <section className="bg-[#0056D2] text-white transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-5 py-9 md:px-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-200">
              Plan de Estudios · Rol: {role}
            </p>
            <h1 className="text-2xl md:text-4xl font-bold tracking-tight">Materias y Cursos</h1>
            <p className="text-sm md:text-base text-blue-100 max-w-2xl">
              Crea asignaturas, asigna docentes responsables y consulta el catálogo vigente del
              instituto.
            </p>
          </div>
          <div className="bg-white/15 backdrop-blur-xs border border-white/20 rounded-xl px-4 py-3 text-right shrink-0">
            <p className="text-[11px] uppercase tracking-wider text-blue-100">Materias activas</p>
            <p className="text-2xl font-bold tabular-nums">{materias.length}</p>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-5 py-10 md:px-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs">
            <h2 className="text-lg font-bold text-slate-900 pb-3 mb-4 border-b border-slate-100">
              Nueva materia
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className={labelClass}>Código (máx. 20)</label>
                <input
                  type="text"
                  maxLength={20}
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value)}
                  className={inputClass}
                  placeholder="Ej. MAT-101"
                />
              </div>

              <div>
                <label className={labelClass}>Nombre de la materia</label>
                <input
                  type="text"
                  maxLength={100}
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className={inputClass}
                  placeholder="Ej. Programación Web"
                />
              </div>

              <div>
                <label className={labelClass}>Descripción (opcional)</label>
                <input
                  type="text"
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  className={inputClass}
                  placeholder="Contenido principal o enfoque del curso"
                />
              </div>

              <div>
                <label className={labelClass}>Docente asignado</label>
                <select
                  value={docenteId}
                  onChange={(e) => setDocenteId(e.target.value)}
                  className={inputClass}
                >
                  <option value="">Selecciona un docente...</option>
                  {usuarios.map((u: any) => (
                    <option key={u.id} value={u.id}>
                      {u.nombre} — {obtenerNombreRol(u)} (ID: {u.id})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelClass}>Creado por (admin / director)</label>
                <select
                  value={creadoPor}
                  onChange={(e) => setCreadoPor(e.target.value)}
                  className={inputClass}
                >
                  <option value="">Selecciona responsable...</option>
                  {usuarios.map((u: any) => (
                    <option key={u.id} value={u.id}>
                      {u.nombre} — {obtenerNombreRol(u)} (ID: {u.id})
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
                className="w-full py-2.5 px-4 rounded-lg bg-[#0056D2] hover:bg-[#00419e] hover:-translate-y-0.5 active:translate-y-0 text-white font-semibold text-sm transition-all duration-200 disabled:opacity-50 cursor-pointer"
              >
                {guardando ? 'Guardando...' : 'Crear materia'}
              </button>
            </form>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">Catálogo de materias</h2>
              <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1 rounded-full tabular-nums">
                {materias.length} materias
              </span>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-20 rounded-lg bg-slate-100 animate-pulse" />
                ))}
              </div>
            ) : materias.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-10 text-center text-sm text-slate-500">
                No hay materias registradas todavía.
              </div>
            ) : (
              <div className="space-y-3">
                {materias.map((m: any, idx: number) => (
                  <div
                    key={m.id || idx}
                    className="p-4 rounded-xl border border-slate-200 hover:border-[#0056D2]/40 hover:-translate-y-0.5 hover:shadow-xs transition-all duration-200 flex items-start justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-[#0056D2] bg-blue-50 border border-blue-100 px-2 py-0.5 rounded">
                          {m.codigo}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900">{m.nombre}</h3>
                      </div>
                      {m.descripcion && (
                        <p className="text-xs text-slate-600">{m.descripcion}</p>
                      )}
                      <p className="text-xs text-slate-500 pt-0.5">
                        Docente:{' '}
                        <span className="font-semibold text-slate-700">
                          {obtenerNombreUsuario(m.docenteId, m.docente)}
                        </span>
                      </p>
                    </div>
                    <span className="text-xs font-mono text-slate-400 shrink-0">#{m.id}</span>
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