'use client';

const PILARES = [
  {
    titulo: 'Modelo académico por competencias',
    descripcion:
      'Mallas curriculares actualizadas con enfoque práctico, evaluación continua y trazabilidad de notas por periodo.',
    puntos: [
      'Sílabos alineados a demanda técnica',
      'Registro de calificaciones y avance',
      'Acompañamiento docente en cada cohorte',
    ],
  },
  {
    titulo: 'Admisión y matrícula transparente',
    descripcion:
      'Procesos claros de inscripción, validación de requisitos y asignación de turnos sin trámites ambiguos.',
    puntos: [
      'Verificación documental oportuna',
      'Confirmación de cupos por carrera',
      'Historial académico centralizado',
    ],
  },
  {
    titulo: 'Vinculación y empleabilidad',
    descripcion:
      'Integración entre formación en aula, laboratorios aplicados y experiencias reales en el sector productivo.',
    puntos: [
      'Proyectos integradores evaluados',
      'Convenios y prácticas guiadas',
      'Certificación conforme a normativa interna',
    ],
  },
];

const PASOS_ADMISION = [
  {
    titulo: 'Consulta de oferta',
    detalle: 'Revisa carreras, horarios y requisitos vigentes antes de iniciar tu solicitud.',
  },
  {
    titulo: 'Registro y postulación',
    detalle: 'Completa tus datos en el módulo de inscripciones y adjunta la documentación base.',
  },
  {
    titulo: 'Validación académica',
    detalle: 'Secretaría y coordinación verifican tu expediente y asignan sección.',
  },
  {
    titulo: 'Inicio de clases',
    detalle: 'Accede a tu horario, docentes asignados y seguimiento de kárdex.',
  },
];

export default function InformacionPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      {/* Encabezado */}
      <section className="w-full bg-[#0056D2] text-white">
        <div className="max-w-7xl mx-auto px-5 py-12 md:px-10 md:py-14 flex flex-col items-center text-center">
          <div className="max-w-3xl space-y-3">
            <p className="text-xs font-extrabold uppercase tracking-widest text-blue-200">
              Institución
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Información institucional
            </h1>
            <p className="text-sm sm:text-base text-blue-100 leading-relaxed">
              Somos una institución orientada a la formación técnica y profesional
              con estándares de calidad, control curricular verificable y atención
              directa al estudiante.
            </p>
          </div>
        </div>
      </section>

      {/* Contenido principal */}
      <section className="max-w-7xl mx-auto px-5 py-10 md:px-10 space-y-10">
        {/* Misión y visión */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-white border border-slate-200 p-7 space-y-2.5">
            <h2 className="text-lg font-extrabold text-slate-900">
              Misión institucional
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Capacitar estudiantes mediante programas estructurados, prácticas
              supervisadas y plataformas de gestión académica que garantizan
              transparencia en el progreso de cada alumno.
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-7 space-y-2.5">
            <h2 className="text-lg font-extrabold text-slate-900">
              Visión institucional
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Consolidar un ecosistema educativo moderno, accesible y auditado,
              donde la trayectoria académica y la empleabilidad se gestionen con
              criterios técnicos claros.
            </p>
          </div>
        </div>

        {/* Pilares */}
        <div className="space-y-4">
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Pilares del instituto
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {PILARES.map((pilar) => (
              <article
                key={pilar.titulo}
                className="rounded-2xl bg-white border border-slate-200 p-6 flex flex-col justify-between space-y-5 shadow-sm"
              >
                <div className="space-y-2.5">
                  <h3 className="text-lg font-bold text-slate-900">
                    {pilar.titulo}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {pilar.descripcion}
                  </p>
                </div>

                <ul className="space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-700">
                  {pilar.puntos.map((punto) => (
                    <li key={punto} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#0056D2] shrink-0" />
                      <span>{punto}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>

        {/* Proceso de admisión */}
        <div className="rounded-2xl bg-white border border-slate-200 p-7 md:p-8 space-y-5">
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Proceso regular de admisión
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {PASOS_ADMISION.map((item) => (
              <div
                key={item.titulo}
                className="rounded-xl bg-slate-50 border border-slate-200/80 p-5 space-y-2"
              >
                <h3 className="text-base font-bold text-slate-900">
                  {item.titulo}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {item.detalle}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Franja inferior de borde a borde */}
      <section className="w-full bg-[#0056D2] text-white border-t border-blue-700/40">
        <div className="max-w-7xl mx-auto px-5 py-9 md:px-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-1.5">
            <h2 className="text-xl font-extrabold tracking-tight">
              DIESELSOFT Academy — Secretaría académica
            </h2>
            <p className="text-sm text-blue-100 leading-relaxed max-w-2xl">
              Consultas sobre planes de estudio, convalidaciones, constancias y
              soporte de cuenta estudiantil.
            </p>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs sm:text-sm text-blue-100">
            <span>Horario: Lunes a viernes</span>
            <span>Modalidad: Presencial y seguimiento digital</span>
            <span>Registro: Kárdex y matrícula unificada</span>
          </div>
        </div>
      </section>
    </main>
  );
}