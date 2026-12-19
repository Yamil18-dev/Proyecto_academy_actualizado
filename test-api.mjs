const BASE_URL = 'http://localhost:3000';

const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const YELLOW = '\x1b[33m';
const NC = '\x1b[0m';

let passCount = 0;
let failCount = 0;

const ok = (msg) => {
  console.log(`${GREEN}[OK]${NC} ${msg}`);
  passCount++;
};
const fail = (msg) => {
  console.log(`${RED}[FAIL]${NC} ${msg}`);
  failCount++;
};
const info = (msg) => {
  console.log(`${YELLOW}[INFO]${NC} ${msg}`);
};

async function request(method, path, body = null, extraHeaders = {}) {
  const headers = { ...extraHeaders };
  if (body) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let data = text;
  try {
    data = JSON.parse(text);
  } catch {}
  return { status: res.status, data, raw: text };
}

async function run() {
  console.log('==============================================');
  console.log('  PRUEBAS AUTOMATICAS - PROYECTO ACADEMY');
  console.log('==============================================');

  // 1. Consultar carreras
  info('1. Consultando carreras (GET /carrera)...');
  let res = await request('GET', '/carrera');
  const carreraSis = Array.isArray(res.data)
    ? res.data.find((c) => c.nombre === 'Ingeniería de Sistemas')
    : null;
  if (res.status === 200 && carreraSis) {
    ok(`Carrera 'Ingeniería de Sistemas' encontrada (id=${carreraSis.id})`);
  } else {
    fail(`GET /carrera falló (${res.status}): ${res.raw}`);
    return;
  }

  // 2. Consultar materias
  info('2. Consultando materias (GET /materias)...');
  res = await request('GET', '/materias');
  const matSis = Array.isArray(res.data)
    ? res.data.find((m) => m.codigo === 'SIS-101')
    : null;
  const matDer = Array.isArray(res.data)
    ? res.data.find((m) => m.codigo === 'DER-101')
    : null;
  if (res.status === 200 && matSis && matDer) {
    ok(
      `Materias SIS-101 (id=${matSis.id}) y DER-101 (id=${matDer.id}) encontradas`,
    );
  } else {
    fail(`GET /materias falló (${res.status}): ${res.raw}`);
    return;
  }

  // 3. Malla de carrera
  info(
    `3. Verificando malla curricular (GET /carrera/${carreraSis.id}/materias)...`,
  );
  res = await request('GET', `/carrera/${carreraSis.id}/materias`);
  if (res.status === 200 && Array.isArray(res.data) && res.data.length > 0) {
    ok(
      `GET /carrera/${carreraSis.id}/materias OK (${res.data.length} materias)`,
    );
  } else {
    fail(
      `GET /carrera/${carreraSis.id}/materias falló (${res.status}): ${res.raw}`,
    );
  }

  // 4. Buscar usuario Ana López
  info('4. Buscando usuario Ana López (GET /usuarios)...');
  res = await request('GET', '/usuarios');
  const ana = Array.isArray(res.data)
    ? res.data.find((u) => u.email === 'ana.lopez@academy.com')
    : null;
  if (ana) {
    ok(`Estudiante Ana López encontrada (id=${ana.id})`);
  } else {
    fail(`GET /usuarios falló (${res.status}): ${res.raw}`);
    return;
  }

  // 5. Matricular a Ana en Ingeniería de Sistemas
  info(
    `5. Matriculando a Ana (${ana.id}) en Ingeniería de Sistemas (${carreraSis.id})...`,
  );
  res = await request('POST', `/carrera/${carreraSis.id}/usuarios`, {
    usuarioId: ana.id,
  });
  if (res.status === 201 || res.status === 200) {
    ok('Matrícula creada correctamente');
  } else if (res.status === 409) {
    ok(
      'Ana ya estaba matriculada en la carrera (409 esperado en re-ejecución)',
    );
  } else {
    fail(`Error matriculando (${res.status}): ${res.raw}`);
  }

  // 6. Verificar que no devuelva password
  info(
    `6. Verificando GET /carrera/${carreraSis.id}/usuarios (sin password)...`,
  );
  res = await request('GET', `/carrera/${carreraSis.id}/usuarios`);
  if (res.status === 200) {
    if (res.raw.includes('"password"')) {
      fail('¡ALERTA! La respuesta incluye el campo password');
    } else {
      ok(`GET /carrera/${carreraSis.id}/usuarios OK y sin password`);
    }
  } else {
    fail(`GET usuarios de carrera falló (${res.status}): ${res.raw}`);
  }

  // 7. Prueba negativa: inscribir en materia de otra carrera
  info('7. Prueba negativa: inscribir a Ana en DER-101 (otra carrera)...');
  res = await request('POST', '/inscripciones', {
    estudianteId: ana.id,
    materiaId: matDer.id,
  });
  if (res.status === 400) {
    ok('Bloqueo correcto (400): no dejó inscribir en materia de otra carrera');
  } else {
    fail(`Se esperaba 400 y respondió ${res.status}: ${res.raw}`);
  }

  // 8. Prueba positiva: inscribir en SIS-101
  info('8. Prueba positiva: inscribir a Ana en SIS-101 (su carrera)...');
  res = await request('POST', '/inscripciones', {
    estudianteId: ana.id,
    materiaId: matSis.id,
  });
  let inscId = null;
  if (res.status === 201 || res.status === 200) {
    inscId = res.data?.id;
    ok(`Inscripción creada (id=${inscId})`);
  } else if (res.status === 400) {
    info('Ana ya estaba inscrita en SIS-101; buscando su inscripcionId...');
    const hist = await request('GET', `/inscripciones/estudiante/${ana.id}`);
    const encontrada = Array.isArray(hist.data)
      ? hist.data.find((i) => i.materia?.id === matSis.id)
      : null;
    inscId = encontrada?.id;
    if (inscId) ok(`Inscripción existente recuperada (id=${inscId})`);
    else fail(`No se pudo obtener inscripcionId (${hist.status}): ${hist.raw}`);
  } else {
    fail(`Error en inscripción (${res.status}): ${res.raw}`);
  }

  // 9. Pruebas de notas

  // 9. Pruebas de notas
  if (inscId) {
    info('9. Prueba negativa: nota fuera de rango (150)...');
    res = await request(
      'POST',
      '/notas',
      {
        inscripcionId: inscId,
        puntaje: 150,
        observacion: 'Test error',
      },
      { 'x-user-role': 'docente' },
    );
    if (res.status === 400) {
      ok('Bloqueo correcto (400): rechazó puntaje 150');
    } else {
      fail(
        `Se esperaba 400 con puntaje 150 y respondió ${res.status}: ${res.raw}`,
      );
    }

    info('10. Prueba positiva: registrar nota válida (92)...');
    res = await request(
      'POST',
      '/notas',
      {
        inscripcionId: inscId,
        puntaje: 92,
        observacion: 'Prueba automática',
      },
      { 'x-user-role': 'docente' },
    );
    if (res.status === 201 || res.status === 200) {
      ok('Nota registrada correctamente');
    } else {
      fail(`Error registrando nota (${res.status}): ${res.raw}`);
    }
  }
  console.log('==============================================');
  console.log(
    `  RESULTADO: ${GREEN}${passCount} OK${NC} | ${RED}${failCount} FAIL${NC}`,
  );
  console.log('==============================================');
}

run().catch((err) => console.error('Error ejecutando pruebas:', err));
