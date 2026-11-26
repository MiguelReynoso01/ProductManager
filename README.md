# ProductManager

Sistema de gestión de productos e inventario desarrollado con Node.js, Express, MongoDB y un frontend React. Permite registrar usuarios, iniciar sesión y gestionar productos según el rol y la propiedad de cada registro.

## Características

- Registro e inicio de sesión con JWT.
- Contraseñas almacenadas mediante hash bcrypt.
- Roles `admin` y `user`; los registros públicos siempre reciben el rol `user`.
- CRUD de productos con aislamiento por usuario y acceso global para administradores.
- Búsqueda por nombre, filtros por precio y existencias, y paginación.
- Frontend React con React Router, formularios y diseño responsive.
- Pruebas de API automatizadas con Jest y Supertest, usando MongoDB en memoria.
- Integración continua en GitHub Actions.

## Tecnologías

- Node.js, Express y Mongoose.
- MongoDB (compatible con MongoDB Atlas).
- React, React Router y Vite.
- JSON Web Token (`jsonwebtoken`) y `bcryptjs`.
- Jest, Supertest y `mongodb-memory-server`.

## Estructura del proyecto

```text
ProductManager/
├── .github/workflows/ci.yml
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── auth/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── .env.example
│   ├── index.html
│   └── vite.config.mjs
├── public/                 # Interfaz estática anterior, aún servida por Express
├── src/
│   ├── config/database.js
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── validators/
│   └── app.js
├── tests/
├── .env.example
├── package.json
├── package-lock.json
└── server.js
```

La descripción detallada de módulos, modelos, validaciones, respuestas de la API y despliegue se encuentra en [DOCUMENTACION_TECNICA.md](./DOCUMENTACION_TECNICA.md).

## Requisitos

- Node.js 22.12 o posterior recomendado (requisito de Vite 8).
- npm.
- MongoDB local o una instancia de MongoDB Atlas.

## Instalación y configuración local

Clona el repositorio y entra en su directorio:

```bash
git clone https://github.com/MiguelReynoso01/ProductManager.git
cd ProductManager
```

Instala las dependencias desde la raíz:

```bash
npm install
```

Cree `.env` a partir de `.env.example` y configure valores propios. No comparta ni suba ese archivo.

| Variable | Uso |
|---|---|
| `PORT` | Puerto del backend; predeterminado `3000` |
| `MONGO_URI` | URI de conexión a MongoDB local o Atlas |
| `JWT_SECRET` | Clave privada para firmar JWT |
| `CORS_ORIGINS` | Lista opcional, separada por comas, de orígenes permitidos |

Si el frontend se sirve desde el mismo origen, `CORS_ORIGINS` puede quedar vacía; no se habilitan orígenes cruzados por defecto.

Para el frontend, copie `frontend/.env.example` a `frontend/.env.local` si necesita cambiar la URL del API o el destino del proxy. No coloque secretos en variables `VITE_*`: se incorporan al código enviado al navegador.

### Ejecutar backend y frontend

En una terminal, inicie el backend (MongoDB debe estar disponible):

```bash
npm run dev
```

En otra terminal, inicie Vite:

```bash
npm run dev:frontend
```

Abra `http://localhost:5173/login`. Vite reenvía `/api` a `http://localhost:3000` por defecto. El backend también se puede iniciar con `npm start`.

Para generar el build React:

```bash
npm run build:frontend
```

El resultado se genera en `frontend/dist`. Express conserva el frontend legado de `public/`; React se publica en producción como un Render Static Site independiente del backend.

## API REST

Las rutas de productos requieren `Authorization: Bearer <token>`.

