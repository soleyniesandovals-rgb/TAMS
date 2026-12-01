# TAMS

Sistema de Gestión Académica Docente para la administración de asignaciones, cursos, horarios y calificaciones. Proyecto de Programación III.

## Diagrama de componentes

```mermaid
%%{init: {
  "theme": "base",
  "themeVariables": {
    "background": "#ffffff",
    "primaryTextColor": "#1f2937",
    "lineColor": "#64748b",
    "fontFamily": "Arial"
  },
  "flowchart": {
    "curve": "basis",
    "htmlLabels": true,
    "nodeSpacing": 35,
    "rankSpacing": 55
  }
}}%%

flowchart TB

    subgraph APP["TAMS — contenedor app"]
        direction TB

        TAMSAPP["<b>TAMS</b><br/>Gestión de operaciones académicas<br/><i>C# · módulo de negocio</i>"]

        subgraph INTERFACES["Interfaces provistas por el Core"]
            direction LR
            IACC["IControlAcceso"]
            IPERM["IPermisos"]
            INOTI["INotificaciones"]
            IDOC["IDocumentos"]
            IREP["IReportes"]
            IAUD["IAuditoria"]
        end

        subgraph CORE["CORE — especificación fija"]
            direction LR

            subgraph SEGURIDAD["Seguridad"]
                direction TB
                ACC["<b>Control de acceso</b><br/>Autentica y asigna rol<br/><i>C# · capa de servicio</i>"]
                PERM["<b>Gestión de permisos</b><br/>Resuelve solicitudes de acceso elevado<br/><i>C# · capa de servicio</i>"]
                AUD["<b>Auditoría</b><br/>Registra quién hizo qué y cuándo<br/><i>C# · solo lectura/escritura</i>"]
            end

            subgraph SERVICIOS["Servicios funcionales"]
                direction TB
                NOTI["<b>Notificaciones</b><br/>Entrega avisos internos y por correo<br/><i>C# · capa de servicio</i>"]
                DOC["<b>Manejador de documentos</b><br/>Sube, lista y borra documentos<br/><i>C# · capa de servicio</i>"]
                REPO["<b>Reportes</b><br/>Agrega datos filtrados por rol<br/><i>C# · capa de servicio</i>"]
            end

            subgraph CORREO["Cola de correos"]
                direction TB
                COLA["<b>Cola de correos</b><br/>Guarda correos pendientes<br/><i>C# · tabla CorreoEnCola</i>"]
                PROC["<b>Procesador de correos</b><br/>Procesa la cola en una pasada<br/><i>comando procesar-correos</i>"]
            end
        end
    end

    MAIL(["Servidor de correo<br/>(sistema externo)"])

    %% TAMS -> interfaces
    TAMSAPP -->|"quién es y qué rol"| IACC
    TAMSAPP -->|"crea y consulta sus solicitudes"| IPERM
    TAMSAPP -->|"notificar evento propio"| INOTI
    TAMSAPP -->|"adjuntar documentos (opcional)"| IDOC
    TAMSAPP -->|"alimenta reporte de negocio"| IREP

    %% interfaces -> Core
    IACC --> ACC
    IPERM --> PERM
    INOTI --> NOTI
    IDOC --> DOC
    IREP --> REPO
    IAUD --> AUD

    %% dependencias internas del Core, un solo sentido
    PERM -->|"consulta identidad y rol"| ACC
    PERM -->|"avisa al solicitante"| NOTI
    DOC -->|"valida autorización"| ACC
    REPO -->|"valida rol de quien consulta"| ACC
    ACC -->|"solicita aviso de recuperación"| NOTI

    ACC -.->|"registra evento"| AUD
    PERM -.->|"registra evento"| AUD
    DOC -.->|"registra evento"| AUD

    NOTI -->|"encola correo"| COLA
    COLA -->|"entrega pendientes"| PROC
    PROC -->|"envía correo"| MAIL

    classDef tams fill:#dcfce7,stroke:#15803d,stroke-width:3px,color:#14532d;
    classDef interface fill:#fef3c7,stroke:#d97706,stroke-width:2px,color:#78350f;
    classDef core fill:#dbeafe,stroke:#2563eb,stroke-width:2px,color:#1e3a8a;
    classDef external fill:#ffedd5,stroke:#ea580c,stroke-width:2px,color:#7c2d12;

    class TAMSAPP tams;
    class IACC,IPERM,INOTI,IDOC,IREP,IAUD interface;
    class ACC,PERM,AUD,NOTI,DOC,REPO,COLA,PROC core;
    class MAIL external;
```

### Cómo leer el diagrama

| Elemento | Significado |
|---|---|
| Recuadro verde (`TAMS`) | El módulo de negocio: tu dominio, tus entidades y tu máquina de estados. |
| Recuadros amarillos | Las interfaces que expone el Core. Es lo único que TAMS puede usar de él. |
| Recuadros azules | Las seis piezas del Core, con su responsabilidad y su tecnología. |
| Recuadro naranja (`Servidor de correo`) | Un sistema externo, fuera de la aplicación. |
| Flecha sólida (`-->`) | Una llamada directa: quien envía la flecha necesita una respuesta de quien la recibe para completar su operación. |
| Flecha punteada (`-.->`) | Un registro que se guarda junto con la operación: si el registro de auditoría falla, la operación tampoco se guarda. |
| Texto sobre la flecha | El propósito de esa comunicación, no el nombre técnico del método. |

No se dibuja ninguna base de datos ni volumen como componente: cada pieza
del Core guarda sus propios datos, de forma independiente y sin que otra
pieza pueda leerlos directamente (RD-01, RD-03).

## Inicio rápido con Docker

La forma recomendada de ejecutar TAMS es el contenedor: no necesitas instalar
.NET, SQL Server ni un servidor SMTP. Solo necesitas **Docker Desktop** con
Docker Compose v2 (Windows/macOS) o Docker Engine con el plugin Compose
(Linux).

### 1. Prepara el archivo de entorno

En PowerShell:

```powershell
Copy-Item .env.example .env
```

En bash:

```bash
cp .env.example .env
```

`.env` no se versiona (`git check-ignore -v .env`). El archivo de ejemplo ya
trae valores de plantilla que sirven para probar; no contiene credenciales
reales. Si más adelante configuras SMTP o Calendarific, cambia solo los
valores correspondientes dentro de `.env`.

### 2. Levanta los servicios

```powershell
docker compose up -d --build
```

La primera vez compila la imagen. La API queda publicada en
**`http://localhost:5132`**. No ejecutes al mismo tiempo la API local con
`dotnet run`: ambas usan el puerto `5132`.

En bash el comando es el mismo:

```bash
docker compose up -d --build
```

### 3. Comprueba que está listo

```powershell
docker compose ps
docker compose logs --no-color app | Select-String -SimpleMatch "Migraciones de Core y Negocio aplicadas"
```

En bash:

```bash
docker compose ps
docker compose logs --no-color app | grep "Migraciones de Core y Negocio aplicadas"
```

Debes ver los tres servicios (`db`, `app` y `correos`) y una línea como:

```text
Migraciones de Core y Negocio aplicadas correctamente en el intento 1.
```

