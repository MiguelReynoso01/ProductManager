# Documentación técnica — ProductManager

## 1. Propósito y estado del proyecto

ProductManager es una aplicación de gestión de inventario con una API REST Node.js/Express, persistencia MongoDB mediante Mongoose y una interfaz React/Vite. La API ofrece registro, autenticación JWT y CRUD de productos con autorización por rol y propiedad.

El repositorio conserva el frontend React actual y una interfaz estática anterior:

- `frontend/`: frontend React con Vite, desplegado en Render como Static Site independiente.
- `public/`: interfaz HTML/JavaScript anterior, que `src/app.js` todavía sirve como archivos estáticos desde el backend.

El build React se genera en `frontend/dist` y Render lo sirve desde el Static Site. El backend Express es un servicio separado; React se comunica con él mediante `VITE_API_URL` y el backend permite el origen del frontend mediante `CORS_ORIGINS`.

## 2. Arquitectura y estructura

```text
ProductManager/
├── .github/
│   └── workflows/ci.yml
├── frontend/
│   ├── src/
│   │   ├── api/client.js
│   │   ├── auth/AuthContext.jsx
│   │   ├── components/
│   │   │   ├── AppLayout.jsx
│   │   │   ├── Pagination.jsx
│   │   │   ├── ProductFilters.jsx
│   │   │   ├── ProductForm.jsx
│   │   │   ├── ProductList.jsx
│   │   │   └── RequireAuth.jsx
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx
│   │   │   ├── NotFoundPage.jsx
│   │   │   └── ProductsPage.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── .env.example
│   ├── index.html
│   └── vite.config.mjs
├── public/
│   ├── login.html
│   ├── products.html
│   └── styles.css
├── src/
│   ├── config/database.js
│   ├── controllers/
│   │   ├── authController.js
│   │   └── productController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── authorizeRoles.js
│   │   └── errorMiddleware.js
│   ├── models/
│   │   ├── Product.js
│   │   └── User.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   └── productRoutes.js
│   ├── validators/
│   │   ├── productQueryValidator.js
│   │   └── productValidator.js
│   └── app.js
├── tests/
│   ├── auth.test.js
│   └── product.test.js
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
└── server.js
```

### Responsabilidades principales

- `server.js`: carga variables locales con dotenv, conecta a MongoDB y arranca Express en `PORT` o el puerto 3000.
- `src/app.js`: configura CORS, parsers con límite de 10 KB, archivos estáticos, rutas y manejo global de errores.
- `src/config/database.js`: conecta Mongoose usando `MONGO_URI`; si falla, registra el error y termina el proceso.
- `src/routes/`: mapea endpoints a controladores. Las rutas de productos aplican autenticación y autorización de roles.
- `src/controllers/`: implementa el registro/login y las operaciones CRUD.
- `src/models/`: define los documentos `User` y `Product`.
- `src/middleware/`: verifica JWT, autoriza roles y transforma errores a respuestas HTTP.
- `src/validators/`: valida cuerpos de productos y parámetros de búsqueda/paginación.
- `frontend/src/`: interfaz React, contexto de autenticación, cliente fetch, componentes reutilizables y páginas.
- `tests/`: pruebas de integración HTTP con Jest, Supertest y MongoDB en memoria.

## 3. Tecnologías y dependencias

| Tecnología | Uso |
|---|---|
| Node.js y Express 5 | Servidor HTTP, middleware y API REST |
| MongoDB y Mongoose 9 | Persistencia, modelos, validación e índices |
| `bcryptjs` | Hash y verificación de contraseñas |
| `jsonwebtoken` | Emisión y verificación de tokens |
| React 19 | Interfaz basada en componentes |
| React Router 7 | Rutas del frontend y protección de la vista privada |
| Vite 8 | Servidor de desarrollo y compilación del frontend |
| Jest, Supertest | Pruebas de la API |
| `mongodb-memory-server` | MongoDB aislado para las pruebas |
| GitHub Actions | Ejecución de pruebas y compilación en CI |
| Render y MongoDB Atlas | Static Site para React, servicio web para Express y base de datos |

Los scripts definidos en `package.json` son:

| Comando | Resultado |
|---|---|
| `npm start` | Arranca el backend con `node server.js` |
| `npm run dev` | Arranca el backend con `node server.js` |
| `npm run dev:frontend` | Arranca Vite |
| `npm run build:frontend` | Compila React a `frontend/dist` |
| `npm test` | Ejecuta Jest con `--runInBand` |