| Método | Endpoint | Acceso | Función |
|---|---|---|---|
| GET | `/api` | Público | Estado básico de la API |
| POST | `/api/auth/register` | Público | Registrar usuario |
| POST | `/api/auth/login` | Público | Iniciar sesión y obtener JWT |
| GET | `/api/products` | `user`, `admin` | Consultar productos con filtros y paginación |
| POST | `/api/products` | `user`, `admin` | Crear producto |
| PUT | `/api/products/:id` | `user`, `admin` | Actualizar producto permitido |
| DELETE | `/api/products/:id` | `user`, `admin` | Eliminar producto permitido |

`GET /api/products` acepta `name`, `minPrice`, `maxPrice`, `stock`, `minStock`, `maxStock`, `page` y `limit`. Los usuarios consultan y administran sus propios productos; los administradores pueden gestionar todos.

Ejemplo de filtros combinados:

```text
/api/products?name=laptop&minPrice=100&maxPrice=900&minStock=1&page=2&limit=5
```

La respuesta incluye `results`, `page`, `limit`, `totalRecords` y `totalPages`. Los filtros y la paginación respetan siempre el alcance del propietario autenticado.

La documentación técnica describe los parámetros, validaciones, códigos HTTP y estructuras de respuesta de cada endpoint.

## Pruebas

```bash
npm test
```

Jest ejecuta las pruebas en serie. Supertest prueba la API y `mongodb-memory-server` proporciona una base MongoDB temporal. La suite cubre autenticación, permisos por rol, propiedad de productos, CRUD, filtros, paginación y validaciones.

La integración continua de GitHub Actions instala con `npm ci`, ejecuta `npm test` y compila el frontend React.
Su configuración está en `.github/workflows/ci.yml`.

## Despliegue y enlaces

- **Frontend React — Render Static Site:** [https://productmanager-frontend-fbnd.onrender.com](https://productmanager-frontend-fbnd.onrender.com).
- **Backend Express — Render Web Service:** [https://productmanager-kjsv.onrender.com](https://productmanager-kjsv.onrender.com).
- **Repositorio:** [MiguelReynoso01/ProductManager](https://github.com/MiguelReynoso01/ProductManager).

El frontend React se despliega como un Static Site independiente del backend. Su variable `VITE_API_URL` apunta a la base del API, por ejemplo `https://productmanager-kjsv.onrender.com/api`; en el servicio Express, `CORS_ORIGINS` debe incluir `https://productmanager-frontend-fbnd.onrender.com`. Las variables `VITE_*` se incorporan durante el build, por lo que cambiar `VITE_API_URL` requiere volver a compilar/desplegar el frontend.

El backend usa el `PORT` proporcionado por Render, `MONGO_URI` para MongoDB y `JWT_SECRET` para firmar tokens. No hay un archivo `render.yaml`; la configuración de los servicios se administra en Render. Express también conserva el frontend legado de `public/`, pero la URL de producción del frontend actual es el Static Site React indicado arriba.

## Roles y seguridad

- Las contraseñas no se almacenan en texto plano; se hashean con bcrypt.
- Los JWT expiran a las dos horas; el middleware obtiene el rol vigente del usuario desde MongoDB.
- El campo `role` enviado en el registro no concede privilegios.
- No existen cuentas administrativas predeterminadas ni una ruta pública para cambiar roles.
- Para asignar un primer administrador, registre primero la cuenta y luego cambie su rol mediante una sesión autorizada de MongoDB Atlas. La operación se documenta en [DOCUMENTACION_TECNICA.md](./DOCUMENTACION_TECNICA.md).
- `.env` está excluido de Git mediante `.gitignore`; use únicamente valores propios en su entorno local o de despliegue.

Después de registrar la cuenta, un operador autorizado puede ejecutar en la base correcta:

```javascript
db.users.updateOne(
  { email: "correo-del-administrador@example.com", role: "user" },
  { $set: { role: "admin" } }
)
```

Confirme que `matchedCount` sea `1` y limite el acceso a la base a operadores confiables. El rol se consulta desde MongoDB en cada solicitud autenticada.

## Autor

Proyecto académico desarrollado como parte de la actividad de Desarrollo Full Stack.
