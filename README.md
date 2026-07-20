# Encuestas de Clima Laboral

Sistema para crear encuestas de clima laboral, invitar empleados por email, rastrear
quién respondió cada encuesta y ver métricas — pensado para desplegarse en Netlify
sin depender de servicios externos con claves (ni Supabase, ni bases de datos aparte).

## Cómo está armado

- **Frontend**: React + Vite (carpeta `src/`)
- **Backend**: una función serverless (`netlify/functions/api.js`) que atiende todas
  las rutas de `/api/*`. Se despliega automáticamente junto con el sitio, no hay que
  levantar ningún servidor aparte.
- **Base de datos**: [Netlify Blobs](https://docs.netlify.com/build/data-and-storage/netlify-blobs/),
  un almacenamiento incluido en Netlify. No requiere crear cuenta en otro servicio ni
  generar ninguna clave — se activa solo al desplegar en Netlify.
- **Login del panel**: una única contraseña de administrador, definida por ustedes como
  variable de entorno (`ADMIN_PASSWORD`). No es una integración con terceros.

## Funcionalidades

- Crear encuestas: título, descripción, preguntas (opción múltiple, selección única o
  texto libre), logo propio por encuesta y mensaje de "encuesta completada" personalizable.
- Activar/desactivar cada encuesta.
- Invitaciones: cargar una lista de emails pegándolos o subiendo un archivo `.csv`/`.txt`.
  Cada invitado recibe un link único con un token, así se puede rastrear quién respondió
  y quién no. Exportable a CSV. Envío automático por email opcional (ver abajo), o manual
  copiando el link de cada invitación.
- Dashboard de métricas: respuestas totales, tasa de respuesta, distribución por pregunta,
  detalle de quién completó la encuesta y respuestas individuales.
- Diseño responsive: el panel de administración y el formulario público se adaptan a celular.

## Desarrollo local (sin ningún vínculo con Netlify)

Para ver el proyecto funcionando en tu computadora no hace falta cuenta ni login en
Netlify. Se levanta un servidor propio que corre la misma función de la API pero
guardando los datos en un archivo `local-dev/data.json` en tu disco.

1. Instalá las dependencias:
   ```bash
   npm install
   ```

2. Copiá `.env.example` a `.env` y definí la contraseña del panel:
   ```bash
   cp .env.example .env
   ```
   Editá `.env`:
   ```
   ADMIN_PASSWORD=la-clave-que-elijas
   ```

3. Levantá el proyecto:
   ```bash
   npm run dev
   ```
   Esto arranca dos procesos en paralelo, ambos 100% locales:
   - El frontend (Vite) en `http://localhost:5173`
   - Un servidor local que simula la API en `http://localhost:8787`

4. Abrí `http://localhost:5173` en el navegador. Entrá con la contraseña que definiste,
   creá encuestas, cargá invitaciones, respondé el formulario — todo se guarda en
   `local-dev/data.json`. Podés borrar ese archivo en cualquier momento para empezar
   de cero.

Este modo local **no crea ni requiere ninguna cuenta de Netlify**. Es solo para que
prueben el sistema antes de decidir desplegarlo. Cuando lo suban a Netlify (ver
siguiente sección), el mismo código pasa a usar Netlify Blobs automáticamente, sin
tocar nada.

## Envío automático de invitaciones por email (opcional)

Por defecto, el sistema solo genera los links de invitación y hay que enviarlos a
mano. Si prefieren que se envíen automáticamente por correo:

1. Creá una cuenta gratis en [resend.com](https://resend.com) (no pide tarjeta para
   el plan gratuito, 3.000 emails/mes).
2. Generá una API key desde su panel.
3. Agregá estas variables de entorno (en Netlify: Site settings → Environment
   variables; en local: en tu archivo `.env`):
   - `RESEND_API_KEY` = la clave que generaste
   - `EMAIL_FROM` = quién aparece como remitente. Para pruebas podés dejar
     `Encuestas <onboarding@resend.dev>` (funciona sin configurar nada más).
     Para producción con su propio dominio, Resend les va a pedir verificarlo —
     el mismo panel de Resend los guía paso a paso.
   - `SITE_URL` = la URL pública de su sitio una vez desplegado (por ejemplo
     `https://mi-empresa.netlify.app`). En desarrollo local no hace falta.
4. En la sección "Invitaciones" de cada encuesta, va a aparecer un botón para
   enviar los emails a los invitados pendientes.

Sin estas variables configuradas, todo el resto del sistema funciona exactamente
igual — el botón de envío simplemente va a avisar que no está configurado, y
pueden seguir usando los links manualmente.

## Desplegar en Netlify

1. Subí este proyecto a un repositorio (GitHub, GitLab o Bitbucket).
2. En Netlify: **Add new site → Import an existing project**, elegí el repo.
3. Netlify va a detectar automáticamente el comando de build (`npm run build`) y la
   carpeta de salida (`dist`), definidos en `netlify.toml`. No hace falta tocar nada.
4. Antes de desplegar (o después, y volvés a desplegar), andá a
   **Site settings → Environment variables** y agregá:
   - `ADMIN_PASSWORD` = la contraseña que van a usar para entrar al panel.
5. Listo. Netlify Blobs se activa automáticamente, no requiere ninguna configuración
   ni clave adicional.

## Cómo se usa

1. Entrá a `/login` con la contraseña de administrador.
2. Creá una encuesta, agregale preguntas, un logo (opcional) y el mensaje de cierre.
3. Activala.
4. Andá a "Invitaciones", cargá la lista de emails (pegando o subiendo un archivo) y
   generá los links. Cada persona recibe un link distinto con su propio token.
5. Enviá esos links por el medio que prefieran: a mano (copiar/pegar, exportar CSV),
   o automáticamente por email si configuraste el envío (ver sección de arriba).
6. En "Métricas" van a ver quién respondió, cuándo, y el detalle de las respuestas.

## Notas

- Si alguien entra sin token (por el link general de la encuesta, sin invitación),
  puede responder igual, pero esa respuesta queda como "Anónimo" y no se puede
  vincular a un email — para poder rastrear quién completó cada encuesta, hay que
  compartir siempre los links individuales generados en "Invitaciones".
- Los logos se guardan como parte de los datos de la encuesta (no hay un servicio de
  almacenamiento de imágenes aparte), por eso el sistema pide que sean livianos
  (menos de 800KB).
