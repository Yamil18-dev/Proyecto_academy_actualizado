'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '../../api/axios';

function traducirErrorBackend(rawMsg: unknown, fallback: string): string {
  const texto = Array.isArray(rawMsg) ? String(rawMsg[0] || '') : String(rawMsg || '');
  const lower = texto.toLowerCase();

  if (!lower) return fallback;
  if (lower.includes('should not exist')) {
    return 'Se envió un campo no permitido al servidor. Revisa los datos e inténtalo de nuevo.';
  }
  if (lower.includes('email must be an email')) {
    return 'Ingresa un correo electrónico válido.';
  }
  if (lower.includes('must be longer than') || lower.includes('minlength')) {
    return 'La contraseña es demasiado corta.';
  }
  if (lower.includes('already exists') || lower.includes('duplicate') || lower.includes('unique')) {
    return 'Ya existe una cuenta registrada con ese correo electrónico.';
  }
  if (lower.includes('unauthorized') || lower.includes('invalid credentials')) {
    return 'Correo o contraseña incorrectos.';
  }

  const tienePalabrasIngles =
    /\b(property|should|must|not|exist|invalid|unauthorized|conflict|error|field|email|password)\b/.test(
      lower
    );
  if (tienePalabrasIngles) return fallback;

  return texto;
}