## 4. MongoDB y modelos

`src/config/database.js` usa `MONGO_URI`. El repositorio incluye un ejemplo de URI local en `.env.example`; una instancia Atlas se configura mediante la variable de entorno correspondiente. No se incluyen credenciales en esta documentación.

### Usuario (`User`)

- `name`: texto requerido, con espacios exteriores eliminados.
- `email`: requerido, único, normalizado a minúsculas y validado; máximo 254 caracteres.
- `password`: hash bcrypt almacenado; el registro acepta contraseñas desde 6 caracteres y limita el tamaño a 72 bytes.
- `role`: enum `user`/`admin`, predeterminado `user`.
- `createdAt` y `updatedAt`: timestamps de Mongoose.

### Producto (`Product`)

- `name`: texto requerido y recortado.
- `description`: texto opcional, predeterminado vacío.
- `price`: número requerido, mínimo cero.
- `stock`: número con mínimo cero, predeterminado cero.
- `user`: referencia requerida al usuario propietario.
- `createdAt` y `updatedAt`: timestamps.

Hay índices para listar por fecha tanto globalmente como dentro del alcance del propietario. El correo del usuario tiene índice único.

## 5. Autenticación y autorización

### Flujo JWT

1. El cliente envía correo y contraseña a `POST /api/auth/login`.
2. El backend busca el correo normalizado y compara la contraseña con bcrypt.
3. Si son válidos, el backend firma un JWT con el ID del usuario y expiración de dos horas. La respuesta también incluye los datos públicos del usuario y su rol.
4. React guarda el token y el perfil público en `localStorage`; **no guarda la contraseña**.
5. Las solicitudes a productos envían `Authorization: Bearer <token>`.
6. `authMiddleware` verifica la firma y consulta el usuario/rol actual en MongoDB. `authorizeRoles` permite los roles `user` y `admin` en las rutas de productos.
7. El controlador aplica además un filtro de propietario: `user` consulta y modifica únicamente productos propios; `admin` puede consultar y modificar productos de cualquier propietario.

La protección de React Router evita mostrar la vista privada sin token, pero no es el límite de seguridad: la autorización efectiva está en el backend.

### Administración de roles

No hay endpoint para cambiar roles ni una cuenta administrativa predeterminada. El registro público ignora cualquier `role` enviado por el cliente. Para designar un administrador, un operador autorizado puede registrar primero la cuenta y actualizarla desde la base correcta de MongoDB Atlas:

```javascript
db.users.updateOne(
  { email: "correo-del-administrador@example.com", role: "user" },
  { $set: { role: "admin" } }
)
```

Verifique que `matchedCount` sea `1`. La operación requiere acceso privilegiado a la base; no debe exponerse como endpoint público.

## 6. API REST: endpoints y respuestas

Los ejemplos son esquemáticos; cualquier JWT real se debe obtener mediante login y no se incluye aquí.

### Estado de la API

| Método y ruta | Autenticación | Respuesta correcta |
|---|---|---|
| `GET /api` | Pública | `200`, JSON con mensaje de estado de la API |

### Autenticación

| Método y ruta | Body | Permiso | Respuesta correcta y errores principales |
|---|---|---|---|
| `POST /api/auth/register` | `{ "name": "...", "email": "...", "password": "..." }` | Pública; `role` del body no concede privilegios | `201` con mensaje y usuario público `{id,name,email,role}`. `400` si la entrada no es válida; `409` si el correo ya existe. |
| `POST /api/auth/login` | `{ "email": "...", "password": "..." }` | Pública | `200` con mensaje, `token` y usuario público `{id,name,email,role}`. `400` si faltan credenciales; `401` si no coinciden. |

Validaciones de registro: nombre de 2 a 80 caracteres, correo con formato válido y máximo 254 caracteres, contraseña de al menos 6 caracteres y máximo 72 bytes. Los correos se convierten a minúsculas.

### Productos

Todas estas rutas requieren `Authorization: Bearer <token>` y un usuario con rol permitido.

