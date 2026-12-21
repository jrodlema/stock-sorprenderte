# Stock Sorprenderte

App web para llevar el stock por talla, vender en la feria y apartar pedidos de internet.
Se instala en el iPhone desde Safari (queda con su ícono, como una app) y guarda todo en Supabase,
así que varios teléfonos ven el mismo stock al mismo tiempo.

- **Stock:** foto, código, precio y cantidad por talla. Busca por código y toca la talla para vender.
- **Pedidos:** aparta tallas para una fecha; al marcar "entregado" se descuentan y pasan a Ventas.
- **Ventas:** total del día, semana o mes por medio de pago; anular, corregir y descargar en CSV (Excel).
- **Sin señal:** sigue vendiendo; los cambios quedan en el teléfono y se suben solos cuando vuelve la señal.

---

## 1. Crear la base de datos en Supabase (10 minutos)

1. Entra a [supabase.com](https://supabase.com), crea una cuenta y un proyecto nuevo.
   Elige la región **South America (São Paulo)**, que es la más cercana a Chile.
   Guarda la contraseña de la base de datos en un lugar seguro (la app no la usa).
2. Abre **SQL Editor › New query**, pega todo el contenido de `supabase.sql` y presiona **Run**.
   Debe terminar sin errores. Se puede volver a ejecutar sin perder datos.
3. En el mismo editor, ejecuta esto con **tu** correo (y repite con el de cada persona que venda contigo):

   ```sql
   insert into public.equipo (email) values (lower('tu.correo@ejemplo.com'));
   ```

4. Crea las cuentas: **Authentication › Users › Add user › Create new user**.
   Pon el correo y una contraseña, y marca **Auto Confirm User**.
5. Evita que desconocidos se registren: en la configuración de **Authentication**, desactiva la opción
   que permite que usuarios nuevos se registren solos (*Allow new users to sign up*).
   Aunque alguien lograra crearse una cuenta, no vería nada si su correo no está en la tabla `equipo`.
6. Copia los datos de conexión: en **Project Settings › API Keys** copia la clave **publishable**
   (o la **anon** si tu proyecto muestra las claves antiguas), y en **Data API** copia la **Project URL**.
   Pégalos en `config.js`:

   ```js
   window.CONFIG = {
     url: 'https://abcdefghijk.supabase.co',
     key: 'sb_publishable_...'
   };
   ```

   > La clave publishable está hecha para ir en el navegador: los datos los protegen las reglas (RLS)
   > del archivo SQL. **Nunca** pongas en `config.js` la clave *secret* ni la *service_role*.

## 2. Publicar la app en GitHub Pages (5 minutos)

1. En GitHub crea un repositorio nuevo, por ejemplo `stock-sorprenderte`.
   Con la cuenta gratis tiene que ser **público** para usar GitHub Pages: el código queda a la vista,
   pero tus datos no, porque están en Supabase detrás del inicio de sesión.
2. **Add file › Upload files** y sube **todos los archivos** de esta carpeta (están todos en un solo nivel,
   así que desde el iPhone puedes elegirlos juntos en la app Archivos). Presiona **Commit changes**.
   Si en el teléfono no ves *Upload files*, en Safari toca **aA › Solicitar sitio web de escritorio**.
3. **Settings › Pages**: en *Source* elige **Deploy from a branch**, rama **main** y carpeta **/ (root)**, y guarda.
4. En uno o dos minutos la app queda en `https://TU-USUARIO.github.io/stock-sorprenderte/`.

## 3. Instalarla en el iPhone

1. Abre la dirección en **Safari**.
2. Toca **Compartir › Agregar a pantalla de inicio**.
3. Abre la app desde el ícono rosado e inicia sesión con tu correo y contraseña. La sesión queda guardada.

En Android: ábrela en Chrome y toca **Instalar app** o **Agregar a pantalla principal**.

---

## Uso diario

| Para… | Haz esto |
|---|---|
| Agregar un producto | **+ Agregar** › foto › código, precio y cantidad por talla › Guardar |
| Vender | Escribe el código › toca la talla › **Vender** (con *Deshacer* si te equivocas) |
| Promo de varias prendas | Talla › **Sumar producto** › … › **Cobrar** › cambia el total |
| Apartar un pedido | Talla › **Dejar apartado** › cliente, día, hora y lugar › Guardar |
| Entregar un pedido | **Pedidos** › **Marcar entregado** › confirma el pago |
| Sumar stock que llegó | Abre el producto › **Editar o sumar stock** |
| Respaldo | **Ventas** › **Descargar ventas** / **Descargar stock** |

Los números en **azul** sobre una talla son prendas apartadas en pedidos: ya no aparecen como disponibles.

## Cosas que conviene saber

- **Proyecto en pausa:** en el plan gratis, Supabase pausa el proyecto si pasa una semana casi sin uso.
  Si la app dice "No pude cargar", entra al panel de Supabase y presiona **Resume project**.
- **Fotos:** se achican a unos 150 KB cada una; el plan gratis trae 1 GB para archivos.
  Se ven con su enlace (son las mismas fotos de Instagram) y solo el equipo puede subirlas o borrarlas.
  Subir una foto necesita señal; sin señal, guarda el producto sin foto y agrégala después.
- **Nadie borra datos:** las ventas se anulan, los productos se quitan del stock, y todo queda registrado.
- **Actualizar la app:** reemplaza el archivo en GitHub. Los teléfonos toman la versión nueva
  la próxima vez que la abren con señal.
- **Quitar acceso a alguien:** bórralo de *Authentication › Users* y de la tabla `equipo`.

## Si algo falla

| Mensaje | Qué hacer |
|---|---|
| "Falta configurar la app" | Revisa `config.js` (URL y clave publishable). |
| "Correo o contraseña incorrectos" | Revisa que el usuario exista en *Authentication › Users* y esté confirmado. |
| "Tu cuenta todavía no tiene acceso" | Agrega ese correo a la tabla `equipo` (paso 1.3). |
| "No pude cargar…" | Revisa la señal o si el proyecto quedó en pausa. |
| Los otros teléfonos no se actualizan al tiro | La app igual se actualiza al abrirla y cada minuto y medio. |

## Archivos

| Archivo | Qué es |
|---|---|
| `index.html` | Pantallas y estilos |
| `app.js` | Toda la lógica: stock, ventas, pedidos, cola sin señal y sesión |
| `config.js` | URL y clave de tu proyecto de Supabase |
| `supabase.sql` | Tablas, vista de stock, reglas de seguridad, fotos y tiempo real |
| `sw.js` | Guarda la app en el teléfono para abrirla sin señal |
| `manifest.webmanifest`, `*.png` | Nombre e ícono al instalarla |
| `supabase.js` | Librería oficial de Supabase (supabase-js 2.120.0) |

Para probarla en tu computador: `python3 -m http.server 8000` dentro de la carpeta y abre `http://localhost:8000`.