export default function LoginPage() {
  const router = useRouter();

  const [modo, setModo] = useState<'login' | 'registro'>('login');

  // Campos de inicio de sesión
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Campos de registro de estudiante
  const [nombreRegistro, setNombreRegistro] = useState('');
  const [emailRegistro, setEmailRegistro] = useState('');
  const [passwordRegistro, setPasswordRegistro] = useState('');

  const [roles, setRoles] = useState<any[]>([]);
  const [usuariosCache, setUsuariosCache] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('modo') === 'registro') {
        setModo('registro');
      }
    }

    api
      .get('/roles')
      .then((res) => setRoles(Array.isArray(res.data) ? res.data : []))
      .catch(() => setRoles([]));

    api
      .get('/usuarios')
      .then((res) => setUsuariosCache(Array.isArray(res.data) ? res.data : []))
      .catch(() => setUsuariosCache([]));
  }, []);

  const resolverNombreRol = (user: any) => {
    if (user?.rol?.nombre) return String(user.rol.nombre).toLowerCase();
    const id = user?.rolId ?? user?.rol?.id;
    const found = roles.find((r: any) => Number(r.id) === Number(id));
    return found?.nombre ? String(found.nombre).toLowerCase() : 'estudiante';
  };

  const completarSesion = (userData: any, rolForzado?: string) => {
    const rolNormalizado = rolForzado || resolverNombreRol(userData);
    const sesion = {
      id: userData.id,
      nombre: userData.nombre,
      email: userData.email,
      rol: rolNormalizado,
    };

    window.localStorage.setItem('academy_user', JSON.stringify(sesion));
    window.localStorage.setItem('academy_role', rolNormalizado);
    window.dispatchEvent(new CustomEvent('academy-role-change', { detail: rolNormalizado }));

    if (rolNormalizado === 'estudiante') {
      router.push('/inscripciones');
    } else if (rolNormalizado === 'docente') {
      router.push('/notas');
    } else {
      router.push('/');
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!email.trim() || !password.trim()) {
      setErrorMsg('Ingresa tu correo electrónico y contraseña.');
      return;
    }

    try {
      setLoading(true);

      try {
        const res = await api.post('/auth/login', {
          email: email.trim(),
          password,
        });
        const usuarioAuth = res.data?.user || res.data?.usuario || res.data;
        if (usuarioAuth?.id || usuarioAuth?.email) {
          completarSesion(usuarioAuth);
          return;
        }
      } catch {
        // Respaldo con validación sobre /usuarios si no existe /auth/login
      }

      const listaRes = await api.get('/usuarios').catch(() => ({ data: usuariosCache }));
      const lista = Array.isArray(listaRes.data) ? listaRes.data : usuariosCache;
      const encontrado = lista.find(
        (u: any) => String(u.email || '').toLowerCase() === email.trim().toLowerCase()
      );

      if (!encontrado) {
        setErrorMsg('No se encontró una cuenta con ese correo electrónico.');
        return;
      }

      if (encontrado.password && encontrado.password !== password) {
        setErrorMsg('Contraseña incorrecta.');
        return;
      }

      completarSesion(encontrado);
    } catch (error: any) {
      setErrorMsg(
        traducirErrorBackend(
          error?.response?.data?.message,
          'No se pudo iniciar sesión. Verifica tu conexión con el servidor.'
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRegistroEstudiante = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!nombreRegistro.trim() || !emailRegistro.trim() || !passwordRegistro.trim()) {
      setErrorMsg('Completa tu nombre, correo y contraseña para crear tu cuenta.');
      return;
    }

    try {
      setLoading(true);

      let listaRoles = roles;
      if (listaRoles.length === 0) {
        const resRoles = await api.get('/roles').catch(() => ({ data: [] }));
        listaRoles = Array.isArray(resRoles.data) ? resRoles.data : [];
        setRoles(listaRoles);
      }

      const rolEstudiante = listaRoles.find(
        (r: any) => String(r.nombre || '').toLowerCase() === 'estudiante'
      );

      const payload: Record<string, any> = {
        nombre: nombreRegistro.trim(),
        email: emailRegistro.trim(),
        password: passwordRegistro,
      };

      if (rolEstudiante?.id !== undefined) {
        payload.rolId = Number(rolEstudiante.id);
      }

      const res = await api.post('/usuarios', payload);
      const creado = res.data?.user || res.data?.usuario || res.data;

      setSuccessMsg('Cuenta creada correctamente. Ingresando...');

      completarSesion(
        {
          id: creado?.id || Date.now(),
          nombre: creado?.nombre || nombreRegistro.trim(),
          email: creado?.email || emailRegistro.trim(),
        },
        'estudiante'
      );
    } catch (error: any) {
      setErrorMsg(
        traducirErrorBackend(
          error?.response?.data?.message,
          'No se pudo crear la cuenta. Inténtalo nuevamente.'
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0056D2] focus:ring-2 focus:ring-blue-100 transition';
  const labelClass =
    'block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5';

  return (
    <main className="bg-slate-50 text-slate-900 min-h-full flex items-center justify-center px-5 py-12">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-xl">
        {/* Panel lateral azul institucional */}
        <div className="lg:col-span-5 bg-gradient-to-br from-[#0047b3] via-[#0056D2] to-[#0b68eb] text-white p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <span className="inline-block text-xs font-bold uppercase tracking-wider bg-white/15 px-3 py-1 rounded-full">
              {modo === 'login' ? 'Acceso Institucional' : 'Registro de Estudiante'}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold leading-tight">
              {modo === 'login' ? 'Inicia sesión en ACADEMY' : 'Crea tu cuenta de estudiante'}
            </h1>
            <p className="text-sm text-blue-100 leading-relaxed">
              {modo === 'login'
                ? 'Ingresa con tu cuenta para acceder a las funciones habilitadas para tu perfil.'
                : 'Registra tu cuenta de estudiante para inscribirte en materias y consultar tus calificaciones.'}
            </p>
          </div>

          <p className="text-xs text-blue-100/90 border-t border-white/20 pt-4">
            Instituto & Academia · Portal Académico
          </p>
        </div>

        {/* Formulario de inicio de sesión o registro */}
        <div className="lg:col-span-7 p-8 sm:p-10 space-y-6 flex flex-col justify-center">
          <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200 self-start">
            <button
              type="button"
              onClick={() => {
                setModo('login');
                setErrorMsg('');
                setSuccessMsg('');
              }}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                modo === 'login'
                  ? 'bg-white text-[#0056D2] shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              onClick={() => {
                setModo('registro');
                setErrorMsg('');
                setSuccessMsg('');
              }}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                modo === 'registro'
                  ? 'bg-white text-[#0056D2] shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Crear cuenta
            </button>
          </div>

          {modo === 'login' ? (
            <>
              <div className="space-y-1">
                <h2 className="text-xl font-bold text-slate-900">Iniciar sesión</h2>
                <p className="text-xs text-slate-500">
                  Ingresa tu correo electrónico y contraseña.
                </p>
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className={labelClass}>Correo electrónico</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputClass}
                    placeholder="correo@instituto.edu"
                  />
                </div>

                <div>
                  <label className={labelClass}>Contraseña</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={inputClass}
                    placeholder="••••••••"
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
                  disabled={loading}
                  className="w-full py-3 px-4 rounded-lg bg-[#0056D2] hover:bg-[#00419e] hover:-translate-y-0.5 active:translate-y-0 text-white font-bold text-sm transition-all duration-200 disabled:opacity-50 cursor-pointer shadow-sm"
                >
                  {loading ? 'Ingresando...' : 'Iniciar sesión'}
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="space-y-1">
                <h2 className="text-xl font-bold text-slate-900">Registro de estudiante</h2>
                <p className="text-xs text-slate-500">
                  Completa tus datos para crear tu cuenta de estudiante.
                </p>
              </div>

              <form onSubmit={handleRegistroEstudiante} className="space-y-4">
                <div>
                  <label className={labelClass}>Nombre completo</label>
                  <input
                    type="text"
                    value={nombreRegistro}
                    onChange={(e) => setNombreRegistro(e.target.value)}
                    className={inputClass}
                    placeholder="Tu nombre completo"
                  />
                </div>

                <div>
                  <label className={labelClass}>Correo electrónico</label>
                  <input
                    type="email"
                    value={emailRegistro}
                    onChange={(e) => setEmailRegistro(e.target.value)}
                    className={inputClass}
                    placeholder="estudiante@instituto.edu"
                  />
                </div>

                <div>
                  <label className={labelClass}>Contraseña</label>
                  <input
                    type="password"
                    value={passwordRegistro}
                    onChange={(e) => setPasswordRegistro(e.target.value)}
                    className={inputClass}
                    placeholder="••••••••"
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
                  disabled={loading}
                  className="w-full py-3 px-4 rounded-lg bg-[#0056D2] hover:bg-[#00419e] hover:-translate-y-0.5 active:translate-y-0 text-white font-bold text-sm transition-all duration-200 disabled:opacity-50 cursor-pointer shadow-sm"
                >
                  {loading ? 'Creando cuenta...' : 'Crear cuenta'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </main>
  );
}