| Método y ruta | Query/body | Permisos y respuesta |
|---|---|---|
| `GET /api/products` | Parámetros de filtro y paginación descritos abajo | `200` con `{results,page,limit,totalRecords,totalPages}`. `user` solo obtiene productos propios; `admin` puede obtener todos. |
| `POST /api/products` | Body: `name` y `price` requeridos; `description` y `stock` opcionales | `201` con mensaje y producto creado. El servidor asigna el propietario autenticado; no se puede asignar `user` desde el body. |
| `PUT /api/products/:id` | Body parcial con uno o más de `name`, `description`, `price`, `stock` | `200` con mensaje y producto actualizado. `user` solo actualiza productos propios; `admin` puede actualizar cualquiera. |
| `DELETE /api/products/:id` | ID de producto en la ruta | `200` con mensaje de confirmación. `user` solo elimina productos propios; `admin` puede eliminar cualquiera. |

El objeto producto contiene los campos del modelo: `_id`, `name`, `description`, `price`, `stock`, `user`, `createdAt` y `updatedAt`.

#### Filtros y paginación de `GET /api/products`

| Parámetro | Significado |
|---|---|
| `name` | Búsqueda parcial sin distinguir mayúsculas/minúsculas; entre 1 y 100 caracteres |
| `minPrice`, `maxPrice` | Límites inclusivos del precio |
| `stock` | Igualdad exacta de existencias |
| `minStock`, `maxStock` | Límites inclusivos de existencias; no se combinan con `stock` exacto |
| `page` | Entero positivo; predeterminado `1` |
| `limit` | Entero de `1` a `100`; predeterminado `10` |

Los filtros se pueden combinar entre sí. Las consultas siempre incluyen el alcance de propietario derivado del usuario autenticado; no se acepta un parámetro de consulta para cambiar propietario. Los rangos invertidos, números inválidos y parámetros desconocidos producen `400`.

Ejemplo:

```text
GET /api/products?name=laptop&minPrice=100&maxPrice=900&minStock=1&page=2&limit=5
```

Ejemplo de forma de respuesta:

```json
{
  "results": [],
  "page": 2,
  "limit": 5,
  "totalRecords": 0,
  "totalPages": 0
}
```

`totalPages` es cero cuando no hay registros. El listado se ordena por fecha de creación descendente y usa `_id` para desempatar.

### Códigos de error generales

Las respuestas de error usan JSON con `message` y, para validaciones Mongoose, pueden incluir `details`.

- `400`: entrada inválida, JSON malformado, validación o identificador incorrecto.
- `401`: token ausente, inválido/expirado, credenciales incorrectas o cuenta inexistente.
- `403`: rol no permitido.
- `404`: recurso no encontrado o producto fuera del alcance del usuario.
- `409`: registro duplicado.
- `413`: cuerpo de solicitud mayor al límite.
- `500`: error interno con mensaje genérico para el cliente; el error se registra en el servidor.

## 7. Validaciones y middleware

- `express.json` y `express.urlencoded` limitan el cuerpo a 10 KB.
- CORS usa la allowlist opcional `CORS_ORIGINS`, separada por comas. Sin orígenes configurados no se habilita acceso CORS cruzado; el proxy de Vite permite el desarrollo local.
- `authMiddleware` verifica JWT y carga rol desde MongoDB.
- `authorizeRoles` compara el rol con los permitidos para la ruta.
- `productValidator.js` restringe los campos editables y valida tipos, tamaños y valores no negativos.
- `productQueryValidator.js` acepta solo los parámetros documentados y escapa el texto de búsqueda antes de construir la expresión regular.
- `errorMiddleware.js` transforma errores de parser, Mongoose, identificadores y duplicados a respuestas JSON.

## 8. Frontend React y comunicación con el backend

React se monta en `frontend/src/main.jsx`; `App.jsx` configura React Router:

- `/login`: inicio de sesión y formulario alternable de registro.
- `/products`: inventario protegido.
- `/`: redirige a `/products`.
- Otras rutas: página no encontrada.

`AuthContext.jsx` centraliza login, registro, token, datos públicos del usuario y cierre de sesión. `RequireAuth.jsx` protege la vista privada. `api/client.js` utiliza `fetch`, envía JSON y agrega el bearer token cuando existe. El frontend consume la respuesta paginada del backend para mostrar productos, filtros y navegación por páginas.

Vite lee `VITE_API_URL` (por defecto `/api`). En desarrollo local, el servidor reenvía `/api` al destino indicado por `VITE_API_PROXY_TARGET` (por defecto `http://localhost:3000`). En producción, el Static Site configura `VITE_API_URL` con la base del API desplegado, por ejemplo `https://productmanager-kjsv.onrender.com/api`; el backend debe incluir el origen del Static Site en `CORS_ORIGINS`.

