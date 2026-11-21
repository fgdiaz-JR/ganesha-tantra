# Ganesha Tantra

Ganesha Tantra es una plataforma para compartir habilidades y proponer intercambios de servicios sin dinero. Las personas pueden publicar lo que ofrecen, descubrir talentos de la comunidad, enviar solicitudes de trueque y continuar las conversaciones de forma segura. La aplicación incluye un catálogo de cursos y herramientas de moderación.

## Funcionalidades

- Registro e inicio de sesión con Supabase Auth.
- Perfiles públicos con habilidades, disponibilidad y experiencia.
- Publicación y administración de servicios, con modalidad, ubicación, duración, disponibilidad, condiciones del trueque e imágenes.
- Búsqueda y filtrado de servicios por nombre, especialidad, categoría y formato.
- Vista detallada de cada servicio en una ventana flotante, desde la cual se puede iniciar una solicitud.
- Solicitudes, conversaciones y archivos adjuntos.
- Cursos con materiales para las personas inscritas.
- Herramientas administrativas para moderación, gestión de cursos y administración principal.
- Diseño adaptable a móviles, menú de navegación hamburguesa y temas claro y oscuro.

## Tecnologías

- Next.js 16 con App Router y React 19.
- TypeScript.
- Tailwind CSS 4 y estilos globales propios.
- Supabase para autenticación, base de datos y almacenamiento.

## Requisitos

- Node.js compatible con Next.js 16.
- npm.
- Un proyecto de Supabase configurado para la aplicación.

## Configuración local

1. Clona el repositorio e instala las dependencias:

   ```bash
   git clone https://github.com/fgdiaz-JR/ganesha-tantra.git
   cd ganesha-tantra
   npm install
   ```

2. Copia `.env.example` a `.env.local` y coloca las credenciales públicas de tu proyecto Supabase:

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=https://TU-PROYECTO.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=TU_CLAVE_PUBLICA_ANON
   ```

   Estas variables se usan en el cliente y en el middleware de autenticación. No pongas claves secretas de servicio en variables `NEXT_PUBLIC_*` ni las publiques en el repositorio.

3. Aplica, en orden, los archivos SQL de `supabase/migrations/` a la base de datos. Puedes usar el SQL Editor de Supabase o su flujo de migraciones. Las migraciones crean y actualizan las tablas, vistas, políticas de seguridad, funciones y estructuras de cursos y mensajes que necesita la aplicación.

4. Inicia el servidor de desarrollo:

   ```bash
   npm run dev
   ```

   Abre [http://localhost:3000](http://localhost:3000).

## Variables de entorno

| Variable | Uso |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto Supabase; también define el host permitido para imágenes de Supabase Storage. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clave pública anon/publishable usada por el cliente de Supabase. El acceso a los datos debe estar protegido por las políticas RLS de las migraciones. |

`.env.example` contiene únicamente valores de ejemplo. `.env.local` está excluido de Git y debe configurarse por separado en cada entorno.

## Comandos

```bash
npm run dev     # Servidor local de desarrollo
npm run lint    # Revisión estática de ESLint
npm run build   # Compilación de producción
npm run start   # Sirve la compilación de producción
```

## Estructura del proyecto

```text
app/                  Rutas, páginas y estilos globales
  admin/              Herramientas de moderación y administración
  auth/               Registro e inicio de sesión
  explorar/            Catálogo y detalle de servicios
  mensajes/            Solicitudes y conversaciones
components/           Componentes compartidos y encabezado de navegación
lib/supabase/         Clientes de Supabase para navegador y servidor
public/               Imágenes de marca y recursos públicos usados por la web
supabase/migrations/  Esquema y cambios de base de datos versionados
```

## Despliegue en producción

El proyecto está preparado para desplegarse en Vercel. Conecta el repositorio de GitHub, usa `main` como rama de producción y configura allí `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` en los entornos Production y Preview que correspondan. Vercel detecta Next.js y ejecuta `npm run build`.

Antes de publicar, confirma que las migraciones necesarias ya estén aplicadas al proyecto Supabase de producción y que las variables de entorno apunten a ese proyecto. Al integrar cambios en `main`, Vercel debe crear el despliegue de producción si el repositorio está conectado con esa configuración.

## Seguridad y datos

- La autorización de operaciones de base de datos depende de las políticas Row Level Security (RLS) definidas en las migraciones.
- Las rutas privadas y administrativas se verifican en `proxy.ts`; las políticas de Supabase siguen siendo necesarias para proteger los datos.
- Los nombres mostrados en explorar se leen de la vista `public_profiles` y los datos privados de perfiles no se deben exponer desde páginas públicas.
- Los archivos de entorno locales, las dependencias y la salida de compilación no forman parte del repositorio.

## Recursos de diseño

Las imágenes de `public/` están referenciadas por la interfaz y forman parte de la aplicación. Los prototipos visuales de Stitch que se usaron durante el diseño no son necesarios para ejecutar o desplegar el producto y no se incluyen en el repositorio de producción.
