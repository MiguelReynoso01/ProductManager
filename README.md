# ProductManager

Sistema web de gestión de productos e inventario desarrollado con Node.js, Express y MongoDB. Permite a los usuarios registrarse, iniciar sesión y administrar sus propios productos mediante operaciones CRUD.

## 1. Características principales

- Registro de usuarios.
- Inicio de sesión con autenticación JWT.
- Contraseñas protegidas mediante bcrypt.
- Gestión de productos: crear, consultar, editar y eliminar.
- Acceso protegido a las rutas de productos.
- Separación de los productos por usuario.
- Persistencia de información en MongoDB Atlas.
- Pruebas automatizadas con Jest y Supertest.
- Integración continua mediante GitHub Actions.
- Despliegue en Render.

## 2. Tecnologías utilizadas

- Node.js
- Express
- MongoDB Atlas
- Mongoose
- React
- React Router
- Vite
- JSON Web Token (JWT)
- bcryptjs
- Jest
- Supertest
- GitHub Actions
- Render

## 3. Estructura del proyecto

```text
ProductManager/
├── src/
│   ├── config/
│   │   └── database.js
│   ├── models/
│   │   ├── User.js
│   │   └── Product.js
│   ├── controllers/
│   │   ├── authController.js
│   │   └── productController.js
│   ├── middleware/
│   │   └── authMiddleware.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   └── productRoutes.js
│   └── app.js
├── public/
│   ├── login.html
│   ├── products.html
│   └── styles.css
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── auth/
│   │   ├── components/
│   │   └── pages/
│   ├── .env.example
│   └── vite.config.mjs
├── tests/
│   ├── auth.test.js
│   └── product.test.js
├── .github/
│   └── workflows/
│       └── ci.yml
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
└── server.js
```

## 4. Requisitos para ejecutar el proyecto

- Node.js instalado.
- npm.
- Node.js 22.12+ (recomendado para Vite 8).
- Una base de datos MongoDB.
- Variables de entorno configuradas.

## 5. Instalación

Clonar el repositorio:

```bash
git clone https://github.com/MiguelReynoso01/ProductManager.git
```

Ingresar a la carpeta:

```bash
cd ProductManager
```

Instalar dependencias:

```bash
npm install
```

Crear un archivo `.env` en la raíz del proyecto y configurar las siguientes variables:

```env
PORT=3000
MONGO_URI=tu_uri_de_mongodb
JWT_SECRET=tu_clave_secreta
CORS_ORIGINS=https://tu-frontend.example
```

Sustituir los valores de ejemplo por la configuración correspondiente. No compartir ni subir el archivo `.env` al repositorio.
`CORS_ORIGINS` es una lista opcional de orígenes permitidos, separada por comas. Si el frontend se sirve desde este mismo servidor, puede dejarse vacía; no se habilitan orígenes cruzados por defecto.

Los registros públicos siempre reciben el rol `user`; el campo `role` enviado por el cliente se ignora. No hay cuentas ni credenciales administrativas predeterminadas. Para designar al primer administrador, registre primero su cuenta normal y, mediante una sesión autorizada de MongoDB Atlas, actualice explícitamente el rol de esa cuenta:

```javascript
db.users.updateOne(
  { email: "correo-del-administrador@example.com", role: "user" },
  { $set: { role: "admin" } }
)
```

Confirme que `matchedCount` sea `1` y limite el acceso a la base de datos a operadores confiables. El rol se consulta desde MongoDB en cada solicitud autenticada, por lo que un cambio de rol tiene efecto en las solicitudes siguientes.

## 6. Desarrollo local

El backend Express y el frontend React/Vite se ejecutan como procesos separados. Configure primero `.env` en la raíz y copie `frontend/.env.example` a `frontend/.env.local` si necesita cambiar el proxy o la URL de API.

Terminal 1, backend (con MongoDB disponible):

```bash
npm run dev
```

Terminal 2, frontend:

```bash
npm run dev:frontend
```

Abra `http://localhost:5173/login`. Vite reenvía `/api` a `http://localhost:3000`; `VITE_API_URL` permite definir una URL absoluta al ejecutar el frontend en otro host. En ese caso, configure `CORS_ORIGINS` en el backend para el origen del frontend.

Para comprobar la compilación de producción del frontend:

```bash
npm run build:frontend
```

El build queda en `frontend/dist`. El despliegue actual de Render no se cambia en esta fase: Express continúa sirviendo el frontend legado desde `public/`; integrar el build React en producción queda para una fase posterior.

## 7. Ejecución del backend

Para iniciar solo el backend, utilice `npm start` o `npm run dev`.

## 8. Pruebas automatizadas

Ejecutar las pruebas:

```bash
npm test
```

El proyecto cuenta con pruebas para validar el registro e inicio de sesión, así como operaciones de productos y protección de rutas.

## 9. API REST

### Autenticación

| Método | Endpoint | Descripción |
|---|---|---|
| POST | `/api/auth/register` | Registrar usuario |
| POST | `/api/auth/login` | Iniciar sesión |

### Productos

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/api/products` | Consultar productos |
| POST | `/api/products` | Crear producto |
| PUT | `/api/products/:id` | Actualizar producto |
| DELETE | `/api/products/:id` | Eliminar producto |

Las rutas de productos requieren un token JWT válido. `GET /api/products` acepta `page` (predeterminado `1`) y `limit` (predeterminado `10`, máximo `100`), además de filtros combinables:

| Parámetro | Uso |
|---|---|
| `name` | Búsqueda parcial, sin distinguir mayúsculas/minúsculas |
| `minPrice`, `maxPrice` | Rango inclusivo de precio |
| `stock` | Existencias exactas |
| `minStock`, `maxStock` | Rango inclusivo de existencias |

Ejemplo: `/api/products?name=laptop&minPrice=100&maxPrice=900&minStock=1&page=2&limit=5`.

La respuesta incluye `results`, `page`, `limit`, `totalRecords` y `totalPages`. Los usuarios solo consultan resultados propios; los administradores consultan todos. Los mismos filtros y la paginación se aplican respetando ese alcance.

## 10. Integración continua

El repositorio utiliza GitHub Actions para ejecutar el flujo de integración continua. Este proceso permite comprobar el proyecto mediante pruebas automatizadas cuando se realizan cambios en el repositorio.

Archivo de configuración:

```text
.github/workflows/ci.yml
```

## 11. Despliegue

La aplicación se encuentra desplegada en Render y utiliza MongoDB Atlas como servicio de base de datos.

**Aplicación pública:**

https://productmanager-kjsv.onrender.com/login.html

**Repositorio GitHub:**

https://github.com/MiguelReynoso01/ProductManager

## 12. Seguridad

- Las contraseñas se almacenan utilizando hashing con bcrypt.
- La autenticación utiliza tokens JWT.
- Las rutas protegidas verifican la identidad del usuario.
- Cada usuario solamente puede administrar sus propios productos.
- Las credenciales y variables sensibles se mantienen fuera del repositorio mediante `.env` y `.gitignore`.

## 13. Autor

Proyecto académico desarrollado como parte de la actividad de Desarrollo Full Stack.