`VITE_*` se compila dentro del JavaScript del navegador; no se deben colocar secretos en esas variables.

## 9. Instalación, configuración y ejecución local

1. Instale Node.js 22.12+ y npm.
2. Instale las dependencias desde la raíz:

   ```bash
   npm install
   ```

3. Cree `.env` a partir de `.env.example`. Configure valores propios para `MONGO_URI` y `JWT_SECRET`; `PORT` es opcional y `CORS_ORIGINS` solo se necesita para orígenes cruzados.
4. Si va a cambiar la configuración de frontend, copie `frontend/.env.example` a `frontend/.env.local`.
5. Con MongoDB local o Atlas disponible, inicie el backend:

   ```bash
   npm run dev
   ```

6. En otra terminal, inicie React/Vite:

   ```bash
   npm run dev:frontend
   ```

7. Abra `http://localhost:5173/login`.

Para arrancar solo el backend, también puede ejecutar `npm start`. Para compilar React, ejecute `npm run build:frontend`; el resultado queda en `frontend/dist`.

## 10. Pruebas automatizadas y CI

Ejecute:

```bash
npm test
```

La configuración usa Jest en serie, Supertest para solicitudes HTTP y `mongodb-memory-server` para aislar las pruebas de MongoDB real.

- `tests/auth.test.js`: registro, rol predeterminado, rechazo de elevación desde el registro, validaciones, login, correo normalizado, compatibilidad de usuarios existentes, JSON malformado y CORS.
- `tests/product.test.js`: creación, lectura, filtros, filtros combinados, paginación, límites y errores, propiedad entre usuarios, permisos de administrador, validaciones, actualización y eliminación.

`.github/workflows/ci.yml` utiliza Node 22, ejecuta `npm ci`, `npm test` y `npm run build:frontend`. No hay una suite de pruebas automatizadas específica de React.

## 11. Render, producción y enlaces

- **Frontend React, Render Static Site:** [https://productmanager-frontend-fbnd.onrender.com](https://productmanager-frontend-fbnd.onrender.com).
- **Backend Express, Render Web Service:** [https://productmanager-kjsv.onrender.com](https://productmanager-kjsv.onrender.com).
- **Repositorio GitHub:** [https://github.com/MiguelReynoso01/ProductManager](https://github.com/MiguelReynoso01/ProductManager).

La arquitectura de producción utiliza dos servicios independientes:

1. Render compila y sirve el frontend React como Static Site desde el build Vite (`frontend/dist`).
2. El servicio web Express ejecuta `npm start`, escucha el `PORT` asignado por Render y expone la API bajo `/api`.
3. El build del frontend se configura con `VITE_API_URL` apuntando a la API; el valor de producción es la URL base del backend con `/api` (por ejemplo, `https://productmanager-kjsv.onrender.com/api`).
4. El backend configura `CORS_ORIGINS` con el origen del Static Site (`https://productmanager-frontend-fbnd.onrender.com`) para permitir las solicitudes del navegador.
5. El servicio backend configura `MONGO_URI` y `JWT_SECRET` como variables privadas en Render. MongoDB Atlas debe permitir la conexión de red desde el servicio backend.

Los valores `VITE_*` son variables públicas incorporadas durante la compilación, no secretos. Al cambiarlas hay que volver a desplegar el Static Site. El repositorio no contiene `render.yaml`, `Procfile` ni `render.json`; la configuración de Render se administra en el panel de la plataforma. El servidor Express conserva la interfaz heredada de `public/`, pero no es el host del frontend React actual.

## 12. Seguridad y alcance conocido

- No se incluyen contraseñas, tokens ni valores de configuración en este documento.
- `.env` está excluido de Git; `.env.example` contiene solo valores de ejemplo.
- El JWT se guarda en `localStorage`, por lo que la protección contra XSS es importante.
- El backend no implementa un endpoint de administración de usuarios/roles; asignar el primer rol `admin` requiere un operador autorizado de MongoDB.
- El mínimo de contraseña implementado es seis caracteres.
- El proyecto no implementa una integración con una API externa.
- La interfaz antigua continúa disponible bajo `public/` y es servida por Express; el frontend React actual está publicado en el Static Site separado.