El servicio `db` aparece como `healthy`; `app` y `correos` como `Up`. Si
`app` todavía no ha aplicado las migraciones, espera unos segundos y repite
el segundo comando. La interfaz web se abre en http://localhost:5132 (ver
[Interfaz web (frontend)](#interfaz-web-frontend)); la API también se puede
probar con las rutas HTTP de este documento.

### 4. Detén el entorno

Para detener los contenedores conservando la base de datos y los documentos:

```powershell
docker compose down
```

Para detener y **borrar** la base de datos y los documentos (volúmenes
incluidos):

```powershell
docker compose down -v
```

En bash:

```bash
docker compose down       # conserva la base de datos y los documentos
docker compose down -v    # borra también los volúmenes
```

### Qué hay dentro del contenedor

| Servicio | Imagen / comando | Para qué | Puerto publicado |
|---|---|---|---|
| `db` | `mcr.microsoft.com/mssql/server:2022-latest` | SQL Server con los esquemas `core` y `negocio` | Ninguno: no es accesible desde el host |
| `app` | `Dockerfile` → `dotnet Tams.Api.dll` | API web | `5132:8080` |
| `correos` | La misma imagen; ejecuta `dotnet Tams.Api.dll procesar-correos` en un bucle cada 15 s | Procesa la cola `core.CorreosEnCola` | Ninguno |

Solo `app` publica un puerto. `db` queda en la red interna de Compose y se
administra con `docker compose exec db ...`; no se expone `1433` al host.

Hay dos volúmenes nombrados:

- `tams_sql_datos`: datos de SQL Server (`/var/opt/mssql`).
- `tams_documentos`: archivos subidos (`/app/almacen`).

`docker compose down` conserva ambos volúmenes; `docker compose down -v` los
elimina. Al arrancar `app`, las migraciones de los dos `DbContext` se aplican
automáticamente, con reintentos para esperar a que SQL Server esté listo
(RD-09). El servicio `correos` **no** es un `BackgroundService` con
reintentos propios: repite el comando de una sola pasada `procesar-correos`
cada 15 segundos.

### Correos sin SMTP: leer el enlace y el código en el log

Con el `.env.example`, `TAMS_SMTP_HOST` está vacío. En ese modo los correos
no salen a Internet: el enviador escribe el destinatario, el asunto y el
cuerpo completo (incluido el enlace) en el log del servicio `correos`, y
marca el correo como enviado. Esto permite probar registro, activación y
recuperación sin cuenta de correo.

Después de registrar un usuario, espera a que el servicio `correos` haga su
siguiente pasada (hasta 15 segundos) y lee el log:

```powershell
Start-Sleep -Seconds 20
docker compose logs --no-color correos | Select-String -SimpleMatch "index.html?activacion="
docker compose logs --no-color correos | Select-String -SimpleMatch "Asunto: Recupera tu contrase"
```

El segundo patrón evita la letra `ñ` para que funcione con cualquier
codificación de consola de PowerShell. Para extraer el enlace de activación
y el código de recuperación:

```powershell
$linea = docker compose logs --no-color correos | Select-String -SimpleMatch "index.html?activacion=" | Select-Object -Last 1
[regex]::Match($linea.Line, "activacion=([^\s]+)").Groups[1].Value

$linea = docker compose logs --no-color correos | Select-String -SimpleMatch "Asunto: Recupera tu contrase" | Select-Object -Last 1
[regex]::Match($linea.Line, "es: ([A-Za-z0-9_-]+)\.").Groups[1].Value
```

Para activar el envío real, llena `TAMS_SMTP_HOST`, `TAMS_SMTP_PORT`,
`TAMS_SMTP_USUARIO`, `TAMS_SMTP_CONTRASENA` y `TAMS_SMTP_REMITENTE` en
`.env`, y recrea los servicios:

```powershell
docker compose up -d
```

Las credenciales SMTP solo las usa el proceso `procesar-correos`; la API web
no las necesita. Si el SMTP no responde, el comando sale con código `1` y el
correo queda en `Pendiente` para la siguiente pasada, con el intento contado.
El máximo es **3 intentos** (`ReglasColaCorreos.MaximoIntentos`): al tercer
fallo queda `Fallido` y deja de reintentarse. Un fallo no detiene la pasada:
los demás correos pendientes se siguen procesando.

### Variables de entorno: prioridad y limpieza

Docker Compose lee `.env`, pero **una variable definida en la terminal tiene
prioridad sobre `.env`**. Si en tu terminal quedaron definidas variables como
`TAMS_SMTP_HOST`, `TAMS_JWT_SECRETO` o `TAMS_API_FERIADOS_CLAVE`, Compose usará
esas y no las del archivo. Para quitarlas solo de esa terminal de PowerShell:

```powershell
Remove-Item Env:TAMS_SMTP_HOST, Env:TAMS_SMTP_PORT, Env:TAMS_SMTP_USUARIO, Env:TAMS_SMTP_CONTRASENA, Env:TAMS_SMTP_REMITENTE, Env:TAMS_JWT_SECRETO, Env:TAMS_API_FERIADOS_CLAVE -ErrorAction SilentlyContinue
```

Ejecuta esa limpieza en la misma terminal antes de `docker compose up` si
quieres que se usen exactamente los valores de `.env`. Si cambias `.env`,
vuelve a ejecutar `docker compose up -d` para recrear los contenedores con
los nuevos valores.

### Crear el primer Administrador dentro del contenedor

El registro siempre crea cuentas con rol `Estandar`; nadie puede
autopromoverse. Para tener el primer Administrador en una base limpia:

1. Registra una cuenta. En modo sin SMTP puedes usar un correo de ejemplo:

   ```powershell
   $body = @{ nombre = "Admin"; correo = "admin@ejemplo.com"; contrasena = "Admin123!" } | ConvertTo-Json
   Invoke-RestMethod -Method Post -Uri "http://localhost:5132/api/cuentas/registro" -ContentType "application/json" -Body $body
   ```

   La respuesta es `{"mensaje":"Cuenta creada. Revisa tu correo para activarla."}`.
   Si configuraste SMTP real, usa un correo que puedas recibir.

2. Espera la pasada de `correos`, extrae el código del enlace que abre la pantalla de iniciar sesión y activa la cuenta:

   ```powershell
   Start-Sleep -Seconds 20
   $linea = docker compose logs --no-color correos | Select-String -SimpleMatch "index.html?activacion=" | Select-Object -Last 1
   $codigo = [regex]::Match($linea.Line, "activacion=([^\s]+)").Groups[1].Value
   Invoke-RestMethod -Method Get -Uri "http://localhost:5132/api/cuentas/activar?codigo=$codigo"
   ```

3. Confirma que puedes iniciar sesión:

   ```powershell
   $login = Invoke-RestMethod -Method Post -Uri "http://localhost:5132/api/cuentas/login" -ContentType "application/json" -Body (@{ correo = "admin@ejemplo.com"; contrasena = "Admin123!" } | ConvertTo-Json)
   ```

4. Asígnale el rol con SQL. Sustituye `<la MSSQL_SA_PASSWORD de tu .env>`
   por el valor que pusiste en `.env` (no lo escribas en ningún archivo
   versionado):

   ```powershell
   docker compose exec db /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P "<la MSSQL_SA_PASSWORD de tu .env>" -C -I -d Tams -Q "UPDATE core.Usuarios SET Rol = 'Administrador' WHERE Correo = 'admin@ejemplo.com';"
   ```

   `-I` activa `QUOTED_IDENTIFIER` en `sqlcmd`. Sin esa opción, SQL Server
   puede responder `Msg 1934 ... QUOTED_IDENTIFIER` al actualizar tablas con
   índices filtrados. El rol vive en la base; el token anterior conserva el
   rol viejo, así que **inicia sesión otra vez** después del `UPDATE` para
   obtener un token de Administrador.

5. Vuelve a iniciar sesión y conserva el token en `$admin`:

   ```powershell
   $login = Invoke-RestMethod -Method Post -Uri "http://localhost:5132/api/cuentas/login" -ContentType "application/json" -Body (@{ correo = "admin@ejemplo.com"; contrasena = "Admin123!" } | ConvertTo-Json)
   $admin = @{ Authorization = "Bearer $($login.token)" }
   ```

## API externa: feriados (Calendarific)

El cálculo de días lectivos consulta los feriados nacionales de República
Dominicana en **Calendarific**, con `country=DO` y `type=national`. La
atribución exigida por el plan gratuito es:

> Datos de feriados proporcionados por Calendarific (calendarific.com)

### Endpoints

| Método y ruta | Rol | Qué hace |
|---|---|---|
| `GET /api/anios-escolares` | Administrador | Lista los años escolares con `id`, `nombre`, `fechaInicio`, `fechaFin` y `esActivo`. |
| `GET /api/anios-escolares/{id}/dias-lectivos` | Administrador | Calcula los días lectivos del año indicado. |
| `POST /api/anios-escolares` | Administrador | Crea un año escolar inactivo (ver [Años escolares (Administrador)](#años-escolares-administrador)). |
| `POST /api/anios-escolares/{id}/activar` | Administrador | Activa el año indicado y desactiva el que estuviera activo. |

El cálculo cuenta los días de lunes a viernes entre `fechaInicio` y
`fechaFin`, ambos inclusive, y resta los feriados nacionales distintos que
caen de lunes a viernes dentro del rango. Se hace **una llamada a
Calendarific por cada año calendario** que toca el rango; si el año escolar
cruza de 2026 a 2027, se consultan los dos años.

Ambos endpoints exigen el rol **Administrador** porque `[RequiereRol]` acepta
un solo rol (`AllowMultiple = false`); no existe una combinación
Administrador + Estándar. Un usuario Estándar recibe **403**.

Limitación conocida de la fuente: Calendarific puede devolver el mismo
feriado dos veces cuando se traslada de fecha. Por ejemplo, en 2027
`Duarte's Day` aparece el 25 de enero como «Day off for Duarte's Day» y el
26 de enero como «Duarte's Day»; ambos días se descuentan si caen entre
semana. El cálculo no intenta deduplicar por nombre, solo por fecha.

### Configurar la clave

`TAMS_API_FERIADOS_CLAVE` es la clave de Calendarific. Se obtiene gratis en
[calendarific.com/register](https://calendarific.com/register). Guárdala en
`.env` (archivo ignorado por Git) o en una variable de entorno de la
terminal:

```text
TAMS_API_FERIADOS_CLAVE=<tu-clave-gratuita>
```

`docker-compose.yml` pasa esa variable al servicio `app`; el contenedor la
recibe desde `.env` o desde la terminal. Después de cambiarla, recrea el
servicio `app`:

```powershell
docker compose up -d
```

La API puede arrancar sin la clave: el proveedor la lee en cada llamada, no
al iniciar. Sin clave, `GET /api/anios-escolares/{id}/dias-lectivos`
responde **503**; el resto del sistema sigue funcionando.

### Crear un año escolar de prueba

El alta normal es `POST /api/anios-escolares` (ver
[Años escolares (Administrador)](#años-escolares-administrador)). Si necesitas
crearlo por SQL dentro del contenedor, usa este comando y obtén su id:

```powershell
docker compose exec db /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P "<la MSSQL_SA_PASSWORD de tu .env>" -C -I -d Tams -Q "IF NOT EXISTS (SELECT 1 FROM negocio.AniosEscolares WHERE Nombre = '2026-2027') INSERT INTO negocio.AniosEscolares (Nombre, FechaInicio, FechaFin, EsActivo, FechaCreacion) VALUES ('2026-2027', '2026-08-17', '2027-06-18', 1, SYSUTCDATETIME()); SELECT Id, Nombre, FechaInicio, FechaFin, EsActivo FROM negocio.AniosEscolares WHERE Nombre = '2026-2027';"
```

`FechaCreacion` es obligatoria: la entidad implementa `ICreacionAuditable` y
la columna no tiene valor por defecto. Si ya cargaste `docs/datos-demo.sql`,
el año `2026-2027` ya existe con las fechas reales del script (del
`2026-08-01` al `2027-06-30`) y el `IF NOT EXISTS` no inserta otro; usa el id
que devuelve el `SELECT`. Con ese rango, el cálculo de días lectivos da cifras
distintas del ejemplo de 220/209, que corresponde al rango `2026-08-17` a
`2027-06-18`. Si intentas insertar un segundo año con `EsActivo = 1`, el
índice único filtrado lo rechaza.

### Respuesta 200 de ejemplo

Con un año escolar `2026-2027` del `2026-08-17` al `2027-06-18`, una clave
válida y el token de Administrador:

```powershell
$admin = @{ Authorization = "Bearer $($login.token)" }
Invoke-RestMethod -Method Get -Uri "http://localhost:5132/api/anios-escolares/2/dias-lectivos" -Headers $admin
```

Ejemplo real de respuesta 200, copiado tal cual (el `anioEscolarId` puede
ser distinto en tu base; aquí era `2` porque ya existía otro año escolar):

```json
{"anioEscolarId":2,"nombre":"2026-2027","fechaInicio":"2026-08-17","fechaFin":"2027-06-18","diasHabiles":220,"feriadosDescontados":[{"fecha":"2026-09-24","nombre":"Feast of Our Lady of Mercy"},{"fecha":"2026-11-09","nombre":"Day off for Constitution Day"},{"fecha":"2026-12-25","nombre":"Christmas Day"},{"fecha":"2027-01-01","nombre":"New Year's Day"},{"fecha":"2027-01-04","nombre":"Epiphany Holiday"},{"fecha":"2027-01-21","nombre":"Our Lady of Altagracia"},{"fecha":"2027-01-25","nombre":"Day off for Duarte's Day"},{"fecha":"2027-01-26","nombre":"Duarte's Day"},{"fecha":"2027-03-26","nombre":"Good Friday"},{"fecha":"2027-04-30","nombre":"Day off for Labor Day"},{"fecha":"2027-05-27","nombre":"Corpus Christi"}],"diasLectivos":209,"fuente":"Calendarific (calendarific.com)"}
```

### Errores controlados

Sin clave configurada, el endpoint responde **503** con este `ProblemDetails`:

```json
{"type":"https://tools.ietf.org/html/rfc9110#section-15.6.4","title":"Servicio de feriados no configurado","status":503,"detail":"El servicio de feriados no está configurado. Falta la clave de Calendarific.","traceId":"00-748227db39c9f87a8a84f2b19b49e34d-42dd9ac640d12096-00"}
```

Con una clave inválida o con Calendarific caído, responde **502**:

```json
{"type":"https://tools.ietf.org/html/rfc9110#section-15.6.3","title":"Servicio de feriados no disponible","status":502,"detail":"El servicio de feriados no está disponible en este momento. Inténtalo más tarde.","traceId":"00-c17bf87868845cb94ce8f266c7677504-bbe5762d49b03e38-00"}
```

Para provocar el 502 sin usar una clave real, define una clave deliberadamente
inválida solo para esa terminal, recrea `app`, haz la llamada y luego limpia
la variable:

```powershell
$env:TAMS_API_FERIADOS_CLAVE = "clave-invalida"
docker compose up -d app
# espera a que app termine de arrancar
$loginAdmin = Invoke-RestMethod -Method Post -Uri "http://localhost:5132/api/cuentas/login" -ContentType "application/json" -Body (@{ correo = "admin@ejemplo.com"; contrasena = "Admin123!" } | ConvertTo-Json)
curl.exe -s -w "`nHTTP %{http_code}`n" "http://localhost:5132/api/anios-escolares/1/dias-lectivos" -H "Authorization: Bearer $($loginAdmin.token)"
Remove-Item Env:TAMS_API_FERIADOS_CLAVE
docker compose up -d app
```

Un año inexistente responde **404**:

```json
{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.5","title":"Año escolar no encontrado","status":404,"detail":"El año escolar no existe.","traceId":"00-d5e852a7a9e95da8780debfade265815-547a0e800229fac8-00"}
```

Sin token la respuesta es **401**; con un token de Estándar es **403**. La
ausencia de clave no impide registrarse, iniciar sesión, gestionar permisos
ni operar las calificaciones: el único afectado es el cálculo de días
lectivos.

## Datos de demostración

El script `docs/datos-demo.sql` prepara un escenario mínimo para probar las
operaciones de calificaciones. No crea usuarios ni contraseñas.

### Antes de ejecutar

1. Las migraciones de los dos esquemas deben estar aplicadas. En el
   contenedor se aplican solas al arrancar; en local usa
   `dotnet ef database update` (ver [Ejecución local](#ejecución-local-con-net-alternativa)).
2. Debe existir un docente **registrado y activado** en `core.Usuarios`, con
   rol `Estandar`. El script no lo crea.
3. El script tiene en la línea 16 el marcador
   `DECLARE @CorreoDocente nvarchar(320) = N'CAMBIAR_POR_CORREO';`. Debes
   sustituirlo por el correo real del docente.

### Cargar el script dentro del contenedor

Registra y activa al docente con los mismos comandos del frente 1 (nombre
`Docente`, correo `docente@ejemplo.com`, contraseña `Docente123!`). Define
`$base` y conserva `$codigo` en esta misma terminal:

```powershell
$base = "http://localhost:5132"
$body = @{ nombre = "Docente"; correo = "docente@ejemplo.com"; contrasena = "Docente123!" } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/registro" -ContentType "application/json" -Body $body

Start-Sleep -Seconds 20
$linea = docker compose logs --no-color correos | Select-String -SimpleMatch "index.html?activacion=" | Select-Object -Last 1
$codigo = [regex]::Match($linea.Line, "activacion=([^\s]+)").Groups[1].Value
Invoke-RestMethod -Method Get -Uri "$base/api/cuentas/activar?codigo=$codigo"
```

Después crea una copia temporal con el correo sustituido (sin modificar el
archivo versionado), cópiala al contenedor y ejecútala:

```powershell
$demo = Join-Path $env:TEMP "datos-demo.sql"
$texto = [IO.File]::ReadAllText((Resolve-Path docs/datos-demo.sql), [Text.Encoding]::UTF8).Replace("CAMBIAR_POR_CORREO", "docente@ejemplo.com")
[IO.File]::WriteAllText($demo, $texto, (New-Object System.Text.UTF8Encoding($false)))

docker compose cp $demo db:/tmp/datos-demo.sql
docker compose exec db /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P "<la MSSQL_SA_PASSWORD de tu .env>" -C -I -d Tams -i /tmp/datos-demo.sql
```

Si usas SSMS o Visual Studio, abre `docs/datos-demo.sql`, selecciona la base
que contiene los esquemas `core` y `negocio`, cambia la línea 16 y ejecuta
el archivo completo. Si el correo no existe, el script se detiene con el
error **50001** y no inserta nada. Si la asignación de Matemática y el curso
ya pertenece a otro docente, se detiene con el error **50002**. El script es
**idempotente**: puede ejecutarse varias veces sin duplicar los datos.

### Qué crea en una base limpia

| Dato | Filas | Id en una base limpia |
|---|---:|---|
| Centro `Centro Demo TAMS` | 1 | 1 |
| Año escolar activo `2026-2027` | 1 | 1 |
| Curso `1er Grado`, sección `A` | 1 | 1 |
| Materias: `Matemática` (no técnica) y `Programación` (técnica, 3 RA) | 2 | 1 y 2 |
| Resultados de aprendizaje de `Programación`: `RA 1` (34), `RA 2` (33) y `RA 3` (33) puntos, con mínimo 70 en los tres | 3 | 1, 2 y 3 |
| Estudiantes: `Ana Pérez` (cédula ficticia `00000000001`) y `Luis Gómez` (cédula ficticia `00000000002`), en ese curso | 2 | 1 y 2 |
| Asignación del docente a `Matemática` en el curso, 4 horas semanales | 1 | 1 |

El script no crea calificaciones: esas se registran con la API. Si la base
no está limpia, reutiliza los registros existentes y los ids pueden ser
distintos de 1 y 2. Para consultar los ids reales:

```powershell
docker compose exec db /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P "<la MSSQL_SA_PASSWORD de tu .env>" -C -I -d Tams -Q "SELECT Id, Nombre FROM negocio.AniosEscolares; SELECT Id, Nombre, Apellido FROM negocio.Estudiantes; SELECT Id, Nombre FROM negocio.Materias;"
```

## Interfaz web (frontend)

La API sirve también una interfaz web hecha con HTML, CSS y JavaScript sin
framework (`src/Tams.Api/wwwroot`). Se abre en la misma dirección que la API:

**http://localhost:5132**

Como la interfaz y la API comparten origen, no hace falta configurar CORS ni
otro servidor. Para usarla no se escribe ningún comando más: basta con el
[Inicio rápido con Docker](#inicio-rápido-con-docker).

### Cómo está hecha

- **Una pantalla por archivo HTML.** Las públicas están en la raíz de `wwwroot`
  y las privadas en `docente/` y `admin/`. Cada pantalla carga su módulo de
  `wwwroot/js` (por ejemplo `docente-calificar.js` o `admin-usuarios.js`).
- **Piezas comunes:**
  - `js/api.js`: hace todas las llamadas y, ante un error, muestra solo el
    `{mensaje}` de la API (RD-08);
  - `js/sesion.js`: guarda el token JWT en `sessionStorage`;
  - `js/marco.js`: muestra el usuario, la campana de notificaciones y el
    cierre de sesión, y redirige según el rol;
  - `js/ui.js`: avisos y moldes.
- **Ninguna regla de negocio en el navegador (RD-02).** La API valida y
  calcula: el acumulado, el orden de los periodos, el mínimo por RA, las
  transiciones de las calificaciones, los permisos y las fechas válidas. La
  pantalla solo muestra lo que responde la API y su mensaje de error.
- **Sin `innerHTML` con datos de la API:** todo el texto se escribe con
  `textContent`.
- **Fechas (RD-11):** la API trabaja en UTC y la pantalla convierte a la hora
  local del navegador. Las fechas sin hora (`aaaa-mm-dd`) se muestran tal
  cual, sin convertir.
- **Ventanas:** son ventanas CSS con `:target`. Abrir o cerrar una ventana
  con su enlace añade un paso al botón «Atrás» del navegador.

### Primer recorrido en una base limpia

1. Levanta el entorno con el [Inicio rápido con Docker](#inicio-rápido-con-docker).
2. Crea el primer Administrador
   ([Crear el primer Administrador dentro del contenedor](#crear-el-primer-administrador-dentro-del-contenedor)).
   Ese paso necesita SQL porque nadie puede darse a sí mismo el rol de
   Administrador.
3. Registra y activa al docente y carga los
   [Datos de demostración](#datos-de-demostración).
4. Abre **http://localhost:5132**, inicia sesión como
   `admin@ejemplo.com` / `Admin123!` y recorre el menú del Administrador.
5. Cierra sesión (menú de la esquina superior derecha) y entra como
   `docente@ejemplo.com` / `Docente123!`.

También puedes registrar cuentas desde la pantalla **Registrarse**. Sin SMTP,
el enlace de activación aparece en el log del servicio `correos`
([Correos sin SMTP](#correos-sin-smtp-leer-el-enlace-y-el-código-en-el-log)).
Ese enlace abre la pantalla de iniciar sesión y activa la cuenta.

### Pantallas

| Rol | Pantalla | Qué hace |
|---|---|---|
| Público | Iniciar sesión / Registrarse | Inicio de sesión, registro, reenvío de la activación y activación por enlace. |
| Público | Recuperar contraseña | Tres pasos: correo, código recibido y contraseña nueva. |
| Los dos | Inicio | Saludo y próximos eventos (eventos propios y feriados, si Calendarific está configurado). |
| Los dos | Mi cuenta, Documentos, Notificaciones | Cambiar la contraseña; subir, descargar y eliminar documentos; leer notificaciones y elegir si llegan también por correo. |
| Docente | Materias, Cursos | Asignaciones del docente por materia y por curso, con acceso a pasar lista y calificar. |
| Docente | Asistencia | Lista de una fecha (hoy por defecto). Si la lista ya está guardada, se abre bloqueada con el botón **Editar** y el aviso «Editada el …» en hora local. |
| Docente | Calificar | Una ventana por estudiante: periodo o RA, nota (**los RA se califican sobre 100**), acumulado calculado por la API al guardar, y acciones según el estado (ver abajo). |
| Docente | Calificaciones | Tabla de solo lectura por curso, sección y materia, con la nota efectiva y el acumulado. |
| Docente | Solicitudes | Solicitar los permisos `corregir-calificacion` y `acceso-reportes` y ver su estado. |
| Administrador | Usuarios | Cambiar el rol, desactivar o reactivar, enviar un código de recuperación y reenviar la activación (a los inactivos). |
| Administrador | Solicitudes | Aprobar o rechazar (con motivo obligatorio) las solicitudes pendientes; filtro por fecha. |
| Administrador | Materias | Crear materias básicas o técnicas con sus RA, sus puntos y su mínimo opcional (0 a 100). |
| Administrador | Cursos, Estudiantes del curso | Crear cursos del año activo e inscribir estudiantes (cédula de 11 dígitos, con o sin guiones). La lista no muestra cédulas. |
| Administrador | Asignaciones | Asignar un docente (o un Administrador que también da clases) a una materia y un curso. |
| Administrador | Calendario | Mes de lunes a viernes con feriados y eventos; crear y borrar eventos; crear y activar años escolares. |
| Administrador | Cola de correos, Reportes, Auditoría | Consultas de solo lectura con filtros. |

**Acciones de la ventana Calificar según el estado de la nota:**

| Estado | Botones |
|---|---|
| Sin nota o `Borrador` | **Borrador** (registra o cambia la nota) y **Enviar** |
| `Enviada` | **Publicar** |
| `Publicada` | **Recuperación**, **Cerrar nota** y **Corregir** (este último exige el permiso `corregir-calificacion` aprobado). La API decide cuál procede y muestra su mensaje si no. |
| `EnRecuperacion` | Campo **Recuperación** y **Cerrar nota** |
| `Cerrada` | Solo lectura |

Además, **Enviar todas** y **Publicar todas** procesan en serie las notas del
curso que estén en `Borrador` o en `Enviada`, respectivamente.

**Administrador que también da clases (B10):** si el Administrador tiene
asignaciones, su menú muestra el selector **Docente | Administrador** para
pasar a las pantallas del docente. Ahí solo ve sus propias asignaciones.

### Si algo no se ve actualizado

El navegador puede guardar en caché los archivos JavaScript. Después de
reconstruir el contenedor, recarga con **Ctrl+F5**. Si una pantalla sigue
mostrando datos de ejemplo o selects vacíos, abre las herramientas (F12) →
**Network** → marca **Disable cache** y recarga con las herramientas abiertas.

## Verificación de los seis frentes con el contenedor

Todos los comandos de esta sección funcionan contra el contenedor en
`http://localhost:5132`. No necesitas ejecutar `dotnet` ni tener SMTP. Usa
PowerShell 5.1 o superior; los comandos de error usan `curl.exe`, incluido en
Windows 10/11.

### Preparar variables de sesión

```powershell
$base = "http://localhost:5132"
```

Las secciones siguientes reutilizan `$admin` y `$docente` como cabeceras
`Authorization`. Vuelve a iniciar sesión si el token fue invalidado por un
`logout`, un cambio de contraseña o una promoción de rol.

### 1. Registro y activación por correo

Si ya registraste y activaste al docente en Datos de demostración, no repitas
el registro ni la activación: comprueba solo los dos rechazos. Usa el `$codigo`
que quedó del bloque anterior, en la misma terminal:

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/cuentas/activar?codigo=$codigo"
$f = Join-Path $env:TEMP "registro.json"; [IO.File]::WriteAllText($f, '{"nombre":"Docente","correo":"docente@ejemplo.com","contrasena":"Docente123!"}')
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/cuentas/registro" -H "Content-Type: application/json" --data-binary "@$f"
```

Resultado verificado: **HTTP 400**
`{"mensaje":"El enlace de activación ya fue utilizado."}` y **HTTP 409**
`{"mensaje":"Ya existe una cuenta registrada con ese correo."}`.

Registra al docente (si ya lo hiciste, el segundo registro da **409**):

```powershell
$body = @{ nombre = "Docente"; correo = "docente@ejemplo.com"; contrasena = "Docente123!" } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/registro" -ContentType "application/json" -Body $body
```

Espera la pasada de `correos` y activa:

```powershell
Start-Sleep -Seconds 20
$linea = docker compose logs --no-color correos | Select-String -SimpleMatch "index.html?activacion=" | Select-Object -Last 1
$codigo = [regex]::Match($linea.Line, "activacion=([^\s]+)").Groups[1].Value
Invoke-RestMethod -Method Get -Uri "$base/api/cuentas/activar?codigo=$codigo"
```

Abrir el mismo enlace otra vez responde **400** con
`{"mensaje":"El enlace de activación ya fue utilizado."}`. Antes de activar,
un login responde **403** con el mensaje de cuenta inactiva. Repetir el
registro con el mismo correo responde **409** con
`{"mensaje":"Ya existe una cuenta registrada con ese correo."}`.

### 2. Sesión

```powershell
$login = Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/login" -ContentType "application/json" -Body (@{ correo = "docente@ejemplo.com"; contrasena = "Docente123!" } | ConvertTo-Json)
$docente = @{ Authorization = "Bearer $($login.token)" }
Invoke-RestMethod -Method Get -Uri "$base/api/cuentas/yo" -Headers $docente
```

La respuesta de `/yo` es
`{"id":2,"correo":"docente@ejemplo.com","nombre":"Docente","rol":"Estandar"}`.
Una contraseña incorrecta y un correo inexistente producen exactamente la
misma respuesta **401**:

```json
{"mensaje":"Correo o contraseña incorrectos."}
```

`POST /api/cuentas/logout` responde **204** y el token deja de servir:
`GET /api/cuentas/yo` con ese mismo token responde **401**.

### 3. Rechazo por rol

Con el token de Estándar, las rutas de administración responden **403**,
aunque se llamen directamente:

```powershell
try { Invoke-RestMethod -Method Get -Uri "$base/api/cuentas" -Headers $docente } catch { [int]$_.Exception.Response.StatusCode }
try { Invoke-RestMethod -Method Get -Uri "$base/api/anios-escolares" -Headers $docente } catch { [int]$_.Exception.Response.StatusCode }
```

Con el token de Administrador, `GET /api/cuentas` responde **200** y devuelve
la lista sin hashes ni tokens. Un Administrador que intenta cambiarse su
propio rol en `PUT /api/cuentas/{id}/rol` recibe **409** con
`"No puedes cambiar tu propio rol."`.

### 4. Recuperación de contraseña

Solicita el código (la respuesta es idéntica exista o no el correo):

```powershell
Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/recuperacion/iniciar" -ContentType "application/json" -Body (@{ correo = "docente@ejemplo.com" } | ConvertTo-Json)
```

Espera y extrae el código del log:

```powershell
Start-Sleep -Seconds 20
$linea = docker compose logs --no-color correos | Select-String -SimpleMatch "Asunto: Recupera tu contrase" | Select-Object -Last 1
$codigo = [regex]::Match($linea.Line, "es: ([A-Za-z0-9_-]+)\.").Groups[1].Value
Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/recuperacion/confirmar" -ContentType "application/json" -Body (@{ codigo = $codigo; contrasena = "Docente456!" } | ConvertTo-Json)
```

Reusar el mismo código responde **400** con
`{"mensaje":"El código de recuperación ya fue utilizado."}`. El login con la
contraseña anterior responde **401** y con `Docente456!` funciona. Desde este
punto usa la contraseña nueva en los ejemplos.

Un Administrador también puede forzar el restablecimiento con
`POST /api/cuentas/{id}/restablecer`; la contraseña anterior deja de servir
de inmediato y el usuario debe definir una nueva.

### 5. Permisos: crear, aprobar y rechazar con dos usuarios

El docente crea dos solicitudes:

```powershell
$login = Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/login" -ContentType "application/json" -Body (@{ correo = "docente@ejemplo.com"; contrasena = "Docente456!" } | ConvertTo-Json)
$docente = @{ Authorization = "Bearer $($login.token)" }

$solicitudCorregir = Invoke-RestMethod -Method Post -Uri "$base/api/permisos" -Headers $docente -ContentType "application/json" -Body (@{ tipoPermiso = "corregir-calificacion" } | ConvertTo-Json)
$solicitudReportes = Invoke-RestMethod -Method Post -Uri "$base/api/permisos" -Headers $docente -ContentType "application/json" -Body (@{ tipoPermiso = "acceso-reportes" } | ConvertTo-Json)
```

Ambas nacen en `Pendiente` con **201**. El Administrador consulta las
pendientes:

```powershell
$loginAdmin = Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/login" -ContentType "application/json" -Body (@{ correo = "admin@ejemplo.com"; contrasena = "Admin123!" } | ConvertTo-Json)
$admin = @{ Authorization = "Bearer $($loginAdmin.token)" }
Invoke-RestMethod -Method Get -Uri "$base/api/permisos/pendientes" -Headers $admin
```

Rechaza `$solicitudReportes` sin motivo (debe dar **400**) y luego con motivo
(**200**):

```powershell
$archivoRechazo = Join-Path $env:TEMP "rechazo.json"
[IO.File]::WriteAllText($archivoRechazo, '{"motivo":""}')
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/permisos/$($solicitudReportes.id)/rechazar" -H "Authorization: Bearer $($loginAdmin.token)" -H "Content-Type: application/json" --data-binary "@$archivoRechazo"

Invoke-RestMethod -Method Post -Uri "$base/api/permisos/$($solicitudReportes.id)/rechazar" -Headers $admin -ContentType "application/json" -Body (@{ motivo = "No corresponde al cargo." } | ConvertTo-Json)
```

Antes de aprobar, el docente no tiene el permiso de corrección: la consulta
responde **403**. Aprobada la otra solicitud, responde **200**:

```powershell
try { Invoke-RestMethod -Method Get -Uri "$base/api/permisos/acceso/corregir-calificacion" -Headers $docente } catch { [int]$_.Exception.Response.StatusCode }

Invoke-RestMethod -Method Post -Uri "$base/api/permisos/$($solicitudCorregir.id)/aprobar" -Headers $admin

Invoke-RestMethod -Method Get -Uri "$base/api/permisos/acceso/corregir-calificacion" -Headers $docente
```

La aprobación devuelve **200** con `estado = "Aplicada"` y
`resueltaPorId` del Administrador; el acceso después responde
`{"mensaje":"Acceso concedido."}`. El permiso es global y no se consume con
la primera corrección.

### 6. Negocio: operación válida y transición prohibida

Primero carga `docs/datos-demo.sql` como se explica en [Datos de
demostración](#datos-de-demostración) y usa los ids reales de tu base. En una
base limpia, el docente es titular de Matemática en el curso con los dos
estudiantes.

Registra una calificación, envíala y publícala:

```powershell
$nueva = @{
    estudianteId    = 1
    materiaId       = 1
    anioEscolarId   = 1
    tipoEvaluacion  = "Periodo"
    periodo         = 1
    numeroRa        = $null
    puntajeObtenido = 85
} | ConvertTo-Json

$creada = Invoke-RestMethod -Method Post -Uri "$base/api/calificaciones" -Headers $docente -ContentType "application/json" -Body $nueva
$id = $creada.id
Invoke-RestMethod -Method Post -Uri "$base/api/calificaciones/$id/enviar" -Headers $docente
Invoke-RestMethod -Method Post -Uri "$base/api/calificaciones/$id/publicar" -Headers $docente
Invoke-RestMethod -Method Get -Uri "$base/api/calificaciones/mias" -Headers $docente
```

La creación responde **201** con `estado = "Borrador"`; enviar y publicar
responden **200** con `Enviada` y `Publicada`. La transición
**`Publicada → Borrador` está prohibida**: no existe un endpoint para
«despublicar». La regla se aplica en el dominio y se verifica con la prueba
`Tests.Negocio.TransicionesProhibidasTests.Transicion_Publicada_a_Borrador_lanzaExcepcion`.
En el contenedor, la operación más cercana que sí se puede provocar por HTTP
es intentar reenviar una calificación ya publicada:

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/calificaciones/$id/enviar" -H "Authorization: Bearer $($login.token)"
```

Responde **409** con
`{"mensaje":"No se permite pasar de Publicada a Enviada. Motivo: la transición no está habilitada en la máquina de estados."}`.
El endpoint de corrección de puntaje se prueba en [Corregir
puntaje](#6-corregir-puntaje): sin el permiso responde **403** y con el
permiso aprobado responde **200** manteniendo `Publicada`.

### 7. Persistencia de base de datos y documentos

Con el docente autenticado, sube un archivo pequeño:

```powershell
$archivo = Join-Path $env:TEMP "documento-persistencia.txt"
Set-Content -Encoding ASCII $archivo "Documento de prueba de persistencia."
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/documentos" -H "Authorization: Bearer $($login.token)" -F "archivo=@$archivo;type=text/plain"
```

La subida responde **201** con el `id` del documento. Lista y descarga:

```powershell
curl.exe -s "$base/api/documentos" -H "Authorization: Bearer $($login.token)"
curl.exe -s "$base/api/documentos/1/descargar" -H "Authorization: Bearer $($login.token)"
```

Ahora detén sin borrar volúmenes y vuelve a levantar:

```powershell
docker compose down
docker compose up -d
Start-Sleep -Seconds 15

$login = Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/login" -ContentType "application/json" -Body (@{ correo = "docente@ejemplo.com"; contrasena = "Docente456!" } | ConvertTo-Json)
$docente = @{ Authorization = "Bearer $($login.token)" }

curl.exe -s "$base/api/documentos" -H "Authorization: Bearer $($login.token)"
curl.exe -s "$base/api/documentos/1/descargar" -H "Authorization: Bearer $($login.token)"
```

Inicia sesión de nuevo y comprueba que el documento sigue listado y se puede
descargar con el mismo contenido. `docker compose down` conserva
`tams_sql_datos` y `tams_documentos`; solo `docker compose down -v` los
borra.

### 8. API externa sin clave

Con el `.env.example` (`TAMS_API_FERIADOS_CLAVE` vacía) y el token de
Administrador, el cálculo responde **503**:

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/anios-escolares/1/dias-lectivos" -H "Authorization: Bearer $($loginAdmin.token)"
```

El resto de la API sigue funcionando; por ejemplo, el registro y el login
anteriores no dependen de Calendarific. Para el **502** usa el procedimiento
con clave inválida de [Errores controlados](#errores-controlados). Para el
**404**, usa un id que no exista:

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/anios-escolares/99999/dias-lectivos" -H "Authorization: Bearer $($loginAdmin.token)"
```

### Dueño y Administrador

`GET /api/documentos` devuelve solo los documentos propios, salvo para un
Administrador, que los ve todos (RF-DOC-02). Descargar y eliminar exigen ser el
dueño o un Administrador (RF-DOC-03, RF-DOC-04); cualquier otro usuario recibe
**403** con el mismo mensaje controlado. Esta comprobación no usa ids fijos: el
id del documento sale de la respuesta de la subida.

Registra y activa a un lector Estándar nuevo, con los mismos comandos del
[frente 1](#1-registro-y-activación-por-correo). El correo
`lector@ejemplo.com` no se usa en ninguna otra sección:

```powershell
$registro = @{ nombre = "Lector"; correo = "lector@ejemplo.com"; contrasena = "Lector123!" } | ConvertTo-Json
$archivoRegistro = Join-Path $env:TEMP "registro-lector.json"
[IO.File]::WriteAllText($archivoRegistro, $registro)
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/cuentas/registro" -H "Content-Type: application/json" --data-binary "@$archivoRegistro"

Start-Sleep -Seconds 20
$linea = docker compose logs --no-color correos | Select-String -SimpleMatch "index.html?activacion=" | Select-Object -Last 1
$codigo = [regex]::Match($linea.Line, "activacion=([^\s]+)").Groups[1].Value
Invoke-RestMethod -Method Get -Uri "$base/api/cuentas/activar?codigo=$codigo"

$loginLector = Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/login" -ContentType "application/json" -Body (@{ correo = "lector@ejemplo.com"; contrasena = "Lector123!" } | ConvertTo-Json)
```

**Código esperado:** **201** al registrar, **200** al activar y **200** al
iniciar sesión.

El docente sube un documento nuevo y guarda el id que devuelve la respuesta:

```powershell
$archivoDocente = Join-Path $env:TEMP "documento-propietario.txt"
[IO.File]::WriteAllText($archivoDocente, "Documento del docente para la prueba de propiedad.")
$subida = curl.exe -s -X POST "$base/api/documentos" -H "Authorization: Bearer $($login.token)" -F "archivo=@$archivoDocente;type=text/plain"
$idDoc = ($subida | ConvertFrom-Json).id
$idDoc
```

**Código esperado:** **201** y el `id` del documento nuevo. Usa siempre
`$idDoc`; no hay ningún id fijo en esta subsección.

El lector lista los suyos en una variable, cuenta y comprueba que el documento
del docente no aparece:

```powershell
$documentosLector = Invoke-RestMethod "$base/api/documentos" -Headers @{ Authorization = "Bearer $($loginLector.token)" }
$documentosLector.Count
$documentosLector | Where-Object { $_.id -eq $idDoc }
```

En PowerShell 5.1, guarda la lista en una variable antes de contarla o
filtrarla; `@(...)` daría siempre 1.

**Código esperado:** **200** con `0` documentos (la cuenta es nueva) y ninguna
línea al filtrar por `$idDoc`.

El lector intenta descargarlo y eliminarlo: las dos operaciones se rechazan
antes de tocar el archivo.

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/documentos/$idDoc/descargar" -H "Authorization: Bearer $($loginLector.token)"
curl.exe -s -w "`nHTTP %{http_code}`n" -X DELETE "$base/api/documentos/$idDoc" -H "Authorization: Bearer $($loginLector.token)"
```

**Código esperado:** **403** en las dos, con
`{"mensaje":"No tienes permiso para acceder a este documento."}`.

El Administrador inicia sesión, lista todos los documentos y comprueba que el
del docente aparece; después lo descarga:

```powershell
$loginAdmin = Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/login" -ContentType "application/json" -Body (@{ correo = "admin@ejemplo.com"; contrasena = "Admin123!" } | ConvertTo-Json)
$admin = @{ Authorization = "Bearer $($loginAdmin.token)" }

$documentosAdmin = Invoke-RestMethod "$base/api/documentos" -Headers @{ Authorization = "Bearer $($loginAdmin.token)" }
($documentosAdmin | Where-Object { $_.id -eq $idDoc }).id

$descarga = Join-Path $env:TEMP "documento-descargado.txt"
curl.exe -s -o $descarga -w "`nHTTP %{http_code}`n" "$base/api/documentos/$idDoc/descargar" -H "Authorization: Bearer $($loginAdmin.token)"
Get-Content $descarga
```

**Código esperado:** **200** al listar, `$idDoc` al filtrar, **200** al
descargar y el contenido
`Documento del docente para la prueba de propiedad.`.

Al final, el Administrador elimina el documento:

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" -X DELETE "$base/api/documentos/$idDoc" -H "Authorization: Bearer $($loginAdmin.token)"
```

**Código esperado:** **204**, sin cuerpo. El borrado es lógico: el documento
deja de listarse y el archivo físico se conserva (RF-DOC-04).

## Ejecución local con .NET (alternativa)

El contenedor es la vía recomendada. Esta sección conserva la ejecución
directa con el SDK para desarrollo.

### Requisitos previos

- .NET SDK 10
- SQL Server (local o accesible)
- La herramienta de migraciones de EF Core: `dotnet tool install --global dotnet-ef`
- Opcional: un servidor SMTP. Sin SMTP, los correos se escriben en el log
  (ver [Servidor SMTP](#servidor-smtp)).

### Variables de entorno

Ninguna credencial está en el repositorio (RD-10). Defínelas con:

```powershell
[System.Environment]::SetEnvironmentVariable("NOMBRE","valor","User")
```

Cierra y abre VS Code por completo después de definir o cambiar cualquiera de
estas.

| Variable | Para qué sirve |
|---|---|
| `TAMS_NEGOCIO_CONNECTION_STRING` | Cadena de conexión del esquema `negocio` (módulo TAMS) |
| `TAMS_CORE_CONNECTION_STRING` | Cadena de conexión del esquema `core` (Control de acceso) |
| `TAMS_JWT_SECRETO` | Clave de firma de los tokens JWT de sesión (Base64, mínimo 32 bytes) |
| `TAMS_SMTP_HOST` | Host del servidor SMTP (vacío = modo sin SMTP) |
| `TAMS_SMTP_PORT` | Puerto del servidor SMTP |
| `TAMS_SMTP_USUARIO` | Usuario de autenticación SMTP |
| `TAMS_SMTP_CONTRASENA` | Contraseña o token de autenticación SMTP |
| `TAMS_SMTP_REMITENTE` | Dirección "De" con la que se envían los correos |
| `TAMS_API_FERIADOS_CLAVE` | Clave gratuita de Calendarific para los días lectivos; sin ella el endpoint responde 503 |
| `TAMS_DOCUMENTOS_RUTA` | Carpeta donde se guardan los documentos; por defecto `almacen` bajo el directorio de la aplicación |
| `MSSQL_SA_PASSWORD` | Solo para Docker: contraseña de `sa` que usa `docker-compose.yml` |

> **Nota:** Solo se documenta el nombre y propósito; nunca el valor.

### Servidor SMTP

- Cualquier SMTP que entregue a destinatarios arbitrarios sirve.
- Si dejas `TAMS_SMTP_HOST` vacío, los correos se escriben en el log y el
  sistema se puede probar igual.
- Se recomienda Gmail con contraseña de aplicación (requiere verificación en
  2 pasos; se genera en
  [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords)):
  - `TAMS_SMTP_HOST=smtp.gmail.com`
  - `TAMS_SMTP_PORT=587`
  - `TAMS_SMTP_USUARIO` y `TAMS_SMTP_REMITENTE` = la misma dirección de Gmail
  - `TAMS_SMTP_CONTRASENA` = la clave de 16 letras **SIN espacios**
- El dominio de demostración de Mailtrap solo entrega al dueño de la cuenta
  ("Demo domains can only be used to send emails to account owners"), así que
  solo sirve para registrar ese correo.
- Para definir la contraseña sin dejarla en el historial de PowerShell:
  ```powershell
  $sec = Read-Host -AsSecureString
  [System.Environment]::SetEnvironmentVariable("TAMS_SMTP_CONTRASENA", [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)), "User")
  ```

### Arrancar el proyecto

```powershell
git clone https://github.com/soleyniesandovals-rgb/TAMS.git
cd TAMS
# Define las variables de entorno de arriba y cierra/abre VS Code.

dotnet build TAMS.slnx
dotnet test TAMS.slnx

# Aplica las migraciones (crea las tablas si no existen)
dotnet ef database update --project src/Tams.Negocio --startup-project src/Tams.Api
dotnet ef database update --project src/Core --startup-project src/Tams.Api

cd src\Tams.Api
dotnet run
```

> Usa `dotnet run` (perfil `http`), no F5 desde Visual Studio: el perfil
> `https` redirige y rompe los enlaces de activación/recuperación, que
> apuntan a `http://localhost:5132`.

La API queda escuchando en `http://localhost:5132`. No la ejecutes a la vez
que el contenedor.

### Crear el primer Administrador en local

1. Define las variables de entorno y aplica las migraciones como arriba.
2. Arranca la API con `cd src\Tams.Api; dotnet run`.
3. Regístrate con `POST /api/cuentas/registro`. Usa un correo real si tienes
   SMTP; en modo sin SMTP puedes usar `admin@ejemplo.com`.
4. Procesa la cola para generar el correo de activación:
   ```powershell
   cd src\Tams.Api
   dotnet run -- procesar-correos
   ```
5. Activa la cuenta abriendo el enlace o usando el código, y confirma el
   login.
6. Asciende la cuenta con SQL, usando la conexión de
   `TAMS_CORE_CONNECTION_STRING`:
   ```sql
   UPDATE core.Usuarios SET Rol = 'Administrador' WHERE Correo = 'TU_CORREO';
   ```
   Si usas `sqlcmd` contra una tabla con índices filtrados, agrega `-I`.
7. Inicia sesión otra vez para obtener un token con el rol nuevo.

### Procesar la cola de correos

Los correos (activación, recuperación) no se envían dentro de la operación
que los origina: se encolan en `core.CorreosEnCola` y un comando aparte los
envía.

```powershell
cd src\Tams.Api
dotnet run -- procesar-correos
```

`procesar-correos` es un comando de **una sola pasada**. No es un
`BackgroundService` con reintentos propios; el servicio `correos` del
contenedor lo repite cada 15 segundos. Ejecutarlo varias veces no duplica
envíos. Si el SMTP no responde, el comando termina con **código 1**, pero ya
recorrió todos los pendientes: el correo vuelve a `Pendiente` con un intento
más y la siguiente pasada lo reintenta, hasta un **máximo de 3 intentos**.
Al tercer fallo queda `Fallido` y no se reintenta. El último error se guarda
como tipo y mensaje, sin traza. La operación que generó el correo ya terminó
bien antes de llegar aquí. El procedimiento completo está en [Cola de
correos](#cola-de-correos).

## Pruebas

Para ejecutar **toda** la suite desde un clon limpio:

```powershell
dotnet test TAMS.slnx
```

| Proyecto | Casos | Qué cubre |
|---|---:|---|
| `tests/Tests.Arquitectura` | 1 | Regla arquitectónica RD-03: Core no depende de `Tams.Negocio` |
| `tests/Tests.Core` | 111 | Core / Control de acceso, cola de correos, notificaciones, reportes e historial de auditoría |
| `tests/Tests.Permisos` | 32 | Servicio de permisos con dobles en memoria y `TimeProvider` (RD-12) |
| `tests/Tests.Negocio` | 219 | Suite de la máquina de estados del negocio, cálculo de días lectivos, consultas del docente, orden de las notas al registrar, cambio del puntaje en Borrador, mínimo por RA y su advertencia, años escolares, eventos del calendario, materias, cursos, estudiantes, asignaciones docentes, asistencia y reportes |
| `tests/Tests.Integracion` | 25 | Integración con `GestionPermisosServicio`, `CalificacionesServicio` y `AuditoriaController` reales, y autorización de los controladores de eventos; solo la persistencia es EF InMemory |
| **Total** | **388** | |

Ninguna prueba necesita SQL Server encendido ni variables de entorno: las
suites unitarias usan objetos en memoria y `Tests.Integracion` usa el
proveedor InMemory de EF Core. `Tests.Core` no lee configuración ni cadenas
de conexión.

**Resultado esperado desde un clon limpio:** con el SDK 10.0.4xx la salida
termina con `Resumen de pruebas: total: 388; con errores: 0; correcto: 388; omitido: 0`;
con otras versiones del SDK puede mostrarse `Correctas!` por proyecto. En ambos
casos, **0 errores**.

Para comprobar la transición prohibida `Publicada → Borrador` sin pasar por
HTTP:

```powershell
dotnet test TAMS.slnx --filter "FullyQualifiedName~Transicion_Publicada_a_Borrador_lanzaExcepcion"
```

## Defectos (Práctica 2, variante C, matrícula terminada en 9)

| # | Defecto | Prueba que lo detecta | Comportamiento que comprueba | Archivo | Línea donde se planta el defecto |
|---|---|---|---|---|---|
| 1 | El filtro de pendientes usa `"estado es Pendiente"` → `"no es Rechazada"`. | `Tests.Permisos.ListarSolicitudesTests.RF_GP_02_ListarPendientes_Administrador_SoloRecibeLasPendientes` | Siembra solicitudes en `Pendiente`, `Aprobada`, `Aplicada` y `Rechazada`. Con el filtro correcto, solo la solicitud `Pendiente` debe aparecer; si se devuelve también `Aprobada`/`Aplicada` (distintas de `Rechazada`), la prueba falla (solo llega `Pendiente`). | `src/Core/Permisos/Application/Servicios/GestionPermisosServicio.cs` | 72 |
| 2 | Agregar transición `Aplicada → Aprobada`. | `Tests.Permisos.TransicionesTests.RF_GP_06_Aprobar_DesdeAplicada_TransicionProhibidaYEstadoNoCambia` y `Tests.Permisos.TransicionesTests.RF_GP_06_Tabla_Aplicada_NoPermitePasarAAprobada` | Una solicitud en `Aplicada` no debe poder aprobarse de nuevo. La primera prueba espera `TransicionNoPermitidaExcepcion` al aprobar y que el estado siga `Aplicada`; la segunda verifica en `TransicionesPermiso` que `Aplicada` es terminal (`[]`) y `EsValida(Aplicada, Aprobada)=false`. Si `Aplicada` pasa a `Aprobada`, ambas fallan. | `src/Core/Permisos/Domain/Maquinas/TransicionesPermiso.cs` | 38 |
| 3 | Quitar la llamada que aplica el permiso al aprobar. | `Tests.Permisos.AplicarPermisoTests.RF_GP_05_Aprobar_AplicaElPermisoYDejaLaSolicitudAplicada` | Al aprobar se debe aplicar el permiso en la misma operación: tras aprobar, `TienePermisoAsync` debe ser `true`, la solicitud debe quedar `Aplicada` y debe crearse un `PermisoActivo` con `UsuarioId`, `TipoPermiso` y `SolicitudPermisoId`. Si se omite la concesión del permiso, la prueba falla. | `src/Core/Permisos/Application/Servicios/GestionPermisosServicio.cs` | 101 |
| 4 | En rechazar, `"estado es Pendiente"` → `"estado no es Aplicada"`. | `Tests.Permisos.TransicionesTests.RF_GP_06_Rechazar_DesdeAprobada_TransicionProhibidaYEstadoNoCambia` y `Tests.Permisos.TransicionesTests.RF_GP_06_Rechazar_DesdeRechazada_TransicionProhibidaYEstadoNoCambia` | Al rechazar desde `Aprobada` o desde `Rechazada` se debe lanzar `TransicionNoPermitidaExcepcion` y el estado no debe cambiar. La condición errónea solo bloquea `Aplicada`, por lo que rechazar desde `Aprobada` o `Rechazada` se permitiría indebidamente y las pruebas fallarían. | `src/Core/Permisos/Application/Servicios/GestionPermisosServicio.cs` | 127 |
| 5 | Estado inicial `Pendiente` → `Aprobada`. | `Tests.Permisos.CrearSolicitudTests.RF_GP_01_Crear_Solicitud_NacePendiente`, `Tests.Permisos.AprobarSolicitudTests.RF_GP_03_Aprobar_RegistraQuienResuelveYCuando`, `Tests.Permisos.AplicarPermisoTests.RF_GP_05_Aprobar_AplicaElPermisoYDejaLaSolicitudAplicada`, `Tests.Permisos.AutoResolucionTests.RF_GP_07_Aprobar_PropiaSolicitud_LanzaReglaNegocio409YEstadoNoCambia` y `Tests.Permisos.AutoResolucionTests.RF_GP_07_Rechazar_PropiaSolicitud_LanzaReglaNegocio409YEstadoNoCambia` | Al crear la solicitud debe nacer en `Pendiente` (sin resolutor, sin fecha, sin motivo). Si nace en `Aprobada`, las pruebas que esperan `Pendiente`, que verifican trazabilidad/resolución o que esperan `ReglaNegocioExcepcion` por auto-resolución/transiciones fallan según corresponda. | `src/Core/Permisos/Application/Servicios/GestionPermisosServicio.cs` | 47 |
| 6 | Quitar la verificación de auto-resolución **solo en rechazar**. | `Tests.Permisos.AutoResolucionTests.RF_GP_07_Rechazar_PropiaSolicitud_LanzaReglaNegocio409YEstadoNoCambia` | El Administrador no puede resolver su propia solicitud ni al rechazarla. Debe lanzarse `ReglaNegocioExcepcion` con código **409** y mensaje `"No puedes resolver tu propia solicitud."`, con la solicitud manteniéndose en `Pendiente` y sin motivo guardado. Si se elimina solo la llamada en `RechazarAsync`, esta prueba falla. | `src/Core/Permisos/Application/Servicios/GestionPermisosServicio.cs` | 118 |

## Cómo provocar cada criterio de aceptación

### Control de acceso

**Registro y activación**
- `POST /api/cuentas/registro` con un correo nuevo → se crea inactiva.
  Repetir con el mismo correo → **409**.
- `POST /api/cuentas/login` antes de activar → rechazado, indica cuenta
  inactiva.
- Procesar la cola (`correos` en el contenedor, `dotnet run --
  procesar-correos` en local) y abrir el enlace recibido
  (`GET /api/cuentas/activar?codigo=...`) → activa la cuenta.
- Abrir el mismo enlace una segunda vez → **400**.
- `POST /api/cuentas/reenviar` con un correo que existe y con uno que no →
  misma respuesta en ambos casos.

**Sesión**
- `POST /api/cuentas/login` con credenciales correctas → devuelve un JWT.
- Con contraseña incorrecta y con correo inexistente → mismo mensaje de
  rechazo en los dos casos.
- `GET /api/cuentas/yo` sin token → **401**; con token válido → datos del
  usuario.
- `POST /api/cuentas/logout` y luego reusar el mismo token en `/yo` → **401**.
- 5 logins seguidos con contraseña incorrecta, luego un sexto intento
  (aunque la contraseña sea correcta) → rechazado, bloqueo de 15 minutos.

**Roles y administración** (requieren un token de Administrador)
- Con un token de Estándar, invocar `GET /api/cuentas` o
  `PUT /api/cuentas/{id}/rol` directamente → **403**.
- `PUT /api/cuentas/{id}/rol` como Administrador, sobre otro usuario →
  cambia el rol.
- Un Administrador intentando cambiarse su propio rol → **409**.
- `POST /api/cuentas/{id}/desactivar` → el usuario no puede iniciar sesión y
  su sesión abierta queda invalidada.
- Un Administrador intentando desactivarse a sí mismo → **409**.
- `GET /api/cuentas` → lista sin hashes ni tokens.

**Recuperación de contraseña**
- `POST /api/cuentas/recuperacion/iniciar` con un correo que existe y con uno
  que no → misma respuesta.
- Procesar la cola, recibir el código,
  `POST /api/cuentas/recuperacion/confirmar` → cambia la contraseña. Reusar
  el mismo código → se rechaza.
- Login con la contraseña anterior tras confirmar → **401**; con la nueva →
  funciona.
- `POST /api/cuentas/{id}/restablecer` como Administrador → la contraseña
  anterior del usuario deja de servir de inmediato, incluso antes de que
  confirme un código nuevo.
- `POST /api/cuentas/cambiar-contrasena` con sesión, indicando la actual →
  cambia la contraseña y cierra las sesiones anteriores.

**Correo por cola**
- Apagar el acceso al SMTP (o usar credenciales inválidas) y registrar un
  usuario → la operación termina bien, el correo queda `Pendiente`.
- Ejecutar `procesar-correos` dos veces seguidas → no duplica el envío; si el
  SMTP no responde, el comando sale con código 1, el correo sigue `Pendiente`
  y suma un intento. Tras tres fallos queda `Fallido` y no se reintenta.
- En el contenedor, el servicio `correos` repite la pasada cada 15 s. Un fallo
  no impide que se procesen los demás correos de esa pasada.
- Consulta la cola con `GET /api/correos` (solo Administrador); el procedimiento
  para provocar y ver un fallo está en [Cola de correos](#cola-de-correos).

**Máquina de estados de negocio**
- Ver `docs/maquina-de-estados.md`: tabla de transiciones de `Calificacion`,
  con la transición prohibida (`Publicada → Borrador`) y el estado terminal
  (`Cerrada`).
- La prohibición exacta se comprueba con
  `dotnet test TAMS.slnx --filter "FullyQualifiedName~Transicion_Publicada_a_Borrador_lanzaExcepcion"`.

## Cómo provocar cada criterio de aceptación RF-GP

Todos los casos usan los endpoints reales de `PermisosController` (ruta
`api/permisos`). Requiere un token JWT válido para el actor indicado.

> Nota: `Invoke-RestMethod` lanza excepción en respuestas no-2xx; para obtener
> el código exacto conviene usar `Invoke-WebRequest` con `try/catch` o
> `curl.exe`. En la tabla se indica el código HTTP esperado para cada caso.

### RF-GP-01: crear solicitud de permiso
- Método: `POST`
- Ruta: `/api/permisos`
- Autenticado como: **Estandar** (cualquier usuario autenticado)
- Body (JSON):
  ```json
  { "tipoPermiso": "acceso-reportes" }
  ```
- Código esperado: **201** (devuelve resumen de la solicitud creada;
  `estado = "Pendiente"`)

### RF-GP-02: el Administrador consulta las solicitudes pendientes; un Estándar no ve las solicitudes de otros usuarios
1. Como Administrador: `GET /api/permisos/pendientes` → **200**, con las
   solicitudes en estado `Pendiente` (y solo esas).
2. Como Estándar: `GET /api/permisos/pendientes` → **403** (el atributo
   `[RequiereRol(RolUsuario.Administrador)]` bloquea antes del servicio).
3. Como Estándar: `GET /api/permisos` → **200**, y solo aparecen las
   solicitudes creadas por ese usuario, no las de otros usuarios.

### RF-GP-03: el Administrador aprueba una solicitud pendiente y queda registrado quién aprobó y cuándo
1. Crear una solicitud pendiente como Estándar: `POST /api/permisos` con
   `{ "tipoPermiso": "acceso-reportes" }` → **201**.
2. Aprobarla como Administrador: `POST /api/permisos/{id}/aprobar` → **200**.
3. Comprobar quién aprobó y cuándo: revisar la respuesta
   `SolicitudPermisoResumen` devuelta en JSON con los campos: `id`,
   `solicitanteId`, `tipoPermiso`, `estado`, `fechaCreacion`,
   `resueltaPorId`, `fechaResolucion`, `motivoRechazo`. Tras la aprobación,
   como la misma operación aplica el permiso automáticamente, el `estado`
   devuelto es **`"Aplicada"`** (no `"Aprobada"`). `resueltaPorId` debe
   contener el id del Administrador que aprobó y `fechaResolucion` la
   fecha/hora en UTC en la que se resolvió (tomada del `TimeProvider`
   inyectado).

### RF-GP-04: rechazar solicitud (motivo obligatorio)
1. Crear una solicitud pendiente (Estandar) → `POST /api/permisos` (201)
2. Intentar rechazar SIN motivo (Administrador,
   `POST /api/permisos/{id}/rechazar` con `{"motivo": ""}`) → **400** con
   mensaje `"El rechazo requiere un motivo."`
3. Rechazar CON motivo válido (Administrador,
   `{"motivo": "No corresponde al cargo."}`) → **200** (estado
   `"Rechazada"`, `motivoRechazo` guardado)

### RF-GP-05: aprobación aplica permiso automáticamente
1. Crear solicitud pendiente (Estandar) → 201
2. Verificar acceso ANTES de aprobar (Estandar,
   `GET /api/permisos/acceso/{tipoPermiso}`) → **403** (`Forbid()`)
3. Aprobar (Administrador, `POST /api/permisos/{id}/aprobar`) → **200**
   (aplicación automática en la misma llamada)
4. Verificar acceso DESPUÉS de aprobar (Estandar,
   `GET /api/permisos/acceso/{tipoPermiso}`) → **200**
   (`{"mensaje":"Acceso concedido."}`)

### RF-GP-06: transiciones válidas únicas (máquina de estados)
1. Aprobar una solicitud pendiente → 200 (pasa a `Aplicada` en la misma
   operación).
2. Intentar aprobar **la misma** solicitud nuevamente (Administrador) →
   **409** (transición `Aplicada → Aprobada` no permitida por
   `TransicionesPermiso`; mensaje
   `"No se permite pasar de Aplicada a Aprobada..."`).
3. `POST /api/permisos/{id}/rechazar` sobre una solicitud en estado
   `Rechazada` → **409** (transición `Rechazada → Rechazada` no habilitada en
   la máquina de estados; `TransicionNoPermitidaExcepcion` propagada tal
   cual).

### RF-GP-07: nadie resuelve su propia solicitud
1. El propio Administrador crea una solicitud (`POST /api/permisos`
   autenticado como Administrador) → 201
2. El mismo Administrador intenta aprobarla
   (`POST /api/permisos/{id}/aprobar`) → **409** con mensaje
   `"No puedes resolver tu propia solicitud."` (chequeo antes de validar la
   transición)
3. El mismo Administrador intenta rechazarla
   (`POST /api/permisos/{id}/rechazar` con motivo) → **409** con el mismo
   mensaje.

## Defectos (Práctica 3)

| # | Defecto | Qué se planta | Archivo y línea exacta | Pruebas que lo detectan | Comportamiento que comprueban |
|---|---|---|---|---|---|
| 1 | `Publicada → Borrador` pasa a permitida. | Agregar `EstadoCalificacion.Borrador` a la lista de destinos de `Publicada`. | `src/Tams.Negocio/Domain/Maquinas/TransicionesCalificacion.cs`: línea 39 (cierre de la lista de destinos de `Publicada`). | `Tests.Negocio.TransicionesProhibidasTests.Transicion_Publicada_a_Borrador_lanzaExcepcion` y `Tests.Negocio.TransicionesProhibidasTests.Transicion_EntreCualquierParNoPermitido_lanzaExcepcionYNoCambiaElEstado(Publicada, Borrador)`. | La prueba concreta espera `TransicionNoPermitidaExcepcion` al intentar `Publicada → Borrador` y que el estado siga en `Publicada`; la teoría recorre todos los pares no permitidos. Con el defecto, la transición se acepta y ambas fallan. |
| 2 | Salida desde `Cerrada`. | Agregar un destino a la lista de salidas de `Cerrada`. | `src/Tams.Negocio/Domain/Maquinas/TransicionesCalificacion.cs`: línea 45. | `Tests.Negocio.TransicionesProhibidasTests.Transicion_Cerrada_a_CualquierEstado_lanzaExcepcion`, `Tests.Negocio.TransicionesProhibidasTests.Estado_Cerrada_esTerminal` y `Tests.Negocio.TransicionesProhibidasTests.Transicion_EntreCualquierParNoPermitido_lanzaExcepcionYNoCambiaElEstado(Cerrada, Borrador)`. | La teoría intenta salir de `Cerrada` hacia los cinco estados y espera excepción; `Estado_Cerrada_esTerminal` exige `EsTerminal(Cerrada)` y una lista de destinos vacía. Con una salida permitida, las tres pruebas fallan. |
| 3 | `Borrador → Enviada` sin verificar el rango 0 a 100. | Dejar la condición de `Borrador → Enviada` en `true`, sin comprobar `puntaje >= 0 && puntaje <= 100`. | `src/Tams.Negocio/Domain/Maquinas/TransicionesCalificacion.cs`: línea 91. | `Tests.Negocio.CondicionesTransicionTests.Transicion_Borrador_a_Enviada_conPuntajeFueraDeRango_lanzaExcepcion(100.01)` y `Tests.Negocio.CondicionesTransicionTests.Transicion_Borrador_a_Enviada_conPuntajeFueraDeRango_lanzaExcepcion(-1)`. | Con `100.01` y con `-1` espera `TransicionNoPermitidaExcepcion` y que el estado siga en `Borrador`; sin la comprobación, la transición se acepta y la prueba falla en ambos datos. |
| 4 | Se elimina la consulta a Gestión de permisos en `CorregirPuntajeAsync`. | Borrar la línea que llama a `permisos.TienePermisoAsync(...)` antes de modificar el puntaje. | `src/Tams.Negocio/Application/Servicios/CalificacionesServicio.cs`: línea 273. | En `Tests.Integracion`: `Tests.Integracion.CorregirPuntajeIntegracionTests.Corregir_sinSolicitudDePermiso_seRechazaYElPuntajeNoCambia`, `Tests.Integracion.CorregirPuntajeIntegracionTests.Corregir_conSolicitudPendiente_seRechazaYElPuntajeNoCambia` y `Tests.Integracion.CorregirPuntajeIntegracionTests.Corregir_conSolicitudRechazada_seRechazaYElPuntajeNoCambia`. | Las tres esperan `ReglaNegocioExcepcion` con código **403** y que el puntaje siga en 85. Al no consultar el permiso, la corrección continúa y las tres fallan. |

## Cómo provocar las funcionalidades del negocio (RF-NEG-02)

Las ocho rutas viven bajo `/api/calificaciones`, exigen un token JWT de un
usuario `Estandar` o `Administrador` que sea titular de las calificaciones; cada
uno ve y opera solo sobre las suyas (RD-06). Los ids de ejemplo son los de
`docs/datos-demo.sql` en una base limpia; usa los ids reales si tu base ya tenía
datos.

### Preparar la sesión del docente

```powershell
$base = "http://localhost:5132"
$login = Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/login" `
  -ContentType "application/json" `
  -Body (@{ correo = "docente@ejemplo.com"; contrasena = "Docente456!" } | ConvertTo-Json)
$docente = @{ Authorization = "Bearer $($login.token)" }
```

`Invoke-RestMethod` lanza excepción cuando la respuesta no es 2xx. Para
comprobar un código esperado de error:

```powershell
try {
    # llamada que se espera que falle
} catch {
    [int]$_.Exception.Response.StatusCode
}
```

### 1. Registrar calificación

El P2 solo se puede registrar si el P1 del mismo estudiante está publicado. Si hiciste el frente 6, ya lo está. Si no, registra, envía y publica antes el P1 con estos comandos:

```powershell
$anterior = @{
    estudianteId     = 1
    materiaId        = 1
    anioEscolarId    = 1
    tipoEvaluacion   = "Periodo"
    periodo          = 1
    numeroRa         = $null
    puntajeObtenido  = 85
} | ConvertTo-Json

$idP1 = (Invoke-RestMethod -Method Post -Uri "$base/api/calificaciones" `
    -Headers $docente -ContentType "application/json" -Body $anterior).id
Invoke-RestMethod -Method Post -Uri "$base/api/calificaciones/$idP1/enviar" -Headers $docente | Out-Null
Invoke-RestMethod -Method Post -Uri "$base/api/calificaciones/$idP1/publicar" -Headers $docente | Out-Null
```

Ahora registra el P2 del estudiante 1:

```powershell
$nueva = @{
    estudianteId     = 1
    materiaId        = 1
    anioEscolarId    = 1
    tipoEvaluacion   = "Periodo"
    periodo          = 2
    numeroRa         = $null
    puntajeObtenido  = 85
} | ConvertTo-Json

$r = Invoke-RestMethod -Method Post -Uri "$base/api/calificaciones" `
    -Headers $docente -ContentType "application/json" -Body $nueva
$id = $r.id
```

**Código esperado:** **201** y `estado = "Borrador"`. Repetir exactamente la
misma petición devuelve **409** porque ya existe una calificación igual para
ese estudiante, materia, año, tipo y periodo. Si el P1 no está publicado, el
registro del P2 devuelve **409** con
`{"mensaje":"Primero debe estar publicada la nota del P1."}` y no guarda nada.
Un `puntajeObtenido` de `100.01` o `-1` devuelve **400**.

#### Cambiar la nota del borrador (antes de enviar)

Mientras `$id` sigue en `Borrador`, el docente titular puede cambiar el puntaje
sin permiso y sin cambiar el estado (RF-NEG-02). La nota registrada era 85; se
deja en 75, que sigue siendo suficiente para el cierre directo del apartado 5
(solo exige 70 o más) y no altera los ejemplos posteriores.

```powershell
$cambio = @{ puntaje = 75 } | ConvertTo-Json

$r = Invoke-RestMethod -Method Patch -Uri "$base/api/calificaciones/$id/borrador" `
    -Headers $docente -ContentType "application/json" -Body $cambio
```

**Código esperado:** **200**, `estado = "Borrador"` y el nuevo puntaje:

```json
{
  "id": 2,
  "estudianteId": 1,
  "materiaId": 1,
  "anioEscolarId": 1,
  "tipoEvaluacion": "Periodo",
  "periodo": 2,
  "numeroRA": null,
  "puntajeObtenido": 75,
  "puntajeRecuperacion": null,
  "estado": "Borrador",
  "fechaCreacion": "2026-11-28T14:30:00Z",
  "advertencia": null
}
```

Un puntaje fuera de 0 a 100 devuelve **400** con
`{"mensaje":"El puntaje debe estar entre 0 y 100."}`. Esta ruta no consulta el
permiso `corregir-calificacion`: el borrador todavía no lo ha visto nadie. Para
cambiar una nota ya publicada se usa `PATCH .../puntaje` (apartado 6).

### 2. Enviar calificación

```powershell
$r = Invoke-RestMethod -Method Post -Uri "$base/api/calificaciones/$id/enviar" -Headers $docente
```

**Código esperado:** **200** y `estado = "Enviada"`. Si la calificación no
está en `Borrador`, devuelve **409**.

La misma ruta de edición ya no procede: `$id` está en `Enviada`, no en
`Borrador`. El JSON se guarda en un archivo porque PowerShell 5.1 quita las
comillas dobles al pasárselo a `curl.exe`.

```powershell
$cambio = @{ puntaje = 75 } | ConvertTo-Json
$archivo = Join-Path $env:TEMP "borrador-nota.json"
[IO.File]::WriteAllText($archivo, $cambio)
curl.exe -s -w "`nHTTP %{http_code}`n" -X PATCH "$base/api/calificaciones/$id/borrador" -H "Authorization: Bearer $($login.token)" -H "Content-Type: application/json" --data-binary "@$archivo"
```

**Código esperado:**
`{"mensaje":"Solo se puede cambiar el puntaje de una calificación en Borrador."}`
y `HTTP 409`. El puntaje sigue en 75: la respuesta de error no modifica la nota.

### 3. Publicar calificación

```powershell
$r = Invoke-RestMethod -Method Post -Uri "$base/api/calificaciones/$id/publicar" -Headers $docente
```

**Código esperado:** **200** y `estado = "Publicada"`. Si la calificación no
está en `Enviada`, devuelve **409**.

### 4. Enviar a recuperación

Solo procede desde `Publicada` y con un puntaje menor que el mínimo de
aprobación (70). Para tener una calificación de ejemplo con 60, registra el P3
del estudiante 1 (el P2 ya quedó publicado en las secciones 2 y 3):

```powershell
$baja = @{
    estudianteId     = 1
    materiaId        = 1
    anioEscolarId    = 1
    tipoEvaluacion   = "Periodo"
    periodo          = 3
    numeroRa         = $null
    puntajeObtenido  = 60
} | ConvertTo-Json

$idBajo = (Invoke-RestMethod -Method Post -Uri "$base/api/calificaciones" `
    -Headers $docente -ContentType "application/json" -Body $baja).id

Invoke-RestMethod -Method Post -Uri "$base/api/calificaciones/$idBajo/enviar" -Headers $docente | Out-Null
Invoke-RestMethod -Method Post -Uri "$base/api/calificaciones/$idBajo/publicar" -Headers $docente | Out-Null

$r = Invoke-RestMethod -Method Post -Uri "$base/api/calificaciones/$idBajo/recuperacion" -Headers $docente
```

**Código esperado:** **200** y `estado = "EnRecuperacion"`. Si el puntaje es
70 o más, devuelve **409**.

### 5. Cerrar calificación

Cierre directo desde `Publicada` con puntaje de 70 o más, sin cuerpo:

```powershell
$r = Invoke-RestMethod -Method Post -Uri "$base/api/calificaciones/$id/cerrar" -Headers $docente
```

**Código esperado:** **200** y `estado = "Cerrada"`. Si el puntaje es menor
que 70, devuelve **409**.

Cierre desde `EnRecuperacion` con el resultado de la recuperación:

```powershell
$cierre = @{ puntajeRecuperacion = 80 } | ConvertTo-Json

$r = Invoke-RestMethod -Method Post -Uri "$base/api/calificaciones/$idBajo/cerrar" `
    -Headers $docente -ContentType "application/json" -Body $cierre
```

**Código esperado:** **200** y `estado = "Cerrada"`. Si falta
`puntajeRecuperacion` o está fuera de 0 a 100, devuelve **409**.

`Cerrada` es terminal (RF-NEG-05): no sale ninguna transición. Cualquier
operación de cambio de estado pedida sobre `$id`, que quedó cerrada arriba,
responde **409**. Por ejemplo, intentar enviarla otra vez:

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/calificaciones/$id/enviar" -H "Authorization: $($docente.Authorization)"
```

**Código esperado:** `HTTP 409` con
`{"mensaje":"No se permite pasar de Cerrada a Enviada. Motivo: la transición no está habilitada en la máquina de estados."}`.
El estado no cambia; publicar o cerrar de nuevo responden **409** con el mismo
mensaje, nombrando el destino pedido.

### 6. Corregir puntaje

Como la calificación `$id` quedó en `Cerrada` en la operación 5, crea una
nueva para corregir. Queda en `Publicada`:

```powershell
$publicable = @{
    estudianteId     = 2
    materiaId        = 1
    anioEscolarId    = 1
    tipoEvaluacion   = "Periodo"
    periodo          = 1
    numeroRa         = $null
    puntajeObtenido  = 85
} | ConvertTo-Json

$idPub = (Invoke-RestMethod -Method Post -Uri "$base/api/calificaciones" `
    -Headers $docente -ContentType "application/json" -Body $publicable).id

Invoke-RestMethod -Method Post -Uri "$base/api/calificaciones/$idPub/enviar" -Headers $docente | Out-Null
Invoke-RestMethod -Method Post -Uri "$base/api/calificaciones/$idPub/publicar" -Headers $docente | Out-Null
```

**Código esperado:** **201** al registrar y **200** al enviar y publicar; la
calificación queda en `Publicada`. Usa `$idPub`, que sigue en `Publicada`, en
los ejemplos siguientes.

**Nota:** el permiso `corregir-calificacion` es global y no se consume. Si ya
lo aprobaste en el frente 5, esta corrección responde **200** directamente y
el **403** no aparece. Para ver el 403, repite el flujo en una base nueva
(`docker compose down -v` y desde el primer Administrador) o ejecuta esta
corrección antes del frente 5.

Sin el permiso, la corrección se rechaza:

```powershell
$correccion = @{ puntaje = 90 } | ConvertTo-Json

try {
    Invoke-RestMethod -Method Patch -Uri "$base/api/calificaciones/$idPub/puntaje" `
        -Headers $docente -ContentType "application/json" -Body $correccion
} catch {
    [int]$_.Exception.Response.StatusCode   # 403
}
```

**Código esperado:** **403** con el mensaje que indica que falta el permiso
`corregir-calificacion`. Sin el permiso, corregir una calificación que **no**
está en `Publicada` devuelve **409**; el **403** solo aparece cuando la
calificación sí está publicada.

La ruta `/borrador` del apartado 1 es otra operación: solo se permite en
`Borrador`, no consulta permisos y no cambia el estado. Por eso `$id`, ya
cerrado, no se puede editar ni con `/borrador` ni con `/puntaje`; las dos rutas
responden **409** cuando la calificación no está en el estado que cada una
exige.

Flujo completo del permiso:

```powershell
# 1) El docente solicita el permiso.
$solicitud = Invoke-RestMethod -Method Post -Uri "$base/api/permisos" `
    -Headers $docente -ContentType "application/json" `
    -Body (@{ tipoPermiso = "corregir-calificacion" } | ConvertTo-Json)

# 2) Un Administrador inicia sesión y aprueba la solicitud.
$loginAdmin = Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/login" `
    -ContentType "application/json" `
    -Body (@{ correo = "admin@ejemplo.com"; contrasena = "Admin123!" } | ConvertTo-Json)
$admin = @{ Authorization = "Bearer $($loginAdmin.token)" }

Invoke-RestMethod -Method Post -Uri "$base/api/permisos/$($solicitud.id)/aprobar" -Headers $admin

# 3) El docente corrige; el estado debe seguir en Publicada.
$r = Invoke-RestMethod -Method Patch -Uri "$base/api/calificaciones/$idPub/puntaje" `
    -Headers $docente -ContentType "application/json" -Body $correccion
```

La solicitud se crea con **201** y la aprobación responde **200** con
`estado = "Aplicada"`. La corrección responde **200**, devuelve
`puntajeObtenido = 90` y mantiene `estado = "Publicada"`.

El permiso es **global**: se guarda en `core.PermisosActivos` y no se consume
con la primera corrección. Una vez aprobado, el docente puede volver a
corregir otras calificaciones publicadas sin pedirlo de nuevo.

Si el docente ya tiene el permiso activo y vuelve a solicitar
`corregir-calificacion`, `CrearAsync` no rechaza la solicitud: crea otra en
`Pendiente`. Al aprobarla, la solicitud queda en `Aplicada`, pero
`AplicarPermisoAsync` comprueba `ExistePermisoAsync` y no inserta un segundo
`PermisoActivo`; el permiso activo sigue siendo uno solo. Por eso, después del
frente 5, volver a pedirlo no cambia el resultado de la corrección: el docente
ya puede corregir y la llamada responde **200**.

### 7. Consultar mis calificaciones

```powershell
$r = Invoke-RestMethod -Method Get -Uri "$base/api/calificaciones/mias" -Headers $docente
```

**Código esperado:** **200** con las calificaciones de las materias y cursos
donde el docente es titular. No modifica ningún estado.

### Orden de las notas

La comprobación se hace solo al registrar: la nota `n` (con `n >= 2`) exige que
la nota `n-1` del mismo estudiante, materia, año escolar y tipo ya esté
publicada. No cambia las notas ya existentes ni las transiciones (RD-04).

Después de la sección 6, el estudiante 2 tiene el P1 publicado pero no el P2.
Si se intenta registrar su P3:

```powershell
$orden = @{
    estudianteId     = 2
    materiaId        = 1
    anioEscolarId    = 1
    tipoEvaluacion   = "Periodo"
    periodo          = 3
    numeroRa         = $null
    puntajeObtenido  = 85
} | ConvertTo-Json

$archivo = Join-Path $env:TEMP "orden-notas.json"
[IO.File]::WriteAllText($archivo, $orden)
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/calificaciones" -H "Authorization: Bearer $($login.token)" -H "Content-Type: application/json" --data-binary "@$archivo"
```

**Código esperado:** se ven el cuerpo
`{"mensaje":"Primero debe estar publicada la nota del P2."}` y la línea
`HTTP 409`. No se guarda la nota. `EnRecuperacion` y `Cerrada` también cuentan como publicadas porque ya
pasaron por `Publicada`; `Borrador` y `Enviada` no habilitan la siguiente. Lo
mismo vale para los RA: para registrar el RA2 hace falta el RA1 publicado y el
mensaje es `{"mensaje":"Primero debe estar publicada la nota del RA1."}`.

### Administrador y peticiones sin sesión

Las ocho rutas tienen `[Authorize]` y
`[RequiereRol(RolUsuario.Estandar, RolUsuario.Administrador)]`. Por eso:

- Un token de **Administrador** con calificaciones propias puede usarlas igual
  que un docente, pero solo sobre las suyas; un Administrador sin calificaciones
  propias recibe **200** con una lista vacía en la consulta.
- Sin token, con un token inválido o con la sesión cerrada, la respuesta es
  **401**.
- Un usuario `Estandar` o `Administrador` que no es el titular de la calificación
  recibe **403** en las operaciones sobre esa calificación.

## Consultas del docente

Cuatro rutas de solo lectura viven bajo `/api/docente`, exigen un token JWT de un
usuario `Estandar` o `Administrador` y devuelven solo sus propias asignaciones,
estudiantes, año escolar y tablas de calificaciones (RD-06). Un Administrador con
asignaciones usa las mismas rutas que un docente; sin asignaciones recibe listas
vacías o el **403** de titularidad cuando pida un curso que no sea suyo. Los ejemplos usan el
contenedor en `http://localhost:5132` y los datos de `docs/datos-demo.sql` (curso
`1er Grado A`, materia `Matemática`, estudiantes `Ana Pérez` y `Luis Gómez`, año
`2026-2027`). Los ids de ejemplo son los de una base limpia; usa los ids reales si
tu base ya tenía datos.

### Preparar la sesión del docente

```powershell
$base = "http://localhost:5132"
$login = Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/login" `
  -ContentType "application/json" `
  -Body (@{ correo = "docente@ejemplo.com"; contrasena = "Docente456!" } | ConvertTo-Json)
$docente = @{ Authorization = "Bearer $($login.token)" }
```

Si no hiciste el frente 4 (recuperación de contraseña), la contraseña del
docente sigue siendo `Docente123!`: úsala en lugar de `Docente456!`.

### 1. Consultar mis asignaciones

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/docente/asignaciones" -H "Authorization: Bearer $($login.token)"
```

**Código esperado:** **200** con la lista de asignaciones del docente. Ejemplo de
respuesta (según `docs/datos-demo.sql`):

```json
[{"id":1,"materiaId":1,"materiaNombre":"Matemática","esTecnica":false,"cantidadRa":null,"cursoId":1,"grado":"1er Grado","seccion":"A","anioEscolarId":1,"anioEscolarNombre":"2026-2027","horasSemanales":4}]
```

Sin asignaciones, la respuesta es **200** con `[]`.

### 2. Consultar estudiantes de un curso asignado

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/docente/cursos/1/estudiantes" -H "Authorization: Bearer $($login.token)"
```

**Código esperado:** **200** con los estudiantes del curso, ordenados por apellido y
nombre. Ejemplo de respuesta:

```json
[{"id":2,"nombre":"Luis","apellido":"Gómez","cursoId":1},{"id":1,"nombre":"Ana","apellido":"Pérez","cursoId":1}]
```

**Curso existente no asignado (403):** `docs/datos-demo.sql` solo crea el curso `1`,
así que este curso se crea por SQL porque las altas de cursos por API llegan en un
bloque posterior. El siguiente paso crea un segundo curso sin asignar (`1er Grado`,
sección `B`) en el año activo de forma idempotente y muestra su `Id`:

```powershell
docker compose exec db /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P "<la MSSQL_SA_PASSWORD de tu .env>" -C -I -d Tams -Q "IF NOT EXISTS (SELECT 1 FROM negocio.Cursos WHERE Grado = N'1er Grado' AND Seccion = N'B' AND AnioEscolarId = (SELECT TOP 1 Id FROM negocio.AniosEscolares WHERE EsActivo = 1)) INSERT INTO negocio.Cursos (Grado, Seccion, EsTecnico, TipoTecnico, AnioEscolarId, FechaCreacion) VALUES (N'1er Grado', N'B', 0, NULL, (SELECT TOP 1 Id FROM negocio.AniosEscolares WHERE EsActivo = 1), SYSUTCDATETIME()); SELECT Id FROM negocio.Cursos WHERE Grado = N'1er Grado' AND Seccion = N'B' AND AnioEscolarId = (SELECT TOP 1 Id FROM negocio.AniosEscolares WHERE EsActivo = 1);"
```

Usa el `Id` devuelto por el `SELECT` en lugar de `2` si tu base ya tenía datos, y
consulta sus estudiantes con el token del docente:

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/docente/cursos/2/estudiantes" -H "Authorization: Bearer $($login.token)"
```

**Código esperado:** **403**:

```json
{"mensaje":"No tienes asignaciones en este curso."}
```

Si el curso no existe, la respuesta es **404**:

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/docente/cursos/999/estudiantes" -H "Authorization: Bearer $($login.token)"
```

```json
{"mensaje":"El curso no existe."}
```

### 3. Consultar el año escolar activo

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/docente/anio-escolar-activo" -H "Authorization: Bearer $($login.token)"
```

**Código esperado:** **200** con el año escolar activo. Ejemplo de respuesta:

```json
{"id":1,"nombre":"2026-2027","fechaInicio":"2026-08-01","fechaFin":"2027-06-30","esActivo":true}
```

Si no hay un año escolar activo, la respuesta es **404**:

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/docente/anio-escolar-activo" -H "Authorization: Bearer $($login.token)"
```

```json
{"mensaje":"No hay un año escolar activo."}
```

### 4. Tabla de calificaciones de una asignación

`GET /api/docente/asignaciones/{asignacionId}/calificaciones` devuelve la tabla
completa de una asignación propia: columnas y todos los estudiantes del curso,
tengan o no notas. Pueden usarla un usuario `Estandar` o un `Administrador`
titular de la asignación (RD-06); quien no sea el titular recibe **403** con
`{"mensaje":"No eres el docente de esta asignación."}` y una asignación
inexistente, **404** con `{"mensaje":"La asignación no existe."}`. Sin token,
**401**.

El acumulado se calcula en el servidor, por estudiante, con todas las
calificaciones registradas en esa materia y año, en cualquier estado. El puntaje
efectivo de cada nota es `puntajeRecuperacion` si tiene valor; si no,
`puntajeObtenido`. En una materia básica se promedian los puntajes efectivos de
los periodos con nota (los que faltan no cuentan): 80 y 90 dan **85**. En una
materia técnica se suma `puntaje efectivo × puntos del RA` y se divide entre
100: RA1 = 80 con 34 puntos aporta **27,2**. Se redondea a 2 decimales y, si no
hay notas, `acumulado` es `null`.

```powershell
$tabla = Invoke-RestMethod -Method Get -Uri "$base/api/docente/asignaciones/1/calificaciones" -Headers $docente
$tabla | ConvertTo-Json -Compress -Depth 6
```

**Código esperado:** **200**. Forma de la respuesta en una base limpia, antes de
registrar notas (JSON acortado):

```json
{"asignacionId":1,"materiaId":1,"materiaNombre":"Matemática","esTecnica":false,"grado":"1er Grado","seccion":"A","anioEscolarId":1,"anioEscolarNombre":"2026-2027","columnas":[{"tipoEvaluacion":"Periodo","numero":1,"etiqueta":"P1","puntos":null},{"tipoEvaluacion":"Periodo","numero":2,"etiqueta":"P2","puntos":null}],"estudiantes":[{"estudianteId":2,"nombre":"Luis","apellido":"Gómez","notas":[],"acumulado":null},{"estudianteId":1,"nombre":"Ana","apellido":"Pérez","notas":[],"acumulado":null}]}
```

La respuesta real incluye las cuatro columnas `P1`..`P4` (en una materia técnica,
una por RA con sus `puntos` y su `puntajeMinimo`) y solo las notas que existen.
Por ejemplo, las columnas de Programación son:

```json
[{"tipoEvaluacion":"RA","numero":1,"etiqueta":"RA1","puntos":34,"puntajeMinimo":70},{"tipoEvaluacion":"RA","numero":2,"etiqueta":"RA2","puntos":33,"puntajeMinimo":70},{"tipoEvaluacion":"RA","numero":3,"etiqueta":"RA3","puntos":33,"puntajeMinimo":70}]
```

En Matemática, las columnas de periodo tienen `puntos` y `puntajeMinimo` en
`null`. Cada nota trae
`numero`, `calificacionId`, `puntajeObtenido`, `puntajeRecuperacion`,
`puntajeEfectivo` y `estado` como texto. Para comprobar el acumulado a mano,
toma los `puntajeEfectivo` que devuelva cada estudiante: en Matemática
promédialos; en una materia técnica multiplícalos por los `puntos` de su columna
`RA` y divide entre 100. No hay que sumar notas de otras materias, de otros años
ni de estudiantes de otros cursos.

### Administrador y peticiones sin sesión

- Un token de **Administrador** sin asignaciones recibe **200** con `[]` en la
  consulta de asignaciones y **403** con
  `{"mensaje":"No tienes asignaciones en este curso."}` si pide un curso ajeno;
  con asignaciones, ve y opera solo sobre las suyas.
- Sin token, con un token inválido o con la sesión cerrada, la respuesta es **401**.

```powershell
$loginAdmin = Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/login" -ContentType "application/json" -Body (@{ correo = "admin@ejemplo.com"; contrasena = "Admin123!" } | ConvertTo-Json)
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/docente/asignaciones" -H "Authorization: Bearer $($loginAdmin.token)"
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/docente/cursos/1/estudiantes" -H "Authorization: Bearer $($loginAdmin.token)"
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/docente/anio-escolar-activo" -H "Authorization: Bearer $($loginAdmin.token)"
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/docente/asignaciones"
```

En este punto del README el Administrador todavía no tiene asignaciones: las
recibe en la sección 9 de «Asignaciones docentes». Por eso, en orden:

1. `GET /api/docente/asignaciones` → **200** con `[]`.
2. `GET /api/docente/cursos/1/estudiantes` → **403** con
   `{"mensaje":"No tienes asignaciones en este curso."}`.
3. `GET /api/docente/anio-escolar-activo` → **200**.
4. Sin token → **401**, con el cuerpo vacío; el rechazo ocurre en la
   autorización, antes de llegar al controlador.

Desde la sección 9 de «Asignaciones docentes», la primera llamada devuelve la
asignación del Administrador.

## Años escolares (Administrador)

Esta sección supone que ya cargaste `docs/datos-demo.sql`: en una base limpia
el año `2026-2027` tiene el id `1` y está activo, por eso el año nuevo de los
ejemplos recibe el id `2`.

El Administrador crea años escolares y activa uno. Un año nuevo siempre nace
inactivo; la activación desactiva el anterior en una sola transacción. Ambos
endpoints exigen un token JWT y el rol `Administrador`: un token de Estándar
recibe **403** y una petición sin token, **401**.

### Preparar la sesión del Administrador

```powershell
$base = "http://localhost:5132"
$loginAdmin = Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/login" -ContentType "application/json" -Body (@{ correo = "admin@ejemplo.com"; contrasena = "Admin123!" } | ConvertTo-Json)
```

### 1. Crear un año escolar

Las fechas van en formato `aaaa-mm-dd`. El nombre admite hasta 30 caracteres y
no puede repetirse.

```powershell
$archivo = Join-Path $env:TEMP "anio-escolar.json"
[IO.File]::WriteAllText($archivo, (@{ nombre = "2027-2028"; fechaInicio = "2027-08-16"; fechaFin = "2028-06-16" } | ConvertTo-Json -Compress))
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/anios-escolares" -H "Authorization: Bearer $($loginAdmin.token)" -H "Content-Type: application/json" --data-binary "@$archivo"
```

El JSON se guarda en un archivo porque PowerShell 5.1 quita las comillas dobles
de los argumentos que pasa a `curl.exe`; con el JSON directo en la línea de
comandos la API recibiría un JSON inválido.

**Código esperado:** **201** con el año creado y `esActivo` en `false`:

```json
{"id":2,"nombre":"2027-2028","fechaInicio":"2027-08-16","fechaFin":"2028-06-16","esActivo":false}
```

Usa el `id` devuelto en la activación. Si tu base ya tenía otros años, el id
será distinto.

**Nombre repetido (409):** repite el último comando `curl.exe` del alta (el archivo todavía contiene `2027-2028`):

```json
{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.10","title":"Conflicto","status":409,"detail":"Ya existe un año escolar con ese nombre.","traceId":"00-f0013cfbed4f9ea4183dd81108043f1a-0f09f0f94b0c5a66-00"}
```

El valor de `traceId` cambia en cada petición.

**Fechas invertidas (400):**

```powershell
[IO.File]::WriteAllText($archivo, (@{ nombre = "2028-2029"; fechaInicio = "2028-08-16"; fechaFin = "2028-06-16" } | ConvertTo-Json -Compress))
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/anios-escolares" -H "Authorization: Bearer $($loginAdmin.token)" -H "Content-Type: application/json" --data-binary "@$archivo"
```

```json
{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.1","title":"Datos inválidos","status":400,"detail":"La fecha de fin debe ser posterior a la fecha de inicio.","traceId":"00-c70af5054b46b2bc6fd955e976c48cab-bda1d50e17fee446-00"}
```

El nombre vacío, solo espacios o de más de 30 caracteres también responde
**400** con `"detail":"El nombre del año escolar es obligatorio y admite hasta 30 caracteres."`
y el título `Datos inválidos`.

### 2. Activar un año escolar

Sustituye `2` por el id que devolvió el alta:

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/anios-escolares/2/activar" -H "Authorization: Bearer $($loginAdmin.token)"
```

**Código esperado:** **200** con el año ya activo:

```json
{"id":2,"nombre":"2027-2028","fechaInicio":"2027-08-16","fechaFin":"2028-06-16","esActivo":true}
```

La lista muestra que solo queda uno activo:

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/anios-escolares" -H "Authorization: Bearer $($loginAdmin.token)"
```

```json
[{"id":1,"nombre":"2026-2027","fechaInicio":"2026-08-01","fechaFin":"2027-06-30","esActivo":false},{"id":2,"nombre":"2027-2028","fechaInicio":"2027-08-16","fechaFin":"2028-06-16","esActivo":true}]
```

Activar de nuevo el mismo año es idempotente: responde **200** sin cambios y
sigue habiendo un solo año activo.

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/anios-escolares/2/activar" -H "Authorization: Bearer $($loginAdmin.token)"
```

**Año inexistente (404):**

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/anios-escolares/99999/activar" -H "Authorization: Bearer $($loginAdmin.token)"
```

```json
{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.5","title":"Año escolar no encontrado","status":404,"detail":"El año escolar no existe.","traceId":"00-372d7c0734e141b646705e76ff27631a-73a14e234bc731c2-00"}
```

### 3. Volver al año de los datos de demostración

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/anios-escolares/1/activar" -H "Authorization: Bearer $($loginAdmin.token)"
```

Responde **200** con `2026-2027` activo. Hazlo antes de seguir para que las
consultas del docente vuelvan a mostrar `2026-2027`.

## Eventos del calendario

Un evento pertenece a un año escolar: tiene una fecha (`aaaa-mm-dd`) y el texto
de la maqueta «Qué hay ese día». Cualquier Administrador crea y borra eventos;
cualquier usuario con sesión (Estándar o Administrador) los lee. La fecha debe
estar dentro del año escolar, ambos extremos incluidos; se admiten fechas
pasadas y varios eventos el mismo día. Los feriados no son eventos propios:
vienen de Calendarific, no se guardan ni se borran.

Esta sección funciona en una base limpia con `docs/datos-demo.sql` cargado y
**sin clave de Calendarific** (`.env.example` no la trae). Saca el id del evento
de la respuesta del alta; no supongas ids fijos.

### Preparar las sesiones

```powershell
$base = "http://localhost:5132"
$loginAdmin = Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/login" -ContentType "application/json" -Body (@{ correo = "admin@ejemplo.com"; contrasena = "Admin123!" } | ConvertTo-Json)
$loginDocente = Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/login" -ContentType "application/json" -Body (@{ correo = "docente@ejemplo.com"; contrasena = "Docente456!" } | ConvertTo-Json)
$docente = @{ Authorization = "Bearer $($loginDocente.token)" }
```

Si no hiciste el frente 4 (recuperación de contraseña), la contraseña del
docente sigue siendo `Docente123!`: úsala en lugar de `Docente456!`. Vuelve a
iniciar sesión si el token fue invalidado por un `logout` o un cambio de
contraseña.

### 1. Crear un evento

El JSON se guarda en un archivo porque PowerShell 5.1 quita las comillas dobles
de los argumentos que pasa a `curl.exe`.

```powershell
$archivo = Join-Path $env:TEMP "evento-calendario.json"
[IO.File]::WriteAllText($archivo, (@{ anioEscolarId = 1; fecha = "2027-03-15"; descripcion = "Entrega de notas" } | ConvertTo-Json -Compress))
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/eventos" -H "Authorization: Bearer $($loginAdmin.token)" -H "Content-Type: application/json" --data-binary "@$archivo"
```

**Código esperado:** **201** con el evento creado. El `id` y la `fechaCreacion`
dependen de la base; la fecha se devuelve en UTC con `Z`:

```json
{"id":1,"anioEscolarId":1,"fecha":"2027-03-15","descripcion":"Entrega de notas","fechaCreacion":"2026-11-27T16:30:00Z"}
```

Guarda el id para los próximos pasos:

```powershell
$idEvento = (curl.exe -s -X GET "$base/api/eventos?anioEscolarId=1" -H "Authorization: Bearer $($loginAdmin.token)" | Out-String | ConvertFrom-Json)[0].id
```

### 2. Listar los eventos del año 1 como docente

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/eventos?anioEscolarId=1" -H "Authorization: Bearer $($loginDocente.token)"
```

**Código esperado:** **200** con los eventos ordenados por fecha y luego por id:

```json
[{"id":1,"anioEscolarId":1,"fecha":"2027-03-15","descripcion":"Entrega de notas","fechaCreacion":"2026-11-27T16:30:00Z"}]
```

### 3. Próximos eventos como docente

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/eventos/proximos" -H "Authorization: Bearer $($loginDocente.token)"
```

**Código esperado:** **200**. Sin clave de Calendarific, `feriadosDisponibles`
es `false` y se devuelven igual los eventos propios:

```json
{"anioEscolarId":1,"feriadosDisponibles":false,"elementos":[{"fecha":"2027-03-15","descripcion":"Entrega de notas","tipo":"Evento","eventoId":1}]}
```

Con la clave configurada aparecen también los feriados (`tipo` `"Feriado"` y
`eventoId` `null`), y en la misma fecha el feriado va antes que el evento.
La lista depende de la fecha de hoy: incluye desde hoy hasta el fin del año
escolar activo, por lo que un evento ya pasado no aparece.

### 4. Errores controlados

**Fecha fuera del año (400):** el 1 de julio de 2027 es posterior al
`fechaFin` del año 1 (`2027-06-30`).

```powershell
[IO.File]::WriteAllText($archivo, (@{ anioEscolarId = 1; fecha = "2027-07-01"; descripcion = "Evento fuera de rango" } | ConvertTo-Json -Compress))
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/eventos" -H "Authorization: Bearer $($loginAdmin.token)" -H "Content-Type: application/json" --data-binary "@$archivo"
```

```json
{"mensaje":"La fecha del evento debe estar dentro del año escolar."}
```

**Descripción vacía (400):**

```powershell
[IO.File]::WriteAllText($archivo, (@{ anioEscolarId = 1; fecha = "2027-03-15"; descripcion = "" } | ConvertTo-Json -Compress))
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/eventos" -H "Authorization: Bearer $($loginAdmin.token)" -H "Content-Type: application/json" --data-binary "@$archivo"
```

```json
{"mensaje":"La descripción del evento es obligatoria y no puede superar 200 caracteres."}
```

**Año inexistente (404):**

```powershell
[IO.File]::WriteAllText($archivo, (@{ anioEscolarId = 99999; fecha = "2027-03-15"; descripcion = "Evento" } | ConvertTo-Json -Compress))
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/eventos" -H "Authorization: Bearer $($loginAdmin.token)" -H "Content-Type: application/json" --data-binary "@$archivo"
```

```json
{"mensaje":"El año escolar no existe."}
```

**Sin `anioEscolarId` (400):**

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/eventos" -H "Authorization: Bearer $($loginAdmin.token)"
```

```json
{"mensaje":"Indica el año escolar."}
```

**POST y DELETE con token de docente (403):** deja el archivo con un evento
válido para el `POST`.

```powershell
[IO.File]::WriteAllText($archivo, (@{ anioEscolarId = 1; fecha = "2027-03-16"; descripcion = "Solo administrador" } | ConvertTo-Json -Compress))
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/eventos" -H "Authorization: Bearer $($loginDocente.token)" -H "Content-Type: application/json" --data-binary "@$archivo"
curl.exe -s -w "`nHTTP %{http_code}`n" -X DELETE "$base/api/eventos/$idEvento" -H "Authorization: Bearer $($loginDocente.token)"
```

Ambas responden **403** con el cuerpo vacío: el rechazo ocurre en la
autorización, antes de llegar al controlador. El evento sigue existiendo.

**Sin token (401):**

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/eventos/proximos"
```

Responde **401** con el cuerpo vacío.

### 5. Borrar el evento

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" -X DELETE "$base/api/eventos/$idEvento" -H "Authorization: Bearer $($loginAdmin.token)"
```

**Código esperado:** **204** y cuerpo vacío. Borrarlo otra vez responde
**404**:

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" -X DELETE "$base/api/eventos/$idEvento" -H "Authorization: Bearer $($loginAdmin.token)"
```

```json
{"mensaje":"El evento no existe."}
```

## Materias (Administrador)

Esta sección supone que ya cargaste `docs/datos-demo.sql`: en una base limpia
`Matemática` es la materia no técnica con id `1` y `Programación` es la técnica
con id `2` y sus tres resultados de aprendizaje (34, 33 y 33 puntos, mínimo 70).

Los resultados de aprendizaje (RA) son los componentes de una materia técnica.
Cada RA tiene un número, una descripción opcional y un peso en puntos: la suma de
los puntos de todos los RA de una materia debe ser exactamente 100. Ese peso se
usará más adelante para calcular una nota final ponderada; por ahora no se
calcula. Cada RA admite además un `puntajeMinimo` **opcional**: un entero de 0 a
100 en la misma escala que la nota del RA, que el Administrador define al crear
la materia. No es el peso ni altera el cálculo del acumulado. Si la nota queda
por debajo del mínimo, la API devuelve una **advertencia** al registrar o
corregir ese RA, pero la guarda igual y no cambia la máquina de estados (ver
[10. Advertencia de mínimo por RA en Asignaciones docentes](#10-advertencia-de-mínimo-por-ra)).
Sin `puntajeMinimo` (o con `null`) no hay advertencia.

El Administrador crea materias y lista todas. Las dos rutas exigen un token JWT y
el rol `Administrador`: un token de Estándar recibe **403** y una petición sin
token, **401**. Los errores de negocio responden con `{"mensaje":"..."}`, no con
`ProblemDetails`.

### Preparar la sesión del Administrador

```powershell
$base = "http://localhost:5132"
$loginAdmin = Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/login" -ContentType "application/json" -Body (@{ correo = "admin@ejemplo.com"; contrasena = "Admin123!" } | ConvertTo-Json)
```

### 1. Crear una materia no técnica

Una materia no técnica no lleva `tipoTecnico` ni resultados de aprendizaje:

```powershell
$archivo = Join-Path $env:TEMP "materia.json"
[IO.File]::WriteAllText($archivo, (@{
    nombre = "Lengua Española"
    esTecnica = $false
} | ConvertTo-Json -Compress -Depth 5))
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/materias" -H "Authorization: Bearer $($loginAdmin.token)" -H "Content-Type: application/json" --data-binary "@$archivo"
```

**Código esperado:** **201** con la materia creada:

```json
{"id":3,"nombre":"Lengua Española","esTecnica":false,"tipoTecnico":null,"cantidadRa":null,"resultadosAprendizaje":[]}
```

Usa el `id` devuelto si tu base ya tenía otras materias.

### 2. Crear una materia técnica con sus RA

Una materia técnica exige un `tipoTecnico` válido y al menos un RA. Los números
deben ser 1, 2, 3… sin repetir ni saltar, cada RA vale entre 1 y 100 puntos y la
suma debe ser 100. El `puntajeMinimo` es opcional (0 a 100); en el ejemplo solo
el RA1 lo define:

```powershell
[IO.File]::WriteAllText($archivo, (@{
    nombre = "Base de Datos"
    esTecnica = $true
    tipoTecnico = "DesarrolloAdministracionAplicacionesInformaticas"
    resultadosAprendizaje = @(
        @{ numero = 1; descripcion = "RA 1"; puntos = 40; puntajeMinimo = 70 }
        @{ numero = 2; descripcion = "RA 2"; puntos = 30; puntajeMinimo = $null }
        @{ numero = 3; descripcion = "RA 3"; puntos = 30 }
    )
} | ConvertTo-Json -Compress -Depth 5))
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/materias" -H "Authorization: Bearer $($loginAdmin.token)" -H "Content-Type: application/json" --data-binary "@$archivo"
```

**Código esperado:** **201** con `cantidadRa` y los RA ordenados por número:

```json
{"id":4,"nombre":"Base de Datos","esTecnica":true,"tipoTecnico":"DesarrolloAdministracionAplicacionesInformaticas","cantidadRa":3,"resultadosAprendizaje":[{"numero":1,"descripcion":"RA 1","puntos":40,"puntajeMinimo":70},{"numero":2,"descripcion":"RA 2","puntos":30,"puntajeMinimo":null},{"numero":3,"descripcion":"RA 3","puntos":30,"puntajeMinimo":null}]}
```

### 3. Errores controlados

**Nombre repetido (409):** repite el alta con otras mayúsculas:

```powershell
[IO.File]::WriteAllText($archivo, (@{
    nombre = "lengua española"
    esTecnica = $false
} | ConvertTo-Json -Compress -Depth 5))
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/materias" -H "Authorization: Bearer $($loginAdmin.token)" -H "Content-Type: application/json" --data-binary "@$archivo"
```

```json
{"mensaje":"Ya existe una materia con ese nombre."}
```

**Puntos que no suman 100 (400):**

```powershell
[IO.File]::WriteAllText($archivo, (@{
    nombre = "Redes"
    esTecnica = $true
    tipoTecnico = "DesarrolloAdministracionAplicacionesInformaticas"
    resultadosAprendizaje = @(
        @{ numero = 1; descripcion = "RA 1"; puntos = 45 }
        @{ numero = 2; descripcion = "RA 2"; puntos = 45 }
    )
} | ConvertTo-Json -Compress -Depth 5))
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/materias" -H "Authorization: Bearer $($loginAdmin.token)" -H "Content-Type: application/json" --data-binary "@$archivo"
```

```json
{"mensaje":"Los puntos de los resultados de aprendizaje deben sumar 100 (suman 90)."}
```

**Mínimo fuera de rango (400):** cambia un `puntajeMinimo` a `-1` o `101` en el
mismo alta de `Base de Datos`:

```json
{"mensaje":"El puntaje mínimo de cada RA debe estar entre 0 y 100."}
```

También responden **400** con `{"mensaje":"..."}`: un nombre vacío o de más de
150 caracteres, una materia no técnica con tipo técnico o RA, un tipo técnico
inexistente, una numeración con huecos o repetida, un RA fuera de 1 a 100 puntos,
un `puntajeMinimo` fuera de 0 a 100 y una descripción de más de 200 caracteres.

### 4. Listar materias

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/materias" -H "Authorization: Bearer $($loginAdmin.token)"
```

**Código esperado:** **200** con las materias ordenadas por nombre y sus RA por
número. Según `docs/datos-demo.sql` y los dos altas anteriores:

```json
[{"id":4,"nombre":"Base de Datos","esTecnica":true,"tipoTecnico":"DesarrolloAdministracionAplicacionesInformaticas","cantidadRa":3,"resultadosAprendizaje":[{"numero":1,"descripcion":"RA 1","puntos":40,"puntajeMinimo":70},{"numero":2,"descripcion":"RA 2","puntos":30,"puntajeMinimo":null},{"numero":3,"descripcion":"RA 3","puntos":30,"puntajeMinimo":null}]},{"id":3,"nombre":"Lengua Española","esTecnica":false,"tipoTecnico":null,"cantidadRa":null,"resultadosAprendizaje":[]},{"id":1,"nombre":"Matemática","esTecnica":false,"tipoTecnico":null,"cantidadRa":null,"resultadosAprendizaje":[]},{"id":2,"nombre":"Programación","esTecnica":true,"tipoTecnico":"DesarrolloAdministracionAplicacionesInformaticas","cantidadRa":3,"resultadosAprendizaje":[{"numero":1,"descripcion":"RA 1","puntos":34,"puntajeMinimo":70},{"numero":2,"descripcion":"RA 2","puntos":33,"puntajeMinimo":70},{"numero":3,"descripcion":"RA 3","puntos":33,"puntajeMinimo":70}]}]
```

### Docente y peticiones sin sesión

```powershell
$login = Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/login" -ContentType "application/json" -Body (@{ correo = "docente@ejemplo.com"; contrasena = "Docente123!" } | ConvertTo-Json)
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/materias" -H "Authorization: Bearer $($login.token)"
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/materias"
```

La primera llamada responde **403** y la segunda **401**, con el cuerpo vacío: el
rechazo ocurre en la autorización, antes de llegar al controlador. Si hiciste el
frente 4 (recuperación de contraseña), la contraseña del docente es
`Docente456!`.

## Cursos y estudiantes (Administrador)

Esta sección supone que ya cargaste `docs/datos-demo.sql`. La cédula es el Número
Único de Identidad (NUI) del acta de nacimiento: tiene 11 dígitos y se acepta con
o sin guiones; al guardarse queda solo con los dígitos. Es obligatoria y única, y
como es un dato personal de un menor solo la ve el Administrador: el docente no la
recibe en sus consultas.

El Administrador crea cursos dentro de un año escolar y crea y lista los
estudiantes de cada curso. Las rutas exigen un token JWT y el rol `Administrador`:
un token de Estándar recibe **403** y una petición sin token, **401**. Los errores
de negocio responden con `{"mensaje":"..."}`, no con `ProblemDetails`.

### Preparar la sesión del Administrador

```powershell
$base = "http://localhost:5132"
$loginAdmin = Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/login" -ContentType "application/json" -Body (@{ correo = "admin@ejemplo.com"; contrasena = "Admin123!" } | ConvertTo-Json)
```

### 1. Crear un curso

El grado admite hasta 30 caracteres y la sección hasta 10. Un curso no técnico no
lleva `tipoTecnico`; en un curso técnico el tipo es opcional, pero si se envía debe
ser `ComercioYMercadeo` o `DesarrolloAdministracionAplicacionesInformaticas`.

```powershell
$cuerpo = [Text.Encoding]::UTF8.GetBytes((@{ grado = "2do Grado"; seccion = "A"; esTecnico = $false; anioEscolarId = 1 } | ConvertTo-Json))
$curso = Invoke-RestMethod -Method Post -Uri "$base/api/cursos" -Headers @{ Authorization = "Bearer $($loginAdmin.token)" } -ContentType "application/json; charset=utf-8" -Body $cuerpo
$curso | ConvertTo-Json -Compress
```

El cuerpo se envía como bytes UTF-8 porque PowerShell 5.1, si recibe el JSON como
texto, lo codifica en ISO-8859-1 y los nombres con tilde llegarían inválidos (la
API respondería 400).

**Código esperado:** **201** con el curso creado. En una base limpia el id es `2`;
usa `$curso.id` en los pasos siguientes porque el id real depende de los cursos que
ya existan.

```json
{"id":2,"grado":"2do Grado","seccion":"A","esTecnico":false,"tipoTecnico":null,"anioEscolarId":1,"anioEscolarNombre":"2026-2027"}
```

### 2. Listar los cursos de un año escolar

El filtro `anioEscolarId` es opcional. Sin filtro se listan todos los cursos,
ordenados por nombre del año, grado y sección.

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/cursos?anioEscolarId=1" -H "Authorization: Bearer $($loginAdmin.token)"
```

**Código esperado:** **200** con los cursos de `2026-2027`. En una base limpia y
con el alta anterior:

```json
[{"id":1,"grado":"1er Grado","seccion":"A","esTecnico":true,"tipoTecnico":"DesarrolloAdministracionAplicacionesInformaticas","anioEscolarId":1,"anioEscolarNombre":"2026-2027"},{"id":2,"grado":"2do Grado","seccion":"A","esTecnico":false,"tipoTecnico":null,"anioEscolarId":1,"anioEscolarNombre":"2026-2027"}]
```

Si en [Consultas del docente](#consultas-del-docente) creaste por SQL el curso
`1er Grado B`, también aparecerá en este listado.

### 3. Curso repetido (409)

El grado y la sección no distinguen mayúsculas dentro del mismo año escolar:

```powershell
$archivo = Join-Path $env:TEMP "curso.json"
[IO.File]::WriteAllText($archivo, (@{ grado = "2DO GRADO"; seccion = "a"; esTecnico = $false; anioEscolarId = 1 } | ConvertTo-Json -Compress))
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/cursos" -H "Authorization: Bearer $($loginAdmin.token)" -H "Content-Type: application/json" --data-binary "@$archivo"
```

**Código esperado:** **409**:

```json
{"mensaje":"Ya existe un curso con ese grado y sección en ese año escolar."}
```

### 4. Crear un estudiante

La cédula se envía con o sin guiones y la API la guarda normalizada con sus 11
dígitos:

```powershell
$cuerpo = [Text.Encoding]::UTF8.GetBytes((@{ nombre = "María"; apellido = "Rodríguez"; cedula = "000-0000003-0" } | ConvertTo-Json))
$estudiante = Invoke-RestMethod -Method Post -Uri "$base/api/cursos/$($curso.id)/estudiantes" -Headers @{ Authorization = "Bearer $($loginAdmin.token)" } -ContentType "application/json; charset=utf-8" -Body $cuerpo
$estudiante | ConvertTo-Json -Compress
```

**Código esperado:** **201** con la cédula normalizada:

```json
{"id":3,"nombre":"María","apellido":"Rodríguez","cedula":"00000000030","cursoId":2}
```

El id del estudiante depende de los que ya existan; el `cursoId` es el de
`$curso`.

### 5. Listar los estudiantes de un curso

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/cursos/$($curso.id)/estudiantes" -H "Authorization: Bearer $($loginAdmin.token)"
```

**Código esperado:** **200** con los estudiantes ordenados por apellido y nombre:

```json
[{"id":3,"nombre":"María","apellido":"Rodríguez","cedula":"00000000030","cursoId":2}]
```

### 6. Cédula repetida (409)

La cédula es única en todos los cursos. Repite la de Ana Pérez:

```powershell
[IO.File]::WriteAllText($archivo, (@{ nombre = "Otra"; apellido = "Persona"; cedula = "00000000001" } | ConvertTo-Json -Compress))
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/cursos/$($curso.id)/estudiantes" -H "Authorization: Bearer $($loginAdmin.token)" -H "Content-Type: application/json" --data-binary "@$archivo"
```

**Código esperado:** **409**:

```json
{"mensaje":"Ya existe un estudiante con esa cédula."}
```

### 7. Cédula inválida (400)

Una cédula con menos de 11 dígitos también responde **400**:

```powershell
[IO.File]::WriteAllText($archivo, (@{ nombre = "Otra"; apellido = "Persona"; cedula = "12345" } | ConvertTo-Json -Compress))
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/cursos/$($curso.id)/estudiantes" -H "Authorization: Bearer $($loginAdmin.token)" -H "Content-Type: application/json" --data-binary "@$archivo"
```

```json
{"mensaje":"La cédula es obligatoria y debe tener 11 dígitos (con o sin guiones)."}
```

### 8. Listar los estudiantes del curso de demostración

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/cursos/1/estudiantes" -H "Authorization: Bearer $($loginAdmin.token)"
```

**Código esperado:** **200** con las cédulas ficticias de `docs/datos-demo.sql`:

```json
[{"id":2,"nombre":"Luis","apellido":"Gómez","cedula":"00000000002","cursoId":1},{"id":1,"nombre":"Ana","apellido":"Pérez","cedula":"00000000001","cursoId":1}]
```

### 9. Privacidad de la cédula

El listado del docente usa `EstudianteResumen`, que no incluye la cédula. Con el
token del docente (si hiciste el frente 4, su contraseña es `Docente456!`):

```powershell
$login = Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/login" -ContentType "application/json" -Body (@{ correo = "docente@ejemplo.com"; contrasena = "Docente123!" } | ConvertTo-Json)
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/docente/cursos/1/estudiantes" -H "Authorization: Bearer $($login.token)"
```

**Código esperado:** **200** sin ninguna propiedad de cédula:

```json
[{"id":2,"nombre":"Luis","apellido":"Gómez","cursoId":1},{"id":1,"nombre":"Ana","apellido":"Pérez","cursoId":1}]
```

El docente tampoco puede usar las rutas del Administrador: recibe **403**. Sin
token, la respuesta es **401**. En ambos casos el cuerpo queda vacío porque el
rechazo ocurre antes del controlador.

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/cursos" -H "Authorization: Bearer $($login.token)"
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/cursos"
```

## Asignaciones docentes (Administrador)

Esta sección supone que ya cargaste `docs/datos-demo.sql`. El Administrador asigna
un usuario del Core a una materia de un curso y puede listar todas las
asignaciones, con filtros opcionales. El titular puede ser un docente (`Estandar`)
o el propio **Administrador**, siempre con la cuenta activa: en ese caso también
puede usar `/api/docente`, `/api/docente/asistencias` y `/api/calificaciones`,
pero únicamente sobre sus asignaciones.

En un curso, cada materia tiene **un único docente**. Si otro usuario intenta
tomar la misma materia en el mismo curso, la API responde **409**. La regla es por
curso: la misma materia en otra sección puede tener otro titular. Además:

- El usuario debe existir en el Core, tener el rol `Estandar` o `Administrador` y
  la cuenta activa. Cualquier cuenta inactiva responde **400**.
- Las horas semanales son un entero entre **1 y 40**. La base solo exige que sean
  mayores que cero; el límite superior vive en `ReglasAsignacion`.
- Una materia técnica solo se asigna a un curso técnico. Si ambos tienen tipo
  técnico, deben coincidir; el tipo del curso es opcional.

Las rutas `api/asignaciones` exigen un token JWT y el rol `Administrador`: un token
de Estándar recibe **403** y una petición sin token, **401**. Los errores de negocio
responden con `{"mensaje":"..."}`, no con `ProblemDetails`.

### Preparar la sesión del Administrador

```powershell
$base = "http://localhost:5132"
$loginAdmin = Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/login" -ContentType "application/json" -Body (@{ correo = "admin@ejemplo.com"; contrasena = "Admin123!" } | ConvertTo-Json)
```

### 1. Asignar un docente a Programación

Con los datos de demostración, el docente es el usuario `2`, Programación es la
materia `2` y el curso técnico es el `1`:

```powershell
$cuerpo = [Text.Encoding]::UTF8.GetBytes((@{ usuarioId = 2; materiaId = 2; cursoId = 1; horasSemanales = 3 } | ConvertTo-Json))
$asignacion = Invoke-RestMethod -Method Post -Uri "$base/api/asignaciones" -Headers @{ Authorization = "Bearer $($loginAdmin.token)" } -ContentType "application/json; charset=utf-8" -Body $cuerpo
$asignacion | ConvertTo-Json -Compress
```

**Código esperado:** **201** con los datos del docente, la materia, el curso y el
año escolar. En una base limpia el id es `2` porque Matemática ya ocupa el `1`:

```json
{"id":2,"usuarioId":2,"docenteNombre":"Docente","docenteCorreo":"docente@ejemplo.com","materiaId":2,"materiaNombre":"Programación","cursoId":1,"grado":"1er Grado","seccion":"A","anioEscolarId":1,"anioEscolarNombre":"2026-2027","horasSemanales":3}
```

### 2. Repetir la asignación (409)

La materia ya tiene docente en ese curso, aunque se repita la petición:

```powershell
$archivo = Join-Path $env:TEMP "asignacion.json"
[IO.File]::WriteAllText($archivo, (@{ usuarioId = 2; materiaId = 2; cursoId = 1; horasSemanales = 3 } | ConvertTo-Json -Compress))
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/asignaciones" -H "Authorization: Bearer $($loginAdmin.token)" -H "Content-Type: application/json" --data-binary "@$archivo"
```

**Código esperado:** **409**:

```json
{"mensaje":"Esa materia ya tiene un docente asignado en este curso."}
```

### 3. Docente inexistente (404)

```powershell
[IO.File]::WriteAllText($archivo, (@{ usuarioId = 999; materiaId = 2; cursoId = 1; horasSemanales = 3 } | ConvertTo-Json -Compress))
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/asignaciones" -H "Authorization: Bearer $($loginAdmin.token)" -H "Content-Type: application/json" --data-binary "@$archivo"
```

**Código esperado:** **404**:

```json
{"mensaje":"El docente no existe."}
```

### 4. Cuenta inactiva (400)

El usuario `1` es el Administrador y sí puede recibir asignaciones; lo que se
rechaza es una cuenta inactiva. Se desactiva al usuario `2`, se intenta la
asignación y se reactiva al final:

```powershell
Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/2/desactivar" -Headers @{ Authorization = "Bearer $($loginAdmin.token)" }
[IO.File]::WriteAllText($archivo, (@{ usuarioId = 2; materiaId = 2; cursoId = 1; horasSemanales = 3 } | ConvertTo-Json -Compress))
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/asignaciones" -H "Authorization: Bearer $($loginAdmin.token)" -H "Content-Type: application/json" --data-binary "@$archivo"
Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/2/reactivar" -Headers @{ Authorization = "Bearer $($loginAdmin.token)" }
```

**Código esperado:** **400**:

```json
{"mensaje":"El usuario debe ser docente o Administrador con la cuenta activa."}
```

### 5. Horas fuera del rango (400)

Las horas se validan antes que la materia, el curso y el docente:

```powershell
[IO.File]::WriteAllText($archivo, (@{ usuarioId = 2; materiaId = 2; cursoId = 1; horasSemanales = 0 } | ConvertTo-Json -Compress))
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/asignaciones" -H "Authorization: Bearer $($loginAdmin.token)" -H "Content-Type: application/json" --data-binary "@$archivo"
```

**Código esperado:** **400**:

```json
{"mensaje":"Las horas semanales deben estar entre 1 y 40."}
```

### 6. Materia técnica en un curso no técnico (400)

Primero se crea un curso no técnico y luego se intenta asignarle Programación:

```powershell
$cuerpo = [Text.Encoding]::UTF8.GetBytes((@{ grado = "3er Grado"; seccion = "A"; esTecnico = $false; anioEscolarId = 1 } | ConvertTo-Json))
$cursoNoTecnico = Invoke-RestMethod -Method Post -Uri "$base/api/cursos" -Headers @{ Authorization = "Bearer $($loginAdmin.token)" } -ContentType "application/json; charset=utf-8" -Body $cuerpo
$cursoNoTecnico | ConvertTo-Json -Compress
```

Si el curso ya existe, usa su id en el siguiente paso. Luego:

```powershell
[IO.File]::WriteAllText($archivo, (@{ usuarioId = 2; materiaId = 2; cursoId = $cursoNoTecnico.id; horasSemanales = 3 } | ConvertTo-Json -Compress))
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/asignaciones" -H "Authorization: Bearer $($loginAdmin.token)" -H "Content-Type: application/json" --data-binary "@$archivo"
```

**Código esperado:** **400**:

```json
{"mensaje":"Una materia técnica solo puede asignarse a un curso técnico."}
```

### 7. Listar las asignaciones de un curso

El filtro `cursoId` es opcional; también se puede filtrar con `usuarioId` o combinar
ambos. Sin filtros se listan todas las asignaciones, ordenadas por nombre del año,
grado, sección y materia.

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/asignaciones?cursoId=1" -H "Authorization: Bearer $($loginAdmin.token)"
```

**Código esperado:** **200** con las dos asignaciones del curso de demostración:

```json
[{"id":1,"usuarioId":2,"docenteNombre":"Docente","docenteCorreo":"docente@ejemplo.com","materiaId":1,"materiaNombre":"Matemática","cursoId":1,"grado":"1er Grado","seccion":"A","anioEscolarId":1,"anioEscolarNombre":"2026-2027","horasSemanales":4},{"id":2,"usuarioId":2,"docenteNombre":"Docente","docenteCorreo":"docente@ejemplo.com","materiaId":2,"materiaNombre":"Programación","cursoId":1,"grado":"1er Grado","seccion":"A","anioEscolarId":1,"anioEscolarNombre":"2026-2027","horasSemanales":3}]
```

### 8. El docente no administra las asignaciones

Con el token del docente, su propia consulta sigue respondiendo **200** con
Matemática y Programación; la ruta del Administrador responde **403** y sin token,
**401**.

```powershell
$login = Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/login" -ContentType "application/json" -Body (@{ correo = "docente@ejemplo.com"; contrasena = "Docente123!" } | ConvertTo-Json)
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/docente/asignaciones" -H "Authorization: Bearer $($login.token)"
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/asignaciones" -H "Authorization: Bearer $($login.token)"
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/asignaciones"
```

Si hiciste el frente 4 (recuperación de contraseña), la contraseña del docente es `Docente456!`.

**Códigos esperados:** **200**, **403** y **401**. Los rechazos ocurren antes del
controlador, por lo que el cuerpo de las dos últimas respuestas queda vacío.

### 9. El Administrador como titular de una asignación

El usuario `1` (`admin@ejemplo.com`) puede recibir asignaciones. Como las dos
materias del curso `1` ya están asignadas, se crea un curso libre y se le asigna
Matemática; con su token, `GET /api/docente/asignaciones` responde **200** con
solo esa asignación:

```powershell
$cursoAdmin = Invoke-RestMethod -Method Post -Uri "$base/api/cursos" -Headers @{ Authorization = "Bearer $($loginAdmin.token)" } -ContentType "application/json; charset=utf-8" -Body ([Text.Encoding]::UTF8.GetBytes((@{ grado = "2do Grado"; seccion = "A"; esTecnico = $false; tipoTecnico = $null; anioEscolarId = 1 } | ConvertTo-Json)))
$asignacionAdmin = Invoke-RestMethod -Method Post -Uri "$base/api/asignaciones" -Headers @{ Authorization = "Bearer $($loginAdmin.token)" } -ContentType "application/json; charset=utf-8" -Body ([Text.Encoding]::UTF8.GetBytes((@{ usuarioId = 1; materiaId = 1; cursoId = $cursoAdmin.id; horasSemanales = 4 } | ConvertTo-Json)))
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/docente/asignaciones" -H "Authorization: Bearer $($loginAdmin.token)"
```

**Códigos esperados:** **201** al crear el curso y la asignación, y **200** en la
consulta, con una sola asignación cuyo `usuarioId` es `1`. Las mismas reglas de
titularidad se aplican a `/api/docente/asistencias` y `/api/calificaciones`: el
Administrador no ve ni opera sobre las asignaciones de otros usuarios.

### 10. Advertencia de mínimo por RA

Cuando un RA tiene `puntajeMinimo` y la nota queda por debajo, la respuesta de
`POST /api/calificaciones` o de `PATCH /api/calificaciones/{id}/puntaje` incluye
un campo `advertencia`. La nota se guarda igual: la advertencia **no bloquea**, no
cambia el estado ni el acumulado. Sin mínimo no hay advertencia, y las notas de
periodo nunca la llevan (`GET /api/calificaciones/mias` devuelve `advertencia`
en `null`).

En este punto del README el docente ya tiene Programación asignada desde el
apartado 1, y las notas registradas antes son de Matemática (materia `1`), así
que no hay duplicado ni nota anterior que bloquee este registro. Con
`docs/datos-demo.sql`, Ana Pérez es la estudiante `1`, Programación es la materia
`2` y el año escolar activo es el `1`. Al ser el RA1, no requiere que esté
publicada una nota previa. Si hiciste el frente 4, la contraseña del docente es
`Docente456!`:

```powershell
$loginDocente = Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/login" `
  -ContentType "application/json" `
  -Body (@{ correo = "docente@ejemplo.com"; contrasena = "Docente456!" } | ConvertTo-Json)
$docente = @{ Authorization = "Bearer $($loginDocente.token)" }

$raBajo = @{
    estudianteId     = 1
    materiaId        = 2
    anioEscolarId    = 1
    tipoEvaluacion   = "RA"
    periodo          = $null
    numeroRa         = 1
    puntajeObtenido  = 60
} | ConvertTo-Json

$archivo = Join-Path $env:TEMP "minimo-ra.json"
[IO.File]::WriteAllText($archivo, $raBajo)
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/calificaciones" -H "Authorization: Bearer $($loginDocente.token)" -H "Content-Type: application/json" --data-binary "@$archivo"
```

**Código esperado:** **201** con la calificación en `Borrador` y esta
advertencia (el `id` y `fechaCreacion` dependen de tu base; la fecha va en UTC
con `Z`, RD-11):

```json
{"id":5,"estudianteId":1,"materiaId":2,"anioEscolarId":1,"tipoEvaluacion":"RA","periodo":null,"numeroRA":1,"puntajeObtenido":60,"puntajeRecuperacion":null,"estado":"Borrador","fechaCreacion":"2026-11-27T18:00:00Z","advertencia":"La nota del RA1 está por debajo del mínimo de 70 puntos."}
```

Si se envía, publica y corrige esa nota a 60 (con el permiso aprobado en
[6. Corregir puntaje](#6-corregir-puntaje)), `PATCH /api/calificaciones/{id}/puntaje`
responde **200** con la misma advertencia y `estado = "Publicada"`. Registrar
70 o más no produce advertencia.

## Asistencia (Docente)

Requisito previo: haber cargado `docs/datos-demo.sql` y tener activo el año
escolar `2026-2027` (id `1`); la sección "Años escolares" termina reactivando
ese año. En una base limpia la asignación `1` es Matemática en 1er Grado A, Ana
Pérez es la estudiante `1` y Luis Gómez el `2`.

Cada lista corresponde a una asignación (materia + curso) y una fecha. Los
estados válidos son `Presente`, `Ausente`, `Tardanza` y `Excusa`, con una
observación opcional. La lista se guarda completa y se puede corregir cualquier
día del año escolar activo; no se admiten fechas futuras ni fechas fuera del
año activo. "Hoy" se calcula con la fecha UTC del servidor. El docente no ve
cédulas: la lista solo devuelve nombre y apellido.

Las rutas `api/docente/asistencias` exigen un token JWT de un usuario `Estandar`
o `Administrador`: un Administrador titular ve y guarda solo la lista de sus
propias asignaciones, y una petición sin token recibe **401**. Los errores de
negocio responden con `{"mensaje":"..."}`.

### Preparar la sesión del docente

```powershell
$base = "http://localhost:5132"
$login = Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/login" -ContentType "application/json" -Body (@{ correo = "docente@ejemplo.com"; contrasena = "Docente123!" } | ConvertTo-Json)
```

Si hiciste el frente 4 (recuperación de contraseña), usa `Docente456!`.

### 1. Obtener la lista del 2026-11-02

La fecha no tiene una lista guardada; por eso todos los estados son `null` y
`guardada` es `false`. El orden es por apellido y nombre.

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/docente/asistencias?asignacionId=1&fecha=2026-11-02" -H "Authorization: Bearer $($login.token)"
```

**Código esperado:** **200**:

```json
{"asignacionId":1,"materiaNombre":"Matemática","grado":"1er Grado","seccion":"A","fecha":"2026-11-02","guardada":false,"editadaEn":null,"registros":[{"estudianteId":2,"nombre":"Luis","apellido":"Gómez","estado":null,"observacion":null},{"estudianteId":1,"nombre":"Ana","apellido":"Pérez","estado":null,"observacion":null}]}
```

### 2. Guardar la lista completa

Ana queda `Presente` y Luis `Ausente` con la observación `Sin aviso`. Se envía
como bytes UTF-8 porque las observaciones pueden llevar tildes.

```powershell
$cuerpo = [Text.Encoding]::UTF8.GetBytes((@{
    asignacionId = 1
    fecha = "2026-11-02"
    registros = @(
        @{ estudianteId = 1; estado = "Presente"; observacion = $null }
        @{ estudianteId = 2; estado = "Ausente"; observacion = "Sin aviso" }
    )
} | ConvertTo-Json -Compress -Depth 5))
$lista = Invoke-RestMethod -Method Put -Uri "$base/api/docente/asistencias" -Headers @{ Authorization = "Bearer $($login.token)" } -ContentType "application/json; charset=utf-8" -Body $cuerpo
$lista | ConvertTo-Json -Compress -Depth 5
```

**Código esperado:** **200** con `guardada` en `true`:

```json
{"asignacionId":1,"materiaNombre":"Matemática","grado":"1er Grado","seccion":"A","fecha":"2026-11-02","guardada":true,"editadaEn":null,"registros":[{"estudianteId":2,"nombre":"Luis","apellido":"Gómez","estado":"Ausente","observacion":"Sin aviso"},{"estudianteId":1,"nombre":"Ana","apellido":"Pérez","estado":"Presente","observacion":null}]}
```

### 3. Corregir la lista del mismo día

La lista se reemplaza completa; no se crea una segunda fila para la misma
asignación, estudiante y fecha. Luis pasa a `Tardanza`:

```powershell
$cuerpo = [Text.Encoding]::UTF8.GetBytes((@{
    asignacionId = 1
    fecha = "2026-11-02"
    registros = @(
        @{ estudianteId = 1; estado = "Presente"; observacion = $null }
        @{ estudianteId = 2; estado = "Tardanza"; observacion = "Llegó a las 8:20" }
    )
} | ConvertTo-Json -Compress -Depth 5))
$lista = Invoke-RestMethod -Method Put -Uri "$base/api/docente/asistencias" -Headers @{ Authorization = "Bearer $($login.token)" } -ContentType "application/json; charset=utf-8" -Body $cuerpo
$lista | ConvertTo-Json -Compress -Depth 5
```

**Código esperado:** **200**:

```json
{"asignacionId":1,"materiaNombre":"Matemática","grado":"1er Grado","seccion":"A","fecha":"2026-11-02","guardada":true,"editadaEn":"2026-11-27T23:59:00Z","registros":[{"estudianteId":2,"nombre":"Luis","apellido":"Gómez","estado":"Tardanza","observacion":"Llegó a las 8:20"},{"estudianteId":1,"nombre":"Ana","apellido":"Pérez","estado":"Presente","observacion":null}]}
```

`editadaEn` del ejemplo (`2026-11-27T23:59:00Z`) es solo un valor ilustrativo:
la hora real será la del momento en que se ejecute el paso 3, en UTC y terminada
en `Z`. El primer guardado no corrige nada y la deja en `null`.

### 4. Obtener la lista corregida

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/docente/asistencias?asignacionId=1&fecha=2026-11-02" -H "Authorization: Bearer $($login.token)"
```

**Código esperado:** **200** con los estados y observaciones corregidos:

```json
{"asignacionId":1,"materiaNombre":"Matemática","grado":"1er Grado","seccion":"A","fecha":"2026-11-02","guardada":true,"editadaEn":"2026-11-27T23:59:00Z","registros":[{"estudianteId":2,"nombre":"Luis","apellido":"Gómez","estado":"Tardanza","observacion":"Llegó a las 8:20"},{"estudianteId":1,"nombre":"Ana","apellido":"Pérez","estado":"Presente","observacion":null}]}
```

`editadaEn` del ejemplo (`2026-11-27T23:59:00Z`) es solo un valor ilustrativo:
la hora real será la del momento en que se ejecute el paso 3, en UTC y terminada
en `Z`, y corresponde a la corrección más reciente.

### 5. Lista incompleta (400)

Solo se envía Ana; falta Luis:

```powershell
$archivo = Join-Path $env:TEMP "asistencia.json"
[IO.File]::WriteAllText($archivo, (@{
    asignacionId = 1
    fecha = "2026-11-02"
    registros = @(
        @{ estudianteId = 1; estado = "Presente"; observacion = $null }
    )
} | ConvertTo-Json -Compress -Depth 5))
curl.exe -s -w "`nHTTP %{http_code}`n" -X PUT "$base/api/docente/asistencias" -H "Authorization: Bearer $($login.token)" -H "Content-Type: application/json" --data-binary "@$archivo"
```

**Código esperado:** **400**:

```json
{"mensaje":"La lista debe incluir a todos los estudiantes del curso (faltan 1)."}
```

### 6. Estado no válido (400)

`Enfermo` no es uno de los cuatro estados admitidos:

```powershell
[IO.File]::WriteAllText($archivo, (@{
    asignacionId = 1
    fecha = "2026-11-02"
    registros = @(
        @{ estudianteId = 1; estado = "Presente"; observacion = $null }
        @{ estudianteId = 2; estado = "Enfermo"; observacion = $null }
    )
} | ConvertTo-Json -Compress -Depth 5))
curl.exe -s -w "`nHTTP %{http_code}`n" -X PUT "$base/api/docente/asistencias" -H "Authorization: Bearer $($login.token)" -H "Content-Type: application/json" --data-binary "@$archivo"
```

**Código esperado:** **400**:

```json
{"mensaje":"El estado debe ser Presente, Ausente, Tardanza o Excusa."}
```

### 7. Fecha futura (400)

La fecha de "hoy" se calcula en UTC; `2099-01-05` siempre está en el futuro:

```powershell
[IO.File]::WriteAllText($archivo, (@{
    asignacionId = 1
    fecha = "2099-01-05"
    registros = @(
        @{ estudianteId = 1; estado = "Presente"; observacion = $null }
        @{ estudianteId = 2; estado = "Presente"; observacion = $null }
    )
} | ConvertTo-Json -Compress -Depth 5))
curl.exe -s -w "`nHTTP %{http_code}`n" -X PUT "$base/api/docente/asistencias" -H "Authorization: Bearer $($login.token)" -H "Content-Type: application/json" --data-binary "@$archivo"
```

**Código esperado:** **400**:

```json
{"mensaje":"No se puede pasar lista de una fecha futura."}
```

### 8. Asignación inexistente (404)

```powershell
[IO.File]::WriteAllText($archivo, (@{
    asignacionId = 999
    fecha = "2026-11-02"
    registros = @(
        @{ estudianteId = 1; estado = "Presente"; observacion = $null }
        @{ estudianteId = 2; estado = "Presente"; observacion = $null }
    )
} | ConvertTo-Json -Compress -Depth 5))
curl.exe -s -w "`nHTTP %{http_code}`n" -X PUT "$base/api/docente/asistencias" -H "Authorization: Bearer $($login.token)" -H "Content-Type: application/json" --data-binary "@$archivo"
```

**Código esperado:** **404**:

```json
{"mensaje":"La asignación no existe."}
```

### 9. Administrador, titularidad y peticiones sin sesión

```powershell
$loginAdmin = Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/login" -ContentType "application/json" -Body (@{ correo = "admin@ejemplo.com"; contrasena = "Admin123!" } | ConvertTo-Json)
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/docente/asistencias?asignacionId=1&fecha=2026-11-02" -H "Authorization: Bearer $($loginAdmin.token)"
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/docente/asistencias?asignacionId=1&fecha=2026-11-02"
```

**Códigos esperados:** **403** con el token del Administrador para la asignación
`1`, que pertenece al docente (el servicio responde
`{"mensaje":"No eres el docente de esta asignación."}`), y **401** sin token (el
cuerpo queda vacío). Si se usa la asignación propia creada en la sección anterior
de asignaciones, el Administrador obtiene **200**. El rechazo por titularidad no
depende del rol.

## Notificaciones

Las notificaciones son avisos internos con bandeja por usuario. Estos son los
eventos que las generan:

| Evento | Destinatario | Tipo y título |
|---|---|---|
| `POST /api/permisos` (crear una solicitud) | todos los Administradores **activos** | `SolicitudCreada` — «Nueva solicitud de permiso». El mensaje nombra el tipo de permiso y al solicitante. |
| `POST /api/permisos/{id}/aprobar` | el solicitante | `SolicitudAprobada` — «Solicitud de permiso aprobada». |
| `POST /api/permisos/{id}/rechazar` | el solicitante | `SolicitudRechazada` — «Solicitud de permiso rechazada». El mensaje incluye el motivo exacto del rechazo. |
| `POST /api/asignaciones` (crear una asignación docente) | el docente asignado | `AsignacionCreada` — «Nueva asignación docente». El mensaje nombra la materia, el grado, la sección y las horas semanales. |

Cada notificación se guarda en la bandeja interna y, si el destinatario tiene
el correo activado (lo está por defecto), además se encola un correo: el
`titulo` es el asunto y el `mensaje` es el cuerpo. La preferencia
`correoActivo` afecta solo a las notificaciones; **no** afecta a los correos de
cuenta (activación y recuperación), que se encolan igual.

Si no hay Administradores activos, la solicitud se crea igual (**201**) y no
se notifica a nadie. Crear, aprobar o rechazar una solicitud, así como sus
notificaciones y sus correos, se guardan en una sola unidad de trabajo del
Core: si el guardado falla, no queda ninguno de ellos. La asignación es la
excepción documentada: se guarda primero en la base del negocio y después se
notifica; si la notificación falla, la asignación queda creada y el fallo se
registra en el log.

Todas las rutas de esta sección exigen sesión válida: sin token → **401**. Los
errores de negocio responden con `{"mensaje":"..."}`, sin trazas ni consultas
(RD-08). Las fechas y horas de las respuestas nuevas van en UTC con `Z`
(RD-11).

### Preparar la sesión

```powershell
$base = "http://localhost:5132"
$login = Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/login" -ContentType "application/json" -Body (@{ correo = "docente@ejemplo.com"; contrasena = "Docente456!" } | ConvertTo-Json)
$tokDoc = $login.token
$docente = @{ Authorization = "Bearer $tokDoc" }

$loginAdmin = Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/login" -ContentType "application/json" -Body (@{ correo = "admin@ejemplo.com"; contrasena = "Admin123!" } | ConvertTo-Json)
$tokAdmin = $loginAdmin.token
$admin = @{ Authorization = "Bearer $tokAdmin" }
```

Si no hiciste el frente 4, la contraseña del docente sigue siendo `Docente123!`.

> En PowerShell 5.1, guarda **siempre** el resultado de una lista en una
> variable antes de contarla o filtrarla: `@(Invoke-RestMethod ...).Count`
> devuelve `1` aunque la lista tenga más elementos.

### Provocar los eventos y consultar la bandeja

El docente crea una solicitud y el Administrador consulta su bandeja:

```powershell
$sol = Invoke-RestMethod -Method Post -Uri "$base/api/permisos" -Headers $docente -ContentType "application/json" -Body (@{ tipoPermiso = "acceso-reportes" } | ConvertTo-Json)

$n = Invoke-RestMethod "$base/api/notificaciones" -Headers $admin
$n.Count
$n | Format-List
```

La creación responde **201** y cada Administrador activo recibe exactamente
una notificación `SolicitudCreada` sin leer. Ni el Administrador desactivado
ni ningún Estándar (consultando con su propio token) la ven.

Aprobar y rechazar notifican al solicitante, y solo a él:

```powershell
$solAprobar = Invoke-RestMethod -Method Post -Uri "$base/api/permisos" -Headers $docente -ContentType "application/json" -Body (@{ tipoPermiso = "corregir-calificacion" } | ConvertTo-Json)
Invoke-RestMethod -Method Post -Uri "$base/api/permisos/$($solAprobar.id)/aprobar" -Headers $admin

$solRechazar = Invoke-RestMethod -Method Post -Uri "$base/api/permisos" -Headers $docente -ContentType "application/json" -Body (@{ tipoPermiso = "acceso-reportes" } | ConvertTo-Json)
Invoke-RestMethod -Method Post -Uri "$base/api/permisos/$($solRechazar.id)/rechazar" -Headers $admin -ContentType "application/json" -Body (@{ motivo = "No corresponde al cargo." } | ConvertTo-Json)

$nDoc = Invoke-RestMethod "$base/api/notificaciones" -Headers $docente
$nDoc.Count
$nDoc | Format-List
```

Aprobar y rechazar responden **200**; rechazar sin motivo responde **400** con
`{"mensaje":"El rechazo requiere un motivo."}`. En la bandeja del docente
aparecen `SolicitudAprobada` y `SolicitudRechazada`, esta última con el motivo
en el mensaje.

Crear una asignación notifica al docente asignado (usa los ids de
`docs/datos-demo.sql`). Si ya creaste esa asignación en la sección
[Asignaciones docentes](#asignaciones-docentes-administrador), repetir el
`POST` responde **409** y no genera otra notificación: la notificación
`AsignacionCreada` se generó cuando la asignación se creó por primera vez.
En ese caso, busca esa notificación en la bandeja del docente con el
`Where-Object` de abajo, sin necesidad de repetir el `POST`. Si todavía no
la creaste, ejecuta el `POST` y después la consulta:

```powershell
$cuerpoAsignacion = [Text.Encoding]::UTF8.GetBytes((@{ usuarioId = 2; materiaId = 2; cursoId = 1; horasSemanales = 3 } | ConvertTo-Json))
$asignacion = Invoke-RestMethod -Method Post -Uri "$base/api/asignaciones" -Headers $admin -ContentType "application/json; charset=utf-8" -Body $cuerpoAsignacion
```

```powershell
$nDoc = Invoke-RestMethod "$base/api/notificaciones" -Headers $docente
$nDoc | Where-Object { $_.tipo -eq "AsignacionCreada" } | Format-List
```

Cada fila de la bandeja tiene `id`, `tipo`, `titulo`, `mensaje`, `leida`,
`fechaCreacion` y `fechaLectura`. Solo se devuelven las notificaciones del
usuario autenticado, de la más reciente a la más antigua.

### Marcar como leída

```powershell
$id = $nDoc[0].id
Invoke-RestMethod -Method Post -Uri "$base/api/notificaciones/$id/leida" -Headers $docente
```

Responde **200** con la notificación en `leida = true` y `fechaLectura`
registrada en UTC. Marcarla otra vez responde **200** sin cambiar la primera
fecha de lectura. Una notificación ajena o un id inexistente responden **404**
con el mismo mensaje; usa `curl.exe` para ver el código y el cuerpo, porque
`Invoke-RestMethod` lanza excepción en respuestas no-2xx:

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/notificaciones/999999/leida" -H "Authorization: Bearer $tokDoc"
```

```json
{"mensaje":"La notificación no existe."}
```

### Preferencia de correo

```powershell
Invoke-RestMethod -Method Get -Uri "$base/api/notificaciones/preferencias" -Headers $docente
```

Devuelve `{"correoActivo":true}` si el usuario nunca cambió la preferencia.
Para desactivar los correos de notificación, envía el cuerpo desde un archivo
con `curl.exe` y `--data-binary "@archivo"`. No pases el JSON directo en la
línea: PowerShell 5.1 quita las comillas dobles al pasar argumentos a
`curl.exe` y la API recibiría un JSON inválido.

```powershell
$archivoPref = Join-Path $env:TEMP "preferencia.json"
[IO.File]::WriteAllText($archivoPref, '{"correoActivo":false}')
curl.exe -s -w "`nHTTP %{http_code}`n" -X PUT "$base/api/notificaciones/preferencias" -H "Authorization: Bearer $tokDoc" -H "Content-Type: application/json" --data-binary "@$archivoPref"
```

Responde **200** con `{"correoActivo":false}`. Sin el campo responde **400**:

```powershell
[IO.File]::WriteAllText($archivoPref, '{"otro":true}')
curl.exe -s -w "`nHTTP %{http_code}`n" -X PUT "$base/api/notificaciones/preferencias" -H "Authorization: Bearer $tokDoc" -H "Content-Type: application/json" --data-binary "@$archivoPref"
```

```json
{"mensaje":"correoActivo es obligatorio."}
```

Para comprobar que no se encoló ningún correo, cuenta los correos al
destinatario antes y después de provocar una notificación con la preferencia
desactivada. Guarda primero la lista en una variable: en PowerShell 5.1 no se
puede filtrar directamente la salida de `Invoke-RestMethod`.

```powershell
$correos = Invoke-RestMethod "$base/api/correos" -Headers $admin
$antes = @($correos | Where-Object { $_.destinatario -eq "docente@ejemplo.com" }).Count

$solPrueba = Invoke-RestMethod -Method Post -Uri "$base/api/permisos" -Headers $docente -ContentType "application/json" -Body (@{ tipoPermiso = "acceso-reportes" } | ConvertTo-Json)
Invoke-RestMethod -Method Post -Uri "$base/api/permisos/$($solPrueba.id)/aprobar" -Headers $admin

$nDoc = Invoke-RestMethod "$base/api/notificaciones" -Headers $docente
$nDoc | Where-Object { $_.tipo -eq "SolicitudAprobada" } | Format-List

$correos = Invoke-RestMethod "$base/api/correos" -Headers $admin
$despues = @($correos | Where-Object { $_.destinatario -eq "docente@ejemplo.com" }).Count
$antes
$despues
```

`$antes` y `$despues` deben ser iguales: la bandeja del docente recibió
`SolicitudAprobada`, pero no se encoló un correo nuevo para esa notificación.
La comparación se hace sobre las filas de la cola, así que no hay que esperar a
la pasada del servicio `correos`.

Con el correo desactivado, la bandeja sigue recibiendo notificaciones pero no
se encolan correos para ellas; al volver a `true`, las siguientes sí se
encolan. Pedir una recuperación de contraseña con el correo desactivado sigue
encolando el correo de cuenta.

### Cola de correos

Los correos de cuenta y los de las notificaciones anteriores no se envían
dentro de la operación que los origina: se encolan en `core.CorreosEnCola`. El
servicio `correos` de Compose ejecuta `dotnet Tams.Api.dll procesar-correos` en
un bucle y repite la pasada cada **15 segundos** (compruébalo en
`docker-compose.yml`). Es un proceso independiente de la petición HTTP que
encoló el correo. Para ejecutar una pasada a mano en el contenedor, repite el
mismo comando dos veces seguidas:

```powershell
docker compose exec correos dotnet Tams.Api.dll procesar-correos
docker compose exec correos dotnet Tams.Api.dll procesar-correos
```

Antes de la línea final aparecen líneas de log de la base de datos
(`info: Microsoft.EntityFrameworkCore.Database.Command… Executed DbCommand…`
y `SELECT … FROM [core].[CorreosEnCola] … WHERE [c].[Estado] = N'Pendiente'`):
es la consulta de los pendientes. La línea que importa es la última,
**«Procesador de correos terminado: …»**.

Como el servicio `correos` ya procesa la cola cada 15 segundos, lo habitual es
que las dos pasadas manuales muestren **0 correo(s) enviado(s), 0 correo(s)
fallido(s).** (resultado verificado), lo que confirma que nada se envía dos
veces. Con los números de cada pasada, esa línea tiene este formato:

```text
Procesador de correos terminado: N correo(s) enviado(s), M correo(s) fallido(s).
```

El comando termina con código `1` si hubo fallos y con `0` si no los hubo,
pero **ya recorrió todos los pendientes**: un fallo no detiene la pasada. En
local, la misma pasada se ejecuta con `dotnet run -- procesar-correos` desde
`src\Tams.Api`.

**Máximo de intentos: 3** (`ReglasColaCorreos.MaximoIntentos`). Cada intento
suma `1` a `intentos`. Si falla, se guarda el último error como «TipoDeExcepcion:
mensaje» (tipo y mensaje, sin traza, recortado a 500 caracteres), se registra
`fechaUltimoIntento` y el correo vuelve a `Pendiente`. Al tercer fallo queda
`Fallido` y no se vuelve a intentar. Un fallo no detiene el procesamiento de
los demás correos de la pasada.

#### Provocar un fallo de envío

Estos comandos solo modifican el `.env` del clon local (nunca versiones
credenciales). Cambian el SMTP por un host que no existe:

```powershell
$t = [IO.File]::ReadAllText((Resolve-Path .env))
$t = $t -replace '(?m)^TAMS_SMTP_HOST=.*$', 'TAMS_SMTP_HOST=smtp.no-existe.invalid' -replace '(?m)^TAMS_SMTP_PORT=.*$', 'TAMS_SMTP_PORT=587' -replace '(?m)^TAMS_SMTP_USUARIO=.*$', 'TAMS_SMTP_USUARIO=prueba' -replace '(?m)^TAMS_SMTP_CONTRASENA=.*$', 'TAMS_SMTP_CONTRASENA=prueba' -replace '(?m)^TAMS_SMTP_REMITENTE=.*$', 'TAMS_SMTP_REMITENTE=tams@ejemplo.com'
[IO.File]::WriteAllText((Resolve-Path .env), $t, (New-Object System.Text.UTF8Encoding($false)))
docker compose up -d
```

Crea una solicitud como en el apartado anterior (o pide una recuperación),
espera unas tres pasadas (~50 segundos) y consulta la cola. El comando manual
devolverá código `1` mientras haya fallos. Para restaurar el archivo de
ejemplo y volver al modo sin SMTP:

```powershell
Copy-Item .env.example .env -Force
docker compose up -d
```

#### Consultar la cola (Administrador)

```powershell
$correos = Invoke-RestMethod "$base/api/correos" -Headers $admin
$correos.Count
$correos | Format-List

$fallidos = Invoke-RestMethod "$base/api/correos?estado=Fallido" -Headers $admin
$fallidos | Format-List
```

Los estados admitidos en el filtro son `Pendiente`, `Enviando`, `Enviado` y
`Fallido`; otro valor responde **400**. Un número (`0`) o una combinación con
comas (`Pendiente,Enviado`) responde **400**. Cada fila trae `id`, `destinatario`,
`asunto`, `estado`, `intentos`, `fechaCreacion`, `fechaUltimoIntento`,
`fechaEnvio` y `ultimoError`; **no** incluye el cuerpo del correo, que puede
contener enlaces o códigos. Un token Estándar recibe **403** y una petición sin
token, **401**. Comprueba los tres rechazos con `curl.exe`:

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/correos?estado=Perdido" -H "Authorization: Bearer $tokAdmin"
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/correos" -H "Authorization: Bearer $tokDoc"
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/correos"
```

**Códigos esperados:** **400**, **403** y **401**, en ese orden. El primero
devuelve este cuerpo:

```json
{"mensaje":"El estado indicado no es válido. Valores permitidos: Pendiente, Enviando, Enviado, Fallido."}
```

En el **403** y el **401** el cuerpo va vacío: el rechazo ocurre antes del
controlador.

Resultado observado en la verificación con SMTP inexistente: `estado` =
`Fallido`, `intentos` = `3`, `ultimoError` = «SocketException: Name or service
not known» y `fechaEnvio` sin valor.

**Limitación conocida:** si el proceso se cae entre el envío y el marcado, el
correo queda en `Enviando` y no se recupera solo; haría falta un tiempo de
espera que el enunciado no pide.

## Reportes

Cada reporte responde una pregunta concreta:

- `GET /api/reportes/solicitudes-permiso` → «¿cuántas solicitudes de permiso
  hubo por mes y estado?». Devuelve una fila por combinación de mes (`AAAA-MM`,
  según la fecha de creación en UTC), `estado` y `cantidad`; no el listado de
  solicitudes. La agrupación la hace la base de datos (`GROUP BY`).
- `GET /api/reportes/asistencia` → «¿qué porcentaje de asistencia tiene cada
  estudiante en cada materia?». Devuelve `materiaNombre`, `grado`, `seccion`,
  `nombre`, `apellido`, `presentes`, `tardanzas`, `ausencias`, `excusas`,
  `total` y `porcentajeAsistencia` = (presentes + tardanzas) / total × 100,
  redondeado a 2 decimales. No incluye la cédula del estudiante. Los conteos
  los agrupa la base de datos y el porcentaje se calcula sobre esas filas.

### Reglas del rango

- `desde` y `hasta` son obligatorios y van en formato `AAAA-MM-DD`.
- **Ambos extremos están incluidos**: se cuenta todo el día `hasta`, con
  cualquier hora.
- Un rango sin datos responde **200** con una lista vacía.
- Una fecha extrema con formato válido (por ejemplo `hasta=9999-12-31`)
  responde **200**.
- Sin token → **401**. Errores de entrada → **400** con `{"mensaje":"..."}`:
  - Falta un extremo: `{"mensaje":"hasta es obligatorio con formato AAAA-MM-DD."}`
    (o el mensaje equivalente para `desde`).
  - Formato inválido: `{"mensaje":"desde debe tener el formato AAAA-MM-DD."}`
    (o el equivalente para `hasta`).
  - `desde` posterior a `hasta`:
    `{"mensaje":"desde no puede ser posterior a hasta."}`

Estos errores se provocan con `curl.exe`. `$base` y `$tokAdmin` se definen en
[Notificaciones](#notificaciones), en «Preparar la sesión»:

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/reportes/solicitudes-permiso?desde=2026-10-01" -H "Authorization: Bearer $tokAdmin"
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/reportes/solicitudes-permiso?desde=2026-9-1&hasta=2026-10-31" -H "Authorization: Bearer $tokAdmin"
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/reportes/solicitudes-permiso?desde=2026-11-30&hasta=2026-09-01" -H "Authorization: Bearer $tokAdmin"
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/reportes/solicitudes-permiso?desde=2026-10-01&hasta=2026-10-31"
```

**Códigos esperados:** **400** para los tres primeros, en este orden, con
estos cuerpos:

```json
{"mensaje":"hasta es obligatorio con formato AAAA-MM-DD."}
```

```json
{"mensaje":"desde debe tener el formato AAAA-MM-DD."}
```

```json
{"mensaje":"desde no puede ser posterior a hasta."}
```

La última llamada, sin token, responde **401** con el cuerpo vacío.

### Rol de quien consulta

Cualquier usuario autenticado puede llamar a estos dos endpoints. El
**Administrador** ve todo en ambos. Un **Estándar** solo ve sus propias
solicitudes en el reporte del Core; un **docente** (que es Estándar) solo ve
sus propias asignaciones en el reporte de asistencia. El filtro lo aplican los
servicios, no el controlador.

### Consultar los dos reportes

Reutiliza `$base`, `$admin`, `$docente`, `$tokAdmin` y `$tokDoc` de la sección
[Notificaciones](#notificaciones). `FechaCreacion` se guarda en UTC: las
solicitudes tienen la fecha del día en que se crean, así que unas fechas fijas
de noviembre dejarían los dos rangos vacíos. Calcula la fecha de hoy en UTC
(después de las 20:00 en Santo Domingo ya es el día siguiente en UTC) y
consulta dos rangos distintos para comparar:

```powershell
$hoy = (Get-Date).ToUniversalTime().ToString("yyyy-MM-dd")

$r1 = Invoke-RestMethod "$base/api/reportes/solicitudes-permiso?desde=2026-01-01&hasta=$hoy" -Headers $admin
$r1 | Format-List

$r2 = Invoke-RestMethod "$base/api/reportes/solicitudes-permiso?desde=2026-01-01&hasta=2026-01-31" -Headers $admin
$r2 | Format-List
```

El primer rango incluye las solicitudes creadas en la sección
[Notificaciones](#notificaciones): devuelve filas agrupadas por mes y estado,
con su `cantidad`. El segundo es anterior a esa creación y devuelve una lista
vacía. Como el Estándar solo cuenta sus propias solicitudes (RF-REP-04), la
misma consulta del primer rango con `$docente` muestra solo las solicitudes del
docente:

```powershell
$r1Docente = Invoke-RestMethod "$base/api/reportes/solicitudes-permiso?desde=2026-01-01&hasta=$hoy" -Headers $docente
$r1Docente | Format-List
```

Para el reporte de asistencia necesitas listas guardadas con el
[PUT de pasar lista](#2-guardar-la-lista-completa) de la sección
[Asistencia (Docente)](#asistencia-docente). Usa `$docente` también para
guardarlas, para que quien pasa lista y quien consulta sea el mismo usuario.
La asignación es la `1` de `docs/datos-demo.sql` (Matemática en 1er Grado A) y
los estudiantes son Ana Pérez (`1`) y Luis Gómez (`2`). Si esas fechas ya
tenían listas, cada `PUT` las corrige sin duplicar filas. Las fechas son
pasadas y fijas, así que los comandos sirven siempre.

El 2 de noviembre de 2026: Ana `Presente`, Luis `Ausente`.

```powershell
$cuerpo = [Text.Encoding]::UTF8.GetBytes((@{
    asignacionId = 1
    fecha = "2026-11-02"
    registros = @(
        @{ estudianteId = 1; estado = "Presente"; observacion = $null }
        @{ estudianteId = 2; estado = "Ausente"; observacion = $null }
    )
} | ConvertTo-Json -Compress -Depth 5))
$lista = Invoke-RestMethod -Method Put -Uri "$base/api/docente/asistencias" -Headers $docente -ContentType "application/json; charset=utf-8" -Body $cuerpo
$lista | ConvertTo-Json -Compress -Depth 5
```

El 3 de noviembre de 2026: Ana `Tardanza`, Luis `Presente`.

```powershell
$cuerpo = [Text.Encoding]::UTF8.GetBytes((@{
    asignacionId = 1
    fecha = "2026-11-03"
    registros = @(
        @{ estudianteId = 1; estado = "Tardanza"; observacion = $null }
        @{ estudianteId = 2; estado = "Presente"; observacion = $null }
    )
} | ConvertTo-Json -Compress -Depth 5))
$lista = Invoke-RestMethod -Method Put -Uri "$base/api/docente/asistencias" -Headers $docente -ContentType "application/json; charset=utf-8" -Body $cuerpo
$lista | ConvertTo-Json -Compress -Depth 5
```

El 4 de noviembre de 2026: Ana `Presente`, Luis `Excusa`.

```powershell
$cuerpo = [Text.Encoding]::UTF8.GetBytes((@{
    asignacionId = 1
    fecha = "2026-11-04"
    registros = @(
        @{ estudianteId = 1; estado = "Presente"; observacion = $null }
        @{ estudianteId = 2; estado = "Excusa"; observacion = $null }
    )
} | ConvertTo-Json -Compress -Depth 5))
$lista = Invoke-RestMethod -Method Put -Uri "$base/api/docente/asistencias" -Headers $docente -ContentType "application/json; charset=utf-8" -Body $cuerpo
$lista | ConvertTo-Json -Compress -Depth 5
```

Con el mismo `$docente`, consulta los dos rangos:

```powershell
$a1 = Invoke-RestMethod "$base/api/reportes/asistencia?desde=2026-11-01&hasta=2026-11-04" -Headers $docente
$a1 | Format-List

$a2 = Invoke-RestMethod "$base/api/reportes/asistencia?desde=2026-11-01&hasta=2026-11-03" -Headers $docente
$a2 | Format-List
```

Resultado verificado para `2026-11-01` a `2026-11-04`:

| Estudiante | presentes | tardanzas | ausencias | excusas | total | porcentajeAsistencia |
|---|---:|---:|---:|---:|---:|---:|
| Luis Gómez | 1 | 0 | 1 | 1 | 3 | 33.33 |
| Ana Pérez | 2 | 1 | 0 | 0 | 3 | 100 |

Resultado verificado para `2026-11-01` a `2026-11-03`: Luis Gómez tiene
`total` 2 y `porcentajeAsistencia` 50; Ana Pérez tiene `total` 2 y
`porcentajeAsistencia` 100.

El Administrador ve todas las asignaciones, no solo las del docente:

```powershell
$aAdmin = Invoke-RestMethod "$base/api/reportes/asistencia?desde=2026-11-01&hasta=2026-11-04" -Headers $admin
$aAdmin | Format-List
```

> En PowerShell con cultura española los decimales se muestran con coma
> (`33,33`), aunque el JSON viaja con punto (`33.33`).

## Auditoría

El historial responde «quién hizo qué, sobre qué y cuándo». Cada fila trae
`id`, `usuarioId` (quien actuó), `accion`, `entidad`, `entidadId`,
`fechaHora`, `valorAnterior` y `valorNuevo`. `GET /api/auditoria` es el único
endpoint: solo lo puede llamar un Administrador; sin token → **401** y con un
token de Estándar → **403**. Los errores de entrada responden **400** con
`{"mensaje":"..."}`, sin trazas ni consultas (RD-08). `fechaHora` se toma del
`TimeProvider` inyectado, se guarda en UTC y se devuelve con `Z` (RD-11).

### Qué se registra

| Acción | Entidad | `usuarioId` (actor) | `entidadId` | `valorAnterior` | `valorNuevo` |
|---|---|---|---|---|---|
| `AprobarSolicitud` | `SolicitudPermiso` | el Administrador que aprueba | id de la solicitud | `Pendiente` | `Aplicada (<tipo de permiso>)` |
| `RechazarSolicitud` | `SolicitudPermiso` | el Administrador que rechaza | id de la solicitud | `Pendiente` | `Rechazada: <motivo>` |
| `SubirDocumento` | `Documento` | quien subió el archivo | id del documento | sin valor (`null`) | `<nombre> (<tipo>, <tamaño> bytes)` |
| `EliminarDocumento` | `Documento` | quien lo eliminó (dueño o Administrador) | id del documento | `Activo` | `Eliminado` |
| `CambiarRol` | `Usuario` | el Administrador que cambia el rol | id del usuario afectado | rol anterior | rol nuevo |
| `DesactivarUsuario` | `Usuario` | el Administrador que desactiva | id del usuario afectado | `Activo` | `Inactivo` |
| `ReactivarUsuario` | `Usuario` | el Administrador que reactiva | id del usuario afectado | `Inactivo` | `Activo` |
| `RestablecerContrasena` | `Usuario` | el Administrador que fuerza el restablecimiento | id del usuario afectado | sin valor (`null`) | `Contraseña restablecida por un Administrador` |
| `RecuperarContrasena` | `Usuario` | el propio usuario (confirma sin sesión) | su id | sin valor (`null`) | `Contraseña restablecida por el propio usuario` |
| `CambiarContrasena` | `Usuario` | el propio usuario (con sesión) | su id | sin valor (`null`) | `Contraseña cambiada por el propio usuario` |

Reglas que se cumplen en los diez casos:

- Solo se auditan operaciones que terminan con éxito (**CA-13**). Un 409, un
  403, un 400, una contraseña actual incorrecta o un código usado/vencido no
  crean ningún registro.
- Nunca se guarda la contraseña, su hash ni el código de recuperación en
  ningún campo (**CA-11**, RD-10). Los textos de la tabla son los únicos
  valores posibles para esos eventos.
- El registro se guarda junto con la operación (**CA-12**): se agrega antes
  del único `GuardarCambiosAsync` de la unidad de trabajo del Core. La subida
  de documentos es la excepción documentada: como la base asigna el id al
  guardar, el documento y su registro se confirman en una misma transacción.
  Si algo falla, no queda ni la operación ni su registro.
- No se auditan las solicitudes al crearlas, ni el registro o la activación
  de cuentas, ni la iniciación de una recuperación por el propio usuario:
  esos eventos no están en la lista de acciones.

### Preparar la sesión

Reutiliza `$base`, `$admin`, `$tokAdmin`, `$docente` y `$tokDoc` de la sección
[Notificaciones](#notificaciones), en «Preparar la sesión». El docente entra
con `Docente456!` porque ya hiciste el frente 4; si no lo hiciste, su
contraseña sigue siendo `Docente123!`. No cambies su contraseña en esta
sección: para los eventos de rol y contraseña usa un tercer usuario.

Registra y activa a Otro con los mismos comandos del frente 1:

```powershell
$body = @{ nombre = "Otro"; correo = "otro@ejemplo.com"; contrasena = "Otro1234!" } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/registro" -ContentType "application/json" -Body $body

Start-Sleep -Seconds 20
$linea = docker compose logs --no-color correos | Select-String -SimpleMatch "index.html?activacion=" | Select-Object -Last 1
$codigoOtro = [regex]::Match($linea.Line, "activacion=([^\s]+)").Groups[1].Value
Invoke-RestMethod -Method Get -Uri "$base/api/cuentas/activar?codigo=$codigoOtro"
```

Si ya registraste ese correo, el `POST` responde **409** y el enlace ya
usado responde **400**; en ese caso reutiliza la cuenta existente. Obtén los
ids de la lista, sin suponerlos. Guarda la lista en una variable antes de
filtrarla: en PowerShell 5.1 no se puede filtrar directamente la salida de
`Invoke-RestMethod`.

```powershell
$usuarios = Invoke-RestMethod "$base/api/cuentas" -Headers $admin
$otro = @($usuarios | Where-Object { $_.correo -eq "otro@ejemplo.com" })
$idOtro = $otro[0].id
$adm = @($usuarios | Where-Object { $_.correo -eq "admin@ejemplo.com" })
$idAdmin = $adm[0].id
```

### Provocar los eventos y ver su registro

Ya hay registros de las secciones anteriores, así que no hay cifras totales
fijas: después de cada evento consulta el historial y mira **el registro más
reciente**. `$r[0]` es siempre el último porque la consulta va del más
reciente al más antiguo.

**1. Aprobar una solicitud (CA-02).** El docente crea dos solicitudes y el
Administrador aprueba la primera:

```powershell
$solAprobar = Invoke-RestMethod -Method Post -Uri "$base/api/permisos" -Headers $docente -ContentType "application/json" -Body (@{ tipoPermiso = "corregir-calificacion" } | ConvertTo-Json)
$solRechazar = Invoke-RestMethod -Method Post -Uri "$base/api/permisos" -Headers $docente -ContentType "application/json" -Body (@{ tipoPermiso = "acceso-reportes" } | ConvertTo-Json)

Invoke-RestMethod -Method Post -Uri "$base/api/permisos/$($solAprobar.id)/aprobar" -Headers $admin

$r = Invoke-RestMethod "$base/api/auditoria" -Headers $admin
$r[0] | Format-List
```

El registro más reciente debe mostrar `accion = AprobarSolicitud`,
`entidad = SolicitudPermiso`, `entidadId = $solAprobar.id`, `usuarioId` del
Administrador, `valorAnterior = Pendiente` y `valorNuevo = Aplicada (corregir-calificacion)`.

**2. Rechazar la otra solicitud con motivo (CA-03).** El motivo viaja en el
cuerpo y se copia literalmente al valor nuevo:

```powershell
Invoke-RestMethod -Method Post -Uri "$base/api/permisos/$($solRechazar.id)/rechazar" -Headers $admin -ContentType "application/json" -Body (@{ motivo = "No corresponde al cargo." } | ConvertTo-Json)

$r = Invoke-RestMethod "$base/api/auditoria" -Headers $admin
$r[0] | Format-List
```

El registro muestra `accion = RechazarSolicitud`,
`entidad = SolicitudPermiso`, `entidadId = $solRechazar.id`, `usuarioId` del
Administrador, `valorAnterior = Pendiente` y
`valorNuevo = Rechazada: No corresponde al cargo.`. Rechazar sin motivo da
**400** y, no obstante, no añade registro.

**3. Subir un documento (CA-04).** Guarda el `id` de la respuesta de la
subida, no un número escrito a mano. El cuerpo del archivo se crea con
`WriteAllText` para no depender de la codificación de la consola:

```powershell
$archivo = Join-Path $env:TEMP "consulta.txt"
[IO.File]::WriteAllText($archivo, "consulta de auditoría", (New-Object System.Text.UTF8Encoding($false)))
$respuesta = curl.exe -s -X POST "$base/api/documentos" -H "Authorization: Bearer $tokDoc" -F "archivo=@$archivo;type=text/plain"
$doc = $respuesta | ConvertFrom-Json
$idDoc = $doc.id

$r = Invoke-RestMethod "$base/api/auditoria" -Headers $admin
$r[0] | Format-List
```

La subida responde **201**. El registro muestra
`accion = SubirDocumento`, `entidad = Documento`, `entidadId = $idDoc`,
`usuarioId` del docente, `valorAnterior` sin valor y
`valorNuevo = consulta.txt (text/plain, <tamaño> bytes)`, con el tamaño real
del archivo que subiste.

**4. Eliminar el documento (CA-05).** Es borrado lógico: el archivo físico se
conserva, pero el documento deja de listarse.

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" -X DELETE "$base/api/documentos/$idDoc" -H "Authorization: Bearer $tokDoc"

$r = Invoke-RestMethod "$base/api/auditoria" -Headers $admin
$r[0] | Format-List
```

Responde **204**. El registro muestra `accion = EliminarDocumento`,
`entidad = Documento`, `entidadId = $idDoc`, `usuarioId` del docente (quien
elimina), `valorAnterior = Activo` y `valorNuevo = Eliminado`.

**5. Cambiar el rol de Otro (CA-06).** El JSON se envía desde un archivo:
PowerShell 5.1 quita las comillas dobles si se pasa directo a `curl.exe`.

```powershell
$archivoRol = Join-Path $env:TEMP "rol-auditoria.json"
[IO.File]::WriteAllText($archivoRol, '{"rol":"Administrador"}')
curl.exe -s -w "`nHTTP %{http_code}`n" -X PUT "$base/api/cuentas/$idOtro/rol" -H "Authorization: Bearer $tokAdmin" -H "Content-Type: application/json" --data-binary "@$archivoRol"

$r = Invoke-RestMethod "$base/api/auditoria" -Headers $admin
$r[0] | Format-List
```

Responde **204**. El registro muestra `accion = CambiarRol`,
`entidad = Usuario`, `entidadId = $idOtro`, `usuarioId` del Administrador,
`valorAnterior = Estandar` y `valorNuevo = Administrador`. Repite el mismo
`PUT` con el mismo archivo: responde **204**, no cambia nada y **no crea
registro**, así que `$r[0]` sigue siendo el `CambiarRol` anterior:

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" -X PUT "$base/api/cuentas/$idOtro/rol" -H "Authorization: Bearer $tokAdmin" -H "Content-Type: application/json" --data-binary "@$archivoRol"

$r = Invoke-RestMethod "$base/api/auditoria" -Headers $admin
$r[0] | Format-List
```

Devuelve a Otro a `Estandar` antes de seguir (también responde **204** y sí
deja registro, esta vez con `Administrador` → `Estandar`):

```powershell
[IO.File]::WriteAllText($archivoRol, '{"rol":"Estandar"}')
curl.exe -s -w "`nHTTP %{http_code}`n" -X PUT "$base/api/cuentas/$idOtro/rol" -H "Authorization: Bearer $tokAdmin" -H "Content-Type: application/json" --data-binary "@$archivoRol"

$r = Invoke-RestMethod "$base/api/auditoria" -Headers $admin
$r[0] | Format-List
```

Aquí `valorAnterior = Administrador` y `valorNuevo = Estandar`.

**6. Desactivar y reactivar a Otro (CA-07).** Los dos eventos los ejecuta el
Administrador; el `usuarioId` del registro es el suyo, no el de Otro:

```powershell
Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/$idOtro/desactivar" -Headers $admin

$r = Invoke-RestMethod "$base/api/auditoria" -Headers $admin
$r[0] | Format-List
```

Registro: `accion = DesactivarUsuario`, `entidad = Usuario`,
`entidadId = $idOtro`, `usuarioId` del Administrador, `Activo` → `Inactivo`.

```powershell
Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/$idOtro/reactivar" -Headers $admin

$r = Invoke-RestMethod "$base/api/auditoria" -Headers $admin
$r[0] | Format-List
```

Registro: `accion = ReactivarUsuario`, `entidad = Usuario`,
`entidadId = $idOtro`, `usuarioId` del Administrador, `Inactivo` → `Activo`.
Reactivar, además, limpia el bloqueo por intentos fallidos.

**7. Forzar el restablecimiento de Otro (CA-08).** El Administrador no cambia
la contraseña: emite un código y encola el correo.

```powershell
Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/$idOtro/restablecer" -Headers $admin

$r = Invoke-RestMethod "$base/api/auditoria" -Headers $admin
$r[0] | Format-List
```

Responde **204**. El registro muestra `accion = RestablecerContrasena`,
`entidad = Usuario`, `entidadId = $idOtro`, `usuarioId` del Administrador,
`valorAnterior` sin valor y
`valorNuevo = Contraseña restablecida por un Administrador`. Ni el código ni
el correo que lo contiene se copian al registro.

**8. Otro confirma la recuperación (CA-09).** Esta operación no necesita
sesión: lee el código del log con el mismo patrón del frente 4 y define
`Otro5678!`.

```powershell
Start-Sleep -Seconds 20
$linea = docker compose logs --no-color correos | Select-String -SimpleMatch "Asunto: Recupera tu contrase" | Select-Object -Last 1
$codigoOtroRec = [regex]::Match($linea.Line, "es: ([A-Za-z0-9_-]+)\.").Groups[1].Value
Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/recuperacion/confirmar" -ContentType "application/json" -Body (@{ codigo = $codigoOtroRec; contrasena = "Otro5678!" } | ConvertTo-Json)

$r = Invoke-RestMethod "$base/api/auditoria" -Headers $admin
$r[0] | Format-List
```

Responde **200**. El registro muestra `accion = RecuperarContrasena`,
`entidad = Usuario`, `entidadId = $idOtro`, `usuarioId = $idOtro` (el propio
usuario), `valorAnterior` sin valor y
`valorNuevo = Contraseña restablecida por el propio usuario`. Reutilizar el
código da **400** y no añade registro.

**9. Otro cambia su contraseña con sesión (CA-10).** Inicia sesión con
`Otro5678!` y envía el cuerpo desde un archivo:

```powershell
$loginOtro = Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/login" -ContentType "application/json" -Body (@{ correo = "otro@ejemplo.com"; contrasena = "Otro5678!" } | ConvertTo-Json)
$tokOtro = $loginOtro.token
$otro = @{ Authorization = "Bearer $tokOtro" }

$archivoCambio = Join-Path $env:TEMP "cambio-auditoria.json"
[IO.File]::WriteAllText($archivoCambio, '{"contrasenaActual":"Otro5678!","contrasenaNueva":"Otro9012!"}')
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/cuentas/cambiar-contrasena" -H "Authorization: Bearer $tokOtro" -H "Content-Type: application/json" --data-binary "@$archivoCambio"

$r = Invoke-RestMethod "$base/api/auditoria" -Headers $admin
$r[0] | Format-List
```

Responde **204** e invalida el token de Otro (sube la versión de sesión): si
necesitas volver a actuar como Otro, inicia sesión con `Otro9012!`. El
registro muestra `accion = CambiarContrasena`, `entidad = Usuario`,
`entidadId = $idOtro`, `usuarioId = $idOtro`, `valorAnterior` sin valor y
`valorNuevo = Contraseña cambiada por el propio usuario`. Ni `Otro5678!`, ni
`Otro9012!`, ni sus hashes aparecen en el historial.

### Operaciones rechazadas que no dejan registro

Un rechazo no se audita (CA-13). Comprueba que el registro más reciente no
cambia: guarda su `id` antes, provoca los dos **409** y vuelve a leerlo.

```powershell
$r = Invoke-RestMethod "$base/api/auditoria" -Headers $admin
$idAntes = $r[0].id

$solPropia = Invoke-RestMethod -Method Post -Uri "$base/api/permisos" -Headers $admin -ContentType "application/json" -Body (@{ tipoPermiso = "acceso-reportes" } | ConvertTo-Json)
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/api/permisos/$($solPropia.id)/aprobar" -H "Authorization: Bearer $tokAdmin"

$r = Invoke-RestMethod "$base/api/auditoria" -Headers $admin
$idDespues = $r[0].id
$idAntes
$idDespues
```

El Administrador intenta aprobar su propia solicitud y recibe **409** con
`{"mensaje":"No puedes resolver tu propia solicitud."}`. Ahora se cambia su
propio rol:

```powershell
$archivoPropio = Join-Path $env:TEMP "rol-propio.json"
[IO.File]::WriteAllText($archivoPropio, '{"rol":"Estandar"}')
curl.exe -s -w "`nHTTP %{http_code}`n" -X PUT "$base/api/cuentas/$idAdmin/rol" -H "Authorization: Bearer $tokAdmin" -H "Content-Type: application/json" --data-binary "@$archivoPropio"

$r = Invoke-RestMethod "$base/api/auditoria" -Headers $admin
$idDespues = $r[0].id
$idAntes
$idDespues
```

Responde **409** con `{"mensaje":"No puedes cambiar tu propio rol."}`. En
los dos casos `$idDespues` es igual a `$idAntes`: no se añadió ningún
registro. El repetir un rol que ya se tenía tampoco añade registro, aunque la
operación responda **204**.

### La consulta

`GET /api/auditoria` admite cuatro filtros opcionales y combinables:
`usuarioId` (entero positivo), `entidad` (`SolicitudPermiso`, `Documento` o
`Usuario`), `desde` y `hasta` (formato `AAAA-MM-DD`, **ambos extremos
incluidos**). Devuelve todos los campos, del más reciente al más antiguo, y
como máximo **500** registros. Un filtro sin coincidencias responde **200**
con una lista vacía.

Calcula hoy en UTC, no con la hora local: `fechaHora` se guarda en UTC y,
después de las 20:00 de Santo Domingo, ya es el día siguiente. Guarda cada
lista en una variable antes de contarla: `@(Invoke-RestMethod ...).Count`
devuelve `1` aunque haya más filas.

```powershell
$hoy = (Get-Date).ToUniversalTime().ToString("yyyy-MM-dd")

$r = Invoke-RestMethod "$base/api/auditoria" -Headers $admin
$r.Count

$rOtro = Invoke-RestMethod "$base/api/auditoria?usuarioId=$idOtro" -Headers $admin
$rOtro.Count

$rEntidad = Invoke-RestMethod "$base/api/auditoria?entidad=Usuario" -Headers $admin
$rEntidad.Count
$rEntidadMinusculas = Invoke-RestMethod "$base/api/auditoria?entidad=usuario" -Headers $admin
$rEntidadMinusculas.Count

$rCombinado = Invoke-RestMethod "$base/api/auditoria?usuarioId=$idOtro&entidad=Usuario&desde=2026-01-01&hasta=$hoy" -Headers $admin
$rCombinado.Count

$rEnero = Invoke-RestMethod "$base/api/auditoria?desde=2026-01-01&hasta=2026-01-31" -Headers $admin
$rEnero.Count

$rExtremo = Invoke-RestMethod "$base/api/auditoria?hasta=9999-12-31" -Headers $admin
$rExtremo.Count
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/auditoria?hasta=9999-12-31" -H "Authorization: Bearer $tokAdmin"
```

`entidad=Usuario` y `entidad=usuario` dan el mismo resultado: se aceptan los
nombres exactos sin distinguir mayúsculas, pero no números ni listas con
comas. `$rEnero` es una lista vacía porque los eventos de esta sección son
posteriores a enero. La última llamada confirma el **200** de una fecha
extrema con formato válido. `hasta` incluye cualquier hora de ese día.

Ejemplo REAL de una respuesta (verificado el 21 nov):

```json
[{"id":3,"usuarioId":2,"accion":"SubirDocumento","entidad":"Documento","entidadId":1,"fechaHora":"2026-11-22T00:55:58.2776156Z","valorAnterior":null,"valorNuevo":"consulta.txt (text/plain, 29 bytes)"}]
```

### Errores

Todos estos mensajes están verificados. Provócalos con `curl.exe` para ver
código y cuerpo; `Invoke-RestMethod` lanza excepción en respuestas no-2xx:

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/auditoria?usuarioId=0" -H "Authorization: Bearer $tokAdmin"
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/auditoria?usuarioId=abc" -H "Authorization: Bearer $tokAdmin"
```

**Códigos esperados:** **400** en los dos casos, con este cuerpo:

```json
{"mensaje":"usuarioId debe ser un entero positivo."}
```

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/auditoria?entidad=0" -H "Authorization: Bearer $tokAdmin"
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/auditoria?entidad=Usuario,Documento" -H "Authorization: Bearer $tokAdmin"
```

**Códigos esperados:** **400** en los dos casos, con este cuerpo:

```json
{"mensaje":"La entidad indicada no es válida. Valores permitidos: SolicitudPermiso, Documento, Usuario."}
```

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/auditoria?desde=2026-9-1" -H "Authorization: Bearer $tokAdmin"
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/auditoria?desde=2026-12-31&hasta=2026-01-01" -H "Authorization: Bearer $tokAdmin"
```

**Códigos esperados:** **400** en los dos casos, con estos cuerpos en este
orden:

```json
{"mensaje":"desde debe tener el formato AAAA-MM-DD."}
```

```json
{"mensaje":"desde no puede ser posterior a hasta."}
```

Un token de Estándar no puede consultar el historial aunque construya la
petición a mano; sin token, la respuesta es **401**:

```powershell
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/auditoria" -H "Authorization: Bearer $tokDoc"
curl.exe -s -w "`nHTTP %{http_code}`n" "$base/api/auditoria"
```

**Códigos esperados:** **403** y **401**, en ese orden. En ambos el cuerpo va
vacío: el rechazo ocurre antes del controlador.

### Por qué no se puede modificar

El historial no se puede editar ni borrar desde la aplicación (**CA-14**):

- La API solo expone `GET /api/auditoria`. No hay `PUT`, `PATCH` ni
  `DELETE`. `DELETE` y `PUT` sobre la ruta responden **405**:

  ```powershell
  curl.exe -s -w "`nHTTP %{http_code}`n" -X DELETE "$base/api/auditoria" -H "Authorization: Bearer $tokAdmin"
  curl.exe -s -w "`nHTTP %{http_code}`n" -X PUT "$base/api/auditoria" -H "Authorization: Bearer $tokAdmin"
  ```

- La entidad `RegistroAuditoria` solo se crea con `Crear`, no expone
  `setters` públicos y valida los enum, los ids y la zona horaria: no se
  puede cambiar después de creada.
- El repositorio solo tiene `AgregarAsync` y `ConsultarAsync`; no hay
  actualizar, editar ni borrar. Las operaciones posteriores no cambian los
  registros ya guardados.

### Persistencia

Los registros viven fuera del proceso (**CA-19**). Cuenta antes, detén y
levanta el contenedor **sin** `-v`, vuelve a iniciar sesión y cuenta otra vez:

```powershell
$r = Invoke-RestMethod "$base/api/auditoria" -Headers $admin
$antes = $r.Count

docker compose down
docker compose up -d
Start-Sleep -Seconds 15

$loginAdmin = Invoke-RestMethod -Method Post -Uri "$base/api/cuentas/login" -ContentType "application/json" -Body (@{ correo = "admin@ejemplo.com"; contrasena = "Admin123!" } | ConvertTo-Json)
$tokAdmin = $loginAdmin.token
$admin = @{ Authorization = "Bearer $tokAdmin" }

$r = Invoke-RestMethod "$base/api/auditoria" -Headers $admin
$despues = $r.Count
$antes
$despues
```

`$antes` y `$despues` deben ser iguales. `docker compose down` conserva los
volúmenes; solo `docker compose down -v` los borraría.

## Máquina de estados del negocio

La tabla completa, las condiciones y los nombres de las pruebas están en
[`docs/maquina-de-estados.md`](docs/maquina-de-estados.md).

| Estado | Significado |
|---|---|
| `Borrador` | Estado inicial; el docente todavía está armando la calificación. |
| `Enviada` | La calificación fue enviada y espera publicación. |
| `Publicada` | El estudiante ya puede ver el puntaje. |
| `EnRecuperacion` | El puntaje no alcanzó el mínimo de aprobación y hay una recuperación pendiente. |
| `Cerrada` | La calificación quedó firme. **Estado terminal.** |

Las cinco transiciones permitidas son `Borrador → Enviada`,
`Enviada → Publicada`, `Publicada → EnRecuperacion`, `Publicada → Cerrada` y
`EnRecuperacion → Cerrada`.

`Publicada → Borrador` está **prohibida**: una calificación publicada no se
despublica. `Cerrada` es **terminal**: no tiene ninguna transición de salida.

Esta máquina es independiente de la máquina de estados de Gestión de permisos
(RF-NEG-09). La de calificaciones usa `Borrador`, `Enviada`, `Publicada`,
`EnRecuperacion` y `Cerrada`; la de permisos usa `Pendiente`, `Aprobada`,
`Rechazada` y `Aplicada`. La máquina de calificaciones solo conoce estados y
condiciones de puntaje; la titularidad del docente y el permiso
`corregir-calificacion` se comprueban en el servicio de aplicación.

## Estructura del proyecto

```text
AGENTS.md                  Contexto del agente (Práctica 5)
src/
  Core/                    Especificación fija del curso
    ControlAcceso/         Implementado: autenticación, sesiones, usuarios y roles
    Permisos/              Implementado: solicitudes y permisos activos (RF-GP-01 a RF-GP-07)
    Documentos/            Implementado en la Práctica 4: subida, listado, descarga y borrado lógico
    Notificaciones/        Implementado: bandeja, preferencia de correo y avisos por evento
    Reportes/              Implementado: solicitudes agrupadas y asistencia por estudiante
    Auditoria/             Implementado: historial de auditoría (RF-AUD-01 a 07)
    Migrations/            Migraciones del esquema core
  Tams.Negocio/            Módulo de negocio: gestión académica
    Application/           Servicios y modelos de aplicación del negocio
    Domain/                Entidades, reglas, enums y máquina de estados
    Infrastructura/
      Persistence/         DbContext y configuraciones del esquema negocio
      Migrations/          Migraciones del esquema negocio
      Servicios/           CalendarificProveedorFeriados (API externa de feriados)
  Tams.Api/                API web, punto de entrada único
    Controladores/         AniosEscolares, Asignaciones, Asistencias, Auditoria,
                           Calificaciones, Correos, Cuentas, Cursos, Docente,
                           Documentos, Materias, Notificaciones, Permisos y Reportes
tests/
  Tests.Arquitectura/ Verifica que Core no dependa de Tams.Negocio (RD-03)
  Tests.Core/         Pruebas del Core (control de acceso, cola de correos, notificaciones, reportes y auditoría)
  Tests.Negocio/      Suite unitaria de la máquina de estados, días lectivos, consultas del docente, años escolares, materias, cursos, estudiantes, asignaciones docentes, asistencia y reportes
  Tests.Integracion/  Integración con los servicios reales de permisos y negocio y el controlador de auditoría (EF InMemory)
  Tests.Permisos/     Pruebas unitarias del servicio de permisos (dobles en memoria, RD-12)
docs/
  adr/0001-decisiones-practica-4.md
  auditoria-practica2-permisos.md
  bitacora-asignacion-1.md
  bitacora-asignacion-2.md
  bitacora-asignacion-3.md
  bitacora-asignacion-4.md
  bitacora-fase0-diagrama.md
  bitacora-practica-1.md
  bitacora-practica-3.md
  bitacora-practica-4.md
  bitacora-practica-5.md
  criterios-auditoria.md
  criterios-notificaciones-reportes.md
  datos-demo.sql
  maquina-de-estados.md
```

### Decisiones de la Práctica 4

Las decisiones de arquitectura de esta práctica (dos `DbContext` sobre una
misma base, documentos en volumen, migraciones automáticas, modo sin SMTP,
bucle de correos y elección de Calendarific) están registradas en
[`docs/adr/0001-decisiones-practica-4.md`](docs/adr/0001-decisiones-practica-4.md).
