'use client';

import { useEffect, useState, useCallback } from 'react';
import { api } from '../../api/axios';
import { useUserStore } from '../../store/useUserStore';
import { userSchema } from '../../validations/userSchema';

export default function UsuariosPage() {
  const { usuarios, loading: loadingUsers, fetchUsuarios } = useUserStore();
  const [roles, setRoles] = useState<any[]>([]);
  const [role, setRole] = useState<string>('admin');

  // Formulario de usuario
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rolId, setRolId] = useState<number>(1);

  // Formulario rápido de rol
  const [nuevoRol, setNuevoRol] = useState('');

  const [guardando, setGuardando] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const cargarRoles = useCallback(async () => {
    try {
      const res = await api.get('/roles').catch(() => ({ data: [] }));
      const lista = Array.isArray(res.data) ? res.data : [];
      setRoles(lista);
      if (lista.length > 0 && !lista.some((r: any) => r.id === rolId)) {
        setRolId(lista[0].id);
      }
    } catch {
      setRoles([]);
    }
  }, [rolId]);

  useEffect(() => {
    const savedRole = window.localStorage.getItem('academy_role');
    if (savedRole) setRole(savedRole);

    fetchUsuarios();
    cargarRoles();

    const onRoleChange = (e: Event) => {
      const ev = e as CustomEvent<string>;
      const nextRole = ev.detail || window.localStorage.getItem('academy_role') || 'admin';
      setRole(nextRole);
      fetchUsuarios();
      cargarRoles();
    };

    window.addEventListener('academy-role-change', onRoleChange);
    return () => window.removeEventListener('academy-role-change', onRoleChange);
  }, [fetchUsuarios, cargarRoles]);

  const handleCrearUsuario = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const validacion = userSchema.safeParse({ nombre, email, password });
    if (!validacion.success) {
      setErrorMsg(validacion.error.issues[0].message);
      return;
    }

    try {
      setGuardando(true);
      await api.post('/usuarios', {
        nombre: nombre.trim(),
        email: email.trim(),
        password,
        rolId: Number(rolId),
      });
      setSuccessMsg('Usuario registrado correctamente.');
      setNombre('');
      setEmail('');
      setPassword('');
      fetchUsuarios();
    } catch (error: any) {
      const msg = error.response?.data?.message;
      setErrorMsg(Array.isArray(msg) ? msg[0] : msg || 'No se pudo registrar el usuario.');
    } finally {
      setGuardando(false);
    }
  };

  const handleCrearRol = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!nuevoRol.trim()) {
      setErrorMsg('Escribe un nombre de rol (ej. docente, estudiante, director, admin).');
      return;
    }

    try {
      setGuardando(true);
      await api.post('/roles', { nombre: nuevoRol.trim().toLowerCase() });
      setSuccessMsg('Rol agregado al catálogo.');
      setNuevoRol('');
      cargarRoles();
    } catch (error: any) {
      const msg = error.response?.data?.message;
      setErrorMsg(Array.isArray(msg) ? msg[0] : msg || 'No se pudo crear el rol.');
    } finally {
      setGuardando(false);
    }
  };

  const obtenerNombreRol = (user: any) => {
    if (user?.rol?.nombre) return user.rol.nombre;
    const id = user?.rolId ?? user?.rol?.id;
    const found = roles.find((r: any) => r.id === id);
    return found?.nombre || (id ? `Rol #${id}` : 'Sin rol');
  };

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0056D2] focus:ring-2 focus:ring-blue-100 transition';
  const labelClass = 'block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5';

  return (
    <main className="bg-white text-slate-900 min-h-full">
      {/* Encabezado de módulo */}
      <section className="bg-[#0056D2] text-white transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-5 py-9 md:px-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-200">
              Administración Institucional · Rol: {role}
            </p>
            <h1 className="text-2xl md:text-4xl font-bold tracking-tight">Usuarios y Roles</h1>
            <p className="text-sm md:text-base text-blue-100 max-w-2xl">
              Registra estudiantes, docentes y personal administrativo, y gestiona los roles del
              sistema.
            </p>
          </div>
          <div className="bg-white/15 backdrop-blur-xs border border-white/20 rounded-xl px-4 py-3 text-right shrink-0">
            <p className="text-[11px] uppercase tracking-wider text-blue-100">Registrados</p>
            <p className="text-2xl font-bold tabular-nums">{usuarios.length}</p>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-5 py-10 md:px-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Columna izquierda: formularios */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs">
            <h2 className="text-lg font-bold text-slate-900 pb-3 mb-4 border-b border-slate-100">
              Registrar nuevo usuario
            </h2>

            <form onSubmit={handleCrearUsuario} className="space-y-4">
              <div>
                <label className={labelClass}>Nombre completo</label>
                <input
                  type="text"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className={inputClass}
                  placeholder="Ej. Carlos Mendoza"
                />
              </div>

              <div>
                <label className={labelClass}>Correo electrónico</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClass}
                  placeholder="carlos@instituto.edu"
                />
              </div>

              <div>
                <label className={labelClass}>Contraseña</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={inputClass}
                  placeholder="Mínimo 6 caracteres"
                />
              </div>

              <div>
                <label className={labelClass}>Rol</label>
                {roles.length > 0 ? (
                  <select
                    value={rolId}
                    onChange={(e) => setRolId(Number(e.target.value))}
                    className={inputClass}
                  >
                    {roles.map((r: any) => (
                      <option key={r.id} value={r.id}>
                        {r.nombre} (ID: {r.id})
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="number"
                    min={1}
                    value={rolId}
                    onChange={(e) => setRolId(Number(e.target.value))}
                    className={inputClass}
                  />
                )}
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
                {guardando ? 'Guardando...' : 'Crear usuario'}
              </button>
            </form>
          </div>

          {/* Catálogo de roles */}
          <div className="bg-slate-50 rounded-xl border border-slate-200 p-5 space-y-3.5">
            <h3 className="text-sm font-bold text-slate-900">Catálogo de roles</h3>
            <form onSubmit={handleCrearRol} className="flex gap-2">
              <input
                type="text"
                value={nuevoRol}
                onChange={(e) => setNuevoRol(e.target.value)}
                placeholder="Ej. docente, estudiante"
                className={inputClass}
              />
              <button
                type="submit"
                disabled={guardando}
                className="shrink-0 px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
              >
                + Rol
              </button>
            </form>

            {roles.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {roles.map((r: any) => (
                  <span
                    key={r.id}
                    className="text-xs font-medium bg-white border border-slate-200 text-slate-700 px-2.5 py-1 rounded-full"
                  >
                    #{r.id} · {r.nombre}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Columna derecha: directorio */}
        <div className="lg:col-span-7">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">Directorio de usuarios</h2>
              <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1 rounded-full tabular-nums">
                {usuarios.length} registros
              </span>
            </div>

            {loadingUsers ? (
              <div className="space-y-3">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-16 rounded-lg bg-slate-100 animate-pulse" />
                ))}
              </div>
            ) : usuarios.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-10 text-center text-sm text-slate-500">
                No hay usuarios registrados todavía.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {usuarios.map((u: any, idx: number) => (
                  <div
                    key={u.id || idx}
                    className="py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/80 px-2 rounded-lg transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="h-10 w-10 rounded-full bg-blue-50 border border-blue-100 text-[#0056D2] font-bold text-sm flex items-center justify-center shrink-0">
                        {u.nombre ? u.nombre.charAt(0).toUpperCase() : 'U'}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {u.nombre}{' '}
                          <span className="text-xs font-normal text-slate-400">· ID {u.id}</span>
                        </p>
                        <p className="text-xs text-slate-500 truncate">{u.email}</p>
                      </div>
                    </div>

                    <span className="shrink-0 text-xs font-semibold uppercase tracking-wider bg-blue-50 text-[#0056D2] border border-blue-100 px-3 py-1 rounded-full">
                      {obtenerNombreRol(u)}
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